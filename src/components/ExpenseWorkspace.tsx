"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Icon, categoryIcon } from "./Icon";
import { api, downloadCsv, fetchSummary, fetchTransactions, saveTransaction, type Summary } from "../lib/client";
import {
  colors, displayDate, Draft, expenseCategories, incomeCategories,
  money, monthLabel, today, Transaction, validateDraft
} from "../lib/expenses";

type View = "dashboard" | "transactions";
const emptySummary: Summary = { income: 0, expenses: 0, balance: 0, expenseByCategory: [] };
const messageOf = (error: unknown) => error instanceof Error ? error.message : "Something went wrong. Please try again.";

export default function ExpenseWorkspace({ email, initialView = "dashboard" }: { email: string; initialView?: View }) {
  const [rows, setRows] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<Summary>(emptySummary);
  const [loaded, setLoaded] = useState(false);
  const [version, setVersion] = useState(0);
  const [notice, setNotice] = useState("");
  const [editor, setEditor] = useState<Transaction | "new" | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [category, setCategory] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const invalidRange = Boolean(from && to && from > to);

  useEffect(() => {
    if (invalidRange) { setRows([]); return; }
    const controller = new AbortController();
    // A short delay avoids one request per keystroke in the search box.
    const timer = setTimeout(async () => {
      try {
        const [nextRows, nextSummary] = await Promise.all([
          fetchTransactions({ search, type, category, from, to }, controller.signal),
          initialView === "dashboard" ? fetchSummary(controller.signal) : emptySummary
        ]);
        if (controller.signal.aborted) return;
        setRows(nextRows);
        setSummary(nextSummary);
        setNotice("");
        setLoaded(true);
      } catch (error) {
        if (!controller.signal.aborted) setNotice(messageOf(error));
      }
    }, search ? 250 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [initialView, search, type, category, from, to, invalidRange, version]);

  const { income, expenses, balance } = summary;
  const breakdown = expenseCategories.map(name => ({
    name, value: summary.expenseByCategory.find(item => item.category === name)?.amount ?? 0
  }));
  async function save(draft: Draft) {
    await saveTransaction(draft, editor && editor !== "new" ? editor.id : undefined);
    setEditor(null);
    setVersion(current => current + 1);
  }
  async function remove(transaction: Transaction) {
    setBusy(true);
    try {
      await api(`/api/transactions/${transaction.id}`, { method: "DELETE" });
      setVersion(current => current + 1);
    } catch (error) {
      setNotice(messageOf(error));
    }
    setBusy(false);
    setDeleting(null);
  }
  async function signOut() {
    try {
      await api("/api/auth/logout", { method: "POST" });
      window.location.assign("/login");
    } catch (error) { setNotice(messageOf(error)); }
  }
  const dashboard = initialView === "dashboard";
  return <div className="shell">
    <aside className="sidebar">
      <Link href="/" className="brand"><span className="brand-mark"><Icon name="wallet" size={24}/></span><span>Paisa<span className="brand-dot">.</span></span></Link>
      <div className="nav-label">WORKSPACE</div>
      <nav aria-label="Main navigation">
        <Link className={dashboard ? "nav-item active" : "nav-item"} href="/"><Icon name="grid"/>Dashboard</Link>
        <Link className={!dashboard ? "nav-item active" : "nav-item"} href="/transactions"><Icon name="list"/>Transactions</Link>
      </nav>
      <div className="sidebar-bottom"><span className="avatar">{email[0].toUpperCase()}</span><div><strong title={email}>{email}</strong><small>Signed in</small></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><span>Personal workspace <span className="crumb">/</span> <strong>{dashboard ? "Dashboard" : "Transactions"}</strong></span><button className="secondary" onClick={signOut}>Sign out</button></header>
      <div className="content">
        <div className="page-heading"><div><div className="eyebrow">FINANCE OVERVIEW</div><h1>{dashboard ? "Dashboard" : "Transactions"}</h1>
          <p>{dashboard ? "Your money at a glance." : "Manage and explore your income and expenses."}</p></div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="primary" onClick={() => setEditor("new")}><Icon name="plus" size={19}/> Add transaction</button>
          </div>
        </div>
        {notice && <p className="notice" role="alert">{notice}</p>}
        {dashboard ? <>
          <div className="section-line"><h2>Monthly summary</h2><span className="date-pill"><Icon name="calendar" size={16}/>{monthLabel(today())}</span></div>
          <div className="stats">
            <Stat label="Total balance" amount={balance} icon="wallet" tone="indigo" caption="Income less expenses"/>
            <Stat label="Total income" amount={income} icon="up" tone="green" caption="Received this month"/>
            <Stat label="Total expenses" amount={expenses} icon="down" tone="orange" caption="Spent this month"/>
          </div>
          <section className="panel chart-panel">
            <div className="panel-title"><div><h2>Expense breakdown</h2><p>Spending by category this month</p></div><span className="panel-icon"><Icon name="pie"/></span></div>
            <div className="chart-layout">
              <div className="donut">
                {expenses > 0 ? <ResponsiveContainer width="100%" height="100%">
                  <PieChart><Pie data={breakdown.filter(d => d.value > 0)} dataKey="value" nameKey="name" innerRadius="68%" outerRadius="94%" paddingAngle={3} stroke="none">
                    {breakdown.filter(d => d.value > 0).map(d => <Cell key={d.name} fill={colors[d.name]}/>)}
                  </Pie><Tooltip formatter={v => money(Number(v))}/></PieChart>
                </ResponsiveContainer> : <div className="empty-donut"/>}
                <div className="donut-center"><small>Total spent</small><strong>{money(expenses)}</strong></div>
              </div>
              <div className="legend">{breakdown.map(d => <div className="legend-row" key={d.name}>
                <span className="legend-name"><i style={{ background: colors[d.name] }}/>{d.name}</span>
                <span className="legend-value">{money(d.value)} <small>{expenses ? Math.round(d.value / expenses * 100) : 0}%</small></span>
              </div>)}</div>
            </div>
          </section>
          <section className="panel table-panel">
            <div className="panel-title"><div><h2>Recent transactions</h2><p>Your latest activity</p></div><Link className="text-link" href="/transactions">View all <Icon name="chevron" size={16}/></Link></div>
            <TransactionTable loaded={loaded} rows={rows.slice(0, 5)} onEdit={setEditor} onDelete={setDeleting}/>
          </section>
        </> : <section className="panel table-panel">
          <div className="panel-title"><div><h2>All transactions</h2><p>{rows.length} matching entries</p></div>
            <button className="secondary" disabled={invalidRange} onClick={() => downloadCsv({ search, type, category, from, to }).catch(error => setNotice(messageOf(error)))}><Icon name="download" size={17}/> Export CSV</button></div>
          <div className="filters">
            <label className="search"><Icon name="search" size={18}/><input placeholder="Search notes or categories" value={search} onChange={e => setSearch(e.target.value)}/></label>
            <select aria-label="Transaction type" value={type} onChange={e => setType(e.target.value)}><option value="all">All types</option><option value="income">Income</option><option value="expense">Expense</option></select>
            <select aria-label="Category" value={category} onChange={e => setCategory(e.target.value)}><option value="all">All categories</option>{[...new Set([...expenseCategories, ...incomeCategories])].map(c => <option key={c}>{c}</option>)}</select>
            <label className="date-filter">From<input type="date" value={from} onChange={e => setFrom(e.target.value)}/></label>
            <label className="date-filter">To<input type="date" value={to} onChange={e => setTo(e.target.value)}/></label>
            <button className="text-link" onClick={() => { setSearch(""); setType("all"); setCategory("all"); setFrom(""); setTo(""); }}>Reset</button>
          </div>
          {invalidRange && <p className="notice">The end date must be on or after the start date.</p>}
          <TransactionTable loaded={loaded || invalidRange} rows={rows} onEdit={setEditor} onDelete={setDeleting}/>
        </section>}
        <footer>Personal Expense Tracker <span>•</span> INR</footer>
      </div>
    </main>
    {editor && <TransactionEditor key={editor === "new" ? "new" : editor.id} transaction={editor === "new" ? undefined : editor} onClose={() => setEditor(null)} onSave={save}/>}
    {deleting && <div className="overlay"><div className="dialog" role="dialog" aria-modal="true" aria-labelledby="delete-title">
      <h2 id="delete-title">Delete transaction?</h2><p>“{deleting.note || deleting.category}” will be permanently removed.</p>
      <div className="dialog-actions"><button className="secondary" onClick={() => setDeleting(null)}>Cancel</button><button className="danger" disabled={busy} onClick={() => remove(deleting)}>Delete</button></div>
    </div></div>}
  </div>;
}

function Stat({ label, amount, icon, tone, caption }: {
  label: string; amount: number; icon: "wallet" | "up" | "down"; tone: string; caption: string;
}) {
  return <article className="stat"><div className="stat-top"><span>{label}</span><span className={`stat-icon ${tone}`}><Icon name={icon}/></span></div>
    <strong>{money(amount)}</strong><small>{caption}</small></article>;
}

function TransactionTable({ loaded, rows, onEdit, onDelete }: { loaded: boolean; rows: Transaction[]; onEdit: (r: Transaction) => void; onDelete: (r: Transaction) => void }) {
  if (!loaded) return <div className="empty-state">Loading transactions…</div>;
  if (!rows.length) return <div className="empty-state">No transactions to display.</div>;
  return <div className="table-wrap"><table><thead><tr><th>Transaction</th><th>Category</th><th>Date</th><th className="right">Amount</th><th><span className="sr-only">Actions</span></th></tr></thead>
    <tbody>{rows.map(r => <tr key={r.id}>
      <td><div className="transaction-name"><span className="category-icon"><Icon name={categoryIcon[r.category] ?? "up"} size={18}/></span><span><strong>{r.note || r.category}</strong><small>{r.type === "income" ? "Income" : "Expense"}</small></span></div></td>
      <td><span className="category-tag">{r.category}</span></td><td className="muted">{displayDate(r.date)}</td>
      <td className={`right amount ${r.type}`}>{r.type === "income" ? "+" : "−"}{money(r.amount)}</td>
      <td><div className="row-actions"><button aria-label={`Edit ${r.note || r.category}`} onClick={() => onEdit(r)}><Icon name="edit" size={16}/></button>
        <button aria-label={`Delete ${r.note || r.category}`} onClick={() => onDelete(r)}><Icon name="trash" size={16}/></button></div></td>
    </tr>)}</tbody></table></div>;
}

function TransactionEditor({ transaction, onClose, onSave }: { transaction?: Transaction; onClose: () => void; onSave: (draft: Draft) => Promise<void> }) {
  const [type, setType] = useState<"income" | "expense">(transaction?.type ?? "expense");
  const [category, setCategory] = useState(transaction?.category ?? "Food");
  const [amount, setAmount] = useState(transaction ? String(transaction.amount) : "");
  const [date, setDate] = useState(transaction?.date ?? today());
  const [note, setNote] = useState(transaction?.note ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);
  return <div className="overlay"><div className="dialog" role="dialog" aria-modal="true" aria-labelledby="editor-title">
    <div className="dialog-heading"><h2 id="editor-title">{transaction ? "Edit transaction" : "Add transaction"}</h2><button className="icon-button" aria-label="Close" onClick={onClose}><Icon name="close"/></button></div>
    <form onSubmit={async e => {
      e.preventDefault();
      const draft = { type, category, amount: Number(amount), date, note: note.trim() };
      const issue = validateDraft(draft);
      if (issue) { setError(issue); return; }
      setSaving(true);
      setError("");
      try { await onSave(draft); }
      catch (failure) { setError(messageOf(failure)); setSaving(false); }
    }}>
      <label>Type<select value={type} onChange={e => { const next = e.target.value as "income" | "expense"; setType(next); setCategory(next === "income" ? "Salary" : "Food"); }}><option value="expense">Expense</option><option value="income">Income</option></select></label>
      <label>Amount (INR)<input autoFocus type="number" min="0.01" step="0.01" required value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00"/></label>
      <label>Category<select value={category} onChange={e => setCategory(e.target.value)}>{(type === "income" ? incomeCategories : expenseCategories).map(c => <option key={c}>{c}</option>)}</select></label>
      <label>Date<input type="date" required value={date} onChange={e => setDate(e.target.value)}/></label>
      <label>Note<input maxLength={200} value={note} onChange={e => setNote(e.target.value)} placeholder="Add a short description"/></label>
      {error && <p className="notice" role="alert">{error}</p>}
      <div className="dialog-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary" type="submit" disabled={saving}>Save transaction</button></div>
    </form>
  </div></div>;
}

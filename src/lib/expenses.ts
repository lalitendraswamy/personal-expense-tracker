/** Invalid user input. The message is safe to show to the user. */
export class InputError extends Error {}

export const expenseCategories = ["Food", "Travel", "Bills", "Shopping", "Others"] as const;
export const incomeCategories = ["Salary", "Freelance", "Investments", "Others"] as const;
export const colors: Record<string, string> = {
  Food: "#4f46e5", Travel: "#818cf8", Bills: "#22b8a5", Shopping: "#f5a85b", Others: "#b7bed0"
};
export type Transaction = {
  id: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  date: string;
  note: string;
};
export type Draft = Omit<Transaction, "id">;
export type TransactionFilters = {
  search?: string;
  type?: string;
  category?: string;
  from?: string;
  to?: string;
};
export function monthlySummary(rows: Transaction[], month: string) {
  const monthly = rows.filter(row => row.date.slice(0, 7) === month);
  const sumPaise = (items: Transaction[]) => items.reduce((sum, row) => sum + Math.round(row.amount * 100), 0);
  const incomePaise = sumPaise(monthly.filter(row => row.type === "income"));
  const expensesPaise = sumPaise(monthly.filter(row => row.type === "expense"));
  return {
    income: incomePaise / 100,
    expenses: expensesPaise / 100,
    balance: (incomePaise - expensesPaise) / 100,
    breakdown: expenseCategories.map(name => ({
      name,
      value: sumPaise(monthly.filter(row => row.type === "expense" && row.category === name)) / 100
    }))
  };
}
export const money = (amount: number) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0
}).format(amount);
export function today() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date());
  const get = (type: string) => parts.find(p => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}
export function displayDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    .format(new Date(date + "T00:00:00Z"));
}
export function monthLabel(date: string) {
  return new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(date + "T00:00:00Z"));
}
export function validateDraft(draft: Draft): string | null {
  if (!Number.isFinite(draft.amount) || draft.amount <= 0 || draft.amount > 999999999999 || Math.abs(draft.amount * 100 - Math.round(draft.amount * 100)) > 0.00001)
    return "Enter a positive amount with up to two decimal places.";
  if (!["income", "expense"].includes(draft.type)) return "Choose a transaction type.";
  const categories: readonly string[] = draft.type === "income" ? incomeCategories : expenseCategories;
  if (!categories.includes(draft.category)) return "Choose a category for this type.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date) || !Number.isFinite(Date.parse(draft.date)) ||
      new Date(draft.date + "T00:00:00Z").toISOString().slice(0, 10) !== draft.date) return "Choose a valid date.";
  if (draft.note.trim().length > 200) return "Note must be 200 characters or fewer.";
  return null;
}
/** Reads a transaction from untrusted JSON. Omitted fields fall back to `current` when editing. */
export function parseDraft(input: Record<string, unknown>, current?: Draft): Draft {
  const value = { note: "", ...current, ...input } as Record<string, unknown>;
  const amount = typeof value.amount === "number" ? String(value.amount) : value.amount;
  if (typeof amount !== "string" || !/^\d{1,12}(\.\d{1,2})?$/.test(amount.trim()))
    throw new InputError("Enter a positive amount with up to two decimal places.");
  if (typeof value.type !== "string" || typeof value.category !== "string" ||
      typeof value.date !== "string" || typeof value.note !== "string")
    throw new InputError("Type, category, date and note must be text.");
  const draft: Draft = {
    amount: Number(amount),
    type: value.type as Draft["type"],
    category: value.category,
    date: value.date,
    note: value.note.trim()
  };
  const issue = validateDraft(draft);
  if (issue) throw new InputError(issue);
  return draft;
}
export function serializeCsv(rows: Transaction[]) {
  const cell = (value: string) => {
    const safe = /^[\s]*[=+\-@\t\r]/.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  return ["Date,Type,Category,Amount,Note", ...rows.map(r =>
    [r.date, r.type, r.category, r.amount.toFixed(2), r.note].map(cell).join(",")
  )].join("\r\n");
}

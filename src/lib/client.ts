import type { Draft, Transaction, TransactionFilters } from "./expenses";

export type Summary = {
  income: number;
  expenses: number;
  balance: number;
  expenseByCategory: { category: string; amount: number }[];
};

type TransactionJson = Omit<Transaction, "amount"> & { amount: string };

/** Calls the API from the browser. An expired session returns the user to login. */
export async function api(path: string, options: { method?: string; body?: unknown; signal?: AbortSignal } = {}) {
  const response = await fetch(path, {
    method: options.method,
    signal: options.signal,
    cache: "no-store",
    ...(options.body === undefined ? {} : {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(options.body)
    })
  });
  if (response.ok) return response;
  if (response.status === 401 && !path.startsWith("/api/auth/")) window.location.assign("/login");
  const data = await response.json().catch(() => null);
  throw new Error(data?.error ?? "Something went wrong. Please try again.");
}

function filterQuery(filters: TransactionFilters) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    if (value && value !== "all") params.set(name, value);
  }
  return params.size ? `?${params}` : "";
}

export async function fetchTransactions(filters: TransactionFilters, signal: AbortSignal): Promise<Transaction[]> {
  const rows: TransactionJson[] = await (await api("/api/transactions" + filterQuery(filters), { signal })).json();
  return rows.map(row => ({ ...row, amount: Number(row.amount) }));
}

export async function fetchSummary(signal: AbortSignal): Promise<Summary> {
  const data = await (await api("/api/summary", { signal })).json();
  return {
    income: Number(data.income),
    expenses: Number(data.expenses),
    balance: Number(data.balance),
    expenseByCategory: data.expenseByCategory.map((item: { category: string; amount: string }) =>
      ({ category: item.category, amount: Number(item.amount) }))
  };
}

export async function saveTransaction(draft: Draft, id?: string) {
  await api(id ? `/api/transactions/${id}` : "/api/transactions", {
    method: id ? "PATCH" : "POST",
    body: { ...draft, amount: draft.amount.toFixed(2) }
  });
}

export async function downloadCsv(filters: TransactionFilters) {
  const response = await api("/api/transactions/export" + filterQuery(filters));
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = "transactions.csv";
  link.click();
  URL.revokeObjectURL(url);
}

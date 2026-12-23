import "server-only";
import { ObjectId, type Filter } from "mongodb";
import { getDatabase } from "./mongodb";
import {
  type Draft, type Transaction, type TransactionFilters,
  InputError, expenseCategories, incomeCategories, monthlySummary, parseDraft, validateDraft
} from "./expenses";

type TransactionDocument = {
  _id: ObjectId;
  userId: ObjectId;
  amountPaise: number;
  type: Draft["type"];
  category: string;
  date: string;
  note: string;
  createdAt: Date;
  updatedAt: Date;
};

function toTransaction(document: TransactionDocument): Transaction {
  return {
    id: document._id.toHexString(),
    amount: document.amountPaise / 100,
    type: document.type,
    category: document.category,
    date: document.date,
    note: document.note
  };
}

function transactionFields(draft: Draft) {
  const issue = validateDraft(draft);
  if (issue) throw new InputError(issue);
  return {
    amountPaise: Math.round(draft.amount * 100),
    type: draft.type,
    category: draft.category,
    date: draft.date,
    note: draft.note.trim()
  };
}

function isCalendarDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value + "T00:00:00Z").toISOString().slice(0, 10) === value;
}

function buildFilter(userId: ObjectId, filters: TransactionFilters): Filter<TransactionDocument> {
  const query: Filter<TransactionDocument> = { userId };
  if (filters.type && filters.type !== "all") {
    if (filters.type !== "income" && filters.type !== "expense") throw new InputError("Invalid transaction type.");
    query.type = filters.type;
  }
  if (filters.category && filters.category !== "all") {
    const categories: readonly string[] = [...expenseCategories, ...incomeCategories];
    if (!categories.includes(filters.category)) throw new InputError("Invalid category.");
    query.category = filters.category;
  }
  if (filters.from && !isCalendarDate(filters.from)) throw new InputError("Invalid start date.");
  if (filters.to && !isCalendarDate(filters.to)) throw new InputError("Invalid end date.");
  if (filters.from && filters.to && filters.from > filters.to) throw new InputError("Invalid date range.");
  if (filters.from || filters.to) {
    query.date = { ...(filters.from ? { $gte: filters.from } : {}), ...(filters.to ? { $lte: filters.to } : {}) };
  }
  const search = filters.search?.trim();
  if (search) {
    if (search.length > 200) throw new InputError("Search is too long.");
    const literal = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.$or = [{ note: { $regex: literal, $options: "i" } }, { category: { $regex: literal, $options: "i" } }];
  }
  return query;
}

async function collection() {
  return (await getDatabase()).collection<TransactionDocument>("transactions");
}

// Internal data operations. Callers must supply the account ID from their application context.
export async function listTransactions(userId: ObjectId, filters: TransactionFilters = {}) {
  const query = buildFilter(userId, filters);
  const documents = await (await collection()).find(query).sort({ date: -1, _id: -1 }).toArray();
  return documents.map(toTransaction);
}

export async function createTransaction(userId: ObjectId, draft: Draft) {
  const fields = transactionFields(draft);
  const now = new Date();
  const document: TransactionDocument = { _id: new ObjectId(), userId, ...fields, createdAt: now, updatedAt: now };
  await (await collection()).insertOne(document);
  return toTransaction(document);
}

function transactionId(id: string) {
  if (!/^[0-9a-f]{24}$/i.test(id)) throw new InputError("Invalid transaction ID.");
  return new ObjectId(id);
}

/** Applies the supplied fields, validating the resulting transaction as a whole. */
export async function updateTransaction(userId: ObjectId, id: string, changes: Record<string, unknown>) {
  const owned = { _id: transactionId(id), userId };
  const transactions = await collection();
  const existing = await transactions.findOne(owned);
  if (!existing) return null;

  const { amount, type, category, date, note } = toTransaction(existing);
  const fields = transactionFields(parseDraft(changes, { amount, type, category, date, note }));
  const document = await transactions.findOneAndUpdate(
    owned,
    { $set: { ...fields, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
  return document ? toTransaction(document) : null;
}

export async function deleteTransaction(userId: ObjectId, id: string) {
  const result = await (await collection()).deleteOne({ _id: transactionId(id), userId });
  return result.deletedCount === 1;
}

export async function getMonthlySummary(userId: ObjectId, month: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new InputError("Invalid month.");
  const lastDay = new Date(month + "-01T00:00:00Z");
  lastDay.setUTCMonth(lastDay.getUTCMonth() + 1, 0);
  const rows = await listTransactions(userId, { from: month + "-01", to: lastDay.toISOString().slice(0, 10) });
  return monthlySummary(rows, month);
}

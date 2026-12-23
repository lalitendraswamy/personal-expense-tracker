import test from "node:test";
import assert from "node:assert/strict";
import { InputError, monthlySummary, parseDraft, serializeCsv, validateDraft } from "../src/lib/expenses.ts";

const rows = [
  { id: "1", amount: 10000, type: "income", category: "Salary", date: "2026-12-01", note: "Pay" },
  { id: "2", amount: 123.45, type: "expense", category: "Food", date: "2026-12-03", note: "Lunch" },
  { id: "3", amount: 76.55, type: "expense", category: "Food", date: "2026-12-04", note: "Tea" },
  { id: "4", amount: 500, type: "expense", category: "Travel", date: "2026-11-30", note: "Cab" }
];
test("monthly totals include only the requested month", () => {
  const result = monthlySummary(rows, "2026-12");
  assert.equal(result.income, 10000);
  assert.equal(result.expenses, 200);
  assert.equal(result.balance, 9800);
  assert.equal(result.breakdown.find(item => item.name === "Food").value, 200);
});
test("empty months return zero totals", () => {
  const result = monthlySummary(rows, "2027-01");
  assert.equal(result.balance, 0);
  assert.equal(result.expenses, 0);
});
test("draft validation rejects invalid values", () => {
  const draft = { amount: 12.50, type: "expense", category: "Food", date: "2026-12-03", note: "Lunch" };
  assert.equal(validateDraft(draft), null);
  assert.ok(validateDraft({ ...draft, amount: 0 }));
  assert.ok(validateDraft({ ...draft, amount: 1.234 }));
  assert.ok(validateDraft({ ...draft, date: "2026-02-31" }));
  assert.ok(validateDraft({ ...draft, category: "Salary" }));
  assert.ok(validateDraft({ ...draft, note: "a".repeat(201) }));
});
test("CSV includes selected rows and quotes notes", () => {
  const csv = serializeCsv([{ ...rows[1], note: 'Lunch, "special"' }]);
  assert.equal(csv, 'Date,Type,Category,Amount,Note\r\n"2026-12-03","expense","Food","123.45","Lunch, ""special"""');
});
test("API input accepts decimal strings and rejects malformed values", () => {
  const input = { amount: "250.00", type: "expense", category: "Food", date: "2026-12-15", note: " Lunch " };
  assert.deepEqual(parseDraft(input), { ...input, amount: 250, note: "Lunch" });
  for (const bad of [{ amount: "-1" }, { amount: "1.234" }, { amount: "1e3" }, { amount: null }, { type: "gift" }, { note: 5 }]) {
    assert.throws(() => parseDraft({ ...input, ...bad }), InputError);
  }
});
test("partial edits are validated against the whole transaction", () => {
  const current = { amount: 250, type: "expense", category: "Food", date: "2026-12-15", note: "Lunch" };
  assert.deepEqual(parseDraft({ amount: "99.5" }, current), { ...current, amount: 99.5 });
  assert.throws(() => parseDraft({ type: "income" }, current), InputError);
});

import { NextResponse } from "next/server";
import { requireUserId, respond } from "@/lib/api";
import { today } from "@/lib/expenses";
import { getMonthlySummary } from "@/lib/transaction-repository";

export async function GET() {
  return respond(async () => {
    const summary = await getMonthlySummary(await requireUserId(), today().slice(0, 7));
    return NextResponse.json({
      income: summary.income.toFixed(2),
      expenses: summary.expenses.toFixed(2),
      balance: summary.balance.toFixed(2),
      expenseByCategory: summary.breakdown
        .filter(item => item.value > 0)
        .map(item => ({ category: item.name, amount: item.value.toFixed(2) })),
    });
  });
}

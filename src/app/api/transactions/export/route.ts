import type { NextRequest } from "next/server";
import { readFilters, requireUserId, respond } from "@/lib/api";
import { serializeCsv } from "@/lib/expenses";
import { listTransactions } from "@/lib/transaction-repository";

export async function GET(request: NextRequest) {
  return respond(async () => {
    const userId = await requireUserId();
    const rows = await listTransactions(userId, readFilters(request));
    // The byte-order mark lets Excel detect UTF-8.
    return new Response("\uFEFF" + serializeCsv(rows), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="transactions.csv"',
      },
    });
  });
}

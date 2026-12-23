import { NextResponse, type NextRequest } from "next/server";
import { readFilters, readJson, requireUserId, respond, toResponse } from "@/lib/api";
import { createTransaction, listTransactions } from "@/lib/transaction-repository";
import { parseDraft } from "@/lib/expenses";

export async function GET(request: NextRequest) {
  return respond(async () => {
    const userId = await requireUserId();
    const rows = await listTransactions(userId, readFilters(request));
    return NextResponse.json(rows.map(toResponse));
  });
}

export async function POST(request: NextRequest) {
  return respond(async () => {
    const userId = await requireUserId();
    const created = await createTransaction(userId, parseDraft(await readJson(request)));
    return NextResponse.json(toResponse(created), { status: 201 });
  });
}

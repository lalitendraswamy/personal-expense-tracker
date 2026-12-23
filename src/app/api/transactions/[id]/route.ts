import { NextResponse, type NextRequest } from "next/server";
import { failure, readJson, requireUserId, respond, toResponse } from "@/lib/api";
import { deleteTransaction, updateTransaction } from "@/lib/transaction-repository";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Context) {
  return respond(async () => {
    const userId = await requireUserId();
    const { id } = await params;
    const updated = await updateTransaction(userId, id, await readJson(request));
    return updated ? NextResponse.json(toResponse(updated)) : failure(404, "Transaction not found.");
  });
}

export async function DELETE(_request: NextRequest, { params }: Context) {
  return respond(async () => {
    const userId = await requireUserId();
    const { id } = await params;
    return await deleteTransaction(userId, id)
      ? new NextResponse(null, { status: 204 })
      : failure(404, "Transaction not found.");
  });
}

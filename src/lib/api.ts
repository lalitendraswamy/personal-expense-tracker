import "server-only";
import { ObjectId } from "mongodb";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser, isValidEmail, normalizeEmail } from "@/lib/auth";
import { InputError, type Transaction, type TransactionFilters } from "@/lib/expenses";

class UnauthorizedError extends Error {}

/** Runs a route handler and maps errors to the documented status codes. */
export async function respond(handler: () => Promise<Response>): Promise<Response> {
  try {
    return await handler();
  } catch (error) {
    if (error instanceof InputError) return failure(400, error.message);
    if (error instanceof UnauthorizedError) return failure(401, "Sign in to continue.");
    console.error(error);
    return failure(500, "Something went wrong. Please try again.");
  }
}

export function failure(status: number, message: string) {
  return NextResponse.json({ error: message }, { status });
}

export async function requireUserId() {
  const user = await getCurrentUser();
  if (!user) throw new UnauthorizedError();
  return new ObjectId(user.id);
}

export async function readJson(request: NextRequest): Promise<Record<string, unknown>> {
  // Requiring JSON also stops cross-site HTML forms from posting here.
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    throw new InputError("Send a JSON request body.");
  }
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new InputError("Send a valid JSON object.");
  }
  return body as Record<string, unknown>;
}

export async function readCredentials(request: NextRequest) {
  const { email, password } = await readJson(request);
  if (typeof email !== "string" || !isValidEmail(normalizeEmail(email))) {
    throw new InputError("Enter a valid email address.");
  }
  if (typeof password !== "string" || !password) throw new InputError("Enter your password.");
  return { email, password };
}

export function readFilters(request: NextRequest): TransactionFilters {
  const params = request.nextUrl.searchParams;
  const get = (name: string) => params.get(name) || undefined;
  return {
    search: get("search"), type: get("type"), category: get("category"),
    from: get("from"), to: get("to"),
  };
}

export function toResponse(transaction: Transaction) {
  return { ...transaction, amount: transaction.amount.toFixed(2) };
}

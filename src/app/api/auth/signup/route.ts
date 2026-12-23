import { NextResponse, type NextRequest } from "next/server";
import { failure, readCredentials, respond } from "@/lib/api";
import { isValidPassword, register } from "@/lib/auth";

export async function POST(request: NextRequest) {
  return respond(async () => {
    const { email, password } = await readCredentials(request);
    if (!isValidPassword(password)) return failure(400, "Use a password of 8 to 128 characters.");
    const user = await register(email, password);
    if (!user) return failure(400, "An account with this email already exists.");
    return NextResponse.json({ user }, { status: 201 });
  });
}

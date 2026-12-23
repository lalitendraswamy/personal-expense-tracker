import { NextResponse, type NextRequest } from "next/server";
import { failure, readCredentials, respond } from "@/lib/api";
import { isValidPassword, login } from "@/lib/auth";

export async function POST(request: NextRequest) {
  return respond(async () => {
    const { email, password } = await readCredentials(request);
    const user = isValidPassword(password) ? await login(email, password) : null;
    if (!user) return failure(401, "Check your email and password and try again.");
    return NextResponse.json({ user });
  });
}

import { NextResponse } from "next/server";
import { respond } from "@/lib/api";
import { clearAccessToken } from "@/lib/auth";

export async function POST() {
  return respond(async () => {
    await clearAccessToken();
    return NextResponse.json({ success: true });
  });
}

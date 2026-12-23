import "server-only";
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { ObjectId } from "mongodb";
import { ACCESS_TOKEN_SECONDS, signAccessToken, verifyAccessToken } from "@/lib/jwt";
import { getDatabase } from "@/lib/mongodb";

const scrypt = promisify(scryptCallback);
const ACCESS_TOKEN_COOKIE = "paisa_access_token";
const PASSWORD_KEY_LENGTH = 64;

type UserDocument = {
  _id: ObjectId;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  createdAt: Date;
  updatedAt: Date;
};

export type AuthUser = {
  id: string;
  email: string;
};

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

export function isValidPassword(password: string) {
  return password.length >= 8 && password.length <= 128;
}

async function hashPassword(password: string, salt: string) {
  return await scrypt(password, salt, PASSWORD_KEY_LENGTH) as Buffer;
}

async function users() {
  return (await getDatabase()).collection<UserDocument>("users");
}

async function setAccessToken(userId: ObjectId) {
  const token = await signAccessToken(userId.toHexString());
  (await cookies()).set(ACCESS_TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ACCESS_TOKEN_SECONDS,
  });
}

/** Creates the account and signs it in. Returns null when the email is taken. */
export async function register(email: string, password: string): Promise<AuthUser | null> {
  const passwordSalt = randomBytes(16).toString("hex");
  const now = new Date();
  const user: UserDocument = {
    _id: new ObjectId(),
    email: normalizeEmail(email),
    passwordHash: (await hashPassword(password, passwordSalt)).toString("hex"),
    passwordSalt,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await (await users()).insertOne(user);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) return null;
    throw error;
  }

  await setAccessToken(user._id);
  return { id: user._id.toHexString(), email: user.email };
}

/** Signs in and returns the user, or null when the credentials do not match. */
export async function login(email: string, password: string): Promise<AuthUser | null> {
  const user = await (await users()).findOne({ email: normalizeEmail(email) });
  // Hash even for unknown emails so response time does not reveal which exist.
  const candidate = await hashPassword(password, user?.passwordSalt ?? "unknown-account");
  if (!user) return null;

  const expected = Buffer.from(user.passwordHash, "hex");
  if (expected.length !== candidate.length || !timingSafeEqual(expected, candidate)) return null;

  await setAccessToken(user._id);
  return { id: user._id.toHexString(), email: user.email };
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const token = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!token) return null;

  const userId = await verifyAccessToken(token);
  if (!userId || !ObjectId.isValid(userId)) return null;

  const user = await (await users()).findOne({ _id: new ObjectId(userId) });
  return user ? { id: user._id.toHexString(), email: user.email } : null;
}

export async function clearAccessToken() {
  (await cookies()).delete(ACCESS_TOKEN_COOKIE);
}

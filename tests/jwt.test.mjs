import test from "node:test";
import assert from "node:assert/strict";
import { SignJWT } from "jose";
import { signAccessToken, verifyAccessToken } from "../src/lib/jwt.ts";

const secret = "test-only-secret-that-is-longer-than-32-characters";
const key = value => new TextEncoder().encode(value);
const token = (signingSecret, expires) => new SignJWT({}).setProtectedHeader({ alg: "HS256" })
  .setSubject("user").setIssuer("paisa").setAudience("paisa-web").setExpirationTime(expires).sign(key(signingSecret));

test.beforeEach(() => { process.env.JWT_SECRET = secret; });

test("a signed token identifies its user", async () => {
  assert.equal(await verifyAccessToken(await signAccessToken("user")), "user");
});
test("expired, forged and malformed tokens are rejected", async () => {
  assert.equal(await verifyAccessToken(await token(secret, "1h")), "user");
  assert.equal(await verifyAccessToken(await token(secret, Math.floor(Date.now() / 1000) - 60)), null);
  assert.equal(await verifyAccessToken(await token("x".repeat(40), "1h")), null);
  assert.equal(await verifyAccessToken("not-a-token"), null);
});
test("a missing or short secret fails instead of signing weakly", async () => {
  process.env.JWT_SECRET = "short";
  await assert.rejects(signAccessToken("user"), /JWT_SECRET/);
});

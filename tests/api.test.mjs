// Runs against a started app: TEST_BASE_URL=http://localhost:3000 npm run test:api
// It creates two throwaway accounts, so point the app at a test database.
import test from "node:test";
import assert from "node:assert/strict";

const base = process.env.TEST_BASE_URL;
const options = { skip: base ? false : "TEST_BASE_URL is not set" };
const password = "correct-horse-battery";
const lunch = { amount: "250.10", type: "expense", category: "Food", date: "2026-12-15", note: "Lunch, (team)" };

function client() {
  let cookie = "";
  return async (method, path, body) => {
    const response = await fetch(base + path, {
      method, redirect: "manual",
      headers: { cookie, ...(body === undefined ? {} : { "content-type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const set = response.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    const text = await response.text();
    const json = response.headers.get("content-type")?.includes("json");
    return { status: response.status, headers: response.headers, body: json ? JSON.parse(text) : text };
  };
}
const newEmail = name => `${name}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`;
async function account(name) {
  const call = client();
  const email = newEmail(name);
  assert.equal((await call("POST", "/api/auth/signup", { email, password })).status, 201);
  return { call, email };
}
const istToday = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

test("protected pages and endpoints require sign-in", options, async () => {
  const call = client();
  for (const [method, path] of [["GET", "/api/transactions"], ["POST", "/api/transactions"], ["GET", "/api/summary"],
    ["GET", "/api/transactions/export"], ["PATCH", "/api/transactions/" + "a".repeat(24)], ["DELETE", "/api/transactions/" + "a".repeat(24)]]) {
    assert.equal((await call(method, path)).status, 401, `${method} ${path}`);
  }
  for (const path of ["/", "/transactions"]) {
    const response = await call("GET", path);
    assert.equal(response.status, 307);
    assert.equal(response.headers.get("location"), "/login");
  }
});

test("signup, logout and login", options, async () => {
  const { call, email } = await account("auth");
  assert.equal((await call("GET", "/")).status, 200);
  assert.equal((await client()("POST", "/api/auth/signup", { email: email.toUpperCase(), password })).status, 400);
  assert.equal((await client()("POST", "/api/auth/signup", { email: newEmail("short"), password: "short" })).status, 400);
  assert.equal((await call("POST", "/api/auth/logout")).status, 200);
  assert.equal((await call("GET", "/api/transactions")).status, 401);
  assert.equal((await call("POST", "/api/auth/login", { email, password: "wrong-password" })).status, 401);
  assert.equal((await call("POST", "/api/auth/login", { email: { $ne: null }, password })).status, 400);
  const signedIn = await call("POST", "/api/auth/login", { email, password });
  assert.equal(signedIn.status, 200);
  assert.match(signedIn.headers.get("set-cookie"), /=ey[^;]+\.[^;]+\.[^;]+;.*HttpOnly/i);
  assert.equal((await call("GET", "/api/transactions")).status, 200);
});

test("transactions: create, edit, filter, summarise, export and delete", options, async () => {
  const { call } = await account("crud");
  assert.deepEqual((await call("GET", "/api/transactions")).body, []);
  assert.deepEqual((await call("GET", "/api/summary")).body,
    { income: "0.00", expenses: "0.00", balance: "0.00", expenseByCategory: [] });

  const created = await call("POST", "/api/transactions", lunch);
  assert.equal(created.status, 201);
  const { id, ...fields } = created.body;
  assert.deepEqual(fields, lunch);
  for (const bad of [{ amount: "0" }, { amount: "1.234" }, { category: "Salary" }, { date: "2026-02-31" }, { note: "a".repeat(201) }]) {
    assert.equal((await call("POST", "/api/transactions", { ...lunch, ...bad })).status, 400, JSON.stringify(bad));
  }
  await call("POST", "/api/transactions", { amount: "1000.00", type: "income", category: "Salary", date: istToday, note: "Pay" });
  await call("POST", "/api/transactions", { amount: "0.30", type: "expense", category: "Travel", date: istToday, note: "Bus" });
  await call("POST", "/api/transactions", { amount: "5.00", type: "expense", category: "Bills", date: "2020-01-31", note: "Old" });

  const all = (await call("GET", "/api/transactions")).body;
  assert.deepEqual(all.map(row => row.date), all.map(row => row.date).toSorted().reverse());
  const list = async query => (await call("GET", "/api/transactions?" + query)).body.map(row => row.note);
  assert.deepEqual(await list("search=" + encodeURIComponent("(TEAM)")), ["Lunch, (team)"]);
  assert.deepEqual(await list("type=expense&category=Bills&from=2020-01-31&to=2020-01-31"), ["Old"]);
  assert.deepEqual(await list("search=.*"), []);
  for (const bad of ["type=gift", "category=Pets", "from=2026-02-31", "from=2026-12-02&to=2026-12-01"]) {
    assert.equal((await call("GET", "/api/transactions?" + bad)).status, 400, bad);
  }

  const edited = await call("PATCH", "/api/transactions/" + id, { amount: "300.00", date: "2020-02-01" });
  assert.equal(edited.status, 200);
  assert.deepEqual(edited.body, { ...lunch, id, amount: "300.00", date: "2020-02-01" });
  assert.equal((await call("PATCH", "/api/transactions/" + id, { type: "income" })).status, 400);
  assert.equal((await call("PATCH", "/api/transactions/nope", { amount: "1" })).status, 400);

  assert.deepEqual((await call("GET", "/api/summary")).body, {
    income: "1000.00", expenses: "0.30", balance: "999.70", expenseByCategory: [{ category: "Travel", amount: "0.30" }]
  });
  const csv = await call("GET", "/api/transactions/export?category=Food");
  assert.match(csv.headers.get("content-disposition"), /attachment/);
  assert.equal(csv.body.replace("\uFEFF", ""), 'Date,Type,Category,Amount,Note\r\n"2020-02-01","expense","Food","300.00","Lunch, (team)"');

  assert.equal((await call("DELETE", "/api/transactions/" + id)).status, 204);
  assert.equal((await call("DELETE", "/api/transactions/" + id)).status, 404);
});

test("accounts cannot reach each other's transactions", options, async () => {
  const owner = await account("owner");
  const other = await account("other");
  const { id } = (await owner.call("POST", "/api/transactions", lunch)).body;
  assert.deepEqual((await other.call("GET", "/api/transactions")).body, []);
  assert.equal((await other.call("PATCH", "/api/transactions/" + id, { amount: "1.00" })).status, 404);
  assert.equal((await other.call("DELETE", "/api/transactions/" + id)).status, 404);
  assert.equal((await owner.call("GET", "/api/transactions")).body[0].amount, "250.10");
});

/* Local test: fake D1 + stubbed GitHub. Run: node test/worker.test.mjs */
import worker from "../src/index.js";
import assert from "node:assert";

const rows = new Map(); // `${uid}:${problem}` -> row
const DB = {
  prepare(sql) {
    return {
      _bind: [],
      bind(...a) { this._bind = a; return this; },
      async run() {
        if (sql.startsWith("DELETE")) rows.delete(this._bind[0] + ":" + this._bind[1]);
        else if (sql.startsWith("INSERT")) {
          const [uid, login, problem, choice, at] = this._bind;
          rows.set(uid + ":" + problem, { user_id: uid, login, problem_id: problem, choice, updated_at: at });
        }
        return { success: true };
      },
      async all() {
        if (sql.includes("GROUP BY")) {
          const agg = {};
          for (const r of rows.values()) {
            const k = r.problem_id + ":" + r.choice;
            agg[k] = agg[k] || { problem_id: r.problem_id, choice: r.choice, n: 0 };
            agg[k].n++;
          }
          return { results: Object.values(agg) };
        }
        return { results: [...rows.values()].filter((r) => r.user_id === this._bind[0]) };
      },
    };
  },
};
const env = {
  DB, SITE_ORIGIN: "https://stillproblem.my.id",
  GITHUB_CLIENT_ID: "test-client", GITHUB_CLIENT_SECRET: "test-secret",
  SESSION_SECRET: "test-session-secret",
};
let ghUser = { id: 111, login: "alice" };
globalThis.fetch = async (url) => {
  if (String(url).includes("access_token"))
    return Response.json({ access_token: "tok" });
  if (String(url).includes("api.github.com/user"))
    return Response.json(ghUser);
  throw new Error("unexpected fetch " + url);
};
const base = "https://stillproblem-vote.example.workers.dev";
async function loginVote(problem, choice) {
  const start = await worker.fetch(new Request(
    `${base}/auth/start?problem=${problem}&choice=${choice}&mode=popup&return=` +
    encodeURIComponent("https://stillproblem.my.id/problem/x/")), env);
  assert.equal(start.status, 302);
  const loc = start.headers.get("Location");
  assert.ok(loc.startsWith("https://github.com/login/oauth/authorize"));
  assert.ok(!loc.includes("scope="), "no scope requested: public identity only");
  const state = new URL(loc).searchParams.get("state");
  const cookies = start.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  const cb = await worker.fetch(new Request(
    `${base}/auth/callback?code=abc&state=${state}`,
    { headers: { Cookie: cookies } }), env);
  assert.equal(cb.status, 200);
  const html = await cb.text();
  const m = html.match(/var p=(\{.*?\});/s);
  assert.ok(m, "popup payload present");
  return JSON.parse(m[1]);
}

// 1. First vote via popup login is recorded, totals live.
let p = await loginVote("p37", "agree");
assert.equal(p.login, "alice");
assert.deepEqual(p.totals, { p37: { agree: 1, disagree: 0 } });
assert.deepEqual(p.mine, { p37: "agree" });
const token = p.token;

// 2. Duplicate same vote does not double-count.
let r = await worker.fetch(new Request(base + "/vote", {
  method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
  body: JSON.stringify({ problem: "p37", choice: "agree" }),
}), env);
assert.deepEqual((await r.json()).totals, { p37: { agree: 1, disagree: 0 } });

// 3. Changing sides moves the vote.
r = await worker.fetch(new Request(base + "/vote", {
  method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
  body: JSON.stringify({ problem: "p37", choice: "disagree" }),
}), env);
assert.deepEqual((await r.json()).totals, { p37: { agree: 0, disagree: 1 } });

// 4. Second account -> 50/50.
ghUser = { id: 222, login: "bob" };
p = await loginVote("p37", "agree");
assert.deepEqual(p.totals, { p37: { agree: 1, disagree: 1 } });

// 5. Undo deletes.
r = await worker.fetch(new Request(base + "/vote", {
  method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
  body: JSON.stringify({ problem: "p37", choice: null }),
}), env);
assert.deepEqual((await r.json()).totals, { p37: { agree: 1, disagree: 0 } });

// 6. Bad state / bad return / no session are rejected.
r = await worker.fetch(new Request(base + "/auth/callback?code=x&state=nope"), env);
assert.equal(r.status, 400);
r = await worker.fetch(new Request(
  base + "/auth/start?problem=p37&choice=agree&return=" +
  encodeURIComponent("https://evil.example/")), env);
assert.equal(r.status, 400);
r = await worker.fetch(new Request(base + "/vote", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ problem: "p37", choice: "agree" }),
}), env);
assert.equal(r.status, 401);

// 7. Totals endpoint.
r = await worker.fetch(new Request(base + "/totals"), env);
assert.deepEqual((await r.json()).totals, { p37: { agree: 1, disagree: 0 } });

console.log("worker tests: all passed");

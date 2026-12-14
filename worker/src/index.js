/* StillProblem vote receiver — Cloudflare Worker (free tier) + D1.
 *
 * Flow: site vote click -> popup GET /auth/start -> GitHub sign-in
 * (OAuth App, NO scopes: public identity only, no repo/email access)
 * -> GET /auth/callback exchanges the code with the app secret held
 * here as a Worker secret, reads the voter's public GitHub id/login,
 * records the pending vote, and returns to the site. Later votes use
 * POST /vote with the signed session token. One account = one vote
 * per problem, enforced by the D1 primary key.
 *
 * Secrets (Worker secrets, never in this repo):
 *   GITHUB_CLIENT_SECRET, SESSION_SECRET
 * Vars: GITHUB_CLIENT_ID, SITE_ORIGIN (https://stillproblem.my.id)
 * Binding: DB (D1, see schema.sql)
 */

const PROBLEM_RE = /^p\d{1,6}$/;
const SESSION_DAYS = 30;
const hits = new Map(); // best-effort per-isolate rate limit

function b64url(bytes) {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64urlDecode(str) {
  str = str.replace(/-/g, "+").replace(/_/g, "/");
  while (str.length % 4) str += "=";
  const bin = atob(str);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function hmac(secret, data) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  return key;
}
async function sign(secret, payloadObj) {
  const body = b64url(new TextEncoder().encode(JSON.stringify(payloadObj)));
  const key = await hmac(secret);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return body + "." + b64url(sig);
}
async function verify(secret, token) {
  if (!token || typeof token !== "string") return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  try {
    const key = await hmac(secret);
    const ok = await crypto.subtle.verify(
      "HMAC", key, b64urlDecode(sig), new TextEncoder().encode(body));
    if (!ok) return null;
    const payload = JSON.parse(new TextDecoder().decode(b64urlDecode(body)));
    if (payload.exp && payload.exp < Date.now()) return null;
    return payload;
  } catch { return null; }
}
function cors(env, req) {
  const origin = req.headers.get("Origin") || "";
  const allowed = [env.SITE_ORIGIN, "http://localhost:8000", "http://127.0.0.1:8000"];
  return {
    "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : env.SITE_ORIGIN,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Vary": "Origin",
  };
}
function json(env, req, obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json", ...cors(env, req) },
  });
}
function rateLimited(key, limit = 30) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < 60000);
  arr.push(now);
  hits.set(key, arr);
  return arr.length > limit;
}
function validReturn(env, url) {
  try {
    const u = new URL(url);
    return u.origin === env.SITE_ORIGIN ||
      u.origin === "http://localhost:8000" || u.origin === "http://127.0.0.1:8000";
  } catch { return false; }
}
async function totals(env) {
  const rows = await env.DB.prepare(
    "SELECT problem_id, choice, COUNT(*) AS n FROM votes GROUP BY problem_id, choice"
  ).all();
  const out = {};
  for (const r of rows.results || []) {
    out[r.problem_id] = out[r.problem_id] || { agree: 0, disagree: 0 };
    out[r.problem_id][r.choice] = r.n;
  }
  return out;
}
async function recordVote(env, user, problem, choice) {
  if (choice === null) {
    await env.DB.prepare("DELETE FROM votes WHERE user_id = ? AND problem_id = ?")
      .bind(user.id, problem).run();
  } else {
    await env.DB.prepare(
      `INSERT INTO votes (user_id, login, problem_id, choice, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, problem_id)
       DO UPDATE SET choice = excluded.choice, login = excluded.login,
                     updated_at = excluded.updated_at`
    ).bind(user.id, user.login, problem, choice, Date.now()).run();
  }
}
async function myVotes(env, userId) {
  const rows = await env.DB.prepare(
    "SELECT problem_id, choice FROM votes WHERE user_id = ?").bind(userId).all();
  const out = {};
  for (const r of rows.results || []) out[r.problem_id] = r.choice;
  return out;
}
function cookie(name, value, maxAge) {
  return `${name}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}
function readCookie(req, name) {
  const m = (req.headers.get("Cookie") || "").match(new RegExp(name + "=([^;]+)"));
  return m ? decodeURIComponent(m[1]) : null;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors(env, req) });
    }
    const ip = req.headers.get("CF-Connecting-IP") || "unknown";

    if (url.pathname === "/health") return json(env, req, { ok: true });
    if (url.pathname === "/totals" && req.method === "GET") {
      return json(env, req, { totals: await totals(env) });
    }

    if (url.pathname === "/auth/start" && req.method === "GET") {
      if (rateLimited("auth:" + ip, 20)) return json(env, req, { error: "slow down" }, 429);
      const problem = url.searchParams.get("problem") || "";
      const choice = url.searchParams.get("choice") || "";
      const ret = url.searchParams.get("return") || env.SITE_ORIGIN + "/";
      const mode = url.searchParams.get("mode") === "popup" ? "popup" : "redirect";
      if (!PROBLEM_RE.test(problem) || !["agree", "disagree"].includes(choice) ||
          !validReturn(env, ret)) {
        return json(env, req, { error: "bad vote" }, 400);
      }
      const state = b64url(crypto.getRandomValues(new Uint8Array(24)));
      const pending = await sign(env.SESSION_SECRET, {
        problem, choice, return: ret, mode, exp: Date.now() + 600000,
      });
      const auth = new URL("https://github.com/login/oauth/authorize");
      auth.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
      auth.searchParams.set("redirect_uri", url.origin + "/auth/callback");
      auth.searchParams.set("state", state);
      /* No scope: public identity only. No repo, no email. */
      const res = new Response(null, { status: 302, headers: { Location: auth.toString() } });
      res.headers.append("Set-Cookie", cookie("sp_state", state, 600));
      res.headers.append("Set-Cookie", cookie("sp_pending", pending, 600));
      return res;
    }

    if (url.pathname === "/auth/callback" && req.method === "GET") {
      const code = url.searchParams.get("code") || "";
      const state = url.searchParams.get("state") || "";
      const pending = await verify(env.SESSION_SECRET, readCookie(req, "sp_pending") || "");
      if (!code || !state || state !== readCookie(req, "sp_state") || !pending) {
        return json(env, req, { error: "sign-in expired, please vote again" }, 400);
      }
      const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          client_id: env.GITHUB_CLIENT_ID,
          client_secret: env.GITHUB_CLIENT_SECRET,
          code,
          redirect_uri: url.origin + "/auth/callback",
        }),
      });
      const tokenData = await tokenRes.json().catch(() => ({}));
      if (!tokenData.access_token) {
        return json(env, req, { error: "GitHub sign-in failed" }, 502);
      }
      const userRes = await fetch("https://api.github.com/user", {
        headers: {
          Authorization: "Bearer " + tokenData.access_token,
          Accept: "application/vnd.github+json",
          "User-Agent": "StillProblem-vote",
        },
      });
      const user = await userRes.json().catch(() => ({}));
      if (!user.id || !user.login) return json(env, req, { error: "GitHub profile failed" }, 502);

      await recordVote(env, user, pending.problem, pending.choice);
      const session = await sign(env.SESSION_SECRET, {
        uid: user.id, login: user.login,
        exp: Date.now() + SESSION_DAYS * 86400000,
      });
      const payload = {
        type: "sp-vote", token: session, login: user.login,
        problem: pending.problem, choice: pending.choice,
        totals: await totals(env), mine: await myVotes(env, user.id),
      };
      const clear = [cookie("sp_state", "", 0), cookie("sp_pending", "", 0)];
      if (pending.mode === "popup") {
        const html = `<!doctype html><meta charset="utf-8"><title>Vote counted</title>
<body style="font-family:monospace;background:#000;color:#fff;text-align:center;padding:3em">
<p>Vote counted. Returning…</p><script>
var p=${JSON.stringify(payload)};
if(window.opener){window.opener.postMessage(p,${JSON.stringify(env.SITE_ORIGIN)});window.close();}
else{location.replace(${JSON.stringify(pending.return)}+"#sp_token="+encodeURIComponent(p.token));}
</script></body>`;
        const res = new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
        clear.forEach((c) => res.headers.append("Set-Cookie", c));
        return res;
      }
      const back = new URL(pending.return);
      back.hash = "sp_token=" + encodeURIComponent(session);
      const res = new Response(null, { status: 302, headers: { Location: back.toString() } });
      clear.forEach((c) => res.headers.append("Set-Cookie", c));
      return res;
    }

    if (url.pathname === "/vote" && req.method === "POST") {
      const auth = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
      const session = await verify(env.SESSION_SECRET, auth);
      if (!session) return json(env, req, { error: "sign in first" }, 401);
      if (rateLimited("vote:" + session.uid, 30)) {
        return json(env, req, { error: "slow down" }, 429);
      }
      const body = await req.json().catch(() => ({}));
      if (!PROBLEM_RE.test(body.problem || "") ||
          ![null, "agree", "disagree"].includes(body.choice ?? null)) {
        return json(env, req, { error: "bad vote" }, 400);
      }
      await recordVote(env, { id: session.uid, login: session.login },
                       body.problem, body.choice ?? null);
      return json(env, req, {
        login: session.login, totals: await totals(env),
        mine: await myVotes(env, session.uid),
      });
    }

    if (url.pathname === "/me" && req.method === "GET") {
      const auth = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
      const session = await verify(env.SESSION_SECRET, auth);
      if (!session) return json(env, req, { error: "sign in first" }, 401);
      return json(env, req, { login: session.login, mine: await myVotes(env, session.uid) });
    }

    return json(env, req, { error: "not found" }, 404);
  },
};

/* StillProblem popup GitHub vote.
 *
 * Inactive until WORKER_URL is set at activation (see worker/README.md).
 * While inactive the site keeps the previous flow exactly: browser vote
 * plus "Make my vote count" prefilled GitHub form.
 *
 * Active flow: tap a vote -> GitHub sign-in popup (public identity
 * only) -> vote recorded by the worker -> popup closes, percentage is
 * live for everyone. Later votes post directly with the session token.
 */
(function () {
  var WORKER_URL = ""; /* activation: "https://stillproblem-vote.<account>.workers.dev" */
  var TOKEN_KEY = "sp-vote-token";
  var state = { totals: null, mine: null, login: null };
  var listeners = [];
  function emit() {
    listeners.forEach(function (fn) { try { fn(state); } catch (e) {} });
    try { document.dispatchEvent(new CustomEvent("sp-vote-ready")); } catch (e) {}
  }
  function token() {
    try { return localStorage.getItem(TOKEN_KEY) || ""; } catch (e) { return ""; }
  }
  function saveToken(t) {
    try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); }
    catch (e) {}
  }
  /* Mobile redirect flow returns with #sp_token=... in the fragment. */
  if (location.hash.indexOf("sp_token=") >= 0) {
    var m = location.hash.match(/sp_token=([^&]+)/);
    if (m) saveToken(decodeURIComponent(m[1]));
    history.replaceState(null, "", location.pathname + location.search);
  }
  function refresh() {
    if (!WORKER_URL) return Promise.resolve(state);
    var jobs = [fetch(WORKER_URL + "/totals").then(function (r) { return r.json(); })
      .then(function (j) { state.totals = j.totals || {}; })];
    if (token()) {
      jobs.push(fetch(WORKER_URL + "/me", {
        headers: { Authorization: "Bearer " + token() },
      }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) { state.login = j.login; state.mine = j.mine || {}; })
        .catch(function () { saveToken(""); state.login = null; state.mine = null; }));
    }
    return Promise.all(jobs).then(function () { emit(); return state; })
      .catch(function () { return state; });
  }
  function cast(id, choice) {
    /* choice: "agree" | "disagree" | null (undo). Resolves with state,
       or {redirecting:true} when the same tab leaves for GitHub. */
    if (!WORKER_URL) return Promise.reject(new Error("inactive"));
    if (token()) {
      return fetch(WORKER_URL + "/vote", {
        method: "POST",
        headers: { Authorization: "Bearer " + token(), "Content-Type": "application/json" },
        body: JSON.stringify({ problem: id, choice: choice }),
      }).then(function (r) { if (!r.ok) throw new Error("vote failed"); return r.json(); })
        .then(function (j) {
          state.totals = j.totals; state.mine = j.mine; state.login = j.login;
          emit(); return state;
        });
    }
    if (!choice) return Promise.resolve(state); /* nothing recorded yet */
    var ret = location.origin + location.pathname + location.search;
    var start = WORKER_URL + "/auth/start?problem=" + encodeURIComponent(id) +
      "&choice=" + choice + "&return=" + encodeURIComponent(ret);
    var popup = window.open(start + "&mode=popup", "sp-github-vote",
      "width=520,height=640,menubar=no,toolbar=no");
    if (!popup) { location.href = start + "&mode=redirect"; return Promise.resolve({ redirecting: true }); }
    return new Promise(function (resolve, reject) {
      var timer = setTimeout(function () { cleanup(); reject(new Error("timeout")); }, 180000);
      function cleanup() {
        clearTimeout(timer);
        window.removeEventListener("message", onMsg);
      }
      function onMsg(e) {
        if (e.origin !== new URL(WORKER_URL).origin) return;
        if (!e.data || e.data.type !== "sp-vote") return;
        cleanup();
        saveToken(e.data.token);
        state.totals = e.data.totals; state.mine = e.data.mine; state.login = e.data.login;
        emit(); resolve(state);
      }
      window.addEventListener("message", onMsg);
    });
  }
  window.SPVote = {
    configured: !!WORKER_URL,
    state: state,
    onReady: function (fn) { listeners.push(fn); },
    refresh: refresh,
    cast: cast,
    /* Live public count for one problem, or null while inactive/loading. */
    totalsFor: function (id) {
      return state.totals ? (state.totals[id] || { agree: 0, disagree: 0 }) : null;
    },
    mineFor: function (id) {
      return state.mine ? (state.mine[id] || null) : undefined;
    },
  };
  refresh();
})();

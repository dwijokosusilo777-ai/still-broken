/* StillProblem — Microsoft Clarity, loaded only after visitor consent.
   Project 102m40kkiai, masking set to Strict in the Clarity dashboard.
   Choice is stored in localStorage; declining is as easy as accepting. */
(function () {
  "use strict";
  var KEY = "sp-clarity-consent-v1";
  var loaded = false;

  function stored() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function store(value) {
    try { localStorage.setItem(KEY, value); } catch (e) {}
  }

  function loadClarity() {
    if (loaded) return;
    loaded = true;
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, "clarity", "script", "102m40kkiai");
    if (window.clarity) {
      window.clarity("consentv2", {
        ad_Storage: "denied",
        analytics_Storage: "granted"
      });
    }
  }

  function banner() {
    if (document.getElementById("sp-consent")) return;
    var bar = document.createElement("div");
    bar.id = "sp-consent";
    bar.setAttribute("role", "dialog");
    bar.setAttribute("aria-label", "Analytics consent");
    bar.style.cssText =
      "position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;" +
      "max-width:560px;margin:0 auto;background:#14181f;color:#f2ead8;" +
      "border:1px solid #3a4152;border-radius:12px;padding:14px 16px;" +
      "font:14px/1.5 'IBM Plex Mono',monospace;box-shadow:0 8px 30px rgba(0,0,0,.45)";
    bar.innerHTML =
      '<p style="margin:0 0 10px">We use Microsoft Clarity to see how visitors ' +
      'use this site (clicks and scrolling, text masked). It only runs if you ' +
      'agree. <a href="/privacy.html" style="color:#f5e6a8">Privacy policy</a></p>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
      '<button type="button" id="sp-consent-yes" style="flex:1;min-width:120px;' +
      'padding:10px;border:0;border-radius:8px;background:#f5e6a8;color:#14181f;' +
      'font:inherit;font-weight:700;cursor:pointer">Accept</button>' +
      '<button type="button" id="sp-consent-no" style="flex:1;min-width:120px;' +
      'padding:10px;border:1px solid #3a4152;border-radius:8px;background:transparent;' +
      'color:#f2ead8;font:inherit;font-weight:700;cursor:pointer">Decline</button></div>';
    document.body.appendChild(bar);
    document.getElementById("sp-consent-yes").addEventListener("click", function () {
      store("granted");
      bar.remove();
      loadClarity();
    });
    document.getElementById("sp-consent-no").addEventListener("click", function () {
      store("denied");
      bar.remove();
    });
  }

  function init() {
    var choice = stored();
    if (choice === "granted") loadClarity();
    else if (choice !== "denied") banner();
    var reset = document.querySelectorAll("[data-sp-consent-reset]");
    for (var i = 0; i < reset.length; i++) {
      reset[i].addEventListener("click", function (event) {
        event.preventDefault();
        try { localStorage.removeItem(KEY); } catch (e) {}
        banner();
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

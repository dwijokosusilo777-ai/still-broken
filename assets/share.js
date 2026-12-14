/* StillProblem share row + simple list filter.
   Share text: title + vote percentage + tagline + page link.
   Static links are prebuilt by tools/generate_seo_pages.py; this file
   powers the copy button, the globe preview row, and the solutions filter. */
(function () {
  "use strict";
  var TAGLINE = "It's my problem, then submit yours.";

  function shareText(title, vote, url) {
    var parts = [title];
    if (vote) parts.push(vote);
    parts.push(TAGLINE);
    parts.push(url);
    return parts.join("\n");
  }
  function links(title, vote, url) {
    var text = shareText(title, vote, url);
    var t = encodeURIComponent(text);
    var u = encodeURIComponent(url);
    return [
      ["WhatsApp", "https://wa.me/?text=" + t],
      ["X", "https://twitter.com/intent/tweet?text=" + t],
      ["Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + u],
      ["Telegram", "https://t.me/share/url?url=" + u + "&text=" +
        encodeURIComponent(title + (vote ? "\n" + vote : "") + "\n" + TAGLINE)]
    ];
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* Row HTML for the globe preview (title, vote line, absolute url). */
  function row(title, vote, url) {
    var a = links(title, vote, url).map(function (x) {
      return '<a href="' + esc(x[1]) + '" target="_blank" rel="noopener">' + x[0] + "</a>";
    }).join("");
    return '<div class="share-row" aria-label="Share this problem">' +
      '<span class="share-label">Share</span>' + a +
      '<button type="button" data-share-copy="' + esc(shareText(title, vote, url)) +
      '">Copy link</button></div>';
  }
  window.StillShare = { row: row, text: shareText };

  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-share-copy]");
    if (!btn) return;
    var text = btn.getAttribute("data-share-copy");
    var done = function () {
      var old = btn.textContent;
      btn.textContent = "Copied ✓";
      setTimeout(function () { btn.textContent = old; }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    } else fallback();
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (err) {}
      ta.remove();
    }
  });

  /* Simple search/filter for long lists (solutions page). */
  document.querySelectorAll("[data-list-filter]").forEach(function (input) {
    var list = document.querySelector(input.getAttribute("data-list-filter"));
    if (!list) return;
    var count = document.querySelector("[data-list-count]");
    var items = Array.prototype.slice.call(list.children);
    input.addEventListener("input", function () {
      var q = input.value.trim().toLowerCase();
      var shown = 0;
      items.forEach(function (el) {
        var hit = !q || el.textContent.toLowerCase().indexOf(q) > -1;
        el.style.display = hit ? "" : "none";
        if (hit) shown++;
      });
      if (count) count.textContent = shown + " of " + items.length + " shown";
    });
  });
})();

/* StillProblem share row + share-image card + simple list filter.
   Share text: title + vote percentage + tagline + page link.
   "Share image" draws a 1080x1080 card (black globe style, IBM Plex Mono)
   in the browser: country, problem, solved/partially solved/open gap
   label, vote percentage, tagline, stillproblem.my.id. On phones it uses
   the native share sheet with the PNG file when available (so the image
   can go straight to WhatsApp/social); otherwise the PNG downloads.
   Static links are prebuilt by tools/generate_seo_pages.py; this file
   powers the copy button, the image button, the globe preview row, and
   the solutions filter. */
(function () {
  "use strict";
  var TAGLINE = "It's my problem, then submit yours.";
  var CHALLENGE = "Can AI solve this problem?";
  var BRAND = "StillProblem — the AI challenge board";

  function shareText(title, vote, url, challenge) {
    var parts = [title, challenge || CHALLENGE];
    if (vote) parts.push(vote);
    parts.push(BRAND);
    parts.push(TAGLINE);
    parts.push(url);
    return parts.join("\n");
  }
  function links(title, vote, url, challenge) {
    var text = shareText(title, vote, url, challenge);
    var t = encodeURIComponent(text);
    var u = encodeURIComponent(url);
    return [
      ["WhatsApp", "https://wa.me/?text=" + t],
      ["X", "https://twitter.com/intent/tweet?text=" + t],
      ["Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + u],
      ["Telegram", "https://t.me/share/url?url=" + u + "&text=" +
        encodeURIComponent(title + "\n" + (challenge || CHALLENGE) + (vote ? "\n" + vote : "") + "\n" + BRAND + "\n" + TAGLINE)]
    ];
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* Card data rides on the button as data-card-* attributes. */
  function cardAttrs(card) {
    card = card || {};
    return ' data-share-image="1"' +
      ' data-card-country="' + esc(card.country || "") + '"' +
      ' data-card-problem="' + esc(card.problem || "") + '"' +
      ' data-card-label="' + esc(card.label || "") + '"' +
      ' data-card-vote="' + esc(card.vote || "") + '"' +
      ' data-card-challenge="' + esc(card.challenge || CHALLENGE) + '"' +
      ' data-card-url="' + esc(card.url || "") + '"';
  }
  /* Row HTML for the globe preview (title, vote line, absolute url, card). */
  function row(title, vote, url, card) {
    var a = links(title, vote, url, card && card.challenge).map(function (x) {
      return '<a href="' + esc(x[1]) + '" target="_blank" rel="noopener">' + x[0] + "</a>";
    }).join("");
    card = card || {};
    if (!card.problem) card.problem = title;
    if (!card.vote) card.vote = vote;
    if (!card.url) card.url = url;
    return '<div class="share-row" aria-label="Share this problem">' +
      '<span class="share-label">Share</span>' + a +
      '<button type="button" data-share-copy="' + esc(shareText(title, vote, url, card.challenge)) +
      '">Copy link</button>' +
      '<button type="button" class="share-image-btn"' + cardAttrs(card) +
      '>Tell others</button></div>';
  }
  window.StillShare = { row: row, text: shareText };

  /* ---------- share-image card (canvas, 1080x1080) ---------- */
  var LABEL_COLORS = {
    "solved": "#4ade80",
    "partially solved": "#f7e7a1",
    "open gap": "#f5a623"
  };
  function wrap(ctx, text, maxWidth) {
    var words = String(text || "").split(/\s+/).filter(Boolean);
    var lines = [], line = "";
    words.forEach(function (w) {
      var test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line); line = w;
      } else line = test;
    });
    if (line) lines.push(line);
    return lines;
  }
  function drawCard(card) {
    var S = 1080, c = document.createElement("canvas");
    c.width = S; c.height = S;
    var x = c.getContext("2d");
    var mono = '"IBM Plex Mono", ui-monospace, monospace';
    x.fillStyle = "#050607"; x.fillRect(0, 0, S, S);
    /* dotted globe motif, top right */
    var cx = 880, cy = 210, R = 230;
    x.fillStyle = "rgba(242,244,247,.28)";
    for (var lat = -75; lat <= 75; lat += 9) {
      var phi = lat * Math.PI / 180, ring = Math.cos(phi) * R;
      var n = Math.max(4, Math.round(ring / 26));
      for (var i = 0; i < n; i++) {
        var th = (i / n) * Math.PI * 2 + lat * 0.02;
        var px = cx + Math.cos(th) * ring * 0.92;
        var py = cy - Math.sin(phi) * R;
        if (px > S - 8 || py < 8) continue;
        x.beginPath(); x.arc(px, py, 3.2, 0, 7); x.fill();
      }
    }
    x.strokeStyle = "rgba(247,231,161,.5)"; x.lineWidth = 2;
    x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
    var M = 72, W = S - M * 2, y = 96;
    x.textBaseline = "alphabetic";
    x.fillStyle = "#f7e7a1";
    x.font = "700 34px " + mono;
    x.fillText("StillProblem", M, y);
    y += 30;
    x.fillStyle = "#c9ced6"; x.font = "500 24px " + mono;
    x.fillText("EVERYDAY PROBLEMS · WORLD ATLAS", M, y);
    /* country */
    y += 110;
    x.fillStyle = "#f2f4f7"; x.font = "700 44px " + mono;
    wrap(x, (card.country || "Worldwide").toUpperCase(), W).slice(0, 2)
      .forEach(function (l) { x.fillText(l, M, y); y += 54; });
    /* problem */
    y += 26;
    x.font = "700 62px " + mono;
    var plines = wrap(x, card.problem || "", W);
    while (plines.length > 5) { /* shrink until it fits */
      var size = parseInt(x.font.match(/(\d+)px/)[1], 10) - 6;
      if (size < 34) break;
      x.font = "700 " + size + "px " + mono;
      plines = wrap(x, card.problem || "", W);
    }
    var lh = parseInt(x.font.match(/(\d+)px/)[1], 10) * 1.22;
    plines.slice(0, 6).forEach(function (l) { x.fillText(l, M, y); y += lh; });
    /* label badge */
    var label = (card.label || "").trim();
    if (label) {
      y += 34;
      var col = LABEL_COLORS[label.toLowerCase()] || "#f7e7a1";
      x.font = "700 30px " + mono;
      var tw = x.measureText(label.toUpperCase()).width;
      x.strokeStyle = col; x.lineWidth = 3;
      var bw = tw + 56, bh = 62, bx = M, by = y - 44;
      x.beginPath();
      if (x.roundRect) x.roundRect(bx, by, bw, bh, 31); else x.rect(bx, by, bw, bh);
      x.stroke();
      x.fillStyle = col;
      x.beginPath(); x.arc(bx + 30, by + bh / 2, 9, 0, 7); x.fill();
      x.fillText(label.toUpperCase(), bx + 52, y);
      y += 56;
    }
    /* vote */
    var vote = (card.vote || "").trim();
    if (vote) {
      y += 54;
      x.fillStyle = "#f2f4f7"; x.font = "600 34px " + mono;
      wrap(x, vote, W).slice(0, 2).forEach(function (l) { x.fillText(l, M, y); y += 44; });
      var m = vote.match(/(\d+)%\s*agree/i);
      if (m) {
        var pct = Math.min(100, parseInt(m[1], 10));
        y += 14;
        x.fillStyle = "rgba(242,244,247,.16)";
        x.fillRect(M, y, W, 18);
        x.fillStyle = "#4ade80";
        x.fillRect(M, y, W * pct / 100, 18);
        x.fillStyle = "#f87171";
        x.fillRect(M + W * pct / 100, y, W * (100 - pct) / 100, 18);
      }
    }
    /* AI challenge — the curiosity hook */
    var challenge = (card.challenge || CHALLENGE).trim();
    if (challenge) {
      x.fillStyle = "#c9ced6"; x.font = "600 26px " + mono;
      x.fillText("THE AI CHALLENGE", M, S - 150 - (wrap(x, challenge, W).slice(0, 3).length + 1) * 50 + 14);
      x.fillStyle = "#f7e7a1"; x.font = "700 40px " + mono;
      var clines = wrap(x, challenge, W).slice(0, 3);
      clines.forEach(function (l, i) {
        x.fillText(l, M, S - 150 - (clines.length - i) * 50);
      });
    }
    /* footer */
    x.fillStyle = "#f7e7a1"; x.font = "700 38px " + mono;
    wrap(x, TAGLINE, W).forEach(function (l, i) {
      x.fillText(l, M, S - 150 + i * 48);
    });
    x.fillStyle = "#c9ced6"; x.font = "600 30px " + mono;
    x.fillText("stillproblem.my.id · the AI challenge board", M, S - 56);
    return c;
  }
  function slug(s) {
    return String(s || "card").toLowerCase().replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "").slice(0, 60) || "card";
  }
  function shareImage(card, btn) {
    var old = btn.textContent;
    btn.textContent = "Making image…"; btn.disabled = true;
    var restore = function (msg) {
      btn.textContent = msg || old; btn.disabled = false;
      if (msg) setTimeout(function () { btn.textContent = old; }, 2200);
    };
    var ready = (document.fonts && document.fonts.load)
      ? document.fonts.load('700 62px "IBM Plex Mono"').catch(function () {})
      : Promise.resolve();
    ready.then(function () {
      drawCard(card).toBlob(function (blob) {
        if (!blob) { restore("Image failed"); return; }
        var name = "stillproblem-" + slug(card.country) + "-" +
          slug(card.problem) + ".png";
        var file = null;
        try { file = new File([blob], name, { type: "image/png" }); } catch (e) {}
        var text = shareText(card.problem, card.vote, card.url, card.challenge);
        if (file && navigator.share && navigator.canShare &&
            navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: card.problem, text: text })
            .then(function () { restore("Shared ✓"); }, function (err) {
              if (err && err.name === "AbortError") restore();
              else download(blob, name, restore);
            });
        } else download(blob, name, restore);
      }, "image/png");
    });
    function download(blob, name, done) {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      done("Image saved ✓");
    }
  }

  document.addEventListener("click", function (e) {
    var img = e.target.closest("[data-share-image]");
    if (img) {
      shareImage({
        country: img.getAttribute("data-card-country"),
        problem: img.getAttribute("data-card-problem"),
        label: img.getAttribute("data-card-label"),
        vote: img.getAttribute("data-card-vote"),
        challenge: img.getAttribute("data-card-challenge"),
        url: img.getAttribute("data-card-url")
      }, img);
      return;
    }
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

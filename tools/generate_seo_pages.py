#!/usr/bin/env python3
"""Generate StillProblem SEO pages from data/problems.json.

One data file, four kinds of page (see the SEO plan):
  /problem/<slug>/     one page per problem
  /country/<slug>/     one page per country
  /category/<slug>/    one page per category
  /opportunities/      problems with no existing service mapped yet
  /solutions/          services mapped to a problem (partially solved)
plus hub pages (/problem/, /country/, /category/), an updated
sitemap.xml, assets/seo-links.js for the board/globe, and a crawlable
browse section on the homepage.

Run after every moderation round, when data/problems.json changes:
  python3 tools/generate_seo_pages.py

Nothing here invents content: every sentence comes from the data file.
Slugs are title + country and stay stable; a later duplicate gets its
problem id appended instead of moving an existing page.
"""
import html
import json
import re
import shutil
import unicodedata
from urllib.parse import quote
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://stillproblem.my.id"
OG_IMAGE = f"{BASE}/assets/stillproblem-share-globe.png"
GENERATED_DIRS = ["problem", "country", "category", "opportunities", "solutions"]


def esc(value):
    return html.escape(str(value or ""), quote=True)


def slugify(text):
    text = unicodedata.normalize("NFKD", str(text)).encode("ascii", "ignore").decode()
    text = text.lower().replace("&", " and ").replace("'", "")
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-") or "page"


def clip(text, limit=158):
    text = re.sub(r"\s+", " ", str(text or "")).strip()
    if len(text) <= limit:
        return text
    return text[: limit - 1].rsplit(" ", 1)[0].rstrip(" ,;:") + "…"


def vote_numbers(p):
    agree = p.get("votes_agree")
    if not isinstance(agree, (int, float)):
        agree = p.get("votes") or 0
    disagree = p.get("votes_disagree")
    if not isinstance(disagree, (int, float)):
        disagree = 0
    agree, disagree = max(0, int(agree)), max(0, int(disagree))
    total = agree + disagree
    agree_pct = round(agree / total * 100) if total else 0
    return agree, disagree, total, agree_pct, (100 - agree_pct if total else 0)


def place_of(p):
    return ", ".join(x for x in [p.get("place"), p.get("country")] if x)


def loc_path(p):
    return " › ".join(x for x in [p.get("country"), p.get("city"), p.get("area")] if x)


def cat_path(p):
    return p["category"] + (" › " + p["subcategory"] if p.get("subcategory") else "")


def handler_class(handler):
    return {"Government": "gov", "Private": "priv"}.get(handler, "comm")


LEGEND = "Solved = nationwide + proven results · Partially solved = service exists, not yet nationwide/proven · Open gap = no service mapped yet."

# Idea-generator feasibility labels. These are StillProblem's own assessment
# for a local first version — estimates to filter by, not facts, not a
# market size, and not a promise a startup will succeed.
FEASIBILITY_FIELDS = [
    ("capital", "Capital to start"),
    ("technical", "Technical difficulty"),
    ("payer", "Who pays"),
    ("regulatory_risk", "Regulatory risk"),
]
CAPITAL_BANDS = ("Near-zero = a phone, free tools, or a printed board · "
                 "Small = one local pilot built part-time · "
                 "Medium = a small team, integrations, or field operations · "
                 "Large = infrastructure or national rollout.")
FEASIBILITY_DISCLAIMER = (
    "Labels are <strong>our assessment</strong> — not facts, market size, "
    "or a promise of success. " + CAPITAL_BANDS)

# "How AI could solve this" — StillProblem challenges AI on every real
# problem: its role, the data it needs, its honest limits, and a readiness
# label. Our assessment, never a promise AI will succeed.
# ai_solution.robot (2026-12-17): the physical robot that could help, its
# role and honest limits, and the estimated total cost of getting one
# (unit + shipping + installation + training + first-year maintenance) as
# a USD range grounded in published prices of similar robots. Problems
# with no sensible robot say so: {"relevant": false, "note": "..."}.
AI_READINESS = ["Ready now", "Ready with official data", "Not yet"]
AI_DISCLAIMER = ("Readiness is <strong>our assessment</strong> — not a promise "
                 "AI will succeed, and not a claim the problem is solved.")
ROBOT_DISCLAIMER = ("Robot cost is <strong>our assessment</strong> — a range "
                    "from published prices of similar robots, covering the "
                    "unit, shipping, installation, operator training and "
                    "first-year maintenance. Not a quote.")


def _local_service(p):
    for x in p.get("existing_solutions") or []:
        c = str(x.get("country") or "")
        if (c == p["country"] or c.startswith(p["country"] + " ")
                or c == "Global" or c.startswith("Global")):
            return True
    return False


def label_of(p):
    """Solved only with nationwide coverage AND verified proof the problem
    fell (solved_proof). Partially solved needs a mapped service operating
    in this country (or Global); a foreign example alone stays Open gap."""
    proof = p.get("solved_proof") or {}
    if _local_service(p) and proof.get("url") and proof.get("text"):
        return "Solved"
    return "Partially solved" if _local_service(p) else "Open gap"


class Site:
    def __init__(self, data):
        self.data = data
        self.problems = data["problems"]
        self.updated = str(data.get("updated") or "2026-12-13")[:10]
        import datetime
        self.build_date = max(self.updated, datetime.date.today().isoformat())
        self.by_id = {p["id"]: p for p in self.problems}
        self.problem_slug = {}
        used = set()
        for p in sorted(self.problems, key=lambda x: x["id"]):
            slug = slugify(f"{p['title']} {p['country']}")
            if slug in used:
                slug = f"{slug}-{slugify(p['id'])}"
            used.add(slug)
            self.problem_slug[p["id"]] = slug
        self.countries = sorted({p["country"] for p in self.problems})
        self.categories = sorted({p["category"] for p in self.problems})
        self.country_slug = {c: slugify(c) for c in self.countries}
        self.category_slug = {c: slugify(c) for c in self.categories}
        self.by_country = defaultdict(list)
        self.by_category = defaultdict(list)
        for p in self.problems:
            self.by_country[p["country"]].append(p)
            self.by_category[p["category"]].append(p)
        self.mapped = [p for p in self.problems if label_of(p) != "Open gap"]
        self.gaps = [p for p in self.problems if label_of(p) == "Open gap"]
        self.urls = []  # (path, priority) for the sitemap

    def problem_url(self, p):
        return f"/problem/{self.problem_slug[p['id']]}/"

    def country_url(self, country):
        return f"/country/{self.country_slug[country]}/"

    def category_url(self, category):
        return f"/category/{self.category_slug[category]}/"

    # ---------- shared page furniture ----------
    def head(self, title, description, path, jsonld=None):
        url = BASE + path
        ld = ""
        if jsonld:
            ld = ('<script type="application/ld+json">'
                  + json.dumps(jsonld, ensure_ascii=False) + "</script>")
        return f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<meta name="theme-color" content="#0d0f12">
<title>{esc(title)}</title><meta name="description" content="{esc(description)}">
<link rel="canonical" href="{esc(url)}">
<link rel="alternate" type="application/atom+xml" title="StillProblem — newest problems" href="{BASE}/feed.xml">
<meta property="og:type" content="website"><meta property="og:site_name" content="StillProblem">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(description)}">
<meta property="og:url" content="{esc(url)}">
<meta property="og:image" content="{OG_IMAGE}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="StillProblem globe atlas of everyday problems">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(description)}">
<meta name="twitter:image" content="{OG_IMAGE}">
<meta name="twitter:image:alt" content="StillProblem globe atlas of everyday problems">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">{ld}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/style.css">
<link rel="stylesheet" href="/assets/share.css"></head><body>
<div class="wrap seo-wrap">
<nav class="graph-nav seo-nav" aria-label="StillProblem">
<a href="/#globe-home">Globe</a><a href="/digital/">Digital</a><a href="/#noticeboard">Board</a><a href="/graf.html">Graph</a>
<a href="/opportunities/">Open gaps</a><a href="/about.html">About</a></nav>
"""

    def foot(self, extra_script=""):
        return f"""
<footer><strong>StillProblem — the AI challenge board for everyday problems.</strong>
Everyday problems from around the world, each mapped to the
services mapped to it — partially solved, or the open gap nobody has filled yet.
Solved is only claimed with nationwide coverage and proven results.
Verified news only, with clear attribution. Open source, MIT licence.
<a href="/about.html">About</a> · <a href="/privacy.html">Privacy policy</a> ·
<a href="/contact.html">Contact</a></footer>
</div><script src="/assets/share.js" defer></script><script src="/assets/clarity-consent.js" defer></script>{extra_script}</body></html>
"""

    def write_page(self, path, title, description, body, priority, jsonld=None,
                   extra_script=""):
        """path like /problem/<slug>/ -> problem/<slug>/index.html"""
        if jsonld is None:
            jsonld = {
                "@context": "https://schema.org", "@type": "WebPage",
                "name": title, "description": description,
                "url": BASE + path, "inLanguage": "en",
                "isPartOf": {"@type": "WebSite", "name": "StillProblem",
                             "url": BASE + "/"},
                "breadcrumb": {"@type": "BreadcrumbList", "itemListElement": [
                    {"@type": "ListItem", "position": 1,
                     "name": "StillProblem", "item": BASE + "/"},
                    {"@type": "ListItem", "position": 2,
                     "name": title.split(" | ")[0], "item": BASE + path}]},
            }
        rel = path.strip("/")
        target = ROOT / rel / "index.html" if rel else ROOT / "index.html"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(self.head(title, description, path, jsonld) + body
                          + self.foot(extra_script), encoding="utf-8")
        self.urls.append((path, priority))

    def badges(self, p):
        label = label_of(p)
        cls = {"Solved": "green", "Partially solved": "yellow",
               "Open gap": "amber"}[label]
        parts = [f'<span class="seo-badge {cls}">{esc(label)}</span>']
        if p.get("news_verified") and p.get("source_media") \
                and p["source_media"].get("url"):
            m = p["source_media"]
            parts.append(
                f'<a class="seo-badge green news-badge" href="{esc(m.get("url"))}" '
                f'target="_blank" rel="noopener" title="{esc(m.get("title"))}" '
                f'aria-label="Read the verified news: {esc(m.get("title"))}">'
                f'✓ Verified news · {esc(m.get("outlet"))}, {esc(m.get("date"))}'
                f' · Read the news ↗</a>')
        else:
            parts.append('<span class="seo-badge amber">Not yet news-verified</span>')
        return ('<div class="seo-badges">' + "".join(parts) + "</div>"
                f'<p class="seo-meta">{esc(LEGEND)}</p>')

    def feasibility_chips(self, p):
        """Compact label chips for opportunity cards."""
        f = p.get("feasibility") or {}
        if not f:
            return ""
        chips = "".join(
            f'<span class="feas-chip"><b>{esc(label)}:</b> {esc(f.get(key))}</span>'
            for key, label in FEASIBILITY_FIELDS if f.get(key))
        return f'<div class="feas-chips" aria-label="Feasibility assessment">{chips}</div>'

    def feasibility_grid(self, p):
        """Full label grid for a problem page, with the honest basis."""
        f = p.get("feasibility") or {}
        if not f:
            return ""
        notes = {"capital": f.get("capital_note"),
                 "regulatory_risk": f.get("regulatory_note")}
        cells = ""
        for key, label in FEASIBILITY_FIELDS:
            if not f.get(key):
                continue
            note = notes.get(key)
            cells += (f'<div class="feas-cell"><span>{esc(label)}</span>'
                      f'<b>{esc(f.get(key))}</b>'
                      + (f'<p>{esc(note)}</p>' if note else "") + "</div>")
        return (f'<h3>Feasibility — our assessment</h3>'
                f'<div class="feas-grid">{cells}</div>'
                f'<p class="seo-meta">{FEASIBILITY_DISCLAIMER}</p>')

    def robot_html(self, ai):
        """Physical robot + estimated total cost, or an honest none."""
        r = (ai or {}).get("robot") or {}
        if not r:
            return ""
        if not r.get("relevant"):
            return (f'<p><strong>The robot:</strong> {esc(r.get("note"))}</p>')
        return (f'<p><strong>The robot:</strong> {esc(r.get("name"))}. '
                f'{esc(r.get("role"))}</p>'
                f'<p><strong>Robot limits:</strong> {esc(r.get("limits"))}</p>'
                f'<p><strong>Estimated total cost to get one:</strong> '
                f'{esc(r.get("cost_total_usd"))} '
                f'<span class="seo-meta">{esc(r.get("cost_basis"))}</span></p>'
                f'<p class="seo-meta">{ROBOT_DISCLAIMER}</p>')

    def ai_panel(self, p):
        """How AI could solve this: role, data, honest limits, readiness,
        plus the physical robot and its estimated total cost."""
        ai = p.get("ai_solution") or {}
        if not ai:
            return ""
        return f"""
<div class="ai-panel">
 <h2>How AI could solve this in {esc(p.get('country') or 'the digital world')}</h2>
 <p class="ai-challenge">{esc(ai.get('challenge') or 'Can AI solve this problem?')}</p>
 <p><span class="ai-readiness">{esc(ai.get('readiness'))}</span>
 <span class="seo-meta">AI readiness — our assessment</span></p>
 <p><strong>AI's role:</strong> {esc(ai.get('role'))}</p>
 <p><strong>Data it needs:</strong> {esc(ai.get('data'))}</p>
 <p><strong>Honest limits:</strong> {esc(ai.get('limits'))}</p>
 {self.robot_html(ai)}
 <p class="seo-meta">{AI_DISCLAIMER}</p>
</div>"""

    def ai_chip(self, p):
        ai = p.get("ai_solution") or {}
        if not ai.get("readiness"):
            return ""
        r = ai.get("robot") or {}
        robot_chip = ""
        if r.get("relevant"):
            robot_chip = (f'<span class="feas-chip"><b>Robot:</b> '
                          f'{esc(r.get("name"))} · est. total '
                          f'{esc(r.get("cost_total_usd"))}</span>')
        elif r:
            robot_chip = ('<span class="feas-chip"><b>Robot:</b> '
                          'none sensible</span>')
        return (f'<div class="feas-chips" aria-label="AI readiness assessment">'
                f'<span class="feas-chip"><b>AI readiness:</b> '
                f'{esc(ai["readiness"])}</span>{robot_chip}</div>')

    def vote_box(self, p):
        agree, disagree, total, agree_pct, disagree_pct = vote_numbers(p)
        meta = (f"{agree} agree · {disagree} disagree · {total} "
                f"voter{'s' if total != 1 else ''}" if total
                else "No votes yet")
        return f"""
<div class="vote-box" data-vote-problem="{esc(p['id'])}"
 data-votes-agree="{agree}" data-votes-disagree="{disagree}"
 data-problem-title="{esc(p['title'])}" data-problem-place="{esc(place_of(p))}"
 data-problem-category="{esc(cat_path(p))}">
 <div class="vote-question">Do you feel this problem too?</div>
 <div class="vote-row" role="group" aria-label="Vote on this problem">
  <button type="button" class="vote-btn agree" data-vote-choice="agree" aria-pressed="false">I feel this too</button>
  <button type="button" class="vote-btn disagree" data-vote-choice="disagree" aria-pressed="false">I don't feel this</button>
 </div>
 <div class="vote-result">
  <div class="vote-pcts"><span class="agree-pct">{agree_pct}% agree</span>
  <span class="disagree-pct">{disagree_pct}% disagree</span></div>
  <div class="vote-bar" aria-hidden="true"><span class="agree-bar" style="width:{agree_pct}%"></span><span class="disagree-bar" style="width:{disagree_pct}%"></span></div>
  <div class="vote-meta">{esc(meta)}</div>
 </div>
 <div class="vote-actions" data-vote-actions><span class="vote-change">Tap one — that's your vote.</span></div>
</div>"""

    def cta_row(self, p=None):
        submit = f"/#notice-{p['id']}" if p else "/#report"
        return f"""
<div class="seo-cta">
 <a href="{esc(submit)}">Submit a solution</a>
 <a class="ghost" href="/#report">Submit your problem</a>
 <a class="ghost" href="/#globe-home">See the globe</a>
</div>
<p class="seo-meta">It's my problem, then submit yours.</p>"""

    def share_box(self, title, path, vote="", card=None, challenge=""):
        """Share row: WhatsApp / X / Facebook / Telegram / copy link /
        share image (1080x1080 card drawn in the browser by share.js).
        Text = title + vote percentage + tagline + page link.
        card = {country, problem, label, vote} for the image."""
        url = BASE + path
        challenge = challenge or "Can AI solve this problem?"
        text = "\n".join(x for x in [title, challenge, vote,
                                     "It's my problem, then submit yours.", url] if x)
        t, u = quote(text), quote(url)
        tg = quote("\n".join(x for x in [title, challenge, vote,
                                          "It's my problem, then submit yours."] if x))
        links = [("WhatsApp", f"https://wa.me/?text={t}"),
                 ("X", f"https://twitter.com/intent/tweet?text={t}"),
                 ("Facebook", f"https://www.facebook.com/sharer/sharer.php?u={u}"),
                 ("Telegram", f"https://t.me/share/url?url={u}&text={tg}")]
        a = "".join(f'<a href="{esc(href)}" target="_blank" rel="noopener">{name}</a>'
                    for name, href in links)
        card = card or {}
        attrs = "".join(
            f' data-card-{k}="{esc(card.get(k) or d)}"'
            for k, d in [("country", "Worldwide"), ("problem", title),
                         ("label", ""), ("vote", vote),
                         ("challenge", challenge)])
        return (f'<div class="share-row" aria-label="Share this page">'
                f'<span class="share-label">Share</span>{a}'
                f'<button type="button" data-share-copy="{esc(text)}">Copy link</button>'
                f'<button type="button" class="share-image-btn" data-share-image="1"'
                f'{attrs} data-card-url="{esc(url)}">Tell others</button></div>')

    def problem_item(self, p, show_country=True):
        agree, disagree, total, agree_pct, _ = vote_numbers(p)
        mapped = bool(p.get("existing_solutions"))
        status = label_of(p)
        vote = f" · {agree_pct}% agree ({total} voters)" if total else " · no votes yet"
        where = f"{place_of(p)} · " if show_country else ""
        media = p.get("source_media") or {}
        if p.get("news_verified") and media.get("url"):
            news = (f'<p class="seo-news"><a class="news-source-link" '
                    f'href="{esc(media.get("url"))}" target="_blank" '
                    f'rel="noopener" title="{esc(media.get("title"))}">'
                    f'✓ Verified news · {esc(media.get("outlet"))}, '
                    f'{esc(media.get("date"))} · Read the news ↗</a></p>')
        else:
            news = ('<p class="seo-news unverified">'
                    'Not yet news-verified</p>')
        return f"""
<article class="seo-item">
 <div class="seo-meta">{esc(where + cat_path(p))} · {esc(status)}{esc(vote)}</div>
 <h3><a href="{self.problem_url(p)}">{esc(p['title'])}</a></h3>
 <p>{esc(p['gap'])}</p>
 {news}
</article>"""

    def stats_row(self, problems):
        mapped = sum(1 for p in problems if p.get("existing_solutions"))
        gaps = len(problems) - mapped
        verified = sum(1 for p in problems if p.get("news_verified"))
        solutions = sum(len(p.get("solutions") or []) for p in problems)
        cells = ["Problems pinned", "Partially solved", "Open gaps",
                 "Verified by news", "Text solutions"]
        return ('<div class="seo-stats">' + "".join(
            f'<div class="seo-stat"><span>{esc(label)}</span></div>'
            for label in cells) + "</div>")

    # ---------- one page per problem ----------
    def problem_page(self, p):
        path = self.problem_url(p)
        title = f"{p['title']} — {place_of(p)} | StillProblem"
        mapped = bool(p.get("existing_solutions"))
        description = clip(
            f"How AI could solve this in {p['country']}: {p['gap']} "
            f"Who feels it: {p['who']}. "
            + (f"Labelled {label_of(p).lower()}: services are mapped on this page."
               if mapped else "No service exists yet — a market gap nobody has filled."))
        related = [self.by_id[r] for r in p.get("related_problems") or []
                   if r in self.by_id and r != p["id"]]
        same_category = [q for q in self.by_category[p["category"]]
                         if q["id"] != p["id"] and q not in related][:6]

        existing = p.get("existing_solutions") or []
        if existing:
            existing_html = "".join(f"""
  <div class="sol existing"><span class="handler {handler_class(x.get('handler'))}">{esc(x.get('handler'))}</span>
  <span class="solstatus">{esc(x.get('status') or 'Proven')} · {esc(x.get('country'))}</span>
  <p><a href="{esc(x.get('url'))}" target="_blank" rel="noopener"><strong>{esc(x.get('name'))}</strong></a>
  — {esc(x.get('note'))}</p>
  <p class="solby">Official link checked {esc(x.get('checked'))}</p></div>"""
                                    for x in existing)
            existing_section = (f"<h2>{esc(label_of(p))} — services mapped "
                                f"({len(existing)})</h2>"
                                "<p class=\"seo-meta\">A mapped service does not mean "
                                "the problem is solved: <strong>Solved</strong> needs "
                                "nationwide coverage and verified proof the problem "
                                "itself fell. Until then this stays "
                                "<strong>Partially solved</strong>.</p>"
                                + existing_html)
        else:
            existing_section = """<h2>Open gap — nobody mapped yet</h2>
<p class="nosol">No SaaS, government website, or community service is mapped for this
problem yet. That empty space is the supply gap: a business, a government desk, or a
community group can be first. Know a service that already works? Submit its official
link from the board.</p>"""

        solutions = p.get("solutions") or []
        if solutions:
            sol_html = ""
            for s in solutions:
                based = ""
                if s.get("based_on"):
                    src = self.by_id.get(str(s["based_on"]).split("#")[0])
                    if src:
                        based = (f'<p class="basedon">↪ Copies / adapts a fix from '
                                 f'<a href="{self.problem_url(src)}">{esc(src["title"])}</a> '
                                 f'({esc(loc_path(src))}) — check what must change locally.</p>')
                sol_html += f"""
  <div class="sol"><span class="handler {handler_class(s.get('handler'))}">{esc(s.get('handler'))}</span>
  <span class="solstatus">{esc(s.get('status'))}</span>
  <p>{esc(s.get('text'))}</p>{based}
  {f'<p class="solby">— {esc(s["by"])}</p>' if s.get('by') else ''}</div>"""
            solutions_section = f"<h2>Solutions pinned so far ({len(solutions)})</h2>{sol_html}"
        else:
            solutions_section = """<h2>Solutions pinned so far</h2>
<p class="nosol">None yet. This notice is waiting for its first fix — yours could be
it, in plain text.</p>"""

        business = p.get("business_idea") or {}
        business_section = ""
        if business or p.get("feasibility") or p.get("ai_solution"):
            business_section = f"""
<section class="seo-panel biz"><h2>Business opportunity — the supply gap</h2>
<p><strong>What is scarce / not built yet:</strong> {esc(business.get('gap'))}</p>
<p><strong>Who would pay:</strong> {esc(business.get('customer'))}</p>
<p><strong>How it makes money:</strong> {esc(business.get('monetisation'))}</p>
{self.feasibility_grid(p)}
{self.ai_panel(p)}
<p class="seo-meta">No market size claimed. Filter by these labels on the
<a href="/opportunities/">opportunities page</a>.</p></section>"""

        media = p.get("source_media")
        if p.get("news_verified") and media and media.get("url"):
            source_section = f"""<h2>News source</h2>
<p>According to <strong>{esc(media.get('outlet'))}</strong>, {esc(media.get('date'))}:
<a class="news-source-link" href="{esc(media.get('url'))}" target="_blank" rel="noopener">{esc(media.get('title'))} ↗</a>
(Tier {esc(media.get('tier') or 2)}). We state only what it reported.
Anyone mentioned may reply here.</p>"""
        else:
            source_section = """<h2>News source</h2>
<p><strong>Not yet news-verified</strong> — from observation, kept honestly,
no accusations. Found a verified report? Submit the link.</p>"""
        if p.get("source"):
            source_section += (f'<p><a href="{esc(p["source"])}" target="_blank" '
                               f'rel="noopener">Source / working example</a></p>')

        # Citable block: one ready-to-copy citation so anyone quoting the
        # label or the gap links back to this exact page. No totals that
        # grow; the label and place come from the data file only.
        cite_text = (f"StillProblem, “{p['title']}” ({place_of(p)}), "
                     f"labelled {label_of(p)}. {BASE}{path}")
        cite_section = f"""
<section class="seo-panel"><h2>Cite this problem</h2>
<p>Quoting this label, gap or mapped service? Please link back to this
page so readers can check the news source and the label rule.</p>
<p class="seo-meta">{esc(cite_text)}</p>
<div class="share-row"><button type="button"
data-share-copy="{esc(cite_text)}">Copy citation</button></div></section>"""

        related_section = ""
        if related:
            related_section = ("<h2>Same problem, other places</h2>"
                               '<div class="seo-list">'
                               + "".join(self.problem_item(q) for q in related) + "</div>")
        category_section = ""
        if same_category:
            category_section = (f"<h2>More {esc(p['category'].lower())} problems</h2>"
                                '<div class="seo-list">'
                                + "".join(self.problem_item(q) for q in same_category)
                                + "</div>")

        # citation must point at the evidence source, never at this page
        # itself; omit it when no source URL is recorded.
        cite_url = ""
        if p.get("news_verified") and (p.get("source_media") or {}).get("url"):
            cite_url = p["source_media"]["url"]
        elif str(p.get("source") or "").startswith("http"):
            cite_url = p["source"]
        jsonld = {
            "@context": "https://schema.org", "@type": "WebPage",
            "name": title, "description": description, "url": BASE + path,
            "inLanguage": "en", "dateModified": self.updated,
            "isPartOf": {"@type": "WebSite", "name": "StillProblem",
                         "url": BASE + "/"},
            "about": {"@type": "Thing", "name": p["title"]},
            "breadcrumb": {"@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "StillProblem",
                 "item": BASE + "/"},
                {"@type": "ListItem", "position": 2, "name": p["country"],
                 "item": BASE + self.country_url(p["country"])},
                {"@type": "ListItem", "position": 3, "name": p["title"],
                 "item": BASE + path}]},
        }
        if cite_url:
            jsonld["citation"] = cite_url
        body = f"""
<p class="seo-crumb"><a href="/">StillProblem</a> ›
<a href="{self.country_url(p['country'])}">{esc(p['country'])}</a> ›
<a href="{self.category_url(p['category'])}">{esc(p['category'])}</a> › {esc(p['title'])}</p>
<main>
<section class="seo-hero">
 <div class="kicker">{esc(loc_path(p))} · {esc(cat_path(p))}</div>
 <h1>{esc(p['title'])}</h1>
 {self.badges(p)}
 <p class="seo-lede">{esc(p['gap'])}</p>
 {self.vote_box(p)}
 {self.cta_row(p)}
 {self.share_box(p['title'] + " — " + place_of(p), path,
                 (lambda a, d, t, ap, dp: f"{ap}% agree · {dp}% disagree ({t} voters)"
                  if t else "No votes yet — be the first")(*vote_numbers(p)),
                 card={"country": p['country'], "problem": p['title'],
                       "label": label_of(p)},
                 challenge=(p.get("ai_solution") or {}).get("challenge"))}
</section>
<section class="seo-panel news-panel">{source_section}</section>
<div class="seo-grid">
 <section class="seo-panel"><h2>Who feels it</h2>
  <p>{esc(p['who'])}</p>
  <h3>How often</h3><p>{esc(p['frequency'])}</p>
  <h3>Where</h3><p>{esc(loc_path(p))}</p></section>
 <section class="seo-panel"><h2>Evidence</h2><p>{esc(p['evidence'])}</p>
  <h3>What exists now</h3><p>{esc(p['existing'])}</p></section>
 <section class="seo-panel"><h2>The gap</h2><p>{esc(p['gap'])}</p>
  <h3>A fix a local could build</h3><p>{esc(p['idea'])}</p></section>
</div>
<section class="seo-panel">{existing_section}</section>
<section class="seo-panel">{solutions_section}</section>
{business_section}
 {cite_section}
<section class="seo-panel"><h2>Market gap in {esc(p['country'])}</h2>
<p>Companies entering {esc(p['country'])}: get the verified gap, who already
operates there, who pays, and a go / no-go pilot in a fixed-price
<a href="/reports/">market gap report (US$99–500)</a>.</p></section>
<section class="seo-panel">{related_section}{category_section}
 <div class="seo-links">
  <a href="{self.country_url(p['country'])}">All problems in {esc(p['country'])}</a>
  <a href="{self.category_url(p['category'])}">All {esc(p['category'].lower())} problems</a>
  <a href="/opportunities/">Open gaps worldwide</a>
  <a href="/#notice-{esc(p['id'])}">Open this notice on the board</a>
 </div>
 {self.cta_row(p)}
</section>
</main>"""
        self.write_page(path, title, description, body, "0.8", jsonld,
                        '<script src="/assets/vote-popup.js" defer></script>'
                        '<script src="/assets/problem-vote.js" defer></script>')


    # ---------- digital universe problem pages ----------
    def digital_pages(self):
        """One page per digital problem from data/digital-problems.json.
        Cross-country by kind, so markers replace countries. Source kinds
        stay labelled apart: verified news/research, verified posts from
        accounts with over 1 million followers, forum-legitimated threads,
        official sources. No polarisation, conflict or SARA offence."""
        path = ROOT / "data" / "digital-problems.json"
        if not path.exists():
            return
        digital = json.loads(path.read_text(encoding="utf-8"))["problems"]
        target = ROOT / "digital" / "problem"
        if target.exists():
            shutil.rmtree(target)
        for p in digital:
            self.digital_problem_page(p, digital)

    def digital_problem_page(self, p, digital):
        path = f"/digital/problem/{p['slug']}/"
        title = f"{p['title']} — Digital | StillProblem"
        description = clip(
            f"Can AI solve it? {p['desc']} Labelled {p['label'].lower()} "
            f"in the StillProblem digital universe. "
            f"Source: {p['source_label']}.")
        feas = p.get("feasibility") or {}
        feas_p = {"feasibility": {
            "capital": feas.get("capital"), "technical": feas.get("technical"),
            "payer": feas.get("payer"),
            "regulatory_risk": feas.get("risk")}}
        help_lead = ("Closest existing help, still not enough"
                     if p["label"] == "Open gap" else "Partly helping already")
        same = [q for q in digital
                if q["marker"] == p["marker"] and q["id"] != p["id"]][:6]
        same_html = "".join(
            f'<article class="seo-item"><div class="seo-meta">Digital · '
            f'{esc(q["marker"])} · {esc(q["label"])}</div>'
            f'<h3><a href="/digital/problem/{esc(q["slug"])}/">'
            f'{esc(q["title"])}</a></h3><p>{esc(q["desc"])}</p></article>'
            for q in same)
        vote_p = {"id": p["id"], "title": p["title"], "country": "Digital",
                  "category": p["marker"]}
        jsonld = {
            "@context": "https://schema.org", "@type": "WebPage",
            "name": title, "description": description, "url": BASE + path,
            "inLanguage": "en",
            **({"citation": p["source_url"]}
               if str(p.get("source_url") or "").startswith("http") else {}),
            "isPartOf": {"@type": "WebSite", "name": "StillProblem",
                         "url": BASE + "/"},
            "about": {"@type": "Thing", "name": p["title"]},
            "breadcrumb": {"@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "StillProblem",
                 "item": BASE + "/"},
                {"@type": "ListItem", "position": 2, "name": "Digital",
                 "item": BASE + "/digital/"},
                {"@type": "ListItem", "position": 3, "name": p["title"],
                 "item": BASE + path}]},
        }
        body = f"""
<p class="seo-crumb"><a href="/">StillProblem</a> ›
<a href="/digital/">Digital universe</a> › {esc(p['marker'])} › {esc(p['title'])}</p>
<main>
<section class="seo-hero">
 <div class="kicker">Digital · {esc(p['marker'])} · same in every country</div>
 <h1>{esc(p['title'])}</h1>
 <div class="seo-badges"><span class="seo-badge {'amber' if p['label']=='Open gap' else 'yellow'}">{esc(p['label'])}</span><span class="seo-badge green">{esc(p['source_kind'])}</span></div>
 <p class="seo-meta">Solved only with verified evidence the problem is gone ·
 Partially solved = a real service helps, not yet proven finished ·
 Open gap = nothing yet does the job.</p>
 <p class="seo-lede">{esc(p['desc'])}</p>
 {self.vote_box(vote_p)}
 <div class="seo-cta">
  <a href="/digital/#submit">Submit your problem</a>
  <a class="ghost" href="/digital/#open-gaps">App wishlist</a>
  <a class="ghost" href="/">Everyday globe</a>
 </div>
 <p class="seo-meta">It's my problem, then submit yours.</p>
 {self.share_box(p['title'] + " — Digital", path, "No votes yet — be the first",
                 card={"country": "Digital", "problem": p['title'],
                       "label": p['label']},
                 challenge=(p.get("ai_solution") or {}).get("challenge"))}
</section>
<section class="seo-panel news-panel"><h2>Source</h2>
<p>{esc(p['source_label'])}:
<a class="news-source-link" href="{esc(p['source_url'])}" target="_blank" rel="noopener">Read the source ↗</a></p>
<p>Digital sources are labelled by kind and never blurred together: verified
news or research, a verified post from an account with over a million
followers, a forum thread other members have legitimated, or an official
source. Written up in our own words, checked one by one, and kept out if it
would stir polarisation, conflict, or SARA offence.</p></section>
<section class="seo-panel"><h2>{esc(p['label'])} — {help_lead.lower()}</h2>
<p><a href="{esc(p['service_url'])}" target="_blank" rel="noopener"><strong>{esc(p['service'])}</strong> ↗</a></p>
<p class="seo-meta">A mapped service does not mean the problem is solved.
Being listed is not an endorsement.</p></section>
<section class="seo-panel biz"><h2>Business opportunity — the supply gap</h2>
{self.feasibility_grid(feas_p)}
{self.ai_panel(p)}
<p class="seo-meta">No market size claimed. Filter digital problems by these
labels on the <a href="/digital/#board">digital board</a>.</p></section>
<section class="seo-panel"><h2>More {esc(p['marker'].lower())} problems</h2>
<div class="seo-list">{same_html}</div>
<div class="seo-links">
 <a href="/digital/">Digital universe</a>
 <a href="/digital/#open-gaps">App wishlist</a>
 <a href="/opportunities/">Everyday open gaps</a>
 <a href="/">Everyday globe</a>
</div></section>
</main>"""
        self.write_page(path, title, description, body, "0.8", jsonld,
                        '<script src="/assets/vote-popup.js" defer></script>'
                        '<script src="/assets/problem-vote.js" defer></script>')

    # ---------- country / category listing pages ----------
    def listing_page(self, kind, name, problems, path):
        mapped = [p for p in problems if p.get("existing_solutions")]
        gaps = [p for p in problems if not p.get("existing_solutions")]
        if kind == "country":
            title = f"Unsolved Problems in {name} — Market Gaps & How AI Could Solve Them | StillProblem"
            cats = ", ".join(sorted({p["category"].lower() for p in problems})[:4])
            description = clip(
                f"Unsolved everyday problems in {name} with no nationwide "
                f"service yet: {cats}. See each market gap, who already "
                f"operates there, and how AI could solve it.")
            lede = (f"Everyday problems people in {name} keep complaining about, "
                    f"pinned with verified news where available. Some are "
                    f"partially solved — a government, private, or community "
                    f"service is mapped, but not yet nationwide or proven; "
                    f"others are open gaps — a customer need nobody is "
                    f"serving yet.")
            other_label, others = "Other countries", [
                (c, self.country_url(c), len(self.by_country[c]))
                for c in self.countries if c != name]
            cross = sorted({p["category"] for p in problems})
            cross_links = [(c, self.category_url(c)) for c in cross]
            cross_label = f"Categories in {name}"
        else:
            title = f"{name} Gaps by Country — Where No Service Exists Yet | StillProblem"
            description = clip(
                f"{name.lower()} market gaps by country: where no service "
                f"exists yet, which countries have none, and how AI could "
                f"solve each unsolved problem. Partially solved where a "
                f"service is mapped, not yet nationwide or proven.")
            lede = (f"{name} problems pinned around the world. Some are "
                    f"partially solved — a service is mapped somewhere, not "
                    f"yet nationwide or proven; others are open gaps where "
                    f"a local builder can be first.")
            other_label, others = "Other categories", [
                (c, self.category_url(c), len(self.by_category[c]))
                for c in self.categories if c != name]
            cross = sorted({p["country"] for p in problems})
            cross_links = [(c, self.country_url(c)) for c in cross]
            cross_label = "Countries on this page"

        def block(heading, items):
            if not items:
                return ""
            return (f"<section class=\"seo-panel\"><h2>{esc(heading)}</h2>"
                    f"<div class=\"seo-list\">"
                    + "".join(self.problem_item(p) for p in items) + "</div></section>")

        jsonld = {
            "@context": "https://schema.org", "@type": "ItemList",
            "name": title, "description": description, "url": BASE + path,
            "numberOfItems": len(problems),
            "itemListElement": [
                {"@type": "ListItem", "position": i + 1, "name": p["title"],
                 "url": BASE + self.problem_url(p)}
                for i, p in enumerate(problems)],
        }
        body = f"""
<p class="seo-crumb"><a href="/">StillProblem</a> ›
<a href="/{kind}/">{esc(kind.title() + 's' if kind == 'country' else 'Categories')}</a>
› {esc(name)}</p>
<main>
<section class="seo-hero">
 <div class="kicker">{esc(kind.title())} · StillProblem atlas</div>
 <h1>{esc(title.split(' | ')[0])}</h1>
 <p class="seo-lede">{esc(lede)}</p>
 {self.stats_row(problems)}
 {self.cta_row()}
 {self.share_box(title.split(' | ')[0], path,
                 "Everyday problems · partially solved where a service is "
                 "mapped · open gaps where none is yet",
                 card={"country": name if kind == "country" else "Worldwide",
                       "problem": title.split(' | ')[0],
                       "label": "Open gap" if gaps and not mapped else
                                "Partially solved" if mapped else ""})}
</section>
{block("Market gaps — no service exists yet", gaps)}
{block("Partially solved — a service is mapped", mapped)}
<section class="seo-panel"><h2>{esc(cross_label)}</h2>
 <div class="seo-links">{''.join(f'<a href="{u}">{esc(n)}</a>' for n, u in cross_links)}</div>
 <h2>{esc(other_label)}</h2>
 <div class="seo-links">{''.join(f'<a href="{u}">{esc(n)}</a>' for n, u, count in others)}</div>
 {self.cta_row()}
</section>
</main>"""
        self.write_page(path, title, description, body, "0.7", jsonld)

    # ---------- hubs, opportunities, solutions ----------
    def hub_page(self, kind):
        if kind == "problem":
            path, title = "/problem/", "All everyday problems | StillProblem"
            description = clip(
                "All everyday problems pinned on StillProblem, from around "
                "the world, each labelled solved, partially solved, or "
                "market gap, each challenged to AI: how AI could solve it?")
            lede = "Every problem, one page each: the news, the services, the gap — and the AI challenge."
            items = "".join(self.problem_item(p) for p in self.problems)
            listing = f'<div class="seo-list">{items}</div>'
            problems = self.problems
        elif kind == "country":
            path, title = "/country/", "Everyday problems by country | StillProblem"
            description = clip(
                "Everyday problems by country, from around the world — what "
                "is solved or partially solved, where the market gaps are, and "
                "how AI is challenged on each problem.")
            lede = "Pick a country: partially solved, or open gap?"
            listing = '<div class="seo-list">' + "".join(
                f"""<article class="seo-item"><div class="seo-meta">
Partially solved where a service is mapped · open gaps where none is yet</div>
<h3><a href="{self.country_url(c)}">Everyday problems in {esc(c)}</a></h3>
<p>{esc('; '.join(p['title'] for p in self.by_country[c][:3]))}</p></article>"""
                for c in self.countries) + "</div>"
            problems = self.problems
        else:
            path, title = "/category/", "Everyday problems by category | StillProblem"
            description = clip(
                "Categories of everyday problems — "
                f"{', '.join(c.lower() for c in self.categories[:5])} and more — "
                "partially solved where a service is mapped, market gap where none is — "
                "each challenged to AI.")
            lede = ("Problems grouped by the part of daily life they break. A "
                    "service mapped in one country is a template another can copy; "
                    "it only counts as solved with nationwide coverage and proven "
                    "results.")
            listing = '<div class="seo-list">' + "".join(
                f"""<article class="seo-item"><div class="seo-meta">
Around the world · partially solved where a service is mapped · open gaps where none is yet</div>
<h3><a href="{self.category_url(c)}">{esc(c)} problems worldwide</a></h3>
<p>{esc('; '.join(p['title'] for p in self.by_category[c][:3]))}</p></article>"""
                for c in self.categories) + "</div>"
            problems = self.problems
        body = f"""
<p class="seo-crumb"><a href="/">StillProblem</a> › {esc(title.split(' | ')[0])}</p>
<main>
<section class="seo-hero">
 <div class="kicker">StillProblem — the AI challenge board</div>
 <h1>{esc(title.split(' | ')[0])}</h1>
 <p class="seo-lede">{esc(lede)}</p>
 {self.stats_row(problems)}
 {self.cta_row()}
</section>
<section class="seo-panel">{listing}
 <div class="seo-links">
  <a href="/problem/">All problems</a><a href="/country/">By country</a>
  <a href="/category/">By category</a><a href="/opportunities/">Open gaps</a>
  <a href="/solutions/">Partially solved — services mapped</a>
 </div>
</section>
</main>"""
        self.write_page(path, title, description, body, "0.7")

    def opportunities_page(self):
        path = "/opportunities/"
        title = "Unsolved Problems Nobody Has Solved Yet — by Country | StillProblem"
        description = clip(
            "Unsolved everyday problems by country with no service yet: "
            "service gaps and market gaps companies can enter, who would pay, and "
            "feasibility labels to filter by capital, technical "
            "difficulty, payer, regulatory risk, and AI readiness. "
            "Can AI solve them?")
        cards = ""
        for p in self.gaps:
            business = p.get("business_idea") or {}
            feas = p.get("feasibility") or {}
            agree, disagree, total, agree_pct, _ = vote_numbers(p)
            vote = (f"{agree_pct}% agree · {total} voters" if total
                    else "no votes yet")
            detail = ""
            if business:
                detail = (f"<p><strong>Who would pay:</strong> {esc(business.get('customer'))}</p>"
                          f"<p><strong>How it makes money:</strong> "
                          f"{esc(business.get('monetisation'))}</p>")
            attrs = "".join(
                f' data-{key.replace("_", "-")}="{esc(slugify(feas.get(key) or ""))}"'
                for key, _label in FEASIBILITY_FIELDS)
            attrs += (f' data-ai-readiness="'
                      f'{esc(slugify((p.get("ai_solution") or {}).get("readiness") or ""))}"')
            cards += f"""
<article class="seo-item opp-card"{attrs}>
 <div class="seo-meta">{esc(place_of(p))} · {esc(cat_path(p))} · open gap · {esc(vote)}</div>
 <h3><a href="{self.problem_url(p)}">{esc(p['title'])}</a></h3>
 {self.feasibility_chips(p)}
 {self.ai_chip(p)}
 <p><strong>The gap:</strong> {esc(business.get('gap') or p['gap'])}</p>
 <p><strong>Who feels it:</strong> {esc(p['who'])} — {esc(p['frequency'].lower())}.</p>
 <p><strong>A fix a local could build:</strong> {esc(p['idea'])}</p>
 {detail}
 <p><a href="{self.problem_url(p)}">Read the problem, vote, or submit a solution →</a></p>
</article>"""
        # Filter options come from the open gaps themselves, with counts,
        # so no option is offered that matches nothing.
        order = {"capital": ["Near-zero", "Small", "Medium", "Large"],
                 "technical": ["No-code", "Simple app", "Needs official data",
                               "Needs hardware"],
                 "regulatory_risk": ["Low", "Medium", "High"]}
        selects = ""
        for key, label in FEASIBILITY_FIELDS:
            counts = Counter((p.get("feasibility") or {}).get(key)
                             for p in self.gaps)
            counts.pop(None, None)
            values = sorted(counts, key=lambda v: (
                order.get(key, []).index(v) if v in order.get(key, [])
                else len(order.get(key, [])), v))
            options = f'<option value="">Any — {esc(label.lower())}</option>' + "".join(
                f'<option value="{esc(slugify(v))}">{esc(v)}</option>'
                for v in values)
            selects += (f'<label class="opp-filter"><span>{esc(label)}</span>'
                        f'<select data-opp-filter="{esc(key.replace("_", "-"))}" '
                        f'aria-label="Filter by {esc(label.lower())}">{options}'
                        f'</select></label>')
        ai_counts = Counter((p.get("ai_solution") or {}).get("readiness")
                            for p in self.gaps)
        ai_options = '<option value="">Any — AI readiness</option>' + "".join(
            f'<option value="{esc(slugify(v))}">{esc(v)}</option>'
            for v in AI_READINESS if ai_counts.get(v))
        selects += ('<label class="opp-filter"><span>AI readiness</span>'
                    '<select data-opp-filter="ai-readiness" '
                    'aria-label="Filter by AI readiness">'
                    f'{ai_options}</select></label>')
        by_country = Counter(p["country"] for p in self.gaps)
        body = f"""
<p class="seo-crumb"><a href="/">StillProblem</a> › Open gaps</p>
<main>
<section class="seo-hero">
 <div class="kicker">Business opportunities · idea generator</div>
 <h1>Unsolved problems nobody has solved yet</h1>
 <p class="seo-lede">Problems with no service mapped yet —
 a real need, nobody verified serving it. Be first, or copy a fix that works
 elsewhere from the <a href="/solutions/">partially-solved map</a>. Filter by
 capital, difficulty, who pays, risk, and AI readiness.</p>
 {self.stats_row(self.gaps)}
 <div class="seo-links">{''.join(
     f'<a href="{self.country_url(c)}">{esc(c)}</a>'
     for c, n in sorted(by_country.items()))}</div>
 {self.cta_row()}
 {self.share_box("Unsolved everyday problems — open gaps worldwide", path,
                 "Open gaps, no service mapped yet",
                 card={"country": "Worldwide",
                       "problem": "Unsolved everyday problems",
                       "label": "Open gap"})}
</section>
<section class="seo-panel"><h2>Problems with no service yet — filter by feasibility</h2>
 <div class="opp-filters" role="group" aria-label="Filter open gaps by feasibility">
  {selects}
  <button type="button" class="opp-reset" data-opp-reset>Reset filters</button>
 </div>
 <p class="seo-meta" data-opp-count aria-live="polite">Open gaps shown</p>
 <p class="seo-meta">{FEASIBILITY_DISCLAIMER}</p>
 <div class="seo-list" id="opp-list">{cards}</div>
 <p class="nosol" data-opp-empty hidden>No open gap matches that combination yet.
 Loosen one filter — or submit the problem you are looking for.</p>
 {self.cta_row()}
</section>
</main>"""
        script = """<script>
(function () {
  var selects = Array.prototype.slice.call(
    document.querySelectorAll("[data-opp-filter]"));
  var cards = Array.prototype.slice.call(
    document.querySelectorAll("#opp-list .opp-card"));
  var count = document.querySelector("[data-opp-count]");
  var empty = document.querySelector("[data-opp-empty]");
  var reset = document.querySelector("[data-opp-reset]");
  if (!selects.length || !cards.length) return;
  function apply() {
    var shown = 0;
    cards.forEach(function (card) {
      var hit = selects.every(function (sel) {
        var want = sel.value;
        return !want ||
          card.getAttribute("data-" + sel.getAttribute("data-opp-filter")) === want;
      });
      card.style.display = hit ? "" : "none";
      if (hit) shown++;
    });
    if (count) count.textContent =
      shown ? "Matching open gaps shown" : "No open gaps match";
    if (empty) empty.hidden = shown !== 0;
  }
  selects.forEach(function (sel) {
    sel.addEventListener("change", apply);
  });
  if (reset) reset.addEventListener("click", function () {
    selects.forEach(function (sel) { sel.value = ""; });
    apply();
  });
})();
</script>"""
        self.write_page(path, title, description, body, "0.8",
                        extra_script=script)

    def solutions_page(self):
        path = "/solutions/"
        title = "Partially solved — services mapped, AI challenged | StillProblem"
        links = sum(len(p.get("existing_solutions") or []) for p in self.mapped)
        description = clip(
            "Verified government, private, and community services mapped "
            "to everyday problems, all partially solved — none yet "
            "nationwide with proven results. Each problem is also "
            "challenged to AI.")
        cards = ""
        for p in self.mapped:
            for x in p.get("existing_solutions") or []:
                cards += f"""
<article class="seo-item">
 <div class="seo-meta">{esc(x.get('handler'))} · {esc(x.get('country'))} ·
 {esc(x.get('status') or 'Proven')} · official link checked {esc(x.get('checked'))}</div>
 <h3><a href="{esc(x.get('url'))}" target="_blank" rel="noopener">{esc(x.get('name'))}</a></h3>
 <p>{esc(x.get('note'))}</p>
 <p>Mapped to: <a href="{self.problem_url(p)}">{esc(p['title'])}</a>
 ({esc(place_of(p))}). Coverage stated honestly there.</p>
</article>"""
        body = f"""
<p class="seo-crumb"><a href="/">StillProblem</a> › Partially solved</p>
<main>
<section class="seo-hero">
 <div class="kicker">Solutions that already exist · copy what works</div>
 <h1>Partially solved — services mapped</h1>
 <p class="seo-lede">Verified services mapped to everyday problems around
 the world. None is <strong>Solved</strong> yet — that needs
 nationwide coverage <em>and</em> proof. Copy one where the same problem is an
 <a href="/opportunities/">open gap</a>; check what must change locally first.</p>
 <p class="seo-meta">{esc(LEGEND)}</p>
 {self.stats_row(self.mapped)}
 {self.cta_row()}
 {self.share_box("Partially solved — services mapped, to copy", path,
                 "Verified services mapped — partially solved, none proven nationwide yet",
                 card={"country": "Worldwide",
                       "problem": "Partially solved — services mapped, to copy",
                       "label": "Partially solved"})}
</section>
<section class="seo-panel"><h2>Mapped services</h2>
 <div class="list-filter"><input type="search" data-list-filter="#solutions-list"
  placeholder="Search services, countries, problems…" aria-label="Search mapped services">
  <div class="list-count" data-list-count>{links} of {links} shown</div></div>
 <div class="seo-list" id="solutions-list">{cards}</div>
 {self.cta_row()}
</section>
</main>"""
        self.write_page(path, title, description, body, "0.8")

    # ---------- sitemap, board links, homepage browse section ----------
    def sitemap(self):
        existing = [("/", "1.0"), ("/digital/", "0.9"), ("/graf.html", "0.8"),
                    ("/reports/", "0.9"), ("/affiliates/", "0.7"),
                    ("/affiliates/kit/", "0.6"),
                    ("/founding-partners/", "0.7"),
                    ("/about.html", "0.5"), ("/privacy.html", "0.5"),
                    ("/contact.html", "0.5")]
        rows = []
        for path, priority in existing + self.urls:
            # Google ignores changefreq/priority; loc + lastmod only.
            rows.append(f"<url><loc>{BASE}{path}</loc>"
                        f"<lastmod>{self.build_date}</lastmod></url>")
        (ROOT / "sitemap.xml").write_text(
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
            + "\n".join(rows) + "\n</urlset>\n", encoding="utf-8")
        return len(rows)

    def feed(self):
        """Atom feed of the newest problems (highest ids) for discovery."""
        def num(p):
            m = re.search(r"\d+", str(p.get("id") or ""))
            return int(m.group()) if m else 0
        newest = sorted(self.problems, key=num, reverse=True)[:30]
        entries = []
        for p in newest:
            url = BASE + self.problem_url(p)
            challenge = (p.get("ai_solution") or {}).get("challenge") or ""
            summary = clip(f"{challenge} {p.get('gap') or ''}", 300)
            entries.append(
                "<entry>"
                f"<title>{esc(p['title'])} — {esc(place_of(p))}</title>"
                f'<link href="{esc(url)}"/>'
                f"<id>{esc(url)}</id>"
                f"<updated>{self.updated}T00:00:00Z</updated>"
                f"<summary>{esc(summary)}</summary>"
                "</entry>")
        (ROOT / "feed.xml").write_text(
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<feed xmlns="http://www.w3.org/2005/Atom">'
            "<title>StillProblem — newest everyday problems</title>"
            f"<subtitle>Real everyday problems, verified by news, each "
            f"challenged to AI. It's my problem, then submit yours.</subtitle>"
            f'<link href="{BASE}/feed.xml" rel="self"/>'
            f'<link href="{BASE}/"/>'
            f"<id>{BASE}/feed.xml</id>"
            f"<updated>{self.updated}T00:00:00Z</updated>"
            + "".join(entries) + "</feed>\n", encoding="utf-8")

    def digital_browse(self):
        """Crawlable links to every digital problem on /digital/ itself;
        the board there is JS-rendered, so crawlers need plain anchors."""
        index = ROOT / "digital" / "index.html"
        if not index.exists():
            return
        path = ROOT / "data" / "digital-problems.json"
        digital = json.loads(path.read_text(encoding="utf-8"))["problems"]
        links = "".join(
            f'<li><a href="/digital/problem/{esc(p["slug"])}/">'
            f'{esc(p["title"])}</a></li>' for p in digital)
        section = ("<!-- seo-digital-browse:start -->\n"
                   '<nav aria-label="All digital problems" '
                   'style="max-width:1120px;margin:24px auto;padding:0 14px">'
                   "<h2>All digital problems</h2><ul>" + links +
                   "</ul></nav>\n<!-- seo-digital-browse:end -->")
        text = index.read_text(encoding="utf-8")
        if "<!-- seo-digital-browse:start -->" in text:
            text = re.sub(r"<!-- seo-digital-browse:start -->.*?"
                          r"<!-- seo-digital-browse:end -->",
                          section, text, flags=re.S)
        else:
            text = text.replace("</body>", section + "\n</body>", 1)
        if "assets/clarity-consent.js" not in text:
            text = text.replace("</body>",
                '<script src="/assets/clarity-consent.js" defer></script></body>', 1)
        index.write_text(text, encoding="utf-8")

    def seo_links_js(self):
        links = {p["id"]: self.problem_url(p) for p in self.problems}
        (ROOT / "assets" / "seo-links.js").write_text(
            "/* Generated by tools/generate_seo_pages.py — do not edit by hand. */\n"
            "window.SEO_LINKS=" + json.dumps(links) + ";\n", encoding="utf-8")

    def homepage_browse(self):
        index = ROOT / "index.html"
        text = index.read_text(encoding="utf-8")
        for js in ("seo-links", "vote-popup", "app", "share", "globe"):
            text = text.replace(f'<script src="assets/{js}.js"></script>',
                                f'<script src="assets/{js}.js" defer></script>')
        if "assets/clarity-consent.js" not in text:
            text = text.replace("</body>",
                '<script src="/assets/clarity-consent.js" defer></script></body>', 1)
        if "assets/seo-links.js" not in text:
            text = text.replace('<script src="assets/app.js"></script>',
                                '<script src="assets/seo-links.js"></script>'
                                '<script src="assets/app.js"></script>', 1)
        countries = "".join(
            f'<a href="{self.country_url(c)}">{esc(c)} ({len(self.by_country[c])})</a>'
            for c in self.countries)
        categories = "".join(
            f'<a href="{self.category_url(c)}">{esc(c)} ({len(self.by_category[c])})</a>'
            for c in self.categories)
        section = f"""<!-- seo-browse:start -->
<section class="notice browse-seo" id="browse">
<h2>Unsolved everyday problems, country by country</h2>
<p>Start from a <a href="/problem/">problem</a>, <a href="/country/">country</a>, <a href="/category/">category</a>, the <a href="/opportunities/">open gaps</a>, <a href="/solutions/">mapped services</a>, or the <a href="/digital/">digital universe</a> — digital problems by kind, same in every country.</p>
<h3>Problems by country</h3><div class="seo-links">{countries}</div>
<h3>Problems by category</h3><div class="seo-links">{categories}</div>
</section>
<!-- seo-browse:end -->"""
        if "<!-- seo-browse:start -->" in text:
            text = re.sub(r"<!-- seo-browse:start -->.*?<!-- seo-browse:end -->",
                          section, text, flags=re.S)
        else:
            text = text.replace("<footer>", section + "\n<footer>", 1)
        index.write_text(text, encoding="utf-8")

    def build(self):
        for name in GENERATED_DIRS:
            target = ROOT / name
            if target.exists():
                shutil.rmtree(target)
        for p in self.problems:
            self.problem_page(p)
        for country in self.countries:
            self.listing_page("country", country, self.by_country[country],
                              self.country_url(country))
        for category in self.categories:
            self.listing_page("category", category, self.by_category[category],
                              self.category_url(category))
        for kind in ("problem", "country", "category"):
            self.hub_page(kind)
        self.opportunities_page()
        self.solutions_page()
        self.digital_pages()
        self.digital_browse()
        self.feed()
        self.seo_links_js()
        self.homepage_browse()
        total_urls = self.sitemap()
        print(f"problems={len(self.problems)} countries={len(self.countries)} "
              f"categories={len(self.categories)} gaps={len(self.gaps)} "
              f"mapped={len(self.mapped)} generated_pages={len(self.urls)} "
              f"sitemap_urls={total_urls}")


def main():
    data = json.loads((ROOT / "data" / "problems.json").read_text(encoding="utf-8"))
    Site(data).build()


if __name__ == "__main__":
    main()

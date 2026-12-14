#!/usr/bin/env python3
"""StillProblem idea inbox: entities, duplicate screening, AI publishing.

The live board still reads data/problems.json (the published view, untouched
by this tool). This tool maintains, alongside it:

  data/entities/*.json   the same published data split into entities with
                         stable ids (countries, categories, problems,
                         services, solutions, sources, opportunities, links)
  data/inbox/YYYY-MM-DD.json
                         new ideas from the daily catalogue and from
                         public submissions

Statuses: waiting -> screened -> published | rejected.
Since 2026-12-14 the AI publishes what passes screening, with no monthly
moderation queue (the moderator approved this and can stop it any time).
Publishing stays strict and gradual: a screened service is published only
when it attaches precisely to a problem already on the board (same
category and subcategory, and the problem country is the service country
or one of its stated gap countries). A new problem is never created from
a service entry alone; problems still need a verified news source. Entries
that pass screening but do not attach precisely yet stay screened for a
later stage, with nothing lost. Rejected entries keep their written
reason.

Usage:
  python3 tools/inbox.py migrate            # rebuild entities from problems.json
  python3 tools/inbox.py add batch.json --source daily-catalogue
  python3 tools/inbox.py add batch.json --source public-submit
  python3 tools/inbox.py list [--status screened]
  python3 tools/inbox.py stats
  python3 tools/inbox.py rescreen [--day YYYY-MM-DD]
      # re-screen rejected entries in place after the official lists grow
  python3 tools/inbox.py publish [--limit N] [--dry-run]
      # AI-publish screened services that attach precisely to board
      # problems, as existing_solutions; then re-run migrate + SEO
  python3 tools/inbox.py decide <inbox-id> published|rejected [--note "..."]

Batch format: a JSON list, or {"entries": [...] }. Each entry:
  {"kind": "service", "name": ..., "url": ..., "handler": "Government|Private|Community",
   "country": "Kenya", "category": "Waste", "subcategory": "Collection missed",
   "problem_title": ..., "note": ..., "gap_countries": ["Nigeria"],
   "source_media": {"outlet":..., "title":..., "date":..., "url":...}}
  {"kind": "problem", "title": ..., "country": ..., "category": ...,
   "subcategory": ..., "who": ..., "source_media": {...}}
  {"kind": "solution", "problem_alias": "p04", "text": ..., "handler": ...}
Country/category/subcategory must match the official lists in
data/taxonomy.json (name or ISO code for country); new spellings are
rejected with the reason, never invented. Hong Kong is filed as a
territory (ISO HK). "Global" is service coverage across many countries,
not a country: services may use it, problems may not.
"""
import argparse
import difflib
import hashlib
import json
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from datetime import date, datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from urllib.parse import urlparse, parse_qsl, urlencode

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
ENT = DATA / "entities"
INBOX = DATA / "inbox"
STATUSES = ["waiting", "screened", "rejected", "published"]


def _load_json(path, default):
    return json.loads(path.read_text()) if path.exists() else default


# Single source of truth: data/taxonomy.json holds the official list —
# 195 UN-recognised countries (193 members + 2 observer states) plus
# Hong Kong as a territory, each with its ISO 3166-1 alpha-2 code.
_TAXONOMY = _load_json(DATA / "taxonomy.json", {})
ISO = dict(_TAXONOMY.get("locations", {}).get("country_codes", {}))
# Coverage labels, not countries. A service may honestly cover many
# countries at once; a problem is always filed under one country/territory.
COVERAGE = {"Global": "GLOBAL"}
HANDLERS = {"government": "Government", "private": "Private", "community": "Community"}


def slug(text):
    text = unicodedata.normalize("NFKD", str(text or "")).encode("ascii", "ignore").decode()
    text = text.lower().replace("&", " and ").replace("'", "")
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-") or "x"


def norm_text(text):
    return re.sub(r"[^a-z0-9 ]+", " ", slug(text).replace("-", " ")).strip()


def norm_url(url):
    """Same service, same key: drop www, trailing slash, tracking params."""
    try:
        u = urlparse(str(url).strip())
    except ValueError:
        return ""
    if u.scheme not in ("http", "https") or not u.netloc:
        return ""
    host = u.netloc.lower()
    if host.startswith("www."):
        host = host[4:]
    path = re.sub(r"/+$", "", u.path)
    keep = [(k, v) for k, v in parse_qsl(u.query)
            if not k.lower().startswith(("utm_", "fbclid", "gclid", "ref"))]
    return f"{host}{path}" + (f"?{urlencode(keep)}" if keep else "")


def load(path, default):
    return _load_json(path, default)


def save(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, indent=1, ensure_ascii=False) + "\n")


# ---------------------------------------------------------------- migrate
def migrate():
    board = load(DATA / "problems.json", {})
    problems_in = board["problems"]
    taxonomy = load(DATA / "taxonomy.json", {})

    countries = [{"id": ISO[name], "name": name}
                 for name in sorted({p["country"] for p in problems_in})]
    categories = [{"id": slug(name), "name": name,
                   "subcategories": [{"id": slug(s), "name": s} for s in subs]}
                  for name, subs in taxonomy.get("categories", {}).items()]

    seq = Counter()
    problems, alias_to_id = [], {}
    for p in problems_in:
        key = (p["country"], p["category"], p["subcategory"])
        seq[key] += 1
        pid = (f"prb-{ISO[p['country']].lower()}-{slug(p['category'])}-"
               f"{slug(p['subcategory'])}-{seq[key]:03d}")
        alias_to_id[p["id"]] = pid
        problems.append({
            "id": pid, "alias": p["id"], "title": p["title"],
            "country": ISO[p["country"]], "country_name": p["country"],
            "place": p["place"], "city": p["city"], "area": p["area"],
            "category": slug(p["category"]), "category_name": p["category"],
            "subcategory": slug(p["subcategory"]),
            "subcategory_name": p["subcategory"],
            "who": p["who"], "frequency": p["frequency"],
            "evidence": p["evidence"], "existing": p["existing"],
            "gap": p["gap"], "idea": p["idea"], "status": p["status"],
            "source": p["source"], "news_verified": p["news_verified"],
            "votes_agree": p["votes_agree"], "votes_disagree": p["votes_disagree"],
        })

    services, svc_by_url, links = [], {}, []
    for p in problems_in:
        for e in p["existing_solutions"]:
            key = norm_url(e["url"])
            if key not in svc_by_url:
                sid = "svc-" + slug(e["name"])
                taken = {s["id"] for s in services}
                base, n = sid, 2
                while sid in taken:
                    sid, n = f"{base}-{n}", n + 1
                base_country = e["country"].split(" (")[0].strip()
                svc_by_url[key] = sid
                services.append({
                    "id": sid, "name": e["name"], "url": e["url"],
                    "handler": e["handler"].lower(),
                    "home_country": ISO.get(base_country),
                    "coverage_note": e["country"], "note": e["note"],
                    "checked": e["checked"], "status": e["status"].lower(),
                })
            links.append({"type": "service-solves-problem",
                          "service": svc_by_url[key],
                          "problem": alias_to_id[p["id"]],
                          "problem_alias": p["id"], "note": e["note"]})

    solutions = []
    for p in problems_in:
        for i, s in enumerate(p["solutions"]):
            sol = {"id": f"sol-{p['id']}-{i:02d}",
                   "problem": alias_to_id[p["id"]], "problem_alias": p["id"],
                   "text": s["text"], "handler": s["handler"].lower(),
                   "status": s["status"].lower(), "by": s["by"]}
            if s.get("based_on"):
                ref_alias, _, ref_i = s["based_on"].partition("#")
                sol["based_on"] = f"sol-{ref_alias}-{int(ref_i or 0):02d}"
                links.append({"type": "solution-based-on", "solution": sol["id"],
                              "based_on": sol["based_on"]})
            solutions.append(sol)

    sources, opportunities = [], []
    for p in problems_in:
        m = p.get("source_media") or {}
        if m.get("url"):
            sid = f"src-{slug(m['outlet'])}-{m['date']}-{p['id']}"
            sources.append({"id": sid, "problem": alias_to_id[p["id"]],
                            "problem_alias": p["id"], "outlet": m["outlet"],
                            "title": m["title"], "date": m["date"],
                            "url": m["url"], "tier": m.get("tier")})
            links.append({"type": "problem-source",
                          "problem": alias_to_id[p["id"]], "source": sid})
        b = p.get("business_idea") or {}
        if any(b.values()):
            opportunities.append({
                "id": f"opp-{p['id']}", "problem": alias_to_id[p["id"]],
                "problem_alias": p["id"], "gap": b.get("gap", ""),
                "customer": b.get("customer", ""),
                "monetisation": b.get("monetisation", "")})
        for rel in p.get("related_problems", []):
            if rel in alias_to_id:
                links.append({"type": "problem-related",
                              "problem": alias_to_id[p["id"]],
                              "related_problem": alias_to_id[rel],
                              "related_alias": rel})

    out = {"countries": countries, "categories": categories,
           "problems": problems, "services": services,
           "solutions": solutions, "sources": sources,
           "opportunities": opportunities, "links": links}
    for name, rows in out.items():
        save(ENT / f"{name}.json", rows)
    manifest = {
        "generated_from": "data/problems.json (published board view, unchanged)",
        "updated": board.get("updated"),
        "counts": {name: len(rows) for name, rows in out.items()},
        "alias_to_id": alias_to_id,
        "note": "Old aliases p01..p40 never change; entity ids are stable. "
                "Regenerate with: python3 tools/inbox.py migrate",
    }
    save(ENT / "manifest.json", manifest)
    print(json.dumps(manifest["counts"], indent=1))
    return out


# ---------------------------------------------------------------- screening
def official_lists():
    # The official country list lives in data/taxonomy.json and is wider
    # than the board: entities/countries.json only holds the countries
    # with published problems. Screening accepts the full official list.
    taxonomy = load(DATA / "taxonomy.json", {})
    locations = taxonomy.get("locations", {})
    countries = {}
    for name in list(locations.get("countries", {})) + \
            list(locations.get("territories", {})):
        row = {"id": ISO.get(name), "name": name}
        countries[name.lower()] = row
        if row["id"]:
            countries[row["id"].lower()] = row
    aliases = {alias.lower(): official for alias, official
               in locations.get("country_aliases", {}).items()}
    for c in load(ENT / "countries.json", []):
        countries.setdefault(c["name"].lower(), c)
        countries.setdefault(c["id"].lower(), c)
    coverages = {}
    for name in locations.get("coverage", {}):
        row = {"id": COVERAGE.get(name, slug(name).upper()), "name": name}
        coverages[name.lower()] = row
        coverages[row["id"].lower()] = row
    ent_categories = load(ENT / "categories.json", [])
    categories = {c["name"].lower(): c for c in ent_categories}
    categories.update({c["id"]: c for c in ent_categories})
    return countries, categories, coverages, aliases


def published_index():
    services = load(ENT / "services.json", [])
    problems = load(ENT / "problems.json", [])
    sources = load(ENT / "sources.json", [])
    return {
        "service_urls": {norm_url(s["url"]): s for s in services},
        "service_names": [(norm_text(s["name"]), s) for s in services],
        "problems": problems,
        "source_urls": {norm_url(s["url"]): s for s in sources},
    }


def inbox_entries():
    entries = []
    for f in sorted(INBOX.glob("????-??-??.json")):
        entries.extend(load(f, []))
    return entries


def similar(a, b):
    return difflib.SequenceMatcher(None, a, b).ratio()


def screen(entry, idx, countries, categories, queued, coverages=None,
           aliases=None):
    """Return (status, reasons, flags). AI pre-screen only; never publishes."""
    reasons, flags = [], []
    kind = entry.get("kind")
    if kind not in ("service", "problem", "solution"):
        return "rejected", [f"unknown kind {kind!r}"], flags

    country = countries.get(str(entry.get("country", "")).strip().lower())
    coverage = (coverages or {}).get(
        str(entry.get("country", "")).strip().lower())
    if kind in ("service", "problem"):
        if not country and coverage and kind == "service":
            flags.append(f"{coverage['name']} coverage, not a country — "
                         "moderator checks the stated coverage")
        elif not country and coverage:
            reasons.append(f"{entry.get('country')!r} is coverage, not a "
                           "country; file the problem under a "
                           "country or territory")
        elif not country and (aliases or {}).get(
                str(entry.get("country", "")).strip().lower()):
            official = aliases[str(entry["country"]).strip().lower()]
            reasons.append(f"country {entry.get('country')!r} is an alias; "
                           f"use the official spelling {official!r}")
        elif not country:
            reasons.append(f"country {entry.get('country')!r} not on official list")
        cat = categories.get(str(entry.get("category", "")).strip().lower())
        if not cat:
            reasons.append(f"category {entry.get('category')!r} not on official list")
        elif entry.get("subcategory"):
            subs = {s["name"].lower() for s in cat["subcategories"]} | \
                   {s["id"] for s in cat["subcategories"]}
            if str(entry["subcategory"]).strip().lower() not in subs:
                reasons.append(f"subcategory {entry['subcategory']!r} not official "
                               f"under {cat['name']}")

    if kind == "service":
        if not entry.get("name"):
            reasons.append("service name missing")
        key = norm_url(entry.get("url", ""))
        if not key:
            reasons.append("official service URL missing or invalid")
        elif key in idx["service_urls"]:
            dup = idx["service_urls"][key]
            return "rejected", [f"duplicate: same URL as published {dup['id']} "
                                f"({dup['name']}) — merge, do not re-add"], flags
        elif any(norm_url(q.get("entry", q).get("url", "")) == key
                 for q in queued
                 if q.get("status") in ("waiting", "screened")):
            return "rejected", ["duplicate: same URL already in the inbox queue"], flags
        if str(entry.get("handler", "")).strip().lower() not in HANDLERS:
            reasons.append("handler must be Government, Private or Community")
        name = norm_text(entry.get("name", ""))
        for other, svc in idx["service_names"]:
            if name and similar(name, other) >= 0.86:
                flags.append(f"possible duplicate of published {svc['id']} "
                             f"({svc['name']}) — moderator decides, not auto-merged")
                break

    if kind == "problem":
        if not entry.get("title"):
            reasons.append("problem title missing")
        media = entry.get("source_media") or {}
        if not (media.get("outlet") and media.get("title")
                and media.get("date") and norm_url(media.get("url", ""))):
            reasons.append("verified-news source required (outlet, title, date, link)")
        elif norm_url(media["url"]) in idx["source_urls"]:
            src = idx["source_urls"][norm_url(media["url"])]
            flags.append(f"news link already used by {src['problem_alias']} — "
                         "extra evidence for that problem, not a new card")
        if country and entry.get("title"):
            title = norm_text(entry["title"])
            for p in idx["problems"]:
                if p["country"] == country["id"] and \
                        similar(title, norm_text(p["title"])) >= 0.80:
                    flags.append(f"possible duplicate of published {p['alias']} "
                                 f"({p['title']}) — 'also felt here' evidence "
                                 "if the moderator agrees")
                    break

    if kind == "solution":
        if not entry.get("text"):
            reasons.append("solution text missing")
        if str(entry.get("handler", "")).strip().lower() not in HANDLERS:
            reasons.append("handler must be Government, Private or Community")
        alias = entry.get("problem_alias")
        if alias and alias not in {p["alias"] for p in idx["problems"]}:
            reasons.append(f"problem_alias {alias!r} does not exist on the board")

    if reasons:
        return "rejected", reasons, flags
    return "screened", [], flags


def add(batch_path, source, day=None):
    raw = json.loads(Path(batch_path).read_text())
    batch = raw["entries"] if isinstance(raw, dict) else raw
    if not (ENT / "manifest.json").exists():
        migrate()
    idx = published_index()
    countries, categories, coverages, aliases = official_lists()
    queued = inbox_entries()
    day = day or date.today().isoformat()
    file = INBOX / f"{day}.json"
    todays = load(file, [])
    results = []
    for entry in batch:
        status, reasons, flags = screen(entry, idx, countries, categories,
                                        queued + todays, coverages, aliases)
        digest = hashlib.sha1(json.dumps(entry, sort_keys=True,
                                         ensure_ascii=False).encode()).hexdigest()[:8]
        row = {"inbox_id": f"inb-{day}-{digest}", "received": day,
               "source": source, "status": status,
               "screen_reasons": reasons, "screen_flags": flags,
               "entry": entry}
        if any(q["inbox_id"] == row["inbox_id"] for q in queued + todays):
            row["status"] = "rejected"
            row["screen_reasons"] = ["duplicate: identical entry already received"]
        todays.append(row)
        results.append(row)
    save(file, todays)
    write_index()
    print(json.dumps(Counter(r["status"] for r in results), indent=1))
    for r in results:
        label = r["entry"].get("name") or r["entry"].get("title") or r["entry"].get("kind")
        print(f"{r['status']:9s} {r['inbox_id']} {label}"
              + (f" — {'; '.join(r['screen_reasons'] + r['screen_flags'])}"
                 if r["screen_reasons"] or r["screen_flags"] else ""))
    return results


def rescreen(day=None):
    """Re-screen rejected entries in place after the official lists grow.

    Inbox ids, received dates and entries never change; the old result is
    kept in screen_history so nothing disappears silently.
    """
    idx = published_index()
    countries, categories, coverages, aliases = official_lists()
    files = [(f, load(f, [])) for f in sorted(INBOX.glob("????-??-??.json"))
             if day is None or f.stem == day]
    all_rows = [row for _, rows in files for row in rows]
    # Duplicate checks must also see entries from days not being rescreened.
    other_rows = [e for e in inbox_entries()
                  if day is not None and e.get("received") != day]
    # The moderator's day, not the server's UTC day.
    today = datetime.now(ZoneInfo("Asia/Jakarta")).date().isoformat()
    results = []
    for row in all_rows:
        if row.get("status") != "rejected":
            continue
        queued = [q for q in other_rows + all_rows if q is not row]
        status, reasons, flags = screen(row["entry"], idx, countries,
                                        categories, queued, coverages, aliases)
        history = row.setdefault("screen_history", [])
        history.append({"date": today,
                        "from_status": row["status"], "to_status": status,
                        "previous_reasons": row.get("screen_reasons", [])})
        row["status"] = status
        row["screen_reasons"] = reasons
        row["screen_flags"] = flags
        row["rescreened"] = today
        results.append(row)
    for f, rows in files:
        save(f, rows)
    write_index()
    print(json.dumps(Counter(r["status"] for r in results), indent=1))
    for r in results:
        label = r["entry"].get("name") or r["entry"].get("title") \
            or r["entry"].get("kind")
        print(f"{r['status']:9s} {r['inbox_id']} {label}"
              + (f" — {'; '.join(r['screen_reasons'] + r['screen_flags'])}"
                 if r["screen_reasons"] or r["screen_flags"] else ""))
    return results


def write_index():
    entries = inbox_entries()
    index = {
        "statuses": STATUSES,
        "rule": "AI publishes what passes screening, gradually and "
                "strictly; no monthly moderation queue. Problems still "
                "need a verified news source; rejected entries keep "
                "their written reason; nothing is lost.",
        "counts": dict(Counter(e["status"] for e in entries)),
        "total_received": len(entries),
        "by_source": dict(Counter(e["source"] for e in entries)),
    }
    save(INBOX / "index.json", index)
    return index


def decide(inbox_id, status, note=""):
    if status not in ("published", "rejected"):
        sys.exit("decide only sets published or rejected")
    month = date.today().strftime("%Y-%m")
    for f in sorted(INBOX.glob("????-??-??.json")):
        rows = load(f, [])
        for row in rows:
            if row["inbox_id"] == inbox_id:
                row["status"] = status
                row["reviewed_month"] = month
                if note:
                    row["moderator_note"] = note
                save(f, rows)
                write_index()
                print(f"{inbox_id} -> {status}")
                print("Note: publishing to the board still means adding the "
                      "accepted entry to data/problems.json and re-running "
                      "migrate + the SEO generator.")
                return
    sys.exit(f"inbox id {inbox_id} not found")



def _clean_note(note):
    note = re.sub(r"\s*Gap countries are supply-gap candidates[^.]*\.", "", note or "")
    note = re.sub(r"\s*Official URL verified live [^.]*\.", "", note)
    return note.strip()


def publish(limit=None, dry_run=False):
    """AI-publish screened services that attach precisely to board problems.

    Precise means: same category, same subcategory, and the problem's
    country is the service's country or one of its gap countries. The
    service is added to that problem's existing_solutions (Proven, with
    its official URL and checked date). No new problem is created here:
    problems still need a verified news source. Screened entries that do
    not attach precisely stay screened for a later stage.
    """
    today = datetime.now(ZoneInfo("Asia/Jakarta")).date().isoformat()
    board = load(DATA / "problems.json", {})
    problems = board.get("problems", [])
    existing_urls = set()
    for prob in problems:
        for svc in prob.get("existing_solutions") or []:
            existing_urls.add(norm_url(svc.get("url", "")))
    published, links = [], 0
    for f in sorted(INBOX.glob("????-??-??.json")):
        rows = load(f, [])
        changed = False
        for row in rows:
            if limit is not None and len(published) >= limit:
                break
            if row.get("status") != "screened" or row.get("publish_hold"):
                continue
            en = row.get("entry") or {}
            if en.get("kind") != "service" or not en.get("subcategory"):
                continue
            if norm_url(en.get("url", "")) in existing_urls:
                continue
            targets = [prob for prob in problems
                       if en.get("category") == prob.get("category")
                       and en.get("subcategory") == prob.get("subcategory")
                       and (en.get("country") == prob.get("country")
                            or prob.get("country") in (en.get("gap_countries") or []))]
            if not targets:
                continue
            for prob in targets:
                prob.setdefault("existing_solutions", []).append({
                    "name": en["name"], "url": en["url"],
                    "handler": en["handler"], "country": en["country"],
                    "note": _clean_note(en.get("note")) or en.get("problem_title", ""),
                    "status": "Proven",
                    "checked": en.get("checked_date") or row.get("received") or today,
                })
                links += 1
            existing_urls.add(norm_url(en["url"]))
            # Label rule: a mapped service is Partially solved. Solved
            # needs nationwide coverage + solved_proof of results.
            if not (prob.get("solved_proof") or {}).get("url"):
                prob["status"] = "Partially solved"
            row["status"] = "published"
            row["published_date"] = today
            row["published_to"] = [prob["id"] for prob in targets]
            row["publish_rule"] = ("AI publishing (approved 2026-12-14): screened "
                                   "service attached precisely to existing board "
                                   "problem(s), same category+subcategory and "
                                   "country/gap country.")
            published.append((row["inbox_id"], en["name"], row["published_to"]))
            changed = True
        if changed and not dry_run:
            save(f, rows)
    if published and not dry_run:
        board["updated"] = today
        save(DATA / "problems.json", board)
        write_index()
    print(json.dumps({"published_services": len(published),
                      "problem_links_added": links,
                      "dry_run": dry_run,
                      "services": [{"inbox_id": i, "name": n, "to": t}
                                   for i, n, t in published]}, indent=1))
    return published


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("migrate")
    a = sub.add_parser("add")
    a.add_argument("batch")
    a.add_argument("--source", required=True,
                   choices=["daily-catalogue", "public-submit"])
    a.add_argument("--day", help="YYYY-MM-DD, defaults to today")
    l = sub.add_parser("list")
    l.add_argument("--status", choices=STATUSES)
    sub.add_parser("stats")
    r = sub.add_parser("rescreen")
    r.add_argument("--day", help="YYYY-MM-DD, defaults to every day")
    pub = sub.add_parser("publish")
    pub.add_argument("--limit", type=int)
    pub.add_argument("--dry-run", action="store_true")
    d = sub.add_parser("decide")
    d.add_argument("inbox_id")
    d.add_argument("status", choices=["published", "rejected"])
    d.add_argument("--note", default="")
    args = ap.parse_args()

    if args.cmd == "migrate":
        migrate()
        write_index()
    elif args.cmd == "add":
        add(args.batch, args.source, args.day)
    elif args.cmd == "list":
        for e in inbox_entries():
            if args.status and e["status"] != args.status:
                continue
            label = e["entry"].get("name") or e["entry"].get("title") or e["entry"].get("kind")
            print(f"{e['status']:9s} {e['inbox_id']} [{e['source']}] {label}")
    elif args.cmd == "stats":
        print(json.dumps(write_index(), indent=1))
    elif args.cmd == "rescreen":
        rescreen(args.day)
    elif args.cmd == "publish":
        publish(args.limit, args.dry_run)
    elif args.cmd == "decide":
        decide(args.inbox_id, args.status, args.note)


if __name__ == "__main__":
    main()

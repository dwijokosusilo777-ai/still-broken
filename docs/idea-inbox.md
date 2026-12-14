# StillProblem idea inbox — where new ideas land

Built 2026-12-13. This is the holding place for new ideas, so the daily
catalogue (100 services a day) and public submissions stop piling up as
loose reports. It is deliberately boring: plain JSON files in this repo,
no server, no account, no database yet. That stays honest and light until
roughly 20,000 entries (see `docs/backend-plan.md`).

## The two layers

**Published layer (what visitors see).** `data/problems.json` is what the
globe, the board, the vote percentages, the floating filter and the SEO
pages all read. Since 2026-12-14 the AI publishes screened inbox entries
into it gradually (see Publishing below); unscreened entries never appear.

**Entity layer (the same published data, split properly).**
`data/entities/` holds one file per kind of thing, each row with a stable
id that never changes:

| File | Rows today | Id example |
|---|---|---|
| `countries.json` | 23 | `ID`, `AU`, `GB` (ISO codes; board countries only) |
| `categories.json` | 12 | `transport`, with official subcategories |
| `problems.json` | 40 | `prb-id-transport-congestion-001`, alias `p37` kept |
| `services.json` | 32 | `svc-bincheck-au`, `svc-fixmystreet` |
| `solutions.json` | 39 | `sol-p37-00` |
| `sources.json` | 14 | `src-…-2026-12-02-p01` |
| `opportunities.json` | 14 | `opp-p01` |
| `links.json` | 90 | service-solves-problem, problem-related, … |

One service is written once. FixMyStreet solved two board problems and was
listed twice; in the entity layer it is one row with two links. Old aliases
`p01`–`p40` are kept on every problem, so existing links and references do
not break. Regenerate after any board change:

    python3 tools/inbox.py migrate

**Inbox layer (new ideas, not yet published).** `data/inbox/YYYY-MM-DD.json`
per day, plus `data/inbox/index.json` with live counts. Every entry has one
of four statuses:

- `waiting` — received, not yet screened
- `screened` — passed the automatic checks, waiting for a precise
  publishing match (see Publishing below)
- `rejected` — failed a check, with the reason written on the entry
- `published` — published by the AI after screening and added to the board

## How an idea gets in

**Daily catalogue.** The daily job writes its verified entries as one JSON
batch and runs:

    python3 tools/inbox.py add batch.json --source daily-catalogue

**Public submissions.** The site is static, so there is still no form that
writes to a server — that limit is stated on the board. A submission arrives
as a GitHub issue (the board forms already do this; issue templates in
`.github/ISSUE_TEMPLATE/` ask for the same fields) or as copied text. The
maintainer/AI turns it into the same batch shape and runs:

    python3 tools/inbox.py add batch.json --source public-submit

Batch shape and field rules are documented at the top of `tools/inbox.py`.

## Automatic duplicate screening (AI pre-screen)

Screening runs on `add`, before anything can be published:

1. **Same service URL = same service.** URLs are normalised (www, trailing
   slash, tracking parameters removed) and matched against published
   services and the queue. A match is rejected as a duplicate to merge,
   never added twice.
2. **Similar name/title = possible duplicate.** Flagged on the entry for
   later checking; never auto-merged.
3. **Official spellings only.** Country (name or ISO code), category and
   subcategory must be on the official lists in `data/taxonomy.json`. A
   new spelling is rejected with the reason — propose it first, do not
   invent it in an entry. The official list in `data/taxonomy.json` is
   all 195 UN-recognised countries (193 member states + the Holy See /
   Vatican City and Palestine as observer states), each with its ISO
   3166-1 alpha-2 code in `country_codes`, plus Hong Kong (HK) filed as
   a territory — 196 official filing places, wider than the board's 23
   countries with published problems. It reached this size on
   2026-12-14 at the moderator's order, after a first expansion the same
   day (Argentina, Ghana, Hong Kong, Israel, Malaysia, Nepal,
   New Zealand, Rwanda, Saudi Arabia, South Korea, United Arab
   Emirates) that let all 30 entries rejected for their country pass on
   re-screening. Common aliases (USA, Holland, Ivory Coast…) are listed
   in `country_aliases` for searching; an entry using an alias is
   rejected with the official spelling to use instead. "Global" is
   service coverage across many countries, not a country: a service may
   use it (flagged to check the stated coverage), a
   problem may not — a problem is always filed under a country or
   territory. The submit-problem and submit-solution forms offer the
   same list as a searchable dropdown (type a name, ISO code or alias;
   choosing writes the official spelling), and refuse to copy/send a
   country that is not on the list. After the official lists grow,
   rejected entries are re-screened in place with
   `python3 tools/inbox.py rescreen --day YYYY-MM-DD`; ids and entries
   never change and the old result stays in `screen_history`.
4. **Verified news required for problems.** Outlet, article title, date
   and link, or the entry is rejected. A news link already used on the
   board is flagged as extra evidence for that problem, not a new card.
5. **Identical resubmission** is rejected as already received.

Rejected entries stay in the file with their reason. Nothing disappears
silently, and merged duplicates count as evidence a problem is widely felt.

## Publishing (AI publishes what passes screening)

Changed 2026-12-14 at the moderator's approval: there is no monthly
moderation queue and no 100-per-month review cap. The AI publishes what
passes screening, gradually and strictly:

- Screening does not shrink: official link verified live, no duplicates,
  country/category/subcategory from the official lists, and a problem is
  only ever pinned with a verified news source. Rejected entries keep
  their written reason; nothing disappears silently.
- `python3 tools/inbox.py publish` pins screened services that attach
  precisely to a problem already on the board — same category and
  subcategory, and the problem's country is the service's country or one
  of its stated gap countries — as `existing_solutions` with the official
  URL and checked date. It never creates a new problem from a service
  entry alone.
- Screened entries that do not attach precisely yet stay `screened` for a
  later stage (a better-matching problem, or a verified-news problem of
  their own). Nothing is thrown away for arriving late.
- After publishing, re-run `python3 tools/inbox.py migrate` and
  `python3 tools/generate_seo_pages.py`, so globe, board, votes and SEO
  pages all pick it up from the same data, and report what was published.
- The moderator can stop or change this rule at any time.

Check the queue any time:

    python3 tools/inbox.py stats
    python3 tools/inbox.py list --status screened

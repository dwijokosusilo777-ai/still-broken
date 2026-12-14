# StillProblem idea inbox — where new ideas land

Built 2026-12-13. This is the holding place for new ideas, so the daily
catalogue (100 services a day) and public submissions stop piling up as
loose reports. It is deliberately boring: plain JSON files in this repo,
no server, no account, no database yet. That stays honest and light until
roughly 20,000 entries (see `docs/backend-plan.md`).

## The two layers

**Published layer (what visitors see).** `data/problems.json` is unchanged:
the globe, the board, the vote percentages, the floating filter and the SEO
pages all read it exactly as before. Nothing in the inbox appears on the
site by itself.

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
- `screened` — passed the automatic checks, waiting for the moderator
- `rejected` — failed a check, with the reason written on the entry
- `published` — accepted at monthly moderation and added to the board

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

Screening runs on `add`, before anything reaches the moderator:

1. **Same service URL = same service.** URLs are normalised (www, trailing
   slash, tracking parameters removed) and matched against published
   services and the queue. A match is rejected as a duplicate to merge,
   never added twice.
2. **Similar name/title = possible duplicate.** Flagged on the entry for
   the moderator; never auto-merged.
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
   use it (flagged for the moderator to check the stated coverage), a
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

## Moderation (unchanged rules)

AI screens; the moderator decides. Once a month, on the 1st, at most 100
submissions are reviewed — `tools/inbox.py decide <inbox-id> published|rejected`
enforces that cap per month and records it. Everything beyond 100 waits for
the next month; nothing is thrown away for arriving late. Publishing means
adding the accepted entry to `data/problems.json`, then re-running
`migrate` and the SEO page generator, so globe, board, votes and SEO pages
all pick it up from the same data.

Check the queue any time:

    python3 tools/inbox.py stats
    python3 tools/inbox.py list --status screened

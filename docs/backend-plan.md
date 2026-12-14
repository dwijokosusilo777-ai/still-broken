# Still Broken — from static board to social platform

Goal (Joko, 12 Dec 2026): citizens vote on problems ("I feel this too")
and submit solutions, social-media style. This document is the honest
path from today's static site to that, in stages. Nothing here is
registered or paid for yet.

## Stage 0 — today (live, static, open source)

- Vote button on every notice. Your vote is saved in your own browser
  (`localStorage`) and shown on top of the public count.
- "Make my vote count" opens a short prefilled GitHub Issue and a
  GitHub Action (`.github/workflows/count-vote.yml` +
  `tools/count_vote.py`) counts it into `data/problems.json`
  automatically — no manual moderation. `data/votes.json` remembers
  each account's choice per problem: duplicates do not double-count,
  changed votes move. Counts start at 0 — never invented.
- Submit a solution and report a problem are text forms that produce
  ready-to-paste text or a prefilled GitHub Issue. No account needed
  to copy the text; a GitHub account is needed only to file the issue.
- Sorting by "Most felt (votes)" already works on the public count
  plus your own browser vote.

Limit, stated plainly on the site: a browser-only vote is visible only
to its owner until it is sent through GitHub; once sent, it is counted
automatically and everyone sees it after the site rebuilds (minutes).

## Stage 1 — GitHub Issues as the backend (no new accounts)

Keep Stage 0, add maintainer routine + labels in the repo
(`vote`, `solution`, `problem-report`) and a small script that counts
open/closed vote issues per problem id and rewrites `votes` in
`data/problems.json`. Free, auditable, every vote is a public record.
Good up to hundreds of votes. Needs from Joko: approve the labels and
who moderates (closes duplicates/spam) — that can be Koda with Joko
checking the counts.

## Stage 2 — real shared votes + accounts (Supabase free tier)

When vote volume makes manual counting silly:

- **Supabase** (open-source Postgres + auth, free tier): tables
  `problems`, `solutions`, `votes` (unique per user+problem),
  `profiles`. Row-level security so citizens can insert their own
  vote/solution/report but only maintainers can pin/approve.
- Login: email magic link or Google — no passwords stored by us.
- Anti-spam: rate limits, one vote per account per problem, new
  accounts' solutions/reports held for moderation, simple captcha on
  signup if abuse appears.
- The static board stays; it reads counts from Supabase instead of
  only the JSON file. Data export stays open (the JSON remains the
  public archive).

Needs from Joko before this stage: create the Supabase account/project
(his account, his email — Koda must not register it for him), decide
the moderation rule (who approves solutions/reports), and accept that
accounts mean personal data duties (privacy note, delete-my-data path).
Free tier is enough to start; paid only if traffic proves it.

Alternative at this stage: a tiny self-hosted API (e.g. PocketBase,
single binary, open source) on a cheap/free host — more control, more
maintenance. Supabase is the lower-effort first step.

## Stage 3 — city scale (only if a city/community adopts it)

- **Decidim** or **Consul Democracy** (both open source, built for
  participatory democracy): proposals, voting, meetings, budgets.
  Heavy to run; only worth it with a real municipality/community
  partner and a named moderator team.
- Still Broken's taxonomy + cross-country solution links remain the
  differentiator; Decidim/Consul would be the participation engine
  underneath, not a replacement for the board's idea.

## What never changes

- Text-only solutions. Honest evidence, no invented statistics or
  vote counts. Open data export. MIT licence.
- Businesses/government/community are the solution side; citizens are
  the problem + vote side. Voting measures demand; it does not promise
  anyone will build the fix.

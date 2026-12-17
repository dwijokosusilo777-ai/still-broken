# StillProblem — Can AI Solve It?

**Live site: https://stillproblem.my.id/** (graph: https://stillproblem.my.id/graf.html)

The AI challenge board for everyday problems. An open-source board that
challenges AI with real, news-verified everyday problems — waste collection,
public transport, queues, water, the cost of groceries — each asking how AI
could solve it, what data AI needs, and where AI honestly stops. It's my
problem, then submit yours.

Not billion-dollar problems. Daily ones. The board has two sides:
**citizens** pin the problems they keep complaining about, and
**businesses** (Private), **Government** desks and the **Community** take
the solutions. A problem with no solution pinned yet is an open
opportunity — a customer need nobody is serving.

**Pilot:** everyday problems from around the world, growing over time. Problems are
filed by **country** (the main filter; city/area detail lives in the
description) and **category** (see `data/taxonomy.json`) — and similar
problems are linked across countries (`related_problems`). A solution that
copies a fix proven elsewhere links back with `based_on` (e.g. Jakarta
traffic copies London's congestion charge, Singapore's road pricing and
Bogotá's busway; the graph draws these as thick red dashed “copies” lines).
Clicking any graph dot shows a plain-sentence caption: in [place] there is
a problem [X] that can be tackled by [solution] handled by [handler].
Every problem carries a **business idea** (`business_idea`): the supply gap,
who would pay, and how it makes money (per-transaction fee, subscription,
ads, commission, government contract) — honest and plausible, no invented
market numbers. Every problem also carries **feasibility labels**
(`feasibility`): capital to start (Near-zero / Small / Medium / Large),
technical difficulty (No-code / Simple app / Needs official data / Needs
hardware), who pays, and regulatory risk (Low / Medium / High), with a short
note on the capital and the risk. These labels are StillProblem's own
assessment for a local first version — estimates a founder can filter by on
the [opportunities page](https://stillproblem.my.id/opportunities/), not
facts, not a market size, and not a promise a startup will succeed. Capital
bands: Near-zero = a phone, free tools, or a printed board; Small = one
local pilot built part-time; Medium = a small team, integrations, or field
operations; Large = infrastructure or national rollout. Every problem also
carries a **How AI could solve this** panel (`ai_solution`): AI's role, the
data it needs, its honest limits, a readiness label (Ready now / Ready with
official data / Not yet), and the physical robot that could help
(`ai_solution.robot`) — what it would do, where it stops, and the estimated
total cost of getting one (unit + shipping + installation + operator training
+ first-year maintenance) as a US-dollar range grounded in published prices of
similar robots. Where no robot makes sense, the field says so honestly
(`"relevant": false` with a note) instead of inventing hardware. Robot costs
are our assessment, not a quote. BinCheck AU (Australia, "Which bin does this go in?") is the
worked example of a community solution already proven in part.

## Staying small on purpose (the operating model)

This board is deliberately small and simple, so a few volunteers can run it
well for years — open source (MIT), with ads (AdSense) as the intended way to
cover its small costs, not growth at any price.

- **Country is the main filter.** Visitors pick a country and see its
  problems. The city, neighbourhood, market, or route is written inside each
  problem's description — contributors do not file into a complicated
  country > city > area tree. Even the smallest social problem is still
  recorded, under its country. (Older pilot entries keep their city/area
  fields in the data; they show in the description, not as filters.)
- **AI publishes what passes screening.** Since 2026-12-14 there is no
  monthly moderation queue: the moderator approved the AI publishing
  submissions and catalogue entries that pass strict screening — official
  link verified live, no duplicates, country/category from the official
  lists, and problems only with a verified news source. Publishing is
  gradual: a screened service is pinned first where it attaches precisely
  to a problem already on the board; entries that do not attach precisely
  yet stay in the inbox for a later stage, and rejected entries keep
  their written reason. Nothing is thrown away, the daily report says
  what was published, and the moderator can stop or change this rule at
  any time. Votes — "I feel this too" — are a signal of how widely a
  problem is felt, never proof that a claim is true.
- **The verified-news rule does not shrink.** Only problems based on verified
  news media are pinned, with attribution and a checkable link (outlet,
  article title, date). No campaigning, no candidate or party names, right
  of reply for anyone mentioned, screening before anything appears.

## How a solution gets pinned (text only, no backend)

1. Open any problem notice on the board.
2. Write the fix in plain words in the "Propose a solution" form, choose who
   should handle it (Government / Private / Community), add a name or alias
   if you like. No uploads, no photos, no account.
3. **Send my submission** opens a prefilled form with everything you wrote.
   **Copy instead** puts the same text on your clipboard — paste it anywhere.
4. It enters the inbox and is screened automatically (duplicates, official
   spellings, verified news for problems). What passes screening is
   published by the AI gradually — no monthly moderation queue — pinned
   onto the notice with a status: `Proposed`, `In progress`, or `Proven`.
   What fails stays in the inbox with its written reason.

The site itself is static (GitHub Pages friendly) and the board is the open
data file. The one small backend is the vote receiver (Cloudflare Worker +
D1, see `worker/`): GitHub sign-in pop-up, vote counted automatically,
live totals for everyone.

> Maintainer note: once the public repo exists, set `REPO` at the top of
> `assets/app.js` to its URL so the GitHub-issue button points at the real
> repo. The copy-text button works regardless.

## Run it
Open `preview.html` in a browser (single file), or serve the folder:
`python3 -m http.server` then visit localhost. Host free on GitHub Pages:
push this folder to a repo, enable Pages on the main branch.

## Structure
- `index.html` — the noticeboard
- `graf.html` + `assets/graph.js` — simple mind-map view: pick one problem
  (filter by country), its solutions circle it, the same problem in other
  countries sits on the outer ring. Red = no solution yet (open
  opportunity). Pure canvas, no library.
- `robots.txt`, `sitemap.xml`, `favicon.svg` — search-engine basics pointing
  at https://stillproblem.my.id
- `problem/`, `country/`, `category/`, `opportunities/`, `solutions/` —
  generated SEO pages, one per problem / country / category, plus the
  open-gap and already-solving indexes. Regenerate after every AI
  publishing round, when `data/problems.json` changes:
  `python3 tools/generate_seo_pages.py` — it also rewrites `sitemap.xml`,
  `assets/seo-links.js`, and the homepage browse section. Do not edit the
  generated pages by hand.
- `assets/style.css`, `assets/app.js` — no framework, no build step
- `data/problems.json` — all problems and their pinned solutions, open data
- `data/taxonomy.json` — the ordered lists: countries, categories,
  handlers, statuses, link fields. Country is the main filter; pick from
  the lists, do not invent spellings
- `preview.html` — standalone single-file preview (regenerate after edits:
  inline the CSS, the JSON as `window.PROBLEMS`, and `app.js` into index.html)

## Contribute a problem
Add one object to `data/problems.json` with: `id`, `title`, `place`,
`country`, `city`, `area`, `category`, `subcategory`, `who`, `frequency`,
`evidence`, `existing`, `gap`, `idea`, `status` (`Solved`, `Partially solved`, or `Open gap` — see the label rule below), `source` (link or empty), `related_problems` (ids of
the same problem in other places), and `solutions` (start with `[]`).
`country` is the filing that matters; write the city/area detail in
`place`/the description (leave it empty if you do not know it — never
guess). New submissions are screened automatically and what passes is
published by the AI gradually (no monthly moderation queue). Honest
evidence only — no invented
statistics. Then open a pull request.

## Contribute a solution (text only)
Easiest: use the form on the problem's notice. By hand: add one object to
that problem's `solutions` list:

```json
{ "text": "Council posts the fee table at every market gate.",
  "handler": "Government", "status": "Proposed", "by": "your alias",
  "based_on": "" }
```

- `handler`: `Government`, `Private`, or `Community` — who is best placed to
  actually do it, not who you wish would.
- `status`: `Proposed` (idea), `In progress` (someone is building/doing it),
  `Proven` (it already works somewhere — say where in the text).
- `by`: name or alias, optional. Anonymous is fine.
- `based_on`: if your fix copies one that already works in another
  country, link it as `"p38#0"` (solution 0 of problem p38) and say in the
  text what must change locally. Proven there is not proven here.
- Text only: no images, no attachments, no ads, no links to your own shop
  unless the solution itself is the working example.

## Map an existing service (SaaS / government / community)

**Label rule.** **Solved** only when a service covers the whole country
*and* verified evidence shows the problem itself fell (fewer violations,
fewer people affected) — recorded as `solved_proof` {text, url, checked}.
**Partially solved** when a service is mapped but is not nationwide, or
its results are not proven yet. **Open gap** when no service is mapped.
Where a service exists, the notice maps it: **"Partially solved —
services mapped: [name] (Government / Private / Community, country)"**
with the official link and the date it was checked. As of 2026-12-12, 31 of 40
problems have an existing service mapped (33 official links) — e.g.
BinCheck AU (Community, Australia), PIHPS Bank Indonesia (Government,
Indonesia), Transport for London Congestion Charge (Government, United
Kingdom), TransMilenio (Government, Colombia), LTA ERP (Government,
Singapore), FixMyStreet (Community, United Kingdom). Partial coverage
is stated in the note — a city service is never dressed up as national.
A problem with an empty `existing_solutions` list means no verified
existing service was found yet: that empty space is the supply gap.

Contributors can propose an official link with evidence — both board
forms (report a problem, submit a solution) have optional fields for the
service name, its official link, and who runs it
(Government/Private/Community), and those fields travel into the copied
text and the GitHub issue. By hand, add to the problem's
`existing_solutions` list:

```json
{ "name": "FixMyStreet", "url": "https://www.fixmystreet.com/faq",
  "handler": "Community", "country": "United Kingdom",
  "status": "Proven", "checked": "2026-12-12",
  "note": "Citizens pin a problem on a map; the report goes to the right council." }
```

Only official, live links that were checked on the `checked` date. No
invented product names or URLs. The AI publishes what passes screening,
gradually and strictly, and the verified-news rule for problems does
not change.

## Licence
MIT. Copy it for your town, school, or neighbourhood.

## Vote + submit (social stage, honest limits)

Citizens can tap **"I feel this too"** (agree) or **"I don't feel
this"** (disagree) on any problem. A GitHub sign-in pop-up opens
(public identity only: no repo, no email), they approve once, and the
vote is counted automatically in the background — no form, no submit
button. Each notice shows the agree/disagree percentage as a
two-colour bar, plus the voter count underneath so a small sample is
not dressed up as a big one. The percentage is a **live total from
all voters**, one vote per GitHub account per problem (enforced by
the vote database primary key; duplicates do not double-count,
changed votes move, tapping again undoes). **Most felt** sorts by
percentage agree, then number of voters. Citizens can also **submit a
solution** on a notice and **report a problem** from the form on the
board — all text only, no account needed to copy the ready text, GitHub
issue to file it publicly. Counts start at 0 — never invented. The
vote receiver is a free-tier Cloudflare Worker + D1 (`worker/`); what
it stores is listed in `worker/README.md` and the privacy policy.

## Source rule: verified news only

Every problem must trace to verified news reporting.

- A problem is pinned only when verified news media reported it, with a
  checkable source: `source_media: {outlet, title, date, url}` and
  `news_verified: true`.
- The board states only what that media reported, with clear attribution:
  *according to [outlet], [date]*. It adds no accusation of its own.
- A person or company is never named as being at fault unless verified news
  named them — and then it is written as attribution, not as our conclusion.
- A citizen complaint with no news source does not appear as a problem.
  Anyone can propose a problem **with a news link attached**, propose a
  text solution, and vote.
- Older pilot problems from observation are marked honestly
  **“Not yet news-verified”** (`news_verified: false`,
  `source_media: null`). They are kept, not quietly deleted, and must not
  contain accusations against any named party.
- **No campaigning:** no candidate names, no party names, no election appeals.
- **Right of reply:** a government, company, or person mentioned may pin
  their response and solution on the same notice.
- **Screening before pinning:** nothing appears unscreened; the AI checks
  the news source, the official link, duplicates, and official spellings
  first, then publishes what passes, gradually.

### Media verification checklist

A news source passes when:

1. It has a clear legal entity / newsroom — company name, address, person in
   charge. Where the country has a press council, media regulator, or recognized
   editorial-standards body, registration or membership there is a strong
   signal.
2. The story has a named reporter + editor + date + a correction /
   right-of-reply mechanism.
3. It is not anonymous or disposable — an archived domain, clear identity.
4. The story can be re-checked — live link, clear headline/date, sources named.

Tiers:

- **Tier 1** — verified national/international media + news agencies
  (for example Reuters, AP, AFP, BBC, and national broadcasters or newspapers with published editorial standards) pass directly.
- **Tier 2** — local media with a clear newsroom passes, labelled with the
  outlet name as-is (`source_media.tier: 2`).
- **Does not pass** — personal blogs, social media, no newsroom, copy-paste
  without a source, no reporter/date. Being indexed by Google is **not** a
  requirement.

How to verify in practice: check the newsroom / about-us page; check registration or membership with the country's press council, media
regulator, or editorial-standards body, where one exists; check the archive and domain age;
check whether the outlet corrects its mistakes; cross-check at least two
outlets for sensitive problems.

## Digital universe

`/digital/` is the second StillProblem world: digital problems by kind (Files, Photos, Accounts, Home tech, Money & safety, Access) on a dotted office desk, same style, labels, vote pop-up and submit flow as the everyday globe. Data lives in `data/digital-problems.json`; `tools/generate_seo_pages.py` also generates `/digital/problem/<slug>/` pages and sitemap entries. Digital sources are labelled by kind — verified news/research, verified posts from accounts with over 1 million followers, forum threads legitimated by other members, official sources — never blurred together, and nothing is published that would stir polarisation, conflict, or SARA offence.

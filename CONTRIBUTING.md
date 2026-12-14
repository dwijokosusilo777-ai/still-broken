# Contributing

Two ways in, both text only. No uploads, no photos, no account needed to
propose — the form on each notice gives you ready-to-paste text or a
prefilled GitHub issue.

## Staying small on purpose — read this first

- **Country is the main filter.** File a problem under its country and write
  the city, neighbourhood, market, or route inside the description. There is
  no country > city > area tree to learn. Even the smallest social problem
  is recorded, under its country.
- **AI publishes what passes screening.** Since 2026-12-14 there is no
  monthly moderation queue: the moderator approved the AI publishing what
  passes strict screening — official link verified live, no duplicates,
  country/category from the official lists, problems only with verified
  news. Publishing is gradual: screened services pin first where they
  attach precisely to a board problem; entries that do not attach yet stay
  in the inbox, rejected entries keep their written reason, and nothing
  is lost. Votes are a signal of how widely a problem is felt, never
  proof of truth. The moderator can stop or change this rule any time.
- **Verified-news rule stays:** verified news only, with outlet + article title +
  date + link, attribution only, no campaigning or candidate/party names,
  right of reply, screening before anything appears (details below).

## Pin a problem
Add one object to `data/problems.json`: a real, everyday problem — title,
place, who it hurts, how often, honest evidence, what exists now, the gap,
a fix a local could build, status (`Solved` / `Partially solved` / `Open gap` — see the label rule below), source
link or empty, and `"solutions": []`.

File it simply (`data/taxonomy.json`) — pick, do not invent:

- **Country is the main filter.** `country` always; write the city,
  neighbourhood, market, or route in `place`/the description (only if you
  know it — never guess).
- **Category.** e.g. `Transport`, `Waste`. Use the exact spelling from the
  taxonomy; the moderator adds finer detail if needed.
- **Same problem elsewhere?** Link it: `"related_problems": ["p38"]` —
  ideally the same problem in another country, so citizens and businesses
  can see how it was handled there.

## Pin a solution
Use the "Propose a solution" form on the problem's notice, or add one object
to its `solutions` list by pull request:

```json
{ "text": "One or two plain sentences. What happens, who does it, how often.",
  "handler": "Government | Private | Community",
  "status": "Proposed | In progress | Proven",
  "by": "name or alias (optional)",
  "based_on": "p38#0 (optional — copies solution 0 of problem p38)" }
```

- Pick the handler who can actually do it: **Government** (council, agency,
  public service), **Private** (a business could charge for it), or
  **Community** (neighbours, volunteers, associations).
- Mark `Proven` only if it already works somewhere — name the place.
  `In progress` means someone is really building or doing it now.
- Copying a fix from another country is encouraged — that is the point of
  the board. Link it with `based_on` (e.g. Jakarta traffic based on
  London `p38#0`, Bogotá `p39#0`, Singapore `p40#0`) and say honestly what
  must change locally. Proven there is not proven here.
- Keep it small and local enough to start this month.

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

## Add a business idea
For a problem whose supply of solutions is scarce or missing, add
`"business_idea": { "gap": ..., "customer": ..., "monetisation": ... }`:
what is scarce/not built yet in that place, who would actually pay, and how
it makes money (per-transaction fee, subscription, ads, commission,
government contract). Honest and plausible — no invented market sizes or
revenue numbers.

## House rules (both)
Honest evidence only. No invented statistics — qualitative is fine, say
"observation" when that is what it is. No ads, no self-promotion, no
billion-dollar abstractions. Daily problems, daily fixes.

## Vote, report, submit (no GitHub needed to copy)

- **Vote:** tap "I feel this too" (agree) or "I don't feel this"
  (disagree) on a notice. The notice shows the agree/disagree
  percentage, a two-colour bar, and the voter count. One choice per
  problem is saved in your browser and can be changed or removed;
  "Make my vote count" files a short public GitHub issue and it is
  counted into the public `votes_agree` / `votes_disagree` total
  automatically by a GitHub Action — no waiting, no manual moderation
  (legacy `votes` mirrors `votes_agree`; one vote per GitHub account
  per problem, duplicates do not double-count, changed votes move). Until shared storage/backend
  exists, the displayed percentage is the public recorded count plus
  your browser choice — not a live total from all visitors. Every
  problem starts at 0% / 0% / 0 voters — counts are never invented or
  bought.
- **Report a problem:** use the form on the board (problem, country, city/
  area detail for the description, category, who feels it, verified news
  link). Copy the ready text or send the prefilled GitHub issue. It enters
  the inbox, is screened automatically, and what passes is published by
  the AI gradually — no monthly moderation queue.
- **Submit a solution:** use the form on the notice (alias, handler,
  text). Same copy-or-issue flow.

## Source rule: verified news only

Every problem must trace to verified news reporting. Read this before
pinning a problem.

- Pin a problem only with verified news: add
  `"source_media": {"outlet": "...", "title": "...", "date": "YYYY-MM-DD", "url": "https://..."}`
  and `"news_verified": true`. The link must open the actual article.
- Write only what the outlet reported, attributed: *according to [outlet],
  [date]*. Do not add your own accusation.
- Never name a person or company as being at fault unless the verified news
  named them, and then write it as attribution, not as our conclusion.
- No news source, no pin. A personal complaint alone does not become a
  problem; propose it with a news link attached. Solutions (text) and votes
  are always welcome.
- Problems without a news source stay marked **“Not yet news-verified”** (`"news_verified": false, "source_media": null`) and must not
  contain accusations against any named party. Do not delete them quietly;
  find them a news source instead.
- No campaigning: no candidate names, no party names, no election appeals.
- Right of reply: anyone mentioned may pin a response/solution on the notice.
- Screening before pinning: the AI checks the news source, official link,
  duplicates, and official spellings first, then publishes what passes.

### Media verification checklist (use this when finding a news source)

A source passes when: (1) clear legal entity/newsroom — company name,
address, person in charge (where the country has a press council, media regulator, or recognized editorial-standards body, registration or membership there is a strong signal); (2) named reporter + editor + date + correction /
right-of-reply mechanism; (3) not anonymous/disposable — archived domain,
clear identity; (4) story can be re-checked — live link, clear headline/date,
sources named.

- **Tier 1** (`"tier": 1`): verified national/international media + news
  agencies (for example Reuters, AP, AFP, BBC, and national broadcasters or newspapers with published editorial standards) — pass directly.
- **Tier 2** (`"tier": 2`): local media with a clear newsroom — passes,
  labelled with the outlet name as-is.
- **Does not pass:** personal blogs, social media, no newsroom, copy-paste
  without source, no reporter/date. Google indexing is NOT a requirement.

Verify practically: newsroom/about-us page, registration or membership with the country's press council, media regulator, or editorial-standards body, where one exists, archive + domain age, does the outlet correct mistakes, and
cross-check at least two outlets for sensitive problems.

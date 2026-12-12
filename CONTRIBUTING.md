# Contributing

Two ways in, both text only. No uploads, no photos, no account needed to
propose — the form on each notice gives you ready-to-paste text or a
prefilled GitHub issue.

## Pin a problem
Add one object to `data/problems.json`: a real, everyday problem — title,
place, who it hurts, how often, honest evidence, what exists now, the gap,
a fix a local could build, status (`Open` / `Partially solved`), source
link or empty, and `"solutions": []`.

File it in the ordered taxonomy (`data/taxonomy.json`) — pick, do not invent:

- **Location: Country > City > Area.** `country` always; `city` only if you
  know the named city/town (else `""` — never guess); `area` is the
  neighbourhood, market, office, route, or `Citywide`.
- **Category > Sub-category.** e.g. `Transport > Congestion`,
  `Waste > Which bin`. Use the exact spelling from the taxonomy.
- **New sub-category or city?** Open an issue proposing it first, with one
  real problem that needs it. Maintainers add it to `taxonomy.json` so the
  board stays ordered instead of sprouting near-duplicates.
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

- **Vote:** tap "I feel this too" on a notice. It is saved in your
  browser; "Record vote on GitHub" files it publicly so maintainers
  can add it to the shared `votes` count (one per person per problem,
  duplicates removed). Every problem starts at 0 — counts are never
  invented or bought.
- **Report a problem:** use the form on the board (problem, country >
  city > area, category > sub-category from the taxonomy, who feels
  it). Copy the ready text or send the prefilled GitHub issue.
- **Submit a solution:** use the form on the notice (alias, handler,
  text). Same copy-or-issue flow.

## Source rule: verified news only — anti-fitnah

**Biar kita ga fitnah** — so that we do not slander anyone. Read this before
pinning a problem.

- Pin a problem only with verified news: add
  `"source_media": {"outlet": "...", "title": "...", "date": "YYYY-MM-DD", "url": "https://..."}`
  and `"news_verified": true`. The link must open the actual article.
- Write only what the outlet reported, attributed: *according to [outlet],
  [date]*. Do not add your own accusation.
- Never name a person or company as being at fault unless the verified news
  named them, and then write it as attribution, not as our conclusion.
- No news source, no pin. A citizen complaint alone does not become a
  problem; propose it with a news link attached. Solutions (text) and votes
  are always welcome.
- Problems without a news source stay marked **“Belum terverifikasi
  berita”** (`"news_verified": false, "source_media": null`) and must not
  contain accusations against any named party. Do not delete them quietly;
  find them a news source instead.
- No campaigning: no candidate names, no party names, no election appeals.
- Right of reply: anyone mentioned may pin a response/solution on the notice.
- Moderation before pinning: a maintainer checks the news source first.

### Media verification checklist (use this when finding a news source)

A source passes when: (1) clear legal entity/newsroom — company name,
address, person in charge (Indonesia: Dewan Pers registration/verification
is a strong benchmark); (2) named reporter + editor + date + correction /
right-of-reply mechanism; (3) not anonymous/disposable — archived domain,
clear identity; (4) story can be re-checked — live link, clear headline/date,
sources named.

- **Tier 1** (`"tier": 1`): verified national/international media + news
  agencies (Kompas, Tempo, Detik, BBC, Reuters, AP, Antara) — pass directly.
- **Tier 2** (`"tier": 2`): local media with a clear newsroom — passes,
  labelled with the outlet name as-is.
- **Does not pass:** personal blogs, social media, no newsroom, copy-paste
  without source, no reporter/date. Google indexing is NOT a requirement.

Verify practically: newsroom/about-us page, Dewan Pers registration (ID
media), archive + domain age, does the outlet correct mistakes, and
cross-check at least two outlets for sensitive problems.

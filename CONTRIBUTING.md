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

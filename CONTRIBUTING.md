# Contributing

Two ways in, both text only. No uploads, no photos, no account needed to
propose — the form on each notice gives you ready-to-paste text or a
prefilled GitHub issue.

## Pin a problem
Add one object to `data/problems.json`: a real, everyday problem — title,
place, country, category, who it hurts, how often, honest evidence, what
exists now, the gap, a fix a local could build, status (`Open` /
`Partially solved`), source link or empty, and `"solutions": []`.

## Pin a solution
Use the "Propose a solution" form on the problem's notice, or add one object
to its `solutions` list by pull request:

```json
{ "text": "One or two plain sentences. What happens, who does it, how often.",
  "handler": "Government | Private | Community",
  "status": "Proposed | In progress | Proven",
  "by": "name or alias (optional)" }
```

- Pick the handler who can actually do it: **Government** (council, agency,
  public service), **Private** (a business could charge for it), or
  **Community** (neighbours, volunteers, associations).
- Mark `Proven` only if it already works somewhere — name the place.
  `In progress` means someone is really building or doing it now.
- Keep it small and local enough to start this month.

## House rules (both)
Honest evidence only. No invented statistics — qualitative is fine, say
"observation" when that is what it is. No ads, no self-promotion, no
billion-dollar abstractions. Daily problems, daily fixes.

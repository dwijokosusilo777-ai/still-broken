# Still Broken — Everyday Problems Atlas

An open-source community noticeboard that connects everyday problems with
text-only solutions: the bin, the bus, the queue, the water, the price of rice.

Not billion-dollar problems. Daily ones. The board has two sides:
**citizens** pin the problems they keep complaining about, and
**businesses** (Private), **Government** desks and the **Community** take
the solutions. A problem with no solution pinned yet is an open
opportunity — a customer need nobody is serving.

**Pilot:** 40 problems across 23 countries, 39 solutions pinned. Problems are
filed in an ordered taxonomy — **Country > City > Area** and
**Category > Sub-category** (see `data/taxonomy.json`) — and similar
problems are linked across countries (`related_problems`). A solution that
copies a fix proven elsewhere links back with `based_on` (e.g. Jakarta
traffic copies London's congestion charge, Singapore's road pricing and
Bogotá's busway; the graph draws these as thick red dashed “copies” lines).
Clicking any graph dot shows a plain-sentence caption: in [place] there is
a problem [X] that can be tackled by [solution] handled by [handler].
Problems with a scarce supply of solutions also carry a **business idea**
(`business_idea`): the supply gap, who would pay, and how it makes money
(per-transaction fee, subscription, ads, commission, government contract)
— honest and plausible, no invented market numbers. BinCheck AU (Australia, "Which bin does this go in?") is the
worked example of a community solution already proven in part.

## How a solution gets pinned (text only, no backend)

1. Open any problem notice on the board.
2. Write the fix in plain words in the "Propose a solution" form, choose who
   should handle it (Government / Private / Community), add a name or alias
   if you like. No uploads, no photos, no account.
3. **Copy ready text** puts a formatted proposal on your clipboard — paste it
   anywhere. **Send via GitHub issue** opens a prefilled issue in the repo.
4. A maintainer reviews it and pins accepted solutions onto the notice with a
   status: `Proposed`, `In progress`, or `Proven`.

The site is fully static (GitHub Pages friendly). There is no server and no
database; the board itself is the open data file.

> Maintainer note: once the public repo exists, set `REPO` at the top of
> `assets/app.js` to its URL so the GitHub-issue button points at the real
> repo. The copy-text button works regardless.

## Run it
Open `preview.html` in a browser (single file), or serve the folder:
`python3 -m http.server` then visit localhost. Host free on GitHub Pages:
push this folder to a repo, enable Pages on the main branch.

## Structure
- `index.html` — the noticeboard
- `graf.html` + `assets/graph.js` — Obsidian-style graph view: problems,
  solutions, handlers, countries and categories as connected dots.
  Pulsing red problems have no solution yet (open opportunities);
  click any dot for its notice. Pure canvas, no library.
- `assets/style.css`, `assets/app.js` — no framework, no build step
- `data/problems.json` — all problems and their pinned solutions, open data
- `data/taxonomy.json` — the ordered lists: Country > City > Area,
  Category > Sub-category, handlers, statuses, link fields. Pick from it;
  do not invent spellings
- `preview.html` — standalone single-file preview (regenerate after edits:
  inline the CSS, the JSON as `window.PROBLEMS`, and `app.js` into index.html)

## Contribute a problem
Add one object to `data/problems.json` with: `id`, `title`, `place`,
`country`, `city`, `area`, `category`, `subcategory`, `who`, `frequency`,
`evidence`, `existing`, `gap`, `idea`, `status` (`Open` or
`Partially solved`), `source` (link or empty), `related_problems` (ids of
the same problem in other places), and `solutions` (start with `[]`).
Pick `city`/`area` and `subcategory` from `data/taxonomy.json`; leave `city`
empty if you do not know it — never guess. To propose a new sub-category
or city, open an issue first so the list stays ordered. Honest evidence only — no invented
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

## Licence
MIT. Copy it for your town, school, or neighbourhood.

## Vote + submit (social stage, honest limits)

Citizens can tap **"I feel this too"** on any problem and sort the
board by **Most felt (votes)**; they can **submit a solution** on a
notice and **report a problem** from the form on the board — all text
only, no account needed to copy the ready text, GitHub issue to file
it publicly. The site is still static with no server: your vote lives
in your browser on top of the public `votes` count in
`data/problems.json` (starts at 0, counted by maintainers from public
GitHub vote issues, never invented). The staged plan to a real shared
counter and accounts — GitHub Issues first, then Supabase, Decidim/
Consul only at city scale — is in `docs/backend-plan.md`.

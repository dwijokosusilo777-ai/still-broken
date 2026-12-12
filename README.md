# Still Broken — Everyday Problems Atlas

An open-source community noticeboard that connects everyday problems with
text-only solutions: the bin, the bus, the queue, the water, the price of rice.

Not billion-dollar problems. Daily ones. The board has two sides:
**citizens** pin the problems they keep complaining about, and
**businesses** (Private), **Government** desks and the **Community** take
the solutions. A problem with no solution pinned yet is an open
opportunity — a customer need nobody is serving.

**Pilot:** 36 problems across 21 countries, 29 proposed solutions pinned on
14 of them. BinCheck AU (Australia, "Which bin does this go in?") is the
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
- `preview.html` — standalone single-file preview (regenerate after edits:
  inline the CSS, the JSON as `window.PROBLEMS`, and `app.js` into index.html)

## Contribute a problem
Add one object to `data/problems.json` with: `id`, `title`, `place`,
`country`, `category`, `who`, `frequency`, `evidence`, `existing`, `gap`,
`idea`, `status` (`Open` or `Partially solved`), `source` (link or empty),
and `solutions` (start with `[]`). Honest evidence only — no invented
statistics. Then open a pull request.

## Contribute a solution (text only)
Easiest: use the form on the problem's notice. By hand: add one object to
that problem's `solutions` list:

```json
{ "text": "Council posts the fee table at every market gate.",
  "handler": "Government", "status": "Proposed", "by": "your alias" }
```

- `handler`: `Government`, `Private`, or `Community` — who is best placed to
  actually do it, not who you wish would.
- `status`: `Proposed` (idea), `In progress` (someone is building/doing it),
  `Proven` (it already works somewhere — say where in the text).
- `by`: name or alias, optional. Anonymous is fine.
- Text only: no images, no attachments, no ads, no links to your own shop
  unless the solution itself is the working example.

## Licence
MIT. Copy it for your town, school, or neighbourhood.

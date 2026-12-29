# StillProblem — Social Media Share Templates

Globe style: black, card mosaic, yellow accent. IBM Plex Mono throughout. English, international standard.
Tagline: **It's my problem, then submit yours.**
**One call to action per card.** Never stack vote + submit + globe in one post.

## The three calls to action

| Variant | Button on the card | Goal |
|---|---|---|
| `vote` | **I feel this too →** | People vote on that problem |
| `submit` | **Submit yours →** | "It's my problem, then submit yours." People post a problem/solution from their country |
| `globe` | **See the globe →** | People just open and spin the atlas |

## Formats

- `template-kosong/template-persegi-1080x1080.png` — Instagram / Threads feed
- `template-kosong/template-vertikal-1080x1920.png` — Story / Reels cover
- `template-kosong/template-lebar-1200x675.png` — X / Facebook link post

Filled examples are in `contoh/` — every format × every call to action,
using real board problems: Jakarta traffic (Indonesia), which bin (Australia),
uncollected rubbish (Kenya, open gap).

To make a new card: edit `PROBLEMS` in `buat-template.py`, run `python3 buat-template.py`.
Keep the badge honest: yellow **Partially solved: [name]** when a real
service is mapped (not yet nationwide or proven), amber **Open gap —
nobody mapped yet** when it is not. **Solved** (green) only with
nationwide coverage and verified proof the problem itself fell.

---

## Captions — vote ("I feel this too")

**Square (Instagram / Threads)**
> Traffic jam every day in Jakarta — is there a faster way across town?
> If this is your morning too, tap "I feel this too" on the board.
> https://stillproblem.my.id

**Vertical (Story / Reels)**
> Jakarta, every weekday. Feel this too?
> Vote on the board: stillproblem.my.id

**Wide (X / Facebook)**
> One everyday problem, mapped: Jakarta's daily traffic jam.
> Feel it too? Vote here: https://stillproblem.my.id

## Captions — submit ("Submit yours")

**Square (Instagram / Threads)**
> Which bin does this go in? In Australia the answer changes by council —
> so it is mapped, council by council.
> It's my problem, then submit yours. Post the everyday problem from your country, with a news source.
> https://stillproblem.my.id

**Vertical (Story / Reels)**
> It's my problem, then submit yours.
> Post yours: stillproblem.my.id

**Wide (X / Facebook)**
> We map everyday problems by country: partially solved where a service
> is mapped, open gap where none is yet.
> It's my problem, then submit yours — a problem or a solution from your country: https://stillproblem.my.id

## Captions — globe ("See the globe")

**Square (Instagram / Threads)**
> Rubbish not collected, nobody to tell — Kenya. An open gap on the board:
> no mapped service yet.
> Spin the globe of everyday problems: https://stillproblem.my.id

**Vertical (Story / Reels)**
> 40 problems. 23 countries. One globe.
> See it: stillproblem.my.id

**Wide (X / Facebook)**
> Everyday problems around the world, on one globe — who already solves them,
> and where the gaps are. https://stillproblem.my.id

---

## Rules of use

- One post, one problem, one call to action.
- Only problems already on the board, with their real country and badge.
- No promised rewards, no exaggerated claims, no mass tagging.
- Submissions still need a verified news source and pass monthly moderation —
  say so when the `submit` variant is used.

# StillProblem vote pop-up — activation

Status: LIVE since 14 Dec 2026 at
https://stillproblem-vote.stillproblem.workers.dev — Worker + D1
deployed, GitHub OAuth App "StillProblem" created, client secret held
only as a Worker secret, `WORKER_URL` set in `assets/vote-popup.js`,
"How votes work" and privacy text updated to the live wording, the
one pre-existing recorded vote (p02) migrated into D1 so the count
stays one, and the hourly `stillproblem-count-votes` issue-counting
cron switched off.

Visitor flow once live: tap a vote → GitHub sign-in popup → approve
once (public identity only: no repo, no email) → popup closes, vote
counted, percentage live for everyone. No form, no submit button.

## Joko's part (once, ~5 minutes)

1. Connect Cloudflare in Muse (connect link from Koda), using the
   Cloudflare account Joko already has. No DNS change, no card.
2. Create the GitHub OAuth App: github.com → Settings → Developer
   settings → OAuth Apps → New OAuth App. Paste exactly:
   - Application name: `StillProblem`
   - Homepage URL: `https://stillproblem.my.id`
   - Authorization callback URL:
     `https://stillproblem-vote.<cloudflare-subdomain>.workers.dev/auth/callback`
     (Koda fills in the real subdomain after step 1.)
   - Leave "Enable Device Flow" unchecked.
3. On the app page, "Generate a new client secret". The secret goes
   straight into the Worker secret store through the secure path Koda
   provides — never into chat, never into this repo.

## Koda's part (after the above)

```sh
cd worker
npx wrangler d1 create stillproblem-votes          # put id in wrangler.toml
npx wrangler d1 execute stillproblem-votes --remote --file schema.sql
# set GITHUB_CLIENT_ID in wrangler.toml (public, not a secret)
npx wrangler secret put GITHUB_CLIENT_SECRET        # paste via secure prompt
npx wrangler secret put SESSION_SECRET              # generated, stored only there
npx wrangler deploy
```

Then set `WORKER_URL` in `assets/vote-popup.js` to the deployed
`https://stillproblem-vote.<cloudflare-subdomain>.workers.dev`,
deploy the site, and test end to end: new vote, duplicate, change
sides, undo, mobile + desktop. Only after that passes: update the
"How votes work" and privacy text to the live wording, export votes
periodically to the repo as open data, and switch off the hourly
`stillproblem-count-votes` cron so there is one count, not two.

## What is stored

GitHub numeric id, login, problem id, choice, time. Nothing else.
One account = one vote per problem (D1 primary key). Rate limited
per account and per network address. The OAuth token is used once to
read the public profile and is not stored.

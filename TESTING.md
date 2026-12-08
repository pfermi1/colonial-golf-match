# Colonial Golf Match v7.8.6 test report

The release was tested locally against the bundled v7.5.0 schema and application. The shared-match tests run the actual Netlify handler and apply the actual migration to PostgreSQL through PGlite. A local adapter substitutes for Supabase’s PostgREST transport.

| Check | Result |
|---|---|
| Quota rules | Passed nine automated tests covering tee ratings and hole pars, handicap rounding and plus indexes, 3–5 player team sizes, balancing and manual swaps, gross-score points, incomplete holes, half quotas, standings, tied winners, fractional cents, zero-sum settlement, and HCP Skins strokes, wins, ties, missing scores, and carryovers. Companion Ball tests verify team sizes, full Course HCP net scoring, plus handicaps, scores above seven, and valid custom Ball stakes. |
| Migration and preservation | Passed. Applied the migration twice with seeded historical data. Historical teams and scores survived. New API operations ran as a local equivalent of the Supabase service role. Anon and authenticated roles lacked direct access to the roster and both Quota RPCs. |
| Shared match and roster API | Passed. Tested all three competition types, unequal individual scoring groups, invalid team sizes, separate roster keys, duplicate handling, concurrent roster revision checks, saved roster edits and removals, match snapshots, four-digit codes, competing claims, unauthorized edits, full-match join restriction, saved score corrections, confirmation and locking, and creator-only removal. The API persists five-player 1 / 2+3 Ball with a custom stake and rejects invalid amounts and mismatched formats. The visibility test verifies that a hole stays private until every player across three scoring groups has a score, with a captain able to read only their own unreleased scores. |
| Browser workflow | Passed on Chromium and WebKit with desktop and emulated iPhone sessions. Separate browser contexts created and claimed two groups, shared scores, resumed a match after reload, retried a failed save, confirmed both cards, viewed settlement and scorecards, deleted the completed test match, and opened the saved roster from a shared link. A separate browser was able to copy the link, remember the roster, and choose whether to switch an existing roster. A separate run claimed both teams on one device, entered the final hole for both teams, and locked each card directly. Confirm remained disabled while any score was blank. The browser tests also preserve the roster and selections when navigating setup, confirm the roster before building teams, check player quota labels, and verify the 18-hole team bet heading. Additional browser coverage checks the Gold tee default, automatic recall of players used in a Quota match, saving updated indexes, preservation of returning tees, and removal from history. Browser checks also select HCP Skins, save its tie rule in the match, and show the final standings and hole-by-hole results. The golfer review test verifies strokes off the lowest selected course HCP and recalculates them when the lowest golfer is deselected. The browser workflow also runs net 1 / 2 Ball alongside Quota and Skins, checking the score-entry allowance, the $8 / $8 maximum losses at $2 per bet, and the final $16 settlement for a two-game sweep. Browser checks select both Ball formats before building teams, verify five-player groups with Individual Quota, and disable unavailable formats when the roster changes. Browser checks also verify opponent scorecard redaction and display the Adj HCP line on one row at the iPhone 13 viewport. Shared roster removal was tested with cancellation, removing two golfers, and preserving the selection of a retained golfer. The API test confirms previously created matches retain their player snapshots after roster removal. |
| Ball game regression | Passed. API coverage created, opened, confirmed, and removed 4- and 5-player 1 / 2 Ball and 5-player 1 / 2+3 Ball matches. Browser checks verified the Ball calculations, a press beginning at two down, and a completed 1 / 2+3 Ball settlement. |
| Deployment files | Passed local JavaScript syntax checks, Node 18-targeted esbuild bundling of the shared-match function, asset version checks, and ZIP integrity validation. |

## Production verification still pending

The existing Netlify site, GitHub repository and live Supabase database were left untouched. The tests did not use real iPhones, a Netlify deploy, or the live Supabase REST endpoint. After deploying, use the README’s two-phone procedure to verify cross-phone sync on the production connection and Safari and Home Screen cache refresh. The v7.8.6 patch uses the existing Quota migration. The existing scorecard OCR service was outside this release’s test scope.

## Repeat the tests locally

With Node 22 or newer, from the extracted app directory:

```sh
npm test
npm install --no-save --package-lock=false @electric-sql/pglite@0.6.1 playwright
npx playwright install chromium webkit
node --test tests/shared.integration.js
node --test tests/browser.integration.js
QUOTA_BROWSER=webkit node --test tests/browser.integration.js
```

These integration test packages are only needed to reproduce the local tests.

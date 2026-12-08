# Colonial Golf Match v7.8.6 · Quota Golf

Quota adds individual and team competitions to the existing shared scoring app. The two Ball games remain available. This package is for the existing GitHub → Netlify deployment and the **colonial-golf-scores** Supabase project.

## Upgrade the existing deployment

1. Unzip the release. Confirm that `index.html`, `netlify.toml`, `_headers`, and the `netlify/` directory are at the top level of the extracted files.
2. If the Quota migration succeeded during the v7.6.0 upgrade, skip this step. Otherwise, in Supabase, open **colonial-golf-scores → SQL Editor → New query**. Paste the full contents of `supabase-quota-migration.sql`, then click **Run**. Wait for success before deploying the app. The migration expects the existing v7.5.0 schema. It preserves existing match and team rows and can be run again. For a brand-new test database, apply `supabase-shared-match.sql`, `supabase-cancel-match-migration.sql`, and `supabase-game-type-migration.sql`, in that order, before the Quota migration.
3. In your existing **Colonial Golf Match** GitHub repository, make a new branch from the branch Netlify deploys. Copy the extracted files into the existing app root, replacing same-named source files. On GitHub you can use **Add file → Upload files** with the extracted files and directories, then commit to the new branch. Check that `netlify/functions/shared-match.js` and `netlify/lib/quota-api.js` are in their respective directories. Merge into the branch Netlify deploys when you are ready. Keep the previous commit available for a code rollback.
4. In Netlify, open the existing **Colonial Golf Match** site and watch **Deploys** for the GitHub commit. The existing `netlify.toml` publishes the app and bundles the functions. Keep the current `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `OPENAI_API_KEY` settings as configured. The service-role key belongs only in the function environment. Use the Git-triggered deploy so the Netlify functions are built.
5. Open the site and check the footer for **Version 7.8.6 · Quota Golf**. Close and reopen an already-open Safari or Home Screen window to load the new page. The release retains Netlify’s no-cache headers and changes the CSS and JavaScript asset URLs to 7.8.6.
6. Run the phone check below before using the release for a regular round. If rolling back the code, republish the previous Netlify deploy and leave the additive migration in place. v7.5.0 predates Quota and cannot interpret Quota matches, so use v7.8.6 to open them again.

## Run a Quota match

1. Choose **Start a Match → Quota → Set up Quota**. Pick Individual, Team, or Individual and Team.
2. Select golfers from your past Quota matches, add new golfers, or connect a shared group roster. New golfers start on Gold tees. Use **Edit** to update a returning golfer’s HCP Index or tees. Check each golfer’s box, then choose **Review selected golfers**. The review shows **Adj HCP** alongside Course HCP and Quota. Choose **Confirm golfers** to continue or **Edit golfers** to make changes. Type a plus HCP Index with the leading plus, for example `+2.1`.
3. For Team Quota, choose an available size and **Build teams**. Review each golfer’s quota beside their name and the handicap and quota totals for each team. To change the assignments, regenerate or swap two golfers across teams. Individual-only rounds assign scorekeepers to groups of up to five.
4. Optionally turn on **HCP Skins** and choose how tied holes work. Next to HCP Skins, choose an **Additional Ball match** before building teams. Enable any Quota bets and enter the amount per player. Confirm the maximum possible loss shown, then select **Create match code**. With a local roster, the golfers in the match are added to your browser’s list for next time. With a shared roster, the golfers are already saved in that group.
5. Each scorekeeper opens the match code and claims the assigned group. Tap a gross score, use **10+** for larger scores, and tap **Clear** to remove an entry. **Save & exit** returns to the standings and saves any pending change. If the connection drops, the phone keeps an unsent draft when browser storage is available. Reopen the card on that device to sync it once connected.
6. After entering all scores, choose **Review scorecard**. Check the gross scores and points, then choose **Confirm and lock scores**. Once all groups lock their cards, the completed summary shows leaderboards, scorecards, and settlement for any selected bets.

## HCP Skins

Select **HCP Skins** in Quota setup to add an individual competition across all groups. The lowest Course HCP in the match plays off zero, including all golfers tied for lowest. Other golfers get 100% of the difference, allocated using the Colonial South men’s stroke index. A difference above 18 gives one stroke per hole, plus the remaining strokes on the lowest indexes. The existing Gold tee default and tee-specific Course HCP calculation still apply. [Colonial South scorecard](https://thegrint.com/golf-courses/us/tennessee/colonial-country-club/colonial-country-club)

One outright low net wins a skin. The setup defaults to **No carryover**, or you can carry a tied hole forward until there is an outright winner. With carryovers enabled, live results resolve in hole order. Any skins still carried after the 18th hole stay unawarded. View the standings and hole-by-hole winners on the shared results page. Skins counts are separate from Quota dollar settlement.

## HCP Ball alongside Quota

After confirming golfers, open **Additional Ball match** next to HCP Skins. Choose **1 / 2 Ball** for teams of four or **1 / 2+3 Ball** for teams of five. Choosing a format sets the team size. Both are available with Individual or Team Quota when the roster divides into at least two equal teams of the required size. Each player uses their full Course HCP from their chosen tees and receives or gives back strokes using the Colonial South stroke index. The Ball match uses the lowest net for 1 Ball and the second-lowest net for 2 Ball. In 2+3 Ball it adds the second- and third-lowest net scores. Skins continues to use strokes off the lowest HCP.

Enter gross scores once. The shared standings show head-to-head Ball results for each nine, using the usual automatic press at two down. Enter a **Ball bet amount per player**. It applies to both Ball games on each nine and to any auto press. At $2 per bet, each Ball game has a maximum loss of $8 per player against each opposing team, or $16 for both games. The app shows these amounts during setup. Ball settlement appears separately from Quota once the match is complete. Older matches retain their original Ball stakes.

## Test on two phones

1. On Phone A, open the site in Safari or from the Home Screen. Create a **combined Quota** match with six test players, two groups of three, a Team Front 9 bet and an Individual Overall 18 bet.
2. Claim one group on Phone A. On Phone B, open **Join a Match**, enter the same four-digit code, and claim the other group. Verify that each phone shows its assigned players and can score only its own group. Try the code from a third device or independent browser profile and check for the all-teams-claimed message.
3. Enter a few scores on both phones, including a score above 7, a correction, and a blank. Use **Save & exit** and **Refresh now**. Compare the standings and check that each hole stays hidden until every group has entered every score for it. Each captain can still review their own group’s card. **Adj HCP** under each golfer’s name is their stroke allowance off the lowest Course HCP in the match. Close and reopen the app, then use the saved match tile to resume.
4. Complete both test cards. On each phone, review the scorecard and choose **Confirm and lock scores**. After the first group locks, check that settlement is still pending. After the second group locks, verify the final leaderboards, winnings, amounts owed, and individual scorecards. Check that only the creator can delete the completed match.
5. Create and cancel a separate unfinished test match from the creator’s phone. Open an existing Ball match to verify historical access. Try a new five-player Ball match and check that 1 / 2 Ball and 1 / 2+3 Ball each remain selectable.

## Implementation decisions

- **Group rosters.** A saved roster has a private, random 48-character bearer key. Choose **Share roster access** under **Saved group roster connected** to send a link. Opening it on another device loads the roster into Quota setup. The app asks before switching an existing roster on that device. Choose **Remove players** in the connected roster to remove selected golfers from the shared list. Existing matches keep their own player lists. Anyone with the link can open and update that roster, so share it only with roster managers. Supabase stores the key’s hash. Match codes and roster keys are separate. Before all Quota groups are claimed, a four-digit match code grants access to its assigned names and match data. After the last claim, the API requires a valid captain or creator credential. The creator and captain credentials are kept in the device’s browser storage.
- **Course handicap and quota.** The app uses the agreed Colonial men’s tees and pars and 100% course HCP. It rounds halves upward on the signed numeric scale and leaves zero or negative quotas as calculated. A nine-hole target is half the full-round target. Match snapshots include the course setup, golfers, handicaps and quotas as of creation.
- **Scorekeeping groups.** Individual-only rounds may have uneven groups. Teams use equal groups of 3, 4 or 5. The app supports up to 60 players per match and 300 golfers per private roster. Automatic team generation keeps one golfer per handicap band and searches for lower handicap spreads. Manual swaps may cross bands.
- **Exceptional scores.** An albatross or better earns 16 points. The app accepts gross scores of 1–999 and keeps a blank distinct from zero points.
- **Live and final results.** Live standings prorate quota across holes shared by all entries on that leaderboard. Choose front, back or overall to change the ranking. Payouts are calculated after every group confirms. Quota has no presses.
- **Payout rounding.** Bets and net balances use whole cents. When tied winners cannot split the pot evenly to the cent, leftover cents go one at a time in saved scorecard order. Bet entry allows $0.01–$10,000.00 per player. The app calculates settlement only.

See `TESTING.md` for verification and the remaining deployment checks.

---

# Colonial Golf Match v1.7

OCR-focused test build.

## What changed

- Separate **Take Photo** and **Choose Existing Photo** controls on iPhone.
- Keeps the v1.6 conservative one-pass-per-player OCR approach.
- Explicitly teaches the reader that a circle around a handwritten score is a birdie mark and must not be interpreted as part of the digit.
- Uses the printed PAR row only as a visual sanity clue for circled birdies; it does not force likely scores.
- Unclear scores remain blank/highlighted instead of being auto-corrected.
- Existing score review, calculated 1 Ball / 2 Ball / 2+3 Ball, and match logic are unchanged.

## Test recommendation

Use the same saved scorecard photos from earlier versions first. That makes it possible to compare OCR accuracy directly from version to version.


## v1.8 diagnostic focus
This build clears prior-card browser state whenever a new photo is selected and explicitly instructs the OCR request to use only information visible in the current image.

Diagnostic test: use the cropped photo containing only Paul's handwritten row. Expected: Paul is read; names/scores not visible in the image remain blank rather than being populated from a prior card.


## v1.9 raw diagnostic
This build displays the exact JSON returned by the OCR function before the normal review screen. It also removes hard-coded example player names and example score sequences from the OCR prompts, because those examples can bias a vision model toward inventing prior-looking names/scores. The cropped-Paul test should now reveal exactly what the server sees and returns.


## v2.0 focus
This build separates the display pipeline from prior-card state. The app now renders only the player objects actually returned by OCR, rather than padding or reusing players from an earlier card.

Primary diagnostic test:
1. Use the cropped Paul-only image.
2. Expected normal review: Paul only.
3. No Steve, Dec, Craig, Mike, or other player should appear unless visible in the current image.

OCR accuracy itself is intentionally not re-architected in this build; v2.0 first removes the phantom-player/display contamination bug so future OCR tuning can be measured cleanly.


## v2.1 focus
This build keeps the clean-player pipeline from v2.0 and changes only the digit-reading instructions.

The OCR is now told to treat each of the 18 hole positions as an independent one-digit classification task:
- do not use neighboring scores;
- do not shift or smooth values;
- ignore birdie circles and read only the digit inside;
- return null/blank when a digit is unclear;
- never invent missing players or scores.

Recommended test:
1. Use the same cropped Paul-only photo from v2.0.
2. Compare all 18 returned values against the known actual scores.
3. Record the number of exact matches.


## v2.2 focus
This build is the first true per-hole image-crop test.

The intended OCR path is:
1. identify the visible player row;
2. physically crop that row;
3. split the row image into 18 score-box images;
4. send each box to the vision model as a one-digit classification task;
5. reconstruct Holes 1–18 from those 18 independent reads.

A blank/unclear box should return null and be highlighted. No neighboring scores, totals, par, or golf-pattern logic should be used to guess the digit.

Recommended baseline test: use the same cropped Paul-only image used in v2.0/v2.1.


## v2.3 diagnostic
This build makes the cell-crop experiment visible.

Before normal review, the app shows the exact 18 hole images that were physically cropped and sent to OCR, together with the returned digit for each hole.

The server now:
1. normalizes photo orientation;
2. finds the visible player names;
3. locates separate front-nine and back-nine score-grid boxes for each player;
4. physically splits each nine into nine individual images;
5. OCRs each image independently;
6. returns those exact crop images in the debug payload.

For the current controlled test, use the same Paul-only cropped photo.

## v2.4 focus
Standard test orientation: landscape scorecard with Hole 1 at left, Hole 18 at right, and player names at left.

v2.4 adds a second geometry-verification pass before any per-hole crop is made. It explicitly rejects printed HANDICAP/PAR/yardage rows and background, requires front/back boxes to be on the same handwritten player row, and keeps the 18-image diagnostic screen.

Acceptance test: using the saved Paul-only test photo, every diagnostic tile must visibly contain Paul's corresponding handwritten score before OCR accuracy is evaluated.

## v2.4.1
Hotfix for the v2.4 pre-diagnostic failure. The geometry verification pass now fails soft and preserves the initial geometry if its response cannot be parsed. HTTP failures are surfaced with their server-provided message instead of collapsing into a generic browser string-pattern error.

## v2.5 Geometry Only Diagnostic
No score OCR is performed after row location.

Flow:
1. One vision call locates the first handwritten player row.
2. The front and back nine are cropped locally.
3. Each nine is divided into nine local images.
4. The app shows the 18 images for visual verification.

Acceptance criterion: each tile must show the correct handwritten score box for the same player, in Hole 1-18 order.

## v2.5.1
Hotfix only. Removes stale JavaScript references to diagnostic panels deleted in v2.5, including `rawOcrPanel`, so Add scorecard can open the upload screen again. The v2.5 geometry-only server diagnostic is otherwise unchanged.

## v2.6 Name-Anchored Row Geometry
Still no digit OCR.

The geometry locator now returns the handwritten player-name bounding box as well as the front/back score regions. The server mechanically forces both score regions to share the vertical centerline of that handwritten name.

Acceptance criterion: using the same landscape Paul test photo, all 18 diagnostic tiles should contain Paul's handwritten score digits rather than an adjacent blank row.

## v2.7 Printed Grid-Line Geometry
Still no digit OCR.

v2.7 keeps the successful name-anchored vertical row from v2.6, but stops dividing the score span into equal widths. It analyzes the actual row image and detects persistent dark vertical grid lines. Those printed grid lines become the Hole 1-18 crop boundaries.

Acceptance criterion: the 18 diagnostic tiles each contain exactly one corresponding handwritten score, with no OUT/IN total or center-divider shifts.

## v2.8 Hole-Header Anchored Geometry
Still no digit OCR.

v2.8 abandons grid-line detection inside the handwritten row. A single vision call returns the 18 printed Hole 1-18 header-column centers and a tight row box for the first handwritten player. The server projects those 18 X positions directly down onto that row and creates one crop around each center.

Acceptance criterion: all 18 diagnostic tiles show the corresponding handwritten score for the same player, with no OUT/IN/TOT or center-divider contamination.

## v2.9 Fixed Colonial Template
Still no digit OCR.

v2.9 uses AI only to locate:
1. the physical scorecard rectangle;
2. the first handwritten player row.

The 18 hole X positions are then taken from fixed Colonial-scorecard template ratios rather than rediscovered from every photo.

Acceptance criterion: using the same landscape Paul test image, all 18 diagnostic tiles should align to Paul's handwritten Hole 1-18 scores with no OUT/IN/TOT contamination.

## v3.0 Name-Y + Fixed-X Geometry
Still no digit OCR.

v3.0 intentionally combines the two best geometry ideas from prior tests:
- vertical Y position comes only from the center of the handwritten player's NAME box;
- horizontal X positions come only from fixed Colonial scorecard hole ratios.

AI no longer guesses a separate score-row Y box.

Acceptance criterion: with the same landscape Paul test photo, all 18 diagnostic tiles should show Paul's handwritten scores in Hole 1-18 order.

## v3.1 Template Calibration Diagnostic
Still no digit OCR.

v3.1 uses the printed PAR row as an explicit vertical landmark and applies the observed v3.0 two-hole horizontal correction. The first player name above PAR is used as the primary row anchor, with PAR available as a sanity repair.

Acceptance criterion: Hole 1 tile should show Paul's actual Hole 1 score (not Hole 3/par), and all 18 tiles should remain on Paul's handwritten row.

## v3.2 Name-Y + Colonial-X Calibration
Still no digit OCR.

Key changes:
- Y is exactly the center of the detected handwritten player name. No PAR-based repair.
- X uses calibrated Colonial hole centers based on the known printed card layout.
- The wider OUT gap between Holes 9 and 10 is explicitly preserved.

Acceptance criterion: all 18 diagnostic tiles should show Paul's corresponding handwritten scores, starting with Hole 1 rather than Hole 3 and staying on Paul's row.

## v3.3 Y-Offset Calibration
Still no digit OCR.

This is intentionally a Y-only change:
- v3.2 X positions are preserved exactly.
- The crop center is shifted downward from the detected handwritten-name center by approximately one handwritten-name height.
- The crop height is slightly tightened to reduce bleed from the printed HANDICAP row above.

Acceptance criterion: all 18 tiles should move from the HANDICAP row onto Paul's handwritten score row. Horizontal hole alignment will be evaluated only after Y is correct.

## v3.4 Y-Midpoint Calibration
Still no digit OCR.

This is another Y-only diagnostic:
- v3.2 was too high on the HANDICAP row.
- v3.3 was too low on the blank row below Paul.
- v3.4 uses the midpoint between those two tested offsets.
- All Colonial X positions remain unchanged.

Acceptance criterion: the 18 tiles should move onto Paul's handwritten score row. Only after Y is correct will horizontal fine-tuning resume.

## v3.5 Front-Nine X Calibration
Still no digit OCR.

This is intentionally a surgical change:
- v3.4 Y geometry is unchanged.
- Holes 10-18 X geometry is unchanged.
- Holes 1-9 are shifted left by one normal front-nine hole spacing (0.034 of the detected card width).
- X ratios are applied relative to the detected physical scorecard rectangle, not the overall photo frame.

Acceptance criterion: Hole 1 should show Paul's actual Hole 1 score, Hole 9 should show Paul's actual Hole 9 score rather than the OUT/37 total, and Holes 10-18 should remain correct.

## v3.6 Perspective-Normalized Card
Still no digit OCR.

v3.6 stops calibrating raw-photo X/Y positions. It:
1. detects the four physical scorecard corners;
2. computes a true projective homography;
3. perspective-warps the card into a fixed 1800x1050 rectangle;
4. transforms the player-name center into that normalized card;
5. applies fixed Colonial Hole 1-18 X positions on the normalized card;
6. shows the 18 crops for inspection.

This is designed so moderate differences in phone framing, card size, rotation and perspective should be normalized away before cropping.

## v3.7 Perspective Template Calibration
Still no digit OCR.

Changes:
- Keep v3.6 four-corner perspective normalization.
- Stop using transformed name Y for score-row cropping.
- Use fixed first-player Y ratio 0.335 on the normalized 1800x1050 card.
- Shift only Holes 1-9 left by one front-nine column (0.034 of normalized card width).
- Leave Holes 10-18 X positions unchanged.

Acceptance criterion: crops should land on Paul's handwritten row, Hole 1 should begin at Paul's true Hole 1, and Holes 10-18 should remain correctly aligned.

## v3.8 Warped Name-Y Offset
Still no digit OCR.

Changes:
- Keep four-corner perspective normalization from v3.6/v3.7.
- Keep the current stabilized Colonial X geometry unchanged.
- Stop using a fixed absolute first-player Y.
- Transform the detected handwritten player-name center into the normalized card and set score-row Y to that transformed center + 18 pixels.

Acceptance criterion: all 18 crops should land on Paul's handwritten row while maintaining the improved non-drifting X alignment.

## v3.9 Warped Row Scan
Still no digit OCR.

Changes:
- Keep four-corner perspective normalization.
- Keep v3.8 X geometry unchanged.
- Transform the detected player-name center into the warped card.
- Search downward on the warped image for a broad horizontal dark-content band consistent with handwritten score digits.
- Use that scanned Y position for all 18 crops.

Acceptance criterion: the 18 crops should land on Paul's handwritten row rather than blank grid, HANDICAP, or PAR rows while preserving the non-drifting X geometry.

## v4.0 Handwritten-Name Row Lock
Still no digit OCR.

Changes:
- Keep four-corner perspective normalization.
- Keep v3.9 X geometry unchanged.
- Remove the dark-content row scanner entirely.
- Transform the detected handwritten player-name center into the normalized card.
- Use that exact transformed Y as the score-row center for all 18 crops.

Acceptance criterion: all 18 crops should land on the same handwritten player row as the detected name, without selecting printed HANDICAP/PAR/yardage rows.

## v5.0.1 Whole-Card Vision
Major architecture reset.

Instead of locating/cropping cells first, v5.0 sends the whole scorecard photograph in one vision request. The model:
1. identifies every handwritten player name in the main player area;
2. reads exactly 18 handwritten scores per player;
3. ignores printed PAR/HANDICAP/yardage rows and OUT/IN/TOT/HCP/NET;
4. returns uncertain holes as null/yellow-review candidates.

This is intended to use the same full-card context that makes manual visual reading much easier than tiny-cell OCR.


v5.0.1 hotfix: fixes a duplicate JavaScript declaration that could stop app initialization, and makes Add scorecard directly open the existing-photo picker on iOS.

## v5.0.2 Startup Panel Hotfix
- Explicitly opens the round panel at startup.
- Makes panel switching null-safe.
- Fixes raw diagnostic panel switching.
- Adds an on-screen JavaScript startup error message instead of silently showing a blank page.
- Keeps the v5.0 whole-card vision reader unchanged.

## v5.1 Whole-Card Verification
Two-pass whole-card reader:
- Pass 1 reads handwritten names, 18 hole scores, and handwritten OUT/IN/TOTAL values.
- Pass 2 independently re-reads the same image and corrects the first pass.
- Handwritten totals are arithmetic cross-checks.
- Unresolved or total-inconsistent holes are marked uncertain for review.

## v5.2 Player-Row Vision
Architecture refinement:
- Pass 1 uses the whole card only to locate handwritten player names and generous row boxes.
- The server crops each full handwritten row and stacks the rows into a clean high-resolution composite.
- Pass 2 reads only those isolated handwritten rows.
- Handwritten OUT / IN / TOTAL values are arithmetic cross-checks.
- Total mismatches are marked uncertain for review rather than silently accepted.

This deliberately avoids tiny-cell OCR while also removing distracting printed PAR/HANDICAP/yardage rows from the score-reading pass.

## v5.3 Original-Photo Vision
Major simplification:
- Sends the original uploaded image directly to vision with no resize/crop/warp/preprocessing.
- Pass 1 transcribes handwritten player names, 18 scores, and handwritten totals.
- Pass 2 independently re-reads the same original photo and corrects the first pass.
- Arithmetic mismatches only mark cells uncertain; they never force score changes.

## v5.4 Hole-by-Hole Adjudication
Accuracy-focused refinement of the v5.3 original-photo approach.

- Pass 1: full-photo transcription.
- Pass 2: independent full-photo verification.
- Pass 3: final hole-by-hole adjudication using both prior reads plus the original photo.
- The adjudicator must inspect every individual hole and return null when still ambiguous.
- Handwritten totals are secondary evidence only and never force a digit.
- Arithmetic mismatches flag review cells but never rewrite scores.

## v5.5 Isolated-Cell Vision
New architecture:
- Pass 1 reads no scores; it only locates the physical card and handwritten player rows.
- The server creates large isolated crops for each of the 18 hole cells for every player.
- All labeled cells are assembled into a clean diagnostic composite.
- Pass 2 sees both the original card and the enlarged isolated-cell composite.
- The reader must return null when a crop does not clearly contain one handwritten digit.

## v5.6 Isolated-Cell Diagnostic
Diagnostic build:
- Keeps the v5.5 locator and isolated-cell reader.
- Returns the exact enlarged image crop for every player/hole.
- Shows those 18 crops per player on-screen with the score vision returned underneath each tile.
- Lets us directly determine whether remaining errors come from crop geometry or digit interpretation.

## v5.6.1 Diagnostic Hotfix
Fixes the JavaScript runtime error `Can't find variable: cellDiagnosticGrid`.
The diagnostic renderer now consistently uses the existing `cellDiagnosticPlayers` container.
No OCR/vision logic changed from v5.6.

## v5.6.2 Diagnostic Hotfix 2
Fixes the missing `cellDiagnosticMeta` runtime variable and audits/binds the diagnostic DOM references before the scorecard request runs. OCR/vision logic remains unchanged.

## v5.7 Geometry-Only Proof
No score OCR or digit vision is performed.

This build:
- normalizes EXIF orientation;
- uses one geometry-only vision call to locate the physical card and handwritten player rows;
- generates 18 exact cell crops per player;
- returns every crop to the browser and displays it on-screen.

Acceptance criterion: every displayed tile must visibly contain the intended handwritten hole score for the correct player. Only after this is proven should digit recognition be re-enabled.

## v5.7.1 Card-Template Geometry
No score OCR.

Key change:
- Vision is no longer asked to locate player score rows.
- Vision only finds the physical card rectangle and handwritten player names.
- Four fixed Colonial player-row Y positions are then applied relative to the detected card.
- Fixed Colonial Hole 1-18 X positions are applied relative to the same card.
- The browser shows the detected card preview plus all generated player/hole crops.

This tests the card itself as the coordinate system rather than the phone photograph or AI-estimated row positions.

## v5.7.2 Template Renderer Hotfix
Front-end diagnostic hotfix only.

- Removes the old `debug.cellDiagnostics` rendering path.
- Renders `debug.cardPreviewDataUrl` and `debug.templateRows` directly.
- The diagnostic page now shows the detected card plus all 72 fixed card-template crops, or a specific card/template-return error.
- No OCR or recognition logic changed.

## v5.8 Upright Card Template Geometry
No score OCR.

Key changes:
- Vision first chooses a 0/90/180/270 rotation so the physical card is landscape with Hole 1 on the left and Hole 18 on the right.
- The rotated image is then used for a second card-box/name geometry pass.
- The physical card is cropped and normalized to a fixed 1800x1050 landscape image.
- Fixed Colonial player-row and hole-column template coordinates are applied only to that normalized card.
- The diagnostic page shows the normalized upright card and all 72 crops.

## v5.8.1 Landscape Header Lock
No score OCR.

Orientation is now split into two separate decisions:
1. Make the physical card landscape using only 0/90/270 degrees.
2. On the landscape card, choose only 0 vs 180 by inspecting the printed Colonial header:
   HOLE 1-9 OUT 10-18 IN TOT HCP NET.

Handwriting is ignored during the 180-degree decision. This is intended to prevent the upside-down normalization seen in v5.8.

## v5.9 Grid-Derived Geometry
No score OCR.

Instead of fixed row/column template ratios:
- the card is normalized upright;
- vision derives the four handwritten player-row bands from the actual printed grid;
- vision derives 18 actual hole-column centers from the printed cell boundaries, excluding OUT/IN/TOT/HCP/NET;
- the browser shows the resulting 72 cell crops.

Acceptance criterion: every tile should contain exactly one handwritten score from the correct player/hole.

## v5.9.1 Three-Anchor Grid
No score OCR.

Key change:
- keeps successful upright normalization and four detected player rows;
- no longer asks vision for 18 individual hole centers;
- asks only for three printed-grid anchors:
  - left boundary of Hole 1,
  - separator after Hole 9 / before OUT,
  - right boundary of Hole 18;
- derives all 18 hole centers mathematically from those anchors.

This reduces the fragile coordinate response from 18 X values to only 3 structural landmarks.

## v5.9.2 Fixed Colonial Template
No score OCR.

Key change:
- keeps the successful upright physical-card normalization;
- removes all AI-generated row and X-coordinate geometry;
- applies fixed player-row and hole-column positions relative to the normalized Colonial scorecard itself;
- vision is used only to read the four handwritten player names;
- the browser still shows all 72 crops for visual verification.

## v6.0 Semantic Row Reading

This is a deliberate reset of the score-reading pipeline.

- Keeps full-card upright normalization.
- Removes player-row X/Y calculations.
- Removes 72 per-cell score crops.
- Removes conventional OCR from score extraction.
- Sends the normalized full card to GPT-5 vision.
- Instructs the model to locate each handwritten player name and visually follow that same handwritten row across holes 1-18.
- Printed yardages, handicaps, pars, ratings and totals are explicitly excluded.
- Unreadable handwritten scores must return null.

## v6.0.1 Navigation Hotfix
- Fixes the diagnostic button variable names.
- Review semantic scores now goes directly to the normal review screen using the already-returned v6.0 semantic payload.
- No vision prompt, model, OCR, geometry, or score-reading changes.


## v6.1 GPT-5.6 Sol Single Read

Clean vision baseline:
- Hard-coded model: `gpt-5.6-sol` (no GPT-4.1 fallback).
- Responses API image detail: `original`.
- One semantic score transcription pass only.
- No consensus, second read, proofreader, or automatic score rewriting.
- Raw first-pass model text is preserved in `debug.semanticRowRead`.
- Parsed first-pass JSON, exact model, image detail, and pass count are also exposed in debug.


## v6.1.1 Raw Response Diagnostic

No score-reading algorithm changes from v6.1.

If one of the GPT-5.6 Sol responses cannot be parsed, the app now returns and displays:
- the exact pipeline stage that failed (landscape orientation, header orientation, card rectangle, or semantic score read);
- the exact raw GPT-5.6 response text;
- the parser error.

This is purely diagnostic. Successful v6.1 reads continue to use one GPT-5.6 Sol semantic score pass with original image detail and no proofreader/consensus.


## v6.1.2 Direct Full-Image GPT-5.6 Read

- Sends the user's selected image directly to gpt-5.6-sol with image detail `original`.
- Zero preprocessing vision calls.
- No rotation call, card rectangle call, normalization, X/Y geometry, score crops, proofreader, consensus or triple-check.
- One semantic score-reading call only.
- The model is instructed to mentally orient and locate the scorecard within the full photograph.
- Parse failures still expose the raw model response for diagnosis.


## v6.1.3 Full-Image 2000px

- Keeps the v6.1.2 direct GPT-5.6 Sol single-read architecture.
- Preserves the entire photo and aspect ratio.
- Adds only a lightweight client-side resize so the longest image dimension is at most 2000 pixels.
- JPEG quality 0.90.
- No crop, card rectangle, rotation, geometry, normalization, score-cell extraction, proofreader, consensus, or second pass.
- Purpose: reduce request size / latency after the v6.1.2 inactivity timeout while preserving the full visual context.


## v6.1.4 - Timeout-safe background transport

The GPT-5.6 Sol score reader is unchanged from v6.1.3. The 2000px full-image input, prompt, single semantic read, score parsing, and review logic are unchanged.

Only transport changed: the Responses API request starts with `background: true`, the Netlify function returns quickly with the OpenAI response ID, and the browser polls that same response until it completes. This prevents the long-lived Netlify request from hitting the inactivity timeout. Polling checks the same model response and does not launch duplicate reads.


## v6.1.5 - Background transport output fix + exact player count

The v6.1.3 GPT-5.6 Sol full-image reader remains intact. Background polling from v6.1.4 remains intact. The output-token allowance is increased so GPT-5.6 reasoning cannot terminate the response at the previous 2,200-token ceiling, which surfaced as `max_output_tokens (OpenAIResponseError)`. When the UI specifies 1-5 players, the prompt now requires exactly that many main handwritten player rows; this is especially important for five-man cards. No extra model read, crop pass, consensus pass, or proofreader was added.


## v6.1.6 - Single-pass confidence flags

- Keeps the v6.1.5 GPT-5.6 Sol full-image reader and background transport.
- Still performs exactly one score-reading model response per card.
- Adds an 18-value visual confidence array for each player within that same response.
- Scores below 0.90 visual confidence are marked yellow for manual review.
- No second read, consensus, voting, proofreader, geometry, crop, or automatic score replacement.
- Confidence is explicitly defined as confidence in the visible handwritten digit, not golf-score plausibility or arithmetic totals.


## Version 7.0 - Live Manual Scoring

Primary workflow is now manual live entry after each hole.

- Start a 4-player (1 Ball / 2 Ball) or 5-player (1 Ball / 2+3 Ball) live card.
- Enter player names once.
- Tap scores 1-7 for the current hole.
- Scores auto-save locally after every tap.
- Jump to any hole and resume an unfinished card after closing/reopening the app.
- Current-hole 1 Ball and 2 Ball / 2+3 Ball values are calculated immediately.
- When all 18 holes are complete, Finish & Confirm moves the card into the existing calculated-card and match-comparison engine.
- Photo reading remains available as an optional secondary path.


## v7.1 Bet Card Verification

Live manual scoring remains the primary entry workflow.

New end-of-round confirmation flow:
- Captain enters only the team's player scores, hole-by-hole.
- Scores continue to autosave after every tap.
- When all 18 holes are complete, "Finish & review bet card" opens the calculated game card instead of immediately confirming the raw scorecard.
- The final review emphasizes the actual bets:
  - 1 Ball front and back
  - 2 Ball front and back for 4-player teams
  - 2+3 Ball front and back for 5-player teams
- Every calculated hole can be tapped to audit the player scores that produced it.
- "Correct team scores" returns the captain directly to that hole.
- A second-player verification checkbox is required before "Confirm bet card" is enabled.
- Player totals remain visible as reference, but the verification emphasis is the bet card.
- Once confirmed, the team enters the confirmed-card pool and is automatically compared pair-by-pair with every other confirmed team using the same player-count/game format.

Important: v7.1 is still local-device storage. Cross-device captain sharing/live synchronization requires a shared backend and is not included in this build.


## v7.2 Shared Match Foundation

Adds real multi-phone shared matches using Supabase + Netlify functions.

Flow:
1. One player creates a shared match and receives a 4-digit code.
2. Each captain opens the same deployed app on their own phone and joins that code.
3. Captains claim one open team slot. The phone receives a private captain token stored only in that browser.
4. A captain can score only the team attached to that token.
5. Every score tap autosaves locally and syncs to the shared match.
6. Every phone can view team progress and live head-to-head 1 Ball / 2 Ball or 2+3 Ball running states.
7. End-of-round bet-card verification remains required before a team is confirmed.
8. Confirmed teams are locked; when two teams are confirmed the existing final match comparison is available.

### One-time Supabase setup
Run `supabase-shared-match.sql` in the Supabase SQL Editor.

In Netlify Site configuration -> Environment variables, add:
- `SUPABASE_URL` = your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` = the service-role key for that project

The service-role key stays server-side in Netlify functions. It is never included in browser JavaScript.


## v7.2.1 Shared Match Lobby

The shared-match lobby is now the actual startup screen. The old local Live & Confirmed Cards panel is hidden on launch so a captain is first asked to Create New Match or Join Existing Match. Existing local drafts are preserved in browser storage but are not shown on the shared-match home screen. Shared navigation (Cancel/Home) returns to the shared lobby.


## v7.2.2
- Fixes live press progression. When a side reaches 2-0 and the automatic press begins, the very next won hole now immediately changes the two-bet state. Example: Team A reaches 2-0, Team B wins the next hole, display becomes 1-1.
- Removes the separate captain/team-name field from the shared claim flow.
- The first player entered automatically becomes the team name.
- Existing shared matches are also displayed using the first player as the team name, so older test matches do not need to be recreated just to test the naming change.

## v7.2.3
- Live match rows now show which team owns each number, e.g. `Ron 2 — 0 Steve`.
- Applies to both 1 Ball and 2 Ball / 2+3 Ball.
- No extra press wording is shown; 2-0 remains the group's automatic press cue.

## v7.2.4
- Corrects the meaning of Colonial match notation in the live display.
- The score such as `3-1` is shown as the match/press state, not as Team A's bets versus Team B's bets.
- Adds a plain-language status under each state:
  - `1-0` or `2-0` = leading team winning 1 bet
  - `1-1` = Jacked
  - `3-1`, `4-2`, `5-3` = leading team winning 2 bets
  - mirror states work the same for the other team.

## v7.2.5
- Live tied states such as `0-0` and `1-1` now display `All Square`.
- `Jacked` is reserved for a completed nine-hole wager that finishes tied.

## v7.2.6
- Clear round also forgets the old shared match code/session on that phone.
- Team claim says Begin scoring; visible captain wording removed.
- Player totals heading no longer says reference only.
- Hole 9/18 live results say Team X wins N bet(s), or Jacked when tied.
- Mid-nine ties remain All Square.
- Back from final match returns to the active shared match, not the old local card screen.

## v7.3
- Adds a dedicated Completed Match Summary after every team has confirmed its card.
- Keeps the match number visible.
- Shows confirmed teams and player 18-hole totals.
- Shows Front/Back results for 1 Ball and 2 Ball / 2+3 Ball.
- Shows All Day net bets for every head-to-head matchup.
- Calculates settlement at $10 per bet per man for 2 teams and $5 for 3+ teams.
- Shows who owes whom and how much per man.
- Confirmed matches no longer send the user back to live scoring.
- View Team Card shows the players and their scores; Back returns to the Completed Match Summary.
- View Final Match still provides the detailed hole-by-hole match audit; Back returns to the Completed Match Summary.


## v7.3.1
- Keeps the 4-digit match code separate from the match date.
- Home/resume button now shows Today's Match or Completed Match, a friendly date such as `Aug 29, 2026`, and `Match 7061`.
- Completed Match Summary also shows the friendly match date.
- The 4-digit code remains unchanged for joining another phone.

## v7.3.2
- Fixes a startup JavaScript error introduced in v7.3.1.
- Create New Match and Join Existing Match buttons work again.
- Keeps the separate friendly date and 4-digit match number display from v7.3.1.

## v7.3.3
- Join Existing Match now always opens with a blank 4-digit code field.
- The scoring screen prominently shows the current shared match number so a team can tell another team which code to join.
- Shared scoring title now includes `Match ####`.


## v7.4 Multiple Matches
- A phone can now remember multiple shared matches instead of having only one mysterious current match.
- Home shows up to six known matches with date, match number, and Resume/Completed status.
- Creating a new match does not erase previously known matches.
- Joining another match does not erase previously known matches.
- Match-specific captain/scoring keys are remembered with each match on that phone.
- Claim Team screen now keeps the match date and 4-digit code visible so the first team can tell other teams exactly which match to join without backing out.
- Join Existing Match still opens blank so an old code is never accidentally reused.


## v7.4.1 Cancel Match
- The phone that creates a new match receives a private owner/cancel key.
- Unfinished matches show **Cancel unfinished match** only on the creator phone.
- Canceling permanently removes the match and all team scores from Supabase, so it disappears from every phone on refresh/poll.
- Completed matches cannot be canceled.
- Other phones automatically drop a canceled match when they next refresh.
- Run `supabase-cancel-match-migration.sql` once before deploying this version.


## v7.4.2
- Home now clearly distinguishes Start a Match from Join a Match.
- Start a Match explains that only one person in the group should create the shared match.
- Join a Match explains to use the 4-digit code from the person who started it.
- Join code field is blank with the placeholder Enter match code.
- Player fields are blank with the placeholder Enter player name; no sample Paul/Name values.
- Match cancellation ownership remains unchanged: only the creating phone receives the cancel credential.

## v7.4.3
- Creator phone now gets `Delete completed match` on the Completed Match Summary.
- Deleting a completed match removes the match, all team cards, scores, and results from Supabase for every phone.
- Joined phones cannot delete the match.
- Unfinished matches still use the separate `Cancel unfinished match` action.
- Completed team button wording is now `View 1 Ball / 2 Ball` for four-player teams or `View 1 Ball / 2+3 Ball` for five-player teams.
- No Supabase migration is required for this update.

## v7.4.4
- Simplified live Head-to-Head states: ties show only 0-0 / 1-1; leaders show state plus team name (for example, 1-0 Team Paul).
- Removed live “All Square” and “winning X bets” explanatory text.
- Head-to-head cards prominently show the common hole through which both teams have completed.
- Completed front-nine results remain visible in a smaller final section while the back nine is live.
- Hole 9 and Hole 18 show final nine results with winner/bets or Jacked.
- No scoring, press, settlement, database, or Supabase logic changed.

## v7.4.4 final display cleanup
- Corrected the visible app version label to `Version 7.4.4 · Head-to-Head Cleanup`.
- Nine summaries use `1 Ball Front 9`, `2 Ball Front 9` / `2+3 Ball Front 9`, and corresponding Back 9 labels.
- Nine results use the Colonial final state directly, e.g. `1-0 Team Paul`; tied states remain simply `0-0` or `1-1`.
- No scoring, press, settlement, database, or Supabase changes.

## v7.4.4 completed-nine wording
Head-to-head completed-nine display is now intended to read:
`1 Ball Front 9 Final    1-0 Team Paul`
with no redundant `wins 1 bet` / `wins 2 bets` explanation.

## v7.4.5
- Live Head-to-Head completed nines now show exactly one `FINAL`.
- Winners show only `Team Tim 0-2` style text.
- Ties show only `0-0` or `1-1`.
- No `wins 1 bet`, `wins 2 bets`, or `Jacked` in the nine summary.

## v7.4.6
- Added Netlify cache-control headers so HTML, JavaScript, and CSS do not remain stale across phones/computers.
- Added `?v=7.4.6` asset versioning to `app.js` and `styles.css`.
- Visible version is `Version 7.4.6 · Cache Refresh`.
- No scoring, press, Head-to-Head calculation, settlement, database, or Supabase logic changed.

## v7.5.0 Multi-Game Foundation
- Player count and game type are now separate match settings.
- 4-player teams use 1 / 2 Ball.
- 5-player teams can choose 1 / 2 Ball or 1 / 2+3 Ball.
- The selected game is stored with the shared match and used on every phone for scoring, verification, Head-to-Head, completed summaries, and saved match labels.
- Home screen `Your matches` cards now show the game name.
- When Join a Match is used on a phone that has not claimed a team and all slots are already claimed, it shows `All teams have been claimed for Match ####` instead of entering the match.
- This release intentionally does not add a new match-view access-token layer. Existing team edit tokens and creator delete/cancel token remain unchanged.
- Run `supabase-game-type-migration.sql` once before deploying v7.5.0.

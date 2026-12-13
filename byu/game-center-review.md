# Horst Family Stadium: Live Game Center

Private review based on `01d6a8bf22b2ceb330ca4db0acb1e561fd7783a5`. No Netlify deployment, no pushes, and no changes to budget, media playback code, Fan Cam graphics, or the pregame show.

## Rehearsal
- Open `/byu/projector/`. A real in-progress BYU game or recently completed result replaces the pregame board automatically; **Live Game** on the controller opens it early.
- In normal play the views change every 19 seconds. Third/fourth down, red zone, timeouts, quarter breaks, halftime and final results take priority. The score, period and valid clock do not vanish when the lower panel changes.
- Fire a manual celebration from the controller just after the television play. The board returns to the latest game situation when the visuals end. ESPN score changes never queue a celebration. The projector keeps the existing celebration media behavior.
- Guest games still work on guest screens. A host can bring up a guest with **Resume guest activity** or **Next guest** for up to 30 seconds; otherwise football stays on the projector. Explicit commercial, Fan Cam and halftime controls are still available.
- Screenshots contain rehearsal data. ESPN is not a guaranteed frame-accurate clock for the broadcast.

## What was verified / what is conditional
- Actual ESPN BYU–UCF 2026 final (UCF 39–31, 2OT), with six scoring periods, athlete stats, penalties, conversion data and completed drive data. The BYU–Indiana schedule came from ESPN; future live field positions and timing are not represented as observed.
- A ball marker requires a possession-qualified field location or an explicit distance to the end zone. An unknown raw field coordinate cannot position a marker. A line to gain requires a numeric distance. Missing figures are omitted, not shown as zero.
- Timeouts remaining, red-zone efficiency, drive data and some individual stats depend on provider coverage. Last-known scores are retained and marked delayed on an outage; delayed summary stats are distinguished from delayed scores.
- Licensed archive and previously approved player photos are reused. See [photo and data credits](game-center-credits.html). No new unverified assets or third-party player imagery are required. The browser references ESPN opponent marks for team identification; ESPN/BYU trademark rights are separate.

## Checks
- Run `node byu/tests/game-center-data.cjs` for parsed fixtures and independent outage cases. Set `BYU_COMPLETED_SUMMARY` to a downloaded ESPN summary for the real completed-game check (see the test header).
- Run `node byu/tests/live-game-projector.cjs` with Playwright installed. It loads the real local projector and control pages with synthetic game state and no production relay. Optionally set `REVIEW_TEAM_LOGOS` to a folder with cached ESPN logo files for visual/logo checks and `REVIEW_SCREENSHOTS` for a capture set. `REVIEW_ENGINE=webkit REVIEW_QUICK=1` tests iPad/iPhone-sized WebKit.
- Physical projector and native iPhone/iPad on the home network should get a short game-night rehearsal before publication. No live scoring-event or broadcast timing assertion is made.

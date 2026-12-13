# Y-Clap — Jumbotron cue

Open **Jumbotron** and use **Fullscreen** once to give the browser its normal sound-enabling tap. Then tap **Y-Clap** in the host’s Celebrations grid only when the family is ready. The cue runs for 12 seconds: two setup hits, an accelerating clap line, and a “COUGARS!” finish. It returns to the previous guest activity or idle billboard. **Stop effects** ends it immediately.

This is opt-in and not a Game Day mode or audio pack assignment. It never starts while idle or on reload, leaves the saved Fourth Quarter cue intact, and uses the same authorized host-to-Jumbotron command route as other celebrations. No schema or relay rules need changing. The supplied MP3 and the visual clock share the published beat times in `y-clap.js`; there is no voice track. If browser autoplay is blocked, the local audio file is missing, or sound is stopped, the Jumbotron continues with visual-only beat markers. Reduced-motion browsers keep the text and markers without an entrance animation.

For a local test, run `byu/tools/serve-rehearsal.py` and then `byu/tools/y-clap-smoke.cjs` in a Playwright/Chromium environment. The latter tests the configured command path against an intercepted, local-only relay stub. Actual iPad/Safari audio permissions still need an on-device check.

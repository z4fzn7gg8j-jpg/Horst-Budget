# Celebration editions

All fourteen built-in celebrations now have two treatments: **Original** (unchanged) and a named **alternate**. The original touchdown still uses the running Bear art. Alternates change the entire composition, not just its color, and never replace the cue’s assigned soundtrack, video, graphic override, duration, title, or return behavior.

- **Settings → Celebration library:** choose **Try alternate** to see the second look on the Jumbotron without saving. If the alternate was already selected, the same button tries the original instead.
- **Edit → Celebration look:** select an edition, then **Save celebration**. The usual Game Day cue now uses your choice. Switch back to Original at any time.
- Custom uploaded imagery remains visible in either edition. A side-by-side video uses the same existing media rules.
- The alternate editions blend existing stadium imagery with newly licensed archival photography. See the editor’s **Photo credits** link and the Stadium Archive.

The host uses reserved custom cue aliases only to carry the alternate selection through the existing relay. The projector resolves those aliases before choosing the cue’s settings and clocks. This reuses the current backend allowlist; no schema changes or backend deploy are required. Both host and projector must use the same development build during review.

The optional smoke test is `byu/tools/celebration-looks-smoke.cjs` against `byu/tools/serve-rehearsal.py`. It uses local Playwright/Chromium with network restricted to loopback and separately simulates the configured relay removing unknown config fields.

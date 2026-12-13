# Stadium Archive assets

All Commons photographs are resized, auto-oriented from source metadata, and converted to WebP without an artistic change. Each optimized copy retains its original license, including ShareAlike where applicable. Credit and source/license links are also visible with each photo in the Archive. The site is unendorsed; a copyright license does not grant trademark rights or imply permission to use a subject's likeness for endorsements.

| Local file | Author and source | License |
| --- | --- | --- |
| stadium-wasatch.webp | [Pastelitodepapa](https://commons.wikimedia.org/wiki/File:BYU_Football_Stadium.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| texas-huddle.webp | [Ken Lund](https://commons.wikimedia.org/wiki/File:BYU_Huddle,_BYU_Cougars_40,_University_of_Texas_Longhorns_21,_Lavell_Edwards_Stadium,_Provo,_Utah_(27)_(9700254048).jpg) | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) |
| touchdown-stands.webp | [Dalee Despain](https://commons.wikimedia.org/wiki/File:BYU_Football.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| cosmo-fire.webp | [Ecarter63](https://commons.wikimedia.org/wiki/File:Cosmo_-_Ring_of_Fire.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| marching-band.webp | [Ben P L](https://commons.wikimedia.org/wiki/File:BYU_Marching_Band_half-time_(46029545984).jpg) | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) |
| halftime-cheer.webp | [Ben P L](https://commons.wikimedia.org/wiki/File:BYU_cheerleaders_half-time_(31812890057).jpg) | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) |
| game-day-crowd.webp | [Aehlert95](https://commons.wikimedia.org/wiki/File:BYU_Stadium_on_Game_Day.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

## Original media

- `tunnel-at-dusk.webp`: built-in image generation, original illustrative atmosphere plate for the host booth. It is an imagined venue, not a photo of LaVell Edwards Stadium. Brief: wide college football tunnel at dusk, blue-and-white stands with floodlights and Wasatch-like peaks concentrated right, dark left for typography, no marks or text.
## Stadium-only celebration cues

The six initial cues use [Work With Sounds / Torsten Nilsson's recording of Austria vs. Sweden](https://commons.wikimedia.org/wiki/File:WWS_FootballAustriavs.Sweden.ogg) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), cut into short edits, filtered, faded, and mixed with original non-tonal impacts where marked. Field goal and victory also use [Clapping hurray (cropped)](https://commons.wikimedia.org/wiki/File:Clapping_hurray_(cropped).oga) by starlite (public domain), filtered and trimmed. The edits are credited on the Archive page, and retain CC BY 4.0. They are not recordings from LaVell Edwards Stadium.

The opt-in `stadium-celebration-sound-pack.json` contains the six edits and two additional stadium effects in the hash-verified import format. Importing does not assign or trigger any cue. Rebuild using `byu/tools/render-stadium-effects.py` and the two linked source files. No melodic sounds are in the pack.

### Stadium tradition edits
- `y-clap.mp3` and `scoring-boom.mp3`: edits of Clngre's [Bass drum](https://commons.wikimedia.org/wiki/File:Bass_drum.ogg) and [Snare drum muffled](https://commons.wikimedia.org/wiki/File:Snare_drum_muffled.ogg), published here under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) in accordance with the source license. The Y-Clap cut also uses starlite's public-domain claps; the scoring cut uses credited CC BY 4.0 crowd audio. Files are trimmed, filtered, and arranged into new mixes, not BYU performance or cannon recordings. No narration, arrangement of the fight song, or commercial soundtrack is included.
- `third-down-roar.mp3`: a short new edit of Work With Sounds / Torsten Nilsson's crowd recording above, under CC BY 4.0; not the ROC.
- Recreate these three edits with `byu/tools/render-stadium-traditions.py`. The timing in the Y-Clap edit follows the website's separate visual prompts; playback is opt-in, never tied to the idle billboard.

## Cosmo Run
- `cosmo-run-supplied.png`: provided by Sean Horst for his development review. Copyright and trademark remain with their respective owners; public reuse permission is not verified. The source is unmodified. `cosmo-run-mask.svg` hides only the paper and negative space in the app.

## Touchdown crowd mix
`touchdown-crowd-mix.mp3` combines the original percussion scoring boom with the licensed football crowd recordings credited above. The crowd is a real recording, not from LaVell Edwards Stadium. No narration, synthetic speech, or copied broadcast audio. This mix retains CC BY-SA 3.0.

## Extended default celebration sound beds
The `*-bed.mp3` edits use the credited in-app stadium impacts and effects plus continuous crowd from the same [Torsten Nilsson / Work With Sounds match recording](https://commons.wikimedia.org/wiki/File:WWS_FootballAustriavs.Sweden.ogg). These are approximately 10-second mixes with crowd that actually continues, not padded silence. No voice cloning, broadcasts, or claim that the crowd is from LaVell Edwards Stadium. The source editions retain their licenses: scoring-boom derivatives are CC BY-SA 3.0; other crowd-only and impact editions are CC BY 4.0. Rebuild with `byu/tools/render-celebration-beds.py`.

## Playoff theme
`cfp-2026-lockup.svg` is the unchanged College Football Playoff logo from [the 2026 SVG file on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:College_Football_Playoff_Logo_(2026_Update).svg), which classifies the graphic as a public-domain text logo and notes trademark rights separately. [CFP announced this refreshed mark in April 2026](https://collegefootballplayoff.com/news/2026/4/14/brand). The surrounding “Family Watch Party” badge is original. Horst Family Stadium is an unofficial fan project, not sponsored by or affiliated with the CFP.

The active playoff artwork is supplied by the website owner: `IMG_0869.jpeg` (pregame and celebration lockup), `IMG_0870.jpg` (emblem-only crop for solo Fan Cams), and `IMG_0871.jpeg` (House Lights alternate). Original image files are intact; crops and background knockout are display-only. A trademark remains the property of its owner; no official affiliation is represented.

### House Lights archival photography
- `band-at-lavell.webp` — [BYU Cougar Marching Band at BYU–Texas, Sept. 7, 2013](https://commons.wikimedia.org/wiki/File:BYU_Marching_Band,_BYU_Cougars_40,_University_of_Texas_Longhorns_21,_Lavell_Edwards_Stadium,_Provo,_Utah_(38)_(9697054489).jpg) by Ken Lund, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). Resized and re-encoded; cropped and graded by the page.
- `cougars-take-the-field.webp` — [BYU Cougars Entering Field at BYU–Texas, Sept. 7, 2013](https://commons.wikimedia.org/wiki/File:BYU_Cougars_Entering_Field,_BYU_Cougars_40,_University_of_Texas_Longhorns_21,_Lavell_Edwards_Stadium,_Provo,_Utah_(4)_(9696952047).jpg) by Ken Lund, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). Resized and re-encoded; cropped and graded by the page.
- The separate stadium crowd bed is not a recording from the event shown above.

### Touchdown radio calls
- [BYU Football | Baylor | Radio Edit (Sept. 10, 2022)](https://www.youtube.com/watch?v=Icd83RPhMQk), BYU Cougars. Play-by-play by Greg Wrubell. Touchdown uses the publisher's standard YouTube embed, limited to the Chase Roberts catch (0:19–0:28) or Jaren Hall's double-pass touchdown (0:39–0:48) from the source player's transcript. No audio or video copy is stored. The live-cue crowd bed and standby archive photo remain independent of the embed.

Touchdown now defaults to audio-only via official BYU Sports Network uploads [Bear Bachmeier](https://soundcloud.com/user-430253259/bear-bachmeier-22-yard) and [LJ Martin](https://soundcloud.com/user-430253259/lj-martin-touchdown). The service's visible compact SoundCloud widget plays a short excerpt; no media is copied or re-hosted. The earlier Baylor YouTube cuts are not in the default rotation.

Named calls retain the broadcaster attribution and use [Bear Bachmeier](https://soundcloud.com/user-430253259/bear-bachmeier-22-yard), [LJ Martin](https://soundcloud.com/user-430253259/lj-martin-touchdown), [Legend Glasker](https://soundcloud.com/user-430253259/legend-glasker-77-yard), and [Tommy Prassas](https://soundcloud.com/user-430253259/tommy-prassas-pick-6). The No. 4 action photograph remains in the LJ Martin audio widget as the broadcaster's original track art; it is not copied. The Faletau Satuala package uses its matching name and jersey number with the independent crowd bed until a native-audio call can be verified.

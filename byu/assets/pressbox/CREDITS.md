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

## Touchdown crowd mix
`touchdown-crowd-mix.mp3` combines the original percussion scoring boom with the licensed football crowd recordings credited above. The crowd is a real recording, not from LaVell Edwards Stadium. No narration, synthetic speech, or copied broadcast audio. This mix retains CC BY-SA 3.0.

## Cosmo Run
The navy #00 pointing Cosmo illustration was supplied by the site owner for use in Cosmo Run. The original illustration is unchanged; a vector mask hides the paper background. BYU marks belong to their respective owners. Horst Family Stadium is an unofficial fan project and is not endorsed by BYU.

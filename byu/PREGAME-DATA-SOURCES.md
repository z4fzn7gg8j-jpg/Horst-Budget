# Pregame data sources and guardrails

Verified December 13, 2026 for ESPN event `401874295`: No. 9 Indiana (11–2) at No. 8 BYU (10–2), LaVell Edwards Stadium in Provo, Utah, ESPN. Scheduled kickoff is December 18 at 6 p.m. Mountain / Arizona, December 19 at 01:00 UTC. The ranking labels are **CFP seeds**, not AP or Coaches Poll numbers. The source never treats the scheduled time as proof of kickoff; the director owns the transition to the ESPN in-progress state.

## Provenance

- [BYU's current 2026 official cumulative stats PDF](https://storage.googleapis.com/byucougars-prod/2026/11/29/CLnJkQnFV0GZlH8fPA6UcSvgJbd4EQtJmq1GnfgM.pdf), as of November 29 after 12 games. The team results and overall/combined tables support the 10–2 record and comparison rates; rushing, passing and receiving are on PDF page 4; scoring, field goals and returners on pages 5 and 10; defense and interceptions on pages 7 and 9.
- [BYU official roster](https://byucougars.com/sports/football/roster/season/2026) for jersey numbers and positions. Portraits resolve only to matching first-party project assets already in the named celebration catalog. If identity, number or the photo is unavailable, the renderer must omit the photo rather than use a different athlete.
- [Indiana official 2026 cumulative statistics](https://iuhoosiers.com/sports/football/stats/2026), through the December 5 Big Ten Championship, 13 games. [Indiana official game notes](https://iuhoosiers.com/news/2026/12/12/football-gameday-at-byu-college-football-playoff-first-round) and [BYU's CFP announcement](https://byucougars.com/news/2026/12/06/no-8-byu-to-host-no-9-indiana-in-first-round-of-college-football-playoff) corroborate record, venue, seed and schedule.
- [Official CFP bracket PDF](https://collegefootballplayoff.com/documents/download/2026/12/7/2027_CFP_Bracket_Horizontal.pdf) corroborates both seeds, the U.S. TV network and time. No published game-day starters were used. All player cards are featured 2026 season spotlights, not a starting lineup.
- ESPN independently verified via its public [team schedule](https://site.api.espn.com/apis/site/v2/sports/football/college-football/teams/252/schedule), [scoreboard](https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard?groups=80&limit=300), and [game summary](https://site.api.espn.com/apis/site/v2/sports/football/college-football/summary?event=401874295). The team schedule omits records; the scoreboard lists both. The summary puts the venue under `gameInfo`, separate from `header.competitions`.

## Analysis, not predictions

The three keys are editorial points based on season data across different schedules. BYU converted 80/155 third downs (51.6%); Indiana allowed 59/196 (30.1%). Indiana rushed for 176.6 yards per game; BYU allowed 114.8. BYU scored touchdowns on 35/50 red-zone trips (70.0%); Indiana allowed 14/34 (41.2%). Do not label these as live-game values or estimate outcomes from them.

## Missing and changed data

A verified upcoming ESPN timestamp takes priority. An explicit ESPN TBD remains TBD. The official schedule fallback is valid only for the confirmed Indiana–BYU playoff event; when no event is available at all, it is scoped to the 14 days before kickoff and 8 hours after scheduled kickoff. A different identified opponent or event never inherits these rankings, comparison keys, venue or network. Pregame data does not poll on its own, invent game scores or start audio.

## Test

Run `node byu/tests/pregame-data.cjs` for the offline cases. Optionally set `BYU_PREGAME_FIXTURES` to a directory of the three independently downloaded ESPN responses (`schedule.json`, `scoreboard.json`, `summary.json`) to repeat the official schema verification. Raw vendor responses are not committed.

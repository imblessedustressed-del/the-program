# The Program — maintainer notes
Private, invite-only college football program sim (owner: imblessedustressed-del; Claude builds and runs it, like Contenders). Never mix with Contenders (separate database/login).

## Owner's design (Dec 11, 2026)
- Manager = athletic director: hires head coach, OC, DC, recruiting coordinator; budget, NIL collective, facilities, boosters; can be fired.
- Schemes: 8 offenses (Air Raid, Spread RPO, Pro Style, West Coast, Pistol Power, Run and Shoot, Wing-T, Triple Option), 8 defenses (4-3, 3-4, 4-2-5, 3-3-5, Tampa 2, 3-2-6, Cover 3, Multiple).
- Recruiting like the PS5 college football game (mechanics only, nothing copied); recruits 1-5 stars; programs 1-6 stars; recruiting runs all season.
- Transfer portal + NIL; portal = 2-day offseason window.
- Every FBS + FCS school by real name and colors, made-up players, NO logos, private and free (no ads, no charging).
- 3 games a week, 12-game season, no conference championships, 24-team playoff in 7 days (seeds 9-24 day 1, R16 day 2, QF day 4, SF day 6, final day 7), bowls alongside, 2-day offseason. ~5-week seasons.
- 3D stadium view in school colors (later).
- Everything runs in the cloud; nothing on the owner's PC.

## Engine (sim.js)
Play-by-play: offense call from scheme + situation, defense front/blitz/man-zone, position-group ratings decide matchups. Game-day form +-2.5. Calibrated (cal.js, avg 70 teams, 6,000 games) to 2025 FBS: 25.6 pts, 71 plays, 5.8 ypp, 62% comp, 4.4 ypc, 41% 3rd down, 1.3 TO, 1.9 sacks, 78% FG. chk.js: schemes 46-52% vs equal field; +5 rating = ~75% wins, ~10 pts. roster.js: individual players (stars 1-5, FR-SR, overall), depth chart -> team ratings, per-player box score stats, in-game injuries (0.6% per touch, out 1-6 weeks). 6-star vs 3-star program: favorite wins ~84%. demo2.js = full-roster test game. Next: bigger name pool, penalties, kick returns, coordinator play-calling plans, schools/conferences table.

## Schools (data/schools.json, Dec 11, 2026)
266 schools (138 FBS, 128 FCS) with 2026 conferences, city/state, real stadium name and capacity (Wikipedia stadium lists), nickname, two school colors (hex), program stars 1-6 (12 six-star). No logos. Penalties added to the engine (~6.2 per team, 55 yds, real foul mix; defensive auto first downs count as 3rd-down conversions); name pool 154 first x 164 last.

## Game plans (owner, Dec 11, 2026: "make the game plans simple... one for offense and defense")
sim.js: each team picks an offensive plan `team.oplan` (`OPLANS`) and a defensive plan `team.dplan` (`DPLANS`), default Balanced.
Offense: Balanced; Ground and Pound (more runs, +.35 ypc, fewer picks, slower); Air It Out (fewer runs, 1.45x deep, more picks); Ball Control (runs/short, slow tempo, fewest picks); Go For It (4th-and-3 or less past his own 35, more deep, faster); Hurry-Up (fast tempo, more plays).
Defense: Balanced; Bring the Heat (1.7x blitz, more man); Stop the Run (better vs run, worse vs pass); Bend Don't Break (few blitzes, more zone, fewer big plays, softer vs run); Lock Down (1.6x man coverage); Take It Away (1.5x interceptions, gives up more big plays).
plans.js: each plan vs every plan of its side, equal teams: offense 48.5-52.3% wins, defense 47.5-52.3%.

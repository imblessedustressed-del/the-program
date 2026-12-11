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

## Coaches, budget, attendance (owner, Dec 11, 2026: "start out the budgets of the schools for real... a 2 or 3 star program can have a good year and another good year, start making money and play with the big boys"; "winning teams have fuller stadiums")
program.js: coach pool (HC/OC/DC/RC; ovr, recruit, develop, calls; HC/OC have an offense, HC/DC a defense; asking salary on the real market curve, top HC ~$12M, top coordinator ~$2.5M); `staffBonus` = up to ±3 on offense/defense ratings (not yet wired into sim.js). Budget `seasonBooks`: tickets (sum of real home-game attendance x ticket price) + conference TV (approx. real per-school: Big Ten 75M, SEC 72M, ACC 44M, Big 12 32M ... FCS 0.8M, Notre Dame 25M) + boosters + merch + playoff/bowl + university support (G5 $10M, FCS $6M); spending = staff salaries + operations + $20.5M P4 revenue sharing + NIL collective. Start (6-6 year): Alabama ~$204M income, Iowa State ~$69M, James Madison ~$26M, Kent State ~$15M. `endSeason`: hype, ticket price, boosters and merch grow 18% after a good year (75%+ wins or playoff), 30% after two straight, up to 54% (boosters capped $55M, merch $18M); losing seasons shrink them; prestige drives program stars, at most ±1 star a year (JMU test: 3 -> 4 -> 5 stars after 11-1 and 12-0). `gameAttendance(p, record, opponent)`: per home game; winning fills the stadium during the season (Iowa State test: winning 43k -> sold-out 61.5k; losing 45k -> 32-37k), unbeaten bonus, big-name visitors draw more. budget_test.js shows all of it.

## Season (season.js, Dec 11, 2026)
`setup(schools)`: every school hires HC/OC/DC/RC near its level from a coach pool (OC sets the offense, DC the defense), random game plans (half Balanced), a roster from its stars. `runSeason(T)`: 12 rounds (3 a week): 3 non-conference, 9 conference (greedy pairing, no repeats; independents fill in); staff bonus and home field (+1 rating, ~2.5 pts; home teams win 51-55%) wired into sim.js; per-game attendance; ranking = record + capped margin + opponents' strength, iterated over all 266 teams (FCS -8); FBS and FCS 24-team playoffs (seeds 1-8 bye; day 1 9v24..16v17 at the higher seed, day 2 R16 at the top seed, QF/SF/final neutral); 30 named bowls for 6+ win FBS teams; books + endSeason for every school. `offseason(T)`: seniors leave, players +3-5 (+ HC develop), injuries healed, a freshman class from the program's current stars (placeholder until recruiting). Prestige: brand (stars, slow) x4 + win% x45 + playoff; blue bloods stay up unless they slide for years. season_test.js [seed] [years]: about 0.4 s a season; 6-season test looks real (Alabama/Ohio State 6★ with full stadiums, JMU 3 -> 4★, Kent State 1 -> 2★).

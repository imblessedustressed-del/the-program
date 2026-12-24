// Core rivalries (owner, Dec 23, 2026: "make sure other programs keep their
// core rivalry games every year will play each other every year", and
// Oklahoma-Texas is always the Red River game in week 6 / their SEC opener).
// This list is the single source: events.js uses it for rivalry hype/news,
// season.js protects every pair in schedule generation so rivals meet
// annually, league.js refuses Easy/Cupcake/series swaps that would break one.
// Real-life core rivalries only; both schools must be in the league. Almost
// all same-division; the few cross-division pairs (NDSU-SDSU/UND, Villanova-
// Delaware, SFA-Sam Houston) are real core rivalries where one school has
// moved up in this league, and they ride the guarantee-game slot.
'use strict';
const RIVALS = [
  // SEC
  ['Alabama', 'Auburn'], ['Alabama', 'Tennessee'], ['Auburn', 'Georgia'],
  ['Texas', 'Oklahoma'], ['Texas', 'Texas A&M'], ['Texas', 'Arkansas'], ['LSU', 'Texas A&M'],
  ['Florida', 'Georgia'], ['Florida', 'Florida State'], ['Florida', 'Miami'],
  ['Georgia', 'Georgia Tech'], ['Clemson', 'South Carolina'],
  ['Ole Miss', 'Mississippi State'], ['LSU', 'Ole Miss'], ['LSU', 'Arkansas'],
  ['Tennessee', 'Kentucky'], ['Tennessee', 'Vanderbilt'], ['Kentucky', 'Louisville'],
  ['Missouri', 'Arkansas'], ['Missouri', 'Kansas'], ['Oklahoma', 'Oklahoma State'],
  // Big Ten
  ['Ohio State', 'Michigan'], ['Ohio State', 'Penn State'], ['Michigan', 'Michigan State'],
  ['Minnesota', 'Wisconsin'], ['Iowa', 'Minnesota'], ['Iowa', 'Wisconsin'],
  ['Iowa', 'Iowa State'], ['Nebraska', 'Iowa'], ['Nebraska', 'Colorado'],
  ['Indiana', 'Purdue'], ['Illinois', 'Northwestern'], ['Illinois', 'Purdue'],
  ['Penn State', 'Pittsburgh'], ['Penn State', 'Michigan State'],
  ['Maryland', 'Rutgers'], ['USC', 'UCLA'], ['Oregon', 'Washington'],
  ['Oregon', 'Oregon State'], ['Washington', 'Washington State'],
  // ACC
  ['Florida State', 'Miami'], ['Clemson', 'Florida State'],
  ['North Carolina', 'NC State'], ['North Carolina', 'Duke'], ['North Carolina', 'Virginia'],
  ['Duke', 'Wake Forest'], ['Virginia', 'Virginia Tech'],
  ['Pittsburgh', 'West Virginia'], ['Syracuse', 'Pittsburgh'], ['Boston College', 'Syracuse'],
  ['Stanford', 'California'], ['SMU', 'TCU'],
  // Big 12
  ['Kansas', 'Kansas State'], ['Iowa State', 'Kansas State'], ['Baylor', 'TCU'],
  ['Texas Tech', 'TCU'], ['Arizona', 'Arizona State'], ['Utah', 'BYU'],
  ['Colorado', 'Colorado State'], ['Cincinnati', 'Louisville'], ['Cincinnati', 'West Virginia'],
  ['Houston', 'Rice'], ['UCF', 'South Florida'],
  // Notre Dame / independents (core three every year, like real life)
  ['USC', 'Notre Dame'], ['Notre Dame', 'Navy'], ['Notre Dame', 'Stanford'],
  ['UConn', 'UMass'],
  // American / Sun Belt / CUSA / MAC / Mountain West / Pac-12
  ['Army', 'Navy'], ['Air Force', 'Army'], ['Air Force', 'Navy'], ['Air Force', 'Colorado State'],
  ['Memphis', 'UAB'], ['Memphis', 'Arkansas State'], ['Tulane', 'Southern Miss'],
  ['East Carolina', 'NC State'], ['Charlotte', 'Appalachian State'],
  ['Florida Atlantic', 'FIU'], ['UTSA', 'Texas State'], ['North Texas', 'SMU'],
  ['Appalachian State', 'Georgia Southern'], ['Georgia State', 'Georgia Southern'],
  ['Troy', 'South Alabama'], ['Louisiana', 'Louisiana-Monroe'], ['Louisiana', 'Louisiana Tech'],
  ['James Madison', 'Old Dominion'], ['Marshall', 'Ohio'],
  ['Western Kentucky', 'Middle Tennessee'], ['Liberty', 'James Madison'],
  ['Jacksonville State', 'Kennesaw State'], ['New Mexico State', 'UTEP'],
  ['Toledo', 'Bowling Green'], ['Miami (OH)', 'Ohio'], ['Akron', 'Kent State'],
  ['Central Michigan', 'Western Michigan'], ['Eastern Michigan', 'Central Michigan'],
  ['Ball State', 'Miami (OH)'],
  ['Boise State', 'Fresno State'], ['San Diego State', 'Fresno State'],
  ['Colorado State', 'Wyoming'], ['Nevada', 'UNLV'], ['New Mexico', 'New Mexico State'],
  ['Hawaii', 'Wyoming'], ['Oregon State', 'Washington State'], ['Utah State', 'BYU'],
  ['San Jose State', 'Fresno State'],
  // FCS
  ['North Dakota State', 'South Dakota State'], ['North Dakota State', 'North Dakota'],
  ['North Dakota', 'South Dakota'], ['Montana', 'Montana State'], ['Idaho', 'Montana'],
  ['Eastern Washington', 'Montana State'], ['Illinois State', 'Southern Illinois'],
  ['Harvard', 'Yale'], ['Princeton', 'Penn'], ['Columbia', 'Cornell'], ['Brown', 'Yale'],
  ['Lehigh', 'Lafayette'], ['Colgate', 'Cornell'], ['Richmond', 'William & Mary'],
  ['Villanova', 'Delaware'], ['Maine', 'New Hampshire'], ['Albany', 'Stony Brook'],
  ['Hampton', 'Norfolk State'], ['Howard', 'Morgan State'],
  ['North Carolina Central', 'South Carolina State'], ['North Carolina A&T', 'Elon'],
  ['Grambling State', 'Southern Appalachian Conference'], ['Jackson State', 'Alcorn State'],
  ['Florida A&M', 'Bethune-Cookman'], ['Alabama A&M', 'Alabama State'],
  ['Prairie View A&M', 'Texas Southern'],
  ['Furman', 'Wofford'], ['Chattanooga', 'East Tennessee State'], ['The Citadel', 'VMI'],
  ['Western Carolina', 'East Tennessee State'],
  ['McNeese', 'Nicholls'], ['Stephen F. Austin', 'Sam Houston'],
  ['Eastern Illinois', 'Western Illinois'], ['Southeast Missouri', 'UT Martin'],
  ['Abilene Christian', 'Tarleton State'], ['Duquesne', 'Robert Morris'],
];

// Major rivalries (owner, Dec 24, 2026: "have us in Texas play last along
// with the other major conferences like Alabama and it's rival and so
// forth"): these are pinned to the FINAL regular-season week (rivalry
// week), like real life. One per school -- conflicts resolved by order:
// Texas plays Oklahoma last (Texas A&M gets LSU), Florida plays Florida
// State last (Florida-Georgia stays annual, flexible week), USC plays UCLA
// last (Notre Dame gets Stanford), Alabama plays Auburn last (Tennessee
// gets Vanderbilt). Every other protected rivalry above still plays every
// year, in a flexible week.
const MAJOR_RIVALS = [
  ['Oklahoma', 'Texas'], ['Alabama', 'Auburn'], ['Ohio State', 'Michigan'],
  ['Florida', 'Florida State'], ['USC', 'UCLA'], ['Georgia', 'Georgia Tech'],
  ['Clemson', 'South Carolina'], ['Ole Miss', 'Mississippi State'],
  ['LSU', 'Texas A&M'], ['Kentucky', 'Louisville'], ['Missouri', 'Arkansas'],
  ['Tennessee', 'Vanderbilt'], ['Notre Dame', 'Stanford'], ['Army', 'Navy'],
  ['Oregon', 'Oregon State'], ['Washington', 'Washington State'],
  ['Arizona', 'Arizona State'], ['Utah', 'BYU'], ['Kansas', 'Kansas State'],
  ['Iowa', 'Nebraska'], ['Minnesota', 'Wisconsin'], ['Indiana', 'Purdue'],
  ['Illinois', 'Northwestern'], ['Penn State', 'Michigan State'],
  ['Pittsburgh', 'West Virginia'], ['Virginia', 'Virginia Tech'],
  ['North Carolina', 'NC State'], ['Duke', 'Wake Forest'],
  ['Colorado', 'Colorado State'], ['Houston', 'Rice'], ['SMU', 'TCU'],
  ['UCF', 'South Florida'], ['Maryland', 'Rutgers'], ['Boston College', 'Syracuse'],
  ['Montana', 'Montana State'], ['Harvard', 'Yale'], ['Lehigh', 'Lafayette'],
  ['North Dakota State', 'South Dakota State'], ['Florida A&M', 'Bethune-Cookman'],
  ['Jackson State', 'Alcorn State'], ['Howard', 'Morgan State'],
  ['Richmond', 'William & Mary'], ['Maine', 'New Hampshire'],
];
const majorKey = new Set(MAJOR_RIVALS.flatMap(([a, b]) => [a + '|' + b, b + '|' + a]));
const isMajor = (a, b) => !!(a && b) && majorKey.has(a.name + '|' + b.name);
const rivalKey = new Set(RIVALS.flatMap(([a, b]) => [a + '|' + b, b + '|' + a]));
const isRival = (a, b) => !!(a && b) && rivalKey.has(a.name + '|' + b.name);
module.exports = { RIVALS, MAJOR_RIVALS, isRival, isMajor };

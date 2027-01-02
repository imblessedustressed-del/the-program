/* Full Throttle engine: league, economy, upgrades and the lap-by-lap race sim.
   Shared by the site (previews) and the race-day edge function. Everything made up
   except the tracks/calendars (tracks.js). */
(function (root) {
'use strict';
const TR = (root.FT_TRACKS) || require('./tracks.js').FT_TRACKS;
// ---------- the NASCAR ladder (owner Dec 31, 2026: "the whole NASCAR experience"): Cup, a second-tier National Series,
// the Truck Series and a Development Series, all made-up names/teams; plus Formula. Stock series share the Cup rules.
const SERIES = ['cup', 'xs', 'trk', 'dev', 'f1'];
const ST = s => s !== 'f1';
const SCFG = {
  cup: { name: 'Cup Series', short: 'Cup', k: 1, drv: 78, chase: 16, chaseAt: 26, dist: 1, pace: 0, launch: 100e6 },
  xs: { name: 'National Series', short: 'National', k: .3, drv: 70, chase: 12, chaseAt: 26, dist: .62, pace: .012, launch: 35e6,
    orgs: [['Carolina Thunder Racing',2,74],['Blue Ridge Motorsports',2,72],['Piedmont Racing Group',2,70],['Victory Lane Racing',2,68],['Gulf Coast Speed',2,66],['Hickory Ridge Motorsports',2,64],['Rolling Thunder Racing',2,62],['Low Country Motorsports',2,60],['Magnolia Racing',1,58],['Sandhills Speed',1,56],['Twin Rivers Racing',1,55],['Cumberland Gap Racing',1,54],['Panhandle Motorsports',1,52],['Ozark Speed Co.',1,50],['Badlands Racing',1,49],['Great Plains Motorsports',1,48],['Smoky Hollow Racing',1,46],['Tri-State Racing',1,45],['Front Porch Racing',1,44],['Backroad Motorsports',1,42],['Seaside Speedworks',1,41],['Kudzu Racing',1,40],['Cotton Belt Racing',1,38],['Okie Speed Shop',1,36]] },
  trk: { name: 'Truck Series', short: 'Trucks', k: .15, drv: 63, chase: 10, chaseAt: 18, dist: .5, pace: .03, launch: 20e6, truck: 1,
    orgs: [['Iron Horse Trucks',3,70],['Big Rig Racing',2,66],['Hammerdown Motorsports',2,64],['Diesel Dawg Racing',2,62],['Gravel Road Racing',2,58],["Haulin' Racing",1,56],['Tailgate Motorsports',1,54],['Ranch Hand Racing',1,52],['Long Haul Racing',1,50],['Pickup Point Racing',1,48],['Cattle Drive Motorsports',1,46],['Four Wheel Racing',1,45],['Dirt Lot Racing',1,44],['Blue Collar Motorsports',1,42],['County Line Racing',1,41],['Red Dirt Racing',1,40],['Grain Silo Racing',1,38],['Fence Post Racing',1,37],['Truck Stop Racing',1,36],['Hay Bale Motorsports',1,35],['Lumberyard Racing',1,34],['Two Lane Racing',1,33]] },
  dev: { name: 'Development Series', short: 'Development', k: .07, drv: 55, chase: 0, chaseAt: 0, dist: .42, pace: .045, launch: 10e6,
    orgs: [['Next Gen Driver Academy',3,62],['Rising Star Racing',2,58],['Proving Ground Motorsports',2,56],['Short Track Kings',2,54],['Weekend Warriors Racing',1,52],['Hometown Speed',1,50],['Late Model Legends',1,48],['Dirt Track Dreams',1,46],['Saturday Night Racing',1,44],['Family Garage Racing',1,42],['Rookie Row Motorsports',1,40],['Bullring Racing',1,38],['Quarter Mile Racing',1,36],['Grassroots Motorsports',1,34],['Pit Lane Prospects',1,32]] },
  f1: { name: 'Formula World Championship', short: 'Formula', k: 1, launch: 100e6 } };
const SK = s => (SCFG[s] || SCFG.cup).k;
for (const s of ['xs', 'trk', 'dev']) if (!TR[s]) throw new Error('tracks.js is older than engine.js (no ' + s + ' calendar)');

// ---------- random ----------
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let R = Math.random; const setR = f => { R = f; };
const rr = (a, b) => a + R() * (b - a), ri = (a, b) => Math.floor(rr(a, b + 1)), pick = a => a[Math.floor(R() * a.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const gauss = () => { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const M = n => Math.round(n);
let NID = 1; const nid = p => p + (NID++).toString(36);

// ---------- names (all made up) ----------
const NAME_POOL={cupF:["Aaron", "Adam", "Alex", "Andy", "Austin", "Bailey", "Barrett", "Beau", "Ben", "Blake", "Bo", "Brady", "Brandon", "Bret", "Brock", "Bryce", "Buck", "Caleb", "Cameron", "Carl", "Carter", "Casey", "Cash", "Chad", "Chance", "Charlie", "Chris", "Clay", "Clayton", "Cliff", "Cody", "Colby", "Cole", "Colt", "Connor", "Corey", "Craig", "Curtis", "Dakota", "Dallas", "Dalton", "Dane", "Danny", "Darrell", "Dawson", "Dean", "Derek", "Devin", "Dillon", "Donnie", "Drew", "Dustin", "Dylan", "Eddie", "Eli", "Emmett", "Ethan", "Evan", "Gabe", "Garrett", "Gavin", "Glen", "Grady", "Grant", "Greg", "Hank", "Harley", "Hayden", "Heath", "Hudson", "Jack", "Jackson", "Jake", "Jared", "Jason", "Jay", "Jeff", "Jesse", "Joel", "Jordan", "Josh", "Judd", "Kaden", "Keith", "Kelly", "Kent", "Kip", "Knox", "Kurt", "Lance", "Landon", "Lane", "Levi", "Lucas", "Luke", "Mack", "Matt", "Max", "Micah", "Mike", "Mitch", "Nate", "Ned", "Nolan", "Pete", "Preston", "Quinn", "Randy", "Reed", "Reid", "Rhett", "Rick", "Rob", "Rocky", "Rod", "Roman", "Ronnie", "Russ", "Ryder", "Sam", "Sawyer", "Scott", "Seth", "Shane", "Shawn", "Skip", "Sonny", "Spencer", "Stan", "Steve", "Tanner", "Tate", "Terry", "Toby", "Todd", "Trace", "Travis", "Trey", "Troy", "Tucker", "Tyler", "Walker", "Wes", "Weston", "Will", "Wyatt", "Zach"],cupL:["Abernathy", "Addison", "Akers", "Aldridge", "Ammons", "Ashworth", "Atwood", "Avery", "Bagwell", "Bainbridge", "Barlow", "Barnhill", "Batson", "Baxley", "Beasley", "Beckham", "Benfield", "Bingham", "Blackwood", "Blevins", "Bolton", "Bowden", "Brackett", "Bradshaw", "Bramlett", "Branson", "Braswell", "Brewster", "Brinkley", "Broadway", "Brooner", "Buckner", "Bumgarner", "Burchett", "Burgess", "Burleson", "Caldwell", "Calhoun", "Canady", "Cantrell", "Carmichael", "Carver", "Cashwell", "Caudill", "Chandler", "Childers", "Clanton", "Clemmons", "Coble", "Colley", "Combs", "Conley", "Corbett", "Cordell", "Cottrell", "Coulter", "Crabtree", "Crandall", "Crisp", "Crocker", "Culpepper", "Cummings", "Dabney", "Darden", "Davenport", "Deason", "Delk", "Dill", "Dobbins", "Dockery", "Dodd", "Dollar", "Dowdy", "Drummond", "Dunaway", "Durham", "Easley", "Eason", "Eller", "Embry", "Estes", "Everhart", "Faircloth", "Farley", "Faulk", "Fentress", "Finch", "Fite", "Flannery", "Fleming", "Fortner", "Fowler", "Frady", "Fulcher", "Gaddy", "Gaines", "Garner", "Gentry", "Gilley", "Gilliam", "Goforth", "Goodwin", "Grady", "Greer", "Griggs", "Gully", "Hagan", "Hairston", "Hales", "Hampton", "Hardin", "Harkey", "Harmon", "Hatley", "Haynes", "Helms", "Hendrix", "Herring", "Hester", "Hickey", "Hinson", "Hobbs", "Holcomb", "Holder", "Honeycutt", "Hooper", "Hornsby", "Howell", "Huckaby", "Hudgins", "Huffman", "Hurt", "Isley", "Jernigan", "Jessup", "Kearney", "Keene", "Kendrick", "Kerley", "Kilgore", "Kimbrough", "Kinlaw", "Kirby", "Knowles", "Lackey", "Lambert", "Lanier", "Lassiter", "Ledbetter", "Lemons", "Lindsey", "Loftis", "Lofton", "Lovett", "Lowery", "Lunsford", "Lytle", "Mabry", "Maddox", "Malone", "Manning", "Marlow", "Massey", "Mathis", "McAlister", "McBride", "McCaskill", "McCord", "McCrary", "McDaniel", "McFarland", "McGee", "McKinney", "McLamb", "McNair", "Medlin", "Melton", "Mims", "Mize", "Moody", "Mooneyham", "Morehead", "Mosley", "Murdock", "Nance", "Nesbitt", "Norwood", "Oakley", "Odom", "Ogburn", "Overcash", "Pace", "Padgett", "Painter", "Parham", "Partin", "Pate", "Peebles", "Pendergrass", "Pennington", "Pettit", "Pickard", "Pinson", "Plemmons", "Poole", "Prather", "Pressley", "Puckett", "Purcell", "Ragan", "Raley", "Ramsey", "Rankin", "Ratliff", "Redmond", "Rhodes", "Rideout", "Rigsby", "Roark", "Rollins", "Rountree", "Rouse", "Rowland", "Royal", "Rucker", "Sanders", "Sawyer", "Scarborough", "Scoggins", "Seagraves", "Self", "Settle", "Sexton", "Shelnutt", "Shepherd", "Shook", "Shumate", "Simmons", "Singletary", "Skaggs", "Slaughter", "Sloan", "Southerland", "Sowell", "Sparks", "Spivey", "Spurlock", "Stafford", "Stancil", "Starnes", "Steadman", "Stiles", "Stover", "Strother", "Stroud", "Suggs", "Summerlin", "Swafford", "Tackett", "Tatum", "Teague", "Thigpen", "Tilley", "Tillman", "Tipton", "Todd", "Tolbert", "Townsend", "Trammell", "Tuttle", "Underwood", "Upton", "Vaughn", "Vickers", "Waddell", "Walden", "Wall", "Wardlaw", "Warrick", "Watts", "Weatherly", "Whisnant", "Whitfield", "Wicker", "Wilder", "Willard", "Winstead", "Wofford", "Womack", "Woodard", "Worley", "Wray", "Yount"],f1:{"GB": [["Alfie", "Archie", "Callum", "Ewan", "Freddie", "George", "Harry", "Harvey", "Jamie", "Joe", "Oliver", "Ollie", "Reece", "Rory", "Seb", "Toby", "Will", "Ben", "Tom", "Charlie"], ["Ashcroft", "Barrington", "Blackmore", "Bramwell", "Carrick", "Chadwick", "Cromwell", "Denholm", "Elsworth", "Fairbairn", "Fenwick", "Gladwell", "Hartigan", "Holbrook", "Kingsley", "Lockwood", "Marchbank", "Mortimer", "Northcote", "Pembrook", "Radcliffe", "Rushworth", "Selwyn", "Shelby", "Thackeray", "Thornbury", "Wakefield", "Whitmore", "Wilmott", "Winslow", "Aldersley", "Brockhurst", "Hadfield", "Kendrew", "Ormsby", "Pilbeam"]], "IT": [["Alessandro", "Andrea", "Antonio", "Davide", "Enzo", "Fabio", "Federico", "Filippo", "Gianluca", "Leonardo", "Lorenzo", "Luca", "Matteo", "Niccolo", "Pietro", "Riccardo", "Simone", "Stefano", "Tommaso", "Vittorio"], ["Abbiati", "Barzaghi", "Benedetti", "Bonfanti", "Cattaneo", "Colombini", "De Marchi", "Fabbri", "Galvani", "Giordano", "Lombardi", "Mancuso", "Marinelli", "Montanari", "Morelli", "Orsini", "Pagani", "Parisi", "Pellegrini", "Ricci", "Rinaldi", "Sartori", "Serafini", "Tedeschi", "Valentini", "Vitale", "Zanetti", "Caruso", "Ferrante", "Gentile"]], "DE": [["Bastian", "Dominik", "Felix", "Florian", "Jannik", "Jonas", "Julian", "Kai", "Leon", "Lukas", "Maximilian", "Moritz", "Niklas", "Paul", "Philipp", "Sebastian", "Tim", "Tobias", "Lennart", "Henrik"], ["Achterberg", "Bergmann", "Brenner", "Dietrich", "Eberhardt", "Falkenberg", "Friedrich", "Gerlach", "Hartmann", "Heinemann", "Kessler", "Kohlmann", "Krause", "Lehmann", "Lindner", "Marquardt", "Neumann", "Oberle", "Pfeiffer", "Reinholt", "Richter", "Schreiber", "Seidel", "Stahl", "Steinbach", "Vogt", "Wagenknecht", "Weidner", "Winkler", "Zimmermann"]], "FR": [["Adrien", "Alexis", "Antoine", "Baptiste", "Bastien", "Clement", "Corentin", "Damien", "Etienne", "Florent", "Guillaume", "Hugo", "Julien", "Louis", "Mathis", "Maxime", "Nathan", "Remi", "Theo", "Valentin"], ["Arnaud", "Barbier", "Belmont", "Bertrand", "Chevalier", "Clement", "Delacroix", "Desmarais", "Fontaine", "Garnier", "Girard", "Guerin", "Lacombe", "Laurent", "Lefevre", "Marchand", "Mercier", "Moreau", "Perrin", "Renaud", "Rousseau", "Roux", "Simonet", "Thibault", "Vasseur", "Vidal", "Bonnaire", "Fournier", "Lemaire"]], "ES": [["Adrian", "Alvaro", "Carlos", "Daniel", "Diego", "Hector", "Ignacio", "Javier", "Jorge", "Mario", "Miguel", "Pablo", "Raul", "Ruben", "Sergio", "Victor", "Alejandro", "Marcos", "Iker", "Unai"], ["Aguirre", "Arroyo", "Bermudez", "Calvo", "Castillo", "Cortes", "Delgado", "Echeverria", "Escobar", "Fuentes", "Gallardo", "Herrera", "Ibarra", "Iglesias", "Lozano", "Medina", "Molina", "Navarro", "Ortega", "Pastor", "Quintana", "Ramos", "Serrano", "Soler", "Toledo", "Vallejo", "Zamora", "Barrera", "Carrasco", "Montero"]], "NL": [["Bram", "Daan", "Jesse", "Joris", "Lars", "Luuk", "Milan", "Niels", "Rens", "Ruben", "Sem", "Stijn", "Thijs", "Tim", "Wout", "Jasper", "Koen", "Pieter", "Sander", "Bas"], ["Bakker", "Brouwer", "De Groot", "De Vries", "Dekker", "Hendriks", "Jansen", "Kuiper", "Meijer", "Mulder", "Peeters", "Postma", "Schouten", "Smit", "Timmermans", "Vermeulen", "Visser", "Willems", "Wouters", "van Dam", "van Dijk", "van Leeuwen", "Bosman", "Hoekstra", "Verbeek"]], "BR": [["Bruno", "Caio", "Danilo", "Eduardo", "Felipe", "Gabriel", "Guilherme", "Gustavo", "Henrique", "Joao", "Leandro", "Lucas", "Marcelo", "Matheus", "Rafael", "Rodrigo", "Thiago", "Vinicius", "Otavio", "Renan"], ["Albuquerque", "Barbosa", "Cardoso", "Carvalho", "Correia", "Coutinho", "Dantas", "Figueiredo", "Fonseca", "Gouveia", "Lacerda", "Machado", "Magalhaes", "Medeiros", "Moreira", "Nogueira", "Peixoto", "Pinheiro", "Queiroz", "Rezende", "Sampaio", "Siqueira", "Teixeira", "Vasconcelos", "Xavier"]], "MX": [["Alonso", "Andres", "Emiliano", "Esteban", "Fernando", "Gerardo", "Joaquin", "Jose", "Leonel", "Mauricio", "Nicolas", "Ricardo", "Rodrigo", "Santiago", "Sebastian", "Tomas", "Ulises", "Valentin", "Agustin", "Franco"], ["Acosta", "Aranda", "Benitez", "Cabrera", "Cardenas", "Cervantes", "Duarte", "Espinoza", "Figueroa", "Guerrero", "Ibanez", "Juarez", "Lara", "Mendoza", "Miranda", "Ochoa", "Orozco", "Paredes", "Quiroga", "Rios", "Salazar", "Sandoval", "Solis", "Trevino", "Villarreal"]], "JP": [["Daiki", "Haruto", "Hiroki", "Kaito", "Kazuki", "Kenta", "Ren", "Riku", "Ryo", "Shota", "Sora", "Takumi", "Yamato", "Yuma", "Yuto", "Kenji", "Daichi", "Sho", "Hayato", "Taiga"], ["Aoki", "Fujimoto", "Hasegawa", "Hayashi", "Ikeda", "Ishikawa", "Kaneko", "Kondo", "Maeda", "Matsuda", "Mori", "Murakami", "Nakagawa", "Nishimura", "Ogawa", "Okamoto", "Saito", "Sakamoto", "Shimizu", "Tanabe", "Ueda", "Yamaguchi"]], "AU": [["Angus", "Cooper", "Flynn", "Hamish", "Jack", "Jayden", "Lachlan", "Mitchell", "Nate", "Riley", "Ryan", "Tate", "Tyson", "Zac", "Brodie", "Blake", "Kieran", "Fraser", "Lincoln", "Bailey"], ["Ashby", "Blackburn", "Bracken", "Burrows", "Cobb", "Dawes", "Fairweather", "Galloway", "Hargreaves", "Hutchison", "Lansdowne", "McAllister", "Merrick", "Penrose", "Ramsay", "Rennie", "Strathmore", "Tregear", "Waverley", "Whitcombe", "Kinross", "Lister", "Moffat", "Pryor", "Quill"]], "NO": [["Anders", "Axel", "Elias", "Emil", "Erik", "Filip", "Isak", "Johan", "Kasper", "Linus", "Magnus", "Mikael", "Oskar", "Rasmus", "Sindre", "Viktor", "Henrik", "Teemu", "Aleksi", "Mathias"], ["Aaltonen", "Berglund", "Bjornstad", "Dahlgren", "Ekstrom", "Engstrom", "Halvorsen", "Haugen", "Holmberg", "Jokinen", "Karlsson", "Korhonen", "Lindahl", "Lundqvist", "Mattila", "Nyberg", "Ostlund", "Rantanen", "Sandberg", "Sjoberg", "Solberg", "Strand", "Virtanen", "Wahlberg", "Nyland"]], "US": [["Brett", "Carter", "Chase", "Colin", "Grant", "Jake", "Logan", "Mason", "Miles", "Nolan", "Parker", "Reid", "Ryan", "Tanner", "Trevor", "Wyatt", "Bryce", "Dylan", "Gavin", "Hunter"], ["Ainsworth", "Bancroft", "Caldecott", "Davison", "Ellery", "Garland", "Harwell", "Kimball", "Langston", "Merriweather", "Pendleton", "Remington", "Sutherland", "Thorne", "Whitaker", "Ackerly", "Brandt", "Calloway", "Fairchild", "Halston", "Lowell", "Prescott", "Radford", "Stratton", "Wexler"]], "CA": [["Alexandre", "Connor", "Gabriel", "Jacob", "Jordan", "Liam", "Marc", "Mathieu", "Nicolas", "Owen", "Olivier", "Samuel", "Simon", "Thomas", "William", "Xavier", "Felix", "Elliot", "Zachary", "Dawson"], ["Archambault", "Beaulieu", "Bouchard", "Charbonneau", "Cote", "Desrosiers", "Gagnon", "Lapointe", "Leblanc", "Lemieux", "Ouellette", "Paquette", "Pelletier", "Poirier", "Thibodeau", "Tremblay", "Vachon", "Brisebois", "Cloutier", "Gauthier"]]}};
// every name in the league is one of a kind: no two drivers share a last name, no two people share a full name
let TAKEN = null;
function takenFrom(L) { const t = { dl: new Set(), al: new Set(), full: new Set() };
  for (const k of ['drivers', 'crew', 'staff']) for (const p of (L.people && L.people[k]) || []) { const last = lastOf(p.name); t.full.add(p.name); t.al.add(last); if (k === 'drivers') t.dl.add(last); }
  return t; }
function lastOf(n) { const w = String(n).split(' '); return w.length > 2 && /^(de|van|von|da|di|le)$/i.test(w[w.length - 2]) ? w.slice(-2).join(' ') : w[w.length - 1]; }
function mkName(series, driver) { const T = TAKEN || (TAKEN = { dl: new Set(), al: new Set(), full: new Set() }); const P = NAME_POOL, nats = Object.keys(P.f1);
  for (let tr = 0; tr < 600; tr++) { let f, l; if (ST(series)) { f = pick(P.cupF); l = pick(P.cupL); } else { const n = P.f1[pick(nats)]; f = pick(n[0]); l = pick(n[1]); }
    const full = f + ' ' + l; if (T.full.has(full)) continue; if (driver ? (T.al.has(l) && tr < 450) : (T.dl.has(l) && tr < 450)) continue;
    T.full.add(full); T.al.add(l); if (driver) T.dl.add(l); return full; }
  return pick(P.cupF) + ' ' + pick(P.cupL) + ' Jr.'; }
function renameAll(L) { // one-time: give everyone a one-of-a-kind name (the first league repeated names)
  if (L.namesV >= 2) return false; TAKEN = { dl: new Set(), al: new Set(), full: new Set() };
  const map = {}; for (const k of ['drivers', 'staff', 'crew']) for (const p of L.people[k] || []) { const n = mkName(p.series, k === 'drivers'); map[p.id] = n; p.name = n; }
  for (const s of SERIES) if (L[s]) L[s].qual = null;
  L.namesV = 2; L.nameMap = map; return true; }

const FIRST = ['Cody','Tyler','Brandon','Austin','Chase','Ryan','Kyle','Justin','Corey','Dalton','Travis','Wade','Jesse','Colton','Hunter','Logan','Mason','Garrett','Blake','Cole','Trent','Bubba','Dale','Ricky','Jimmy','Danny','Bobby','Rusty','Clint','Kurt','Ross','Zane','Riley','Parker','Carson','Jace','Tanner','Marcus','Andre','Luis','Diego','Mateo','Nico','Luca','Oscar','Pierre','Felix','Henrik','Kenji','Yuki','Arjun','Rafael','Theo','Elias','Jonas','Marco','Sergio','Tomas','Liam','Noah','Callum','Kai','Hugo','Lars','Emil','Dmitri','Aiden','Jalen','Darius','Malik','Dante','Isaac','Owen','Wyatt','Silas','Brody','Easton','Gage'];
const LAST = ['Harlan','Whitlock','Pruett','Calloway','Burkett','Strickland','Mayfield','Haskell','Dunbar','Kessler','Brannon','Crowder','Talbot','Ridgeway','Holloway','Vance','Sutter','Prescott','Langford','Raines','Ashby','Colburn','Dorsey','Fenwick','Garrison','Hutchins','Ingram','Jarrett','Kincaid','Lyle','Merritt','Nolan','Overby','Pickett','Quarles','Rowan','Stokes','Tolliver','Upchurch','Varner','Waddell','Yates','Zeller','Moreau','Lindqvist','Okada','Varga','Brandt','Castellano','Ferreira','Novak','Rossetti','Delacroix','Albrecht','Haaland','Kowalski','Montoya','Sato','Kimura','Bianchi','Rocha','Dubois','Fischer','Marchetti','Petrov','Andersen','Duval','Esposito','Takeda','Navarro','Whitaker','Beaumont','Sinclair','Lockhart','Ellison','Cartwright','Thibodeaux','Boudreaux','Hebert','Larue'];
const SPONSORS = ['Thunderbolt Energy','Big Rig Diesel','Hometown Hardware','Ridgeline Trucks','Gulfstream Oil','Pit Stop Pizza','Summit Insurance','Lone Pine Lumber','Velocity Wireless','Crimson Cola','Blue Flame Propane','Ace Tire & Lube','Copperline Bank','Northstar Logistics','Riverbend Casino','Prairie Feed & Seed','Iron Gate Security','Sunburst Snacks','Harbor Freightways','Granite Peak Water','Redline Motor Oil','Wildfire Hot Sauce','Bayou Boil Seafood','Patriot Home Loans','Maverick Boots','Eagle Eye Optics','Liberty Tax Pros','Cornerstone Builders','Coastal Credit Union','Rapid Lube Express','Highway Haulers','Golden Harvest Cereal','Polar Peak Ice','Starlight Motels','Peachtree Peanuts','Trailblazer RV','Firestorm Grills','Atlas Steel','Nimbus Cloud Data','Quantum Chips','Helix Biotech','Aurelia Watches','Vanta Fintech','Orbital Air','Zenith Telecom','Lumen Software','Cascade Beverages','Monarch Luxury','Pinnacle Crypto Exchange','Solaris Energy','Kronos Timing','Sable Fashion','Arcadia Hotels','Brightpath AI','Nordic Shipping','Ember Gaming','Vertex Cloud','Halcyon Airlines','Sterling Private Bank','Obsidian Audio'];
const PU = [ // F1 power-unit makers (made up): power, reliability, customer cost per season
  { id: 'nordwerk', name: 'Nordwerk', pow: 88, rel: 90, cost: 22e6 }, { id: 'veloce', name: 'Veloce Motori', pow: 86, rel: 84, cost: 20e6 },
  { id: 'kaiju', name: 'Kaiju Power', pow: 84, rel: 88, cost: 18e6 }, { id: 'albion', name: 'Albion Power', pow: 82, rel: 86, cost: 17e6 },
  { id: 'liberty', name: 'Liberty Dynamics', pow: 78, rel: 80, cost: 15e6 }, { id: 'atlas', name: 'Atlas Propulsion', pow: 75, rel: 82, cost: 14e6 }];
const MAKES = { // Cup manufacturers (made up) and what their factory support is best at
  Apex: { name: 'Apex', desc: 'Aero-first body. Fastest on intermediates and superspeedways.', bonus: { aero: 3, ss: 2 } },
  Vanguard: { name: 'Vanguard', desc: 'Horsepower brand. Best engines, strong on big tracks.', bonus: { engine: 4 } },
  Titan: { name: 'Titan', desc: 'Tough, mechanical-grip car. Short tracks, road courses, fewer failures.', bonus: { chassis: 3, road: 2, rel: .01 } } };
const ENGINE_TIERS = { C: { name: 'Customer engine lease', hp: 55, rel: .82, perRace: 70000 }, B: { name: 'Alliance engine program', hp: 70, rel: .88, perRace: 115000 }, A: { name: 'Factory engine partner', hp: 85, rel: .93, perRace: 170000 } };

// ---------- departments (the upgrade tree) ----------
const DEPTS_ = {
  cup: {
    engine: { name: 'Engine shop', desc: 'Dyno time and engine builders. Horsepower on every track, more on big tracks.' },
    aero: { name: 'Aero & simulator', desc: 'Body work, wind tunnel and simulator. Speed on intermediates and superspeedways.' },
    chassis: { name: 'Chassis & suspension', desc: 'Mechanical grip. Short tracks, flat tracks and road courses.' },
    data: { name: 'Engineering & data', desc: 'Better setups and in-race adjustments. Consistency everywhere.' },
    ss: { name: 'Superspeedway program', desc: 'Drafting packages for Daytona, Talladega and Atlanta. Fewer wrecks in the pack.' },
    road: { name: 'Road course program', desc: 'Braking, shifting and road setups for COTA, the Glen, Sonoma, the Roval and San Diego.' },
    pit: { name: 'Pit crew academy', desc: 'Trains your over-the-wall crew every week and graduates new talent each offseason.' },
    fab: { name: 'Fabrication shop', desc: 'Builds and repairs cars. Cheaper repairs, tougher cars, fewer parts failures.' },
    driver: { name: 'Driver development', desc: 'Sim time and coaching. Your drivers improve faster.' },
    market: { name: 'Marketing & hospitality', desc: 'Sponsor value and fan growth.' } },
  f1: {
    aero: { name: 'Aerodynamics (wind tunnel + CFD)', desc: 'Downforce and drag. The biggest single lever on lap time.' },
    chassis: { name: 'Chassis & suspension', desc: 'Mechanical grip, tire life, kerb riding.' },
    pu: { name: 'Power unit integration', desc: 'Cooling, packaging and energy deployment. Gets more out of your engine.' },
    rel: { name: 'Reliability & quality', desc: 'Fewer failures and retirements.' },
    strat: { name: 'Strategy & race operations', desc: 'Better pit calls, safety car reactions, tire choices.' },
    sim: { name: 'Simulator & driver performance', desc: 'Driver development and race-weekend setup.' },
    pit: { name: 'Pit crew academy', desc: 'Faster, cleaner stops; trains the crew every week, new talent each offseason.' },
    factory: { name: 'Factory & facilities', desc: 'Makes every upgrade project faster and cheaper.' },
    market: { name: 'Commercial & marketing', desc: 'Sponsor value and fan growth.' } } };
const DEPTS = Object.assign({ xs: DEPTS_.cup, trk: DEPTS_.cup, dev: DEPTS_.cup }, DEPTS_);
const deptCost = (s, lvl) => ST(s) ? M(350000 * Math.pow(lvl, 1.55) * SK(s)) : M(1800000 * Math.pow(lvl, 1.5));
const deptRaces = (s, lvl) => Math.max(1, Math.round(lvl / (ST(s) ? 2.2 : 2.6)));
const deptUpkeep = (s, lvl) => ST(s) ? M(9000 * lvl * SK(s)) : 15000 * lvl;
// F1 in-season development projects
const F1_PROJECTS = [
  { id: 'fw', name: 'Front wing', area: 'aero', gain: 1.2, cost: 3.5e6, races: 2 },
  { id: 'floor', name: 'Floor & diffuser', area: 'aero', gain: 2.4, cost: 7e6, races: 4 },
  { id: 'side', name: 'Sidepods & engine cover', area: 'aero', gain: 1.6, cost: 5e6, races: 3 },
  { id: 'rw', name: 'Low-drag rear wing', area: 'aero', gain: 1.0, cost: 2.5e6, races: 2, tag: 'speed' },
  { id: 'susp', name: 'Suspension geometry', area: 'chassis', gain: 1.4, cost: 4e6, races: 3 },
  { id: 'cool', name: 'Cooling package', area: 'pu', gain: 1.0, cost: 3e6, races: 2 },
  { id: 'brake', name: 'Brake-by-wire & brakes', area: 'chassis', gain: .8, cost: 2.2e6, races: 2 },
  { id: 'ers', name: 'Energy recovery software', area: 'pu', gain: 1.3, cost: 3.2e6, races: 2 },
  { id: 'weight', name: 'Weight reduction program', area: 'chassis', gain: 1.5, cost: 6e6, races: 4 },
  { id: 'relpk', name: 'Reliability package', area: 'rel', gain: 2.0, cost: 2.8e6, races: 2 }];
const COST_CAP = 215e6;

// ---------- people ----------
function newDriver(series, tier) {
  const age = ri(19, 40), base = clamp(tier + gauss() * 6, 35, 97);
  const sk = () => M(clamp(base + gauss() * 7, 25, 99));
  return { id: nid('d'), name: mkName(series, true), series, age, ovr: M(base), pot: M(clamp(base + (age < 25 ? rr(3, 15) : age < 30 ? rr(0, 6) : 0), base, 99)),
    spd: sk(), craft: sk(), cons: sk(), tire: sk(), ss: sk(), short: sk(), road: sk(), wet: sk(), agg: ri(30, 90), pop: M(clamp(base - 30 + rr(-10, 25), 1, 99)),
    sal: 0, yrs: 0, team: null, car: null, wins: 0, titles: 0, starts: 0, career: { w: 0, t5: 0, t10: 0, poles: 0 } };
}
function driverAsk(d) { const b = ST(d.series) ? (0.15e6 + Math.pow(Math.max(0, d.ovr - 40) / 55, 2.6) * 11e6) * SK(d.series) : 0.5e6 + Math.pow(Math.max(0, d.ovr - 55) / 42, 3) * 50e6; return M(b * (1 + d.pop / 300) / 1000) * 1000; }
function newCrew(series, tier, role) { const r = M(clamp(tier + gauss() * 8, 30, 99)); return { id: nid('c'), name: mkName(series, false), series, role, rat: r, age: ri(21, 42), sal: M(((ST(series) ? 60000 : 90000) + Math.pow(r / 100, 3) * (ST(series) ? 380000 : 260000)) * (ST(series) ? Math.sqrt(SK(series)) : 1)), team: null, yrs: 0 }; }
const CUP_CREW = ['Jackman', 'Front tire changer', 'Rear tire changer', 'Tire carrier', 'Fueler'];
const F1_CREW = ['Chief mechanic', 'Front jack', 'Rear jack', 'Wheel gun crew', 'Wheel crew'];
function newStaff(series, tier, role) { const r = M(clamp(tier + gauss() * 8, 35, 98)); return { id: nid('s'), name: mkName(series, false), series, role, rat: r, age: ri(30, 62), sal: M(Math.pow(r / 100, 3) * (ST(series) ? (role === 'cc' ? 1.8e6 : 0.6e6) * SK(series) : (role === 'td' ? 9e6 : 1.5e6))), team: null, yrs: 0 }; }

// ---------- teams ----------
const CUP_ORGS = [['Carolina Thunder Racing', 4, 88], ['Blue Ridge Motorsports', 4, 86], ['Piedmont Racing Group', 3, 84], ['Gulf Coast Speed', 3, 80], ['Iron Horse Racing', 3, 78], ['Lone Star Motorsports', 2, 74], ['Red Clay Racing', 2, 72], ['Southern Cross Motorsports', 2, 70], ['Tidewater Racing', 2, 66], ['Wildcat Racing', 2, 64], ['Summit Racing Group', 2, 62], ['Harbor Point Motorsports', 2, 60], ['Mountain Laurel Racing', 1, 58], ['Delta Speedworks', 1, 56], ['Pine Barrens Racing', 1, 54], ['Copperhead Motorsports', 1, 52], ['Bayou Bullet Racing', 1, 50]];
const F1_TEAMS = [['Aurora Corse', 92, '#c8102e', '#ffd100'], ['Nordwerk Motorsport', 90, '#9aa3a8', '#00a19c'], ['Kestrel Racing', 89, '#ff8000', '#1f2a44'], ['Albion GP', 87, '#0a2b5c', '#e10600'], ['Meridian F1 Team', 82, '#0b6b3a', '#d4af37'], ['Tanuki Racing', 78, '#ffffff', '#e4002b'], ['Brightwater GP', 76, '#0090d0', '#ffffff'], ['Atlas Motorsport', 74, '#2b2b2b', '#c0c0c0'], ['Équipe Lumière', 72, '#ff4fa3', '#003da5'], ['Sierra Grand Prix', 70, '#00205b', '#ffb81c'], ['Veloce Rosso', 68, '#7a0019', '#f2f2f2']];
const PAL = [['#d40000', '#ffffff'], ['#0033a0', '#ffcc00'], ['#111111', '#ffd100'], ['#00843d', '#ffffff'], ['#ff6a13', '#111111'], ['#5b2c83', '#ffd100'], ['#00a3e0', '#ffffff'], ['#ffd100', '#003da5'], ['#8b0000', '#c0c0c0'], ['#ffffff', '#d40000'], ['#2e7d32', '#ffeb3b'], ['#ff1493', '#000000'], ['#4a4a4a', '#ff6a13'], ['#00205b', '#ff0000'], ['#008080', '#ffffff'], ['#c0c0c0', '#0033a0'], ['#ffa500', '#00205b']];
function deptsFor(s, lvl) { const o = {}; for (const k in DEPTS[s]) o[k] = { lvl: clamp(M(lvl + gauss() * 1.1), 1, 10), build: null }; return o; }
function newTeam(L, s, name, lvl, cash, colors, owner) {
  const t = { id: nid('t'), series: s, name, owner: owner || null, c1: colors[0], c2: colors[1], cash, fans: M(Math.pow(lvl / 100, 3) * (ST(s) ? 2e6 * Math.pow(SK(s), .6) : 5e6) + 20000), prestige: lvl, depts: deptsFor(s, lvl / 10),
    cars: [], crew: [], staff: {}, sponsors: [], offers: [], strat: { agg: 'balanced', pit: 'balanced' }, books: { inc: 0, out: 0, lines: {} }, season: { pts: 0, wins: 0, t5: 0, t10: 0 }, hist: [], projects: [], capSpent: 0 };
  if (ST(s)) { t.engine = lvl >= 80 ? 'A' : lvl >= 64 ? 'B' : 'C'; t.make = pick(['Apex', 'Vanguard', 'Titan']); }
  else { t.pu = PU[clamp(Math.floor((95 - lvl) / 5), 0, PU.length - 1)].id; t.parts = { aero: 0, chassis: 0, pu: 0, rel: 0 }; }
  return t;
}
function addCar(L, t, num, charter) {
  const c = { num, charter: !!charter, driver: null, cc: null, chassis: ST(t.series) ? [1, 1, 1, 1].map(() => ({ id: nid('k'), cond: rr(.85, 1), type: 'all' })) : null, dmg: 0 };
  t.cars.push(c); return c;
}
function sign(L, t, d, car, sal, yrs) { d.team = t.id; d.car = car.num; d.sal = sal; d.yrs = yrs; car.driver = d.id; }

function makeSeries(L, s) { // builds one series: teams, cars, drivers, crew chiefs, pit crews, free agents
  const S = L[s] = { id: s, round: 0, phase: 'season', teams: [], results: [], cal: TR[s].map(x => x.id), chaseField: null, champ: null };
  if (ST(s)) {
    let num = 1; const nums = [...Array(99).keys()].map(i => i + 1).sort(() => R() - .5);
    const orgs = s === 'cup' ? CUP_ORGS : SCFG[s].orgs, off = s === 'cup' ? 0 : ({ xs: 3, trk: 7, dev: 11 })[s];
    orgs.forEach(([name, cars, lvl], i) => {
      const t = newTeam(L, s, name, lvl, M(lvl * lvl * 3800 * SK(s)), PAL[(i + off) % PAL.length]);
      for (let c = 0; c < cars; c++) addCar(L, t, nums[num++], s === 'cup');
      S.teams.push(t);
    });
  } else F1_TEAMS.forEach(([name, lvl, c1, c2]) => { const t = newTeam(L, s, name, lvl, M(lvl * lvl * 30000), [c1, c2]); addCar(L, t, 0); addCar(L, t, 0); S.teams.push(t); });
  // drivers: best orgs get best drivers
  const pool = []; const need = S.teams.reduce((n, t) => n + t.cars.length, 0), top = ST(s) ? SCFG[s].drv : 86, slope = ST(s) ? (s === 'cup' ? .55 : .5) : .9;
  for (let i = 0; i < need + (ST(s) ? 14 : 12); i++) { const d = newDriver(s, top - i * slope); if (s !== 'cup') { d.age = ri(17, 30); d.pot = clamp(d.ovr + ri(4, 22), d.ovr, 99); } pool.push(d); }
  pool.sort((a, b) => b.ovr - a.ovr);
  const slots = []; for (const t of S.teams) for (const c of t.cars) slots.push([t, c]);
  slots.sort((a, b) => b[0].prestige - a[0].prestige + rr(-8, 8));
  const used = new Set([1]);
  slots.forEach(([t, c], i) => { const d = pool[i]; sign(L, t, d, c, driverAsk(d), ri(1, 3)); if (s === 'f1') { let n; do n = ri(2, 99); while (used.has(n)); used.add(n); c.num = n; d.car = n; } });
  L.people.drivers.push(...pool);
  for (const t of S.teams) {
    const lvl = t.prestige;
    for (const c of t.cars) { const st = newStaff(s, lvl - 5, ST(s) ? 'cc' : 'eng'); st.team = t.id; st.yrs = ri(1, 3); c.cc = st.id; L.people.staff.push(st); }
    if (s === 'f1') { const td = newStaff(s, lvl - 5, 'td'); td.team = t.id; td.yrs = 2; t.staff.td = td.id; L.people.staff.push(td); }
    const roles = ST(s) ? CUP_CREW : F1_CREW;
    for (const r of roles) { const cr = newCrew(s, lvl - 8, r); cr.team = t.id; cr.yrs = ri(1, 3); t.crew.push(cr.id); L.people.crew.push(cr); }
    sponsorsInit(L, t);
  }
  for (let i = 0; i < 25; i++) L.people.crew.push(newCrew(s, rr(45, 80), pick(ST(s) ? CUP_CREW : F1_CREW)));
  for (let i = 0; i < 10; i++) L.people.staff.push(newStaff(s, rr(50, 85), ST(s) ? 'cc' : pick(['eng', 'eng', 'td'])));
  return S;
}
function create(seed) {
  setR(rng(seed || 7)); NID = 1;
  TAKEN = { dl: new Set(), al: new Set(), full: new Set() };
  const L = { namesV: 2, v: 1, season: 1, year: 2027, seed: seed || 7, slot: null, owners: {}, news: [], people: { drivers: [], crew: [], staff: [] } };
  for (const s of SERIES) makeSeries(L, s);
  L.nid = NID;
  news(L, 'Full Throttle opens: Season 1 of the Cup, National, Truck and Development series and the Formula World Championship. Owners, start your engines.');
  return L;
}
// live leagues made before the ladder existed get the new series added (they start at round 1 right away)
function ensureSeries(L) { let added = 0; for (const s of SERIES) if (!L[s]) { makeSeries(L, s); added++; news(L, `🆕 The ${SCFG[s].name} joins Full Throttle: ${TR[s].length} races, open for new teams.`, s); } return added; }
function sponsorsInit(L, t) {
  const v = teamValue(t);
  const slots = ST(t.series) ? [['primary', .55], ['secondary', .25], ['associate', .1]] : [['title', .5], ['primary', .3], ['partner', .1], ['partner', .1]];
  for (const [slot, f] of slots) t.sponsors.push({ id: nid('p'), name: pick(SPONSORS), slot, val: M(v * f / 1000) * 1000, yrs: ri(1, 3), goal: null });
}
function teamValue(t) { // what sponsors will pay this team per season
  const base = ST(t.series) ? (1.2e6 * SK(t.series) + t.fans * 6 / Math.max(1, t.cars.length) + Math.pow(t.prestige / 100, 2) * 18e6 * SK(t.series)) * Math.max(1, t.cars.length)
    : 6e6 + t.fans * 8 + Math.pow(t.prestige / 100, 2.2) * 160e6;
  const mk = 1 + .035 * ((t.depts.market || { lvl: 1 }).lvl - 1);
  return base * mk;
}
const byId = (L, kind, id) => L.people[kind].find(x => x.id === id);
const teamOf = (L, s, id) => L[s].teams.find(t => t.id === id);
function news(L, txt, s) { L.news.push({ t: Date.now(), s: s || null, season: L.season, txt }); if (L.news.length > 80) L.news = L.news.slice(-80); }

// ---------- performance ----------
const W = { // department weights by track type
  ss: { engine: .25, aero: .3, ss: .35, data: .1 }, int: { engine: .25, aero: .35, chassis: .15, data: .25 },
  short: { chassis: .45, data: .3, engine: .15, aero: .1 }, flat: { chassis: .3, aero: .25, data: .25, engine: .2 },
  road: { road: .4, chassis: .3, data: .15, engine: .15 }, street: { road: .4, chassis: .35, data: .25 } };
function carPerf(L, t, trk) {
  const s = t.series, D = t.depts;
  if (ST(s)) {
    const w = W[trk.type]; let v = 0;
    const mb = (MAKES[t.make] || { bonus: {} }).bonus;
    for (const k in w) v += w[k] * ((k === 'engine' ? (D.engine.lvl * 6 + ENGINE_TIERS[t.engine].hp * .45) : D[k].lvl * 10) + (mb[k] || 0));
    return v;
  }
  const pu = PU.find(p => p.id === t.pu), P = t.parts;
  const spd = trk.pass > .6 ? 1.25 : trk.id === 'mon' ? .6 : 1; // power sensitivity
  // factory levels pay off with diminishing returns (like real F1: the first wind tunnel and sim gains are the big ones), so a new team is a backmarker, not a lap down
  const lv = l => 10 * (1 - Math.exp(-l / 4)) / (1 - Math.exp(-2.5));
  const aero = lv(D.aero.lvl) * 7 + P.aero * 3, chas = lv(D.chassis.lvl) * 7 + P.chassis * 3, puv = pu.pow * .55 + lv(D.pu.lvl) * 3 + P.pu * 2.5;
  const td = t.staff.td ? byId(L, 'staff', t.staff.td).rat : 50;
  return (aero * .45 + chas * (trk.id === 'mon' || trk.id === 'hun' || trk.id === 'sgp' ? .35 : .22) + puv * .3 * spd) / (.45 + .22 + .3 * spd) * .92 + td * .08;
}
function drvSkill(d, trk) {
  const spec = trk.type === 'ss' ? d.ss : trk.type === 'short' ? d.short : trk.type === 'road' || trk.type === 'street' ? d.road : (d.spd + d.cons) / 2;
  return d.spd * .4 + d.craft * .15 + spec * (trk.type ? .3 : 0) + d.cons * .15 + (trk.type ? 0 : d.spd * .3);
}
function crewRating(L, t) { if (!t.crew.length) return 30; const a = t.crew.map(id => byId(L, 'crew', id)).filter(Boolean); return a.reduce((n, c) => n + c.rat, 0) / Math.max(5, a.length) * .85 + t.depts.pit.lvl * 1.5; }
function carSpons(t) { // sponsor names painted on the car: primary/title first, then the rest by value
  const sp = (t.sponsors || []).slice().sort((a, b) => ((b.launch || b.slot === 'primary' || b.slot === 'title') ? 1e12 : b.val) - ((a.launch || a.slot === 'primary' || a.slot === 'title') ? 1e12 : a.val));
  return { spon: sp[0] ? sp[0].name : t.name, sps: sp.slice(1, 6).map(x => x.name), make: t.make || null, pu: t.pu || null };
}
function entries(L, s, trk) {
  const S = L[s], out = [];
  for (const t of S.teams) for (const c of t.cars) {
    const d = byId(L, 'drivers', c.driver); if (!d) continue;
    const cc = c.cc ? byId(L, 'staff', c.cc) : null;
    const cp = carPerf(L, t, trk), dk = drvSkill(d, trk), ccr = cc ? cc.rat : 40;
    const chassisCond = ST(s) ? (c.chassis.reduce((a, k) => a + k.cond, 0) / Math.max(1, c.chassis.length)) : 1;
    const perf = cp * .55 + dk * .38 + ccr * .07 - (1 - chassisCond) * 20 - c.dmg * 6 + (t.owner ? 0 : 0);
    const rel = ST(s) ? ENGINE_TIERS[t.engine].rel + t.depts.fab.lvl * .006 + (((MAKES[t.make] || {}).bonus || {}).rel || 0) : (PU.find(p => p.id === t.pu).rel / 100) * .9 + t.depts.rel.lvl * .009 + t.parts.rel * .004;
    out.push({ tid: t.id, num: c.num, did: d.id, name: d.name, team: t.name, c1: t.c1, c2: t.c2, perf, owned: !!t.owner, cons: d.cons, craft: d.craft, agg: d.agg + (t.strat.agg === 'aggressive' ? 15 : t.strat.agg === 'conservative' ? -15 : 0),
      tire: d.tire, ss: d.ss, wet: d.wet, crew: crewRating(L, t), rel: clamp(rel, .7, .995), strat: (t.depts.strat || t.depts.data).lvl, pitPlan: t.strat.pit, charter: c.charter, human: !!t.owner, ...carSpons(t) });
  }
  // F1 newcomer rule (owner Dec 31: "3 seconds behind 22nd... no chance to pass anybody"): like real new teams buying customer
  // gearbox/suspension/data, a car far below the slowest established team only carries a quarter of that deficit.
  if (s === 'f1') { const ai = out.filter(e => !e.owned).map(e => e.perf); if (ai.length) { const fl = Math.min(...ai) - 1; for (const e of out) if (e.owned && e.perf < fl) e.perf = fl - (fl - e.perf) * .25; } }
  return out;
}

// ---------- the race ----------
// Lap-by-lap sim. Returns the result plus a compact replay (every car's lap times,
// flags, pit laps and incidents) that the 3D broadcast plays back.
function race(s, trk, E, seed, opts) {
  opts = opts || {}; const r = rng(seed); const g = () => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const cup = ST(s), base = trk.lap, N = E.length;
  let laps = opts.laps || trk.laps, ot = 0; const sched = laps;
  const spread = cup ? .014 : .04; // lap-time spread across the field (best to worst ~ this fraction)
  const pf = E.map(e => e.perf), mean = pf.reduce((a, b) => a + b, 0) / N;
  const sd = Math.sqrt(pf.reduce((a, b) => a + (b - mean) * (b - mean), 0) / N) || 1;
  const form = E.map(() => g() * (cup ? .75 : .4)); // weekend setup/form: the reason the best car doesn't win every week
  // Cup: spread by standing in the field. F1: an absolute scale like the real grid (front to back ~1.5-2% of a lap, ~1.5 s),
  // so a weak car is a few tenths off the backmarkers instead of three seconds, and setup/form swings a team a few tenths a weekend
  const pace = E.map((e, i) => cup ? base * (1 - spread * clamp((e.perf - mean) / sd + form[i], -3, 3) / 4)
    : base * (1 - clamp(.0006 * (e.perf - mean) + form[i] * .005, -.022, .025)));
  // qualifying
  const q = E.map((e, i) => ({ i, t: pace[i] * (cup ? .985 : .975) + g() * base * (cup ? .0028 : .004) * (1.3 - e.cons / 100) }));
  q.sort((a, b) => a.t - b.t);
  let grid = q.map(x => x.i);
  if (opts.order) { // grid set by the qualifying session; a car that changed drivers since qualifying starts at the rear (like the real rule)
    const key = e => e.tid + ':' + e.num, pos = {}; opts.order.forEach((k, p) => { pos[k.slice(0, k.lastIndexOf(':'))] = { p, did: k.slice(k.lastIndexOf(':') + 1) }; });
    const rank = i => { const e = E[i], o = pos[key(e)]; return !o ? 2000 + i : o.did === e.did ? o.p : 1000 + o.p; };
    grid = E.map((e, i) => i).sort((a, b) => rank(a) - rank(b));
  }
  // tire allocation (like the real series): Cup teams get a set number of sets for the race (the starting set counts);
  // F1 cars have their remaining new sets of each compound and must run two different dry compounds
  const cupSets = trk.type === 'ss' ? 6 : (trk.type === 'road' || trk.type === 'street') ? 7 : trk.len < .8 ? 9 : 10;
  const C = E.map((e, i) => ({ i, t: 0, lap: 0, tire: 0, fuel: trk.fuel || 99, out: 0, dmg: 0, led: 0, pits: 0, stops: [], comp: 'M', comp0: 'M', used: {}, sets: cupSets - 1, f1sets: { S: 2, M: 2, H: 2 }, stopsPlan: 1, pen: 0, lapT: [], best: 9e9 }));
  grid.forEach((ci, p) => { C[ci].t = p * (cup ? .12 : .25) + Math.floor(p / 2) * (cup ? .05 : .1); });
  const flags = [], ev = [], stage = [], STG = cup ? (trk.type === 'road' || trk.type === 'street' ? [Math.round(laps * .25), Math.round(laps * .5)] : [Math.round(laps * .25), Math.round(laps * .55)]) : [];
  if (!cup) { // F1 tyre strategy
    E.forEach((e, i) => { const two = trk.wear > 1.15 || (trk.wear > .95 && r() < .45); C[i].stopsPlan = two ? 2 : 1; C[i].comp = two ? 'S' : (r() < .7 ? 'M' : 'S'); C[i].comp0 = C[i].comp; C[i].used[C[i].comp] = 1; C[i].f1sets[C[i].comp]--; });
  }
  const deg = { S: .0016, M: .001, H: .0006 }, compPace = { S: -.006, M: 0, H: .005 };
  let caution = 0, cautionLaps = 0, scType = null, leader = grid[0], dog = null, dogLeft = 0, wasUnder = false;
  const pitLoss = cup ? 18 + base * .2 : 20 + base * .05; // time lost on pit road vs staying out (real-world: ~25-30 s in Cup, ~22 s in F1), plus the stop itself
  const order = () => C.filter(c => !c.out).sort((a, b) => b.lap - a.lap || a.t - b.t);
  let lastLeader = leader, leadChanges = 0;
  const pickF1 = (c, lapsLeft) => { // next compound: the two-compound rule first, then what lasts to the flag
    const life = { S: 18, M: 30, H: 42 }, k = trk.wear * 57 / laps; const ok = x => c.f1sets[x] > 0;
    let want = lapsLeft > life.M / k ? 'H' : lapsLeft > life.S / k ? 'M' : 'S';
    if (Object.keys(c.used).length < 2 && c.used[want]) want = ['H', 'M', 'S'].find(x => !c.used[x] && ok(x)) || want;
    if (!ok(want)) want = ['H', 'M', 'S'].find(x => ok(x) && (Object.keys(c.used).length >= 2 || !c.used[x])) || ['H', 'M', 'S'].find(ok) || want;
    return want; };
  const pitStop = (c, under, kind) => {
    const e = E[c.i]; const cr = e.crew; kind = kind || (cup ? 'F4' : '');
    // real Next Gen stops: 4 tires ~9-11 s (elite crews under 9.5), right side ~5.5-6.5, fuel only ~3.5-4
    let svc = cup ? 8.7 + (100 - cr) / 20 + Math.abs(g()) * .45 : 2.05 + (100 - cr) / 45 + Math.abs(g()) * .25;
    if (cup && kind === 'F2') svc = 5.0 + (100 - cr) / 30 + Math.abs(g()) * .3; else if (cup && kind === 'FO') svc = 3.2 + (100 - cr) / 50 + Math.abs(g()) * .25;
    let note = null, svc0 = svc, why = '';
    if (r() < (100 - cr) / (cup ? 520 : 900)) { const bad = r(); if (bad < .45) { svc += cup ? 3.2 + r() * 1.3 : 2.5 + r() * 1.5; note = cup ? 'the crew caught a loose wheel and hit it again' : 'slow stop, wheel gun problem'; why = cup ? 'lw' : 'wg'; } else if (bad < .75) { c.pen += cup ? (under ? 0 : 1) : 5; note = cup ? 'speeding on pit road, pass-through' : '5-second penalty, unsafe release'; } else if (cup) { svc += 1.6 + r(); note = 'fuel can slow to seat'; why = 'fc'; } }
    c.t += (under ? (cup ? pitLoss * .35 : pitLoss * .5) : pitLoss) + svc; c.fuel = trk.fuel || 99; c.saving = false; c.pits++; c.dmg = Math.max(0, c.dmg - (kind === 'FO' ? .05 : .15));
    if (cup) { if (kind === 'F4') { c.tire = 0; c.sets -= 1; } else if (kind === 'F2') { c.tire = Math.round(c.tire * .45); c.sets -= .5; } }
    else { kind = pickF1(c, laps - c.lap); c.comp = kind; c.used[kind] = 1; c.f1sets[kind] = Math.max(0, c.f1sets[kind] - 1); c.tire = 0; }
    c.stops.push(why ? [c.lap, Math.round(svc * 10) / 10, kind, Math.round(svc0 * 10) / 10, why] : [c.lap, Math.round(svc * 10) / 10, kind]); if (note) ev.push([c.lap, 'pit', [c.i], E[c.i].name + ': ' + note]);
    if (cup && c.sets <= 0 && !c._outOfSets) { c._outOfSets = 1; ev.push([c.lap, 'tires', [c.i], E[c.i].name + ' is out of fresh tires']); }
  };
  for (let L = 1; L <= laps; L++) {
    const ord = order(); leader = ord[0].i;
    // incidents
    let incident = false;
    if (!caution) {
      const pInc = cup ? (trk.caut * 6.5 / laps) * (L > laps * .85 ? 1.6 : 1) : (trk.sc * 2.2 / laps);
      if (r() < pInc && L > 1) {
        incident = true;
        const big = cup && trk.type === 'ss' && r() < .55, k = big ? 4 + Math.floor(r() * 12) : 1 + Math.floor(r() * (cup ? 3 : 2));
        const live = order(); const at = big ? Math.floor(r() * Math.min(live.length - 1, 20)) : Math.floor(Math.pow(r(), .7) * live.length);
        const inv = live.slice(at, at + k).filter(Boolean); const names = [];
        for (const c of inv) { const e = E[c.i]; const sev = r() * (1.15 - (cup && trk.type === 'ss' ? e.ss : e.craft) / 250); if (sev > .62) { c.out = L; c.why = 'Accident'; } else { c.dmg += sev; } names.push(e.name); }
        ev.push([L, big ? 'bigone' : 'crash', inv.map(c => c.i), (big ? 'THE BIG ONE! ' : 'Crash: ') + names.join(', ') + (inv.some(c => c.out) ? ' (' + inv.filter(c => c.out).map(c => E[c.i].name.split(' ').pop()).join(', ') + ' out)' : '')]);
        if (cup || r() < .65) { caution = 2; /* owner Dec 31: no caution longer than two laps */ scType = cup ? 'Y' : (k > 1 || r() < .5 ? 'SC' : 'VSC'); }
        else { scType = null; }
      }
      // stage end caution (Cup)
      if (cup && STG.includes(L - 1) && !caution) { caution = 2; scType = 'Y'; }
      // debris / spin cautions (Cup)
      if (cup && !caution && r() < trk.caut * 1.6 / laps) { caution = 2; scType = 'Y'; const c = order()[Math.floor(r() * N * .8)]; if (c) ev.push([L, 'spin', [c.i], E[c.i].name + ' spins, caution']); }
    }
    // mechanical failures
    for (const c of C) if (!c.out && r() < (cup ? .02 + (1 - E[c.i].rel) * .45 : .01 + (1 - E[c.i].rel) * .25) / laps) { c.out = L; c.why = cup ? pick2(r, ['Engine', 'Engine', 'Overheating', 'Suspension', 'Transmission']) : pick2(r, ['Power unit', 'Hydraulics', 'Gearbox', 'Power unit', 'Brakes']); ev.push([L, 'dnf', [c.i], E[c.i].name + ' out: ' + c.why.toLowerCase()]); }
    const under = caution > 0;
    if (under && !wasUnder && cup) { // lucky dog: the highest-running car one lap down at the moment of the caution gets his lap back
      const o = order(), lt = o[0].t; dog = o.find(c => c.t - lt >= base * .98) || null; dogLeft = dog ? base : 0; }
    wasUnder = under;
    flags.push(under ? scType : 'G');
    // overtime (Cup, like the real rule): a race can't finish under caution unless the caution comes out on the last lap
    // of overtime; the race is extended so there are at least two green-flag laps after the restart
    if (cup && under && L < laps && L + caution + 1 > laps && ot < 5) { laps = L + caution + 1; ot++; ev.push([L, 'overtime', [], ot === 1 ? 'Overtime! The race goes past ' + sched + ' laps for a green-white-checkered finish' : 'Overtime attempt #' + ot + '!']); }
    // pit decisions
    for (const c of C) {
      if (c.out) continue; const e = E[c.i];
      if (cup) {
        { const left = laps - L, tank = trk.fuel || 99; // owner Jan 2 2027 ("everyone pitted on the final lap at Talladega"): a car a few laps short at the end saves fuel and stretches it, nobody pits for fuel with the checkered flag in sight
          if (!c.saving && c.fuel < left && left - c.fuel <= Math.max(3, Math.round(tank * .12))) { c.saving = true; c.fuel = left + 1; } }
        const need = (c.fuel <= 1 && laps - L > c.fuel) || (c.tire > 70 / Math.max(.2, trk.wear) && !under && laps - L > 8) ;
        if (under && caution === (scType === 'Y' ? cautionStart(caution) : -1)) {}
        if (under && c._cautionPit !== cautionLaps && L < laps - 2) {
          // caution strategy: four tires, two (right sides), fuel only or stay out, with the sets left in mind
          // owner Dec 31 ("I pitted when I didn't need to"): a real crew chief's call under yellow.
          // Fuel first: if he can't make the finish on this tank he has to stop anyway, so stopping under caution is free track position.
          // Tires: only when they are actually worn for the laps that are left; leaders protect track position late; the back gambles.
          const left = laps - L, pos = order().indexOf(c), tank = trk.fuel || 99, life = 70 / Math.max(.2, trk.wear), worn = c.tire / life;
          const needFuel = c.fuel < left, windowOpen = needFuel && c.fuel < tank * .85 && left - c.fuel < tank * .95; // one stop from here gets him home
          const th = (e.pitPlan === 'tires' ? .28 : e.pitPlan === 'track' ? .6 : .42) + (pos < 5 ? .12 : pos < 12 ? .05 : -.04) + (left < 25 ? .15 : 0);
          let kind = null;
          if (needFuel && (windowOpen || c.fuel < 12)) kind = worn > .2 && c.sets >= 1 ? 'F4' : worn > .1 && c.sets >= .5 ? 'F2' : 'FO';
          else if (worn > th && left > 8 && r() < .85) kind = c.sets >= 1 && worn > th + .12 ? 'F4' : c.sets >= .5 ? 'F2' : null;
          if (kind === 'F4' && c.sets <= 2 && left > tank * 1.8 && worn < .7 && r() < .5) kind = 'F2';                     // save a set for the end
          if (kind === 'F4' && pos < 8 && left < 40 && e.pitPlan !== 'tires' && worn < .6) kind = 'F2';                    // track position late
          if (kind) pitStop(c, true, kind);
          c._cautionPit = cautionLaps;
        } else if (need && !under) pitStop(c, false, c.sets >= 1 ? 'F4' : c.sets >= .5 ? 'F2' : 'FO');
      } else {
        const life = { S: 18, M: 30, H: 42 }[c.comp] / trk.wear * laps / 57;
        if (c.stops.length < c.stopsPlan && (c.tire > life || (under && scType === 'SC' && c.tire > life * .6 && r() < .5 + e.strat * .04))) pitStop(c, under && scType !== null);
        else if (L === laps - 1 && !c.stops.length) pitStop(c, false);
      }
    }
    // lap times
    const ord2 = order(); let prevT = null, prevRaw = null;
    for (let p = 0; p < ord2.length; p++) {
      const c = ord2[p], e = E[c.i];
      let raw = pace[c.i] * (1 + c.dmg * (cup ? .012 : .02));
      raw *= 1 + (cup ? .00045 * Math.max(.2, trk.wear) : deg[c.comp] * trk.wear) * c.tire + (cup ? 0 : compPace[c.comp]);
      if (cup) { const life = 70 / Math.max(.2, trk.wear); if (c.tire > life) raw *= 1 + .0011 * Math.max(.2, trk.wear) * (c.tire - life); } // worn-out tires (no sets left) fall off hard
      raw += g() * base * (cup ? .0028 : .0035) * (1.25 - e.cons / 120);
      if (L === 1) raw += base * (cup ? .03 : .06);
      if (c.saving && !under) raw *= 1.008; // lifting early to save fuel
      if (cup && trk.type === 'ss' && p > 0 && prevT !== null && c.t - prevT < 1.2) raw -= base * .0045; // the draft
      if (under) { raw = base * (scType === 'VSC' ? 1.35 : cup ? (trk.type === 'ss' ? 2.4 : 2.3) : 1.55) + p * .001; // behind the pace car (~75-85 mph at Daytona, ~40 mph at Martinsville)
        if (c === dog && dogLeft > 0) { const d = Math.min(dogLeft, base * .45); raw -= d; dogLeft -= d; } } // the free pass drives around to the tail of the field
      let nt = c.t + raw;
      if (prevT !== null) {
        if (under) { const sp = cup ? .28 : .45; nt = Math.max(nt, prevT + sp); if (nt - prevT < base * .9 && c !== dog) nt = prevT + sp + (nt - prevT - sp) * (cup ? .12 : .45); } // the field closes up behind the pace car
        else if (nt < prevT + .18) {
          const adv = (prevRaw - raw) / base; let pp = (trk.pass || .4) * clamp(adv / .006, 0, 1.6) * (.55 + e.craft / 200) * (cup && trk.type === 'ss' ? 1.5 : 1);
          if (!cup && trk.pass > .3) pp *= 1.25; // DRS
          if (r() < pp) { if (e.agg > 70 && r() < .012 * (e.agg - 60) / 30) { c.dmg += .25; ev.push([L, 'contact', [c.i, ord2[p - 1].i], e.name + ' makes contact with ' + E[ord2[p - 1].i].name]); } }
          else nt = prevT + .18 + r() * .25;
        }
      }
      c.lapT.push(Math.round((nt - c.t) * 100)); if (!under && nt - c.t < c.best) c.best = nt - c.t;
      c.t = nt; c.lap = L; c.tire++; c.fuel--; prevT = nt; prevRaw = raw;
    }
    for (const c of C) if (c.out && c.lapT.length < L && c.out === L) c.lapT.push(-1);
    if (under) {
      caution--; if (!caution) { // restart: bunch the field (lead lap cars), lucky dog
        const o = order(), lt = o[0].t;
        if (dog && !dog.out && cup) { if (dogLeft > 0) dog.t -= dogLeft; dogLeft = 0; ev.push([L, 'luckydog', [dog.i], E[dog.i].name + ' gets the free pass back to the lead lap']); }
        // line up: lead-lap cars in order, then each lap down behind them (the replay keeps every move in the lap times)
        const o2 = order(); let k = 0, lastDown = 0; o2.forEach((c) => { const down = Math.max(0, Math.floor((c.t - lt) / (base * .98))); if (down !== lastDown) { k = 0; lastDown = down; }
          const nt = lt + k * (cup ? .22 : .35) + down * base; k++; const li = c.lapT.length - 1; let adj = nt - c.t;
          if (li >= 0 && c.lapT[li] > 0) { const minLap = base * 1.05; if (c.lapT[li] / 100 + adj < minLap) adj = minLap - c.lapT[li] / 100; c.lapT[li] += Math.round(adj * 100); c.t += adj; } else c.t = nt; });
        dog = null;
        ev.push([L, 'restart', [], cup ? 'Green flag! Restart on lap ' + (L + 1) : 'Safety car in, racing resumes']);
        cautionLaps++;
      }
    }
    if (cup && STG.includes(L)) { const o = order(); stage.push(o.slice(0, 10).map(c => c.i)); ev.push([L, 'stage', [o[0].i], E[o[0].i].name + ' wins Stage ' + stage.length]); }
    const o3 = order(); if (o3[0]) { o3[0].led++; if (o3[0].i !== lastLeader) { leadChanges++; ev.push([L, 'lead', [o3[0].i], E[o3[0].i].name + ' takes the lead']); lastLeader = o3[0].i; } }
    if (incident && !caution) {}
  }
  // penalties (F1 time) and final order
  for (const c of C) if (!cup) c.t += c.pen;
  const fin = C.slice().sort((a, b) => (b.out ? b.out : 1e6) - (a.out ? a.out : 1e6) || b.lap - a.lap || a.t - b.t);
  const lt = fin[0].t, wl = fin[0].lap;
  const res = fin.map((c, p) => ({ i: c.i, pos: p + 1, laps: c.lap, down: c.out ? null : Math.max(0, wl - c.lap + Math.floor((c.t - lt) / (base * 1.02))), gap: c.out ? null : Math.round((c.t - lt) * 1000) / 1000, led: c.led, out: c.why || null, pits: c.pits, best: c.best < 1e8 ? Math.round(c.best * 1000) / 1000 : null, start: grid.indexOf(c.i) + 1 }));
  let fl = null; if (!cup) { const ok = res.filter(x => x.best && x.pos <= 10); fl = ok.sort((a, b) => a.best - b.best)[0]; }
  return { res, grid, stage, ev, flags: flags.join(''), leadChanges, fl: fl ? fl.i : null, laps, sched, ot,
    lapT: C.map(c => c.lapT), stops: C.map(c => c.stops), comp0: cup ? null : C.map(c => c.comp0), sets: cup ? cupSets : null };
}
function pick2(r, a) { return a[Math.floor(r() * a.length)]; }
function cautionStart() { return -2; }

// ---------- points & money ----------
const CUP_PTS = p => p === 1 ? 55 : p <= 36 ? 37 - p : 1;
const F1_PTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], SPR_PTS = [8, 7, 6, 5, 4, 3, 2, 1];
const CUP_PURSE = p => M((p === 1 ? 0.7e6 : 0.36e6 * Math.pow(.94, p - 1) + 0.06e6) / 1000) * 1000;
const CHASE_SEED = [2100, 2075, 2065, 2060, 2055, 2050, 2045, 2040, 2035, 2030, 2025, 2020, 2015, 2010, 2005, 2000];

function standings(L, s) {
  const S = L[s], D = {}, T = {};
  for (const rs of S.results) for (const x of rs.res) {
    const d = D[x.did] = D[x.did] || { did: x.did, name: x.name, tid: x.tid, num: x.num, pts: 0, w: 0, t5: 0, t10: 0, led: 0, starts: 0, dnf: 0, chase: 0 };
    d.pts += x.pts; d.starts++; if (x.pos === 1) d.w++; if (x.pos <= 5) d.t5++; if (x.pos <= 10) d.t10++; d.led += x.led; if (x.out) d.dnf++; d.tid = x.tid; d.num = x.num;
    const tm = T[x.tid] = T[x.tid] || { tid: x.tid, pts: 0, w: 0 }; tm.pts += x.pts; if (x.pos === 1) tm.w++;
  }
  let drv = Object.values(D);
  if (ST(s) && S.chaseField) { // the Chase: points reset for the top N after the regular season (Cup 16, National 12, Trucks 10)
    const after = S.results.slice(SCFG[s].chaseAt);
    drv.forEach(d => { const k = S.chaseField.indexOf(d.did); if (k >= 0) { d.chase = CHASE_SEED[k] + after.reduce((n, rs) => n + (rs.res.find(x => x.did === d.did) || { pts: 0 }).pts, 0); } });
    drv.sort((a, b) => (b.chase - a.chase) || b.pts - a.pts || b.w - a.w);
  } else drv.sort((a, b) => b.pts - a.pts || b.w - a.w);
  return { drivers: drv, teams: Object.values(T).sort((a, b) => b.pts - a.pts) };
}

// ---------- qualifying (posted before every race) ----------
// Cup: round 1 for everyone, the top 10 run a final round for the pole. F1: Q1 / Q2 / Q3 knockout (6 out, 6 out, top 10 fight for pole).
function qualify(s, trk, E, seed) {
  const r = rng(seed), g = () => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const cup = ST(s), base = trk.lap, N = E.length, spread = cup ? .014 : .04;
  const pf = E.map(e => e.perf), mean = pf.reduce((a, b) => a + b, 0) / N, sd = Math.sqrt(pf.reduce((a, b) => a + (b - mean) * (b - mean), 0) / N) || 1;
  const q = E.map((e, i) => { const form = g() * (cup ? .75 : .4), pace = cup ? base * (1 - spread * clamp((e.perf - mean) / sd + form, -3, 3) / 4) : base * (1 - clamp(.0006 * (e.perf - mean) + form * .005, -.022, .025));
    return { i, t: pace * (cup ? .985 : .975) + g() * base * (cup ? .0028 : .004) * (1.3 - e.cons / 100) }; }).sort((a, b) => a.t - b.t);
  const cut2 = cup ? 10 : (N >= 20 ? N - 6 : 15), r3 = t => Math.round(t * 1000) / 1000;
  return q.map((x, p) => { const e = E[x.i], ev = base * (cup ? .0012 : .0035); // track evolution: later rounds are quicker
    const rounds = cup ? [r3(x.t + ev), p < 10 ? r3(x.t) : null] : [r3(x.t + 2 * ev), p < cut2 ? r3(x.t + ev) : null, p < 10 ? r3(x.t) : null];
    return { pos: p + 1, tid: e.tid, num: e.num, did: e.did, name: e.name, team: e.team, t: r3(x.t), q: rounds }; });
}
function ensureQual(L) {
  renameAll(L); TAKEN = takenFrom(L); if (ensureSeries(L)) TAKEN = takenFrom(L);
  for (const s of SERIES) { const S = L[s]; if (!S || S.phase !== 'season' || S.round >= S.cal.length) continue;
    if (S.qual && S.qual.round === S.round && S.qual.season === L.season) continue;
    const trk = TR[s][S.round], seed = ((L.seed || 7) * 7919 + L.season * 104729 + S.round * 977 + (ST(s) ? 1 : 2)) >>> 0;
    S.qual = { season: L.season, round: S.round, track: trk.id, name: trk.name, rows: qualify(s, trk, entries(L, s, trk), seed) }; }
}
// ---------- a race day ----------
function runRace(L, s, seed) {
  const S = L[s]; if (S.phase !== 'season') return null;
  const trk = TR[s][S.round]; setR(rng(seed));
  const E = entries(L, s, trk);
  // F1 sprint weekend: short race first
  let spr = null;
  if (s === 'f1' && trk.sprint) { spr = race(s, trk, E, seed ^ 0x5a5a, { laps: Math.round(100 / trk.km) }); }
  ensureQual(L); const Q = S.qual && S.qual.round === S.round ? S.qual : null;
  const o = race(s, trk, E, seed, Q ? { order: Q.rows.map(x => x.tid + ':' + x.num + ':' + x.did) } : {});
  const T = id => teamOf(L, s, id);
  { const pe = E[o.grid[0]], pd = byId(L, 'drivers', pe.did); if (pd) pd.career.poles = (pd.career.poles || 0) + 1; }
  const rows = o.res.map(x => { const e = E[x.i]; return { ...x, did: e.did, name: e.name, tid: e.tid, team: e.team, num: e.num, pts: 0, prize: 0 }; });
  // points
  rows.forEach(x => { x.pts = ST(s) ? CUP_PTS(x.pos) : (F1_PTS[x.pos - 1] || 0); });
  if (ST(s)) o.stage.forEach(st => st.forEach((ci, k) => { const x = rows.find(y => y.i === ci); if (x) x.pts += 10 - k; }));
  if (s === 'f1') { if (o.fl !== null) { const x = rows.find(y => y.i === o.fl); if (x) x.fl = 1; } if (spr) spr.res.forEach((y, k) => { const x = rows.find(z => z.i === y.i); if (x) { x.pts += SPR_PTS[k] || 0; x.spr = k + 1; } }); }
  // money, fans, wear
  for (const x of rows) {
    const t = T(x.tid), e = E[x.i], car = t.cars.find(c => c.num === x.num);
    if (ST(s)) { x.prize = M((CUP_PURSE(x.pos) + (e.charter ? 200000 : 0) + x.led * 2000) * SK(s)); }
    else x.prize = 0;
    book(t, 'Race purse', x.prize);
    const ex = (ST(s) ? 40 : 22) - x.pos + x.led / Math.max(1, o.laps) * 40 + (x.pos === 1 ? 25 : 0);
    t.fans = Math.max(5000, M(t.fans * (1 + ex / 60000) + ex * (ST(s) ? 150 : 600)));
    const d = byId(L, 'drivers', x.did); d.starts++; if (x.pos === 1) { d.wins++; d.career.w++; } if (x.pos <= 5) d.career.t5++; if (x.pos <= 10) d.career.t10++; d.pop = clamp(d.pop + (x.pos === 1 ? 2 : x.pos <= 5 ? .6 : 0), 1, 99);
    if (car) {
      const dmgEv = o.ev.some(v => (v[1] === 'crash' || v[1] === 'bigone') && v[2].includes(x.i));
      if (ST(s)) { const k = car.chassis[0]; if (k) { k.cond = clamp(k.cond - (x.out === 'Accident' ? rr(.4, 1) : dmgEv ? rr(.15, .4) : .012), 0, 1); }
        const rep = (x.out === 'Accident' ? 260000 : dmgEv ? 90000 : 15000) * (1 - t.depts.fab.lvl * .045) * SK(s); book(t, 'Repairs', -rep);
        car.chassis = car.chassis.filter(k => k.cond > .05); car.chassis.sort((a, b) => b.cond - a.cond); }
      else { const rep = (x.out === 'Accident' ? 1.8e6 : dmgEv ? .5e6 : 0) * (1 - t.depts.rel.lvl * .03); if (rep) { book(t, 'Repairs', -rep); t.capSpent += rep; } }
      car.dmg = 0;
    }
  }
  // per-race costs, sponsors, salaries, upkeep, builds
  for (const t of S.teams) weekly(L, t, S.cal.length);
  const rec = { round: S.round, track: trk.id, name: trk.name, res: rows.map(x => ({ pos: x.pos, num: x.num, did: x.did, name: x.name, tid: x.tid, team: x.team, laps: x.laps, down: x.down, gap: x.gap, led: x.led, out: x.out, pits: x.pits, best: x.best, start: x.start, pts: x.pts, prize: x.prize, fl: x.fl || 0, spr: x.spr || 0 })),
    leadChanges: o.leadChanges, cautions: (o.flags.match(/G(Y|SC|VSC)/g) || []).length, pole: (E[o.grid[0]] || {}).did || null, qual: Q ? Q.rows.map(x => [x.did, x.num, x.t]) : null, spr: spr ? spr.res.slice(0, 8).map(y => E[y.i].did) : null };
  const replay = { s, track: trk.id, laps: o.laps, sched: o.sched, ot: o.ot, base: trk.lap, cars: E.map(e => ({ num: e.num, name: e.name, team: e.team, c1: e.c1, c2: e.c2, did: e.did, tid: e.tid, human: e.human, spon: e.spon, sps: e.sps, make: e.make, pu: e.pu })), grid: o.grid, lapT: o.lapT, stops: o.stops, comp0: o.comp0, sets: o.sets, flags: o.flags, ev: o.ev, stage: o.stage, fin: o.res.map(x => [x.i, x.out ? 1 : 0]) };
  S.results.push(rec);
  const w = rows[0]; news(L, `🏁 ${w.name} (#${w.num} ${w.team}) wins the ${trk.name}.`, s);
  S.round++;
  if (ST(s) && SCFG[s].chase && S.round === SCFG[s].chaseAt) { const st = standings(L, s), N = SCFG[s].chase; S.chaseField = st.drivers.slice(0, N).map(d => d.did); news(L, '🏆 ' + SCFG[s].short + ' Chase field is set: ' + st.drivers.slice(0, N).map(d => d.name).join(', '), s); }
  if (S.round >= S.cal.length) seasonEnd(L, s);
  ensureQual(L);
  return { rec, replay };
}
function book(t, line, amt) { if (!amt) return; t.cash += amt; if (amt > 0) t.books.inc += amt; else t.books.out -= amt; t.books.lines[line] = (t.books.lines[line] || 0) + amt; }
function weekly(L, t, nRaces) {
  const s = t.series;
  // sponsors pay per race
  for (const sp of t.sponsors) book(t, 'Sponsors', sp.val / nRaces);
  // salaries
  for (const c of t.cars) { const d = byId(L, 'drivers', c.driver); if (d) book(t, 'Driver salaries', -d.sal / nRaces); const cc = c.cc && byId(L, 'staff', c.cc); if (cc) book(t, 'Crew chiefs & engineers', -cc.sal / nRaces); }
  if (t.staff.td) { const td = byId(L, 'staff', t.staff.td); if (td) book(t, 'Technical director', -td.sal / nRaces); }
  for (const id of t.crew) { const c = byId(L, 'crew', id); if (c) book(t, 'Pit crew', -c.sal / nRaces); }
  // operations
  if (ST(s)) { book(t, 'Travel, tires & fuel', -t.cars.length * 210000 * SK(s)); book(t, 'Engine lease', -t.cars.length * ENGINE_TIERS[t.engine].perRace * SK(s)); }
  else { const pu = PU.find(p => p.id === t.pu); book(t, 'Operations & logistics', -1.05e6); book(t, 'Power unit supply', -pu.cost / nRaces); t.capSpent += 1.05e6 + pu.cost / nRaces; book(t, 'Prize fund installment', (t.prizeFund || 40e6) / nRaces); }
  let up = 0; for (const k in t.depts) up += deptUpkeep(s, t.depts[k].lvl); book(t, 'Department upkeep', -up); if (s === 'f1') t.capSpent += up;
  // department builds and F1 projects tick
  for (const k in t.depts) { const D = t.depts[k]; if (D.build && --D.build.left <= 0) { D.lvl = Math.min(10, D.lvl + 1); D.build = null; if (t.owner) news(L, `🔧 ${t.name}: ${DEPTS[s][k].name} is now level ${D.lvl}.`, s); } }
  if (s === 'f1') for (const p of t.projects) if (--p.left <= 0) { t.parts[p.area] += p.gain * (1 + t.depts.factory.lvl * .03); p.done = true; if (t.owner) news(L, `🛠 ${t.name} bolts on the new ${p.name}.`, s); }
  if (s === 'f1') t.projects = t.projects.filter(p => !p.done);
  // pit crew academy: weekly training
  for (const id of t.crew) { const c = byId(L, 'crew', id); if (c && c.rat < 99 && R() < .05 + t.depts.pit.lvl * .02) c.rat++; }
  // drivers develop a little through the season (driver dev / simulator)
  const dd = (t.depts.driver || t.depts.sim).lvl;
  for (const c of t.cars) { const d = byId(L, 'drivers', c.driver); if (d && d.ovr < d.pot && R() < .03 + dd * .012) { d.ovr++; for (const k of ['spd', 'craft', 'cons', 'tire']) if (R() < .4) d[k] = Math.min(99, d[k] + 1); } }
  // computer owners invest
  if (!t.owner) { if (t.cash < 0) book(t, 'Owner investment', -t.cash + 1e6); aiTurn(L, t); }
}

// ---------- owner actions (humans and computer) ----------
function startDept(L, t, k) {
  const D = t.depts[k], s = t.series; if (!D) throw new Error('No such department');
  if (D.lvl >= 10) throw new Error('Already maxed'); if (D.build) throw new Error('Already upgrading');
  const cost = deptCost(s, D.lvl + 1) * (s === 'f1' ? (1 - t.depts.factory.lvl * .025) : 1);
  if (t.cash < cost) throw new Error('Not enough cash');
  book(t, 'Upgrades', -cost); if (s === 'f1') t.capSpent += cost;
  D.build = { to: D.lvl + 1, left: deptRaces(s, D.lvl + 1) }; return cost;
}
function aiTurn(L, t) {
  const s = t.series, keep = ST(s) ? 6e6 * SK(s) : 40e6;
  if (t.cash < keep) return;
  if (R() < .25) {
    const W2 = ST(s) ? ['engine', 'aero', 'chassis', 'data', 'pit', 'ss', 'road', 'fab'] : ['aero', 'aero', 'chassis', 'pu', 'rel', 'pit', 'strat', 'factory'];
    const k = W2.filter(k => !t.depts[k].build && t.depts[k].lvl < 10).sort((a, b) => t.depts[a].lvl - t.depts[b].lvl)[0];
    if (k) { try { startDept(L, t, k); } catch (e) { } }
  }
  if (s === 'f1' && t.projects.length < 2 && R() < .35 && t.capSpent < COST_CAP * .85) { const p = pick(F1_PROJECTS); try { startProject(L, t, p.id); } catch (e) { } }
}
function atr(L, t) { const st = standings(L, 'f1').teams; const i = st.findIndex(x => x.tid === t.id); const n = L.f1.teams.length; return i < 0 ? 1.15 : .7 + (i / Math.max(1, n - 1)) * .45; }
function startProject(L, t, pid) {
  const p = F1_PROJECTS.find(x => x.id === pid); if (!p) throw new Error('No such project');
  if (t.projects.some(x => x.id === pid)) throw new Error('Already in development');
  if (t.projects.length >= 3) throw new Error('Wind tunnel booked: 3 projects at a time');
  const cost = p.cost * (1 - t.depts.factory.lvl * .03); if (t.cash < cost) throw new Error('Not enough cash');
  if (t.capSpent + cost > COST_CAP) throw new Error('That would break the cost cap');
  const a = atr(L, t); book(t, 'Development', -cost); t.capSpent += cost;
  t.projects.push({ id: p.id, name: p.name, area: p.area, gain: p.gain * (2 - a) * .9, left: Math.max(1, Math.round(p.races * a)) });
  return cost;
}

// human action dispatcher (edge function calls this with the signed-in owner)
function act(L, uid, a) { NID = Math.max(NID, L.nid || 1); renameAll(L); TAKEN = takenFrom(L); try { return act0(L, uid, a); } finally { L.nid = NID; } }
function act0(L, uid, a) {
  ensureQual(L);
  const O = L.owners[uid]; if (!O && a.kind !== 'join') throw new Error('Create a team first');
  const s = a.s; const S = s && L[s]; const t = S && O && O.teams[s] ? teamOf(L, s, O.teams[s]) : null;
  const need = () => { if (!t) throw new Error('You have no ' + (SCFG[s] || SCFG.cup).short + ' team yet'); return t; };
  switch (a.kind) {
    case 'join': { L.owners[uid] = L.owners[uid] || { name: String(a.name || 'Owner').slice(0, 24), teams: {} }; return { ok: 1 }; }
    case 'create': {
      if (!O) throw new Error('Join first'); if (O.teams[s]) throw new Error('You already own a team in this series');
      const name = String(a.team || '').trim().slice(0, 32); if (name.length < 3) throw new Error('Team name too short');
      if (S.teams.some(x => x.name.toLowerCase() === name.toLowerCase())) throw new Error('That name is taken');
      if (!S) throw new Error('No such series'); const tm = newTeam(L, s, name, 40, SCFG[s].launch, [a.c1 || '#d40000', a.c2 || '#ffffff'], uid);
      for (const k in tm.depts) tm.depts[k].lvl = ST(s) ? 2 : 2; tm.fans = ST(s) ? M(15000 * Math.sqrt(SK(s))) : 60000; tm.prestige = 30;
      if (ST(s)) { tm.engine = 'C'; tm.make = MAKES[a.make] ? a.make : 'Apex'; let n = clamp(parseInt(a.num) || 0, 0, 99); const taken = new Set(S.teams.flatMap(x => x.cars.map(c => c.num))); while (!n || taken.has(n)) n = ri(1, 99); const car = addCar(L, tm, n, false); car.chassis = [{ id: nid('k'), cond: 1, type: 'all' }, { id: nid('k'), cond: 1, type: 'all' }]; }
      else { const pu = PU.find(x => x.id === a.pu); if (pu && pu.pow >= 86) throw new Error(pu.name + ' only supplies proven teams. Pick another engine maker; you can switch between seasons once your prestige reaches 60.'); tm.pu = pu ? pu.id : 'atlas'; tm.prizeFund = 35e6; addCar(L, tm, 0); addCar(L, tm, 0); const used = new Set(S.teams.flatMap(x => x.cars.map(c => c.num))); const want = [parseInt(a.num) || 0, parseInt(a.num2) || 0];
        if (want[0] && want[0] === want[1]) throw new Error('Pick two different numbers'); for (const w of want) { if (w && (w < 2 || w > 99)) throw new Error('F1 numbers run 2 to 99 (#1 belongs to the champion)'); if (w && used.has(w)) throw new Error('#' + w + ' is already taken'); }
        tm.cars.forEach((c, k) => { let n = want[k]; if (!n || used.has(n)) do n = ri(2, 99); while (used.has(n)); used.add(n); c.num = n; }); }
      // the $100M sponsor that starts every new team
      tm.sponsors = [{ id: nid('p'), name: a.sponsor ? String(a.sponsor).slice(0, 28) : pick(SPONSORS), slot: ST(s) ? 'primary' : 'title', val: 0, yrs: 1, goal: null, launch: 1 }];
      book(tm, 'Launch sponsor', 0);
      // starter crew (walk-ons) and a rookie-level driver so the car can race; owner upgrades from here
      for (const r of (ST(s) ? CUP_CREW : F1_CREW)) { const c = newCrew(s, 48, r); c.team = tm.id; c.yrs = 1; tm.crew.push(c.id); L.people.crew.push(c); }
      for (const car of tm.cars) { const st = newStaff(s, 52, ST(s) ? 'cc' : 'eng'); st.team = tm.id; st.yrs = 1; car.cc = st.id; L.people.staff.push(st);
        const d = newDriver(s, ST(s) ? SCFG[s].drv - 23 : 64); d.age = ri(19, 24); sign(L, tm, d, car, driverAsk(d), 1); L.people.drivers.push(d); }
      if (s === 'f1') { const td = newStaff(s, 55, 'td'); td.team = tm.id; td.yrs = 1; tm.staff.td = td.id; L.people.staff.push(td); }
      S.teams.push(tm); O.teams[s] = tm.id; offers(L, tm);
      news(L, `🚀 New team: ${name} enters the ${SCFG[s].name} with a ${money(SCFG[s].launch)} launch sponsor.`, s);
      return { ok: 1, team: tm.id };
    }
    case 'dept': return { ok: 1, cost: startDept(L, need(), a.k) };
    case 'project': return { ok: 1, cost: startProject(L, need(), a.p) };
    case 'engine': { need(); if (s !== 'cup' || !ENGINE_TIERS[a.tier]) throw new Error('Bad engine tier'); const need2 = { C: 0, B: 45, A: 70 }[a.tier]; if (t.prestige < need2) throw new Error('Engine builders want proven teams: prestige ' + need2 + ' needed'); t.engine = a.tier; return { ok: 1 }; }
    case 'make': { need(); if (s !== 'cup' || !MAKES[a.make]) throw new Error('Pick Apex, Vanguard or Titan'); if (S.round > 0 && S.phase === 'season') throw new Error('Manufacturer deals change only between seasons'); t.make = a.make; news(L, `🏭 ${t.name} signs with ${a.make}.`, s); return { ok: 1 }; }
    case 'pu': { need(); const p = PU.find(x => x.id === a.pu); if (s !== 'f1' || !p) throw new Error('Bad supplier'); if (S.round > 0 && S.phase === 'season') throw new Error('Supplier deals change only between seasons'); if (p.pow >= 86 && t.prestige < 60) throw new Error(p.name + ' only supplies proven teams (prestige 60)'); t.pu = p.id; return { ok: 1 }; }
    case 'chassis': { need(); if (!ST(s)) throw new Error('Formula cars have no chassis fleet'); const car = t.cars.find(c => c.num === a.num) || t.cars[0]; const cost = M(420000 * (1 - t.depts.fab.lvl * .04) * SK(s)); if (t.cash < cost) throw new Error('Not enough cash'); if (car.chassis.length >= 6) throw new Error('Six chassis is the limit per car'); book(t, 'New chassis', -cost); car.chassis.push({ id: nid('k'), cond: 1, type: 'all' }); car.chassis.sort((x, y) => y.cond - x.cond); return { ok: 1, cost }; }
    case 'addcar': { need(); if (!ST(s)) throw new Error('Formula teams run two cars'); if (t.cars.length >= 4) throw new Error('Four cars is the limit'); const cost = M(2.5e6 * SK(s)); if (t.cash < cost) throw new Error('Need ' + money(cost) + ' to start a new car'); book(t, 'New car program', -cost); const taken = new Set(S.teams.flatMap(x => x.cars.map(c => c.num))); let n = clamp(parseInt(a.num) || 0, 0, 99); while (!n || taken.has(n)) n = ri(1, 99); const car = addCar(L, t, n, false); car.chassis = [{ id: nid('k'), cond: 1, type: 'all' }, { id: nid('k'), cond: 1, type: 'all' }]; return { ok: 1, num: n }; }
    case 'charter': { need(); if (s !== 'cup') throw new Error('Cup only'); const car = t.cars.find(c => c.num === a.num && !c.charter); if (!car) throw new Error('Pick an open car'); const seller = S.teams.filter(x => !x.owner && x.cars.some(c => c.charter) && x.cash < 25e6).sort((x, y) => x.prestige - y.prestige)[0]; const price = 38e6 + (seller ? 0 : 8e6); if (t.cash < price) throw new Error('Charters cost $' + (price / 1e6) + 'M'); book(t, 'Charter purchase', -price); car.charter = true; if (seller) { const sc = seller.cars.find(c => c.charter); sc.charter = false; book(seller, 'Charter sale', price); } news(L, `📜 ${t.name} buys a charter for the #${car.num}${seller ? ' from ' + seller.name : ''} ($${price / 1e6}M).`, s); return { ok: 1 }; }
    case 'hire': { // driver
      need(); const d = byId(L, 'drivers', a.id); if (!d || d.series !== s) throw new Error('No such driver');
      const car = t.cars.find(c => c.num === a.num) || t.cars[0]; let cost = 0;
      if (d.team && d.team !== t.id) { const ot = teamOf(L, s, d.team); cost = M(d.sal * Math.max(1, d.yrs) * .6); if (ot && ot.owner) throw new Error('That driver is signed by another owner'); if (t.cash < cost) throw new Error('Buyout costs ' + money(cost)); book(t, 'Driver buyout', -cost); if (ot) { book(ot, 'Driver buyout', cost); const oc = ot.cars.find(c => c.driver === d.id); if (oc) { const rep = L.people.drivers.filter(x => !x.team && x.series === s).sort((a, b) => b.ovr - a.ovr)[0]; if (rep) sign(L, ot, rep, oc, driverAsk(rep), 1); else oc.driver = null; } } }
      const sal = Math.max(driverAsk(d), parseInt(a.sal) || 0), yrs = clamp(parseInt(a.yrs) || 2, 1, 4);
      if (ST(s) && d.ovr >= 80 && t.prestige < 50 && !(parseInt(a.sal) > driverAsk(d) * 1.4)) throw new Error(d.name + ' wants a winning ride: pay 40% over asking or raise your prestige');
      const old = byId(L, 'drivers', car.driver); if (old) { old.team = null; old.car = null; }
      sign(L, t, d, car, sal, yrs); news(L, `✍️ ${t.name} signs ${d.name} to drive the #${car.num} (${yrs} yr, ${money(sal)}/yr).`, s); return { ok: 1, cost };
    }
    case 'crew': { need(); const c = byId(L, 'crew', a.id); if (!c || c.series !== s || c.team) throw new Error('Not available'); if (t.crew.length >= (ST(s) ? 5 * t.cars.length + 2 : 7)) throw new Error('Crew is full: release someone first'); c.team = t.id; c.yrs = 2; t.crew.push(c.id); return { ok: 1 }; }
    case 'crewcut': { need(); const i = t.crew.indexOf(a.id); if (i < 0) throw new Error('Not on your crew'); const c = byId(L, 'crew', a.id); c.team = null; t.crew.splice(i, 1); book(t, 'Severance', -M(c.sal * .25)); return { ok: 1 }; }
    case 'staff': { need(); const st = byId(L, 'staff', a.id); if (!st || st.series !== s || st.team) throw new Error('Not available'); if (st.role === 'td') { const o = t.staff.td && byId(L, 'staff', t.staff.td); if (o) o.team = null; t.staff.td = st.id; } else { const car = t.cars.find(c => c.num === a.num) || t.cars[0]; const o = car.cc && byId(L, 'staff', car.cc); if (o) o.team = null; car.cc = st.id; } st.team = t.id; st.yrs = 2; return { ok: 1 }; }
    case 'sponsor': { need(); const i = t.offers.findIndex(o => o.id === a.id); if (i < 0) throw new Error('Offer expired'); const o = t.offers[i]; const cap = ST(s) ? 3 + t.cars.length * 2 : 8; if (t.sponsors.length >= cap) throw new Error('No free sponsor space on the car'); t.sponsors.push(o); t.offers.splice(i, 1); news(L, `🤝 ${o.name} signs on with ${t.name} (${money(o.val)}/season).`, s); return { ok: 1 }; }
    case 'strat': { need(); if (a.agg) t.strat.agg = ['aggressive', 'balanced', 'conservative'].includes(a.agg) ? a.agg : 'balanced'; if (a.pit) t.strat.pit = ['tires', 'balanced', 'track'].includes(a.pit) ? a.pit : 'balanced'; return { ok: 1 }; }
    case 'number': { need(); const car = t.cars.find(c => c.num === parseInt(a.num)); if (!car) throw new Error('No such car'); const n = parseInt(a.to); const lo = s === 'f1' ? 2 : 0; if (!(n >= lo && n <= 99)) throw new Error(s === 'f1' ? 'F1 numbers run 2 to 99' : 'Numbers run 0 to 99'); if (S.teams.some(x => x.cars.some(c => c.num === n))) throw new Error('#' + n + ' is already taken'); const d = byId(L, 'drivers', car.driver); car.num = n; if (d) d.car = n; news(L, `🔢 ${t.name} switches the #${a.num} to #${n}.`, s); return { ok: 1 }; }
    case 'colors': { need(); if (/^#[0-9a-f]{6}$/i.test(a.c1)) t.c1 = a.c1; if (/^#[0-9a-f]{6}$/i.test(a.c2)) t.c2 = a.c2; return { ok: 1 }; }
    default: throw new Error('Unknown action');
  }
}
function money(n) { const a = Math.abs(n); return (n < 0 ? '-' : '') + '$' + (a >= 1e6 ? (a / 1e6).toFixed(a >= 1e8 ? 0 : 1) + 'M' : a >= 1e3 ? Math.round(a / 1e3) + 'k' : M(a)); }

// sponsor offers: better results and more fans = bigger offers
function offers(L, t) {
  const v = teamValue(t), n = ri(2, 4); t.offers = t.offers.filter(o => o.exp > L.slotN);
  for (let i = 0; i < n; i++) {
    const slot = ST(t.series) ? pick(['primary', 'secondary', 'associate', 'associate']) : pick(['primary', 'partner', 'partner', 'title']);
    const f = { title: .45, primary: .3, secondary: .15, associate: .05, partner: .08 }[slot] * rr(.7, 1.3);
    const goal = R() < .4 ? pick([['top20', 'Finish top 20 in points', .25], ['win', 'Win a race', .5], ['top10', 'Finish top 10 in points', .4], ['chase', 'Make the Chase', .35]].filter(x => (ST(t.series) && SCFG[t.series].chase) || x[0] !== 'chase')) : null;
    t.offers.push({ id: nid('o'), name: pick(SPONSORS), slot, val: M(v * f / 1000) * 1000, yrs: ri(1, 3), goal: goal ? { k: goal[0], txt: goal[1], bonus: M(v * f * goal[2] / 1000) * 1000 } : null, exp: (L.slotN || 0) + 6 });
  }
}

// ---------- season end / offseason ----------
function seasonEnd(L, s) {
  const S = L[s], st = standings(L, s); S.phase = 'off';
  const champ = st.drivers[0]; S.champ = champ ? { did: champ.did, name: champ.name, tid: champ.tid } : null;
  if (champ) { const d = byId(L, 'drivers', champ.did); d.titles++; news(L, `🏆 ${champ.name} is the ${L.year} ${SCFG[s].name} champion!`, s); }
  // F1 constructors prize fund for next season + prestige
  const n = st.teams.length;
  st.teams.forEach((x, i) => { const t = teamOf(L, s, x.tid); if (!t) return; if (s === 'f1') t.prizeFund = M((150e6 - i * (110e6 / Math.max(1, n - 1))) ); t.prestige = clamp(M(t.prestige * .7 + (100 - i * (100 / n)) * .3), 10, 100);
    t.hist.push({ season: L.season, year: L.year, pos: i + 1, pts: x.pts, w: x.w }); });
  // sponsor goals
  for (const t of S.teams) for (const sp of t.sponsors) if (sp.goal) { const di = st.drivers.findIndex(d => d.tid === t.id); const w = st.drivers.filter(d => d.tid === t.id).reduce((a, d) => a + d.w, 0);
    const ok = { top20: di >= 0 && di < 20, top10: di >= 0 && di < 10, win: w > 0, chase: S.chaseField && S.chaseField.some(id => byId(L, 'drivers', id).team === t.id) }[sp.goal.k]; if (ok) { book(t, 'Sponsor bonuses', sp.goal.bonus); } }
}
function offseason(L) {
  // both series finished -> new season for both
  L.season++; L.year++;
  for (const s of SERIES) {
    const S = L[s]; if (!S) continue;
    for (const t of S.teams) {
      t.sponsors.forEach(sp => sp.yrs--); const gone = t.sponsors.filter(sp => sp.yrs <= 0); t.sponsors = t.sponsors.filter(sp => sp.yrs > 0);
      if (!t.owner) { while (t.sponsors.length < (ST(s) ? 3 : 4)) { const v = teamValue(t); t.sponsors.push({ id: nid('p'), name: pick(SPONSORS), slot: 'primary', val: M(v * rr(.15, .35) / 1000) * 1000, yrs: ri(1, 3), goal: null }); } }
      offers(L, t); t.books = { inc: 0, out: 0, lines: {} }; t.capSpent = 0; t.season = { pts: 0, wins: 0, t5: 0, t10: 0 };
      if (ST(s)) for (const c of t.cars) { c.chassis.forEach(k => k.cond = Math.min(1, k.cond + .25)); }
      // pit crew academy graduates
      const lvl = t.depts.pit.lvl; if (R() < .35 + lvl * .06) { const c = newCrew(s, 45 + lvl * 4.5, pick(ST(s) ? CUP_CREW : F1_CREW)); L.people.crew.push(c); if (t.owner) { c.team = t.id; c.yrs = 2; t.crew.push(c.id); news(L, `🎓 ${t.name}'s pit crew academy graduates ${c.name} (${c.role}, ${c.rat}).`, s); } }
      for (const id of t.crew) { const c = byId(L, 'crew', id); if (c) c.rat = clamp(c.rat + ri(0, 2 + Math.floor(lvl / 3)) - (c.age > 36 ? 2 : 0), 20, 99); }
    }
    // drivers age, develop, retire; contracts run out
    for (const d of L.people.drivers.filter(x => x.series === s)) {
      d.age++; d.yrs = Math.max(0, d.yrs - 1); d.wins = 0; d.starts = 0;
      if (d.age < 28) d.ovr = Math.min(d.pot, d.ovr + ri(0, 4)); else if (d.age > 36) d.ovr = Math.max(20, d.ovr - ri(0, 3));
      if (d.age > 44 || (d.age > 38 && R() < .25)) { d.retired = true; const t = d.team && teamOf(L, s, d.team); if (t) { const c = t.cars.find(c => c.driver === d.id); if (c) c.driver = null; } d.team = null; }
      if (d.yrs <= 0 && d.team) { const t = teamOf(L, s, d.team); if (t && !t.owner && R() < .7) { d.yrs = ri(1, 3); d.sal = driverAsk(d); } else if (t && t.owner) { d.yrs = 1; } else { const c = t && t.cars.find(c => c.driver === d.id); if (c) c.driver = null; d.team = null; } }
    }
    L.people.drivers = L.people.drivers.filter(d => !d.retired || d.titles);
    for (let i = 0; i < (ST(s) ? 10 : 6); i++) { const d = newDriver(s, ST(s) ? rr(SCFG[s].drv - 30, SCFG[s].drv - 6) : rr(58, 80)); d.age = ri(18, 22); d.pot = clamp(d.ovr + ri(8, 25), d.ovr, 99); L.people.drivers.push(d); }
    // empty seats: computer teams sign the best free drivers
    for (const t of S.teams) for (const c of t.cars) if (!c.driver) { const d = L.people.drivers.filter(x => x.series === s && !x.team && !x.retired).sort((a, b) => b.ovr - a.ovr)[t.owner ? L.people.drivers.length : 0] || null; if (d && !t.owner) sign(L, t, d, c, driverAsk(d), ri(1, 3)); }
    S.round = 0; S.phase = 'season'; S.results = []; S.chaseField = null; S.champ = null;
  }
  news(L, `🟢 Season ${L.season} (${L.year}) begins.`);
}
// one slot: run the next race in both series (if their season is live); when both are done, offseason
function step(L, seed) { NID = Math.max(NID, L.nid || 1); setR(rng(seed ^ 0x9e37)); renameAll(L); TAKEN = takenFrom(L); try { return step0(L, seed); } finally { L.nid = NID; } }
function step0(L, seed) {
  ensureQual(L);
  L.slotN = (L.slotN || 0) + 1; const out = {};
  ensureSeries(L);
  SERIES.forEach((s, k) => { if (L[s].phase === 'season') out[s] = runRace(L, s, (seed + k + 1) >>> 0); });
  if (SERIES.every(s => L[s].phase === 'off') && !SERIES.some(s => out[s])) offseason(L);
  else if (L.slotN % 3 === 0) for (const s of SERIES) for (const t of L[s].teams) if (t.owner) offers(L, t);
  return out;
}
// public view of the league for the site (no secrets in here anyway)
function view(L) {
  const P = { season: L.season, year: L.year, slotN: L.slotN || 0, news: L.news.slice(-30), owners: Object.fromEntries(Object.entries(L.owners).map(([k, o]) => [k, { name: o.name, teams: o.teams }])) };
  for (const s of SERIES) { const S = L[s]; if (!S) continue; P[s] = { round: S.round, phase: S.phase, cal: S.cal, champ: S.champ, chaseField: S.chaseField, qual: S.qual && S.qual.round === S.round ? S.qual : null, standings: standings(L, s), results: S.results.map(r => ({ round: r.round, track: r.track, name: r.name, pole: r.pole, qual: r.qual, win: r.res[0] && { name: r.res[0].name, num: r.res[0].num, team: r.res[0].team }, leadChanges: r.leadChanges, cautions: r.cautions })),
    teams: S.teams.map(t => ({ id: t.id, name: t.name, owner: t.owner, c1: t.c1, c2: t.c2, fans: t.fans, prestige: t.prestige, cars: t.cars.map(c => ({ num: c.num, charter: c.charter, driver: c.driver })), make: t.make, engine: t.engine, pu: t.pu, hist: t.hist, ...carSpons(t) })) }; }
  return P;
}

// private detail for one owner's team (finances, people, garage)
function teamDetail(L, s, t) {
  const P = L.people, dr = id => P.drivers.find(x => x.id === id), st = id => P.staff.find(x => x.id === id), cr = id => P.crew.find(x => x.id === id);
  const D = {}; for (const k in t.depts) { const d = t.depts[k]; D[k] = { lvl: d.lvl, build: d.build, name: DEPTS[s][k].name, desc: DEPTS[s][k].desc, next: d.lvl < 10 ? deptCost(s, d.lvl + 1) * (s === 'f1' ? (1 - t.depts.factory.lvl * .025) : 1) : null, races: d.lvl < 10 ? deptRaces(s, d.lvl + 1) : null, upkeep: deptUpkeep(s, d.lvl) }; }
  return { id: t.id, series: s, name: t.name, c1: t.c1, c2: t.c2, cash: t.cash, fans: t.fans, prestige: t.prestige, value: teamValue(t), engine: t.engine, make: t.make, pu: t.pu, parts: t.parts, projects: t.projects, capSpent: t.capSpent, prizeFund: t.prizeFund,
    depts: D, strat: t.strat, books: t.books, sponsors: t.sponsors, offers: t.offers, hist: t.hist, crewRating: crewRating(L, t),
    cars: t.cars.map(c => ({ num: c.num, charter: c.charter, chassis: c.chassis, driver: dr(c.driver) || null, cc: c.cc ? st(c.cc) : null })),
    td: t.staff.td ? st(t.staff.td) : null, crew: t.crew.map(cr).filter(Boolean) };
}
function marketView(L, s) {
  const P = L.people, tn = id => { const t = L[s].teams.find(x => x.id === id); return t ? t.name : null; };
  const drivers = P.drivers.filter(d => d.series === s && !d.retired).sort((a, b) => b.ovr - a.ovr).map(d => ({ ...d, teamName: tn(d.team), ask: driverAsk(d) }));
  const crew = P.crew.filter(c => c.series === s && !c.team).sort((a, b) => b.rat - a.rat).slice(0, 60);
  const staff = P.staff.filter(c => c.series === s && !c.team).sort((a, b) => b.rat - a.rat).slice(0, 30);
  return { drivers, crew, staff };
}
const API = { SERIES, SCFG, ST, ensureSeries, ensureQual, qualify, carSpons, create, step, act, view, standings, race, entries, carPerf, money, teamValue, deptCost, deptRaces, deptUpkeep, DEPTS, F1_PROJECTS, PU, MAKES, ENGINE_TIERS, COST_CAP, CUP_CREW, F1_CREW, driverAsk, atr, TR, offers, rng, teamDetail, marketView };
if (typeof module !== 'undefined') module.exports = API; else root.FT = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);

'use strict';
/* The Program: Basketball — separate state/engine from football. Original code/names. */
(function(root){
const FIRST=['Jalen','Marcus','Trey','Devon','Isaiah','Malik','Jordan','Chris','Andre','Tyler','Caleb','Noah','Elijah','Zion','Kaden','Bryson','Amari','Darius','Kyler','Landon','Cole','Drew','Mateo','Quincy','Easton','Zeke','Jabari','Lamar','Braxton','Tristan'];
const LAST=['Harris','Coleman','Reed','Grant','McCoy','Parker','Sanders','Williams','Foster','Branch','Simmons','Cobb','Gaines','Newton','Battle','Jenkins','Wiggins','Ellis','Lyons','Webb','Shaw','King','Brooks','Hayes','Price','Ross','Bell','Ford','Ward','Stone'];
const POS=['PG','SG','SF','PF','C'];
function hash(s){let h=2166136261;for(let i=0;i<String(s).length;i++){h^=String(s).charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed){let a=hash(seed)||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;

/* Basketball prestige — NOT football stars. 6=blue-blood elite, 1=true bottom. */
const BB6=new Set(['North Carolina','Kentucky','Duke','Kansas','UConn','UCLA']);
const BB5=new Set(['Arizona','Michigan State','Indiana','Louisville','Villanova','Purdue','Houston','Baylor','Florida','Tennessee','Alabama','Auburn','Illinois','Iowa State','Michigan','Ohio State','Virginia','Arkansas']);
const BB4=new Set(['Texas','Oklahoma State','Kansas State','Iowa','Texas Tech','Oregon','USC','Notre Dame','LSU','Memphis','San Diego State','BYU','Cincinnati','West Virginia','Utah','Colorado','Miami','Florida State','NC State','Wake Forest','Pittsburgh','Georgia Tech','Clemson','South Carolina','Missouri','Texas A&M','Mississippi State','Ole Miss','Vanderbilt','Minnesota','Nebraska','Northwestern','Rutgers','Stanford','California','Washington','TCU','SMU','New Mexico','UNLV','Nevada','Utah State','Boise State','Dayton','Butler','Georgetown','Syracuse','Wisconsin','Maryland','Xavier','Creighton','Marquette','Gonzaga','Saint Mary\'s','VCU','Temple','Saint Louis','Loyola Chicago']);
const BB3=new Set(['Oklahoma','Georgia','Penn State','Virginia Tech','Boston College','Davidson','Richmond','Princeton','Yale','Harvard','Penn','Wofford','Furman','Chattanooga','Northern Iowa','Illinois State','Stephen F. Austin','Murray State','Belmont','Drake','Bradley','Ohio','Toledo','Akron','Kent State','Buffalo','New Mexico State','Grand Canyon','Liberty','Winthrop','Vermont','Yale','Colgate','Bucknell','Lehigh','Holy Cross','Lafayette','Army','Navy','Air Force','North Dakota State','South Dakota State','Montana','Weber State','UC Davis','UC Irvine','Hawaii','Tulane','South Florida','North Texas','UAB','Western Kentucky','Middle Tennessee','Louisiana Tech','Marshall','Old Dominion','James Madison','Appalachian State','Coastal Carolina','Georgia State','Texas State','Louisiana','Troy','South Alabama','Georgia Southern','East Carolina','Charlotte','Florida Atlantic','UTSA','Rice','Tulsa','Wyoming','Colorado State','Fresno State','San Jose State','Washington State','Oregon State','Arizona State','Utah Valley','Abilene Christian','Tarleton State','Samford','East Tennessee State','UNC Greensboro','William & Mary','Towson','Hofstra','Northeastern','Stony Brook','Monmouth','Drexel','Elon','North Carolina A&T','Howard','Norfolk State','Morgan State','Jackson State','Grambling State','Southern','Prairie View A&M','Texas Southern','Alcorn State','Florida A&M','Bethune-Cookman','South Carolina State','North Carolina Central','Tennessee State','Morehead State','Eastern Kentucky','Austin Peay','SIU','Southern Illinois','Indiana State','Valparaiso','Milwaukee','Wright State','Oakland','Northern Kentucky','Youngstown State','Robert Morris','Duquesne','St. Bonaventure','Rhode Island','Fordham','George Mason','George Washington','La Salle','Saint Joseph\'s']);
const BB1=new Set(['Chicago State','Mississippi Valley State','Delaware State','Alabama A&M','Arkansas-Pine Bluff','Houston Christian','Incarnate Word','East Texas A&M','Lindenwood','Mercyhurst','Stonehill','New Haven','West Florida','Stetson','Marist','Wagner','Central Connecticut','Charleston Southern','Presbyterian','Campbell','Bryant','LIU','Sacred Heart','Merrimack','The Citadel','VMI','Western Illinois','Tennessee Tech','FIU','UTEP','UMass']);
const BB2=new Set(['UCF','East Carolina','Coastal Carolina','Jacksonville State','Louisiana','San Jose State','Georgia State','Delaware','Kent State','Bowling Green','Sam Houston','Kennesaw State','Ball State','Miami (OH)','South Alabama','Sacramento State','Florida Atlantic','Akron','Texas State','Marshall','Louisiana Tech','Middle Tennessee','Central Michigan','Old Dominion','Charlotte','Nevada','Louisiana-Monroe','Utah State','FIU','UAB','Rice','Tulsa','Eastern Michigan','Buffalo','Western Michigan','UMass','UTEP','NIU','Troy','Missouri State']);
function basketballStars(school,division){
 if(BB6.has(school))return 6; if(BB5.has(school))return 5; if(BB4.has(school))return 4;
 if(BB1.has(school))return 1; if(BB2.has(school))return 2; if(BB3.has(school))return 3;
 return division==='FBS'?3:2;
}

function playerName(r){return FIRST[Math.floor(r()*FIRST.length)]+' '+LAST[Math.floor(r()*LAST.length)]}
function makePlayer(r,team,slot,season){
 const pos=POS[slot%5], base=57+team.stars*3.2+(slot<5?6:slot<10?1:-5), ovr=Math.round(clamp(base+(r()*14-7),45,94));
 return {id:team.id+'-'+season+'-'+slot+'-'+Math.floor(r()*1e9),name:playerName(r),pos,yr:1+Math.floor(r()*4),ovr,pot:clamp(ovr+Math.floor(r()*12),ovr,97),
 shoot:clamp(ovr+Math.round(r()*12-6),40,97),def:clamp(ovr+Math.round(r()*12-6),40,97),reb:clamp(ovr+Math.round(r()*14-7)+(pos==='C'||pos==='PF'?6:-4),40,97),
 pass:clamp(ovr+Math.round(r()*12-6)+(pos==='PG'?7:0),40,97),stats:{gp:0,pts:0,reb:0,ast:0,stl:0,blk:0}};
}
function createLeague(schools,mySchool,season=1){
 const teams=schools.map((s,i)=>{const bs=basketballStars(s.school,s.division);return{id:i,school:s.school,nickname:s.nickname,conf:s.conference,division:s.division,state:s.state,colors:s.colors||['#123','#fc3'],stars:bs,prestige:bs,w:0,l:0,cw:0,cl:0,pf:0,pa:0,cash:2+bs*2,nil:bs*.7,roster:[]}});
 teams.forEach(t=>{const r=rng('bb'+season+t.school);for(let i=0;i<13;i++)t.roster.push(makePlayer(r,t,i,season));t.roster.sort((a,b)=>b.ovr-a.ovr)});
 const L={version:1,season,round:0,phase:'regular',my:(function(){const t=teams.find(t=>t.school===mySchool);if(!t)throw new Error('Unknown school: '+mySchool);return t.id})(),confirmedPick:true,mySchool,teams,results:[],box:null,champion:null,bracket:[],actions:3,plan:{pace:'Fast',defense:'Man'},news:['Season '+season+' tips off. Build it the right way.']};
 L.recruits=makeRecruits(L); return L;
}
function makeRecruits(L){
 const r=rng('rec'+L.season),out=[];
 for(let i=0;i<320;i++){const stars=i<25?5:i<125?4:i<260?3:2;out.push({id:'r'+L.season+'-'+i,rank:i+1,name:playerName(r),pos:POS[Math.floor(r()*5)],stars,ovr:Math.round(58+stars*5+r()*8),state:['TX','CA','FL','NY','IL','OH','NC','GA','OK','KS'][Math.floor(r()*10)],interest:{},committed:null,offered:false,visited:false,pitched:false})}
 return out;
}
function teamRating(t){return avg(t.roster.slice(0,8).map(p=>p.ovr))+(t.prestige-3)*.7}
function pairings(L){
 const ids=L.teams.map(t=>t.id),r=rng('pair'+L.season+'-'+L.round);
 // conference-leaning rotation: sort by conf then rotate by round, pair neighbors; deterministic.
 ids.sort((a,b)=>L.teams[a].conf.localeCompare(L.teams[b].conf)||a-b);
 const rot=(L.round*37)%ids.length, arr=ids.slice(rot).concat(ids.slice(0,rot)),pairs=[];
 for(let i=0;i+1<arr.length;i+=2)pairs.push(r()<.5?[arr[i],arr[i+1]]:[arr[i+1],arr[i]]);
 return pairs;
}
function allocate(total,weights){const s=weights.reduce((a,b)=>a+b,0),raw=weights.map(w=>total*w/s),out=raw.map(Math.floor);let left=total-out.reduce((a,b)=>a+b,0);raw.map((v,i)=>[v-out[i],i]).sort((a,b)=>b[0]-a[0]).forEach(x=>{if(left-->0)out[x[1]]++});return out}
function simGame(L,homeId,awayId,seed){
 const h=L.teams[homeId],a=L.teams[awayId],r=rng(seed);
 const pace=L.my===homeId||L.my===awayId?({Slow:62,Traditional:68,Fast:73,Blistering:78}[L.plan.pace]||70):68+r()*8;
 const edge=(teamRating(h)-teamRating(a))*0.72+3.2; // home court ~3.2 pts
 let hs=Math.round(pace+edge/2+(r()*22-11)),as=Math.round(pace-edge/2+(r()*22-11));
 hs=clamp(hs,42,118);as=clamp(as,42,118); if(hs===as){if(r()<.5)hs+=2;else as+=2}
 const line=(t,score)=>{const ps=t.roster.slice(0,10),pts=allocate(score,ps.map((p,i)=>Math.max(1,p.shoot-45)*(i<5?1.5:.65)));
  return ps.map((p,i)=>{const reb=Math.max(0,Math.round((p.reb-48)/7+(r()*5-1))),ast=Math.max(0,Math.round((p.pass-52)/9+(r()*4-1))),stl=r()<.45?1:0,blk=(p.pos==='C'||p.pos==='PF')&&r()<.5?1:0;
   p.stats.gp++;p.stats.pts+=pts[i];p.stats.reb+=reb;p.stats.ast+=ast;p.stats.stl+=stl;p.stats.blk+=blk;
   return {name:p.name,pos:p.pos,pts:pts[i],reb,ast,stl,blk}})};
 const game={round:L.round,home:homeId,away:awayId,hs,as,homeLine:line(h,hs),awayLine:line(a,as)};
 h.pf+=hs;h.pa+=as;a.pf+=as;a.pa+=hs;
 if(hs>as){h.w++;a.l++;if(h.conf===a.conf){h.cw++;a.cl++}}else{a.w++;h.l++;if(h.conf===a.conf){a.cw++;h.cl++}}
 return game;
}
function recruitingTick(L){
 const r=rng('tick'+L.season+'-'+L.round);
 for(const rec of L.recruits){if(rec.committed!==null)continue;
  // suitors: prestige + winning + user actions; small schools get playing-time pull
  const counts={};L.recruits.forEach(x=>{if(x.committed!==null)counts[x.committed]=(counts[x.committed]||0)+1});
  const suitors=L.teams.filter(t=>((hash(rec.id+t.school)%29===0)||t.id===L.my)&&(counts[t.id]||0)<5).slice(0,14);
  for(const t of suitors){let pts=t.prestige*1.4+t.w*.12+(rec.stars<=3&&t.prestige<=3?2.2:0)+(t.state===rec.state?1.5:0);
   if(t.id===L.my)pts=rec.offered?pts+3+(rec.visited?4:0)+(rec.pitched?4:0):0.4;
   rec.interest[t.id]=(rec.interest[t.id]||0)+pts*(.7+r()*.6)}
  const top=Object.entries(rec.interest).filter(([id])=>(counts[id]||0)<5).sort((a,b)=>b[1]-a[1])[0];
  if(top&&L.round>=8&&r()<.10+Math.max(0,L.round-14)*.025){rec.committed=+top[0];if(rec.committed===L.my)L.news.unshift('🏀 '+rec.name+' ('+rec.stars+'★ '+rec.pos+') committed to '+L.teams[L.my].school+'!')}
 }
}
function simRound(L){
 if(L.phase==='regular'){
  if(L.round>=24){startTournament(L);return L}
  L.results=pairings(L).map((p,i)=>simGame(L,p[0],p[1],'g'+L.season+'-'+L.round+'-'+i));
  L.box=L.results.find(g=>g.home===L.my||g.away===L.my)||L.box;
  recruitingTick(L);L.round++;L.actions=3;
  if(L.round>=24)startTournament(L);
 } else if(L.phase==='tournament'){simTournamentRound(L)}
 return L;
}
function powerScore(t){return (t.w-t.l)*1.15+teamRating(t)+t.prestige*1.6+((t.pf-t.pa)/Math.max(1,t.w+t.l))*.18}
function rankings(L){return [...L.teams].sort((a,b)=>powerScore(b)-powerScore(a)).slice(0,25)}
function startTournament(L){
 if(L.phase==='tournament')return; L.phase='tournament';
 const field=[...L.teams].sort((a,b)=>powerScore(b)-powerScore(a)).slice(0,64);
 L.bracket=field.map((t,i)=>({seed:i+1,team:t.id}));
 L.news.unshift('🏆 The 64-team national tournament field is set. Win six and cut the nets.');
}
function simTournamentRound(L){
 const cur=L.bracket; if(cur.length<=1){L.champion=cur[0]?.team??null;L.phase='offseason';return}
 const pairs=[];for(let i=0;i<cur.length/2;i++)pairs.push([cur[i],cur[cur.length-1-i]]);
 L.results=pairs.map((p,i)=>simGame(L,p[0].team,p[1].team,'t'+L.season+'-'+cur.length+'-'+i));
 L.box=L.results.find(g=>g.home===L.my||g.away===L.my)||L.box;
 L.bracket=L.results.map((g,i)=>g.hs>g.as?pairs[i][0]:pairs[i][1]);
 if(L.bracket.length===1){L.champion=L.bracket[0].team;L.phase='offseason';L.news.unshift('🏆 '+L.teams[L.champion].school+' wins the national championship!')}
}
function offseason(L){
 // sign recruits, age/develop, prestige moves slowly, reset
 for(const t of L.teams){
  const signed=L.recruits.filter(r=>r.committed===t.id).sort((a,b)=>b.ovr-a.ovr).slice(0,5);
  t.roster=t.roster.filter(p=>p.yr<4);
  signed.forEach((rec,i)=>{const r=rng(rec.id);t.roster.push({id:rec.id,name:rec.name,pos:rec.pos,yr:1,ovr:rec.ovr,pot:clamp(rec.ovr+8+rec.stars*2,rec.ovr,97),shoot:rec.ovr,def:rec.ovr,reb:rec.ovr,pass:rec.ovr,stats:{gp:0,pts:0,reb:0,ast:0,stl:0,blk:0}})});
  const r=rng('fill'+L.season+t.school);let slot=0;
  while(t.roster.length<13)t.roster.push(makePlayer(r,t,slot++,L.season+1));
  t.roster.forEach(p=>{if(p.yr>1||signed.length===0){} p.ovr=clamp(p.ovr+Math.round((p.pot-p.ovr)*.22+(r()*4-1)),45,96);p.stats={gp:0,pts:0,reb:0,ast:0,stl:0,blk:0};if(!signed.some(s=>s.id===p.id))p.yr=Math.min(4,p.yr+1)});
  t.prestige=clamp(t.prestige+(t.w>=20?.25:t.w<=8?-.25:0),1,6);t.stars=Math.round(t.prestige);
  t.w=t.l=t.cw=t.cl=t.pf=t.pa=0;t.cash+=2+t.prestige;t.nil=t.prestige*.7;
 }
 L.season++;L.round=0;L.phase='regular';L.results=[];L.box=null;L.bracket=[];L.champion=null;L.actions=3;L.recruits=makeRecruits(L);
 L.news.unshift('Season '+L.season+': rosters turned over, recruits signed, everybody 0-0.');return L;
}
const api={createLeague,simRound,rankings,teamRating,offseason,startTournament,basketballStars};
if(typeof module!=='undefined')module.exports=api; root.ProgramBasketball=api;
})(typeof window!=='undefined'?window:globalThis);

const SE=require('./season');SE.seed(+process.argv[2]||3);
const T=SE.setup(require('./data/schools.json'));
const M=n=>'$'+(n/1e6).toFixed(1)+'M';
for(let y=1;y<=(+process.argv[3]||1);y++){
 if(y>1)SE.offseason(T); const t0=Date.now();const s=SE.runSeason(T);
 console.log(`=== SEASON ${y} (${((Date.now()-t0)/1000).toFixed(1)}s) ===`);
 console.log('Top 10: '+s.poll.slice(0,10).join(', '));const st={};for(const t of T.filter(t=>t.division==='FBS'))st[t.stars]=(st[t.stars]||0)+1;console.log('FBS programs by stars:',JSON.stringify(st));
 console.log(s.log.filter(l=>/FBS (Quarter|Semi|NATIONAL)|FCS NATIONAL/.test(l)).join('\n'));
 console.log(`FBS champion: ${s.champ.name} (${s.champ.w}-${s.champ.l}, ${s.champ.stars}★ now) | FCS champion: ${s.fcsChamp.name}`);
 const games=T.flatMap(t=>t.games.filter(g=>g.h));const hw=games.filter(g=>g.us>g.them).length;
 console.log(`home teams win ${(100*hw/games.length).toFixed(0)}%; undefeated in regular season: ${s.fbs.filter(t=>t.games.slice(0,12).every(g=>g.us>g.them)).map(t=>t.name).join(', ')||'none'}`);
 for(const n of ['Alabama','Ohio State','Iowa State','James Madison','Kent State']){const t=T.find(t=>t.name===n);console.log(` ${n}: ${t.w}-${t.l}, avg crowd ${Math.round(t.att.reduce((a,b)=>a+b,0)/t.att.length).toLocaleString()} of ${t.seats.toLocaleString()}, income ${M(t.books.income)}, net ${M(t.books.net)}, stars now ${t.stars}`)}
}

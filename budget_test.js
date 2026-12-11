const P=require('./program');P.setSeed(9);const S=require('./data/schools.json');
const M=n=>'$'+(n/1e6).toFixed(1)+'M';
for(const name of ['Alabama','Iowa State','James Madison','Kent State','North Dakota State']){
 const p=P.newProgram(S.find(s=>s.school===name));
 for(const r of ['HC','OC','DC','RC'])P.hire(p,P.makeCoach(r,40+p.stars*9));
 const b=P.seasonBooks(p,{home:6,wins:6,losses:6,playoffWins:0});
 console.log(`${name} (${p.stars}★ ${p.conference}, ${p.seats} seats): income ${M(b.income)} [tickets ${M(b.tickets)}, TV ${M(b.tv)}, boosters ${M(b.boost)}], spend ${M(b.spend)} [staff ${M(b.salaries)}], net ${M(b.net)}`);
}
console.log('\nJames Madison climbs: 11-1, 12-0 playoff run, 10-2, then 7-5');
const p=P.newProgram(S.find(s=>s.school==='James Madison'));for(const r of ['HC','OC','DC','RC'])P.hire(p,P.makeCoach(r,62));
for(const s of [{wins:11,losses:1,inPlayoff:1,playoffWins:1},{wins:12,losses:0,inPlayoff:1,playoffWins:2},{wins:10,losses:2,inPlayoff:1,playoffWins:0},{wins:7,losses:5,playoffWins:0}]){
 s.home=6;const b=P.seasonBooks(p,s);const e=P.endSeason(p,s,b);
 console.log(` ${s.wins}-${s.losses}: income ${M(b.income)}, boosters ${M(b.boost)}, ${Math.round(b.fill*100)}% full -> stars ${p.stars}, hype ${p.hype.toFixed(0)}, cash ${M(p.cash)}`)}
console.log('\nIowa State home attendance, 61,500 seats: hot start vs cold start');
const q=P.newProgram(S.find(s=>s.school==='Iowa State')),ok={stars:3,hype:50},big={stars:6,hype:90};
const hot=[[0,0,ok],[2,0,ok],[4,0,big],[6,0,ok],[8,0,ok],[9,1,ok]].map(([w,l,o])=>P.gameAttendance(q,{w,l},o));
const cold=[[0,0,ok],[0,2,ok],[1,3,big],[2,4,ok],[2,6,ok],[3,7,ok]].map(([w,l,o])=>P.gameAttendance(q,{w,l},o));
console.log(' winning:',hot.join(', '));console.log(' losing: ',cold.join(', '));

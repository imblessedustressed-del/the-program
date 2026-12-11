const S=require('./sim'),RS=require('./roster');S.setSeed(+process.argv[2]||9);let x=+process.argv[2]||9;const Rr=()=>{x=(x*16807)%2147483647;return x/2147483647};
const A={name:'Ohio State',abbr:'OSU',off:'Pro Style',def:'4-3',roster:RS.makeRoster(Rr,6)};
const B={name:'Iowa State',abbr:'ISU',off:'Spread RPO',def:'3-3-5',roster:RS.makeRoster(Rr,3)};
const g=S.playGame(A,B,{log:1});console.log(`FINAL: Ohio State ${g.score[0]}, Iowa State ${g.score[1]}`);
for(const [i,T] of [[0,A],[1,B]]){console.log(`-- ${T.name}`);const P=[...g.players].filter(([p])=>T.roster.includes(p));
 for(const [p,s] of P){if(s.att)console.log(`  ${p.pos} ${p.name} (${p.yr}, ${p.stars}*): ${s.cmp}/${s.att} ${s.py} yds ${s.ptd} TD ${s.int} INT`)}
 for(const [p,s] of P.filter(([,s])=>s.car).sort((a,b)=>b[1].ry-a[1].ry).slice(0,2))console.log(`  ${p.pos} ${p.name}: ${s.car} car ${s.ry} yds ${s.rtd} TD`);
 for(const [p,s] of P.filter(([,s])=>s.rec).sort((a,b)=>b[1].recy-a[1].recy).slice(0,3))console.log(`  ${p.pos} ${p.name}: ${s.rec} rec ${s.recy} yds ${s.rectd} TD`);
 for(const [p,s] of P.filter(([,s])=>s.sk||s.defint))console.log(`  ${p.pos} ${p.name}: ${s.sk?s.sk+' sack ':''}${s.defint?s.defint+' INT':''}`);}
if(g.injuries.length)console.log('Injuries:',g.injuries.join('; '));
let w=0;for(let i=0;i<1000;i++){for(const p of [...A.roster,...B.roster])p.inj=0;const y=S.playGame(A,B);if(y.score[0]>y.score[1])w++}console.log(`6-star vs 3-star over 1,000 games: Ohio State wins ${w/10}%`);

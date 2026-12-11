const LG=require('./league');let t=Date.now();
const L=LG.create(require('./data/schools.json'),11);console.log('create',Date.now()-t,'ms');
L.teams.find(x=>x.name==='Coastal Carolina').human=1;
let S=LG.save(L),js=JSON.stringify(S);console.log('state size',(js.length/1e6).toFixed(2),'MB');
for(let k=0;k<15;k++){t=Date.now();const L2=LG.load(JSON.parse(js));const t1=Date.now()-t;const res=LG.step(L2);const t2=Date.now()-t;js=JSON.stringify(LG.save(L2));
 console.log(`step ${k}: phase ${L2.phase} season ${L2.season} round ${L2.round} games ${res.length} | load ${t1}ms, total ${Date.now()-t}ms, size ${(js.length/1e6).toFixed(2)}MB`)}
const F=LG.load(JSON.parse(js));console.log(F.news.slice(0,4));

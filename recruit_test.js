const SE=require('./season'),AD=require('./ad');SE.seed(5);
const T=SE.setup(require('./data/schools.json')),pool=SE.setup.pool;
for(let y=1;y<=5;y++){ if(y>1)SE.offseason(T); const s=SE.runSeason(T);
 const log=[];for(const t of T)AD.aiOffseason(t,pool,log);AD.agePool(pool);
 const c=s.cls,by=n=>c.filter(r=>r.stars===n);
 const early=c.filter(r=>r.committed&&r.committed.signed.includes(r)).length;
 console.log(`Y${y}: ${c.length} recruits (${by(5).length} five-stars). Top classes: ${s.classes.slice(0,5).map(x=>x.t.name).join(', ')}. Champ ${s.champ.name}. Portal ${SE.offseason.portal||0}`);
 const f5={};for(const r of by(5))f5[r.committed.stars]=(f5[r.committed.stars]||0)+1;console.log('   five-stars went to programs by stars:',JSON.stringify(f5));
 for(const n of ['Alabama','Iowa State','James Madison','Kent State','Fordham']){const t=T.find(t=>t.name===n);const sg=t.signed;console.log(`   ${n} (${t.stars}★): ${sg.length} signed, ${sg.filter(r=>r.stars>=4).length} 4-5★, avg ovr ${(sg.reduce((a,r)=>a+r.ovr,0)/sg.length).toFixed(1)}`)}
}

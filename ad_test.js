const SE=require('./season'),AD=require('./ad');SE.seed(5);
const T=SE.setup(require('./data/schools.json')),pool=SE.setup.pool;
const ad=AD.newAD('You');const open=AD.jobOpenings(ad,T);
console.log(`Jobs open to a brand-new AD: ${open.length} (${open.filter(t=>t.division==='FBS').length} FBS 1-3★, ${open.filter(t=>t.division==='FCS').length} FCS). Locked: ${T.filter(t=>!open.includes(t)).slice(0,5).map(t=>t.name+' '+t.stars+'★').join(', ')}...`);
AD.takeJob(ad,T.find(t=>t.name===(process.argv[2]||'Coastal Carolina')));console.log('Took the job at',ad.school.name,ad.school.stars+'★');
const moves=[];
for(let y=1;y<=8;y++){ if(y>1)SE.offseason(T); const s=SE.runSeason(T);
 const log=[];for(const t of T)if(!t.human)AD.aiOffseason(t,pool,log);AD.agePool(pool);
 const fired=ad.school?AD.adSeason(ad):false;const h=ad.history[ad.history.length-1];
 console.log(`Y${y}: champ ${s.champ.name}. You: ${h?`${h.school} ${h.w}-${h.l}, rep ${h.rep}, hot seat ${h.heat}${fired?' -> FIRED':''}`:'-'}. Coaching changes: ${log.filter(l=>/fires head/.test(l)).length} HC firings, ${log.length} total`);
 if(y===1)console.log('  e.g. '+log.filter(l=>/fires/.test(l)).slice(0,2).join(' | '));
 if(!ad.school){const o=AD.jobOpenings(ad,T);AD.takeJob(ad,o[Math.floor(o.length/2)]);console.log('  new job:',ad.school.name)}
}
const st={};for(const t of T.filter(t=>t.division==='FBS'))st[t.stars]=(st[t.stars]||0)+1;console.log('FBS stars after 8 years',JSON.stringify(st));
const pl={};for(const t of T)pl[t.oplan]=(pl[t.oplan]||0)+1;console.log('offense plans the computer ADs settled on',JSON.stringify(pl));

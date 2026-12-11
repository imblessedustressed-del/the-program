const S=require('./sim');S.setSeed(7);const offs=Object.keys(S.OFF),defs=Object.keys(S.DEF);
const avg=()=>({qb:70,qbRun:65,rb:70,wr:70,ol:70,dl:70,lb:70,db:70,k:70});
const mk=(i)=>({name:'T'+i,abbr:'T'+i,off:offs[i%offs.length],def:defs[(i*5)%defs.length],r:avg()});
const N=+process.argv[2]||4000,t={};let games=0,ot=0;
for(let i=0;i<N;i++){const r=S.playGame(mk(i),mk(i+1));games++;if(r.ot)ot++;for(const s of r.st)for(const k in s)t[k]=(t[k]||0)+s[k];}
const per=k=>t[k]/(games*2);
console.log(JSON.stringify({pts:per('pts').toFixed(1),plays:per('plays').toFixed(1),ypp:(t.yds/t.plays).toFixed(2),yds:per('yds').toFixed(0),
comp:(t.passC/t.passA*100).toFixed(1),ypa:(t.passY/t.passA).toFixed(1),passA:per('passA').toFixed(1),rushA:per('rushA').toFixed(1),ypc:(t.rushY/t.rushA).toFixed(2),
third:(t.thirdC/t.third*100).toFixed(1),to:((t.int+t.fumL)/(games*2)).toFixed(2),sacks:per('sacks').toFixed(2),fg:(t.fgm/t.fga*100).toFixed(0),punts:per('punts').toFixed(1),ot:(ot/games*100).toFixed(1),drives:per("drives").toFixed(1),rz:per("rz").toFixed(2),rzTD:(t.rzTD/t.rz*100).toFixed(0),pen:per('pen').toFixed(1),penY:per('penY').toFixed(0),ppd:(t.pts/t.drives).toFixed(2)}));

// game plans: each plan vs each plan, equal teams, random schemes
const S=require('./sim');S.setSeed(5);
const r=v=>({qb:v,qbRun:v-5,rb:v,wr:v,ol:v,dl:v,lb:v,db:v,k:v});
const O=Object.keys(S.OFF),D=Object.keys(S.DEF),P=Object.keys(S.PLANS);
const T=(p,i)=>({name:p,abbr:p,off:O[i%8],def:D[(i*3)%8],r:r(70),plan:p});
for(const a of P){let w=0,n=0,pts=0,pl=0;const row=[];for(const b of P){let wb=0;const N=1200;for(let i=0;i<N;i++){const home=i%2;const g=home?S.playGame(T(a,i),T(b,i+5)):S.playGame(T(b,i+5),T(a,i));const me=home?0:1;if(g.score[me]>g.score[1-me]){w++;wb++}n++;pts+=g.score[me];pl+=g.st[me].plays}row.push((100*wb/N).toFixed(0))}
console.log(a.padEnd(17),'win',(100*w/n).toFixed(1)+'%','pts',(pts/n).toFixed(1),'plays',(pl/n).toFixed(0),'|',row.join(' '))}
console.log('cols:',P.join(', '))

const S=require('./sim');S.setSeed(5);
const r=v=>({qb:v,qbRun:v-5,rb:v,wr:v,ol:v,dl:v,lb:v,db:v,k:v});
const O=Object.keys(S.OFF),D=Object.keys(S.DEF);
const T=(i,op,dp)=>({name:'x',abbr:'x',off:O[i%8],def:D[(i*3)%8],r:r(70),oplan:op,dplan:dp});
function test(kind,P){console.log(kind+' plans vs every '+kind+' plan (equal teams):');for(const a of P){let w=0,n=0,pts=0,opp=0;for(const b of P){for(let i=0;i<700;i++){const A=kind=='off'?T(i,a,undefined):T(i,undefined,a),B=kind=='off'?T(i+5,b,undefined):T(i+5,undefined,b);const h=i%2,g=h?S.playGame(A,B):S.playGame(B,A),me=h?0:1;if(g.score[me]>g.score[1-me])w++;n++;pts+=g.score[me];opp+=g.score[1-me]}}console.log(' ',a.padEnd(17),'win',(100*w/n).toFixed(1)+'%','for',(pts/n).toFixed(1),'against',(opp/n).toFixed(1))}}
test('off',Object.keys(S.OPLANS));test('def',Object.keys(S.DPLANS));

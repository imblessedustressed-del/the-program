const S=require('./sim');S.setSeed(11);
const r=v=>({qb:v,qbRun:v-5,rb:v,wr:v,ol:v,dl:v,lb:v,db:v,k:v});
const T=(n,o,d,v)=>({name:n,abbr:n,off:o,def:d,r:r(v)});
function series(a,b,N=2000){let w=0,m=0;for(let i=0;i<N;i++){const g=i%2?S.playGame(a,b):S.playGame(b,a);const sa=i%2?g.score[0]:g.score[1],sb=i%2?g.score[1]:g.score[0];if(sa>sb)w++;m+=sa-sb}return [(100*w/N).toFixed(0)+'%',(m/N).toFixed(1)]}
console.log('talent gaps (Multiple/Pro Style, neutral):');
for(const [x,y] of [[70,70],[75,70],[80,70],[85,70],[90,60],[85,55]])console.log(` ${x} vs ${y}:`,series(T('A','Pro Style','Multiple',x),T('B','Pro Style','Multiple',y)));
console.log('schemes, 70 vs 70 field (plays, run%, pass yds, rush yds, pts):');
for(const o of Object.keys(S.OFF)){let st={plays:0,rushA:0,passA:0,passY:0,rushY:0,pts:0,w:0};const N=1500;for(let i=0;i<N;i++){const d=Object.keys(S.OFF)[i%8];const g=S.playGame(T('A',o,'Multiple',70),T('B',d,Object.keys(S.DEF)[i%8],70));const s=g.st[0];for(const k in st)if(k!=='w')st[k]+=s[k];if(g.score[0]>g.score[1])st.w++}
console.log(' ',o.padEnd(14),(st.plays/N).toFixed(0),(100*st.rushA/(st.rushA+st.passA)).toFixed(0)+'%',(st.passY/N).toFixed(0),(st.rushY/N).toFixed(0),(st.pts/N).toFixed(1),'win',(100*st.w/N).toFixed(0)+'%')}
console.log('defenses vs field:');for(const d of Object.keys(S.DEF)){let w=0,pa=0;const N=1500;for(let i=0;i<N;i++){const g=S.playGame(T('A',Object.keys(S.OFF)[i%8],d,70),T('B',Object.keys(S.OFF)[(i+3)%8],'Multiple',70));pa+=g.score[1];if(g.score[0]>g.score[1])w++}console.log(' ',d.padEnd(9),'allowed',(pa/N).toFixed(1),'win',(100*w/N).toFixed(0)+'%')}

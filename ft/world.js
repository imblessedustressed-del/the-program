/* Full Throttle: 3D racetrack world (three.js r128), built on The Program's stadium tech (tv/stad.js, tv/venues.js):
   same sky, terrain style, instanced crowds of people, lit facades and city skylines.
   Needs globals from race.html: T (track data), S (scene), R (renderer), NIGHT. */
'use strict';
const FT_F1_ENV={ // where each Grand Prix sits: biome flags like stad.js biome()
  aus:{lake:1,city:1,trees:1,ground:'#4f7a35',desc:'Albert Park lake and the Melbourne skyline'},
  chn:{city:1,plains:1,ground:'#6b8240',desc:'Shanghai skyline'},
  jpn:{hills:1,trees:2,ground:'#466e2f',wheel:1,desc:'Suzuka hills and the big wheel'},
  bhr:{desert:1,ground:'#c9a36b',desc:'Sakhir desert under the lights'},
  sau:{city:1,ocean:1,odir:-1.6,desert:1,ground:'#c9a36b',desc:'Jeddah Corniche on the Red Sea'},
  mia:{city:1,palms:2,ocean:1,odir:1.3,ground:'#5d8a3c',desc:'Miami palms and skyline'},
  can:{city:1,lake:1,trees:2,ground:'#4f7a35',desc:'Montreal island and river'},
  mon:{mtn:1,city:1,ocean:1,odir:1.57,palms:1,ground:'#6b7a45',desc:'Monte Carlo harbor and the Alps'},
  esp:{hills:1,trees:1,ground:'#8a8a4a',desc:'Catalan hills'},
  aut:{mtn:1,snow:1,pines:2,ground:'#4c7a30',desc:'Styrian Alps'},
  gbr:{plains:1,trees:1,ground:'#4f7f33',desc:'English countryside'},
  bel:{hills:1,pines:2,trees:2,ground:'#3f6a2c',desc:'Ardennes forest'},
  hun:{hills:1,trees:2,ground:'#5b7d38',desc:'Hungarian hills'},
  ned:{plains:1,ocean:1,odir:-1.4,ground:'#5f8a3a',dunes:1,desc:'North Sea dunes'},
  ita:{trees:2,ground:'#4c7a30',desc:'Monza royal park'},
  mad:{city:1,plains:1,ground:'#a2955c',desc:'Madrid'},
  aze:{city:1,ocean:1,odir:1.1,ground:'#a2955c',desc:'Baku old city and the Caspian Sea'},
  sgp:{city:1,ocean:1,odir:-.5,palms:1,ground:'#3f6a2c',wheel:1,desc:'Marina Bay at night'},
  usa:{hills:1,trees:1,ground:'#8f8a4a',desc:'Texas Hill Country'},
  mex:{city:1,mtn:1,ground:'#7d7a45',desc:'Mexico City and the volcanoes'},
  bra:{city:1,hills:1,trees:2,ground:'#4f7a35',desc:'Sao Paulo'},
  lvg:{city:1,desert:1,mtn:1,ground:'#a68d64',vegas:1,desc:'The Las Vegas Strip'},
  qat:{desert:1,ground:'#c9a36b',desc:'Lusail desert under the lights'},
  abu:{desert:1,ocean:1,odir:0,city:1,ground:'#c9a36b',desc:'Yas Marina at twilight'}};
const STREET_IDS=['mon','sgp','aze','lvg','mia','sau','mad','sdg'];
const ADS=['THUNDERBOLT ENERGY','BIG RIG DIESEL','GULFSTREAM OIL','PIT STOP PIZZA','SUMMIT INSURANCE','REDLINE MOTOR OIL','KRONOS TIMING','HALCYON AIRLINES','VERTEX CLOUD','ACE TIRE & LUBE','PATRIOT HOME LOANS','CRIMSON COLA','SOLARIS ENERGY','ORBITAL AIR','NORTHSTAR LOGISTICS','MAVERICK BOOTS'];
function wEnv(){const trk=T.trk;if(T.series==='cup'){const b=biome(trk.city,trk.st);if(/daytona|talladega|homestead/i.test(trk.city+trk.name))b.palms=Math.max(b.palms,trk.id.startsWith('day')||trk.id==='hms'?2:0);return b}
  const e=FT_F1_ENV[trk.id]||{plains:1,ground:'#4f7a35'};return Object.assign({mtn:0,snow:0,hills:0,desert:0,plains:0,pines:0,trees:0,palms:0,swamp:0,city:0,ocean:0,odir:0,lake:0},e)}
function wTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=R.capabilities.getMaxAnisotropy();if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
function wNoise(g,w,h,base,amt,n,sz){g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){const v=Math.random();g.fillStyle=v>.5?`rgba(255,255,255,${(v-.5)*amt/255})`:`rgba(0,0,0,${(.5-v)*amt/255})`;const s=sz||2;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*s,1+Math.random()*s)}}

/* ---------- distance-to-track field (keeps terrain, trees and buildings off the racing surface) ---------- */
function wDistField(E,cell){
  const n=Math.ceil(E*2/cell),D=new Float32Array(n*n).fill(1e9),NI=new Int32Array(n*n).fill(-1),q=[];
  const idx=(x,z)=>{const i=Math.floor((x+E)/cell),j=Math.floor((z+E)/cell);return i<0||j<0||i>=n||j>=n?-1:j*n+i};
  for(let k=0;k<T.N;k++){const p=T.P[k],i=idx(p[0],-p[1]);if(i>=0&&D[i]>0){D[i]=0;NI[i]=k;q.push(i)}}
  // BFS chamfer
  for(let h=0;h<q.length;h++){const c=q[h],ci=c%n,cj=(c/n)|0,d=D[c];for(const[di,dj,w]of[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[-1,1,1.414],[1,-1,1.414],[-1,-1,1.414]]){const ii=ci+di,jj=cj+dj;if(ii<0||jj<0||ii>=n||jj>=n)continue;const k=jj*n+ii,nd=d+w*cell;if(nd<D[k]){D[k]=nd;NI[k]=NI[c];q.push(k)}}}
  // inside test for ovals (the whole infield counts as "track zone")
  let inside=null;if(T.oval){inside=new Uint8Array(n*n);const P=T.P;for(let j=0;j<n;j++){const z=-E+(j+.5)*cell,y=-z;for(let i=0;i<n;i++){const x=-E+(i+.5)*cell;let c=false;for(let a=0,b=P.length-1;a<P.length;b=a++){const pa=P[a],pb=P[b];if((pa[1]>y)!==(pb[1]>y)&&x<(pb[0]-pa[0])*(y-pa[1])/(pb[1]-pa[1])+pa[0])c=!c}inside[j*n+i]=c?1:0}}}
  return {e:(x,z)=>{const i=idx(x,z);return i<0||NI[i]<0?0:T.elev[NI[i]]},d:(x,z)=>{const i=idx(x,z);return i<0?1e9:D[i]},inside:(x,z)=>{if(!inside)return false;const i=idx(x,z);return i>=0&&inside[i]===1},E,cell,n};
}
/* ---------- terrain in the stadium style: vertex-colored ground, hills/mountains/snow, ocean or lake ---------- */
function wTerrain(G,b,DF,E){
  const seg=256,geo=new THREE.PlaneGeometry(E*2,E*2,seg,seg);geo.rotateX(-Math.PI/2);
  const p=geo.attributes.position,cols=[],base=new THREE.Color(b.ground),snow=new THREE.Color('#f2f4f7'),rock=new THREE.Color(b.desert?'#a9714a':'#6d6a63'),sand=new THREE.Color('#d8c48f'),mow=new THREE.Color(b.desert?'#b49a6c':'#3f7f2a'),infieldG=new THREE.Color('#4a8a32'),haze=new THREE.Color('#c3d3e1');
  const seed=(T.trk.id.charCodeAt(0)*7+T.trk.id.length)%17,amp=b.mtn?(b.snow?520:330):b.hills?85:b.desert?16:5;
  const od=new THREE.Vector2(Math.cos(b.odir||0),Math.sin(b.odir||0)),Rt=T.Rmax;
  // the ground next to the circuit follows the circuit's own height (it used to sink under the lake/sea level: 'driving through water')
  const H=(x,z)=>{const d=DF.d(x,z),te=DF.e(x,z);if(DF.inside(x,z)||d<T.W/2+120)return te-.35;
    const f=Math.min(1,(d-T.W/2-120)/(b.mtn?1100:600));let h=te*(1-f)+(noise(x,z,seed)*.5+.6)*amp*f*f;
    if(b.mtn){const far=Math.hypot(x,z)-Rt;h*=Math.min(1,Math.max(.12,(far-400)/1200))}
    if(b.ocean){const s=x*od.x+z*od.y;if(s>Rt*.55+220)h=Math.min(h,-(s-Rt*.55-220)*.08)}
    if(b.lake&&!T.oval){const lx=x-Math.cos(seed)*(Rt+500),lz=z-Math.sin(seed)*(Rt+500);if(Math.hypot(lx,lz)<380)h=Math.min(h,-6)}
    return h};
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=H(x,z);p.setY(i,h);const c=base.clone();c.offsetHSL(0,0,noise(x*3,z*3,seed+9)*.06);
    const d=DF.d(x,z);if(T.oval&&DF.inside(x,z))c.copy(infieldG).offsetHSL(0,0,noise(x*2,z*2,seed+3)*.04);else if(d<260||DF.inside(x,z))c.lerp(mow,.55);
    if(b.mtn&&h>amp*.25)c.lerp(rock,Math.min(1,(h-amp*.25)/(amp*.3)));if(b.snow&&h>amp*.6)c.lerp(snow,Math.min(1,(h-amp*.6)/(amp*.12)));if(b.ocean){const sp=x*od.x+z*od.y,th=Rt*.55+220;if(sp>th-90&&sp<th+70)c.lerp(sand,.8)}if(!NIGHT){const far=Math.hypot(x,z)-Rt-900;if(far>0)c.lerp(haze,Math.min(.55,far/(E*.9)))}c.convertSRGBToLinear();cols.push(c.r,c.g,c.b)}
  geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));m.receiveShadow=true;m.position.y=0;G.add(m);
  if(b.ocean||b.lake){const w=new THREE.Mesh(new THREE.PlaneGeometry(E*2,E*2),new THREE.MeshStandardMaterial({color:b.ocean?0x1d4f73:0x2a5a6e,roughness:.12,metalness:.55}));w.rotation.x=-Math.PI/2;w.position.y=-2.2;G.add(w)}
  return H;
}
/* ---------- lawns: mowed-stripe grass right beside the track (infield of ovals, verges on road courses) ---------- */
function wLawn(G,b){
  const street=STREET_IDS.includes(T.trk.id);const stripe=wTex(256,256,(g,w,h)=>{if(street){wNoise(g,w,h,'#9b9a96',40,6000);g.strokeStyle='rgba(0,0,0,.18)';for(let i=0;i<w;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke()}return}wNoise(g,w,h,b.desert&&!T.oval?'#b9a272':'#4a8a32',40,5000);for(let i=0;i<4;i++){g.fillStyle='rgba(255,255,255,.055)';g.fillRect(0,i*64,w,32)}},true);
  if(T.oval){ // infield lawn polygon from the apron's inner edge
    const pts=[];for(let i=0;i<T.N;i+=2){const a=trackAt(T,i*T.ds,T.W/2+10);pts.push(new THREE.Vector2(a.x,-a.z))}
    const sh=new THREE.Shape(pts),g=new THREE.ShapeGeometry(sh,1);g.rotateX(-Math.PI/2);
    const uv=g.attributes.uv,pp=g.attributes.position;for(let i=0;i<pp.count;i++){uv.setXY(i,pp.getX(i)/40,pp.getZ(i)/40);if(T.DF)pp.setY(i,T.DF.e(pp.getX(i),pp.getZ(i))+.15)}g.computeVertexNormals();
    stripe.repeat.set(1,1);const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:stripe,roughness:1,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:2}));m.position.y=-.2;m.receiveShadow=true;G.add(m);
    if(/^day/.test(T.trk.id)){ // Lake Lloyd in the Daytona infield
      const l=new THREE.Mesh(new THREE.CircleGeometry(T.Rmax*.2,48),new THREE.MeshStandardMaterial({color:0x245f7a,roughness:.1,metalness:.5}));l.scale.set(1.6,.7,1);l.rotation.x=-Math.PI/2;l.position.set(T.Rmax*.15,-.08,T.Rmax*.05);G.add(l)}
  } else {
    const rr=[];for(let i=0;i<T.N;i++){const r=[];for(const u of [T.W/2+5.5,T.W/2+48]){const p=trackAt(T,i*T.ds,u);r.push([p.x,p.y-.12,p.z])}rr.push(r)}
    const r2=[];for(let i=0;i<T.N;i++){const r=[];for(const u of [-T.W/2-48,-T.W/2-9.2]){const p=trackAt(T,i*T.ds,u);r.push([p.x,p.y-.12,p.z])}r2.push(r)}
    const mat=new THREE.MeshStandardMaterial({map:stripe,roughness:1});ribbon(rr,mat,false,6);ribbon(r2,mat.clone(),false,6);
  }
}
/* ---------- grandstands: stepped concrete rows full of people, lit concourse facade, roof, suites ---------- */
const FANS=[];
// nearest track centerline distance from a point (exact, hashed track samples): keeps buildings off the racing surface
function wTrackHash(){if(T._th)return T._th;const C=12,m=new Map();for(let k=0;k<T.N;k++){const p=T.P[k],x=p[0],z=-p[1],key=Math.floor(x/C)+','+Math.floor(z/C);let a=m.get(key);if(!a)m.set(key,a=[]);a.push(k)}
  T._th={near(x,z,r){const i0=Math.floor((x-r)/C),i1=Math.floor((x+r)/C),j0=Math.floor((z-r)/C),j1=Math.floor((z+r)/C);let best=1e9;for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const a=m.get(i+','+j);if(!a)continue;for(const k of a){const p=T.P[k],d=Math.hypot(p[0]-x,-p[1]-z);if(d<best)best=d}}return best}};return T._th}
function wStand(G,s0,s1,side,opt){ // side: +1 inside (left of travel), -1 outside. off = distance from track edge
  opt=opt||{};let rows=opt.rows||30;const rise=opt.rise||.72,run=opt.run||1.3,off=opt.off||(T.oval?9:12),y0=opt.y0||(T.oval?4.6:2.4),P=new THREE.Color(opt.c1||'#c8102e');
  const st=[];for(let s=s0;s<=s1+.1;s+=4){const p=trackAt(T,s,side*(T.W/2+off));const nx=side>0?-p.tz:p.tz,nz=side>0?p.tx:-p.tx; // outward from the track
    st.push({x:p.x,y:(T.oval?trackAt(T,s,side*(T.W/2)).y:p.y),z:p.z,nx:side>0?-p.tz*-1:p.tz,nz:side>0?p.tx*-1:-p.tx,s})}
  // outward normal: right of travel is (tz,-tx) in world (x,z) for our convention; left is the opposite
  st.forEach(q=>{const p=trackAt(T,q.s,0);if(side<0){q.nx=-p.tz*-1;q.nz=p.tx*-1}else{q.nx=-p.tz;q.nz=p.tx}});
  // our trackAt: tangent (tx,tz); left of travel in world = (-tz? ) -> compute from two lateral samples instead
  st.forEach(q=>{const a=trackAt(T,q.s,side*(T.W/2+off)),b=trackAt(T,q.s,side*(T.W/2+off+1));q.nx=b.x-a.x;q.nz=b.z-a.z;const l=Math.hypot(q.nx,q.nz)||1;q.nx/=l;q.nz/=l});
  {const th=wTrackHash(),clear=T.W/2+2.5;let maxD=rows*run+3;
    for(const q of st){for(let d=0;d<=maxD;d+=2){const x=q.x+q.nx*d,z=q.z+q.nz*d;if(th.near(x,z,clear+1)<clear){maxD=Math.min(maxD,d-2);break}}}
    const fit=Math.floor((maxD-3)/run);if(fit<6)return null;rows=Math.min(rows,fit)}
  const prof=[];for(let i=0;i<=rows;i++){prof.push([i*run,y0+i*rise]);if(i<rows)prof.push([(i+1)*run,y0+i*rise])}
  const back=rows*run,top=y0+rows*rise;prof.push([back+1,top+2.5],[back+1,-1]);prof.unshift([0,-1]);
  const pos=[],idx=[],m=prof.length;st.forEach(q=>{for(const[o,h]of prof)pos.push(q.x+q.nx*o,q.y+h,q.z+q.nz*o)});
  for(let i=0;i<st.length-1;i++)for(let k=0;k<m-1;k++){const a=i*m+k,b=a+m;idx.push(a,b,a+1,b,b+1,a+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const seatC=new THREE.Color(opt.seat||(opt.metal?'#8d939b':['#1d4fa8','#c8102e','#1d4fa8','#2a6e3a'][Math.abs(Math.round(s0))%4])).lerp(new THREE.Color('#3c3f46'),opt.metal?0:.55).convertSRGBToLinear().multiplyScalar(opt.metal?.9:.7); // seat rows read in their seat color, like real grandstands
  const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:seatC,roughness:opt.metal?.45:.8,metalness:opt.metal?.6:0,side:THREE.DoubleSide}));mesh.receiveShadow=true;G.add(mesh);
  // seat color band on the front wall
  const fw=[];st.forEach(q=>{fw.push([[q.x,q.y-1,q.z],[q.x,q.y+y0+.4,q.z]])});ribbonOpen(G,fw,new THREE.MeshStandardMaterial({color:P,roughness:.6,side:THREE.DoubleSide}));
  // back facade: lit concourse windows in team color band
  const ft=wTex(512,256,(x,W,Hh)=>{x.fillStyle='#8d8a84';x.fillRect(0,0,W,Hh);x.fillStyle=opt.c1||'#c8102e';x.fillRect(0,0,W,30);x.fillStyle='#5c5a56';for(let k=0;k<W;k+=64)x.fillRect(k,30,10,Hh);for(let yy=60;yy<Hh-20;yy+=46){x.fillStyle='#2a2b2f';x.fillRect(0,yy,W,22);for(let k=14;k<W;k+=64){x.fillStyle='#ffe6a8';x.fillRect(k+6,yy+4,38,14)}}},true);
  ft.repeat.set(Math.max(2,Math.round((s1-s0)/14)),1);
  const bw=[];st.forEach(q=>{bw.push([[q.x+q.nx*(back+1.2),q.y+top+3,q.z+q.nz*(back+1.2)],[q.x+q.nx*(back+1.2),q.y-1,q.z+q.nz*(back+1.2)]])});
  ribbonOpen(G,bw,new THREE.MeshStandardMaterial({map:ft,emissiveMap:ft,emissive:new THREE.Color(NIGHT?0xffffff:0),emissiveIntensity:NIGHT?.55:0,roughness:.8,side:THREE.DoubleSide}),true);
  // roof canopy on big stands, with lights underneath at night
  if(opt.roof){const rf=[];st.forEach(q=>{rf.push([[q.x+q.nx*(back+1.5),q.y+top+11,q.z+q.nz*(back+1.5)],[q.x+q.nx*(back*.25),q.y+top+8.5,q.z+q.nz*(back*.25)]])});
    ribbonOpen(G,rf,new THREE.MeshStandardMaterial({color:0xd8dbe0,metalness:.5,roughness:.4,side:THREE.DoubleSide}),true);
    for(let i=0;i<st.length;i+=8){const q=st[i];const col=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,top+11,6),new THREE.MeshStandardMaterial({color:0x9aa0a6,metalness:.6}));col.position.set(q.x+q.nx*(back+1.2),q.y+(top+11)/2,q.z+q.nz*(back+1.2));G.add(col)}}
  // suites / press box on top
  if(opt.suites){const a=st[Math.floor(st.length*.2)],b=st[Math.floor(st.length*.8)],mid=st[Math.floor(st.length/2)];const len=Math.hypot(a.x-b.x,a.z-b.z);
    const glass=wTex(512,64,(x,W,Hh)=>{x.fillStyle='#1d2a3a';x.fillRect(0,0,W,Hh);for(let k=0;k<W;k+=24){x.fillStyle=NIGHT?(Math.random()<.8?'#ffe9b0':'#8fb4ff'):'#5d7a96';x.fillRect(k+2,8,20,Hh-16)}},true);glass.repeat.set(Math.max(1,len/40),1);
    const gm=new THREE.MeshStandardMaterial({map:glass,emissiveMap:glass,emissive:new THREE.Color(NIGHT?0xffffff:0x223344),emissiveIntensity:NIGHT?.8:.25,metalness:.6,roughness:.15});
    const sm=new THREE.MeshStandardMaterial({color:0xe8e8e8,roughness:.6});
    let clear=true;{const th=wTrackHash();for(let f=0;f<=1.0001;f+=.05){const x=lerp(a.x,b.x,f)+mid.nx*(back*.7),z=lerp(a.z,b.z,f)+mid.nz*(back*.7);if(th.near(x,z,20)<T.W/2+3+5)clear=false}}
    if(clear){const box=new THREE.Mesh(new THREE.BoxGeometry(len,9,9),[sm,sm,new THREE.MeshStandardMaterial({color:P}),sm,gm,gm]);
    box.position.set(mid.x+mid.nx*(back*.7),mid.y+top+(opt.roof?16:7),mid.z+mid.nz*(back*.7));box.rotation.y=Math.atan2(a.x-b.x,a.z-b.z)+Math.PI/2;box.castShadow=true;G.add(box)}}
  // fans in every seat row (instanced people from the stadium tech), aisles every ~24 m left clear
  const fill=opt.fill||.9,aisle=k=>k%6===3,secCol=opt.seat||(opt.metal?'#8d939b':['#1d4fa8','#c8102e','#1d4fa8','#2a6e3a'][Math.abs(Math.round(s0))%4]);
  for(let i=0;i<rows;i++){const o=i*run+run*.5,h=y0+i*rise;for(let k=0;k<st.length-1;k++){const qa=st[k],qb=st[k+1];const seg=Math.hypot(qb.x-qa.x,qb.z-qa.z);const n=Math.max(1,Math.round(seg/.85));for(let j=0;j<n;j++){const t=(j+.5)/n;if(aisle(k)&&t>.28&&t<.72)continue;const x=lerp(qa.x+qa.nx*o,qb.x+qb.nx*o,t),z=lerp(qa.z+qa.nz*o,qb.z+qb.nz*o,t),y=lerp(qa.y,qb.y,t)+h;
    FANS.push([x,y,z,Math.atan2(-qa.nx,-qa.nz),fill,opt.c1,opt.c2,secCol])}}}
  // aisle stairs + handrails up the rake, tunnel mouths (vomitories) halfway up, a glass rail across the front
  const ais=[];for(let k=0;k<st.length-1;k++)if(aisle(k)){const qa=st[k],qb=st[k+1];ais.push({x:(qa.x+qb.x)/2,y:(qa.y+qb.y)/2,z:(qa.z+qb.z)/2,nx:qa.nx,nz:qa.nz,tx:qb.x-qa.x,tz:qb.z-qa.z,k})}
  if(ais.length){const len=Math.hypot(back,top-y0),sg=new THREE.BoxGeometry(1.5,.14,len),rg=new THREE.CylinderGeometry(.04,.04,len,5);rg.rotateX(Math.PI/2);
    const stair=new THREE.InstancedMesh(sg,new THREE.MeshStandardMaterial({color:0xb9bcc1,roughness:.9}),ais.length),rail=new THREE.InstancedMesh(rg,new THREE.MeshStandardMaterial({color:0xd8dade,metalness:.7,roughness:.3}),ais.length);
    const vg=new THREE.BoxGeometry(2.6,2.4,2.2),vom=new THREE.InstancedMesh(vg,new THREE.MeshStandardMaterial({color:0x1a1b1e,roughness:1}),ais.length),o3=new THREE.Object3D();let nv=0;
    ais.forEach((a,i)=>{const x0=a.x,y0a=a.y+y0,z0=a.z,x1=a.x+a.nx*back,y1=a.y+top,z1=a.z+a.nz*back;o3.position.set((x0+x1)/2,(y0a+y1)/2+.05,(z0+z1)/2);o3.lookAt(x1,y1+.05,z1);o3.updateMatrix();stair.setMatrixAt(i,o3.matrix);
      const tl=Math.hypot(a.tx,a.tz)||1;o3.position.x+=a.tx/tl*.8;o3.position.z+=a.tz/tl*.8;o3.position.y+=.9;o3.updateMatrix();rail.setMatrixAt(i,o3.matrix);
      if(i%2===0&&rows>18){const f=.45;o3.position.set(lerp(x0,x1,f),lerp(y0a,y1,f)+.9,lerp(z0,z1,f));o3.lookAt(x1,lerp(y0a,y1,f)+.9,z1);o3.updateMatrix();vom.setMatrixAt(nv++,o3.matrix)}});
    vom.count=nv;G.add(stair,rail,vom)}
  const gr=[];st.forEach(q=>{gr.push([[q.x+q.nx*.2,q.y+y0+.35,q.z+q.nz*.2],[q.x+q.nx*.2,q.y+y0+1.35,q.z+q.nz*.2]])});
  ribbonOpen(G,gr,new THREE.MeshStandardMaterial({color:0x9fc6d8,transparent:true,opacity:.28,metalness:.6,roughness:.05,side:THREE.DoubleSide,depthWrite:false}));
  return {back,top};
}
function ribbonOpen(G,rows,mat,shadow){const n=rows.length,m=rows[0].length,pos=[],uv=[],idx=[];rows.forEach((r,i)=>r.forEach((p,k)=>{pos.push(...p);uv.push(i/(n-1),k/(m-1))}));for(let i=0;i<n-1;i++)for(let k=0;k<m-1;k++){const a=i*m+k,b=a+m;idx.push(a,b,a+1,b,b+1,a+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const me=new THREE.Mesh(g,mat);me.receiveShadow=true;if(shadow)me.castShadow=true;G.add(me);return me}
function wCrowd(G){ // turn the seat list into people (stadium buildPeople): fans wear team colors, some seats empty
  if(!FANS.length)return;const cap=innerWidth<700?26000:52000;let list=FANS;if(list.length>cap){const k=cap/list.length;list=list.filter(()=>Math.random()<k)}
  // owner Dec 31: stands more real. Race crowds read as mostly dark/denim/grey/khaki with team-color pops, not confetti
  const neu=['#22242a','#2b2d33','#33363e','#3a3f4a','#474b54','#5a5e66','#6c7078','#1f3557','#2a3f66','#34485e','#7c6a58','#8b7b63','#a89f8e','#c9c4ba','#e6e2da','#5b2a2a','#2f4a2f','#8a8f98','#c8102e','#1d4fa8','#ffd100','#ff6a13'].map(c=>new THREE.Color(c));
  const mat=new THREE.MeshLambertMaterial();mat.onBeforeCompile=sh=>{sh.uniforms.uT={value:0};mat.userData.sh=sh;sh.vertexShader='uniform float uT;\nattribute float ph;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat fd=clamp(1.-(distance((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz,cameraPosition)-70.)/110.,0.,1.);transformed.y+=fd*max(0.,sin(uT*6.+ph*6.283))*.22*step(.55,fract(ph*7.13));')};
  const ph=list.map(()=>Math.random()),empty=[];
  buildPeople(G,list,mat,i=>{const f=list[i];if(Math.random()>f[4]){empty.push(i);return null}const q=Math.random();
    const shirt=(q<.16&&f[5]?new THREE.Color(f[5]):q<.24&&f[6]?new THREE.Color(f[6]):neu[Math.floor(Math.pow(Math.random(),1.35)*neu.length)].clone()).offsetHSL(0,-.05,(Math.random()-.6)*.1);
    const cap=Math.random()<.35?neu[Math.floor(Math.random()*neu.length)].clone():null;
    return{shirt,skin:SKIN[Math.floor(Math.random()*SKIN.length)],hair:HAIR[Math.floor(Math.random()*HAIR.length)],cap,arms:Math.random()<.1,scale:.92+Math.random()*.14}},ph);
  if(empty.length){const eg=new THREE.BoxGeometry(.5,.42,.45);eg.translate(0,.21,0);const em=new THREE.InstancedMesh(eg,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.6}),empty.length),o=new THREE.Object3D(),col=new THREE.Color();empty.forEach((i,j)=>{const f=list[i];o.position.set(f[0],f[1],f[2]);o.rotation.set(0,f[3],0);o.updateMatrix();em.setMatrixAt(j,o.matrix);col.set(f[7]||'#4a4e57').convertSRGBToLinear();em.setColorAt(j,col)});G.add(em)}
  window.crowdMat=mat;
}
/* ---------- track furniture ---------- */
function wAdBoards(G){ // sponsor boards on the outside wall / fence
  const tex=wTex(1024,64,(g,w,h)=>{let x=0,k=0;while(x<w){const t=ADS[k++%ADS.length],cs=[['#e10600','#fff'],['#111','#ffd100'],['#1d4fa8','#fff'],['#fff','#111'],['#2e7d32','#fff'],['#ff6a13','#111']][k%6];g.font='900 italic 34px Arial';const tw=g.measureText(t).width+60;g.fillStyle=cs[0];g.fillRect(x,0,tw,h);g.fillStyle=cs[1];g.fillText(t,x+30,46);x+=tw}},true);
  const off=T.oval?-T.W/2-.31:-T.W/2-9.05,rows=[];for(let i=0;i<T.N;i++){const p=trackAt(T,i*T.ds,off);rows.push([[p.x,p.y+(T.oval?.15:.1),p.z],[p.x,p.y+(T.oval?.95:1.05),p.z]])}
  const m=ribbonOpen(G,rows,new THREE.MeshStandardMaterial({map:tex,roughness:.6,side:THREE.DoubleSide,emissive:new THREE.Color(NIGHT?0xffffff:0),emissiveMap:tex,emissiveIntensity:NIGHT?.35:0}));
  // repeat along length
  const uv=m.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*T.L/220);tex.wrapS=THREE.RepeatWrapping;
}
function wLightTowers(G){ // night races: tall light towers ring the track, glowing heads
  if(!NIGHT)return;const pm=new THREE.MeshStandardMaterial({color:0x6b6f75,metalness:.6,roughness:.4}),hm=new THREE.MeshBasicMaterial({color:0xfffbe8});
  const n=T.oval?Math.max(16,Math.round(T.L/180)):Math.round(T.L/110);const pole=new THREE.CylinderGeometry(.5,.9,1,6);pole.translate(0,.5,0);const head=new THREE.BoxGeometry(7,3.5,.8);
  const ip=new THREE.InstancedMesh(pole,pm,n),ih=new THREE.InstancedMesh(head,hm,n),o=new THREE.Object3D();
  for(let k=0;k<n;k++){const s=k*T.L/n,side=T.oval?-1:(k%2?1:-1),p=trackAt(T,s,side*(T.W/2+(T.oval?55:22)));const h=T.oval?52:24;
    o.position.set(p.x,p.y-1,p.z);o.scale.set(1,h,1);o.rotation.set(0,0,0);o.updateMatrix();ip.setMatrixAt(k,o.matrix);
    const c=trackAt(T,s,0);o.position.set(p.x,p.y+h,p.z);o.scale.set(1,1,1);o.lookAt(c.x,c.y+h*.4,c.z);o.updateMatrix();ih.setMatrixAt(k,o.matrix)}
  G.add(ip,ih);
  // glow sprites
  const glow=wTex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(32,32,1,32,32,32);gr.addColorStop(0,'rgba(255,250,230,1)');gr.addColorStop(.3,'rgba(255,240,200,.35)');gr.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)});
  for(let k=0;k<n;k++){const s=k*T.L/n,side=T.oval?-1:(k%2?1:-1),p=trackAt(T,s,side*(T.W/2+(T.oval?55:22)));const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));sp.position.set(p.x,p.y+(T.oval?52:24),p.z);sp.scale.setScalar(T.oval?40:22);G.add(sp)}
}
function wPitBuildings(G,cfg){ // garages / paddock along pit lane with team colors
  if(!T.pit)return;const cols=['#e10600','#1d4fa8','#ffd100','#111111','#2e7d32','#ff6a13','#5b2c83','#00a3e0','#c0c0c0','#ff1493'];
  const f1=T.series==='f1';const gw=f1?11:9,depth=f1?16:10,h=f1?7:5;
  const tex=wTex(256,128,(x,W,Hh)=>{x.fillStyle='#e9eaec';x.fillRect(0,0,W,Hh);x.fillStyle='#2a2d33';x.fillRect(16,40,W-32,Hh-40);x.fillStyle='#4b4f57';for(let yy=46;yy<Hh;yy+=8)x.fillRect(16,yy,W-32,2)},false);
  let k=0;for(let s=T.pit.from+6;s<T.pit.to-6;s+=gw+.6,k++){const a=trackAt(T,s,T.pit.off+(f1?9:10)+depth/2),c=cols[k%cols.length];
    {const th=wTrackHash(),own=T.pit.off+(f1?9:10);let bad=false;for(const [du,ds] of [[0,-gw/2],[0,gw/2],[depth/2,-gw/2],[depth/2,gw/2],[-depth/2,0]]){const q=trackAt(T,s+ds,T.pit.off+(f1?9:10)+depth/2+du);if(th.near(q.x,q.z,T.W)<Math.min(own,T.W/2+3)){bad=true;break}}if(bad)continue} // never on top of another part of the track (street circuits fold back on themselves)
    const roof=new THREE.MeshStandardMaterial({color:0xcfd2d6,roughness:.5}),door=new THREE.MeshStandardMaterial({map:tex,roughness:.6}),band=new THREE.MeshStandardMaterial({color:c,roughness:.4,emissive:new THREE.Color(NIGHT?c:'#000'),emissiveIntensity:NIGHT?.3:0});
    const g=new THREE.Mesh(new THREE.BoxGeometry(gw,h,depth),[roof,roof,roof,roof,door,band]);g.position.set(a.x,a.y+h/2,a.z);g.rotation.y=Math.atan2(a.tx,a.tz)+Math.PI/2;g.castShadow=true;g.receiveShadow=true;
    // face the door toward pit lane
    const q=trackAt(T,s,T.pit.off);const ang=Math.atan2(q.x-a.x,q.z-a.z);g.rotation.y=ang;G.add(g)}
  if(f1){ // paddock building with a glass upper deck behind the garages
    const a=trackAt(T,(T.pit.from+T.pit.to)/2,T.pit.off+9+depth+12),b0=trackAt(T,T.pit.from,0),b1=trackAt(T,T.pit.to,0);const len=Math.hypot(b0.x-b1.x,b0.z-b1.z)*.9;
    const glass=wTex(512,64,(x,W,Hh)=>{x.fillStyle='#16222e';x.fillRect(0,0,W,Hh);for(let k=0;k<W;k+=20){x.fillStyle=NIGHT?'#ffe9b0':'#7fa3c4';x.fillRect(k+2,6,16,Hh-12)}},true);glass.repeat.set(len/30,1);
    const gm=new THREE.MeshStandardMaterial({map:glass,emissiveMap:glass,emissive:new THREE.Color(NIGHT?0xffffff:0x1a2a3a),emissiveIntensity:NIGHT?.7:.2,metalness:.5,roughness:.1});const wm=new THREE.MeshStandardMaterial({color:0xf2f2f2});
    {const th=wTrackHash();for(let f=0;f<=1;f+=.05){const q=trackAt(T,T.pit.from+(T.pit.to-T.pit.from)*f,T.pit.off+9+depth+12);if(th.near(q.x,q.z,T.W)<T.W/2+9)return}}
    const pb=new THREE.Mesh(new THREE.BoxGeometry(len,12,14),[wm,wm,wm,wm,gm,gm]);pb.position.set(a.x,a.y+6+h,a.z);pb.rotation.y=Math.atan2(b0.x-b1.x,b0.z-b1.z)+Math.PI/2;pb.castShadow=true;G.add(pb)}
}
function wBlimp(G){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshStandardMaterial({color:0xf2f2f2,roughness:.4}));body.scale.set(9,9,30);g.add(body);
  const tex=wTex(512,128,(x,W,Hh)=>{x.fillStyle='#e10600';x.fillRect(0,0,W,Hh);x.fillStyle='#fff';x.font='900 italic 78px Arial';x.textAlign='center';x.fillText('FULL THROTTLE',W/2,94)});
  for(const sd of [-1,1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(36,8),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));p.position.set(sd*9.05,1,0);p.rotation.y=sd*Math.PI/2;g.add(p)}
  const gon=new THREE.Mesh(new THREE.BoxGeometry(3,2.5,7),new THREE.MeshStandardMaterial({color:0x333}));gon.position.y=-9.6;g.add(gon);
  for(const [x,y,r] of [[0,8,0],[0,-8,0],[8,0,1],[-8,0,1]]){const fin=new THREE.Mesh(new THREE.BoxGeometry(r?7:.6,r?.6:7,6),new THREE.MeshStandardMaterial({color:0xe10600}));fin.position.set(x,y,-27);g.add(fin)}
  G.add(g);return g}
function wWheel(G,b){ // big observation wheel for Suzuka / Singapore
  if(!b.wheel)return;const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:0xdddddd,metalness:.5,roughness:.3});
  const ring=new THREE.Mesh(new THREE.TorusGeometry(48,1.2,8,64),m);g.add(ring);for(let k=0;k<24;k++){const sp=new THREE.Mesh(new THREE.BoxGeometry(.5,96,.5),m);sp.rotation.z=k*Math.PI/24;g.add(sp);const cab=new THREE.Mesh(new THREE.BoxGeometry(4,4,4),new THREE.MeshStandardMaterial({color:0x0099cc,emissive:new THREE.Color(NIGHT?0x55ccff:0),emissiveIntensity:.6}));const a=k*Math.PI/12;cab.position.set(Math.cos(a)*48,Math.sin(a)*48,0);g.add(cab)}
  const p=trackAt(T,T.L*.6,-T.W/2-170);g.position.set(p.x,58,p.z);g.rotation.y=.7;G.add(g)}

function wScoreboard(G){ // NASCAR scoring pylon in the infield / F1 giant screen opposite the main grandstand; race.html feeds it the running order
  const cv=document.createElement('canvas');const oval=T.oval;cv.width=oval?256:1024;cv.height=oval?1024:512;const tex=new THREE.CanvasTexture(cv);tex.encoding=THREE.sRGBEncoding;
  const lit=new THREE.MeshBasicMaterial({map:tex}),frame=new THREE.MeshStandardMaterial({color:0x1c1d21,metalness:.5,roughness:.4});
  let grp=new THREE.Group();
  if(oval){const p=trackAt(T,T.L*.07,T.W/2+46);const h=34;const body=new THREE.Mesh(new THREE.BoxGeometry(7,h,7),[lit,lit,frame,frame,lit,lit]);body.position.set(0,h/2+4,0);grp.add(body);
    const base=new THREE.Mesh(new THREE.CylinderGeometry(2.2,3,4,8),frame);base.position.y=2;grp.add(base);
    const cap=new THREE.Mesh(new THREE.BoxGeometry(8,2.2,8),new THREE.MeshStandardMaterial({color:0xe10600,emissive:new THREE.Color(0x550000)}));cap.position.y=h+5.1;grp.add(cap);
    grp.position.set(p.x,p.y,p.z);grp.rotation.y=Math.atan2(p.tx,p.tz)}
  else{const p=trackAt(T,T.L*.035,T.W/2+30);const sc=new THREE.Mesh(new THREE.PlaneGeometry(24,12),lit);sc.position.y=13;const bk=new THREE.Mesh(new THREE.BoxGeometry(25,13,.8),frame);bk.position.set(0,13,-.45);grp.add(sc,bk);
    for(const x of [-8,8]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.8,8,.8),frame);leg.position.set(x,3.5,-.4);grp.add(leg)}
    const q=trackAt(T,T.L*.035,-T.W/2-20);grp.position.set(p.x,p.y,p.z);grp.lookAt(q.x,p.y,q.z)}
  G.add(grp);
  T.board={draw(list,lap,laps,flag){const g=cv.getContext('2d'),w=cv.width,h=cv.height;g.fillStyle='#050608';g.fillRect(0,0,w,h);
    if(oval){g.fillStyle=flag==='G'?'#0a0':'#f6c400';g.fillRect(0,0,w,60);g.fillStyle=flag==='G'?'#fff':'#000';g.font='900 40px Arial';g.textAlign='center';g.fillText('LAP '+lap,w/2,46);
      list.slice(0,10).forEach((c,i)=>{const y=74+i*94;g.fillStyle='#ffd400';g.font='900 46px Arial';g.textAlign='left';g.fillText(String(i+1),14,y+62);g.fillStyle=c.c1;g.fillRect(84,y+8,158,76);g.fillStyle=c.c2;g.font='900 italic 62px Arial';g.textAlign='center';g.fillText(c.num,163,y+68)})}
    else{g.fillStyle='#e10600';g.fillRect(0,0,w,70);g.fillStyle='#fff';g.font='900 italic 46px Arial';g.textAlign='left';g.fillText('LAP '+lap+' / '+laps,24,52);g.textAlign='right';g.fillText(flag==='G'?'GREEN':'SAFETY CAR',w-24,52);
      list.slice(0,10).forEach((c,i)=>{const col=i<5?0:1,row=i%5,x=24+col*500,y=88+row*82;g.fillStyle='#1b1d22';g.fillRect(x,y,476,72);g.fillStyle='#ffd400';g.font='900 44px Arial';g.textAlign='left';g.fillText(String(i+1),x+12,y+52);g.fillStyle=c.c1;g.fillRect(x+70,y+8,10,56);g.fillStyle='#fff';g.font='800 40px Arial';g.fillText(c.name.split(' ').pop().toUpperCase().slice(0,14),x+96,y+50)})}
    tex.needsUpdate=true}};
}
function wOutside(G,b,DF,H,E){ // race-day surroundings: fan parking, RV campgrounds and tents, a perimeter road with light poles
  const street=STREET_IDS.includes(T.trk.id);if(street)return;
  const rnd=srand(T.trk.id.charCodeAt(1)*97+T.trk.id.length*13),big=T.oval?T.trk.len:1.2;
  const lotTex=wTex(256,256,(g,w,h)=>{wNoise(g,w,h,'#4b4d50',35,3000);g.strokeStyle='rgba(240,240,240,.7)';g.lineWidth=2;for(let x=0;x<w;x+=16){g.beginPath();g.moveTo(x,10);g.lineTo(x,118);g.moveTo(x,138);g.lineTo(x,246);g.stroke()}},true);
  const lots=[],nLots=Math.round(T.oval?8+big*7:9),R0=T.Rmax;
  for(let k=0,tries=0;k<nLots&&tries<400;tries++){const a=rnd()*Math.PI*2,r=R0*(T.oval?1:.8)+90+rnd()*(T.oval?380:520),x=Math.cos(a)*r,z=Math.sin(a)*r;
    const d=DF.d(x,z);if(d<(T.oval?95:70)||DF.inside(x,z))continue;const h=H(x,z);if(h<-.2&&(b.ocean||b.lake))continue;
    const w=70+rnd()*110,l=60+rnd()*90,rot=Math.atan2(-x,-z);if(lots.some(q=>Math.hypot(q.x-x,q.z-z)<(q.w+w)*.62))continue;
    // keep the corners off the track too
    let ok=true;for(const [cx,cz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const px=x+Math.cos(rot)*cx*w/2-Math.sin(rot)*cz*l/2,pz=z+Math.sin(rot)*cx*w/2+Math.cos(rot)*cz*l/2;if(DF.d(px,pz)<60||DF.inside(px,pz)){ok=false;break}}if(!ok)continue;
    lots.push({x,z,y:h,w,l,rot,camp:rnd()<(T.oval?.38:.5)});k++}
  const carG=new THREE.BoxGeometry(1.9,1.35,4.4);carG.translate(0,.68,0);const rvG=new THREE.BoxGeometry(2.6,3.3,10.5);rvG.translate(0,1.65,0);const tentG=new THREE.ConeGeometry(2.2,2.4,4);tentG.rotateY(Math.PI/4);tentG.translate(0,1.2,0);
  const nCar=lots.filter(q=>!q.camp).reduce((a,q)=>a+Math.floor(q.w/2.8)*Math.floor(q.l/6),0),nRv=lots.filter(q=>q.camp).reduce((a,q)=>a+Math.floor(q.w/7)*Math.floor(q.l/14),0);
  const cars=new THREE.InstancedMesh(carG,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.35,metalness:.4}),Math.max(1,nCar)),rvs=new THREE.InstancedMesh(rvG,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.5}),Math.max(1,nRv)),tents=new THREE.InstancedMesh(tentG,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8}),Math.max(1,nRv));
  const o=new THREE.Object3D(),col=new THREE.Color(),PAL=['#f4f4f4','#151515','#8b9096','#b8bcc2','#7a1f1f','#1d3557','#2b4a2b','#c9c4b5','#d0d0d0','#24262b','#a33','#355f9a'];let nc=0,nr=0,nt=0;
  for(const q of lots){const m=new THREE.Mesh(new THREE.PlaneGeometry(q.w,q.l),new THREE.MeshStandardMaterial({map:q.camp?null:lotTex,color:q.camp?new THREE.Color(b.desert?'#b39d72':'#5d7a3c'):0xffffff,roughness:1}));
    if(!q.camp){m.material.map=lotTex.clone();m.material.map.needsUpdate=true;m.material.map.repeat.set(q.w/40,q.l/40)}
    m.rotation.x=-Math.PI/2;m.rotation.z=-q.rot;m.position.set(q.x,q.y+.08,q.z);m.receiveShadow=true;G.add(m);
    const ca=Math.cos(q.rot),sa=Math.sin(q.rot),place=(lx,lz,ry)=>{o.position.set(q.x+ca*lx-sa*lz,q.y+.1,q.z+sa*lx+ca*lz);o.rotation.set(0,-q.rot+ry,0);o.updateMatrix()};
    if(!q.camp){for(let lz=-q.l/2+3;lz<q.l/2-3;lz+=6)for(let lx=-q.w/2+1.4;lx<q.w/2-1.4;lx+=2.8){if(rnd()>.9)continue;place(lx,lz,(Math.floor(lz/6)%2?Math.PI:0)+(rnd()-.5)*.08);cars.setMatrixAt(nc,o.matrix);col.set(PAL[Math.floor(rnd()*PAL.length)]).convertSRGBToLinear();cars.setColorAt(nc,col);nc++}}
    else{for(let lz=-q.l/2+7;lz<q.l/2-7;lz+=14)for(let lx=-q.w/2+3.5;lx<q.w/2-3.5;lx+=7){if(rnd()>.85)continue;place(lx,lz,Math.PI/2+(rnd()-.5)*.2);rvs.setMatrixAt(nr,o.matrix);col.setHSL(.08+rnd()*.06,.12,.82+rnd()*.12).convertSRGBToLinear();rvs.setColorAt(nr,col);nr++;
      if(rnd()<.7){place(lx+3.2,lz+(rnd()-.5)*6,rnd());tents.setMatrixAt(nt,o.matrix);col.set(['#e10600','#1d4fa8','#ffd100','#f4f4f4','#2e7d32','#ff6a13'][Math.floor(rnd()*6)]).convertSRGBToLinear();tents.setColorAt(nt,col);nt++}}}}
  cars.count=nc;rvs.count=nr;tents.count=nt;G.add(cars,rvs,tents);
  // light poles along the lots
  const pole=new THREE.CylinderGeometry(.25,.35,14,6);pole.translate(0,7,0);const pm=new THREE.InstancedMesh(pole,new THREE.MeshStandardMaterial({color:0x8d9096,metalness:.6}),lots.length*4);let np=0;
  for(const q of lots)for(const [cx,cz] of [[-.45,-.45],[.45,.45],[-.45,.45],[.45,-.45]]){const ca=Math.cos(q.rot),sa=Math.sin(q.rot);o.position.set(q.x+ca*cx*q.w-sa*cz*q.l,q.y,q.z+sa*cx*q.w+ca*cz*q.l);o.rotation.set(0,0,0);o.updateMatrix();pm.setMatrixAt(np++,o.matrix)}
  pm.count=np;G.add(pm);
  // perimeter road ringing the facility
  if(T.oval){const rr=[],rd=R0+55;for(let k=0;k<=128;k++){const a=k/128*Math.PI*2;rr.push([Math.cos(a)*rd,Math.sin(a)*rd])}
    const rows=rr.map(([x,z])=>{const n=Math.hypot(x,z),ux=x/n,uz=z/n;const y=Math.max(H(x,z),.05)+.1;return [[x-ux*5,y,z-uz*5],[x+ux*5,y,z+uz*5]]});
    const rt=wTex(64,256,(g,w,h)=>{wNoise(g,w,h,'#3c3d40',30,800);g.fillStyle='#f6c400';for(let y=0;y<h;y+=32)g.fillRect(w/2-1,y,2,18)},true);
    const me=ribbonOpen(G,rows,new THREE.MeshStandardMaterial({map:rt,roughness:.9,side:THREE.DoubleSide}));const uv=me.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*80);rt.wrapS=rt.wrapT=THREE.RepeatWrapping}
}
/* ---------- the whole world ---------- */
function buildWorldHQ(){
  const G=new THREE.Group();S.add(G);const b=wEnv();T.env=b;
  const E=Math.max(3000,T.Rmax+2600);
  // sky + light (stadium sky shader), scaled to the world
  const SK=new THREE.Group();buildSky(SK,b);SK.scale.setScalar(Math.max(1,E/4600));S.add(SK);
  S.fog=new THREE.Fog(NIGHT?0x10162a:0xcfe3f5,Math.max(1800,T.Rmax*1.3),E*1.35);
  hemi=new THREE.HemisphereLight(NIGHT?0x8a96c0:0xe4f0ff,NIGHT?0x2a2a22:0x56703a,NIGHT?.75:.7);S.add(hemi);
  sun=new THREE.DirectionalLight(NIGHT?0xfff4e0:0xfff1dc,NIGHT?1.05:2.1);sun.position.set(600,900,400);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  const sc=sun.shadow.camera;sc.left=sc.bottom=-110;sc.right=sc.top=110;sc.near=10;sc.far=2500;sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;S.add(sun);S.add(sun.target);
  if(NIGHT)S.add(new THREE.AmbientLight(0x50586c,.5));
  const DF=wDistField(E,24);T.DF=DF;
  const H=wTerrain(G,b,DF,E);T.H=H;
  wLawn(G,b);
  buildTrack();
  // grandstands
  const L=T.L,c1=T.series==='cup'?'#c8102e':'#e10600';
  if(T.oval){
    const big=T.trk.len>=1.3,front=big?Math.min(L*.3,1150):L*.3;
    wStand(G,-front*.5,front*.5,-1,{rows:big?62:44,roof:big,suites:true,c1,fill:.95});
    if(T.trk.len<1){wStand(G,front*.5+8,L/2-12,-1,{rows:40,c1:'#1d4fa8',fill:.93});wStand(G,L/2+12,L-front*.5-8,-1,{rows:40,c1:'#1d4fa8',fill:.93})}
    else{wStand(G,front*.5+20,front*.5+L*.15,-1,{rows:36,c1:'#1d4fa8',fill:.85});wStand(G,L-front*.5-L*.15,L-front*.5-20,-1,{rows:36,c1:'#1d4fa8',fill:.85});wStand(G,L*.42,L*.58,-1,{rows:22,metal:true,c1:'#555',fill:.6})}
  } else {
    wStand(G,-120,140,-1,{rows:26,roof:true,suites:true,c1,off:11,fill:.92});
    const corners=[];for(let i=0;i<T.N;i++)if(Math.abs(T.curv[i])>T.maxC*.55&&(!corners.length||i-corners[corners.length-1]>40))corners.push(i);
    corners.slice(0,9).forEach((ci,k)=>{const s=ci*T.ds,side=T.curv[ci]>0?-1:1; // outside of the corner
      if(Math.abs(s)<260||Math.abs(s-L)<260)return;wStand(G,s-55,s+55,side,{rows:16+(k%3)*4,off:STREET_IDS.includes(T.trk.id)?3:13,c1:['#1d4fa8','#e10600','#111','#ffd100'][k%4],metal:k%2===1,fill:.88})});
  }
  wCrowd(G);
  wAdBoards(G);wLightTowers(G);wPitBuildings(G);wWheel(G,b);wScoreboard(G);
  T.blimp=wBlimp(G);
  wScenery(G,b,DF,H,E);wOutside(G,b,DF,H,E);
  return G;
}
function wScenery(G,b,DF,H,E){
  const rnd=srand(T.trk.id.length*131+T.trk.id.charCodeAt(0)),pos=(minD,maxD,away)=>{for(let k=0;k<24;k++){const x=(rnd()*2-1)*E*.95,z=(rnd()*2-1)*E*.95;const d=DF.d(x,z);if(d<minD||d>maxD||DF.inside(x,z))continue;const h=H(x,z);if(h<.3&&(b.ocean||b.lake))continue;return[x,h,z]}return null};
  const M2=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.85},o||{}));
  const inst=(geo,mat,n,place)=>{const im=new THREE.InstancedMesh(geo,mat,n),o=new THREE.Object3D();let c=0;for(let i=0;i<n;i++){const q=place(o);if(!q)continue;o.updateMatrix();im.setMatrixAt(c++,o.matrix)}im.count=c;im.castShadow=false;G.add(im);return im};
  const nPine=(b.pines||0)*1100,nTree=(b.trees||0)*1100,nPalm=(b.palms||0)*300;
  if(nPine){const g=new THREE.ConeGeometry(5,22,7);g.translate(0,11,0);inst(g,M2('#24452a'),nPine,o=>{const p=pos(110,E,1);if(!p)return 0;const s=.6+rnd()*1.1;o.position.set(...p);o.scale.set(s,s*(.8+rnd()*.6),s);return 1})}
  if(nTree){const g=new THREE.IcosahedronGeometry(7,1);g.translate(0,9,0);inst(g,M2(b.swamp?'#3c5a2c':'#3a6128'),nTree,o=>{const p=pos(90,E,1);if(!p)return 0;const s=.6+rnd()*1;o.position.set(...p);o.scale.set(s,s*.85,s);o.rotation.y=rnd()*6;return 1});
    const tg=new THREE.CylinderGeometry(.5,.7,5,5);tg.translate(0,2.5,0)}
  if(nPalm){const tg=new THREE.CylinderGeometry(.45,.75,18,6);tg.translate(0,9,0);const lg=new THREE.ConeGeometry(7,3,8);lg.translate(0,18.5,0);const pts=[];for(let i=0;i<nPalm;i++){const p=pos(45,E*.6,1);if(p)pts.push([p,.7+rnd()*.6])}
    let a=0,c=0;inst(tg,M2('#7a5a3a'),pts.length,o=>{const q=pts[a++];o.position.set(...q[0]);o.scale.setScalar(q[1]);return 1});inst(lg,M2('#2f6b2a'),pts.length,o=>{const q=pts[c++];o.position.set(...q[0]);o.scale.setScalar(q[1]);o.rotation.y=q[1]*9;return 1})}
  if(b.desert&&!b.mtn){const bodyG=new THREE.CylinderGeometry(.62,1,1,11,4);bodyG.translate(0,.5,0);const rockM=M2('#a8643e'),capM=M2('#c98d5e');const B=[];for(let i=0;i<30;i++){const p=pos(900,E,1);if(!p)continue;B.push({x:p[0],z:p[2],y:p[1]-45,w:40+rnd()*150,h:60+rnd()*110,rot:rnd()*6})}
    const body=new THREE.InstancedMesh(bodyG,rockM,B.length),cap=new THREE.InstancedMesh(bodyG,capM,B.length),o=new THREE.Object3D();B.forEach((q,i)=>{o.position.set(q.x,q.y,q.z);o.rotation.set(0,q.rot,0);o.scale.set(q.w,q.h,q.w*.7);o.updateMatrix();body.setMatrixAt(i,o.matrix);o.position.y=q.y+q.h;o.scale.set(q.w*.63,6,q.w*.44);o.updateMatrix();cap.setMatrixAt(i,o.matrix)});G.add(body,cap)}
  if(b.plains&&!b.city){const g=new THREE.CylinderGeometry(4,4,24,10);g.translate(0,12,0);inst(g,M2('#b9bcc0',{metalness:.6,roughness:.4}),22,o=>{const p=pos(500,E,1);if(!p)return 0;o.position.set(...p);o.scale.setScalar(.8+rnd()*.6);return 1});
    const bg=new THREE.BoxGeometry(16,10,26);bg.translate(0,5,0);inst(bg,M2('#8e2a22'),16,o=>{const p=pos(500,E,1);if(!p)return 0;o.position.set(...p);o.rotation.y=rnd()*6;return 1})}
  // city: street circuits get buildings right along the barriers; other cities a skyline on one side
  if(b.city&&typeof cityBuildings==='function'){const street=STREET_IDS.includes(T.trk.id)||T.trk.type==='street',sp=[];
    const n=street?1100:140;for(let k=0;k<n;k++){const p=pos(street?(k<700?22:60):700,street?(k<700?140:(b.vegas?1100:600)):E*.9,0);if(!p)continue;const d=T.DF.d(p[0],p[2]);
      const near=Math.max(0,1-d/600);let h=street?(12+rnd()*30+near*rnd()*(b.vegas?180:T.trk.id==='sgp'?160:T.trk.id==='mon'?40:90)):(40+rnd()*120+rnd()*rnd()*200);
      const bw=street?14+rnd()*18:25+rnd()*30,bd=street?14+rnd()*18:25+rnd()*30;if(wTrackHash().near(p[0],p[2],60)<T.W/2+4+Math.hypot(bw,bd)/2)continue; // never on the road
      sp.push({x:p[0],y:p[1]-1,z:p[2],w:bw,d:bd,h,rot:rnd()*1.5,kind:h>60?'tower':h>22?'mid':'low',style:b.desert?'desert':'cool'})}
    cityBuildings(G,sp,rnd,NIGHT)}
  // RVs, haulers and fan camping in oval infields
  if(T.oval){ // infield RV compound (owner Dec 31: the old pastel boxes covered the whole infield): neat rows on the backstretch side only,
    // on a paved lot with lanes, white/cream/silver motorhomes with a stripe and a pulled-out awning
    const o=new THREE.Object3D(),col=new THREE.Color(),p0=trackAt(T,0,0),cx=T.bounds.cx,cz=T.bounds.cz,fx=p0.x-cx,fz=p0.z-cz,fl=Math.hypot(fx,fz)||1;
    T.rvZone=(x,z)=>ok(x,z,70);
    const ok=(x,z,m)=>DF.inside(x,z)&&DF.d(x,z)>T.W/2+(m||82)&&((x-cx)*fx+(z-cz)*fz)/fl<-T.Rmax*.08&&!(/^day/.test(T.trk.id)&&Math.hypot((x-T.Rmax*.15)/1.6,(z-T.Rmax*.05)/.7)<T.Rmax*.24);
    const spots=[];const ax=-fz/fl,az=fx/fl; // rows run parallel to the frontstretch
    for(let r=-T.Rmax;r<=T.Rmax;r+=16)for(let q=-T.Rmax;q<=T.Rmax;q+=4.2){const x=cx+ax*q-fx/fl*r,z=cz+az*q-fz/fl*r;if(ok(x,z)&&ok(x+ax*6,z+az*6)&&ok(x-ax*6,z-az*6)&&rnd()>.12)spots.push([x,z])}
    if(spots.length){const lot=[];for(let r=-T.Rmax;r<=T.Rmax;r+=8)for(let q=-T.Rmax;q<=T.Rmax;q+=8){const x=cx+ax*q-fx/fl*r,z=cz+az*q-fz/fl*r;if(ok(x,z,76))lot.push([x,z])}
      const lotG=new THREE.PlaneGeometry(8.4,8.4);lotG.rotateX(-Math.PI/2);const lm=new THREE.InstancedMesh(lotG,new THREE.MeshStandardMaterial({color:0x5a5c60,roughness:.95}),lot.length);lot.forEach(([x,z],i)=>{o.position.set(x,DF.e(x,z)+.05,z);o.rotation.set(0,Math.atan2(ax,az),0);o.updateMatrix();lm.setMatrixAt(i,o.matrix)});lm.receiveShadow=true;G.add(lm);
      const yaw=Math.atan2(fx,fz),N=Math.min(spots.length,700);
      const body=new THREE.BoxGeometry(2.55,3.3,11.5);body.translate(0,1.85,0);const cab=new THREE.BoxGeometry(2.5,1.4,1.2);cab.translate(0,1.0,6.3);
      const strip=new THREE.BoxGeometry(2.6,.32,11.6);strip.translate(0,1.55,0);const win=new THREE.BoxGeometry(2.62,.62,8.4);win.translate(0,2.65,.6);
      const awn=new THREE.BoxGeometry(2.4,.06,6.5);awn.translate(-2.4,3.05,.3);
      const mk=(g,m)=>{const im=new THREE.InstancedMesh(g,m,N);G.add(im);return im};
      const B=mk(body,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.45,metalness:.15})),C=mk(cab,new THREE.MeshStandardMaterial({color:0x1b1d22,roughness:.3,metalness:.4})),
        S2=mk(strip,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.5})),Wn=mk(win,new THREE.MeshStandardMaterial({color:0x141a22,roughness:.15,metalness:.6})),A=mk(awn,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8,side:THREE.DoubleSide}));
      const bodyC=['#f3f1ec','#ece6d8','#dcdcd8','#c9ccd0','#f7f7f5','#e5ddcc'],strC=['#7a1f1f','#1d3557','#2b2b2b','#8a6d3b','#355f9a','#5b2c83','#a33','#2e5b3a'],awC=['#f4f4f4','#d9cdb0','#1d4fa8','#c8102e','#2e7d32','#ffd100','#ff6a13'];
      for(let k=0;k<N;k++){const [x,z]=spots[k];o.position.set(x,DF.e(x,z)+.05,z);o.rotation.set(0,yaw+(k%2?Math.PI:0),0);o.updateMatrix();for(const im of [B,C,S2,Wn,A])im.setMatrixAt(k,o.matrix);
        col.set(bodyC[k%bodyC.length]).convertSRGBToLinear();B.setColorAt(k,col);col.set(strC[(k*7)%strC.length]).convertSRGBToLinear();S2.setColorAt(k,col);col.set(awC[(k*5)%awC.length]).convertSRGBToLinear();A.setColorAt(k,col)}
      for(const im of [B,C,S2,Wn,A]){im.count=N;im.castShadow=true}}
    // outside camping/parking lots around the speedway
    const car=new THREE.BoxGeometry(2,1.5,4.4);car.translate(0,.75,0);const cm=new THREE.InstancedMesh(car,new THREE.MeshStandardMaterial({roughness:.4,metalness:.3}),3500);let k=0;const pal=['#f2f2f0','#1c1d20','#8d9196','#b5121b','#1d3f8a','#c9c3b4','#2e5b3a'];
    for(let i=0;i<12000&&k<3500;i++){const x=(rnd()*2-1)*(T.Rmax+500),z=(rnd()*2-1)*(T.Rmax+500);const d=DF.d(x,z);if(DF.inside(x,z)||d<140||d>420)continue;const sx=Math.round(x/3)*3,sz=Math.round(z/6)*6;o.position.set(sx,H(sx,sz)+.05,sz);o.rotation.y=0;o.updateMatrix();cm.setMatrixAt(k,o.matrix);col.set(pal[k%pal.length]);cm.setColorAt(k,col);k++}
    cm.count=k;G.add(cm)}
}

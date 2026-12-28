// The Program: college town around every stadium (owner Dec 28, 2026: "make it look like a college campus... buildings, streets, campus corner";
// "college towns, keep it geographic, give every little college a little something unique").
// Uses THREE, M, canvasTex, NIGHT, hash, rng from stad.js. Original generic architecture, no real buildings or logos.
function buildCampus(G,b,r0,H,R0,s){
 if(!s)return;
 const r=rng(hash(s[0]+'|campus')),st=s[5],stars=s[9]||2,fcs=s[2]==='FCS',u=R0;
 const P=new THREE.Color(s[7]),Q=new THREE.Color(s[8]);
 // ---- regional architecture ----
 const ST=(()=>{
  if('NM AZ NV'.includes(st)||['El Paso','Las Cruces'].includes(s[4]))return{n:'adobe',wall:'#c8956a',wall2:'#d6a97c',trim:'#8a5a3a',roof:'#9c6a46',flat:1,tile:'#a35233'};
  if('CA FL HI'.includes(st)||['San Antonio','Edinburg','Houston','Austin','San Marcos','Corpus Christi'].includes(s[4]))return{n:'mission',wall:'#efe5d0',wall2:'#e4d7bb',trim:'#b8a27c',roof:'#b4522c',flat:0,tile:'#b4522c'};
  if('MA CT RI NH VT ME NY NJ'.includes(st)||['Princeton','Durham','Pittsburgh','Philadelphia','Ithaca','Evanston','Chicago','Nashville','South Bend','Houston'].includes(s[4]))return{n:'gothic',wall:'#8f8c86',wall2:'#a29e96',trim:'#d6d2c8',roof:'#3b4250',flat:0,steep:1};
  if('VA NC SC GA AL MS LA TN KY MD DE DC WV'.includes(st))return{n:'colonial',wall:'#8e3b2c',wall2:'#9a4632',trim:'#f1ece0',roof:'#3e434b',flat:0,cols:1};
  if('UT CO WY MT ID'.includes(st))return{n:'mountain',wall:'#b9764e',wall2:'#9c6a52',trim:'#e6dccb',roof:'#4b4f45',flat:0};
  if('WA OR'.includes(st))return{n:'northwest',wall:'#8a3f30',wall2:'#9d7f63',trim:'#e4ddd0',roof:'#3a4a3e',flat:0};
  if('TX OK KS NE IA ND SD MO AR'.includes(st))return (hash(s[0])%2)?{n:'limestone',wall:'#d4c49c',wall2:'#c9b48a',trim:'#f3ecdc',roof:'#7a3b2a',flat:0}:{n:'brick',wall:'#93412f',wall2:'#a04f39',trim:'#eee6d6',roof:'#3f444c',flat:0};
  return (hash(s[0])%3)?{n:'brick',wall:'#93412f',wall2:'#a04f39',trim:'#eee6d6',roof:'#3f444c',flat:0}:{n:'limestone',wall:'#cfc09a',wall2:'#bfae86',trim:'#f3ecdc',roof:'#4c4f55',flat:0}})();
 // ---- frame: every school gets its own turn/mirror of the town plan ----
 const K=hash(s[0])%4,MI=(hash(s[0]+'m')%2)?-1:1;
 const W=(lx,lz)=>{lx*=MI;return K===0?[lx,lz]:K===1?[-lz,lx]:K===2?[-lx,-lz]:[lz,-lx]};
 const yawW=a=>(MI<0?Math.PI-a:a)-K*Math.PI/2;
 const E=Math.min(3.3,2.35+stars*.2)*(fcs?.9:1);   // town size by program
 const WATER=-.6;
 const Hm=(x,z,w,d)=>Math.min(H(x,z),H(x+w/2,z+d/2),H(x-w/2,z-d/2),H(x+w/2,z-d/2),H(x-w/2,z+d/2));
 const dry=(x,z)=>H(x,z)>WATER;
 // ---- textures ----
 const facade=(wall,trim,floors)=>{const tx=canvasTex(128,128,(x,w,h)=>{x.fillStyle=wall;x.fillRect(0,0,w,h);for(let i=0;i<500;i++){x.fillStyle=Math.random()<.5?'rgba(0,0,0,.06)':'rgba(255,255,255,.05)';x.fillRect(Math.random()*w,Math.random()*h,3,1)}
   for(let fy=0;fy<4;fy++)for(let fx=0;fx<4;fx++){const X=fx*32+9,Y=fy*32+8;x.fillStyle=trim;x.fillRect(X-2,Y-2,18,22);x.fillStyle='#2b3542';x.fillRect(X,Y,14,18);x.fillStyle='rgba(160,190,220,.35)';x.fillRect(X,Y,14,6)}});
  tx.wrapS=tx.wrapT=THREE.RepeatWrapping;
  const em=canvasTex(128,128,(x,w,h)=>{x.fillStyle='#000';x.fillRect(0,0,w,h);for(let fy=0;fy<4;fy++)for(let fx=0;fx<4;fx++){if(Math.random()<.55){x.fillStyle=Math.random()<.7?'#ffd892':'#cfe2ff';x.fillRect(fx*32+9,fy*32+8,14,18)}}});em.wrapS=em.wrapT=THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({map:tx,emissiveMap:em,emissive:new THREE.Color(NIGHT?0xffffff:0),emissiveIntensity:NIGHT?.9:0,roughness:.85})};
 const MAT={acad:facade(ST.wall,ST.trim),acad2:facade(ST.wall2,ST.trim),dorm:facade(ST.n==='mission'||ST.n==='adobe'?ST.wall2:ST.n==='limestone'?'#b9a37c':'#8a4a36',ST.trim),shop:facade('#7d4a36','#2a2a2a'),glass:new THREE.MeshStandardMaterial({color:0x5d7488,metalness:.55,roughness:.25,emissive:new THREE.Color(NIGHT?0x6a7a55:0),emissiveIntensity:NIGHT?.35:0})};
 const roofM=M(ST.roof),trimM=M(ST.trim),tileM=M(ST.tile||ST.roof),PM=new THREE.MeshStandardMaterial({color:P,roughness:.6}),QM=new THREE.MeshStandardMaterial({color:Q,roughness:.6});
 // box with UVs in yards so facades tile one window bay per 4 yards
 const boxUV=(w,h,d,t)=>{const g=new THREE.BoxGeometry(w,h,d);const uv=g.attributes.uv;const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;uv.setXY(i,uv.getX(i)*dims[f][0]/t,uv.getY(i)*dims[f][1]/t)}g.translate(0,h/2,0);return g};
 const gable=(steep)=>{const sh=new THREE.Shape();sh.moveTo(-.5,0);sh.lineTo(.5,0);sh.lineTo(0,1);sh.lineTo(-.5,0);const g=new THREE.ExtrudeGeometry(sh,{depth:1,bevelEnabled:false});g.translate(0,0,-.5);return g};
 const GABLE=gable(),UNIT=new THREE.BoxGeometry(1,1,1);UNIT.translate(0,.5,0);
 const add=(mesh,lx,lz,y,yaw)=>{const[x,z]=W(lx,lz);mesh.position.set(x,y,z);mesh.rotation.y=yawW(yaw||0);G.add(mesh);return mesh};
 const taken=[];const free=(lx,lz,rad)=>!taken.some(t=>Math.hypot(t[0]-lx,t[1]-lz)<t[2]+rad);
 // academic / any building: walls + roof style; returns top height
 const bld=(lx,lz,w,d,h,o)=>{o=o||{};const[x,z]=W(lx,lz);if(!dry(x,z))return 0;const y=Hm(x,z,w,d)-.6;taken.push([lx,lz,Math.max(w,d)*.55]);
  add(new THREE.Mesh(boxUV(w,h+.6,d,16),o.mat||MAT.acad),lx,lz,y,o.yaw);
  const top=y+h+.6,yw=o.yaw||0;
  if(o.flat||ST.flat&&!o.gable){add(new THREE.Mesh(boxUV(w+.8,.9,d+.8,16),o.flatM||(ST.flat?roofM:M('#56585d'))),lx,lz,top-.2,yw)}
  else{const rh=o.rh||(ST.steep?Math.min(w,d)*.55:Math.min(w,d)*.3),m=new THREE.Mesh(GABLE,o.roofM||roofM);m.scale.set(w+1.2,rh,d+1.2);
   const ridgeAlongW=w>=d;m.scale.set(ridgeAlongW?d+1.2:w+1.2,rh,ridgeAlongW?w+1.2:d+1.2);add(m,lx,lz,top,yw+(ridgeAlongW?Math.PI/2:0))}
  add(new THREE.Mesh(boxUV(w+.5,1.2,d+.5,16),trimM),lx,lz,y+.6,yw); // plinth
  if(o.portico||ST.cols&&o.portico!==0&&w>24){const n=6,cg=new THREE.CylinderGeometry(.55,.65,Math.min(h,14),10);cg.translate(0,Math.min(h,14)/2,0);for(let i=0;i<n;i++){const off=-w*.28+i*(w*.56/(n-1));add(new THREE.Mesh(cg,trimM),lx+Math.cos(yw)*off+Math.sin(yw)*(d/2+2.2),lz-Math.sin(yw)*off+Math.cos(yw)*(d/2+2.2),y+.6,yw)}
   const pd=new THREE.Mesh(GABLE,trimM);pd.scale.set(5.5,4.5,w*.62);add(pd,lx+Math.sin(yw)*(d/2+2.2),lz+Math.cos(yw)*(d/2+2.2),y+.6+Math.min(h,14),yw+Math.PI/2)}
  return top};
 // ---- streets (ribbons that follow the ground) ----
 const asph=canvasTex(64,256,(x,w,h)=>{x.fillStyle='#3c3e42';x.fillRect(0,0,w,h);for(let i=0;i<500;i++){x.fillStyle=Math.random()<.5?'#36383c':'#45474b';x.fillRect(Math.random()*w,Math.random()*h,2,2)}x.fillStyle='#d8b43a';for(let yy=0;yy<h;yy+=64)x.fillRect(w/2-2,yy,4,34);x.fillStyle='#d9d9d4';x.fillRect(3,0,2,h);x.fillRect(w-5,0,2,h)});asph.wrapS=asph.wrapT=THREE.RepeatWrapping;
 const roadM=new THREE.MeshStandardMaterial({map:asph,roughness:.95}),walkM=M('#bdb7aa'),pathM=M('#d8d0bb'),lawnM=M(b.desert?'#8a9a55':'#6e9c45');
 const ribbon=(pts,wd,lift,mat,uvLen)=>{const pos=[],uv=[],idx=[];let L=0;for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],c=pts[Math.min(pts.length-1,i+1)];let dx=c[0]-a[0],dz=c[1]-a[1];const n=Math.hypot(dx,dz)||1;dx/=n;dz/=n;if(i)L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
   for(const sd of[-1,1]){const x=pts[i][0]-dz*wd/2*sd,z=pts[i][1]+dx*wd/2*sd;pos.push(x,H(x,z)+lift,z);uv.push(sd<0?0:1,L/(uvLen||wd*2))}if(i){const k=(i-1)*2;idx.push(k,k+1,k+2,k+1,k+3,k+2)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.receiveShadow=true;G.add(m)};
 const street=(ax,az,bx,bz,wd)=>{wd=wd||9;const n=Math.max(2,Math.ceil(Math.hypot(bx-ax,bz-az)*u/8));let run=[];const flush=()=>{if(run.length>1){ribbon(run,wd+6,.16,walkM);ribbon(run,wd,.28,roadM,wd*3.2)}run=[]};
  for(let i=0;i<=n;i++){const t=i/n,[x,z]=W((ax+(bx-ax)*t)*u,(az+(bz-az)*t)*u);if(dry(x,z))run.push([x,z]);else flush()}flush()};
 const LINES=[1.2,1.95,2.7].filter(v=>v<E+.05);
 // grass: game-day lawn inside the ring road, mowed lawns on every block (greener than the countryside)
 {const g0=new THREE.Color(b.ground).lerp(new THREE.Color(b.desert?'#7d8a4a':'#4a7530'),.7);const lawnTex=canvasTex(128,128,(c,w,h)=>{c.fillStyle='#'+g0.getHexString();c.fillRect(0,0,w,h);for(let i=0;i<1400;i++){c.fillStyle=Math.random()<.5?'rgba(0,0,0,.05)':'rgba(255,255,255,.05)';c.fillRect(Math.random()*w,Math.random()*h,2,2)}});lawnTex.wrapS=lawnTex.wrapT=THREE.RepeatWrapping;lawnTex.repeat.set(8,8);
  const lm=new THREE.MeshStandardMaterial({map:lawnTex,roughness:1});
  const pad=(cx,cz,w,d,lift)=>{const g=new THREE.PlaneGeometry(w,d,Math.max(1,Math.round(w/20)),Math.max(1,Math.round(d/20)));g.rotateX(-Math.PI/2);const p=g.attributes.position;let wet=0;for(let i=0;i<p.count;i++){const lx=cx+p.getX(i),lz=cz+p.getZ(i);const[x,z]=W(lx,lz);const h=H(x,z);if(h<WATER+.4)wet++;p.setXYZ(i,x,h+lift,z)}if(wet>p.count*.5)return;g.computeVertexNormals();G.add(new THREE.Mesh(g,lm))};
  pad(0,0,2.34*u,2.34*u,.06);
  const ed=[-E,...[...LINES].reverse().map(v=>-v),...LINES,E];for(let i=0;i<ed.length-1;i++)for(let j=0;j<ed.length-1;j++){const x0=ed[i],x1=ed[i+1],z0=ed[j],z1=ed[j+1];if(Math.abs((x0+x1)/2)<1.2&&Math.abs((z0+z1)/2)<1.2)continue;pad((x0+x1)/2*u,(z0+z1)/2*u,(x1-x0)*u-14,(z1-z0)*u-14,.1)}
  // tailgate groves between the lots and the ring road
  const tg=new THREE.IcosahedronGeometry(5,0);tg.translate(0,8,0);const pts=[];for(let k=0;k<150;k++){const lx=(r()*2-1)*1.12*u,lz=(r()*2-1)*1.12*u;const[x,z]=W(lx,lz);if(Math.hypot(x/1.32,z/.8)<R0*.82)continue;if(Math.abs(Math.abs(x)-R0*.86)<R0*.3&&Math.abs(Math.abs(z)-R0*.76)<R0*.2)continue;if(!dry(x,z))continue;pts.push([x,H(x,z),z])}
  const im=new THREE.InstancedMesh(tg,M('#3f6b2c'),pts.length),o=new THREE.Object3D();pts.forEach((q,i)=>{o.position.set(...q);o.scale.setScalar(.7+r()*.6);o.rotation.y=r()*6;o.updateMatrix();im.setMatrixAt(i,o.matrix)});G.add(im)
  // game-day tailgate: canopy tents in school colors and white, RVs along the lots
  const cg=new THREE.ConeGeometry(2.6,1.6,4);cg.rotateY(Math.PI/4);cg.translate(0,3.4,0);const tents=[];for(let k=0;k<Math.round(90+stars*30);k++){const lx=(r()*2-1)*1.1*u,lz=(r()*2-1)*1.1*u;const[x,z]=W(lx,lz);if(Math.hypot(x/1.32,z/.8)<R0*.8)continue;if(Math.abs(Math.abs(x)-R0*.86)<R0*.27&&Math.abs(Math.abs(z)-R0*.76)<R0*.17)continue;if(!dry(x,z))continue;tents.push([x,H(x,z),z])}
  if(tents.length){const tm=new THREE.InstancedMesh(cg,new THREE.MeshStandardMaterial({roughness:.7}),tents.length),c=new THREE.Color(),lg=new THREE.CylinderGeometry(.08,.08,3.4,4);lg.translate(0,1.7,0);const lgs=new THREE.InstancedMesh(lg,M('#bbbbbb'),tents.length*4);let li=0;
   tents.forEach((q,i)=>{o.position.set(...q);o.rotation.set(0,r()*1.6,0);o.scale.setScalar(1);o.updateMatrix();tm.setMatrixAt(i,o.matrix);c.copy(i%3===0?new THREE.Color('#f4f4f2'):i%3===1?P:Q);tm.setColorAt(i,c);for(const[dx,dz]of[[1.8,1.8],[-1.8,1.8],[1.8,-1.8],[-1.8,-1.8]]){o.position.set(q[0]+dx,q[1],q[2]+dz);o.rotation.set(0,0,0);o.updateMatrix();lgs.setMatrixAt(li++,o.matrix)}});G.add(tm,lgs)}
  const rv=new THREE.BoxGeometry(11,3.4,3);rv.translate(0,1.7,0);const rvs=[];[[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([sx,sz])=>{for(let k=0;k<5;k++){if(r()<.3)continue;const x=sx*(R0*.86)+(k-2)*13,z=sz*(R0*.76+R0*.15+5);if(dry(x,z))rvs.push([x,H(x,z),z])}});
  if(rvs.length){const rm=new THREE.InstancedMesh(rv,M('#e9e6dc',{roughness:.5}),rvs.length);rvs.forEach((q,i)=>{o.position.set(...q);o.rotation.set(0,0,0);o.updateMatrix();rm.setMatrixAt(i,o.matrix)});G.add(rm)}}
 // grid: ring road around stadium + lots, then town blocks
 const QX=1.95,QZ0=-1.2,QZ1=-Math.min(E,3.1);       // the quad: north of the stadium, no streets through it
 const inQuad=(x,z)=>Math.abs(x)<QX-.05&&z<QZ0-.05&&z>QZ1+.05;
 const seg=(ax,az,bx,bz)=>{const N=24;let s0=null;for(let i=0;i<=N;i++){const t=i/N,x=ax+(bx-ax)*t,z=az+(bz-az)*t,ok=!inQuad(x,z);if(ok&&s0===null)s0=t;if((!ok||i===N)&&s0!==null){const t1=ok?t:(i-1)/N;if(t1>s0)street(ax+(bx-ax)*s0,az+(bz-az)*s0,ax+(bx-ax)*t1,az+(bz-az)*t1,Math.abs(ax)===1.2||Math.abs(az)===1.2?12:9);s0=null}}};
 [...LINES.map(v=>-v),...LINES].forEach(v=>{seg(v,-E,v,E);seg(-E,v,E,v)});
 street(0,-1.2,0,QZ0,14); // grand boulevard from the stadium to the quad
 // ---- the quad ----
 const qw=QX*2-.5,qz0=QZ0-.2,qz1=QZ1+.2,qcx=0,qcz=(qz0+qz1)/2,qd=Math.abs(qz1-qz0);
 {const[x,z]=W(qcx*u,qcz*u);const lw=new THREE.Mesh(new THREE.PlaneGeometry(qw*u*.78,qd*u*.72),lawnM);lw.rotation.x=-Math.PI/2;lw.rotation.z=yawW(0);lw.position.set(x,H(x,z)+.22,z);G.add(lw);
  const P2=(ax,az,bx,bz,w)=>{const pts=[];for(let i=0;i<=16;i++){const t=i/16;pts.push(W((ax+(bx-ax)*t)*u,(az+(bz-az)*t)*u))}ribbon(pts,w,.32,pathM)};
  const hx=qw*.39,hz=qd*.36;P2(-hx,qcz-hz,hx,qcz+hz,4);P2(hx,qcz-hz,-hx,qcz+hz,4);P2(0,qcz-hz,0,qcz+hz,6);P2(-hx,qcz,hx,qcz,4);
  // fountain at the center
  const fb=new THREE.Mesh(new THREE.CylinderGeometry(7,7.5,1.2,24),M('#cfc8b8'));add(fb,0,qcz*u,H(x,z)+.2);const fw=new THREE.Mesh(new THREE.CylinderGeometry(6.2,6.2,.3,24),new THREE.MeshStandardMaterial({color:0x4f8fb3,metalness:.3,roughness:.15}));add(fw,0,qcz*u,H(x,z)+1.1);
  const fc=new THREE.Mesh(new THREE.CylinderGeometry(.8,1.4,5,10),M('#cfc8b8'));add(fc,0,qcz*u,H(x,z)+1);
  // big shade trees around the lawn
  const tg=new THREE.IcosahedronGeometry(6,1);tg.translate(0,10,0);const tk=new THREE.CylinderGeometry(.6,.9,6,6);tk.translate(0,3,0);const trees=[];
  for(let i=0;i<26;i++){const a=i/26*Math.PI*2;trees.push([Math.cos(a)*hx*1.1*u,qcz*u+Math.sin(a)*hz*1.12*u])}
  const tmat=M(b.desert?'#6f7f3a':ST.n==='mission'?'#557a36':'#3f6b2c');trees.forEach(([lx,lz])=>{const[x2,z2]=W(lx,lz);if(!dry(x2,z2))return;const y=H(x2,z2);add(new THREE.Mesh(tk,M('#5b4330')),lx,lz,y);const c=new THREE.Mesh(tg,tmat);c.scale.setScalar(.8+r()*.4);add(c,lx,lz,y)})}
 // quad buildings: two long rows facing the lawn, landmark at the head
 const qb=[];const nRow=Math.max(3,Math.round(qd*u/55));
 for(let i=0;i<nRow;i++){const z=(qz0-.12-i*(qd-.25)/Math.max(1,nRow-1))*u;const h=16+r()*12,w=40+r()*14,d=24+r()*8;
  bld(-(qw/2-.02)*u,z,w,d,h,{yaw:Math.PI/2,mat:i%2?MAT.acad:MAT.acad2}),bld((qw/2-.02)*u,z,w,d,h,{yaw:-Math.PI/2,mat:i%2?MAT.acad2:MAT.acad});
  // a second ring of halls behind the first
  if(i%2===0){bld(-(qw/2+.2)*u,z,w*.9,d,h*.9,{yaw:Math.PI/2,mat:MAT.acad2});bld((qw/2+.2)*u,z,w*.9,d,h*.9,{yaw:-Math.PI/2,mat:MAT.acad})}}
 // the head of the quad: the school's own landmark
 const LMK=['clock','dome','chapel','campanile','rotunda','library'][hash(s[0]+'lmk')%6];
 const hz0=(qz1+.08)*u;
 const top=bld(0,hz0,LMK==='rotunda'?36:66,LMK==='chapel'?34:26,LMK==='chapel'?20:22,{portico:LMK!=='chapel'&&LMK!=='campanile'?1:0,mat:MAT.acad2,yaw:0});
 {const[x,z]=W(0,hz0);const base=Hm(x,z,30,30);
  if(LMK==='clock'||LMK==='library'){const tw=8,th=LMK==='clock'?52:30;add(new THREE.Mesh(boxUV(tw,th,tw,16),MAT.acad2),0,hz0+2,base,0);
   const face=canvasTex(64,64,(c,w,h)=>{c.fillStyle='#f4efe2';c.beginPath();c.arc(32,32,30,0,7);c.fill();c.strokeStyle='#222';c.lineWidth=3;c.stroke();for(let k=0;k<12;k++){const a=k/12*Math.PI*2;c.fillStyle='#222';c.fillRect(32+Math.cos(a)*24-1.5,32+Math.sin(a)*24-1.5,3,3)}c.lineWidth=3;c.beginPath();c.moveTo(32,32);c.lineTo(32,12);c.moveTo(32,32);c.lineTo(46,36);c.stroke()});
   const fm=new THREE.MeshStandardMaterial({map:face,transparent:true,emissive:new THREE.Color(NIGHT?0xfff2c8:0),emissiveIntensity:NIGHT?.8:0,emissiveMap:face});
   for(let k=0;k<4;k++){const f=new THREE.Mesh(new THREE.CircleGeometry(3.2,24),fm),a=k*Math.PI/2;const[x2,z2]=W(Math.sin(a)*(tw/2+.05),hz0+2+Math.cos(a)*(tw/2+.05));f.position.set(x2,base+th-6,z2);f.rotation.y=yawW(a);G.add(f)}
   const cap=new THREE.Mesh(new THREE.ConeGeometry(tw*.75,LMK==='clock'?16:10,4),LMK==='library'?QM:roofM);cap.rotation.y=Math.PI/4;add(cap,0,hz0+2,base+th+(LMK==='clock'?8:5),0)}
  if(LMK==='dome'||LMK==='rotunda'){const dr=LMK==='rotunda'?13:10;add(new THREE.Mesh(new THREE.CylinderGeometry(dr,dr,8,28),MAT.acad2),0,hz0,top-1,0);
   const dm=new THREE.Mesh(new THREE.SphereGeometry(dr,28,14,0,Math.PI*2,0,Math.PI/2),LMK==='dome'&&(hash(s[0])%3===0)?new THREE.MeshStandardMaterial({color:0xd8b24a,metalness:.8,roughness:.25}):LMK==='dome'?PM:M('#dcd6c8'));add(dm,0,hz0,top+7,0);
   add(new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,5,10),trimM),0,hz0,top+7+dr-.5,0)}
  if(LMK==='chapel'){const sp=new THREE.Mesh(boxUV(8,26,8,16),MAT.acad2);add(sp,0,hz0+19,base,0);const cn=new THREE.Mesh(new THREE.ConeGeometry(5.5,30,4),roofM);cn.rotation.y=Math.PI/4;add(cn,0,hz0+19,base+26+15,0);
   const rose=new THREE.Mesh(new THREE.CircleGeometry(4,20),new THREE.MeshStandardMaterial({color:0x2a3c6a,emissive:new THREE.Color(NIGHT?0xc78a3a:0),emissiveIntensity:NIGHT?.9:0}));const[x2,z2]=W(0,hz0+19+4.06);rose.position.set(x2,base+20,z2);rose.rotation.y=yawW(0);G.add(rose)}
  if(LMK==='campanile'){const ct=new THREE.Mesh(boxUV(7,62,7,16),MAT.acad2);add(ct,-30,hz0+22,base,0);const open=new THREE.Mesh(new THREE.BoxGeometry(7.6,6,7.6),new THREE.MeshStandardMaterial({color:0x222,transparent:true,opacity:.55}));add(open,-30,hz0+22,base+65,0);
   const cn=new THREE.Mesh(new THREE.ConeGeometry(5.6,14,4),ST.tile?tileM:roofM);cn.rotation.y=Math.PI/4;add(cn,-30,hz0+22,base+68+7,0)}}
 // ---- athletics village by the stadium (arena, indoor practice, practice fields) ----
 {const az=(1.2+.38)*u,ax=(hash(s[0]+'ar')%2?-1:1)*.55*u;const[x,z]=W(ax,az);if(dry(x,z)){const y=H(x,z)-.5,ar=stars>=4&&!fcs?30:22;taken.push([ax,az,ar]);
   const atx=canvasTex(512,64,(c,w,h)=>{c.fillStyle=ST.wall2;c.fillRect(0,0,w,h);c.fillStyle='#2b3542';c.fillRect(0,18,w,26);c.fillStyle='rgba(160,190,220,.35)';c.fillRect(0,18,w,8);c.fillStyle=ST.trim;for(let k=0;k<w;k+=32)c.fillRect(k,14,5,34)});atx.wrapS=THREE.RepeatWrapping;atx.repeat.set(3,1);
   add(new THREE.Mesh(new THREE.CylinderGeometry(ar,ar+1,16,40),new THREE.MeshStandardMaterial({map:atx,roughness:.8,emissive:new THREE.Color(NIGHT?0x553f22:0)})),ax,az,y+8,0);
   const rf=new THREE.Mesh(new THREE.SphereGeometry(ar+1,40,10,0,Math.PI*2,0,Math.PI*.22),M('#c9ccd1',{metalness:.4,roughness:.4}));add(rf,ax,az,y+16-((ar+1)*(1-Math.cos(Math.PI*.22))),0);
   const band=new THREE.Mesh(new THREE.CylinderGeometry(ar+1.25,ar+1.25,2.4,40,1,true),new THREE.MeshStandardMaterial({color:P,emissive:NIGHT?P:new THREE.Color(0),emissiveIntensity:NIGHT?.35:0,side:THREE.DoubleSide}));add(band,ax,az,y+14,0)}
  const px=-ax,pz=az;const[x2,z2]=W(px,pz);if(dry(x2,z2)&&!fcs){const y=H(x2,z2)-.5,L=70,Wd=40;taken.push([px,pz,40]);add(new THREE.Mesh(boxUV(L,8,Wd,16),M('#b9bec5',{metalness:.3,roughness:.5})),px,pz,y,0);
   const bar=new THREE.Mesh(new THREE.CylinderGeometry(Wd/2,Wd/2,L,24,1,false,0,Math.PI),M('#e9ebee',{roughness:.5}));bar.rotation.z=Math.PI/2;const holder=new THREE.Group();holder.add(bar);bar.rotation.set(0,0,Math.PI/2);bar.rotation.x=-Math.PI/2;add(holder,px,pz,y+8,0)}
  // practice fields
  const fld=canvasTex(256,128,(c,w,h)=>{c.fillStyle='#4f8b36';c.fillRect(0,0,w,h);for(let k=0;k<12;k++){c.fillStyle=k%2?'#4a8433':'#55923a';c.fillRect(k*w/12,0,w/12,h)}c.strokeStyle='#f2f2ee';c.lineWidth=2;c.strokeRect(4,4,w-8,h-8);for(let k=1;k<12;k++){c.beginPath();c.moveTo(4+k*(w-8)/12,4);c.lineTo(4+k*(w-8)/12,h-4);c.stroke()}});
  for(let k=0;k<(fcs?1:2);k++){const fx=(k?.55:-.55)*u*(fcs?0:1),fz=(1.95+.36)*u;const[x3,z3]=W(fx,fz);if(fz/u>E||!dry(x3,z3))continue;taken.push([fx,fz,45]);const m=new THREE.Mesh(new THREE.PlaneGeometry(110,52),new THREE.MeshStandardMaterial({map:fld,roughness:.95}));m.rotation.x=-Math.PI/2;m.rotation.z=yawW(0);m.position.set(x3,H(x3,z3)+.25,z3);G.add(m);
   for(const e of[-1,1]){const[x4,z4]=W(fx+e*56,fz);const gp=new THREE.Mesh(new THREE.BoxGeometry(.4,10,6),M('#f2d23a'));gp.position.set(x4,H(x4,z4)+5,z4);gp.rotation.y=yawW(0);G.add(gp)}}}
 // ---- dorms + dining (east of the stadium) ----
 {const n=Math.round(3+stars);for(let i=0;i<n;i++){const lx=(1.2+.2+(i%2)*.42)*u,lz=(-.85+Math.floor(i/2)*.55)*u;if(lx/u>E||Math.abs(lz/u)>E-.1||!free(lx,lz,22))continue;
   const fl=4+Math.floor(r()*(stars>=4?7:4));bld(lx,lz,40+r()*14,18,fl*3.6,{mat:MAT.dorm,flat:ST.flat||fl>6,yaw:Math.PI/2})}}
 // ---- campus corner: the strip of shops and restaurants (west of the stadium, main street) ----
 const awn=['#b5121b','#1d4f8a','#2e6b3a','#d07a1a','#5a2d82','#222'];
 {const mx=-1.95*u;let i=0;for(const side of[-1,1]){let lz=-1.0*u;while(lz<1.05*u){const w=11+r()*7,h=6.5+Math.floor(r()*3)*3.4,d=16,lx=mx+side*16;const cz=lz+w/2;lz+=w+.6;if(!free(lx,cz,5))continue;const[x,z]=W(lx,cz);if(!dry(x,z))continue;i++;
   const mat=new THREE.MeshStandardMaterial().copy(MAT.shop);mat.color=new THREE.Color().setHSL(.02+r()*.1,.25+r()*.25,.55+r()*.3);
   bld(lx,cz,w,d,h,{mat,flat:1,yaw:side<0?Math.PI/2:-Math.PI/2});
   const aw=new THREE.Mesh(new THREE.BoxGeometry(w-1.2,.4,3.2),new THREE.MeshStandardMaterial({color:i%3===0?P:new THREE.Color(awn[Math.floor(r()*awn.length)]),emissive:NIGHT?new THREE.Color(0x221100):new THREE.Color(0)}));
   add(aw,lx-side*(d/2+1.6),cz,H(x,z)+3.6,side<0?Math.PI/2:-Math.PI/2)}}
  // light poles with school-color banners down main street, parked cars
  const pg=new THREE.CylinderGeometry(.22,.28,9,6);pg.translate(0,4.5,0);const bnG=new THREE.PlaneGeometry(1.4,2.6);bnG.translate(.8,6.5,0);
  const bm=[new THREE.MeshStandardMaterial({color:P,side:THREE.DoubleSide}),new THREE.MeshStandardMaterial({color:Q,side:THREE.DoubleSide})];
  const lamp=new THREE.MeshStandardMaterial({color:0xfff1c8,emissive:new THREE.Color(NIGHT?0xffe2a0:0),emissiveIntensity:NIGHT?1.2:0});
  for(let k=0;k<16;k++){const lz=(-1.0+k*.135)*u;for(const sd of[-1,1]){const lx=mx+sd*8.5;const[x,z]=W(lx,lz);if(!dry(x,z))continue;const y=H(x,z);add(new THREE.Mesh(pg,M('#2c2f33',{metalness:.5})),lx,lz,y,0);add(new THREE.Mesh(bnG,bm[k%2]),lx,lz,y,sd<0?0:Math.PI);const lb=new THREE.Mesh(new THREE.SphereGeometry(.6,8,6),lamp);add(lb,lx,lz,y+9.2,0)}}
  const cg=new THREE.BoxGeometry(4.4,1.5,2.1);cg.translate(0,.75,0);const pal=['#f2f2f0','#1c1d20','#8d9196','#b5121b','#1d3f8a','#c9c3b4','#2e5b3a'];for(let k=0;k<22;k++){if(r()<.35)continue;const lz=(-1.0+k*.1)*u,sd=k%2?1:-1,lx=mx+sd*3.2;const[x,z]=W(lx,lz);if(!dry(x,z))continue;add(new THREE.Mesh(cg,M(pal[Math.floor(r()*pal.length)],{metalness:.35,roughness:.4})),lx,lz,H(x,z)+.3,Math.PI/2)}}
 // ---- greek row: big houses with white columns ----
 {for(let i=0;i<8;i++){const lx=(1.95+.2+(i%2)*.36)*u,lz=(1.32+Math.floor(i/2)*.3)*u;if(lx/u>E||lz/u>E-.05||!free(lx,lz,14))continue;bld(lx,lz,22,18,10,{mat:i%2?MAT.acad:MAT.acad2,portico:1,yaw:i%2?-Math.PI/2:Math.PI/2})}}
 // ---- a signature extra for every school: water tower, bell, observatory, hillside letter ----
 {const pick=hash(s[0]+'x')%4,ex=-(1.95+.4)*u,ez=-(1.2+.4)*u;const[x,z]=W(ex,ez);
  if((pick===0||b.plains)&&dry(x,z)&&free(ex,ez,12)){const y=H(x,z);taken.push([ex,ez,12]);const lg=new THREE.CylinderGeometry(.5,.5,30,6);for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4;add(new THREE.Mesh(lg,M('#c7c9cc',{metalness:.5})),ex+Math.cos(a)*5,ez+Math.sin(a)*5,y+15,0)}
   const tk=new THREE.Mesh(new THREE.SphereGeometry(8,24,16),PM);tk.scale.y=.8;add(tk,ex,ez,y+34,0);const bandT=new THREE.Mesh(new THREE.CylinderGeometry(8.05,8.05,2.6,24,1,true),QM);add(bandT,ex,ez,y+34,0)}
  else if(pick===1&&dry(x,z)&&free(ex,ez,12)){const y=H(x,z);bld(ex,ez,16,16,10,{flat:1,mat:MAT.acad2});const ob=new THREE.Mesh(new THREE.SphereGeometry(7,24,12,0,Math.PI*2,0,Math.PI/2),M('#dfe3e8',{metalness:.6,roughness:.3}));add(ob,ex,ez,Hm(x,z,16,16)+10.4,0)}
  else if(pick===2&&dry(x,z)&&free(ex,ez,10)){const y=H(x,z);taken.push([ex,ez,10]);const fr=new THREE.Mesh(boxUV(6,14,3,8),MAT.acad2);add(fr,ex,ez,y,0);const bell=new THREE.Mesh(new THREE.CylinderGeometry(1,2.2,3,14),new THREE.MeshStandardMaterial({color:0xb08a3a,metalness:.85,roughness:.3}));add(bell,ex,ez,y+15.5,0);const cap=new THREE.Mesh(new THREE.ConeGeometry(4,4,4),roofM);cap.rotation.y=Math.PI/4;add(cap,ex,ez,y+19,0)}
  else if(dry(x,z)&&free(ex,ez,14)){// victory column with a school-color flame
   const y=H(x,z);taken.push([ex,ez,10]);add(new THREE.Mesh(boxUV(8,2,8,8),trimM),ex,ez,y,0);add(new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.9,26,14),trimM),ex,ez,y+15,0);const fl=new THREE.Mesh(new THREE.ConeGeometry(1.8,4,10),new THREE.MeshStandardMaterial({color:P,emissive:P,emissiveIntensity:NIGHT?.9:.3}));add(fl,ex,ez,y+30,0)}
  // mountain and desert schools: a big white letter on the nearest hillside
  if(b.mtn||b.hills&&hash(s[0]+'L')%3===0){let best=null;for(let k=0;k<36;k++){const a=k/36*Math.PI*2,d=(E+1.6)*u;const hx=Math.cos(a)*d,hz=Math.sin(a)*d,h=H(hx,hz);if(h>2&&(!best||h>best[2]))best=[hx,hz,h,a]}
   if(best){const ch=(s[0].match(/[A-Z]/)||['U'])[0];const lt=canvasTex(128,128,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#f6f6f2';c.font='bold 120px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(ch,w/2,h/2+6)});
    const m=new THREE.Mesh(new THREE.PlaneGeometry(70,70),new THREE.MeshStandardMaterial({map:lt,transparent:true,emissive:new THREE.Color(NIGHT?0x777777:0),emissiveMap:lt,side:THREE.DoubleSide,depthWrite:false}));
    const[hx,hz]=[best[0]*.96,best[1]*.96];m.position.set(hx,H(hx,hz)+20,hz);m.lookAt(0,H(hx,hz)-30,0);G.add(m)}}}
 // ---- neighborhoods: houses on every block that's left, yards, street trees ----
 {const blocks=[];const edges=[-E,...[...LINES].reverse().map(v=>-v),...LINES,E];for(let i=0;i<edges.length-1;i++)for(let j=0;j<edges.length-1;j++){const x0=edges[i],x1=edges[i+1],z0=edges[j],z1=edges[j+1];blocks.push([x0,x1,z0,z1])}
  const hb=[],roofs=[],treesH=[];const hc=['#e9e4d6','#c9d3d9','#d8c3a0','#b7c4a8','#f0ead8','#c8b49a','#9fb0be','#e6d2b5'],rc=['#3e434b','#5a4a3e','#6b3a2e','#4b5560','#2f3338'];
  blocks.forEach(([x0,x1,z0,z1])=>{const cx=(x0+x1)/2,cz=(z0+z1)/2;if(Math.abs(cx)<1.2&&Math.abs(cz)<1.2)return; // stadium + lots
   if(inQuad(cx,cz))return;const sp=15/u;for(const inset of[.075,.2])for(const side of[0,1,2,3]){if(inset>.1&&Math.min(x1-x0,z1-z0)<.5)continue;const along=side<2?[x0+.07,x1-.07]:[z0+.07,z1-.07];for(let t=along[0];t<along[1];t+=sp){let lx,lz,yaw;
     if(side===0){lx=t;lz=z0+inset;yaw=0}else if(side===1){lx=t;lz=z1-inset;yaw=Math.PI}else if(side===2){lz=t;lx=x0+inset;yaw=Math.PI/2}else{lz=t;lx=x1-inset;yaw=-Math.PI/2}
     const LX=lx*u,LZ=lz*u;if(!free(LX,LZ,6.5))continue;const[x,z]=W(LX,LZ);if(!dry(x,z))continue;taken.push([LX,LZ,6]);const w=9+r()*4,d=11+r()*4,h=4.5+r()*(r()<.3?4:1.5),y=Hm(x,z,w,d)-.4;hb.push([x,y,z,w,h,d,yawW(yaw)]);roofs.push([x,y+h,z,w,d,yawW(yaw)]);
     if(r()<.55){const tx=LX+(side>1?(side===2?14:-14):(r()-.5)*8),tz=LZ+(side<2?(side===0?14:-14):(r()-.5)*8);const[a,c]=W(tx,tz);if(dry(a,c))treesH.push([a,H(a,c),c])}}}});
  const o=new THREE.Object3D(),col=new THREE.Color();
  if(hb.length){const im=new THREE.InstancedMesh(UNIT,new THREE.MeshStandardMaterial({roughness:.85}),hb.length);hb.forEach((q,i)=>{o.position.set(q[0],q[1],q[2]);o.scale.set(q[3],q[4]+.4,q[5]);o.rotation.set(0,q[6],0);o.updateMatrix();im.setMatrixAt(i,o.matrix);col.set(hc[Math.floor(r()*hc.length)]);im.setColorAt(i,col)});G.add(im);
   const rm=new THREE.InstancedMesh(GABLE,new THREE.MeshStandardMaterial({roughness:.8}),roofs.length);roofs.forEach((q,i)=>{o.position.set(q[0],q[1]+.4,q[2]);o.scale.set(q[3]+1.2,3.2,q[4]+1.2);o.rotation.set(0,q[5],0);o.updateMatrix();rm.setMatrixAt(i,o.matrix);col.set(rc[Math.floor(r()*rc.length)]);rm.setColorAt(i,col)});G.add(rm);
   if(NIGHT){const wl=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.6,1.4),new THREE.MeshBasicMaterial({color:0xffd58a}),hb.length);let c=0;hb.forEach(q=>{if(r()<.4)return;o.position.set(q[0]+Math.sin(q[6])*(q[5]/2+.06),q[1]+2.6,q[2]+Math.cos(q[6])*(q[5]/2+.06));o.scale.set(1,1,1);o.rotation.set(0,q[6],0);o.updateMatrix();wl.setMatrixAt(c++,o.matrix)});wl.count=c;G.add(wl)}}
  // street trees along the ring road and boulevard
  for(const v of[-1.2,1.2])for(let t=-E+.1;t<E;t+=.11){for(const[a,c] of[[v+.06,t],[t,v+.06],[v-.06,t],[t,v-.06]]){if(Math.abs(a)<1.17&&Math.abs(c)<1.17)continue;if(inQuad(a,c))continue;const[x,z]=W(a*u,c*u);if(dry(x,z))treesH.push([x,H(x,z),z])}}
  if(treesH.length){const tg=new THREE.IcosahedronGeometry(4.2,0);tg.translate(0,8,0);const tm=new THREE.InstancedMesh(tg,M(b.desert?'#6f7f3a':'#3f6b2c'),treesH.length);const kg=new THREE.CylinderGeometry(.35,.5,5,5);kg.translate(0,2.5,0);const km=new THREE.InstancedMesh(kg,M('#5b4330'),treesH.length);
   treesH.forEach((t,i)=>{o.position.set(...t);const sc=.75+r()*.5;o.scale.set(sc,sc*(.9+r()*.3),sc);o.rotation.set(0,r()*6,0);o.updateMatrix();tm.setMatrixAt(i,o.matrix);km.setMatrixAt(i,o.matrix)});G.add(tm,km)}}
 return E*u}

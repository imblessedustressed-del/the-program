// Bowl and neutral-site venues (owner, Dec 29, 2026: "stadiums built that we only play in bowl games").
// Same layout as a schools.js entry so stad.js can build them:
// [name, end-zone word, 'VENUE', '', city, state, capacity, color1, color2, stars, stadium name]
// Original names and colors only, no real bowl or stadium branding.
const VENUES=[
 ['Rosewood Bowl','ROSEWOOD','VENUE','','Pasadena','CA',89702,'#b0123a','#1f4e8c',6,'Arroyo Rose Stadium'],
 ['Sugarcane Bowl','SUGARCANE','VENUE','','New Orleans','LA',73208,'#1d3f8f','#d9b44a',6,'Crescent City Dome'],
 ['Tangerine Bowl','TANGERINE','VENUE','','Orlando','FL',65194,'#f28a1a','#1a7a3e',5,'Citrus Park Stadium'],
 ['Cotton Gin Bowl','COTTON GIN','VENUE','','Dallas','TX',80000,'#c8102e','#1c2c5b',6,'Big D Dome'],
 ['Peachtree Bowl','PEACHTREE','VENUE','','Atlanta','GA',71000,'#f08a5d','#2b2d6e',6,'Peach Dome'],
 ['Sombrero Bowl','SOMBRERO','VENUE','','Glendale','AZ',63400,'#d4502a','#1f6f6b',5,'Desert Sun Dome'],
 ['Orange Grove Bowl','ORANGE GROVE','VENUE','','Miami Gardens','FL',65326,'#f47b20','#0a6e5c',6,'Biscayne Bay Stadium'],
 ['Swamp Bowl','SWAMP','VENUE','','Jacksonville','FL',67164,'#2e5e2a','#c9a227',4,'St. Johns River Stadium'],
 ['Riverwalk Bowl','RIVERWALK','VENUE','','San Antonio','TX',64000,'#1d6fa5','#e1a729',4,'Alamo City Dome'],
 ['Mistletoe Bowl','MISTLETOE','VENUE','','Fort Worth','TX',45000,'#1f7a3a','#b5122b',3,'Stockyards Stadium'],
 ['Sunburst Bowl','SUNBURST','VENUE','','El Paso','TX',51500,'#f2a900','#a3271f',3,'Franklin Mountain Stadium'],
 ['Freedom Bell Bowl','FREEDOM BELL','VENUE','','Philadelphia','PA',69176,'#1c3f94','#c8102e',4,'Liberty River Stadium'],
 ['Neon Jackpot Bowl','NEON JACKPOT','VENUE','','Paradise','NV',65000,'#e0218a','#18b5c9',5,'Neon Desert Dome'],
 ['Honky Tonk Bowl','HONKY TONK','VENUE','','Nashville','TN',69143,'#c47a2c','#1b1b1b',4,'Music Row Stadium'],
 ['Big Apple Bowl','BIG APPLE','VENUE','','Bronx','NY',46537,'#c8102e','#0c2340',4,'Bronx River Park'],
 ['Lone Star Bowl','LONE STAR','VENUE','','Houston','TX',72220,'#0b2a5b','#b31b1b',5,'Gulf Coast Dome'],
 ['Mayo Jar Bowl','MAYO JAR','VENUE','','Charlotte','NC',74867,'#1a9bd7','#f2f2f2',4,'Queen City Stadium'],
 ['Stars and Stripes Bowl','STARS & STRIPES','VENUE','','Annapolis','MD',34000,'#0c2340','#b31b1b',3,'Severn River Stadium'],
 ['Iron City Bowl','IRON CITY','VENUE','','Pittsburgh','PA',68400,'#1b1b1b','#f2b705',4,'Three Rivers Field'],
 ['Bayou Bash Bowl','BAYOU BASH','VENUE','','Shreveport','LA',50000,'#5b2a86','#e0a526',3,'Red River Bayou Stadium'],
 ['Anchors Aweigh Bowl','ANCHORS AWEIGH','VENUE','','Norfolk','VA',30000,'#0c2a5a','#c9b27c',3,'Harbor Point Stadium'],
 ['Magnolia Bowl','MAGNOLIA','VENUE','','Mobile','AL',25450,'#e8d9c4','#2e5e2a',3,'Mobile Bay Stadium'],
 ['Seashell Bowl','SEASHELL','VENUE','','Boca Raton','FL',30000,'#f2b8a0','#1a8fa8',3,'Seashell Stadium by the Sea'],
 ['Green Chile Bowl','GREEN CHILE','VENUE','','Albuquerque','NM',39224,'#4a8a2a','#c8102e',3,'Sandia Mesa Stadium'],
 ['Aloha Bowl','ALOHA','VENUE','','Honolulu','HI',50000,'#0a7f86','#f5c542',4,'Diamond Head Stadium'],
 ['Spud Bowl','SPUD','VENUE','','Boise','ID',36387,'#8a5a2b','#2a4d8f',3,'Snake River Stadium'],
 ['Prairie Dog Bowl','PRAIRIE DOG','VENUE','','Lubbock','TX',60454,'#b5832b','#1b1b1b',3,'Caprock Stadium'],
 ['Hollywood Bowl','HOLLYWOOD','VENUE','','Los Angeles','CA',70240,'#d4af37','#1b1b1b',5,'Sunset Boulevard Stadium'],
 ['Boardwalk Bowl','BOARDWALK','VENUE','','Atlantic City','NJ',30000,'#1a8fa8','#e94e1b',3,'Steel Pier Stadium'],
 ['Hope Bowl','HOPE','VENUE','','Memphis','TN',58325,'#1f4e8c','#7fb3e0',3,'Beale Street Stadium'],
 ['Gridiron Grits Bowl','GRIDIRON GRITS','VENUE','','Columbia','SC',77559,'#e0c27a','#6b1f1f',3,'Congaree Stadium'],
 ['Bluegrass Bowl','BLUEGRASS','VENUE','','Louisville','KY',60800,'#1f5aa6','#2e7d32',3,'Derby City Stadium'],
 ['Desert Mirage Bowl','DESERT MIRAGE','VENUE','','Tucson','AZ',50782,'#c1662d','#2b8a8a',3,'Saguaro Stadium'],
 ['Snowcap Bowl','SNOWCAP','VENUE','','Salt Lake City','UT',51444,'#e8eef5','#1f3f7a',3,'Wasatch Peaks Stadium'],
 ['Crab Pot Bowl','CRAB POT','VENUE','','Baltimore','MD',71008,'#c8102e','#e8b923',4,'Inner Harbor Stadium'],
 ['Pinstripe Pines Bowl','PINSTRIPE PINES','VENUE','','New York','NY',62500,'#0c2340','#c4ced4',4,'Hudson River Field'],
 ['Motor City Bowl','MOTOR CITY','VENUE','','Detroit','MI',65000,'#1d4f91','#b0b7bc',4,'Woodward Avenue Dome'],
 ['Cactus Flower Bowl','CACTUS FLOWER','VENUE','','Tempe','AZ',53599,'#e0457b','#3a7d44',3,'Papago Buttes Stadium'],
 ['Liberty Bell Bowl','LIBERTY BELL','VENUE','','Boston','MA',65878,'#1c3f94','#b5975a',4,'Bunker Hill Stadium'],
 ['Independence Day Bowl','INDEPENDENCE DAY','VENUE','','Washington','DC',45000,'#b31b1b','#0c2340',4,'Potomac Stadium'],
 ['Gaslight Bowl','GASLIGHT','VENUE','','Cincinnati','OH',65515,'#e05a1b','#1b1b1b',3,'Ohio Riverfront Stadium'],
 ['Birmingham Steel Bowl','BIRMINGHAM STEEL','VENUE','','Birmingham','AL',47100,'#5a6470','#c8102e',3,'Red Mountain Stadium'],
 ['Camellia Bloom Bowl','CAMELLIA BLOOM','VENUE','','Montgomery','AL',25000,'#d6336c','#2e7d32',3,'Capitol Hill Stadium'],
 ['Bison Stampede Bowl','BISON STAMPEDE','VENUE','','Fargo','ND',19000,'#5a3a22','#e8b923',3,'Red River Valley Dome'],
 ['Sooner Schooner Bowl','SOONER SCHOONER','VENUE','','Oklahoma City','OK',45000,'#c8102e','#f2e8c9',4,'Bricktown Stadium'],
 ['Bayou Lantern Bowl','BAYOU LANTERN','VENUE','','Lafayette','LA',41426,'#f2a900','#3a2a6b',3,'Atchafalaya Stadium'],
 ['High Plains Bowl','HIGH PLAINS','VENUE','','Amarillo','TX',30000,'#b0763a','#1f4e8c',3,'Palo Duro Stadium'],
 ['Golden Grain Bowl','GOLDEN GRAIN','VENUE','','Wichita','KS',30000,'#d9a520','#4a2a1a',3,'Wheat Capital Stadium'],
 // title games and FCS neutral rounds
 ['National Championship','CHAMPIONSHIP','VENUE','','Dallas','TX',100000,'#1b1b1b','#d4af37',6,'Championship Stadium'],
 ['FCS Championship','FCS CHAMPIONSHIP','VENUE','','Frisco','TX',20500,'#0c2340','#d4af37',4,'Prairie Star Stadium'],
 ['FCS Semifinal','FCS SEMIFINAL','VENUE','','Chattanooga','TN',20668,'#0c2340','#e8b923',3,'Lookout Mountain Stadium'],
 ['FCS Quarterfinal','FCS QUARTERFINAL','VENUE','','Spokane','WA',16600,'#1f5aa6','#c8102e',3,'Inland Empire Stadium']
];
// a few venue cities the scenery tables don't know yet
if(typeof BIG_CITY!=='undefined'){['Detroit','Arlington','Glendale','Atlantic City','Frisco','Shreveport','Wichita','Amarillo','Lafayette','Fargo','Spokane','Washington','New York'].forEach(c=>BIG_CITY.add(c))}
if(typeof OCEAN!=='undefined'){OCEAN['Atlantic City']=1.4;OCEAN['Boca Raton']=1.3}
// Which venue a postseason game is played in. Home playoff rounds (first round, round of 16) return null.
function venueFor(post){if(!post)return null;const p=String(post);
 const byName=n=>VENUES.find(v=>v[0]===n)||null;
 if(/^NATIONAL CHAMPIONSHIP/i.test(p))return byName('National Championship');
 if(/^FCS CHAMPIONSHIP/i.test(p))return byName('FCS Championship');
 const m=p.match(/(?:Quarterfinal|Semifinal)\s*[—-]\s*(.+)$/);if(m)return byName(m[1].trim());
 if(/^Semifinal$/i.test(p))return byName('FCS Semifinal');
 if(/^Quarterfinal$/i.test(p))return byName('FCS Quarterfinal');
 return byName(p)}
// city on the second end zone, bowl name on the first (fieldTex paints s[0] and s[1])
VENUES.forEach(v=>{v[1]=v[4].toUpperCase()});
const isDome=v=>/Dome/.test(v[10]);
// Bowl-day dressing for a venue stadium: dome roof (domes), bowl ribbon board, sideline banners, entry marquee, flags.
function dressVenue(G,v,st,opt){opt=opt||{};if(!v||v[2]!=='VENUE'||!st)return;const P=v[7],Q=v[8],R=st.rimR,Y=st.rimY,N=typeof NIGHT!=='undefined'&&NIGHT;
 const lum=c=>{const n=parseInt(c.slice(1),16);return(n>>16)*.3+((n>>8)&255)*.59+(n&255)*.11},ink=lum(P)>150?'#111':'#fff';
 const sign=(w,h,txt,sub)=>canvasTex(1024,Math.round(1024*h/w),(x,W,H)=>{const g=x.createLinearGradient(0,0,W,0);g.addColorStop(0,P);g.addColorStop(.5,Q);g.addColorStop(1,P);x.fillStyle=g;x.fillRect(0,0,W,H);
  x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,H*.08,W,H*.84);x.strokeStyle='#ffd24a';x.lineWidth=H*.05;x.strokeRect(H*.04,H*.04,W-H*.08,H-H*.08);
  let fs=H*(sub?.5:.62);x.font='italic 900 '+fs+'px Impact,Arial Black,sans-serif';while(x.measureText(txt).width>W*.9&&fs>10){fs-=2;x.font='italic 900 '+fs+'px Impact,Arial Black,sans-serif'}
  x.textAlign='center';x.textBaseline='middle';x.lineWidth=fs*.08;x.strokeStyle='#000';x.strokeText(txt,W/2,H*(sub?.42:.52));x.fillStyle='#fff';x.fillText(txt,W/2,H*(sub?.42:.52));
  if(sub){x.font='700 '+H*.17+'px Arial';x.fillStyle='#ffd24a';x.fillText(sub,W/2,H*.8)}});
 const mat=t=>new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:new THREE.Color(N?0xffffff:0x222222),emissiveIntensity:N?.8:.25,side:THREE.FrontSide,roughness:.6});
 const twoFace=(m)=>{const b=m.clone();b.rotation.y=m.rotation.y+Math.PI;m.parent.add(b);return m};
 const NAME=v[0].toUpperCase();
 // 1) sideline banners above the rim, both sides, facing the field
 for(const sz of[1,-1]){const w=Math.min(110,R*RX*.9),h=w*.16,m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat(sign(w,h,NAME,v[10]+' · '+v[4].toUpperCase())));
  m.position.set(0,Y+h/2+5,sz*(R*RZ+1));if(sz>0)m.rotation.y=Math.PI;G.add(m);twoFace(m);
  for(const px of[-w/2,w/2]){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,h+8,6),M('#2b2d33'));pole.position.set(px,Y+h/2+1,sz*(R*RZ+1.5));G.add(pole)}}
 // 2) dome roof (open center keeps the field in view) with a ribbon board around the opening
 if(isDome(v)){const ri=R0IN+8,ro=R+3,seg=128,rings=10,pos=[],idx=[],uv=[];
  for(let j=0;j<=rings;j++){const t=j/rings,r=ri+(ro-ri)*t,y=Y+24-16*t*t;for(let i=0;i<=seg;i++){const a=i/seg*Math.PI*2;pos.push(Math.sin(a)*r*RX,y,Math.cos(a)*r*RZ);uv.push(i/seg*24,t*3)}}
  for(let j=0;j<rings;j++)for(let i=0;i<seg;i++){const a=j*(seg+1)+i,b=a+seg+1;idx.push(a,b,a+1,b,b+1,a+1)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
  const rt=canvasTex(128,128,(x,W,H)=>{x.fillStyle='#d9dde2';x.fillRect(0,0,W,H);x.fillStyle='#9aa1aa';x.fillRect(0,0,6,H);x.fillRect(0,0,W,4);x.fillStyle='rgba(255,255,255,.35)';x.fillRect(10,10,W-20,H-20)});rt.wrapS=rt.wrapT=THREE.RepeatWrapping;
  const roof=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:rt,side:THREE.DoubleSide,roughness:.5,metalness:.2,transparent:true,opacity:opt.glass?.14:.92,depthWrite:!opt.glass}));G.add(roof);
  const bt=canvasTex(2048,64,(x,W,H)=>{x.fillStyle='#0b0d12';x.fillRect(0,0,W,H);x.font='italic 900 44px Impact,Arial Black';x.textBaseline='middle';let k=0;for(let xx=10;xx<W;){const t=k++%2?v[4].toUpperCase():NAME;x.fillStyle=k%2?'#ffd24a':P==='#ffffff'?'#ddd':'#fff';x.fillText(t+'  ★  ',xx,H/2);xx+=x.measureText(t+'  ★  ').width}});bt.wrapS=THREE.RepeatWrapping;bt.repeat.set(3,1);
  const band=new THREE.Mesh(new THREE.CylinderGeometry(ri,ri,5,128,1,true),new THREE.MeshStandardMaterial({map:bt,emissiveMap:bt,emissive:new THREE.Color(0xffffff),emissiveIntensity:N?1:.6,side:THREE.DoubleSide}));band.scale.set(RX,1,RZ);band.position.y=Y+21.5;G.add(band);window.venueBand=bt}
 // 3) entry marquee outside the main gate
 {const w=46,h=12,m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat(sign(w,h,NAME,'WELCOME, FANS')));m.position.set(0,h/2+4,-(R*RZ+26));G.add(m);twoFace(m);
  for(const px of[-w/2+2,w/2-2]){const leg=new THREE.Mesh(new THREE.BoxGeometry(1.4,10,1.4),M('#2b2d33'));leg.position.set(px,5,-(R*RZ+26));G.add(leg)}}
 // 4) flags around the rim in the bowl's colors
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2,x=Math.sin(a)*(R+.5)*RX,z=Math.cos(a)*(R+.5)*RZ,pole=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,9,5),M('#c9ccd1'));pole.position.set(x,Y+4.5,z);G.add(pole);
  const f=new THREE.Mesh(new THREE.PlaneGeometry(4,2.4),new THREE.MeshStandardMaterial({color:i%2?P:Q,side:THREE.DoubleSide,emissive:new THREE.Color(i%2?P:Q),emissiveIntensity:N?.35:0}));f.position.set(x,Y+7.6,z);f.rotation.y=a+Math.PI/2;G.add(f)}}
// Bowl fireworks: venueFireworks(G,v,st) -> {burst(), show(seconds), update(dt)}. Bursts in the bowl's colors over the rim.
function venueFireworks(G,v,st){const MAX=2400,pos=new Float32Array(MAX*3),col=new Float32Array(MAX*3),vel=new Float32Array(MAX*3),life=new Float32Array(MAX);
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
 const pts=new THREE.Points(geo,new THREE.PointsMaterial({size:2.4,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));pts.frustumCulled=false;G.add(pts);
 const pal=[v[7],v[8],'#ffd24a','#ffffff'].map(c=>new THREE.Color(c));let k=0,auto=0,next=0;const R=st.rimR,Y=st.rimY;
 for(let i=0;i<MAX;i++)pos[i*3+1]=-999;
 function burst(){const a=Math.random()*Math.PI*2,rr=R*(.6+Math.random()*.5),cx=Math.sin(a)*rr*RX,cz=Math.cos(a)*rr*RZ,cy=Y+40+Math.random()*45,c=pal[Math.floor(Math.random()*pal.length)],n=160,sp=10+Math.random()*9;
  for(let j=0;j<n;j++){const i=k++%MAX,u=Math.random()*2-1,t=Math.random()*Math.PI*2,s=Math.sqrt(1-u*u);pos.set([cx,cy,cz],i*3);vel.set([s*Math.cos(t)*sp,u*sp,s*Math.sin(t)*sp],i*3);col.set([c.r,c.g,c.b],i*3);life[i]=1.4+Math.random()*.8}}
 function update(dt){if(auto>0){auto-=dt;next-=dt;if(next<=0){burst();if(Math.random()<.4)burst();next=.35+Math.random()*.6}}
  for(let i=0;i<MAX;i++){if(life[i]<=0)continue;life[i]-=dt;const f=Math.max(0,life[i]);pos[i*3]+=vel[i*3]*dt;pos[i*3+1]+=vel[i*3+1]*dt;pos[i*3+2]+=vel[i*3+2]*dt;vel[i*3+1]-=9*dt;vel[i*3]*=.985;vel[i*3+2]*=.985;
   if(life[i]<=0)pos[i*3+1]=-999;else{const d=Math.min(1,f);col[i*3]*=.995;col[i*3+1]*=.995;col[i*3+2]*=.993}}
  geo.attributes.position.needsUpdate=true;geo.attributes.color.needsUpdate=true}
 return{burst,show:s=>{auto=Math.max(auto,s);next=0},update}}
// Downtown around a bowl venue (called by stad.js buildScenery instead of a college town):
// paved stadium plaza, street grid with sidewalks, downtown towers that rise toward one side, hotels,
// low-rise blocks, street trees or palms, a fan-fest village in the bowl's colors and banner poles.
function buildVenueTown(G,b,r,H,R0,v){const N=typeof NIGHT!=='undefined'&&NIGHT,P=v[7],Q=v[8],E=R0*3.3,W=b.desert&&!/Vegas|Paradise/.test(v[4])?'desert':b.palms||b.desert?'warm':'cool';
 const add=m=>{G.add(m);return m},flat=(w,d,col,x,z,y,rot)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),col instanceof THREE.Material?col:M(col));m.rotation.x=-Math.PI/2;if(rot)m.rotation.z=rot;m.position.set(x,(y==null?H(x,z):y)+.08,z);return add(m)};
 const LOTS=[[1,1],[1,-1],[-1,1],[-1,-1]].map(([sx,sz])=>[sx*R0*.86,sz*R0*.76]),LW=R0*.5,LD=R0*.3,inLot=(x,z,pad)=>LOTS.some(([cx,cz])=>Math.abs(x-cx)<LW/2+pad&&Math.abs(z-cz)<LD/2+pad);
 const nearStad=(x,z,pad)=>(x*x)/((R0+pad)*(R0+pad))+(z*z)/((R0*.82+pad)*(R0*.82+pad))<1;
 // 1) plaza: light concrete ellipse with a darker ring walk
 {const g=new THREE.CircleGeometry(1,64);g.rotateX(-Math.PI/2);const pl=new THREE.Mesh(g,M(W==='desert'?'#b8a58a':'#a8a59e',{roughness:.95}));pl.scale.set(R0*1.12,1,R0*.95);pl.position.y=H(0,0)+.35;pl.material.polygonOffset=true;pl.material.polygonOffsetFactor=-2;add(pl);
  const rg=new THREE.RingGeometry(.93,1,64);rg.rotateX(-Math.PI/2);const ring=new THREE.Mesh(rg,M('#8f8a80'));ring.scale.set(R0*1.12,1,R0*.95);ring.position.y=H(0,0)+.4;add(ring)}
 // 2) street grid
 const S=R0*.62,lines=[];for(let k=1;k*S<E;k++){lines.push(k*S,-k*S)}
 const asphalt=M('#3b3d42',{roughness:.9}),walk=M('#b5b1a8');
 for(const L of lines){for(const vert of[0,1]){const segs=Math.ceil(E*2/40);for(let i=0;i<segs;i++){const t=-E+i*40+20,x=vert?L:t,z=vert?t:L;if(nearStad(x,z,6)||inLot(x,z,4))continue;
   const hgt=H(x,z);if(hgt<-.4&&(b.ocean||b.lake))continue;flat(vert?14:42,vert?42:14,walk,x,z,hgt);flat(vert?10:42,vert?42:10,asphalt,x,z,hgt+.03)}}}
 // 3) buildings on the blocks
 const win=canvasTex(64,256,(x,Wd,Hh)=>{x.fillStyle=N?'#1b1f27':'#b9c8d8';x.fillRect(0,0,Wd,Hh);for(let yy=3;yy<Hh;yy+=7)for(let xx=3;xx<Wd;xx+=7){if(N){if(Math.random()<.5){x.fillStyle=Math.random()<.6?'#ffe2a0':'#cfe2ff';x.fillRect(xx,yy,4,4)}}else{x.fillStyle=Math.random()<.5?'#e2ebf3':'#8fa6bd';x.fillRect(xx,yy,4,5)}}});win.wrapS=win.wrapT=THREE.RepeatWrapping;
 const glass=new THREE.MeshStandardMaterial({map:win,emissiveMap:win,emissive:new THREE.Color(N?0xffffff:0),emissiveIntensity:N?.9:0,roughness:.45,metalness:.1,color:W==='desert'?0xf3e4cc:0xffffff});
 const stoneT=canvasTex(64,128,(x,Wd,Hh)=>{x.fillStyle=W==='desert'?'#d7b98f':W==='warm'?'#e8e1d3':'#a9a49b';x.fillRect(0,0,Wd,Hh);for(let yy=6;yy<Hh;yy+=12)for(let xx=6;xx<Wd;xx+=14){x.fillStyle=N?(Math.random()<.45?'#ffd98f':'#2a2c31'):'#4b5561';x.fillRect(xx,yy,7,7)}});stoneT.wrapS=stoneT.wrapT=THREE.RepeatWrapping;
 const stone=new THREE.MeshStandardMaterial({map:stoneT,emissiveMap:stoneT,emissive:new THREE.Color(N?0xffffff:0),emissiveIntensity:N?.55:0,roughness:.85});
 const box=new THREE.BoxGeometry(1,1,1);box.translate(0,.5,0);const roofG=new THREE.BoxGeometry(1,1,1);roofG.translate(0,.5,0);
 const tall=[],low=[],tops=[];const dA=r()*Math.PI*2,dx=Math.cos(dA),dz=Math.sin(dA);
 for(let i=0;i<lines.length;i++)for(let j=0;j<lines.length;j++){const bx=[...lines].sort((a,b2)=>a-b2),cx0=bx[i],cz0=bx[j];
   for(const cx of[cx0+S/2])for(const cz of[cz0+S/2]){if(Math.abs(cx)>E||Math.abs(cz)>E)continue;
    const n=2+Math.floor(r()*3);for(let k=0;k<n;k++){const x=cx+(r()-.5)*S*.55,z=cz+(r()-.5)*S*.55,w=18+r()*26,d=18+r()*26;
     if(nearStad(x,z,w)||inLot(x,z,w*.7))continue;const g=H(x,z);if(g<-.4&&(b.ocean||b.lake))continue;
     const toward=(x*dx+z*dz)/E,dist=Math.hypot(x,z)/E,tallness=Math.max(0,toward)*(1-dist*.35);
     const far=Math.hypot(x,z)>R0*1.7,h=far&&tallness>.25&&r()<.8?50+r()*90+tallness*160:10+r()*(far?30:16);(h>45?tall:low).push([x,g-1,z,w,h,d,r()*.3]);if(h>45&&r()<.6)tops.push([x,g-1+h,z,w*.6,6+r()*14,d*.6])}}}
 const place=(arr,mat,geo)=>{const im=new THREE.InstancedMesh(geo,mat,arr.length),o=new THREE.Object3D();arr.forEach((q,i)=>{o.position.set(q[0],q[1],q[2]);o.scale.set(q[3],q[4],q[5]);o.rotation.y=q[6]||0;o.updateMatrix();im.setMatrixAt(i,o.matrix)});add(im);return im};
 if(tall.length)place(tall,glass,box);if(low.length)place(low,stone,box);if(tops.length)place(tops,M('#5d636c',{metalness:.4}),roofG);
 // red aircraft lights on the tallest towers at night
 if(N)tall.filter(q=>q[4]>140).forEach(q=>{const l=new THREE.Mesh(new THREE.SphereGeometry(1.2,6,4),new THREE.MeshBasicMaterial({color:0xff2a2a}));l.position.set(q[0],q[1]+q[4]+1,q[2]);add(l)});
 // 4) street trees / palms along the avenues
 {const pts=[];for(const L of lines)for(let t=-E+20;t<E;t+=34)for(const vert of[0,1]){const x=vert?L+9:t,z=vert?t:L+9;if(nearStad(x,z,8)||inLot(x,z,4))continue;const g=H(x,z);if(g<-.4&&(b.ocean||b.lake))continue;pts.push([x,g,z])}
  const o=new THREE.Object3D();if(W!=='cool'){const tg=new THREE.CylinderGeometry(.35,.55,14,5);tg.translate(0,7,0);const lg=new THREE.ConeGeometry(5,2.5,7);lg.translate(0,14.5,0);
   const a=new THREE.InstancedMesh(tg,M('#7a5a3a'),pts.length),c=new THREE.InstancedMesh(lg,M('#2f6b2a'),pts.length);pts.forEach((p,i)=>{o.position.set(...p);o.scale.setScalar(.8+r()*.4);o.rotation.y=r()*6;o.updateMatrix();a.setMatrixAt(i,o.matrix);c.setMatrixAt(i,o.matrix)});add(a);add(c)}
  else{const tg=new THREE.IcosahedronGeometry(4.5,0);tg.translate(0,7,0);const a=new THREE.InstancedMesh(tg,M('#3d6a2c'),pts.length);pts.forEach((p,i)=>{o.position.set(...p);o.scale.setScalar(.8+r()*.4);o.updateMatrix();a.setMatrixAt(i,o.matrix)});add(a)}}
 // 5) fan-fest village in the bowl's colors on the plaza in front of the main gate
 {const tg=new THREE.ConeGeometry(4.6,4,4);tg.rotateY(Math.PI/4);tg.translate(0,6,0);const lg=new THREE.BoxGeometry(6.4,4,6.4);lg.translate(0,2,0);const pts=[];
  for(let i=0;i<26;i++){const x=(r()-.5)*R0*.9,z=-R0*(.86+r()*.14);if(inLot(x,z,5))continue;pts.push([x,H(x,z),z])}
  const o=new THREE.Object3D(),roof=new THREE.InstancedMesh(tg,new THREE.MeshStandardMaterial({roughness:.7}),pts.length),base=new THREE.InstancedMesh(lg,M('#eeeeea',{transparent:true,opacity:.55}),pts.length),col=new THREE.Color();
  pts.forEach((p,i)=>{o.position.set(...p);o.rotation.y=0;o.scale.setScalar(1);o.updateMatrix();roof.setMatrixAt(i,o.matrix);base.setMatrixAt(i,o.matrix);roof.setColorAt(i,col.set(i%3===0?'#ffffff':i%3===1?P:Q))});add(roof);add(base)}
 // 6) banner poles in bowl colors ringing the plaza
 for(let i=0;i<24;i++){const a=i/24*Math.PI*2,x=Math.cos(a)*R0*1.08,z=Math.sin(a)*R0*.92;if(inLot(x,z,2))continue;const g=H(x,z);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.25,.3,13,5),M('#7d8188',{metalness:.5}));pole.position.set(x,g+6.5,z);add(pole);
  const ban=new THREE.Mesh(new THREE.PlaneGeometry(2.4,6),new THREE.MeshStandardMaterial({color:i%2?P:Q,side:THREE.DoubleSide,emissive:new THREE.Color(i%2?P:Q),emissiveIntensity:N?.35:0}));ban.position.set(x+1.3*Math.cos(a+Math.PI/2),g+9.5,z+1.3*Math.sin(a+Math.PI/2));ban.rotation.y=-a;add(ban)}
 // 7) beyond downtown: a few far city towers so the skyline continues past the grid
 if(b.city){const far=[];for(let i=0;i<40;i++){const a=dA+(r()-.5)*1.3,d=E+150+r()*600,x=Math.cos(a)*d,z=Math.sin(a)*d,g=H(x,z);if(g<-.4&&(b.ocean||b.lake))continue;far.push([x,g-2,z,24+r()*30,60+r()*200,24+r()*30,r()])}place(far,glass,box)}}

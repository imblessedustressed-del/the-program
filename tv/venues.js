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
 // 1) no paved plaza (owner: it covered the field); PA/PB only mark the open apron around the stadium
 const PA=R0*.93,PB=R0*.72,inPlaza=(x,z,pad)=>(x*x)/((PA+pad)*(PA+pad))+(z*z)/((PB+pad)*(PB+pad))<1,SZ=(R0-40)*.62;
 const tentZone=(x,z,pad)=>Math.abs(x)<R0*.42+pad&&z<-SZ+pad&&z>-PB-pad;
 // 2) street grid
 const S=R0*.62,lines=[];for(let k=1;k*S<E;k++){lines.push(k*S,-k*S)}
 const asphalt=M('#3b3d42',{roughness:.9}),walk=M('#b5b1a8');
 for(const L of lines){for(const vert of[0,1]){const segs=Math.ceil(E*2/40);for(let i=0;i<segs;i++){const t=-E+i*40+20,x=vert?L:t,z=vert?t:L;if(nearStad(x,z,6)||inLot(x,z,4))continue;
   const hgt=H(x,z);if(hgt<-.6&&(b.ocean||b.lake))continue;flat(vert?14:42,vert?42:14,walk,x,z,hgt);flat(vert?10:42,vert?42:10,asphalt,x,z,hgt+.03)}}}
 // 3) buildings on the blocks: real-scale facades (cityBuildings below)
 const specs=[];const dA=r()*Math.PI*2,dx=Math.cos(dA),dz=Math.sin(dA),style=W;
 for(let i=0;i<lines.length;i++)for(let j=0;j<lines.length;j++){const bx=[...lines].sort((a,b2)=>a-b2),cx=bx[i]+S/2,cz=bx[j]+S/2;if(Math.abs(cx)>E||Math.abs(cz)>E)continue;
    const n=2+Math.floor(r()*3);for(let k=0;k<n;k++){const x=cx+(r()-.5)*S*.55,z=cz+(r()-.5)*S*.55,w=18+r()*24,d=18+r()*24;
     if(nearStad(x,z,w)||inLot(x,z,w*.7)||inPlaza(x,z,w*.7)||tentZone(x,z,w*.7))continue;const g=H(x,z);if(g<-.6&&(b.ocean||b.lake))continue;if((b.ocean||b.lake)&&[[w,d],[-w,d],[w,-d],[-w,-d]].some(([u,q])=>H(x+u/2,z+q/2)<-.6))continue;
     const toward=(x*dx+z*dz)/E,dist=Math.hypot(x,z)/E,tallness=Math.max(0,toward)*(1-dist*.35),far=Math.hypot(x,z)>R0*1.7;
     const h=far&&tallness>.25&&r()<.8?50+r()*90+tallness*160:far?12+r()*34:8+r()*16;
     specs.push({x,y:g-.5,z,w,d,h,rot:Math.round(r()*2)*.0+(r()<.15?r()*.3:0),kind:h>48?'tower':h>22?'mid':'low',style})}}
 cityBuildings(G,specs,r,N);
 // 4) street trees / palms along the avenues
 {const pts=[];for(const L of lines)for(let t=-E+20;t<E;t+=34)for(const vert of[0,1]){const x=vert?L+9:t,z=vert?t:L+9;if(nearStad(x,z,8)||inLot(x,z,8)||inPlaza(x,z,6))continue;const g=H(x,z);if(g<-.6&&(b.ocean||b.lake))continue;pts.push([x,g,z])}
  const o=new THREE.Object3D();if(W!=='cool'){const tg=new THREE.CylinderGeometry(.35,.55,14,5);tg.translate(0,7,0);const lg=new THREE.ConeGeometry(5,2.5,7);lg.translate(0,14.5,0);
   const a=new THREE.InstancedMesh(tg,M('#7a5a3a'),pts.length),c=new THREE.InstancedMesh(lg,M('#2f6b2a'),pts.length);pts.forEach((p,i)=>{o.position.set(...p);o.scale.setScalar(.8+r()*.4);o.rotation.y=r()*6;o.updateMatrix();a.setMatrixAt(i,o.matrix);c.setMatrixAt(i,o.matrix)});add(a);add(c)}
  else{const tg=new THREE.IcosahedronGeometry(4.5,0);tg.translate(0,7,0);const a=new THREE.InstancedMesh(tg,M('#3d6a2c'),pts.length);pts.forEach((p,i)=>{o.position.set(...p);o.scale.setScalar(.8+r()*.4);o.updateMatrix();a.setMatrixAt(i,o.matrix)});add(a)}}
 // 5) fan-fest village in the bowl's colors on the plaza in front of the main gate
 {const tg=new THREE.ConeGeometry(4.6,4,4);tg.rotateY(Math.PI/4);tg.translate(0,6,0);const lg=new THREE.BoxGeometry(6.4,4,6.4);lg.translate(0,2,0);const pts=[];
  const z0=-SZ-10,z1=-PB+8;for(let row=0;z0-row*10>z1;row++)for(let x=-R0*.4;x<=R0*.4;x+=9){const z=z0-row*10;if(Math.abs(x)<26||!inPlaza(x,z,-5)||inLot(x,z,6))continue;pts.push([x,H(0,0)+.1,z])}
  const o=new THREE.Object3D(),roof=new THREE.InstancedMesh(tg,new THREE.MeshStandardMaterial({roughness:.7}),pts.length),base=new THREE.InstancedMesh(lg,M('#eeeeea',{transparent:true,opacity:.55}),pts.length),col=new THREE.Color();
  pts.forEach((p,i)=>{o.position.set(...p);o.rotation.y=0;o.scale.setScalar(1);o.updateMatrix();roof.setMatrixAt(i,o.matrix);base.setMatrixAt(i,o.matrix);roof.setColorAt(i,col.set(i%3===0?'#ffffff':i%3===1?P:Q))});add(roof);add(base)}
 // 6) banner poles in bowl colors ringing the plaza
 for(let i=0;i<28;i++){const a=i/28*Math.PI*2,x=Math.cos(a)*PA*.985,z=Math.sin(a)*PB*.985;if(inLot(x,z,8))continue;const g=H(0,0);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.25,.3,13,5),M('#7d8188',{metalness:.5}));pole.position.set(x,g+6.5,z);add(pole);
  const ban=new THREE.Mesh(new THREE.PlaneGeometry(2.4,6),new THREE.MeshStandardMaterial({color:i%2?P:Q,side:THREE.DoubleSide,emissive:new THREE.Color(i%2?P:Q),emissiveIntensity:N?.35:0}));ban.position.set(x+1.3*Math.cos(a+Math.PI/2),g+9.5,z+1.3*Math.sin(a+Math.PI/2));ban.rotation.y=-a;add(ban)}
 // 7) beyond downtown: more towers so the skyline continues past the grid
 if(b.city){const far=[];for(let i=0;i<40;i++){const a=dA+(r()-.5)*1.3,d=E+150+r()*600,x=Math.cos(a)*d,z=Math.sin(a)*d,g=H(x,z);if(g<-.6&&(b.ocean||b.lake))continue;if((b.ocean||b.lake)&&[[20,20],[-20,20],[20,-20],[-20,-20]].some(([u,q])=>H(x+u,z+q)<-.6))continue;const hh=60+r()*200;far.push({x,y:g-2,z,w:24+r()*26,d:24+r()*26,h:hh,rot:r()*.4,kind:'tower',style})}cityBuildings(G,far,r,N)}}
// ---------- realistic city buildings (owner Dec 29, 2026: "make the buildings look more realistic") ----------
// Facades are real-scale tiles: one texture = 8 window bays x 16 floors, UVs come from world size, so windows
// stay the same size on every building (no stretched windows). Each facade has a day/night color map and a
// night-only window-light map. Buildings are merged into one geometry per facade (cheap to draw).
const FAC_BAY=4.2,FAC_FLOOR=3.6,FAC_TILE=[8,16];const _facCache={};
function facadeMats(N){const k=N?'n':'d';if(_facCache[k])return _facCache[k];const C=512,cw=C/8,ch=C/16;
 const mk=(draw)=>{const col=document.createElement('canvas'),em=document.createElement('canvas');col.width=col.height=em.width=em.height=C;const x=col.getContext('2d'),e=em.getContext('2d');e.fillStyle='#000';e.fillRect(0,0,C,C);
  for(let j=0;j<16;j++)for(let i=0;i<8;i++)draw(x,e,i*cw,j*ch,cw,ch,i,j);const t1=new THREE.CanvasTexture(col),t2=new THREE.CanvasTexture(em);[t1,t2].forEach(t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8});return[t1,t2]};
 const lit=(e,x0,y0,w,h)=>{if(N&&Math.random()<.42){e.fillStyle=Math.random()<.7?'#ffdc96':'#d6e8ff';e.fillRect(x0,y0,w,h);return 1}return 0};
 const T={
  glass:mk((x,e,X,Y,W,Hh,i,j)=>{const g=x.createLinearGradient(X,Y,X+W,Y+Hh);const base=N?['#15202b','#1b2733']:['#6f93b0','#9fbbd0'];g.addColorStop(0,base[0]);g.addColorStop(1,base[1]);x.fillStyle=g;x.fillRect(X,Y,W,Hh);
   if(!N&&Math.random()<.25){x.fillStyle='rgba(255,255,255,.18)';x.fillRect(X,Y,W,Hh)}x.fillStyle=N?'#0c1116':'#4c5d6b';x.fillRect(X,Y,W,3);x.fillRect(X,Y,2,Hh);lit(e,X+3,Y+4,W-5,Hh-6)}),
  dark:mk((x,e,X,Y,W,Hh)=>{x.fillStyle=N?'#0e1013':'#2b3138';x.fillRect(X,Y,W,Hh);if(!N&&Math.random()<.2){x.fillStyle='rgba(180,200,220,.18)';x.fillRect(X,Y,W,Hh)}x.fillStyle='#6b5a43';x.fillRect(X,Y,W,3);x.fillRect(X,Y,3,Hh);lit(e,X+4,Y+4,W-6,Hh-6)}),
  concrete:mk((x,e,X,Y,W,Hh)=>{x.fillStyle='#cdc8bd';x.fillRect(X,Y,W,Hh);x.fillStyle='#bdb7ab';x.fillRect(X,Y+Hh-5,W,5);x.fillStyle=N?'#141920':'#3d4955';x.fillRect(X+9,Y+6,W-18,Hh-14);x.fillStyle='#a49e92';x.fillRect(X+9,Y+Hh-8,W-18,2);if(!lit(e,X+9,Y+6,W-18,Hh-14)&&!N&&Math.random()<.3){x.fillStyle='#6d7f90';x.fillRect(X+9,Y+6,W-18,Hh-14)}}),
  brick:mk((x,e,X,Y,W,Hh)=>{x.fillStyle='#93492f';x.fillRect(X,Y,W,Hh);x.fillStyle='rgba(60,30,20,.25)';for(let yy=Y+3;yy<Y+Hh;yy+=4)x.fillRect(X,yy,W,1);x.fillStyle='#e6dccb';x.fillRect(X+15,Y+5,W-30,3);x.fillStyle=N?'#161a20':'#2f3a45';x.fillRect(X+17,Y+8,W-34,Hh-12);x.fillStyle='#d9cfbd';x.fillRect(X+31,Y+8,2,Hh-12);lit(e,X+17,Y+8,W-34,Hh-12)}),
  stucco:mk((x,e,X,Y,W,Hh)=>{x.fillStyle='#e2cba6';x.fillRect(X,Y,W,Hh);x.fillStyle='rgba(120,90,50,.08)';x.fillRect(X,Y,W,4);x.fillStyle=N?'#171a1e':'#4a4238';x.fillRect(X+20,Y+8,W-40,Hh-14);x.fillStyle='#8a5a3a';x.fillRect(X+18,Y+Hh-6,W-36,2);lit(e,X+20,Y+8,W-40,Hh-14)}),
  shop:mk((x,e,X,Y,W,Hh,i,j)=>{if(j===15){x.fillStyle=N?'#20303c':'#7fa1b8';x.fillRect(X,Y,W,Hh);x.fillStyle='#2a2a2a';x.fillRect(X,Y,2,Hh);if(N){e.fillStyle='#ffe6b0';e.fillRect(X+2,Y+4,W-4,Hh-6)}}else{x.fillStyle='#d8d2c6';x.fillRect(X,Y,W,Hh);x.fillStyle=N?'#141920':'#47525e';x.fillRect(X+10,Y+6,W-20,Hh-12);lit(e,X+10,Y+6,W-20,Hh-12)}})};
 const out={};for(const n in T){const[c,e]=T[n];out[n]=new THREE.MeshStandardMaterial({map:c,emissiveMap:e,emissive:new THREE.Color(N?0xffffff:0),emissiveIntensity:N?1:0,roughness:n==='glass'||n==='dark'?.3:.85,metalness:n==='glass'?.25:n==='dark'?.35:0})}
 out.roof=new THREE.MeshStandardMaterial({color:0x8d8f92,roughness:.95});out.equip=new THREE.MeshStandardMaterial({color:0xb7bbbf,roughness:.6,metalness:.4});return _facCache[k]=out}
// boxes into one merged geometry per material; uv = world meters / tile size so every window is real size
function _mergeBoxes(list){const P=[],Nn=[],U=[],I=[],R=[],RN=[],RU=[],RI=[];const TW=FAC_BAY*FAC_TILE[0],TH=FAC_FLOOR*FAC_TILE[1];
 for(const q of list){const[cx,y0,cz,w,h,d,rot,uOff]=q,c=Math.cos(rot||0),s=Math.sin(rot||0),T=(lx,lz)=>[cx+lx*c+lz*s,cz-lx*s+lz*c];const hw=w/2,hd=d/2;
  const faces=[[[-hw,hd],[hw,hd],[0,1],w],[[hw,hd],[hw,-hd],[1,0],d],[[hw,-hd],[-hw,-hd],[0,-1],w],[[-hw,-hd],[-hw,hd],[-1,0],d]];let u0=(uOff||0);
  for(const[a,b2,nrm,len]of faces){const base=P.length/3,A=T(...a),B=T(...b2),nx=nrm[0]*c+nrm[1]*s,nz=-nrm[0]*s+nrm[1]*c;
   P.push(A[0],y0,A[1],B[0],y0,B[1],B[0],y0+h,B[1],A[0],y0+h,A[1]);for(let k=0;k<4;k++)Nn.push(nx,0,nz);
   const ua=u0/TW,ub=(u0+len)/TW,va=y0/TH,vb=(y0+h)/TH;U.push(ua,va,ub,va,ub,vb,ua,vb);u0+=len;I.push(base,base+1,base+2,base,base+2,base+3)}
  const rb=R.length/3,cs=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(p=>T(...p));cs.forEach(p=>{R.push(p[0],y0+h,p[1]);RN.push(0,1,0);RU.push(0,0)});RI.push(rb,rb+2,rb+1,rb,rb+3,rb+2)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
 const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.Float32BufferAttribute(R,3));r.setAttribute('normal',new THREE.Float32BufferAttribute(RN,3));r.setAttribute('uv',new THREE.Float32BufferAttribute(RU,2));r.setIndex(RI);return[g,r]}
// specs: {x,y,z,w,d,h,rot,kind:'tower'|'mid'|'low', style:'cool'|'warm'|'desert'}; rnd = seeded random
function cityBuildings(G,specs,rnd,N){const mats=facadeMats(N),by={},equip=[],spires=[];const put=(m,box)=>(by[m]=by[m]||[]).push(box);
 const pick=(sp)=>{const v=rnd();if(sp.kind==='tower')return v<.55?'glass':v<.8?'dark':'concrete';if(sp.kind==='mid')return sp.style==='desert'?(v<.6?'stucco':'concrete'):v<.4?'concrete':v<.7?'brick':v<.85?'glass':'stucco';return sp.style==='desert'?(v<.7?'stucco':'shop'):v<.45?'brick':v<.75?'shop':v<.9?'concrete':'stucco'};
 for(const sp of specs){const{x,y,z,w,d,rot}=sp;let h=Math.max(FAC_FLOOR*2,Math.round(sp.h/FAC_FLOOR)*FAC_FLOOR),f=pick(sp),uo=rnd()*40;
  if(sp.kind==='tower'){// podium base, shaft, setbacks, mechanical penthouse, sometimes a spire
   const pod=FAC_FLOOR*(2+Math.floor(rnd()*3));put(rnd()<.5?'shop':'concrete',[x,y,z,w*1.3,pod,d*1.3,rot,uo]);
   const steps=h>120?(rnd()<.65?3:1):h>80&&rnd()<.5?2:1;let cur=y,ww=w,dd=d;
   for(let s2=0;s2<steps;s2++){const seg=s2===steps-1?y+h-cur:Math.round(h*(steps===3?[.62,.24][s2]:.72)/FAC_FLOOR)*FAC_FLOOR;put(f,[x,cur,z,ww,seg,dd,rot,uo]);cur+=seg;ww*=.8;dd*=.8}
   put('concrete',[x,cur,z,ww*.55,FAC_FLOOR*1.5,dd*.55,rot,uo]);if(h>140&&rnd()<.45)spires.push([x,cur+FAC_FLOOR*1.5,z,10+rnd()*25]);sp.top=cur+FAC_FLOOR*1.5}
  else{put(f,[x,y,z,w,h,d,rot,uo]);sp.top=y+h;const n=1+Math.floor(rnd()*3);for(let k=0;k<n;k++){const ex=(rnd()-.5)*w*.6,ez=(rnd()-.5)*d*.6,c=Math.cos(rot),s=Math.sin(rot);equip.push([x+ex*c+ez*s,y+h,z-ex*s+ez*c,2+rnd()*4,1.5+rnd()*2,2+rnd()*4,rot])}}}
 for(const m in by){const[g,r]=_mergeBoxes(by[m]);G.add(new THREE.Mesh(g,mats[m]));G.add(new THREE.Mesh(r,mats.roof))}
 if(equip.length){const bg=new THREE.BoxGeometry(1,1,1);bg.translate(0,.5,0);const im=new THREE.InstancedMesh(bg,mats.equip,equip.length),o=new THREE.Object3D();equip.forEach((q,i)=>{o.position.set(q[0],q[1],q[2]);o.scale.set(q[3],q[4],q[5]);o.rotation.set(0,q[6],0);o.updateMatrix();im.setMatrixAt(i,o.matrix)});G.add(im)}
 if(spires.length){const cg=new THREE.CylinderGeometry(.25,.9,1,6);cg.translate(0,.5,0);const im=new THREE.InstancedMesh(cg,mats.equip,spires.length),o=new THREE.Object3D();spires.forEach((q,i)=>{o.position.set(q[0],q[1],q[2]);o.scale.set(1,q[3],1);o.rotation.set(0,0,0);o.updateMatrix();im.setMatrixAt(i,o.matrix)});G.add(im)}
 if(N)specs.filter(s=>s.kind==='tower'&&s.h>110).forEach(s=>{const l=new THREE.Mesh(new THREE.SphereGeometry(1.1,6,4),new THREE.MeshBasicMaterial({color:0xff2a2a}));l.position.set(s.x,s.top+1,s.z);G.add(l)})}

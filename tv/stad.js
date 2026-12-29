// The Program: shared stadium builder (three.js r128). Globals used: NIGHT, crowdMat, S.
// ---------- data helpers ----------
const COLOR_TURF={'Boise State':{c:'#1f4fd1'},'Eastern Washington':{c:'#b3122a'},'Coastal Carolina':{c:'#0a7f86'},'Central Arkansas':{c:'#5b2a86',c2:'#8a8d91'},'Lindenwood':{c:'#7f8386'},'Eastern Michigan':{c:'#808488'}};
const BIG_CITY=new Set(['Atlanta','Austin','Baltimore','Birmingham','Boston','Charlotte','Cincinnati','Columbus','Dallas','Denver','El Paso','Fort Worth','Houston','Indianapolis','Jacksonville','Los Angeles','Louisville','Memphis','Miami','Minneapolis','Nashville','New Orleans','New York','Bronx','Philadelphia','Pittsburgh','Raleigh','Sacramento','Salt Lake City','San Antonio','San Diego','San Jose','Seattle','Tampa','Tulsa','Orlando','Honolulu','Albuquerque','Tucson','Washington','Paradise','Oklahoma City','Toledo','Akron','Buffalo','Richmond','Newark','Providence','Knoxville','Chattanooga','Mobile','Fresno','Reno','Spokane','Tempe','Miami Gardens','Pasadena','Saint Paul','Durham','Greensboro','Winston-Salem','Lubbock','Waco','Denton','Norfolk','Montgomery','Jackson','Little Rock','Huntsville','Lexington','Madison','Lincoln','Des Moines','Boise','Columbia','Hartford','East Hartford','Staten Island']);
const OCEAN={Honolulu:0,'San Diego':-1.9,'Los Angeles':-1.7,Pasadena:-1.7,Seattle:-1.6,'San Jose':-1.8,Stanford:-1.8,Berkeley:-1.8,'San Luis Obispo':-1.9,Miami:1.3,'Miami Gardens':1.3,'Boca Raton':1.3,'Daytona Beach':1.4,Jacksonville:1.4,Tampa:-1.6,Pensacola:3.1,'New Orleans':3.1,Mobile:3.1,Charleston:1.7,'North Charleston':1.7,Conway:1.6,Norfolk:1.4,Hampton:1.4,Annapolis:1.3,Boston:1.0,Kingston:.6,Providence:.9,'West Haven':2.9,'New Haven':2.9,'Stony Brook':1.6,'Staten Island':2.4,'West Long Branch':1.4,'Corpus Christi':1.4,Williamsburg:1.3,'Smithfield':.9,'Orono':.8,'Lake Charles':3.1,Beaumont:3.1,Houston:2.8,Galveston:2.8};
const LAKE={Chicago:1,Evanston:1,Toledo:1,Cleveland:1,'Ann Arbor':0,Madison:1,Minneapolis:1,'Saint Paul':1,Erie:1,Syracuse:1,Ithaca:1,Kalamazoo:1,'East Lansing':0,Ypsilanti:1,'Mount Pleasant':0,'Salt Lake City':1,Ogden:1,Provo:1,Orlando:1,Gainesville:1,DeLand:1,Tallahassee:1,'Baton Rouge':1,Monroe:1,Thibodaux:1,Hammond:1,Burlington:1,Morgantown:0};
function biome(city,st){const b={mtn:0,snow:0,hills:0,desert:0,plains:0,pines:0,trees:0,palms:0,swamp:0,city:BIG_CITY.has(city),ocean:city in OCEAN,odir:OCEAN[city]||0,lake:city in LAKE,ground:'#4f7a35',desc:''};
 const S=st;
 if('CO UT WY MT ID'.includes(S)){Object.assign(b,{mtn:1,snow:1,pines:1,ground:'#5b6e3a',desc:'Rocky Mountains on the horizon'})}
 if('WA OR'.includes(S)){Object.assign(b,{mtn:1,snow:1,pines:2,ground:'#3f6430',desc:'Snow-capped Cascades and evergreen forest'})}
 if(S==='CA'){Object.assign(b,{hills:1,palms:1,ground:'#9a8f52',desc:'Golden California hills'})}
 if('NV AZ NM'.includes(S)){Object.assign(b,{desert:1,mtn:1,ground:'#c9a36b',desc:'Desert floor and rugged mountains'})}
 if(['Flagstaff'].includes(city)){Object.assign(b,{desert:0,pines:2,snow:1,ground:'#556b39',desc:'Pine forest and the San Francisco Peaks'})}
 if(['Reno'].includes(city))b.snow=1;
 if('TX OK KS NE ND SD IA'.includes(S)&&!b.mtn){Object.assign(b,{plains:1,ground:S==='TX'||S==='OK'?'#8f8a4a':'#7f8f45',desc:'Wide-open plains'})}
 if(city==='El Paso'||city==='Las Cruces'){Object.assign(b,{plains:0,desert:1,mtn:1,ground:'#c9a36b',desc:'Chihuahuan Desert and Franklin-style mountains'})}
 if(['Austin','San Marcos','Waco','Stephenville','Abilene'].includes(city))Object.assign(b,{plains:0,hills:1,trees:1,desc:'Texas Hill Country'});
 if(['Houston','Beaumont','Nacogdoches','Prairie View','Huntsville','Edinburg'].includes(city))Object.assign(b,{plains:0,pines:city==='Edinburg'?0:1,palms:city==='Edinburg'?1:0,desc:city==='Edinburg'?'Rio Grande Valley palms':'Piney Woods of East Texas'});
 if(S==='FL'){Object.assign(b,{palms:2,swamp:1,ground:'#5d8a3c',desc:'Palm trees and Florida wetlands'})}
 if('LA MS'.includes(S)){Object.assign(b,{swamp:1,pines:1,trees:1,ground:'#4c7433',desc:'Bayou country, cypress and pine'})}
 if('AL GA SC'.includes(S)){Object.assign(b,{pines:1,trees:1,hills:S==='GA'&&city==='Athens'?1:0,ground:'#4f7a35',desc:'Southern pines'})}
 if('NC VA WV TN KY PA MD'.includes(S)){Object.assign(b,{hills:1,trees:2,ground:'#466e2f',desc:'Rolling hills and hardwood forest'})}
 if(['Boone','Cullowhee','Blacksburg','Johnson City','Morgantown','Morehead','Cookeville','Knoxville','Chattanooga','Charlottesville','Harrisonburg','Lynchburg'].includes(city))Object.assign(b,{mtn:1,hills:0,desc:'Blue Ridge and Appalachian mountains'});
 if('NY VT NH ME MA CT RI NJ DE DC'.includes(S)){Object.assign(b,{hills:1,trees:2,ground:'#466e2f',desc:'New England-style hills and forest'})}
 if('MI WI MN OH IN IL'.includes(S)){Object.assign(b,{plains:1,trees:1,ground:'#5f843a',desc:'Midwest farmland'})}
 if('AR MO'.includes(S)){Object.assign(b,{hills:1,trees:2,ground:'#466e2f',desc:'Ozark hills'})}
 if(S==='HI'){Object.assign(b,{mtn:1,palms:2,ground:'#3f7a30',desc:'Volcanic mountains and the Pacific'})}
 if(b.city)b.desc+=', city skyline';if(b.ocean)b.desc+=', ocean';if(b.lake)b.desc+=', lake';
 return b}
const initials=s=>{const w=s.replace(/[^A-Za-z &.-]/g,'').split(/[ -]+/).filter(x=>x&&!/^(of|the|at|&)$/i.test(x));return w.length===1?w[0].slice(0,4).toUpperCase():w.map(x=>x[0]).join('').slice(0,4).toUpperCase()};
const stadName=s=>s[10]||(()=>{const n=s[1].split(' ');return n[n.length-1].replace(/s$/,'')+' Field'})();
function rng(seed){let x=seed>>>0||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296}}
const hash=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};

function disposeAll(o){o.traverse(c=>{if(c.geometry)c.geometry.dispose();if(c.material){(Array.isArray(c.material)?c.material:[c.material]).forEach(m=>{if(m.map)m.map.dispose();m.dispose()})}})}
const M=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.85},o||{}));
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t}

// ---------- field ----------
function fieldTex(s,turf){const c1=turf?turf.c:'#2f7d32',c2=turf&&turf.c2;const P=s[7],Q=s[8];
 return canvasTex(2400,1066,(x,W,H)=>{const px=W/120;
  for(let i=0;i<24;i++){x.fillStyle=c2?(i%2?c2:c1):c1;x.fillRect(i*5*px,0,5*px+1,H);if(!c2&&i%2){x.fillStyle='rgba(0,0,0,.09)';x.fillRect(i*5*px,0,5*px,H)}}
  const ez=(x0,txt)=>{x.fillStyle=P;x.fillRect(x0,0,10*px,H);x.save();x.translate(x0+5*px,H/2);x.rotate(x0<W/2?-Math.PI/2:Math.PI/2);x.fillStyle=Q==='#FFFFFF'||Q==='#ffffff'?'#fff':Q;x.strokeStyle='#fff';x.lineWidth=6;
   let fs=150;x.font='italic 900 '+fs+'px Impact,Arial Black,sans-serif';while(x.measureText(txt).width>H*.9&&fs>40){fs-=6;x.font='italic 900 '+fs+'px Impact,Arial Black,sans-serif'}x.textAlign='center';x.textBaseline='middle';x.strokeText(txt,0,0);x.fillText(txt,0,0);x.restore()};
  ez(0,s[0].toUpperCase());ez(110*px,s[1].toUpperCase());
  x.strokeStyle='#fff';x.lineWidth=5;x.strokeRect(2,2,W-4,H-4);
  for(let y=10;y<=110;y+=5){x.beginPath();x.moveTo(y*px,0);x.lineTo(y*px,H);x.lineWidth=y===10||y===110?7:4;x.stroke()}
  x.fillStyle='#fff';for(let y=11;y<110;y++){for(const hz of[.06,.4,.6,.94]){x.fillRect(y*px-1.5,hz*H-10,3,20)}}
  x.font='bold 70px Arial Black,Arial';x.textAlign='center';x.textBaseline='middle';
  for(let y=20;y<=100;y+=10){const n=String(50-Math.abs(60-y));for(const [hz,rot] of[[.2,Math.PI],[.8,0]]){x.save();x.translate(y*px,hz*H);x.rotate(rot);x.fillText(n,0,0);x.restore()}}
  x.beginPath();x.arc(W/2,H/2,150,0,Math.PI*2);x.fillStyle=P;x.fill();x.lineWidth=10;x.strokeStyle=Q;x.stroke();x.fillStyle=Q;x.font='italic 900 120px Impact,Arial Black';x.fillText(initials(s[0]),W/2,H/2+6)})}

// ---------- terrain ----------
function noise(x,z,seed){return Math.sin(x*.004+seed)*Math.cos(z*.0037+seed*1.7)+.55*Math.sin(x*.011-z*.007+seed*3.1)+.3*Math.sin(x*.023+z*.019+seed*.4)+.15*Math.sin(x*.051-z*.047+seed*5)}
function buildTerrain(G,b,seed,R0){const geo=new THREE.PlaneGeometry(5200,5200,160,160);geo.rotateX(-Math.PI/2);const p=geo.attributes.position,cols=[],base=new THREE.Color(b.ground),snow=new THREE.Color('#f2f4f7'),rock=new THREE.Color(b.desert?'#a9714a':'#6d6a63'),sand=new THREE.Color('#d8c48f');
 const od=new THREE.Vector2(Math.cos(b.odir),Math.sin(b.odir));
 const amp=b.mtn?(b.snow?420:260):b.hills?70:b.desert?12:4;
 const H=(x,z)=>{const d=Math.hypot(x,z);if(d<R0*.9)return -.3;if(d<R0)return -.3*(R0-d)/(R0*.1);const f=Math.min(1,(d-R0)/(b.mtn?900:500));let h=(noise(x,z,seed)*.5+.6)*amp*f*f;if(b.mtn)h*=Math.min(1,Math.max(.15,(d-900)/900));{const cd=Math.max(Math.abs(x),Math.abs(z));h*=.15+.85*Math.min(1,Math.max(0,(cd-R0*3.5)/(R0*1.4)))}
  if(b.ocean){const s=x*od.x+z*od.y;if(s>R0+180)h=Math.min(h,-(s-R0-180)*.08)}if(b.lake){const lx=x-Math.cos(seed)*700,lz=z-Math.sin(seed)*700;if(Math.hypot(lx,lz)<330)h=Math.min(h,-6)}return h};
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=H(x,z);p.setY(i,h);let c=base.clone();const n=noise(x*3,z*3,seed+9)*.06;c.offsetHSL(0,0,n);
  if(b.mtn&&h>amp*.25)c.lerp(rock,Math.min(1,(h-amp*.25)/(amp*.3)));if(b.snow&&h>amp*.62)c.lerp(snow,Math.min(1,(h-amp*.62)/(amp*.12)));if(h<1.5&&(b.ocean||b.lake)&&Math.hypot(x,z)>R0+60)c.lerp(sand,.7);cols.push(c.r,c.g,c.b)}
 geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));geo.computeVertexNormals();
 const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));G.add(m);
 if(b.ocean||b.lake){const w=new THREE.Mesh(new THREE.PlaneGeometry(5200,5200),new THREE.MeshStandardMaterial({color:b.ocean?0x1d4f73:0x2a5a6e,roughness:.15,metalness:.5}));w.rotation.x=-Math.PI/2;w.position.y=-1;G.add(w)}
 return H}

function buildScenery(G,b,r,H,R0,sc){const CE=sc&&typeof buildCampus==='function'?R0*3.45:0;const LW=R0*.5,LD=R0*.3,LOTS=[[1,1],[1,-1],[-1,1],[-1,-1]].map(([sx,sz])=>[sx*R0*.86,sz*R0*.76]),inLot=(x,z)=>LOTS.some(([cx,cz])=>Math.abs(x-cx)<LW/2+6&&Math.abs(z-cz)<LD/2+6);
 const pos=(minD,maxD,avoidCity)=>{for(let k=0;k<20;k++){const a=r()*Math.PI*2,d=minD+r()*(maxD-minD);const x=Math.cos(a)*d,z=Math.sin(a)*d;if(inLot(x,z))continue;if(CE&&Math.abs(x)<CE&&Math.abs(z)<CE)continue;const h=H(x,z);if(h<0.5&&(b.ocean||b.lake)&&d>R0+60)continue;if(avoidCity&&b.city&&Math.abs(Math.atan2(Math.sin(a-cityA),Math.cos(a-cityA)))<.7)continue;return[x,h,z]}return null};
 const cityA=r()*Math.PI*2;
 const inst=(geo,mat,n,place)=>{const im=new THREE.InstancedMesh(geo,mat,n),o=new THREE.Object3D();let c=0;for(let i=0;i<n;i++){const q=place(o);if(!q)continue;o.updateMatrix();im.setMatrixAt(c++,o.matrix)}im.count=c;G.add(im);return im};
 const nPine=b.pines*900,nTree=b.trees*900,nPalm=b.palms*260;
 if(nPine){const g=new THREE.ConeGeometry(5,22,6);g.translate(0,11,0);inst(g,M('#24452a'),nPine,o=>{const p=pos(R0+30,2200,1);if(!p)return 0;const s=.6+r()*1.1;o.position.set(...p);o.scale.set(s,s*(.8+r()*.6),s);return 1})}
 if(nTree){const g=new THREE.IcosahedronGeometry(7,0);g.translate(0,9,0);inst(g,M(b.swamp?'#3c5a2c':'#3a6128'),nTree,o=>{const p=pos(R0+30,2200,1);if(!p)return 0;const s=.6+r()*1;o.position.set(...p);o.scale.set(s,s*.85,s);o.rotation.y=r()*6;return 1})}
 if(nPalm){const tg=new THREE.CylinderGeometry(.5,.8,18,5);tg.translate(0,9,0);const lg=new THREE.ConeGeometry(7,3,7);lg.translate(0,18.5,0);const pts=[];for(let i=0;i<nPalm;i++){const p=pos(R0+10,1400,1);if(p)pts.push([p,.7+r()*.6])}
  inst(tg,M('#7a5a3a'),pts.length,(o)=>{const q=pts[o.userData.i=(o.userData.i||0)];o.userData.i++;o.position.set(...q[0]);o.scale.setScalar(q[1]);return 1});
  inst(lg,M('#2f6b2a'),pts.length,(o)=>{const q=pts[o.userData.j=(o.userData.j||0)];o.userData.j++;o.position.set(...q[0]);o.scale.setScalar(q[1]);return 1})}
 if(b.desert){// buttes and mesas: tapered rock bodies buried deep (never float on slopes), banded strata, lighter caprock, talus skirt
  const bodyG=new THREE.CylinderGeometry(.78,1,1,9,4);bodyG.translate(0,.5,0);{const q=bodyG.attributes.position;for(let i=0;i<q.count;i++){const y=q.getY(i);if(y>.02&&y<.98){const k=1+(Math.sin(i*12.9898)*43758.5453%1)*.08;q.setX(i,q.getX(i)*k);q.setZ(i,q.getZ(i)*k)}}bodyG.computeVertexNormals()}
  const st=canvasTex(64,256,(x,W,Hh)=>{const c=['#9c5634','#b0683f','#a35d38','#c07a4c','#8f4d2e','#b86f43'];let y=0;while(y<Hh){const h=8+Math.random()*26;x.fillStyle=c[Math.floor(Math.random()*c.length)];x.fillRect(0,y,W,h);y+=h}for(let i=0;i<500;i++){x.fillStyle='rgba(0,0,0,'+Math.random()*.12+')';x.fillRect(Math.random()*W,Math.random()*Hh,1,3+Math.random()*8)}});
  const rockM=new THREE.MeshStandardMaterial({map:st,roughness:.95}),capM=M('#c98d5e'),talusM=M('#b98b5c');
  const capG=new THREE.CylinderGeometry(.8,.8,1,9);capG.translate(0,.5,0);const talG=new THREE.ConeGeometry(1,1,10,1,true);talG.translate(0,.5,0);
  const B=[];for(let i=0;i<34;i++){const p=pos(900,2400,1);if(!p)continue;const w=40+r()*150,h=40+r()*110,sq=.5+r()*.5,rot=r()*6;
   // sink to the lowest ground under the footprint
   let lo=p[1];for(let k=0;k<8;k++){const a=k/8*Math.PI*2;lo=Math.min(lo,H(p[0]+Math.cos(a)*w,p[2]+Math.sin(a)*w*sq))}B.push({x:p[0],z:p[2],y:lo-25,w,h:h+(p[1]-lo)+25,sq,rot})}
  const body=new THREE.InstancedMesh(bodyG,rockM,B.length),cap=new THREE.InstancedMesh(capG,capM,B.length),tal=new THREE.InstancedMesh(talG,talusM,B.length),o=new THREE.Object3D();
  B.forEach((q,i)=>{o.rotation.set(0,q.rot,0);o.position.set(q.x,q.y,q.z);o.scale.set(q.w,q.h,q.w*q.sq);o.updateMatrix();body.setMatrixAt(i,o.matrix);
   o.position.set(q.x,q.y+q.h,q.z);o.scale.set(q.w*.79,Math.min(8,q.h*.07),q.w*q.sq*.79);o.updateMatrix();cap.setMatrixAt(i,o.matrix);
   o.position.set(q.x,q.y,q.z);o.scale.set(q.w*1.45,25+q.h*.35,q.w*q.sq*1.45);o.updateMatrix();tal.setMatrixAt(i,o.matrix)});
  G.add(body,cap,tal);
  const cg=new THREE.CylinderGeometry(.8,.9,9,6);cg.translate(0,4.5,0);inst(cg,M('#3f6b3a'),160,o=>{const p=pos(R0+20,1200,1);if(!p)return 0;o.position.set(...p);o.scale.setScalar(.7+r()*.7);return 1})}
 if(b.plains){const g=new THREE.CylinderGeometry(4,4,24,10);g.translate(0,12,0);inst(g,M('#b9bcc0',{metalness:.6,roughness:.4}),18,o=>{const p=pos(500,1800,1);if(!p)return 0;o.position.set(...p);o.scale.setScalar(.8+r()*.6);return 1});
  const bg=new THREE.BoxGeometry(16,10,26);bg.translate(0,5,0);inst(bg,M('#8e2a22'),14,o=>{const p=pos(500,1800,1);if(!p)return 0;o.position.set(...p);o.rotation.y=r()*6;return 1})}
 if(b.city){const win=canvasTex(64,256,(x,W,Hh)=>{x.fillStyle=NIGHT?'#1a1d24':'#9aa6b4';x.fillRect(0,0,W,Hh);for(let yy=4;yy<Hh;yy+=8)for(let xx=4;xx<W;xx+=8){if(NIGHT){if(Math.random()<.45){x.fillStyle=Math.random()<.5?'#ffe7a8':'#cfe4ff';x.fillRect(xx,yy,5,5)}}else{x.fillStyle=Math.random()<.3?'#8fa6bf':'#6f849b';x.fillRect(xx,yy,5,5)}}});win.wrapS=win.wrapT=THREE.RepeatWrapping;
  const g=new THREE.BoxGeometry(1,1,1);g.translate(0,.5,0);const mat=new THREE.MeshStandardMaterial({color:NIGHT?0x8a93a3:0xd5dbe3,map:win,emissiveMap:win,emissive:new THREE.Color(NIGHT?0xffffff:0x8a96a6),emissiveIntensity:NIGHT?1:.45,roughness:.5,metalness:.1});
  const wet=(x,z)=>(b.ocean||b.lake)&&H(x,z)<.5;const big=b.city?70:0;if(typeof cityBuildings==='function'){const sp=[];for(let n=0;n<big;n++){let a,d,x,z,k=0;do{a=cityA+(r()-.5)*1.1;d=900+r()*700;x=Math.cos(a)*d;z=Math.sin(a)*d}while(wet(x,z)&&++k<14);if(wet(x,z)||wet(x+25,z)||wet(x-25,z)||wet(x,z+25)||wet(x,z-25))continue;const ctr=1-Math.abs(a-cityA)/.55;sp.push({x,y:H(x,z)-2,z,w:25+r()*30,d:25+r()*30,h:40+r()*120+Math.max(0,ctr)*220*r(),rot:r()*1.5,kind:'tower',style:'cool'})}cityBuildings(G,sp,r,NIGHT)}else inst(g,mat,big,o=>{let a,d,x,z,k=0;do{a=cityA+(r()-.5)*1.1;d=900+r()*700;x=Math.cos(a)*d;z=Math.sin(a)*d}while(wet(x,z)&&++k<14);if(wet(x,z)||wet(x+25,z)||wet(x-25,z)||wet(x,z+25)||wet(x,z-25))return 0;const ctr=1-Math.abs(a-cityA)/.55;o.position.set(x,H(x,z)-2,z);const hgt=40+r()*120+Math.max(0,ctr)*220*r();o.scale.set(25+r()*35,hgt,25+r()*35);o.rotation.y=r()*1.5;return 1})}
 // parking lots: four tidy striped lots off the stadium corners, parked cars, light poles
 {const tex=canvasTex(512,320,(x,W,Hh)=>{x.fillStyle='#6b6e73';x.fillRect(0,0,W,Hh);for(let i=0;i<2600;i++){x.fillStyle=Math.random()<.5?'#64676c':'#73767b';x.fillRect(Math.random()*W,Math.random()*Hh,2,2)}
   x.strokeStyle='#e9e9e2';x.lineWidth=2;x.strokeRect(3,3,W-6,Hh-6);const rows=4;for(let rw=0;rw<rows;rw++){const y0=18+rw*(Hh-36)/rows,y1=y0+(Hh-36)/rows*.42;for(let xx=12;xx<W-12;xx+=14){x.beginPath();x.moveTo(xx,y0);x.lineTo(xx,y1);x.stroke()}x.beginPath();x.moveTo(12,y1);x.lineTo(W-12,y1);x.stroke()}});
  const LOTF=Math.min(.97,Math.max(.08,((typeof window!=='undefined'&&window.FILL)||.62)**1.3)),lm=new THREE.MeshStandardMaterial({map:tex,roughness:.95}),cg=new THREE.BoxGeometry(2.1,1.5,4.4);cg.translate(0,.75,0);const cm=new THREE.MeshStandardMaterial({roughness:.4,metalness:.35}),cars=[];
  const pg=new THREE.CylinderGeometry(.25,.3,12,5);pg.translate(0,6,0);const poles=[];
  LOTS.forEach(([cx,cz])=>{const y=H(cx,cz)+.15,lot=new THREE.Mesh(new THREE.PlaneGeometry(LW,LD),lm);lot.rotation.x=-Math.PI/2;lot.position.set(cx,y,cz);G.add(lot);
   const rows=4,rh=(LD-LD*36/320)/rows,cols=Math.floor((LW*(1-24/512))/(LW*14/512));for(let rw=0;rw<rows;rw++)for(let c=0;c<cols;c++){if(r()>LOTF)continue;const x=cx-LW/2+LW*(12+7+c*14)/512,z=cz-LD/2+LD*(18+rw*((320-36)/rows)+((320-36)/rows)*.21)/320;cars.push([x,y,z])}
   for(let k=0;k<4;k++)poles.push([cx+(k%2?.3:-.3)*LW,y,cz+(k<2?.3:-.3)*LD])});
  const im=new THREE.InstancedMesh(cg,cm,cars.length),o=new THREE.Object3D(),col=new THREE.Color(),pal=['#f2f2f0','#1c1d20','#8d9196','#b5121b','#1d3f8a','#c9c3b4','#2e5b3a','#5a5f66'];cars.forEach((c,i)=>{o.position.set(...c);o.rotation.y=(r()-.5)*.06;o.updateMatrix();im.setMatrixAt(i,o.matrix);col.set(pal[Math.floor(r()*pal.length)]);im.setColorAt(i,col)});G.add(im);
  const pm=new THREE.InstancedMesh(pg,M('#8a8d92',{metalness:.5}),poles.length);poles.forEach((p,i)=>{o.position.set(...p);o.rotation.y=0;o.updateMatrix();pm.setMatrixAt(i,o.matrix)});G.add(pm)}
 // town around: a real college town when campus.js is loaded
 if(CE&&sc&&sc[2]==='VENUE'&&typeof buildVenueTown==='function'){buildVenueTown(G,b,r,H,R0,sc);return}
 if(CE){buildCampus(G,b,r,H,R0,sc);return}
 const hg=new THREE.BoxGeometry(1,1,1);hg.translate(0,.5,0);inst(hg,M('#b8b2a6'),120,o=>{const p=pos(R0*1.2,R0*3.2,0);if(!p)return 0;o.position.set(...p);o.scale.set(10+r()*20,6+r()*14,10+r()*20);o.rotation.y=r()*6;return 1})}

// ---------- stadium ----------
function planStands(cap){ // a new look every ~10k seats, 1.5k grounds up to the 120k superbeast
 const full=Math.PI*2,P=Math.PI,bowlRows=Math.min(40,Math.round(26+cap/9000));
 if(cap<9000)return[{p0:P-.55,len:1.1,rows:Math.round(8+cap/900)},{p0:-.45,len:.9,rows:Math.round(4+cap/1800),metal:1}];
 if(cap<20000)return[{p0:P-.8,len:1.6,rows:Math.round(12+cap/2400)},{p0:-.75,len:1.5,rows:Math.round(9+cap/2600),metal:cap<14000}];
 if(cap<30000)return[{p0:P-.9,len:1.8,rows:Math.round(15+cap/2800)},{p0:-.9,len:1.8,rows:Math.round(13+cap/3000)},{p0:-P/2-.5,len:1,rows:9,metal:1}];
 if(cap<40000)return[{p0:P-1.1,len:2.2,rows:Math.round(16+cap/3000)},{p0:-1.1,len:2.2,rows:Math.round(15+cap/3200)},{p0:-P/2-.55,len:1.1,rows:13}];
 if(cap<50000)return[{p0:P/2+.6,len:full-1.2,rows:Math.round(20+cap/5000)}];
 if(cap<60000)return[{p0:P/2+.45,len:full-.9,rows:Math.round(22+cap/5000)}];
 if(cap<70000)return[{p0:0,len:full,rows:bowlRows}];
 const st=[{p0:0,len:full,rows:bowlRows}];
 if(cap<80000){st.push({p0:P-.6,len:1.2,rows:Math.round(5+(cap-70000)/2500),upper:1});return st}
 if(cap<90000){const rr=Math.round(6+(cap-80000)/2500);st.push({p0:P-.75,len:1.5,rows:rr,upper:1},{p0:-.7,len:1.4,rows:rr-1,upper:1});return st}
 if(cap<118000){const g=Math.min(1,(cap-90000)/28000),L=1.7+g*(P-.35-1.7),rr=Math.min(18,Math.round(9+(cap-90000)/3200));st.push({p0:P-L/2,len:L,rows:rr,upper:1},{p0:-L/2,len:L,rows:rr,upper:1});return st}
 st.push({p0:0,len:full,rows:Math.min(18,Math.round(10+(cap-90000)/3000)),upper:1});return st}
const RX=1.32,RZ=.8,R0IN=62;
function facadeMat(s,rx,ry){const t=canvasTex(256,256,(x,W,Hh)=>{x.fillStyle='#7d7a74';x.fillRect(0,0,W,Hh);x.fillStyle=s[7];x.fillRect(0,0,W,22);x.fillStyle='#55534f';for(let k=0;k<W;k+=64)x.fillRect(k,22,8,Hh);for(let yy=44;yy<Hh-10;yy+=42){x.fillStyle='#24252a';x.fillRect(0,yy,W,20);for(let k=12;k<W;k+=64){x.fillStyle='#ffe6a8';x.fillRect(k+6,yy+4,36,12)}}});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);return new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:new THREE.Color(NIGHT?0xffffff:0),emissiveIntensity:NIGHT?.5:0,roughness:.85})}
function fillGaps(stands){const main=stands.filter(sd=>!sd.upper),T2=Math.PI*2,cov=a=>main.some(sd=>(((a-sd.p0)%T2)+T2)%T2<sd.len),st=.01,runs=[];let start=null;
 for(let a=0;a<T2+st/2;a+=st){const c=cov(a%T2);if(!c&&start===null)start=a;if(c&&start!==null){runs.push([start,a]);start=null}}
 if(start!==null){if(runs.length&&runs[0][0]<st/2)runs[0][0]=start-T2;else runs.push([start,T2])}
 const mr=Math.max(...main.map(sd=>sd.rows));runs.forEach(([a0,a1])=>{const len=a1-a0;if(len<.15)return;stands.push({p0:a0,len,rows:Math.max(6,Math.round(mr*.42)),fill:1})});return stands}
function buildStadium(G,s,cap,r,opt){opt=opt||{};const P=new THREE.Color(s[7]),Q=new THREE.Color(s[8]);const stands=fillGaps(planStands(cap));const fans=[];const seatCol=P.clone().lerp(new THREE.Color('#333'),.45);
 let rimR=R0IN,rimY=0;
 stands.forEach(sd=>{let r0=R0IN,y0=1.2;if(sd.upper){const lower=stands[0];r0=R0IN+lower.rows*1.45-8;y0=1.2+lower.rows*.95+7}
  const pts=[];for(let i=0;i<=sd.rows;i++){const rr=r0+i*1.45,yy=y0+i*.95;pts.push(new THREE.Vector2(rr,yy));if(i<sd.rows)pts.push(new THREE.Vector2(rr+1.45,yy))}
  pts.push(new THREE.Vector2(r0+sd.rows*1.45+1,y0+sd.rows*.95+3),new THREE.Vector2(r0+sd.rows*1.45+1,0));
  if(sd.upper){const lw=stands[0],lTr=R0IN+lw.rows*1.45+1.3,lTy=1.2+lw.rows*.95+3;pts.push(new THREE.Vector2(lTr,0),new THREE.Vector2(lTr,lTy),new THREE.Vector2(r0,y0-1.6))}else pts.push(new THREE.Vector2(r0,0));
  const seg=Math.max(8,Math.round(sd.len*30));const g=new THREE.LatheGeometry(pts,seg,sd.p0,sd.len);const m=new THREE.Mesh(g,M(sd.metal?'#9aa0a6':'#6f727a',{side:THREE.DoubleSide,metalness:sd.metal?.6:0,roughness:sd.metal?.4:.9}));m.scale.set(RX,1,RZ);G.add(m);
  // solid end walls + stair/concession towers where a stand stops (no open air at the ends)
  if(sd.len<Math.PI*2-.01&&!sd.fill){const capM=M('#5f5d59',{side:THREE.DoubleSide,roughness:.95}),twM=facadeMat(s,1,2),sh=new THREE.Shape(pts),cg=new THREE.ShapeGeometry(sh),hold=new THREE.Group();hold.scale.set(RX,1,RZ);G.add(hold);
   [sd.p0,sd.p0+sd.len].forEach((ph,k)=>{const c=new THREE.Mesh(cg,capM);c.rotation.y=ph-Math.PI/2;hold.add(c);
    const trr=r0+sd.rows*1.45-2,th=y0+sd.rows*.95+4,tw=sd.upper?9:Math.min(9,4+sd.rows*.25),a=ph+(k?1:-1)*(tw/2+1)/trr;
    const tower=new THREE.Mesh(new THREE.BoxGeometry(tw,th,Math.min(14,sd.rows*1.45)),[twM,twM,M(P),capM,twM,twM]);tower.position.set(Math.sin(a)*trr*RX*.93,th/2,Math.cos(a)*trr*RZ*.93);tower.rotation.y=a;G.add(tower);
    const band=new THREE.Mesh(new THREE.BoxGeometry(tw+.4,2.2,Math.min(14,sd.rows*1.45)+.4),M(P,{emissive:NIGHT?P:new THREE.Color(0),emissiveIntensity:NIGHT?.25:0}));band.position.set(tower.position.x,th-1.6,tower.position.z);band.rotation.y=a;G.add(band);
    if(!sd.upper&&!sd.metal){const st=new THREE.Mesh(new THREE.BoxGeometry(8,4,6),M('#3d3a36'));const a2=a+(k?1:-1)*.05;st.position.set(Math.sin(a2)*(trr+8)*RX,2,Math.cos(a2)*(trr+8)*RZ);st.rotation.y=a2;G.add(st);const aw=new THREE.Mesh(new THREE.BoxGeometry(9,.5,7.5),M(Q));aw.position.set(st.position.x,4.3,st.position.z);aw.rotation.y=a2;G.add(aw)}})}
  // front wall in school color
  const wg=new THREE.CylinderGeometry(r0,r0,y0+.4,seg,1,true,sd.p0,sd.len);const w=new THREE.Mesh(wg,M(P,{side:THREE.DoubleSide}));w.scale.set(RX,1,RZ);w.position.y=(y0+.4)/2;G.add(w);
  // facade band at the top
  const tr=r0+sd.rows*1.45+1,ty=y0+sd.rows*.95;const fg=new THREE.CylinderGeometry(tr,tr,5,seg,1,true,sd.p0,sd.len);const f=new THREE.Mesh(fg,M(P,{side:THREE.DoubleSide,roughness:.6}));f.scale.set(RX,1,RZ);f.position.y=ty+2.5;G.add(f);
  {const ftex=canvasTex(512,256,(x,W,Hh)=>{x.fillStyle='#8d8a84';x.fillRect(0,0,W,Hh);x.fillStyle=s[7];x.fillRect(0,0,W,30);x.fillStyle='#5c5a56';for(let k=0;k<W;k+=64)x.fillRect(k,30,10,Hh);for(let yy=60;yy<Hh-20;yy+=46){x.fillStyle='#2a2b2f';x.fillRect(0,yy,W,22);for(let k=14;k<W;k+=64){x.fillStyle='#ffe6a8';x.fillRect(k+6,yy+4,38,14)}}});ftex.wrapS=THREE.RepeatWrapping;ftex.repeat.set(Math.max(2,Math.round(sd.len*tr/14)),1);
   const eg=new THREE.CylinderGeometry(tr+.2,tr+.2,ty+5,seg,1,true,sd.p0,sd.len);const em=new THREE.MeshStandardMaterial({map:ftex,emissiveMap:ftex,emissive:new THREE.Color(NIGHT?0xffffff:0),emissiveIntensity:NIGHT?.55:0,roughness:.8});const e=new THREE.Mesh(eg,em);e.scale.set(RX,1,RZ);e.position.y=(ty+5)/2;G.add(e)}
  if(!sd.upper){rimR=Math.max(rimR,tr);rimY=Math.max(rimY,ty)}else rimY=Math.max(rimY,ty);
  // fans
  for(let i=0;i<sd.rows;i++){const rr=r0+i*1.45+.7,yy=y0+i*.95;const n=Math.floor(sd.len*rr*((RX+RZ)/2)/.85);for(let k=0;k<n;k++){const a=sd.p0+(k+.5)/n*sd.len;fans.push([Math.sin(a)*rr*RX,yy,Math.cos(a)*rr*RZ,a])}}
  sd.tr=tr;sd.ty=ty});
 if(opt.noCrowd)return finishStadium(G,s,cap,r,stands,fans,rimR,rimY,P,Q,opt);
 // crowd: fill depends on program stars
 const fill=(typeof window!=='undefined'&&window.FILL)?Math.min(.99,window.FILL):Math.min(.98,.55+s[9]*.08);const geo=new THREE.BoxGeometry(.55,1.0,.45);geo.translate(0,.5,0);
 const mat=new THREE.MeshLambertMaterial();mat.onBeforeCompile=sh=>{sh.uniforms.uT={value:0};mat.userData.sh=sh;sh.vertexShader='uniform float uT;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat ph=instanceMatrix[3].x*.37+instanceMatrix[3].z*.21;float fd=clamp(1.-(distance((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz,cameraPosition)-70.)/110.,0.,1.);transformed.y+=fd*max(0.,sin(uT*5.+ph))*.18*step(.5,fract(ph*.13));')};
 const neu=['#e8e2d6','#26282e','#7c6a58','#b0b4ba','#ffffff','#3a4a66'].map(c=>new THREE.Color(c)),empty=[];
 const ppl=fans.map(f=>[f[0],f[1],f[2],f[3]+Math.PI]);
 buildPeople(G,ppl,mat,i=>{const q=r();if(q>fill){empty.push(i);return null}
  const shirt=(q<fill*.58?P.clone():q<fill*.82?Q.clone():neu[Math.floor(r()*neu.length)].clone()).offsetHSL(0,0,(r()-.5)*.1);
  const cap=r()<.22?(r()<.6?P.clone():r()<.5?Q.clone():neu[Math.floor(r()*neu.length)].clone()):null;
  return{shirt,skin:SKIN[Math.floor(r()*SKIN.length)],hair:HAIR[Math.floor(r()*HAIR.length)],cap,arms:r()<.12,scale:.92+r()*.14}});
 if(empty.length){const eg=new THREE.BoxGeometry(.5,.28,.45);eg.translate(0,.14,0);const em=new THREE.InstancedMesh(eg,M(seatCol),empty.length),o=new THREE.Object3D();empty.forEach((i,j)=>{const f=fans[i];o.position.set(f[0],f[1],f[2]);o.rotation.set(0,f[3]+Math.PI,0);o.scale.set(1,1,1);o.updateMatrix();em.setMatrixAt(j,o.matrix)});G.add(em)}
 crowdMat=mat;
 return finishStadium(G,s,cap,r,stands,fans,rimR,rimY,P,Q,opt)}
function finishStadium(G,s,cap,r,stands,fans,rimR,rimY,P,Q,opt){
 // press box on the home side
 const home=stands[0];const pb=new THREE.Mesh(new THREE.BoxGeometry(cap<9000?22:Math.min(90,30+cap/1500),cap<9000?6:10,8),[M('#2b2e36'),M('#2b2e36'),M('#2b2e36'),M('#2b2e36'),new THREE.MeshStandardMaterial({map:canvasTex(1024,128,(x,W,Hh)=>{x.fillStyle=s[7];x.fillRect(0,0,W,Hh);x.fillStyle=s[8];x.font='italic 900 70px Impact,Arial Black';x.textAlign='center';x.textBaseline='middle';x.fillText(stadName(s).toUpperCase(),W/2,Hh/2+4)})}),M('#2b2e36')]);
 const hp=cap<68000?Math.PI:Math.PI;pb.position.set(0,(home.ty||10)+(cap<9000?3:8),-(home.tr||70)*RZ-2);G.add(pb);
 // end-zone club building rising behind the low end-zone seats
 const clubs=stands.filter(sd=>sd.fill).map(sd=>{const ri=sd.tr-1.5;return{ri,ro:ri+Math.min(14,Math.max(8,rimR-ri)),yb:sd.ty+3,H:Math.max(sd.ty+8,rimY*.72),p0:sd.p0,len:sd.len}});
 // between side upper decks: club buildings on top of the lower bowl rim so the upper level reads closed
 {const ups=stands.filter(sd=>sd.upper);if(ups.length&&ups.every(u=>u.len<Math.PI*2-.01)){const lw=stands[0],T2=Math.PI*2,cov=a=>ups.some(u=>(((a-u.p0)%T2)+T2)%T2<u.len);let st0=null;const runs=[];
  for(let a=0;a<T2+.005;a+=.01){const c=cov(a%T2);if(!c&&st0===null)st0=a;if(c&&st0!==null){runs.push([st0,a]);st0=null}}if(st0!==null){if(runs.length&&runs[0][0]<.005)runs[0][0]=st0-T2;else runs.push([st0,T2])}
  const ri=R0IN+lw.rows*1.45-6,uro=Math.max(...ups.map(u=>u.tr)),uty=Math.max(...ups.map(u=>u.ty));runs.forEach(([a0,a1])=>{if(a1-a0<.15)return;clubs.push({ri,ro:Math.min(uro,ri+18),yb:lw.ty+3,H:lw.ty+(uty-lw.ty)*.7,p0:a0,len:a1-a0})})}}
 clubs.forEach(sd=>{const ri=sd.ri,ro=sd.ro,H=sd.H,seg=Math.max(6,Math.round(sd.len*30)),p0=sd.p0+.01,len=sd.len-.02;sd.ty=sd.yb-3;
  const hold=new THREE.Group();hold.scale.set(RX,1,RZ);G.add(hold);
  hold.add(new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(ri,sd.ty+3),new THREE.Vector2(ri,H),new THREE.Vector2(ro,H),new THREE.Vector2(ro,0)],seg,p0,len),M('#34363b',{side:THREE.DoubleSide})));
  const lv=Math.max(2,Math.round((H-sd.ty)/7));const fm=facadeMat(s,Math.max(2,Math.round(len*ri/12)),lv/3*2);fm.side=THREE.DoubleSide;
  const wi=new THREE.Mesh(new THREE.CylinderGeometry(ri-.2,ri-.2,H-sd.ty-3,seg,1,true,p0,len),fm);wi.position.y=(H+sd.ty+3)/2;hold.add(wi);
  const fo=facadeMat(s,Math.max(2,Math.round(len*ro/12)),Math.max(2,Math.round(H/7))/3*2);fo.side=THREE.DoubleSide;const wo=new THREE.Mesh(new THREE.CylinderGeometry(ro+.2,ro+.2,H,seg,1,true,p0,len),fo);wo.position.y=H/2;hold.add(wo);
  [ri-.4,ro+.4].forEach(rr=>{const bd=new THREE.Mesh(new THREE.CylinderGeometry(rr,rr,2.4,seg,1,true,p0,len),M(P,{side:THREE.DoubleSide,emissive:NIGHT?P:new THREE.Color(0),emissiveIntensity:NIGHT?.3:0}));bd.position.y=H-1.2;hold.add(bd)});
  const glass=new THREE.Mesh(new THREE.CylinderGeometry(ri-.35,ri-.35,3,seg,1,true,p0,len),new THREE.MeshStandardMaterial({color:0x1b2a3a,emissive:new THREE.Color(NIGHT?0xffd98a:0x000000),emissiveIntensity:NIGHT?.55:0,metalness:.5,roughness:.2,side:THREE.DoubleSide}));glass.position.y=H-5;hold.add(glass);
  const can=new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(ri-2,0),new THREE.Vector2(ro+.6,.4)],seg,p0,len),M('#4a4d54',{side:THREE.DoubleSide,roughness:.9}));can.position.y=H+.05;hold.add(can);const trim=new THREE.Mesh(new THREE.CylinderGeometry(ri-2,ri-2,1,seg,1,true,p0,len),M(Q,{side:THREE.DoubleSide}));trim.position.y=H+.3;hold.add(trim);
  for(let k=0;k<Math.max(2,Math.round(len*5));k++){const a=p0+(k+.5)/Math.max(2,Math.round(len*5))*len,rr=(ri+ro)/2;const u=new THREE.Mesh(new THREE.BoxGeometry(3,1.6,2.4),M('#8a8d92'));u.position.set(Math.sin(a)*rr*RX,H+.9,Math.cos(a)*rr*RZ);u.rotation.y=a;G.add(u)}
  rimY=Math.max(rimY,H)});
 // scoreboard behind an end zone (open end for horseshoes)
 const sbW=Math.min(60,14+cap/2500),sbH=sbW*.42;const sb=new THREE.Mesh(new THREE.PlaneGeometry(sbW,sbH),new THREE.MeshBasicMaterial({map:canvasTex(1024,430,(x,W,Hh)=>{x.fillStyle='#07080b';x.fillRect(0,0,W,Hh);x.fillStyle=s[7];x.fillRect(0,0,W,70);x.fillStyle='#fff';x.font='bold 50px Arial Black';x.textAlign='center';x.fillText(s[0].toUpperCase(),W/2,52);x.font='italic 900 130px Impact';x.fillStyle=s[8]==='#FFFFFF'?'#ffd24a':s[8];x.fillText('WELCOME',W/2,230);x.fillStyle='#ddd';x.font='bold 46px Arial';x.fillText(cap.toLocaleString()+' FANS STRONG',W/2,330)})}));
 const sbx=Math.max(rimR*RX,88)+8;sb.position.set(sbx,Math.max(rimY,10)+sbH/2+4,0);sb.rotation.y=-Math.PI/2;G.add(sb);
 const post=new THREE.Mesh(new THREE.BoxGeometry(2,Math.max(rimY,10)+4,2),M('#555'));post.position.set(sbx+.5,(Math.max(rimY,10)+4)/2,0);G.add(post);
 // light towers
 const outR=Math.max(rimR,...stands.map(sd=>sd.tr||0));const lights=[];
 // light towers stand OUTSIDE every deck (upper decks included): placed on an ellipse beyond the outermost facade
 const lt=cap<22000?[[-40,1],[40,1],[-40,-1],[40,-1]].map(([x,sz])=>[x,sz*(outR*RZ+8)]):[.62,Math.PI-.62,Math.PI+.62,-.62,0,Math.PI].map(a=>[Math.sin(a)*(outR+9)*RX,Math.cos(a)*(outR+9)*RZ]);
 lt.forEach(([x,z])=>{const h=Math.max(rimY+22,32);const pole=new THREE.Mesh(new THREE.CylinderGeometry(.6,.9,h,6),M('#777'));pole.position.set(x,h/2,z);G.add(pole);
  const head=new THREE.Mesh(new THREE.BoxGeometry(10,6,1),new THREE.MeshBasicMaterial({color:NIGHT?0xfffbe8:0x9a9a9a}));head.position.set(x,h+2,z);head.lookAt(0,0,0);G.add(head);lights.push(head.position.clone())});
 // goalposts, field apron
 if(!opt.noCrowd)[-60,60].forEach(x=>{const gm=M('#ffd400',{roughness:.4});const base=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,4,8),gm);base.position.set(x,2,0);const cb=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,6.2,8),gm);cb.rotation.x=Math.PI/2;cb.position.set(x,4,0);G.add(base,cb);
  [-3.1,3.1].forEach(z=>{const u=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,10,8),gm);u.position.set(x,9,z);G.add(u)})});
 return {rimR,rimY,lights,fans,stands}}

// ---------- sky ----------
function buildSky(G,b){const sky=new THREE.Mesh(new THREE.SphereGeometry(5000,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{top:{value:new THREE.Color(NIGHT?0x050a1c:0x3d7fd6)},hor:{value:new THREE.Color(NIGHT?(b.city?0x3a2f45:0x1a2238):0xcfe3f5)}},
 vertexShader:'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 top,hor;varying float h;void main(){gl_FragColor=vec4(mix(hor,top,pow(clamp(h*2.2,0.,1.),.7)),1.);}'}));G.add(sky);
 if(NIGHT){const pts=[];for(let i=0;i<1500;i++){const a=Math.random()*6.283,e=Math.random()*1.3+.1;pts.push(Math.cos(a)*Math.cos(e)*4800,Math.sin(e)*4800,Math.sin(a)*Math.cos(e)*4800)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));G.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:4,sizeAttenuation:false})))}
 S.fog=new THREE.Fog(NIGHT?0x10162a:0xcfe3f5,1600,6500)}

// stadium expansion under construction: cranes, scaffolding and a banner on the home side
function addConstruction(G,st,seats,s){const z=-(st.rimR*RZ+14),y0=st.rimY;const yel=M('#f2b705',{roughness:.5});
 [-28,30].forEach((x,i)=>{const h=y0+55+i*10;const mast=new THREE.Mesh(new THREE.BoxGeometry(2.4,h,2.4),new THREE.MeshStandardMaterial({color:0xf2b705,wireframe:false}));mast.position.set(x,h/2,z-6);G.add(mast);
  const jib=new THREE.Mesh(new THREE.BoxGeometry(60,1.8,1.8),yel);jib.position.set(x+14*(i?-1:1),h,z-6);jib.rotation.y=i?.5:-.35;G.add(jib);
  const cab=new THREE.Mesh(new THREE.BoxGeometry(4,3,3),M('#333'));cab.position.set(x,h-2.5,z-6);G.add(cab);
  const line=new THREE.Mesh(new THREE.CylinderGeometry(.1,.1,h*.6,4),M('#222'));line.position.set(x+(i?-22:24),h*.7,z-6+(i?11:-9));G.add(line)});
 const w=Math.min(110,30+seats/150),hgt=Math.max(10,seats/900);const sc=new THREE.Mesh(new THREE.BoxGeometry(w,hgt,10),new THREE.MeshStandardMaterial({color:0x9aa0a6,wireframe:true}));sc.position.set(0,y0+hgt/2+1,z+4);G.add(sc);
 const deck=new THREE.Mesh(new THREE.BoxGeometry(w*.9,1,10),M('#7a7d82'));deck.position.set(0,y0+hgt*.55,z+4);G.add(deck);
 const ban=new THREE.Mesh(new THREE.PlaneGeometry(w*.8,w*.8*.12),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,map:canvasTex(1024,123,(x,W,H)=>{x.fillStyle='#111';x.fillRect(0,0,W,H);x.fillStyle='#f2b705';for(let k=0;k<W;k+=60){x.fillRect(k,0,30,12);x.fillRect(k+30,H-12,30,12)}x.fillStyle='#fff';x.font='900 58px Arial Black';x.textAlign='center';x.textBaseline='middle';x.fillText('+'+seats.toLocaleString()+' SEATS · OPENING NEXT SEASON',W/2,H/2+2)})}));
 ban.position.set(0,y0+hgt+w*.06+3,z+9.5);G.add(ban)}

// ---------- crowd people (owner Dec 29, 2026: "a more realistic looking crowd") ----------
// One instance per fan across 3-4 instanced meshes that share the same transform: shirt/torso (school colors),
// head (skin tones), hair or cap, and raised arms for cheering fans. All parts share one material so any
// vertex-shader bounce applied to the material moves the whole person together.
function _mergeGeos(list){let P=[],N=[];for(const g0 of list){const g=g0.index?g0.toNonIndexed():g0;P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return g}
const SKIN=['#f1d3bf','#e7bfa0','#d6a483','#bf8a64','#a06e4c','#83553a','#6a432d','#4f3122'].map(c=>new THREE.Color(c));
const HAIR=['#1d1612','#2e2018','#4a3325','#6b4b2f','#8e6b45','#b49264','#3a3a3a','#8a8a8a'].map(c=>new THREE.Color(c));
function buildPeople(G,fans,mat,pick,ph){
 const torso=new THREE.CylinderGeometry(.24,.2,.62,5);torso.translate(0,.66,0);const shoulders=new THREE.SphereGeometry(.24,5,3,0,Math.PI*2,0,Math.PI/2);shoulders.scale(1.15,.45,.8);shoulders.translate(0,.96,0);
 const bodyG=_mergeGeos([torso,shoulders]);bodyG.scale(1,1,.75);
 const headG=new THREE.IcosahedronGeometry(.15,0);headG.scale(.95,1.08,1);headG.translate(0,1.18,0);
 const topG=new THREE.SphereGeometry(.16,6,3,0,Math.PI*2,0,Math.PI*.45);topG.translate(0,1.2,-.01);
 const capG=_mergeGeos([(()=>{const c=new THREE.SphereGeometry(.165,6,3,0,Math.PI*2,0,Math.PI*.5);c.translate(0,1.2,0);return c})(),(()=>{const b=new THREE.BoxGeometry(.2,.025,.16);b.translate(0,1.215,.17);return b})()]);
 const armG=_mergeGeos([-1,1].map(sx=>{const a=new THREE.BoxGeometry(.09,.52,.09);a.rotateZ(sx*-.18);a.translate(sx*.27,1.24,0);return a}));
 const sel={body:[],head:[],top:[],cap:[],arm:[]},C={body:[],head:[],top:[],cap:[],arm:[]},o=new THREE.Object3D();const mats=[];
 fans.forEach((f,i)=>{const p=pick(i);if(!p)return;o.position.set(f[0],f[1],f[2]);o.rotation.set((Math.random()-.5)*.12,f[3]+(Math.random()-.5)*.5,(Math.random()-.5)*.08);const s=p.scale||1;o.scale.set(s,s*(.95+Math.random()*.1),s);o.updateMatrix();const m=o.matrix.clone();
  sel.body.push([m,i]);C.body.push(p.shirt);sel.head.push([m,i]);C.head.push(p.skin);if(p.cap){sel.cap.push([m,i]);C.cap.push(p.cap)}else{sel.top.push([m,i]);C.top.push(p.hair)}if(p.arms){sel.arm.push([m,i]);C.arm.push(p.shirt)}});
 const geos={body:bodyG,head:headG,top:topG,cap:capG,arm:armG},out=[];
 for(const k in sel){const L=sel[k];if(!L.length)continue;const g=geos[k];if(ph){const a=new Float32Array(L.length);L.forEach(([m,i],j)=>a[j]=ph[i]);g.setAttribute('ph',new THREE.InstancedBufferAttribute(a,1))}
  const im=new THREE.InstancedMesh(g,mat,L.length);L.forEach(([m],j)=>{im.setMatrixAt(j,m);im.setColorAt(j,C[k][j])});im.frustumCulled=false;G.add(im);out.push(im)}
 return out}

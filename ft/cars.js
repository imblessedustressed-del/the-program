/* Full Throttle: race cars (three.js r128). Original designs, no real brands.
   Cup: stock-car silhouette (extruded body + narrower greenhouse), wrap livery, door number, roof number, spoiler, splitter.
   F1: open-wheel car with nose, multi-element wings, sidepods, halo, airbox. */
'use strict';
let CARENV=null;
function carEnv(){
  if(CARENV)return CARENV;const face=(top)=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
    if(top===1){g.fillStyle=NIGHT?'#0a0f20':'#5d8fd6';g.fillRect(0,0,128,128);g.fillStyle=NIGHT?'#fff4dc':'#ffffff';g.fillRect(20,40,88,14);g.fillRect(36,80,56,10)}
    else if(top===-1){g.fillStyle=NIGHT?'#08080a':'#3b3f3a';g.fillRect(0,0,128,128)}
    else{const gr=g.createLinearGradient(0,0,0,128);gr.addColorStop(0,NIGHT?'#0b1024':'#78a6e6');gr.addColorStop(.48,NIGHT?'#3a3550':'#e8f0f8');gr.addColorStop(.52,NIGHT?'#121214':'#6d6f68');gr.addColorStop(1,NIGHT?'#060606':'#3b3f3a');g.fillStyle=gr;g.fillRect(0,0,128,128);
      g.fillStyle=NIGHT?'rgba(255,245,220,.9)':'rgba(255,255,255,.85)';g.fillRect(10,44,30,6);g.fillRect(70,40,40,5)}return c};
  CARENV=new THREE.CubeTexture([face(0),face(0),face(1),face(-1),face(0),face(0)]);CARENV.needsUpdate=true;return CARENV}
function decalTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.clearRect(0,0,w,h);draw(g,w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=R.capabilities.getMaxAnisotropy();return t}
const isLight=c=>{const q=new THREE.Color(c);return q.r*.3+q.g*.59+q.b*.11>.6};
function extrude(pts,depth,bevel){const sh=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));const g=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:!!bevel,bevelThickness:bevel||0,bevelSize:bevel||0,bevelSegments:3,curveSegments:8});
  g.rotateY(-Math.PI/2);g.translate(depth/2,0,0);g.computeVertexNormals();return g}
let CGEO=null;
function carGeos(){if(CGEO)return CGEO;CGEO={};
  // Cup body: lower body to the beltline with hood/deck; nose and tail shaped
  CGEO.lower=extrude([[-2.5,.2],[-2.52,.62],[-2.47,.82],[-2.3,.9],[-1.6,.93],[1.15,.93],[1.55,.9],[2.12,.8],[2.42,.68],[2.55,.5],[2.6,.3],[2.62,.17],[2.3,.13],[1.9,.16],[-2.2,.16]],1.74,.11);
  CGEO.green=extrude([[-1.62,.9],[-1.25,1.06],[-.62,1.27],[.38,1.29],[.72,1.2],[1.22,.92]],1.36,.08);
  CGEO.wheel=new THREE.CylinderGeometry(.36,.36,.32,24);CGEO.wheel.rotateZ(Math.PI/2);
  CGEO.wheelF=new THREE.CylinderGeometry(.36,.36,.38,24);CGEO.wheelF.rotateZ(Math.PI/2);
  CGEO.wheelR=new THREE.CylinderGeometry(.36,.36,.44,24);CGEO.wheelR.rotateZ(Math.PI/2);
  CGEO.rimFace=new THREE.CircleGeometry(.27,20);
  const rt=decalTex(128,128,(g,w,h)=>{g.fillStyle='#111';g.beginPath();g.arc(64,64,62,0,7);g.fill();g.strokeStyle='#d8dadd';g.lineWidth=9;for(let k=0;k<5;k++){const a=k*Math.PI*2/5;g.beginPath();g.moveTo(64,64);g.lineTo(64+Math.cos(a)*56,64+Math.sin(a)*56);g.stroke()}g.fillStyle='#d8dadd';g.beginPath();g.arc(64,64,14,0,7);g.fill();g.strokeStyle='#c9cbce';g.lineWidth=5;g.beginPath();g.arc(64,64,58,0,7);g.stroke();g.fillStyle='#f6c400';g.beginPath();g.arc(64,64,6,0,7);g.fill()});
  CGEO.rimM=new THREE.MeshPhongMaterial({map:rt,specular:0x999999,shininess:60});
  const tt=decalTex(256,32,(g,w,h)=>{g.fillStyle='#141414';g.fillRect(0,0,w,h);g.fillStyle='#e8e8e8';g.font='bold 22px Arial';for(let x=10;x<w;x+=128)g.fillText('RACING SLICK',x,23)});tt.wrapS=THREE.RepeatWrapping;
  CGEO.tireM=new THREE.MeshStandardMaterial({color:0x161616,roughness:.88});
  CGEO.black=new THREE.MeshPhongMaterial({color:0x0d0d0f,specular:0x222222,shininess:30});
  CGEO.carbon=new THREE.MeshPhongMaterial({color:0x1c1e22,specular:0x555555,shininess:80,envMap:carEnv(),combine:THREE.MixOperation,reflectivity:.12});
  CGEO.glass=new THREE.MeshPhongMaterial({color:0x0a0e15,specular:0xffffff,shininess:120,envMap:carEnv(),combine:THREE.MixOperation,reflectivity:.45});
  return CGEO}
function paint(c){return new THREE.MeshPhongMaterial({color:c,specular:0x777777,shininess:90,envMap:carEnv(),combine:THREE.MixOperation,reflectivity:.1})}
function cupLivery(car){ // transparent wrap decal for the door side: stripes, number, sponsor, manufacturer
  const lightBody=isLight(car.c1),ink=lightBody?'#111':'#fff';
  return decalTex(1024,256,(g,w,h)=>{
    g.fillStyle=car.c2;g.beginPath();g.moveTo(0,h*.78);g.bezierCurveTo(w*.28,h*.3,w*.5,h*.98,w,h*.38);g.lineTo(w,h*.58);g.bezierCurveTo(w*.55,h*1.15,w*.3,h*.52,0,h*.98);g.fill();
    g.fillStyle='rgba(255,255,255,.18)';g.fillRect(0,h*.05,w,6);
    // door number box
    g.fillStyle='#fff';g.beginPath();g.ellipse(w*.47,h*.47,94,82,0,0,7);g.fill();g.lineWidth=10;g.strokeStyle=car.c2;g.stroke();
    g.fillStyle='#111';g.font='900 italic 132px "Arial Black",Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(car.num,w*.47,h*.5);
    g.fillStyle=ink;g.font='900 italic 34px Arial';g.fillText((car.spon||car.team||'').toUpperCase().slice(0,20),w*.78,h*.25);
    g.font='700 20px Arial';g.fillText(car.name.toUpperCase(),w*.27,h*.13);
    g.font='900 26px Arial';g.fillText((car.make||'').toUpperCase(),w*.16,h*.74);
    // contingency strip
    for(let k=0;k<6;k++){g.fillStyle=['#e10600','#111','#1d4fa8','#ffd100','#fff','#2e7d32'][k];g.fillRect(w*.62+k*30,h*.82,26,16)}
  })}
function cupCar(car){
  const G=carGeos(),grp=new THREE.Group(),body=new THREE.Group();grp.add(body);
  const pm=paint(car.c1);
  const lower=new THREE.Mesh(G.lower,pm);body.add(lower);
  const green=new THREE.Mesh(G.green,[pm,G.glass]);body.add(green);car.cabin=[green];
  const wv=new THREE.MeshPhongMaterial({color:0x0a0e15,specular:0xffffff,shininess:120,envMap:carEnv(),combine:THREE.MixOperation,reflectivity:.45,polygonOffset:true,polygonOffsetFactor:-2,side:THREE.DoubleSide});
  for(const sd of [1,-1]){const sh=new THREE.Shape([new THREE.Vector2(-1.05,.98),new THREE.Vector2(-.58,1.2),new THREE.Vector2(.34,1.22),new THREE.Vector2(.95,.98)]);const wg=new THREE.ShapeGeometry(sh);wg.rotateY(-Math.PI/2);const w=new THREE.Mesh(wg,wv);w.position.x=sd*(.68+.085);body.add(w);car.cabin.push(w)}
  // roof panel in body color with the roof number
  const roof=new THREE.Mesh(new THREE.BoxGeometry(1.42,.06,1.12),pm);roof.position.set(0,1.335,-.12);body.add(roof);car.cabin.push(roof);
  const rn=new THREE.Mesh(new THREE.PlaneGeometry(.8,.8),new THREE.MeshStandardMaterial({map:decalTex(128,128,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(6,6,116,116);g.fillStyle='#111';g.font='900 italic 84px "Arial Black",Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(car.num,64,70)}),transparent:true,roughness:.4}));
  rn.rotation.x=-Math.PI/2;rn.rotation.z=Math.PI;rn.position.set(0,1.365,-.1);body.add(rn);car.cabin.push(rn);
  // A-pillars / window frames in body color
  for(const x of [-.68,.68]){const ap=new THREE.Mesh(new THREE.BoxGeometry(.07,.48,.07),pm);ap.position.set(x,1.1,.82);ap.rotation.x=.95;body.add(ap);car.cabin.push(ap)}
  // side livery decals
  const lv=new THREE.MeshStandardMaterial({map:cupLivery(car),transparent:true,metalness:.3,roughness:.3,polygonOffset:true,polygonOffsetFactor:-2});
  for(const sd of [1,-1]){const d=new THREE.Mesh(new THREE.PlaneGeometry(4.7,.72),lv);d.position.set(sd*(.87+.115),.56,0);d.rotation.y=sd*Math.PI/2;if(sd<0)d.scale.x=-1;body.add(d)}
  // hood sponsor
  const hd=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.9),new THREE.MeshStandardMaterial({map:decalTex(512,256,(g,w,h)=>{g.fillStyle=car.c2;g.fillRect(0,h*.15,w,h*.7);g.fillStyle=isLight(car.c2)?'#111':'#fff';g.font='900 italic 70px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText((car.spon||car.team||'').toUpperCase().split(' ')[0].slice(0,12),w/2,h/2)}),transparent:true,roughness:.3,polygonOffset:true,polygonOffsetFactor:-2}));
  hd.rotation.x=-Math.PI/2+.17;hd.position.set(0,.98,1.62);body.add(hd);
  // spoiler, splitter, skirts, lights
  const sp=new THREE.Mesh(new THREE.BoxGeometry(1.78,.2,.04),G.carbon);sp.position.set(0,1.1,-2.4);sp.rotation.x=-.3;body.add(sp);
  for(const x of [-.89,.89]){const e=new THREE.Mesh(new THREE.BoxGeometry(.03,.24,.3),G.carbon);e.position.set(x,1.06,-2.32);body.add(e)}
  const spl=new THREE.Mesh(new THREE.BoxGeometry(1.9,.05,.5),G.carbon);spl.position.set(0,.14,2.5);body.add(spl);
  for(const x of [-.99,.99]){const sk=new THREE.Mesh(new THREE.BoxGeometry(.06,.12,3.0),G.black);sk.position.set(x,.2,0);body.add(sk)}
  const hl=new THREE.MeshStandardMaterial({color:0xfff2c2,emissive:0x665a33,roughness:.2});for(const x of [-.62,.62]){const l=new THREE.Mesh(new THREE.PlaneGeometry(.38,.1),hl);l.position.set(x,.66,2.47);l.rotation.x=-.5;body.add(l)}
  const tl=new THREE.MeshStandardMaterial({color:0xff2a2a,emissive:0x8a0000,roughness:.3});for(const x of [-.6,.6]){const l=new THREE.Mesh(new THREE.PlaneGeometry(.45,.09),tl);l.position.set(x,.76,-2.63);l.rotation.y=Math.PI;body.add(l)}
  // wheels with rims
  car.wheels=[];for(const [x,z] of [[.86,1.55],[-.86,1.55],[.86,-1.5],[-.86,-1.5]]){const w=new THREE.Group();const t=new THREE.Mesh(G.wheel,G.tireM);w.add(t);
    const rf=new THREE.Mesh(G.rimFace,G.rimM);rf.position.x=Math.sign(x)*.165;rf.rotation.y=Math.sign(x)*Math.PI/2;t.add(rf);w.position.set(x,.36,z);grp.add(w);car.wheels.push(w)}
  body.traverse(o=>{if(o.isMesh){o.castShadow=true}});
  return grp;
}
function f1Car(car){
  const G=carGeos(),grp=new THREE.Group(),body=new THREE.Group();grp.add(body);
  const c1=paint(car.c1),c2=paint(car.c2),cb=G.carbon;
  // chassis: tapered tub + nose, extruded side profile
  const tub=new THREE.Mesh(extrude([[-1.2,.25],[-1.2,.72],[-.2,.82],[.55,.78],[1.25,.6],[2.4,.38],[2.65,.3],[2.6,.2],[-1.2,.2]],.7,.06),c1);body.add(tub);
  // sidepods with undercut
  for(const sd of [-1,1]){const pod=new THREE.Mesh(extrude([[-1.6,.25],[-1.4,.62],[.2,.7],[.55,.62],[.6,.34],[.3,.22],[-1.6,.22]],.42,.05),c1);pod.position.x=sd*.58;body.add(pod)}
  // engine cover sloping to the gearbox, fin, airbox
  const cover=new THREE.Mesh(extrude([[-2.2,.35],[-2.2,.55],[-.6,.98],[.05,1.05],[.25,.9],[.2,.6],[-2.2,.35]],.5,.06),c1);body.add(cover);
  const fin=new THREE.Mesh(new THREE.BoxGeometry(.03,.32,1.3),c2);fin.position.set(0,1.05,-1.0);fin.rotation.x=-.18;body.add(fin);
  const air=new THREE.Mesh(new THREE.BoxGeometry(.3,.26,.25),cb);air.position.set(0,1.12,.0);body.add(air);
  // floor / plank
  const floor=new THREE.Mesh(new THREE.BoxGeometry(1.6,.04,3.6),cb);floor.position.set(0,.12,-.4);body.add(floor);
  // front wing: 3 elements + endplates
  for(let k=0;k<3;k++){const e=new THREE.Mesh(new THREE.BoxGeometry(1.95-k*.12,.025,.22),k?c2:cb);e.position.set(0,.12+k*.07,2.82-k*.14);e.rotation.x=-.12*k;body.add(e)}
  for(const sd of [-.98,.98]){const ep=new THREE.Mesh(new THREE.BoxGeometry(.03,.26,.55),cb);ep.position.set(sd,.22,2.72);body.add(ep)}
  // rear wing with DRS flap, beam wing, endplates
  const rw=new THREE.Mesh(new THREE.BoxGeometry(1.0,.05,.34),c2);rw.position.set(0,.98,-2.38);rw.rotation.x=.12;body.add(rw);
  const flap=new THREE.Mesh(new THREE.BoxGeometry(1.0,.04,.18),cb);flap.position.set(0,1.08,-2.5);flap.rotation.x=.5;body.add(flap);car.drs=flap;
  const bw=new THREE.Mesh(new THREE.BoxGeometry(.9,.03,.2),cb);bw.position.set(0,.5,-2.35);body.add(bw);
  for(const sd of [-.5,.5]){const ep=new THREE.Mesh(new THREE.BoxGeometry(.03,.62,.7),c1);ep.position.set(sd,.86,-2.35);body.add(ep)}
  // halo and helmet
  const halo=new THREE.Mesh(new THREE.TorusGeometry(.36,.035,8,24,Math.PI),cb);halo.rotation.x=-Math.PI/2+.2;halo.position.set(0,.94,.42);body.add(halo);car.cabin=[halo];
  const hp=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.42,8),cb);hp.position.set(0,.9,.86);hp.rotation.x=.55;body.add(hp);car.cabin.push(hp);
  const helm=new THREE.Mesh(new THREE.SphereGeometry(.16,16,12),new THREE.MeshPhongMaterial({color:car.c2,specular:0xaaaaaa,shininess:100,envMap:carEnv(),combine:THREE.MixOperation,reflectivity:.25}));helm.position.set(0,.93,.3);body.add(helm);car.cabin.push(helm);
  const visor=new THREE.Mesh(new THREE.SphereGeometry(.162,16,8,-.9,1.8,1.2,.55),G.glass);visor.position.copy(helm.position);body.add(visor);car.cabin.push(visor);
  // mirrors
  for(const sd of [-.42,.42]){const m=new THREE.Mesh(new THREE.BoxGeometry(.14,.07,.04),c1);m.position.set(sd,.9,.75);body.add(m)}
  // decals: number on the nose, team on sidepods/cover
  const nose=new THREE.Mesh(new THREE.PlaneGeometry(.32,.32),new THREE.MeshStandardMaterial({map:decalTex(128,128,(g,w,h)=>{g.fillStyle=isLight(car.c1)?'#111':'#fff';g.font='900 italic 92px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(car.num,64,68)}),transparent:true,polygonOffset:true,polygonOffsetFactor:-2}));
  nose.rotation.x=-Math.PI/2+.22;nose.position.set(0,.55,1.75);body.add(nose);
  const tm=new THREE.MeshStandardMaterial({map:decalTex(512,128,(g,w,h)=>{g.fillStyle=car.c2;g.fillRect(0,h*.62,w,h*.16);g.fillStyle=isLight(car.c1)?'#111':'#fff';g.font='900 italic 52px Arial';g.textAlign='center';g.fillText((car.spon||car.team||'').toUpperCase().slice(0,16),w/2,h*.5)}),transparent:true,polygonOffset:true,polygonOffsetFactor:-2});
  for(const sd of [1,-1]){const d=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.36),tm);d.position.set(sd*(.79+.05),.47,-.6);d.rotation.y=sd*Math.PI/2;body.add(d);
    const d2=new THREE.Mesh(new THREE.PlaneGeometry(1.4,.3),tm);d2.position.set(sd*.29,.84,-1.0);d2.rotation.y=sd*Math.PI/2;d2.rotation.z=sd*.25;body.add(d2)}
  // wheels: big front and rear with rim faces
  car.wheels=[];for(const [x,z,f] of [[.86,1.78,1],[-.86,1.78,1],[.83,-1.6,0],[-.83,-1.6,0]]){const w=new THREE.Group();const t=new THREE.Mesh(f?G.wheelF:G.wheelR,G.tireM);w.add(t);
    const rf=new THREE.Mesh(G.rimFace,G.rimM);rf.position.x=Math.sign(x)*(f?.195:.225);rf.rotation.y=Math.sign(x)*Math.PI/2;t.add(rf);
    // suspension arms
    const arm=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,Math.abs(x)-.3,5),cb);arm.rotation.z=Math.PI/2;arm.position.set(x/2+Math.sign(x)*.12,.4,z);grp.add(arm);
    w.position.set(x,.36,z);grp.add(w);car.wheels.push(w)}
  body.traverse(o=>{if(o.isMesh)o.castShadow=true});
  return grp;
}

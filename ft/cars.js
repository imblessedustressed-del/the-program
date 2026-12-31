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
  CARENV=new THREE.CubeTexture([face(0),face(0),face(1),face(-1),face(0),face(0)]);CARENV.encoding=THREE.sRGBEncoding;CARENV.needsUpdate=true;return CARENV}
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
// Clear-coated paint (PBR): dark colors stay dark with glossy reflections at the edges instead of washing out to gray
function paint(c){const q=new THREE.Color(c),lum=q.r*.3+q.g*.59+q.b*.11,lin=new THREE.Color(c).convertSRGBToLinear();
  return new THREE.MeshPhysicalMaterial({color:lin,roughness:lum<.15?.42:.34,metalness:0,clearcoat:1,clearcoatRoughness:.07,envMap:carEnv(),envMapIntensity:lum<.15?.38:.7,reflectivity:.35})}
// ---------- sponsor logos (made-up brands; each name gets its own look from a hash) ----------
function shash(x){let h=2166136261;for(const c of String(x))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
const BRANDPAL=[['#e10600','#ffffff','#ffd100'],['#ffd100','#111111','#e10600'],['#0047ab','#ffffff','#ffd100'],['#111111','#ffd100','#e10600'],['#00843d','#ffffff','#ffd100'],['#ff6a13','#ffffff','#111111'],['#ffffff','#c8102e','#0033a0'],['#5b2c83','#ffffff','#ffd100'],['#00a3e0','#ffffff','#003366'],['#ffffff','#0033a0','#e10600'],['#1a1a1a','#ff2d2d','#ffffff'],['#f4f4f4','#00843d','#111111'],['#8b0000','#ffffff','#c0c0c0'],['#003366','#7fd3ff','#ffffff']];
function brandOf(name){const h=shash(name);const p=BRANDPAL[h%BRANDPAL.length];return {bg:p[0],fg:p[1],ac:p[2],st:(h>>>5)%5}}
function fitText(g,txt,maxW,size,font){let z=size;g.font=font.replace('#',z);while(g.measureText(txt).width>maxW&&z>10){z-=2;g.font=font.replace('#',z)}return z}
function rrect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function drawLogo(g,name,cx,cy,w,h){ // a sponsor decal centered at cx,cy inside a w x h box
  if(!name)return;const b=brandOf(name),N=String(name).toUpperCase(),W=N.split(' ');g.save();g.translate(cx,cy);g.textAlign='center';g.textBaseline='middle';
  const F='900 italic #px "Arial Black",Arial',F2='800 #px Arial';
  if(b.st===0){ // bold box with a stripe
    rrect(g,-w/2,-h/2,w,h,h*.16);g.fillStyle=b.bg;g.fill();g.lineWidth=Math.max(2,h*.05);g.strokeStyle=b.fg;g.stroke();
    g.fillStyle=b.ac;g.fillRect(-w/2+h*.18,h*.28,w-h*.36,h*.08);g.fillStyle=b.fg;fitText(g,N,w*.88,h*.52,F);g.fillText(N,0,-h*.05);
  }else if(b.st===1){ // oval
    g.beginPath();g.ellipse(0,0,w/2,h/2,0,0,7);g.fillStyle=b.bg;g.fill();g.lineWidth=Math.max(3,h*.07);g.strokeStyle=b.ac;g.stroke();
    g.beginPath();g.ellipse(0,0,w/2-h*.1,h/2-h*.1,0,0,7);g.lineWidth=Math.max(1,h*.025);g.strokeStyle=b.fg;g.stroke();
    g.fillStyle=b.fg;fitText(g,N,w*.76,h*.42,F);g.fillText(N,0,h*.02);
  }else if(b.st===2){ // two-line wordmark with a swoosh
    rrect(g,-w/2,-h/2,w,h,h*.1);g.fillStyle=b.bg;g.fill();
    const top=W[0],rest=W.slice(1).join(' ');g.fillStyle=b.fg;fitText(g,top,w*.9,h*(rest?.5:.62),F);g.fillText(top,0,rest?-h*.14:0);
    if(rest){g.fillStyle=b.ac;fitText(g,rest,w*.8,h*.24,F2);g.fillText(rest,0,h*.26)}
    g.strokeStyle=b.ac;g.lineWidth=Math.max(2,h*.05);g.beginPath();g.moveTo(-w*.44,h*(rest?.08:.3));g.quadraticCurveTo(0,h*(rest?.16:.42),w*.44,h*(rest?.04:.24));g.stroke();
  }else if(b.st===3){ // emblem + name bar
    rrect(g,-w/2+h*.3,-h*.32,w-h*.3,h*.64,h*.12);g.fillStyle=b.bg;g.fill();
    g.beginPath();g.arc(-w/2+h*.48,0,h*.46,0,7);g.fillStyle=b.ac;g.fill();g.lineWidth=Math.max(2,h*.06);g.strokeStyle=b.fg;g.stroke();
    g.fillStyle=b.fg;fitText(g,N[0],h*.6,h*.56,F);g.fillText(N[0],-w/2+h*.48,h*.02);
    fitText(g,N,w-h*1.25,h*.38,F);g.fillText(N,h*.48,h*.02);
  }else{ // slanted speed badge
    g.beginPath();g.moveTo(-w/2+h*.35,-h/2);g.lineTo(w/2,-h/2);g.lineTo(w/2-h*.35,h/2);g.lineTo(-w/2,h/2);g.closePath();g.fillStyle=b.bg;g.fill();
    g.fillStyle=b.ac;for(let k=0;k<3;k++)g.fillRect(-w/2+h*(.1+k*.14),-h*.3+k*h*.22,h*.5,h*.09);
    g.fillStyle=b.fg;fitText(g,N,w*.78,h*.5,F);g.fillText(N,h*.25,h*.02);
  }
  g.restore()}
function decalMesh(pw,ph,tw,th,draw,extra){const m=new THREE.MeshStandardMaterial(Object.assign({map:decalTex(tw,th,draw),transparent:true,roughness:.32,metalness:.15,polygonOffset:true,polygonOffsetFactor:-3},extra||{}));return new THREE.Mesh(new THREE.PlaneGeometry(pw,ph),m)}
function cupLivery(car,flip){ // door-side wrap: swoosh, door number, primary sponsor on the quarter panel, associates on the fender and rocker
  const lightBody=isLight(car.c1),ink=lightBody?'#111':'#fff',sps=car.sps||[],prim=car.spon||car.team||'';
  return decalTex(2048,316,(g,w,h)=>{const X=f=>(flip?1-f:f)*w;
    g.save();if(flip){g.translate(w,0);g.scale(-1,1)}
    g.fillStyle=car.c2;g.beginPath();g.moveTo(0,h*.8);g.bezierCurveTo(w*.28,h*.3,w*.52,h*.98,w,h*.36);g.lineTo(w,h*.56);g.bezierCurveTo(w*.55,h*1.14,w*.3,h*.54,0,h*.99);g.fill();
    g.fillStyle='rgba(255,255,255,.16)';g.fillRect(0,h*.04,w,5);g.restore();
    // door number
    g.fillStyle='#fff';g.beginPath();g.ellipse(X(.45),h*.47,128,112,0,0,7);g.fill();g.lineWidth=12;g.strokeStyle=car.c2;g.stroke();
    g.fillStyle='#111';g.font='900 italic 178px "Arial Black",Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(car.num,X(.45),h*.5);
    // driver name over the door, manufacturer by the headlight
    g.fillStyle=ink;g.font='800 26px Arial';g.fillText(String(car.name||'').toUpperCase(),X(.45),h*.065);
    if(car.make){g.font='900 italic 34px Arial';g.fillText(String(car.make).toUpperCase(),X(.07),h*.72)}
    // primary sponsor big on the rear quarter panel, associates on the front fender / B-post / rocker
    drawLogo(g,prim,X(.77),h*.42,640,170);
    if(sps[0])drawLogo(g,sps[0],X(.2),h*.38,360,104);
    if(sps[1])drawLogo(g,sps[1],X(.6),h*.2,210,60);
    if(sps[2])drawLogo(g,sps[2],X(.22),h*.86,300,46);
    if(sps[3])drawLogo(g,sps[3],X(.78),h*.87,300,46);
    // contingency strip by the rear wheel
    for(let k=0;k<6;k++){g.fillStyle=['#e10600','#111','#1d4fa8','#ffd100','#fff','#2e7d32'][k];g.fillRect(X(.58)+(flip?-200:0)+k*30,h*.78,26,14)}
  })}
// three Cup bodies, like the real series' three manufacturers: same chassis, different noses, rooflines and tails
const MAKE_SHAPE={
  apex:{lower:[[-2.5,.2],[-2.52,.64],[-2.45,.84],[-2.3,.9],[-1.6,.93],[1.05,.92],[1.6,.85],[2.2,.7],[2.52,.54],[2.64,.34],[2.66,.17],[2.3,.13],[1.9,.16],[-2.2,.16]],
        green:[[-1.78,.9],[-1.32,1.05],[-.6,1.27],[.4,1.29],[.76,1.2],[1.28,.92]],nose:-.62,fas:'apex'},
  vanguard:{lower:[[-2.5,.2],[-2.52,.7],[-2.49,.87],[-2.34,.93],[-1.6,.96],[1.1,.96],[1.55,.94],[2.15,.88],[2.47,.8],[2.58,.56],[2.6,.17],[2.3,.13],[1.9,.16],[-2.2,.16]],
        green:[[-1.48,.94],[-1.12,1.09],[-.55,1.28],[.35,1.29],[.7,1.21],[1.12,.96]],nose:-.22,fas:'vanguard'},
  titan:{lower:[[-2.5,.2],[-2.52,.62],[-2.46,.82],[-2.3,.9],[-1.6,.93],[1.15,.93],[1.55,.9],[2.12,.8],[2.42,.68],[2.55,.5],[2.6,.3],[2.62,.17],[2.3,.13],[1.9,.16],[-2.2,.16]],
        green:[[-1.66,.92],[-1.42,1.02],[-1.0,1.2],[-.55,1.29],[.38,1.3],[.72,1.2],[1.22,.93]],nose:-.45,fas:'titan'}};
function makeKey(m){m=String(m||'').toLowerCase();return m.startsWith('van')?'vanguard':m.startsWith('tit')?'titan':'apex'}
function cupShell(k){const G=carGeos();G.shell=G.shell||{};if(G.shell[k])return G.shell[k];const M=MAKE_SHAPE[k];G.shell[k]={lower:extrude(M.lower,1.74,.11),green:extrude(M.green,1.36,.08)};return G.shell[k]}
function fascia(car,k){ // sticker headlights + grille, the way Cup cars carry them
  return decalMesh(1.8,.5,720,200,(g,w,h)=>{g.clearRect(0,0,w,h);const lc='#f4f0e2',gr='#141518';
    if(k==='apex'){g.fillStyle=gr;g.beginPath();g.moveTo(w*.2,h*.55);g.lineTo(w*.8,h*.55);g.lineTo(w*.86,h*.95);g.lineTo(w*.14,h*.95);g.fill();
      for(const sd of [-1,1]){g.fillStyle=lc;g.beginPath();g.moveTo(w/2+sd*w*.18,h*.22);g.lineTo(w/2+sd*w*.47,h*.08);g.lineTo(w/2+sd*w*.45,h*.22);g.lineTo(w/2+sd*w*.2,h*.36);g.fill();g.fillStyle='#ffb000';g.fillRect(w/2+sd*w*.42-(sd<0?28:0),h*.1,28,6)}}
    else if(k==='vanguard'){g.fillStyle=gr;g.beginPath();g.moveTo(w*.27,h*.12);g.lineTo(w*.73,h*.12);g.lineTo(w*.69,h*.8);g.lineTo(w*.31,h*.8);g.fill();g.strokeStyle='#3a3c40';g.lineWidth=4;for(let y=h*.2;y<h*.78;y+=12){g.beginPath();g.moveTo(w*.3,y);g.lineTo(w*.7,y);g.stroke()}
      for(const sd of [-1,1]){g.fillStyle=lc;g.fillRect(w/2+sd*w*.32-(sd<0?w*.14:0),h*.12,w*.14,h*.22);g.fillStyle=gr;for(let i=0;i<3;i++)g.fillRect(w/2+sd*w*(.34+i*.04)-(sd<0?6:0),h*.36,6,h*.18)}}
    else{g.fillStyle=gr;g.beginPath();g.ellipse(w/2,h*.7,w*.42,h*.28,0,0,7);g.fill();g.strokeStyle='#2c2e33';g.lineWidth=3;for(let x=w*.1;x<w*.9;x+=14){g.beginPath();g.moveTo(x,h*.45);g.lineTo(x+8,h*.95);g.stroke()}
      for(const sd of [-1,1]){g.fillStyle=lc;g.beginPath();g.moveTo(w/2+sd*w*.14,h*.2);g.quadraticCurveTo(w/2+sd*w*.36,h*.02,w/2+sd*w*.48,h*.14);g.lineTo(w/2+sd*w*.44,h*.3);g.quadraticCurveTo(w/2+sd*w*.3,h*.2,w/2+sd*w*.16,h*.32);g.fill()}}
    g.font='900 italic 30px Arial';g.fillStyle=isLight(car.c1)?'#111':'#fff';g.textAlign='center';g.fillText(String(car.make||'').toUpperCase(),w/2,k==='vanguard'?h*.08+24:h*.42)},{roughness:.35})}
function tailLights(car,k){return decalMesh(1.7,.2,680,80,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#e01010';
  if(k==='vanguard')for(const sd of [-1,1])for(let i=0;i<3;i++)g.fillRect(w/2+sd*(w*.26+i*w*.06)-(sd<0?w*.045:0),h*.15,w*.045,h*.7);
  else if(k==='titan')for(const sd of [-1,1]){g.beginPath();g.moveTo(w/2+sd*w*.18,h*.3);g.lineTo(w/2+sd*w*.48,h*.15);g.lineTo(w/2+sd*w*.48,h*.6);g.lineTo(w/2+sd*w*.2,h*.75);g.fill()}
  else g.fillRect(w*.08,h*.35,w*.84,h*.3)},{emissive:new THREE.Color(0x550000),roughness:.3})}
function cupCar(car){
  const G=carGeos(),grp=new THREE.Group(),body=new THREE.Group();grp.add(body);
  const pm=paint(car.c1),mk=makeKey(car.make),SH=cupShell(mk);car.makeKey=mk;
  const lower=new THREE.Mesh(SH.lower,pm);body.add(lower);
  const green=new THREE.Mesh(SH.green,[pm,G.glass]);body.add(green);car.cabin=[green];
  const fa=fascia(car,mk);fa.position.set(0,.47,2.6);fa.rotation.x=MAKE_SHAPE[mk].nose;body.add(fa);
  const tlm=tailLights(car,mk);tlm.rotation.y=Math.PI;tlm.position.set(0,.78,-2.6);body.add(tlm);
  const wv=new THREE.MeshPhongMaterial({color:0x0a0e15,specular:0xffffff,shininess:120,envMap:carEnv(),combine:THREE.MixOperation,reflectivity:.45,polygonOffset:true,polygonOffsetFactor:-2,side:THREE.DoubleSide});
  for(const sd of [1,-1]){const sh=new THREE.Shape([new THREE.Vector2(-1.05,.98),new THREE.Vector2(-.58,1.2),new THREE.Vector2(.34,1.22),new THREE.Vector2(.95,.98)]);const wg=new THREE.ShapeGeometry(sh);wg.rotateY(-Math.PI/2);const w=new THREE.Mesh(wg,wv);w.position.x=sd*(.68+.085);body.add(w);car.cabin.push(w)}
  // roof panel in body color with the roof number
  const roof=new THREE.Mesh(new THREE.BoxGeometry(1.42,.06,1.12),pm);roof.position.set(0,1.335,-.12);body.add(roof);car.cabin.push(roof);
  const rn=new THREE.Mesh(new THREE.PlaneGeometry(.8,.8),new THREE.MeshStandardMaterial({map:decalTex(128,128,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(6,6,116,116);g.fillStyle='#111';g.font='900 italic 84px "Arial Black",Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(car.num,64,70)}),transparent:true,roughness:.4}));
  rn.rotation.x=-Math.PI/2;rn.rotation.z=Math.PI;rn.position.set(0,1.365,-.1);body.add(rn);car.cabin.push(rn);
  // A-pillars / window frames in body color
  for(const x of [-.68,.68]){const ap=new THREE.Mesh(new THREE.BoxGeometry(.07,.48,.07),pm);ap.position.set(x,1.1,.82);ap.rotation.x=.95;body.add(ap);car.cabin.push(ap)}
  // side livery decals
  for(const sd of [1,-1]){const lv=new THREE.MeshStandardMaterial({map:cupLivery(car,sd<0),transparent:true,metalness:.3,roughness:.3,polygonOffset:true,polygonOffsetFactor:-2});
    const d=new THREE.Mesh(new THREE.PlaneGeometry(4.7,.72),lv);d.position.set(sd*(.87+.115),.56,0);d.rotation.y=sd*Math.PI/2;body.add(d)}
  // hood: the primary sponsor fills it
  const prim=car.spon||car.team||'',sps=car.sps||[];
  const hd=decalMesh(1.56,1.0,780,500,(g,w,h)=>{g.fillStyle=car.c2;g.globalAlpha=.9;g.beginPath();g.moveTo(w*.1,0);g.lineTo(w*.9,0);g.lineTo(w,h);g.lineTo(0,h);g.closePath();g.fill();g.globalAlpha=1;drawLogo(g,prim,w/2,h/2,w*.92,h*.62)});
  hd.rotation.x=-Math.PI/2+.17;hd.position.set(0,.985,1.6);body.add(hd);
  // decklid and rear bumper
  const dk=decalMesh(1.3,.55,640,270,(g,w,h)=>drawLogo(g,prim,w/2,h/2,w*.95,h*.8));dk.rotation.x=-Math.PI/2;dk.rotation.z=Math.PI;dk.position.set(0,1.046,-1.98);body.add(dk);
  const rb=decalMesh(1.5,.22,900,132,(g,w,h)=>{const L=[prim].concat(sps).slice(0,3);L.forEach((n,i)=>drawLogo(g,n,w*(i+.5)/L.length,h/2,w/L.length*.9,h*.8))});rb.rotation.y=Math.PI;rb.position.set(0,.5,-2.64);body.add(rb);
  // nose / splitter lip
  const nb=decalMesh(1.3,.2,780,120,(g,w,h)=>drawLogo(g,sps[0]||prim,w/2,h/2,w*.8,h*.86));nb.position.set(0,.4,2.64);body.add(nb);
  // windshield banner (manufacturer) and rear-window banner (team)
  const wb=decalMesh(1.22,.13,610,66,(g,w,h)=>{g.fillStyle='#111';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='900 italic 46px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(String(car.make||'RACING').toUpperCase(),w/2,h/2+2)},{transparent:false,roughness:.5});
  wb.position.set(0,1.24,.8);wb.rotation.x=-1.06;body.add(wb);car.cabin.push(wb);
  const tb=decalMesh(1.2,.12,600,60,(g,w,h)=>{g.fillStyle=car.c2;g.fillRect(0,0,w,h);g.fillStyle=isLight(car.c2)?'#111':'#fff';fitText(g,String(car.team||'').toUpperCase(),w*.92,40,'900 italic #px Arial');g.textAlign='center';g.textBaseline='middle';g.fillText(String(car.team||'').toUpperCase(),w/2,h/2+2)},{transparent:false});
  tb.position.set(0,1.175,-1.12);tb.rotation.x=-1.92;tb.rotation.z=Math.PI;body.add(tb);car.cabin.push(tb);
  // spoiler, splitter, skirts, lights
  const sp=new THREE.Mesh(new THREE.BoxGeometry(1.78,.2,.04),G.carbon);sp.position.set(0,1.1,-2.4);sp.rotation.x=-.3;body.add(sp);
  for(const x of [-.89,.89]){const e=new THREE.Mesh(new THREE.BoxGeometry(.03,.24,.3),G.carbon);e.position.set(x,1.06,-2.32);body.add(e)}
  const spl=new THREE.Mesh(new THREE.BoxGeometry(1.9,.05,.5),G.carbon);spl.position.set(0,.14,2.5);body.add(spl);
  for(const x of [-.99,.99]){const sk=new THREE.Mesh(new THREE.BoxGeometry(.06,.12,3.0),G.black);sk.position.set(x,.2,0);body.add(sk)}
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
  const helm=new THREE.Mesh(new THREE.SphereGeometry(.16,16,12),new THREE.MeshPhongMaterial({color:new THREE.Color(car.c2).convertSRGBToLinear(),specular:0xaaaaaa,shininess:100,envMap:carEnv(),combine:THREE.MixOperation,reflectivity:.25}));helm.position.set(0,.93,.3);helm.userData.head=1;body.add(helm);car.cabin.push(helm);
  const visor=new THREE.Mesh(new THREE.SphereGeometry(.162,16,8,-.9,1.8,1.2,.55),G.glass);visor.position.copy(helm.position);visor.userData.head=1;body.add(visor);car.cabin.push(visor);
  // mirrors
  for(const sd of [-.42,.42]){const m=new THREE.Mesh(new THREE.BoxGeometry(.14,.07,.04),c1);m.position.set(sd,.9,.75);body.add(m)}
  // decals: number on the nose, team on sidepods/cover
  const nose=new THREE.Mesh(new THREE.PlaneGeometry(.32,.32),new THREE.MeshStandardMaterial({map:decalTex(128,128,(g,w,h)=>{g.fillStyle=isLight(car.c1)?'#111':'#fff';g.font='900 italic 92px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(car.num,64,68)}),transparent:true,polygonOffset:true,polygonOffsetFactor:-2}));
  nose.rotation.x=-Math.PI/2+.22;nose.position.set(0,.55,1.75);body.add(nose);
  const prim=car.spon||car.team||'',sps=car.sps||[];
  // sidepods: title sponsor; engine cover: title sponsor + team name
  for(const sd of [1,-1]){const d=decalMesh(1.4,.32,840,192,(g,w,h)=>drawLogo(g,prim,w/2,h/2,w*.94,h*.86));d.position.set(sd*(.79+.05),.47,-.6);d.rotation.y=sd*Math.PI/2;body.add(d);
    const d2=decalMesh(.95,.2,760,160,(g,w,h)=>{drawLogo(g,sps[0]||prim,w*.62,h/2,w*.7,h*.8);g.fillStyle=isLight(car.c1)?'#111':'#fff';g.font='900 italic 40px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(String(car.num),w*.1,h/2)});
    d2.position.set(sd*.316,.6,-1.25);d2.rotation.y=sd*Math.PI/2;body.add(d2)}
  // rear wing: title sponsor on top, associates on the endplates
  const rwd=decalMesh(.98,.3,640,196,(g,w,h)=>drawLogo(g,prim,w/2,h/2,w*.96,h*.84));rwd.rotation.x=-Math.PI/2+.12;rwd.rotation.z=Math.PI;rwd.position.set(0,1.008,-2.38);body.add(rwd);
  const rwb=decalMesh(.98,.05,640,34,(g,w,h)=>{g.fillStyle=car.c2;g.fillRect(0,0,w,h);g.fillStyle=isLight(car.c2)?'#111':'#fff';fitText(g,String(prim).toUpperCase(),w*.9,28,'900 italic #px Arial');g.textAlign='center';g.textBaseline='middle';g.fillText(String(prim).toUpperCase(),w/2,h/2+1)},{transparent:false});rwb.rotation.y=Math.PI;rwb.position.set(0,.98,-2.56);body.add(rwb);
  for(const sd of [-1,1]){const ep=decalMesh(.66,.56,330,280,(g,w,h)=>drawLogo(g,sps[1]||prim,w/2,h*.55,w*.92,h*.38));ep.position.set(sd*.518,.86,-2.35);ep.rotation.y=sd*Math.PI/2;body.add(ep)}
  // front wing endplates and nose
  for(const sd of [-1,1]){const fe=decalMesh(.5,.22,300,132,(g,w,h)=>drawLogo(g,sps[2]||sps[0]||prim,w/2,h/2,w*.92,h*.7));fe.position.set(sd*.998,.22,2.72);fe.rotation.y=sd*Math.PI/2;body.add(fe)}
  const ns=decalMesh(.34,.15,340,150,(g,w,h)=>drawLogo(g,sps[3]||sps[0]||prim,w/2,h/2,w*.92,h*.8));ns.rotation.x=-Math.PI/2+.19;ns.position.set(0,.46,2.15);body.add(ns);
  // wheels: big front and rear with rim faces
  car.wheels=[];for(const [x,z,f] of [[.86,1.78,1],[-.86,1.78,1],[.83,-1.6,0],[-.83,-1.6,0]]){const w=new THREE.Group();const t=new THREE.Mesh(f?G.wheelF:G.wheelR,G.tireM);w.add(t);
    const rf=new THREE.Mesh(G.rimFace,G.rimM);rf.position.x=Math.sign(x)*(f?.195:.225);rf.rotation.y=Math.sign(x)*Math.PI/2;t.add(rf);
    // suspension arms
    const arm=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,Math.abs(x)-.3,5),cb);arm.rotation.z=Math.PI/2;arm.position.set(x/2+Math.sign(x)*.12,.4,z);grp.add(arm);
    w.position.set(x,.36,z);grp.add(w);car.wheels.push(w)}
  body.traverse(o=>{if(o.isMesh)o.castShadow=true});
  return grp;
}

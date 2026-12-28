import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {PILOTI,OGGETTI,ICONE,CILINDRATE} from './data.js';
import {PISTE,COPPE} from './piste.js';
import {carica,salva,dati} from './salva.js';
import {PUNTI,codice,nuovo,piuNuovo,nome,pulisci,iscrivi,griglia,assegna,classifica,arbitro,candidato} from './torneo.js';
import {R as RETE,apri,connesso,entra,esci,pubblica,vicini,vetrina,stanze,archivia,ripesca} from './rete.js';
import * as A from './audio.js';
const $=i=>document.getElementById(i),R=Math.random,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const pick=a=>a[Math.floor(R()*a.length)],V=(x,y,z)=>new T.Vector3(x,y,z);
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647; // mondo uguale per tutti

/* ---------- tracciato ---------- */
function mkPath(pts,closed,half,margin){
 const c=new T.CatmullRomCurve3(pts.map(p=>V(p[0],0,p[1])),closed,'centripetal'),n=Math.round(c.getLength()/3);
 const q=c.getSpacedPoints(n);if(closed)q.pop();const N=q.length,L=c.getLength(),ds=closed?L/N:L/(N-1);
 return{q,N,L,ds,half,margin,closed,at(d){let f=d/ds;f=closed?((f%N)+N)%N:cl(f,0,N-1.001);const i=Math.floor(f),k=f-i,a=q[i],b=q[(i+1)%N],l=Math.hypot(b.x-a.x,b.z-a.z)||1;
  return{x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k,tx:(b.x-a.x)/l,tz:(b.z-a.z)/l}}}}
let P=null,SC=1,O=[0,0],M,C,L=1,sF=0,sM=0,sR=0,PI=-1;
const mt=a=>a.map(q=>[(q[0]-O[0])*SC,(q[1]-O[1])*SC]),pt1=(x,z)=>mt([[x,z]])[0];
const near=(p,x,z)=>{let b=1e9,j=0;p.q.forEach((o,i)=>{const d=(o.x-x)**2+(o.z-z)**2;if(d<b){b=d;j=i}});return j*p.ds},nm=(x,z)=>near(M,...pt1(x,z));
function traccia(n){PI=n;P={giri:3,auto:4,velAuto:11,casse:[.1,.3,.5,.9],monete:[.03,.2,.38,.45,.72,.86],...PISTE[n]};SC=P.sc;O=P.o;M=mkPath(mt(P.punti),true,8,5);L=M.L;sF=nm(...P.bivio);sM=nm(...P.rientro);const a=M.at(sF),b=M.at(sM);C=mkPath([[a.x,a.z],...mt(P.scorc),[b.x,b.z]],false,4.6,1.3);sR=nm(...P.rampaA);
 const tl=(sM-sF)/33;C.lento=P.lento??cl(C.L/33/Math.max(1,tl-2.8),.55,1)}
function proj(p,x,z){let b=1e9,r;const n=p.closed?p.N:p.N-1;for(let i=0;i<n;i++){const a=p.q[i],c=p.q[(i+1)%p.N],dx=c.x-a.x,dz=c.z-a.z,l2=dx*dx+dz*dz,k=cl(((x-a.x)*dx+(z-a.z)*dz)/l2,0,1),px=a.x+dx*k,pz=a.z+dz*k,d=(x-px)**2+(z-pz)**2;if(d<b){b=d;r=[i,k,px,pz,dx,dz]}}
 const l=Math.hypot(r[4],r[5]),tx=r[4]/l,tz=r[5]/l;b=Math.sqrt(b);
 return{p,d:b,u:(r[0]+r[1])*p.ds,px:r[2],pz:r[3],tx,tz,lat:(x-r[2])*-tz+(z-r[3])*tx,over:b-p.half}}
// lat > 0 = destra di chi guida
function locate(x,z){const m=proj(M,x,z),c=proj(C,x,z),r=(c.over-C.margin<m.over-M.margin)?c:m;r.over=Math.min(m.over,c.over);r.wall=r.d-r.p.half-r.p.margin;r.s=r.p==C?sF+r.u/C.L*(sM-sF):r.u;return r}
const clear=(x,z,g)=>proj(M,x,z).over>M.margin+g&&proj(C,x,z).over>C.margin+g;

/* ---------- scena ---------- */
const rend=new T.WebGLRenderer({canvas:$('c'),antialias:devicePixelRatio<2,powerPreference:'high-performance'});
let quality=Math.min(devicePixelRatio,1.75);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(68,1,.3,900);
const NEB='#121317';scene.fog=new T.Fog(NEB,45,330);scene.background=new T.Color(NEB);
scene.add(new T.HemisphereLight('#8d96a8','#1b1a1c',1.5));const moonL=new T.DirectionalLight('#aab4c8',.9);moonL.position.set(-60,120,-80);scene.add(moonL);
const faro=new T.SpotLight('#e8e2c8',260,70,.55,.7,1.3);scene.add(faro,faro.target);
function tex(w,h,fn,rep){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t}
const lam=(c,o={})=>new T.MeshLambertMaterial({color:c,...o});
let W0=scene;const mesh=(g,m,x=0,y=0,z=0,par=W0)=>{const o=new T.Mesh(g,typeof m=='string'?lam(m):m);o.position.set(x,y,z);par.add(o);return o};
const box=(a,b,c)=>new T.BoxGeometry(a,b,c),cyl=(a,b,h,n=12)=>new T.CylinderGeometry(a,b,h,n),sph=(r,a=14,b=10)=>new T.SphereGeometry(r,a,b);
function resize(){const w=innerWidth,h=innerHeight;rend.setPixelRatio(quality);rend.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}addEventListener('resize',resize);
// cielo nero, luna che piange
const sky=mesh(sph(700,24,16),new T.MeshBasicMaterial({side:T.BackSide,fog:false,depthWrite:false,map:tex(16,256,(g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);[[0,'#020203'],[.3,'#08090c'],[.47,'#17191f'],[.5,'#121317'],[1,'#121317']].forEach(s=>l.addColorStop(...s));g.fillStyle=l;g.fillRect(0,0,w,h)})}));
const luna=new T.Sprite(new T.SpriteMaterial({fog:false,depthWrite:false,transparent:true,map:tex(512,512,g=>{const l=g.createRadialGradient(256,230,90,256,230,250);l.addColorStop(0,'#8f949c66');l.addColorStop(1,'#8f949c00');g.fillStyle=l;g.fillRect(0,0,512,512);g.fillStyle='#b9bbb8';g.beginPath();g.arc(256,230,128,0,7);g.fill();for(const[x,y,q]of[[190,180,20],[330,270,26],[300,140,12],[200,300,14]]){g.fillStyle='#9a9c9b';g.beginPath();g.arc(x,y,q,0,7);g.fill()}
 g.strokeStyle='#0b0b0d';g.fillStyle='#0b0b0d';g.lineCap='round';for(const s of[-1,1]){g.beginPath();g.ellipse(256+s*48,216,20,25,0,0,7);g.fill();g.lineWidth=8;g.beginPath();g.moveTo(256+s*22,168);g.lineTo(256+s*80,190);g.stroke();g.fillRect(256+s*48-6,232,12,s>0?150:205);g.beginPath();g.arc(256+s*48,232+(s>0?150:205),11,0,7);g.fill()}
 g.fillStyle='#d9dbd6';for(const s of[-1,1]){g.beginPath();g.arc(256+s*46,222,5,0,7);g.fill()}g.lineWidth=9;g.beginPath();g.arc(256,322,34,Math.PI*1.12,Math.PI*1.88);g.stroke()})}));luna.scale.setScalar(230);scene.add(luna);
// terreno morto
const gt=tex(128,128,g=>{g.fillStyle='#1d1e1a';g.fillRect(0,0,128,128);for(let i=0;i<600;i++){g.fillStyle=pick(['#24251f','#15160f','#2b2a22']);g.fillRect(R()*128,R()*128,2,4)}},1);gt.repeat.set(90,90);
const ground=mesh(new T.PlaneGeometry(2000,2000),new T.MeshLambertMaterial({map:gt}),0,-.05,-230);ground.rotation.x=-Math.PI/2;
function ribbon(p,half,y,mat,vlen){const pos=[],uv=[],ix=[],n=p.closed?p.N+1:p.N;for(let i=0;i<n;i++){const a=p.at(i*p.ds);for(const s of[-1,1]){pos.push(a.x-a.tz*s*half,y,a.z+a.tx*s*half);uv.push(s<0?0:1,i*p.ds/vlen)}if(i){const k=i*2;ix.push(k-2,k-1,k,k-1,k+1,k)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();mat.side=T.DoubleSide;return mesh(g,mat)}
// asfalto bagnato: bordo chiaro continuo, frecce nel senso di marcia
const asph=(b,edge,fr)=>tex(256,256,g=>{g.fillStyle=b;g.fillRect(0,0,256,256);for(let i=0;i<700;i++){g.fillStyle=R()<.5?'#ffffff0a':'#00000030';g.fillRect(R()*256,R()*256,3,14)}g.fillStyle='#8a92a012';g.fillRect(50,0,34,256);g.fillRect(172,0,34,256);g.fillStyle=edge;g.fillRect(3,0,9,256);g.fillRect(244,0,9,256);if(fr){g.strokeStyle=fr;g.lineWidth=13;g.lineJoin='miter';g.beginPath();g.moveTo(104,150);g.lineTo(128,112);g.lineTo(152,150);g.stroke()}},1);
const strada=(b,e,f)=>{const map=asph(b,e,f);return new T.MeshLambertMaterial({map,emissive:'#fff',emissiveMap:map,emissiveIntensity:.32})};
const inst=(g,m,list)=>{const o=new T.InstancedMesh(g,m,list.length),d=new T.Object3D();list.forEach((l,i)=>{d.position.set(l[0],l[1],l[2]);d.rotation.set(0,l[3]||0,0);const s=l[4]||[1,1,1];d.scale.set(...s);d.updateMatrix();o.setMatrixAt(i,d.matrix);if(l[5])o.setColorAt(i,new T.Color(l[5]))});o.frustumCulled=false;W0.add(o);return o};
// muretti: coincidono con il limite fisico
// palazzoni popolari al buio
const facade=k=>tex(128,256,(g,w,h)=>{g.fillStyle=['#3b3b3d','#46433f','#343639','#4a4644','#2f2f33'][k];g.fillRect(0,0,w,h);for(let i=0;i<14;i++){g.fillStyle='#00000026';g.fillRect(R()*w,R()*h*.5,3+R()*9,60+R()*130)}for(let y=0;y<8;y++)for(let x=0;x<3;x++){const X=9+x*40,Y=10+y*31,lit=(x*5+y*3+k*7)%13==0;g.fillStyle='#232326';g.fillRect(X-3,Y+16,36,7);g.fillStyle=lit?'#c9a54a':'#08080a';g.fillRect(X+3,Y,24,17);if(lit){g.fillStyle='#0a0a0c';g.beginPath();g.arc(X+15,Y+9,4,0,7);g.fill();g.fillRect(X+10,Y+12,10,5)}else if((x+y+k)%3==0){g.fillStyle='#55534e';for(let i=0;i<5;i++)g.fillRect(X+3,Y+i*3.4,24,2.2)}g.fillStyle='#0c0c0e';for(let i=0;i<9;i++)g.fillRect(X-2+i*4,Y+16,1,7)}});
const mat4=m=>m; const merge=l=>{const pos=[],nor=[],ix=[];for(const g of l){const o=pos.length/3;pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);ix.push(...[...g.index.array].map(i=>i+o))}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(ix);return g};
const ramo=(l,r0,x,y,z,rx,rz)=>{const g=cyl(r0*.25,r0,l,5);g.translate(0,l/2,0);g.rotateX(rx);g.rotateZ(rz);g.translate(x,y,z);return g};
const alberoMorto=merge([ramo(4.2,.42,0,0,0,.06,-.08),ramo(3.2,.22,.25,3,.1,.5,-.7),ramo(3.4,.22,.2,3.3,.1,-.6,.55),ramo(2.4,.16,.3,3.9,.2,.2,.1),ramo(1.8,.1,1.7,4.8,1,.1,-1.2),ramo(1.9,.1,-1,5.1,-1.2,-.9,.2),ramo(1.5,.09,-.8,5.2,-1,.3,1.2)]);
// lampioni: segnano la strada da lontano
const pozza=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:true,map:tex(128,128,g=>{const l=g.createRadialGradient(64,64,4,64,64,63);l.addColorStop(0,'#a8762c88');l.addColorStop(1,'#00000000');g.fillStyle=l;g.fillRect(0,0,128,128)})});
const teste=new T.MeshBasicMaterial({color:'#ffbe5c'});
/* cartelli e manifesti a lutto */
function board(w,h,y,m,s,sd,off,p=M,ang=.35){const a=p.at(s),g=new T.Group();mesh(new T.PlaneGeometry(w,h),m,0,y,0,g);const bk=mesh(new T.PlaneGeometry(w,h),'#0a0a0b',0,y,-.06,g);bk.rotation.y=Math.PI;for(const k of[-.42,.42])mesh(cyl(.13,.13,y),'#4a4a4e',w*k,y/2,-.12,g);g.position.set(a.x-a.tz*sd*off,0,a.z+a.tx*sd*off);g.rotation.y=Math.atan2(-a.tx,-a.tz)+sd*ang;W0.add(g);return g}
const fit=(c,t,x,y,w,f,font)=>{do{c.font=font.replace('$',f);f-=2}while(c.measureText(t).width>w&&f>8);c.fillText(t,x,y)};
const via=(t,s,sd=1)=>board(12,3,5.6,new T.MeshBasicMaterial({map:tex(512,128,c=>{c.fillStyle='#d5d3c9';c.fillRect(0,0,512,128);c.strokeStyle='#111';c.lineWidth=5;c.strokeRect(9,9,494,110);c.fillStyle='#111';c.textAlign='center';c.textBaseline='middle';fit(c,t.toUpperCase(),256,68,450,58,'700 $px Georgia,serif')})}),s,sd,M.half+M.margin+3.4);
const lutto=(a,b,c2,s,sd)=>board(6.4,8.4,5.6,new T.MeshBasicMaterial({color:'#b5b5b0',map:tex(384,504,c=>{c.fillStyle='#e6e4da';c.fillRect(0,0,384,504);c.strokeStyle='#000';c.lineWidth=26;c.strokeRect(13,13,358,478);c.lineWidth=3;c.strokeRect(38,38,308,428);c.fillStyle='#000';c.textAlign='center';c.textBaseline='middle';fit(c,a,192,110,280,34,'italic 400 $px Georgia,serif');fit(c,b,192,232,290,92,'700 $px Georgia,serif');c.fillRect(132,310,120,3);c2.split('|').forEach((t,i)=>fit(c,t,192,360+i*38,280,28,'400 $px Georgia,serif'));for(let i=0;i<5;i++){c.fillStyle='#0000000d';c.fillRect(R()*384,0,8+R()*20,504)}})}),s,sd,M.half+M.margin+4);
// frecce rosse sul lato esterno delle curve
const freccia=d=>new T.MeshBasicMaterial({fog:false,map:tex(256,96,c=>{c.fillStyle='#0b0b0c';c.fillRect(0,0,256,96);c.strokeStyle='#e01b28';c.lineWidth=17;for(let i=0;i<3;i++){const x=48+i*70;c.beginPath();c.moveTo(x-d*16,16);c.lineTo(x+d*20,48);c.lineTo(x-d*16,80);c.stroke()}})}),FR=[freccia(-1),freccia(1)];
// pioggia e corvi
const NP=420,rp=new Float32Array(NP*6),rg=new T.BufferGeometry();for(let i=0;i<NP;i++){rp[i*6]=(R()-.5)*60;rp[i*6+1]=R()*26;rp[i*6+2]=(R()-.5)*60}rg.setAttribute('position',new T.BufferAttribute(rp,3));const pioggia=new T.LineSegments(rg,new T.LineBasicMaterial({color:'#9aa3b2',transparent:true,opacity:.32,fog:false}));pioggia.frustumCulled=false;scene.add(pioggia);
const corvi=Array.from({length:9},(_,i)=>{const g=new T.Group();for(const s of[-1,1]){const w=mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([0,0,.5,0,0,-.5,s*2.2,.5,-.2],3)),new T.MeshBasicMaterial({color:'#000',side:T.DoubleSide}),0,0,0,g)}scene.add(g);g.k=i;return g});
// rampa
// panzerotto gigante in cielo
const panzGeo=(()=>{const g=new T.SphereGeometry(1,20,10,0,Math.PI);g.scale(1,1,.7);return g})();
function panz(k){const g=new T.Group();const a=mesh(panzGeo,lam('#e59a35',{side:T.DoubleSide}),0,0,0,g);a.rotation.x=-Math.PI/2;const c=mesh(new T.TorusGeometry(1,.13,6,20),'#b86a1c',0,0,0,g);c.rotation.x=Math.PI/2;c.scale.y=1;g.scale.setScalar(k);return g}
const bigP=panz(26);bigP.children[0].material.color.set('#3a2c1c');bigP.children[1].material.color.set('#2a1c10');scene.add(bigP);

/* ---------- modelli ---------- */
const wheelG=cyl(.42,.42,.36,12);wheelG.rotateZ(Math.PI/2);
function plate(txt){const s=new T.Sprite(new T.SpriteMaterial({map:tex(256,52,g=>{g.textAlign='center';g.lineWidth=7;g.strokeStyle='#000';g.fillStyle='#d8d6cc';let f=32;do g.font=`700 ${f--}px Arial`;while(g.measureText(txt).width>240);g.strokeText(txt,128,38);g.fillText(txt,128,38)})}));s.scale.set(4.2,.86,1);return s}
const loader=new GLTFLoader();loader.register(p=>{p.textureLoader=new T.TextureLoader(p.options.manager);return{name:'img'}});
const models={};
function kart(i){return models[i]??=(async()=>{const p=PILOTI[i],g=new T.Group(),b=new T.Group();g.add(b);g.body=b;let h=2;
 try{const m=(await loader.parseAsync(Uint8Array.from(atob((await import('./karts/'+p.f+'.js')).default),c=>c.charCodeAt(0)).buffer,'')).scene,w=new T.Group();m.rotation.y=p.y*Math.PI/180;w.add(m);w.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(w,true),z=bb.getSize(V(0,0,0)),c=bb.getCenter(V(0,0,0)),k=Math.min(3.9/z.z,3.5/z.y,2.7/z.x);m.position.set(-c.x,-bb.min.y,-c.z);w.scale.setScalar(k);h=z.y*k;
  m.traverse(o=>{if(o.isMesh){const t=o.material.map;o.material=new T.MeshLambertMaterial({map:t,color:o.material.color,emissive:'#fff',emissiveMap:t,emissiveIntensity:.3,side:T.DoubleSide});if(!t)o.material.emissiveIntensity=0}});b.add(w)}
 catch(e){console.warn('modello mancante',p.f,e);mesh(box(1.7,1,3),'#555',0,.8,0,b);delete models[i]}
 const f=mesh(new T.ConeGeometry(.32,1.6,8),new T.MeshBasicMaterial({color:'#ff5a1f',fog:false}),0,.7,-2.4,b);f.rotation.x=-Math.PI/2;f.visible=false;g.flame=f;
 g.spark=[-1,1].map(s=>{const o=mesh(new T.IcosahedronGeometry(.38,0),new T.MeshBasicMaterial({color:'#fff',fog:false}),s*1.05,.25,-1.6,b);o.visible=false;return o});
 const sh=mesh(new T.CircleGeometry(1.7,18),new T.MeshBasicMaterial({color:'#000',transparent:true,opacity:.6,depthWrite:false}),0,.1,0,g);sh.rotation.x=-Math.PI/2;g.shadow=sh;
 const pk=new T.Group();mesh(cyl(.3,.4,1.1,8),'#c25a10',0,.9,0,pk);mesh(sph(.36),'#b09078',0,1.75,0,pk);mesh(box(.75,.12,.5),'#ddd',0,2.05,.1,pk);const ar=mesh(box(1.6,.2,.2),'#c25a10',0,1.3,0,pk);ar.rotation.z=.5;pk.visible=false;g.add(pk);g.guard=pk;
 g.tag=plate(p.n);g.tag.position.y=h+.9;g.add(g.tag);g.visible=false;scene.add(g);return g})()}
function carModel(c){const g=new T.Group();mesh(box(2,.8,4),c,0,.75,0,g);mesh(box(1.7,.7,2),'#2a1840',0,1.45,-.2,g);mesh(box(1.72,.1,2.02),c,0,1.84,-.2,g);for(const q of[[-.95,.42,1.25],[.95,.42,1.25],[-.95,.42,-1.25],[.95,.42,-1.25]])mesh(wheelG,'#1a0630',...q,g);for(const s of[-1,1])mesh(box(.45,.28,.1),new T.MeshBasicMaterial({color:'#fff3c4',fog:false}),s*.65,.85,2.03,g);return g}
const cars=[];let parked=[];
const boxT=tex(64,64,g=>{g.fillStyle='#17120e';g.fillRect(0,0,64,64);g.strokeStyle='#d8d6cc';g.lineWidth=5;g.strokeRect(4,4,56,56);g.fillStyle='#d8d6cc';g.font='700 44px Georgia,serif';g.textAlign='center';g.fillText('?',32,47)});
const boxes=[];const addBox=(p,d,lat)=>{const a=p.at(d),x=a.x-a.tz*lat,z=a.z+a.tx*lat,m=mesh(box(1.9,1.9,1.9),new T.MeshLambertMaterial({map:boxT,emissive:'#fff',emissiveMap:boxT,emissiveIntensity:.7}),x,1.6,z);boxes.push({x,z,m,t:0})};

/* ---------- mondo di una pista ---------- */
const dentro=(pl,x,z)=>{let c=false;for(let i=0,j=pl.length-1;i<pl.length;j=i++){const a=pl[i],b=pl[j];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
let MARE=[],VUOTI=[],MONDI=null;
const libero=(x,z,g)=>!MARE.some(p=>dentro(p,x,z))&&!VUOTI.some(v=>Math.hypot(x-v[0],z-v[1])<v[2]+g);
const angoli=(X,Z,W,D,r0,f)=>{for(let i=-1;i<=1;i+=.5)for(let k=-1;k<=1;k+=.5){const u=i*W/2,v=k*D/2;if(!f(X+u*Math.cos(r0)+v*Math.sin(r0),Z-u*Math.sin(r0)+v*Math.cos(r0)))return false}return true};
function palazziAuto(by){const q=P.stile;if(!q||!q.t.length)return;const messi=[];for(const fila of[0,1])for(const p of[M,C])for(let s=4;s<p.L;s+=17)for(const sd of[-1,1]){const w=13+rnd()*5,d=12+rnd()*6,o=p.half+p.margin+2.5+d/2+2+fila*25,a=p.at(s),X=a.x-a.tz*sd*o,Z=a.z+a.tx*sd*o,r0=Math.atan2(a.tx,a.tz)+Math.PI/2;const rr=Math.max(w,d)*.62;if(messi.some(m=>Math.hypot(m[0]-X,m[1]-Z)<m[2]+rr-3))continue;if(!angoli(X,Z,w,d,r0,(x,z)=>clear(x,z,1.4)&&libero(x,z,2)))continue;const h=q.h[0]+rnd()*(q.h[1]-q.h[0]);messi.push([X,Z,rr]);by[q.t[Math.floor(rnd()*q.t.length)]].push([X,h/2,Z,r0,[w/15,h/28,d/17]])}
 for(let i=0;i<60;i++){const X=(rnd()-.5)*1100,Z=(rnd()-.5)*1100,h=(q.h[0]+rnd()*(q.h[1]-q.h[0]))*1.3;if(angoli(X,Z,34,30,0,(x,z)=>clear(x,z,34)&&libero(x,z,4)))by[q.t[0]].push([X,h/2,Z,rnd(),[2,h/28,1.6]])}}
const casa=(w,h,d,c,x,y,z,rr=0)=>{const o=mesh(box(w,h,d),lam(c,{emissive:c,emissiveIntensity:.12}),x,y,z);o.rotation.y=rr;return o};
const insegna=(t,w,h,x,y,z,rr,bg='#0a0a0b',fg='#ffb347')=>{const m=new T.MeshBasicMaterial({fog:false,side:T.DoubleSide,map:tex(512,Math.round(512*h/w),(c,W,H)=>{c.fillStyle=bg;c.fillRect(0,0,W,H);c.strokeStyle=fg;c.lineWidth=8;c.strokeRect(8,8,W-16,H-16);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';fit(c,t,W/2,H/2+4,W-50,H*.62,'700 $px Georgia,serif')})}),o=mesh(new T.PlaneGeometry(w,h),m,x,y,z);o.rotation.y=rr;return o};
const lato=(x,z,sd,off)=>{const s=nm(x,z),a=M.at(s),o=M.half+M.margin+off;return{x:a.x-a.tz*sd*o,z:a.z+a.tx*sd*o,r:Math.atan2(a.tz*sd,-a.tx*sd),f:Math.atan2(-a.tx,-a.tz)}};
const omino=(x,z,c)=>{mesh(cyl(.32,.42,1.3,7),c,x,.65,z);mesh(sph(.33,8,6),'#a08468',x,1.6,z)};
const SPECIALI={
 carrante(tr,pt,pn){ // giardino di via Carrante: pini, scivolo, altalena, area cani, fontana
 for(let i=0;i<46;i++){const x=(-102+rnd()*84)*SC,z=(4+rnd()*44)*SC;if(!clear(x,z,1.5))continue;pt.push([x,5,z]);pn.push([x,10.6,z,rnd()*6,[1,.38,1]])}
 const g=mesh(new T.PlaneGeometry(92*SC,50*SC),lam('#161d15'),-60*SC,.0,28*SC);g.rotation.x=-Math.PI/2;
 {const gx=-26*SC,gz=24*SC;const s1=mesh(box(1.2,.15,5),'#6b1a1f',gx,1.6,gz);s1.rotation.x=.55;mesh(box(1.3,.15,1.3),'#444',gx,2.9,gz-2.6);for(const q of[-.6,.6])mesh(cyl(.07,.07,3),'#555',gx+q,1.5,gz-3.1);for(const q of[0,4]){for(const w of[-1,1]){const b=mesh(cyl(.08,.08,4),'#555',gx-6-q,2,gz+w);b.rotation.x=w*-.45}}mesh(cyl(.07,.07,4.4),'#555',gx-8,3.8,gz).rotation.z=Math.PI/2;mesh(box(1,.08,.5),'#222',gx-8,1.2,gz);for(const w of[-.4,.4])mesh(cyl(.02,.02,2.6),'#888',gx-8+w,2.5,gz);
  mesh(cyl(1.4,1.6,.8,12),'#4a4a4c',gx+3,.4,gz+9);mesh(cyl(.2,.3,2.2,8),'#4a4a4c',gx+3,1.4,gz+9);const fx=-30*SC,fz=43*SC;for(const[a,b,w,d]of[[0,-4,14,.1],[0,4,14,.1],[-7,0,.1,8],[7,0,.1,8]])mesh(box(w,1.3,d),new T.MeshLambertMaterial({color:'#77776f',transparent:true,opacity:.5}),fx+a,.65,fz+b)}
 for(let i=0;i<60;i++){const x=(-105+rnd()*70)*SC,z=(-120+rnd()*110)*SC;if(clear(x,z,4)&&x<-40&&z>-60){const q=1+rnd();tr.push([x,0,z,rnd()*6,[q,q,q]])}}
 mesh(cyl(7,7.4,.7,26),'#3b3b3e',-3*SC,.35,0);mesh(cyl(6.4,6.6,.5,26),'#1a2118',-3*SC,.75,0);tr.push([-3*SC,.8,0,1,[2,2,2]]);
},
 policlinico(tr){const e=lato(462,300,-1,6);insegna('PRONTO SOCCORSO',16,3.4,e.x,8,e.z,e.f+.3,'#f0eee4','#a50f1a');for(let i=0;i<5;i++){const a=C.at(C.L*(.2+i*.15)),sd=i%2?1:-1,x=a.x-a.tz*sd*9,z=a.z+a.tx*sd*9;if(clear(x,z,1)){const c=carModel('#d9d9d2');c.position.set(x,0,z);c.rotation.y=i;W0.add(c)}}},
 stadio(tr){const N=26;const [cx,cz]=pt1(450,470);for(let i=0;i<N;i++){const a=(i+.5)/N*6.283,rx=78*1.02,rz=104*1.02,x=cx+Math.cos(a)*rx,z=cz+Math.sin(a)*rz,r0=Math.atan2(Math.cos(a)/rx,Math.sin(a)/rz);if(!clear(x,z,9))continue;const g=new T.Group();g.position.set(x,0,z);g.rotation.y=r0;W0.add(g);const p=mesh(box(18,1.2,24),lam('#8a8a86',{emissive:'#1c1c1c'}),0,14,0,g);p.rotation.x=-.52;mesh(box(3,12,3),'#5a5a58',0,6,6,g);const t=mesh(box(19,.5,14),lam('#b9b9b4',{emissive:'#2a2a2a'}),0,27,7,g);t.rotation.x=.12;for(let k=0;k<9;k++){const o=mesh(box(.9,1,.7),pick(['#8d1219','#d8d6cc','#8d1219','#444']),(R()-.5)*15,0,0,g);const v=(R()-.5)*18;o.position.set(o.position.x,14.9+v*.55,v*.85)}}
  const p=mesh(new T.CircleGeometry(1,48),lam('#1c3a1e',{emissive:'#0b1a0c'}),cx,-.012,cz);p.scale.set(62,88,1);p.rotation.x=-Math.PI/2;for(const[w,d,x,z]of[[70,.5,0,-52],[70,.5,0,52],[.5,104,-35,0],[.5,104,35,0],[70,.5,0,0]]){const l=mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({color:'#8f8f88'}),cx+x,-.004,cz+z);l.rotation.x=-Math.PI/2}for(const z of[-52,52]){for(const x of[-4,4])mesh(cyl(.15,.15,3),'#ddd',cx+x,1.5,cz+z);mesh(cyl(.15,.15,8),'#ddd',cx,3,cz+z).rotation.z=Math.PI/2}
  for(const[x,z]of[[-60,-86],[60,-86],[-60,86],[60,86]]){const X=cx+x*1.6,Z=cz+z*1.42;if(!clear(X,Z,2))continue;mesh(cyl(.5,.9,46),'#4a4a4e',X,23,Z);mesh(box(8,4,1),new T.MeshBasicMaterial({color:'#e8efff',fog:false}),X,46,Z).lookAt(cx,10,cz)}},
 carbonara(tr){const e=lato(400,413,-1,7);insegna('OSPEDALE DI VENERE',17,3.2,e.x,8,e.z,e.f+.3,'#e6e4da','#111');const[x,z]=pt1(700,585);if(clear(x,z,3)){mesh(cyl(2.4,2.8,1,14),'#4a4a4c',x,.5,z);mesh(cyl(.5,.8,5),'#5a5a58',x,3,z);mesh(sph(.8),'#6a6a66',x,6,z)}},
 lungomare(tr){for(let s=0;s<nm(900,632);s+=20){const a=M.at(s),o=M.half+M.margin+2.2,x=a.x+a.tz*o,z=a.z-a.tx*o;if(!clear(x,z,.6))continue;mesh(cyl(.35,.5,1.1,8),'#4b4d50',x,.6,z);mesh(cyl(.12,.17,5.5,7),'#3d4a40',x,3.6,z);for(const q of[-.7,.7])mesh(sph(.38,8,6),teste,x+q*a.tx,6.4,z+q*a.tz)}
  const c=lato(655,528,1,18);if(clear(c.x,c.z,9)&&libero(c.x,c.z,0)){casa(12,46,12,'#8a7f68',c.x,23,c.z,c.r);mesh(new T.ConeGeometry(8,9,4),'#3a3532',c.x,50,c.z).rotation.y=c.r+.78;insegna('1935',5,5,c.x-Math.sin(c.r)*-6.2,39,c.z+Math.cos(c.r)*6.2,c.r,'#d8d6cc','#111')}
  const p=lato(146,345,-1,17);if(clear(p.x,p.z,10)){casa(26,20,20,'#7a2420',p.x,10,p.z,p.r);mesh(sph(8,16,8),'#4a3a30',p.x,20,p.z).scale.y=.55;insegna('PETRUZZELLI',18,3,p.x+Math.sin(p.r)*10.3,16,p.z+Math.cos(p.r)*10.3,p.r)}
  for(let i=0;i<9;i++){const[x,z]=pt1(320+i*70,250+i*22);const b=mesh(box(2,.7,5),['#2c4a6a','#7a2420','#d8d6cc'][i%3],x,.3,z);b.rotation.y=i}},
 vecchia(tr){const[x,z]=pt1(355,572);const T1=(a,b)=>{const X=x+a,Z=z+b;if(clear(X,Z,8))casa(14,24,14,'#77705c',X,12,Z)};for(const a of[-24,24])for(const b of[-22,22])T1(a,b);for(const[a,b,w,d]of[[0,-22,36,5],[0,22,36,5],[-24,0,5,32],[24,0,5,32]])if(angoli(x+a,z+b,w,d,0,(q,w)=>clear(q,w,1.2)))casa(w,15,d,'#6b6552',x+a,7.5,z+b);if(clear(x,z,14))casa(20,18,20,'#7a735f',x,9,z);
  const f=lato(708,568,1,8);casa(14,9,14,'#7a735f',f.x,4.5,f.z,.5);const n=lato(579,405,1,0);const e=lato(579,412,-1,1);insegna('SAN NICOLA',10,2.4,n.x,7,n.z,n.f,'#e6e4da','#111');
  for(let i=0;i<7;i++){const[a,b]=pt1(660+i*22,430-i*30);mesh(box(2,.7,5),'#2c4a6a',a,.3,b).rotation.y=i}for(let i=0;i<9;i++){const a=C.at(C.L*(.15+i*.08)),sd=i%2?1:-1,l=mesh(cyl(.02,.02,1),'#888',a.x,6.5,a.z);const X=a.x,Z=a.z,g=new T.Group();g.position.set(X,6.2,Z);g.rotation.y=Math.atan2(a.tx,a.tz);W0.add(g);for(let k=-3;k<=3;k++)mesh(new T.PlaneGeometry(1.1,1.5),lam(pick(['#d8d6cc','#8d1219','#55606a','#b9b09a']),{side:T.DoubleSide}),k*1.6,0,0,g);mesh(box(13,.05,.05),'#777',0,.8,0,g)}},
 liberta(tr,pt,pn){for(let i=0;i<26;i++){const[x,z]=pt1(690+rnd()*66,318+rnd()*44);if(clear(x,z,1.5)){pt.push([x,5,z]);pn.push([x,10.6,z,rnd()*6,[.8,.35,.8]])}}const[x,z]=pt1(722,342);if(clear(x,z,3)){mesh(cyl(2,2.6,2.4),'#5a5a58',x,1.2,z);omino(x,z,'#4a4a48');const e=lato(560,348,-1,5);insegna('AFFITTASI A NESSUNO',14,3,e.x,8,e.z,e.f+.3)}},
 bourbon(tr){const b=lato(-190,801,-1,9),B=(q,w,h,d,t,col)=>{casa(w,h,d,'#3a2c24',q.x,h/2,q.z,q.r);const dx=Math.sin(q.r)*(d/2+.2),dz=Math.cos(q.r)*(d/2+.2);insegna(t,w*.9,3.4,q.x+dx,h-2.4,q.z+dz,q.r,'#120a06',col);const v=mesh(new T.PlaneGeometry(w*.8,3),new T.MeshBasicMaterial({color:'#c9933a',fog:false}),q.x+dx,2,q.z+dz);v.rotation.y=q.r;for(let i=0;i<9;i++)omino(q.x+dx*1.45+Math.cos(q.r)*(i-4)*1.5+R(),q.z+dz*1.45-Math.sin(q.r)*(i-4)*1.5+R(),pick(['#2a2a30','#3d0c11','#54565c','#1b2f3b']))};
  B(b,20,11,9,'BOURBON','#ff9a3c');B(lato(262,390,-1,8),14,9,7,'PICCOLO BAR','#ffd27a');
  for(let i=0;i<5;i++){const A0=pt1(-330,690+i*9),B1=pt1(120,682+i*9),l=Math.hypot(B1[0]-A0[0],B1[1]-A0[1]);for(const q of[-.7,.7])mesh(box(l,.12,.12),'#77777a',(A0[0]+B1[0])/2,.1,(A0[1]+B1[1])/2+q)}for(let i=0;i<7;i++){const[x,z]=pt1(-290+i*34,699);if(clear(x,z,8))casa(24,4.4,4,i?'#44525e':'#7a2420',x,2.6,z)}}};
function mondo(n){if(PI==n&&MONDI)return;if(MONDI){MONDI.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of[].concat(o.material)){if(m!==teste&&m!==pozza){m.map?.dispose();m.dispose()}}}});scene.remove(MONDI)}
 seed=7+n*131;traccia(n);W0=MONDI=new T.Group();MARE=(P.mare||[]).map(mt);VUOTI=(P.vuoti||[]).map(v=>[...pt1(v[0],v[1]),v[2]*SC]);if(PI==0)VUOTI.push([-60*1.4,28*1.4,62]);if(PI==2)VUOTI[0][2]=108;
 for(const p of MARE){const g=new T.ShapeGeometry(new T.Shape(p.map(q=>new T.Vector2(q[0],-q[1]))));g.rotateX(-Math.PI/2);mesh(g,new T.MeshLambertMaterial({color:'#15242e',emissive:'#070d13'}),0,-.012,0)}
ribbon(M,M.half+5.2,0,lam('#2a2926'),10);ribbon(M,M.half,.03,strada('#2b2d33','#d8d6cc','#9a998f'),18);
ribbon(C,C.half,.06,strada('#2a1c1e','#b3121d',0),14);
{const w=[];for(const p of[M,C]){for(let i=0;i<p.N;i++){const a=p.at(i*p.ds);for(const s of[-1,1]){const o=p.half+p.margin+1.3,x=a.x-a.tz*s*o,z=a.z+a.tx*s*o,q=proj(p==M?C:M,x,z);if(q.over>q.p.margin+.4&&proj(p,x,z).over>p.margin+.5)w.push([x,.55,z,Math.atan2(a.tx,a.tz),[1,.85+rnd()*.35,1],pick(['#6d6c68','#5a5a58','#7b7972'])])}}}inst(box(.9,1.2,3.5),lam('#fff'),w)}
// strade vere che si incrociano, sbarrate
for(const[a,b,w]of P.trav){const A0=pt1(...a),B0=pt1(...b),dx=B0[0]-A0[0],dz=B0[1]-A0[1],l=Math.hypot(dx,dz),m=mesh(new T.PlaneGeometry(PI?w:w*SC,l),lam('#26282d'),(A0[0]+B0[0])/2,-.02,(A0[1]+B0[1])/2);m.rotation.set(-Math.PI/2,0,Math.atan2(dx,dz));const c=mesh(new T.PlaneGeometry(.4,l),lam('#55555a'),m.position.x,0,m.position.z);c.rotation.copy(m.rotation)}
{const by=[[],[],[],[],[]],sc=[],bo=[],ch=[],tet=[];for(const[x,z,w,d,r0,h,t]of P.edif){const[X,Z]=pt1(x,z),um=PI?1:SC*.92,W=w*um,Dp=d*um,H1=h*1.15;let ok=true;for(let i=-1;i<=1;i+=.25)for(let k=-1;k<=1;k+=.25){const u=i*W/2,v=k*Dp/2;if(!clear(X+u*Math.cos(r0)+v*Math.sin(r0),Z-u*Math.sin(r0)+v*Math.cos(r0),1.6))ok=false}if(!ok){continue}
  const e=[X,H1/2,Z,r0,[W/15,H1/28,Dp/17]];if(t==='s')sc.push(e);else if(t==='b'){bo.push(e);tet.push([X,H1+1.2,Z,r0,[W/1.41,2.6,Dp]])}else if(t==='c'){ch.push(e);mesh(new T.ConeGeometry(4,9,4),'#3a3532',X,H1+4.5,Z)}else by[t].push(e)}
 const fac=(map,col)=>{const f=new T.MeshLambertMaterial({map,color:col||(P.stile?.bianco?'#fff3dc':'#fff'),emissive:'#fff',emissiveMap:map,emissiveIntensity:.42});return[0,1,2,3,4,5].map(i=>i==2||i==3?lam('#1b1b1d'):f)};
 palazziAuto(by);
 by.forEach((l,k)=>{if(!l.length)return;const map=facade(k);map.wrapS=T.RepeatWrapping;map.repeat.set(2,1);inst(box(15,28,17),fac(map),l)});
 const bassa=(bg,fin)=>tex(256,64,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);for(let i=0;i<40;i++){g.fillStyle='#00000022';g.fillRect(R()*w,0,2+R()*6,h)}for(let x=0;x<8;x++){g.fillStyle=x==5?fin:'#0a0a0c';g.fillRect(8+x*31,16,18,26);g.fillStyle='#0006';g.fillRect(8+x*31,28,18,2)}});
 if(sc.length)inst(box(15,28,17),fac(bassa('#6b6344','#c9a54a')),sc);if(bo.length)inst(box(15,28,17),fac(bassa('#5a3a35','#39404a')),bo);if(ch.length)inst(box(15,28,17),fac(bassa('#57534c','#7a1a20')),ch);
 const tg=new T.CylinderGeometry(.707,.707,1,3,1);tg.rotateZ(Math.PI/2);tg.rotateX(Math.PI/2);if(tet.length){const pr=new T.BufferGeometry();pr.setAttribute('position',new T.Float32BufferAttribute([-.707,-.5,-.5,.707,-.5,-.5,0,.5,-.5,-.707,-.5,.5,.707,-.5,.5,0,.5,.5],3));pr.setIndex([0,2,1,3,4,5,0,3,5,0,5,2,1,2,5,1,5,4]);const q=pr.toNonIndexed();q.computeVertexNormals();inst(q,lam('#4a2723',{side:T.DoubleSide}),tet)}
 const tr=[],pt=[],pn=[];
 // alberelli spogli lungo le vie e nel verde
 for(let s=0;s<L;s+=26)for(const sd of[-1,1]){if(rnd()<.35)continue;const a=M.at(s),o=M.half+M.margin+4.5+rnd()*3,x=a.x-a.tz*sd*o,z=a.z+a.tx*sd*o;if(clear(x,z,2.4)&&libero(x,z,0)){const q=.8+rnd()*.7;tr.push([x,0,z,rnd()*6,[q,q,q]])}}
 SPECIALI[P.special]?.(tr,pt,pn);
 if(tr.length)inst(alberoMorto,lam('#4b4642',{emissive:'#131211'}),tr);if(pt.length)inst(cyl(.3,.45,10,6),lam('#2e2723'),pt);if(pn.length)inst(new T.IcosahedronGeometry(4.4,1),lam('#141a16'),pn)}
{const pali=[],te=[],po=[];let k=0;for(let s=10;s<L;s+=38){k++;const sd=k%2?1:-1,a=M.at(s),o=M.half+M.margin+2.4,x=a.x-a.tz*sd*o,z=a.z+a.tx*sd*o;if(!clear(x,z,1))continue;const ry=Math.atan2(a.tx,a.tz);pali.push([x,4,z]);const x2=a.x-a.tz*sd*(o-3.4),z2=a.z+a.tx*sd*(o-3.4);te.push([x2,8,z2,ry]);pali.push([(x+x2)/2,8,(z+z2)/2,ry,[24,.018,1]]);po.push([a.x-a.tz*sd*4.5,.1,a.z+a.tx*sd*4.5])}
 inst(cyl(.11,.15,8,6),lam('#3a3a3e'),pali);inst(box(1.5,.22,.7),teste,te);const g=new T.PlaneGeometry(20,20);g.rotateX(-Math.PI/2);inst(g,pozza,po)}
for(const[t,x,z,sd]of P.segni)via(t,nm(x,z),sd);
[['È venuta a mancare','LA GHISA','ne danno il triste annuncio|i manubri',.05,-1],['Nessuno sa','DOVE È DADA','si prega di non chiedere|lui non risponde',.15,-1],['In ricordo di','SBU','era poco|ma era tutto',.2,1],['Oggi come ieri','NE SOUFFRE','non fiori|ma panzerotti',.36,1],['Si è spenta','LA LUCE','il condominio ringrazia|i morosi',.43,1],['Ci lascia','RELESA','la strada resta|lui no',.6,1],['Con immenso dolore','DAEDAE','le esequie si terranno|al parchetto',.71,-1],['Cercasi','DADA','ricompensa: 1 euro|anche usato',.79,1],['Era solo un','DIDI','e nessuno|ha fatto niente',.9,1]].forEach(a=>lutto(a[0],a[1],a[2],a[3]*L,a[4]));
for(let s=6;s<L;s+=17){const a=M.at(s-10),b=M.at(s+22),t=b.tx*-a.tz+b.tz*a.tx;if(Math.abs(t)<.3)continue;const sd=t>0?-1:1,o=M.half+M.margin+1.5,c=M.at(s);if(!clear(c.x-c.tz*sd*(o+.6),c.z+c.tx*sd*(o+.6),.2))continue;board(5.6,2.1,2.5,FR[t>0?1:0],s,sd,o,M,.5)}
// bivio: due cartelli sopra la strada
{const a=M.at(sF-16),g=new T.Group();g.position.set(a.x,0,a.z);g.rotation.y=Math.atan2(-a.tx,-a.tz);W0.add(g);for(const s of[-1,1])mesh(cyl(.3,.35,11),'#4a4a4e',s*14,5.5,0,g);mesh(box(28,.4,.4),'#4a4a4e',0,10.8,0,g);
 const pan=(x,t,u,bg,fg,d)=>mesh(new T.PlaneGeometry(12.6,4.4),new T.MeshBasicMaterial({fog:false,map:tex(512,180,c=>{c.fillStyle=bg;c.fillRect(0,0,512,180);c.strokeStyle=c.fillStyle=fg;c.lineWidth=6;c.strokeRect(9,9,494,162);c.textAlign='center';c.textBaseline='middle';fit(c,t,282,64,390,66,'800 $px Arial');fit(c,u,282,130,390,36,'700 $px Arial');c.lineWidth=14;c.beginPath();c.moveTo(48-d*0,140);c.lineTo(48+d*22,52);c.moveTo(48+d*22-24,80);c.lineTo(48+d*22,48);c.lineTo(48+d*22+22,84);c.stroke()})}),x,8.3,.1,g);
 const qa=C.at(40),mm=M.at(sF+44),de=(qa.x-mm.x)*-a.tz+(qa.z-mm.z)*a.tx>0?1:-1;pan(6.8*de,'CONTROMANO',P.cart[0],'#a50f1a','#fff',de);pan(-6.8*de,'STRADA NORMALE',P.cart[1],'#101113','#d8d6cc',-de)}
for(const s of[-1,1]){const a=C.at(24),o=mesh(new T.CircleGeometry(1.6,28),new T.MeshBasicMaterial({map:tex(128,128,g=>{g.fillStyle='#b3121d';g.fillRect(0,0,128,128);g.fillStyle='#ddd';g.fillRect(18,50,92,28)})}),a.x-a.tz*s*6.6,3.6,a.z+a.tx*s*6.6);o.rotation.y=Math.atan2(-a.tx,-a.tz);mesh(cyl(.1,.1,3.6),'#555',o.position.x,1.8,o.position.z)}
// traguardo
{const a=M.at(0),g=new T.Group();g.position.set(a.x,0,a.z);g.rotation.y=Math.atan2(a.tx,a.tz);W0.add(g);for(const s of[-1,1])mesh(cyl(.5,.7,10),'#1a1a1c',s*14.5,5,0,g);
 const b=mesh(new T.PlaneGeometry(30,4.1),new T.MeshBasicMaterial({map:tex(1024,140,(c,W)=>{c.fillStyle='#0a0a0b';c.fillRect(0,0,W,140);c.fillStyle='#d8d6cc';c.fillRect(0,6,W,3);c.fillRect(0,131,W,3);c.textAlign='center';c.textBaseline='middle';fit(c,'QUI FINISCE TUTTO',W/2,74,960,96,'700 $px Georgia,serif')})}),0,9.4,0,g);b.rotation.y=Math.PI;
 const ch=mesh(new T.PlaneGeometry(16,3),new T.MeshBasicMaterial({map:tex(256,48,c=>{for(let x=0;x<16;x++)for(let y=0;y<3;y++){c.fillStyle=(x+y)%2?'#bbb9b0':'#0a0a0b';c.fillRect(x*16,y*16,16,16)}})}),0,.09,0,g);ch.rotation.x=-Math.PI/2}
{const a=M.at(sR),s=new T.Shape([new T.Vector2(-4,0),new T.Vector2(4,0),new T.Vector2(4,1.7)]),g=new T.ExtrudeGeometry(s,{depth:9,bevelEnabled:false});g.translate(0,0,-4.5);const o=mesh(g,new T.MeshLambertMaterial({color:'#8a1019',emissive:'#4a060c'}),a.x,.04,a.z);o.rotation.y=Math.atan2(a.tx,a.tz)-Math.PI/2}
 if(P.alberi){const t=[];for(let i=0;i<P.alberi*4&&t.length<P.alberi;i++){const x=(rnd()-.5)*760,z=(rnd()-.5)*760,q=1+rnd();if(clear(x,z,4)&&libero(x,z,3))t.push([x,0,z,rnd()*6,[q,q,q]])}inst(alberoMorto,lam('#4b4642',{emissive:'#131211'}),t)}
 cars.length=0;for(let i=0;i<P.auto;i++){const g=carModel((P.colAuto||['#0b0b0d','#54565c','#3d0c11','#6a675e'])[i%4]);W0.add(g);cars.push({g,u:0,lat:i%2?1.9:-1.9,honk:0})}
 parked=[.12,.34,.58,.8].map((f,i)=>{let s=f*L;if(Math.abs(s-sR)<30||Math.abs(s-sF)<40)s+=55;const a=M.at(s),sd=i%2?1:-1,x=a.x-a.tz*sd*7.2,z=a.z+a.tx*sd*7.2,g=carModel(['#3c3e44','#0b0b0d','#4b3a2c','#54565c'][i]);g.position.set(x,0,z);g.rotation.y=Math.atan2(a.tx,a.tz);W0.add(g);return{x,z}});
 boxes.length=0;for(const s of P.casse){let q=s*L;if(Math.abs(q-sR)<24)q+=40;for(const l of[-5.2,-1.8,1.8,5.2])addBox(M,q,l)}addBox(C,C.L*.45,-1.8);addBox(C,C.L*.45,1.8);
 lungo.length=0;P.monete.forEach((s,j)=>[-1,0,1,2].forEach(i=>{const a=M.at(s*L+i*5),lat=(j%2?1:-1)*(3+i*.7);lungo.push({x:a.x-a.tz*lat,z:a.z+a.tx*lat,t:0})}));
 scene.add(MONDI);W0=scene;mappaPista()}

/* ---------- stato gara ---------- */
const PK=['x','z','y','h','vh','v','steer','drift','charge','boost','spin','slow','dance','shield','star','ape','small','ink','prog','lap','done','coins'],OGG=Object.keys(OGGETTI),TIENI={acqua:1,cozza:1,panzerotto:1,cozze3:1,botti:1};
let K=[],me,state='menu',time=0,haz=[],shake=0,lastCount=9,auto=false,accT=0,S=null,net=null,spett=false,sel=0;
let prof=carica();prof.pid??=Math.random().toString(36).slice(2,12);prof.stat??={gare:0,vittorie:0,tornei:0,coppe:0,giro:0};salva(prof);sel=cl(prof.sel|0,0,PILOTI.length-1);
let mioId=prof.pid,CC=CILINDRATE[1];
const mod=(a,b)=>((a%b)+b)%b,T0=()=>Date.now()+(net?net.off:0);
const icoT={};function icona(n){return icoT[n]??=(()=>{const t=new T.TextureLoader().load('data:image/svg+xml,'+encodeURIComponent(ICONE[n].replace('<svg','<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"')));t.colorSpace=T.SRGBColorSpace;return t})()}
function creaKart(i,pos,g,p){const back=9+Math.floor(pos/2)*7+(pos%2)*3,a=M.at(L-back),lat=pos%2?3.4:-3.4,h=Math.atan2(a.tx,a.tz);
 if(!g.hold){g.hold=new T.Sprite(new T.SpriteMaterial({fog:false}));g.hold.scale.setScalar(1.5);g.hold.position.set(0,1,-3);g.add(g.hold);const b=g.apeM=new T.Group();mesh(box(2.1,1.7,2),'#55724a',0,1.3,-.8,b);mesh(box(1.7,1.9,1.4),'#6a8f5a',0,1.4,1,b);mesh(box(1.5,.7,.1),'#9fb4bb',0,1.8,1.72,b);for(const q of[[-.9,.42,-1],[.9,.42,-1],[0,.42,1.4]])mesh(wheelG,'#111',...q,b);g.add(b)}
 if(g.txt!=p.n){g.txt=p.n;const y=g.tag.position.y;g.remove(g.tag);g.tag.material.map.dispose();g.tag=plate(p.n);g.tag.position.y=y;g.add(g.tag)}g.hold.visible=g.apeM.visible=false;
 return{n:i,pid:p.id,u:p.u,nome:p.n,p:PILOTI[p.c],g,x:a.x-a.tz*lat,z:a.z+a.tx*lat,y:0,vy:0,h,vh:h,v:0,steer:0,drift:0,charge:0,boost:0,spin:0,inv:0,slow:0,dance:0,shield:0,star:0,ape:0,small:0,ink:0,item:null,item2:null,usi:0,itemT:0,hold:false,coins:Math.floor(pos/2),prog:-back,s:mod(L-back,L),lap:0,done:0,hop:0,scia:0,mio:true,ai:{lat:-4+R()*8,sk:R()*.03,cut:R()<.35,use:3,curva:0,hold:0}}}
function pulisciHaz(){haz.forEach(h=>scene.remove(h.g));haz=[]}
const rank=()=>[...K].sort((a,b)=>(a.done||1e9)-(b.done||1e9)||b.prog-a.prog);
let order=[];const posOf=k=>order.indexOf(k)+1,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function toast(t){$('toast').textContent=t;toast.t=2.2}
function msg(t,d=1){$('msg').textContent=t;msg.t=d}
const scr=()=>!!S?.scr,conOra=()=>net&&!scr(),io=k=>scr()?!!k.u:k==me&&!spett,solo1=k=>k==me&&!spett&&!scr(),dice=(k,t)=>{if(scr()){if(k.u){k.av=t;k.avT=2}}else if(k==me&&!spett)toast(t)};
function boost(k,t){k.boost=Math.max(k.boost,t);if(io(k))A.sfx('boost')}
/* eventi: li crea chi li fa, li simulano tutti, il colpo lo decide chi lo prende */
let ev=[],evN=Date.now()%1e6*10,tolti=new Set();
function evento(e){e.i=++evN;e.o=mioId;e.m=+time.toFixed(2);if(net){ev.push({...e,_:Date.now()});ev=ev.filter(x=>Date.now()-x._<2600).slice(-24)}applica(e,true);return e}
let tOgg=false;const nTol=v=>typeof v=='number'&&isFinite(v);
function applica(e,mio){if(!e||!OGG.includes(e.t)&&e.t!='via'||(e.t!='via'&&(!K[e.k]||!nTol(e.x)||!nTol(e.z)||!nTol(e.h))))return;
 if(e.t=='via'){tolti.add(e.id);const h=haz.find(h=>h.id==e.id);if(h){h.life=0;if(!mio&&h.own==me&&K[e.v]&&!spett)toast('Preso: '+K[e.v].nome);if(h.type=='botti'||h.type=='vigile')scoppio(h.x,h.z,h)}return}
 const k=K[e.k],id=e.o+':'+e.i,vic=dist(k,me)<45;if(tolti.has(id))return;const B={id,type:e.t,own:k,x:e.x,z:e.z,h:e.h,arm:.5,g:new T.Group()};
 const add=o=>{Object.assign(B,o);B.g.position.set(B.x,0,B.z);scene.add(B.g);haz.push(B);let r=mio?0:cl(time-(e.m||time),0,.6);while(r>0){passo(B,H);r-=H}};
 if(e.t=='acqua'){const m=mesh(new T.CircleGeometry(2.5,20),new T.MeshLambertMaterial({color:'#5f8fae',emissive:'#1d3340',transparent:true,opacity:.8}),0,.12,0,B.g);m.rotation.x=-Math.PI/2;mesh(cyl(.3,.3,1.3),'#bdd8e6',.6,.4,0,B.g).rotation.z=1.5;add({life:60,r:2.6});if(vic)A.sfx('splash')}
 if(e.t=='pizza'){for(let i=0;i<7;i++)mesh(new T.IcosahedronGeometry(1.4+R(),0),new T.MeshLambertMaterial({color:pick(['#7d8f2c','#5e7020','#6d5a78']),emissive:'#1b2008',transparent:true,opacity:.6}),(R()-.5)*6,1+R()*2,(R()-.5)*6,B.g);add({life:10,r:5});if(vic)A.sfx('splash')}
 if(e.t=='panzerotto'){B.g.add(panz(1.1));add({life:9,r:2.4,v:CC.max*1.55,tgt:K[e.g]||null});if(vic)A.sfx('throw')}
 if(e.t=='cozza'||e.t=='cozze3'){const m=mesh(sph(1),lam('#3a4170',{emissive:'#14183a'}),0,.7,0,B.g);m.scale.set(.75,.6,1.1);add({type:'cozza',life:11,r:2.2,v:CC.max*1.6,rim:6});if(vic)A.sfx('throw')}
 if(e.t=='botti'){for(const x of[-.5,0,.5])mesh(cyl(.32,.32,1.4),'#b3121d',x,.8,0,B.g);const f=mesh(sph(.25),new T.MeshBasicMaterial({color:'#ffcf33',fog:false}),0,1.7,0,B.g);add({life:2.9,r:2.6,v:e.d<0?0:30,vy:e.d<0?0:9,y:1,f});if(vic)A.sfx('throw')}
 if(e.t=='vigile'){mesh(cyl(.5,.7,1.6),'#1b2f6b',0,1,0,B.g);mesh(sph(.6),'#c9a07c',0,2.2,0,B.g);mesh(cyl(.75,.6,.5),'#fff',0,2.75,0,B.g);const l=mesh(sph(.3),new T.MeshBasicMaterial({color:'#2a6bff',fog:false}),0,3.2,0,B.g);add({life:40,r:0,v:CC.max*2.1,f:l,arr:0});A.sfx('horn');toast(order[0]==me&&!spett?'Il vigile sta venendo da te':'Il vigile cerca il primo')}
 if(e.t=='sax'){if(vic)A.sfx('sax');const g=mesh(new T.TorusGeometry(1,.12,8,36),new T.MeshBasicMaterial({color:'#d8d6cc'}),0,1,0,B.g);g.rotation.x=Math.PI/2;add({type:'onda',life:.6});for(const h of haz)if(h!=B&&h.own!=k&&h.type!='onda'&&h.type!='show'&&Math.hypot(h.x-e.x,h.z-e.z)<22)h.life=0,tolti.add(h.id);
  for(const o of K)if(o!=k&&o.mio){const d=Math.hypot(o.x-e.x,o.z-e.z);if(d<17&&d>.01){const a=Math.atan2(o.x-e.x,o.z-e.z);if(colpo(o,'Travolto dal sassofono')){o.px=Math.sin(a)*22;o.pz=Math.cos(a)*22}}}}
 if(e.t=='cantante'){A.sfx('sing');const g=B.g;mesh(cyl(.5,.7,1.8,10),'#ddd',0,.9,0,g);mesh(sph(.7),'#c9a07c',0,2.4,0,g);mesh(sph(.76),'#111',0,2.65,-.15,g).scale.y=.7;mesh(box(1.2,.28,.2),'#8a1019',0,2.45,.66,g);mesh(cyl(.09,.09,.6),'#888',.45,1.75,.7,g);mesh(sph(.2),'#222',.45,2.05,.7,g);add({type:'show',life:3});for(const o of K)if(o!=k&&o.mio&&!o.done&&!(o.star>0||o.ape>0)){if(o.shield>0)o.shield=0;else{o.dance=2.6;o.drift=0}}if(me!=k&&me.dance>0)toast('Canta il neomelodico: devi ballare')}
 if(e.t=='malocchio'){A.sfx('hit');lampo=.5;for(const o of K)if(o!=k&&o.mio&&!o.done&&!(o.star>0||o.ape>0)){if(o.shield>0){o.shield=0;continue}const q=K.length-rank().indexOf(o);o.small=3+q*.55;o.spin=.7;o.item=o.item2=null;o.usi=0;o.hold=false;o.drift=0;moneteGiu(o,2)}if(me!=k)toast('Malocchio')}
 if(e.t=='polpo'){const p=k.prog;for(const o of K)if(o!=k&&o.mio&&!o.done&&o.prog>p&&!(o.star>0||o.ape>0)){if(o.shield>0)o.shield=0;else{o.ink=5.5;dice(o,'Inchiostro di polpo')}}if(vic)A.sfx('splash')}}
let lampo=0;
function moneteGiu(k,n){k.coins=Math.max(0,k.coins-n)}
function colpo(k,why,sporco){if(!k.mio||k.inv>0||k.done||k.star>0||k.ape>0)return false;if(k.shield>0){k.shield=0;k.inv=1;dice(k,'Il parcheggiatore ti ha salvato');return false}
 k.spin=1.15;k.inv=2.7;k.drift=0;k.hop=0;k.charge=0;k.boost=0;k.hold=false;moneteGiu(k,3);if(io(k)){A.sfx('hit');A.voce('preso',1,1.2);if(!scr())shake=1;dice(k,why);if(sporco&&!scr()){$('splat').style.opacity=.93;splatT=2.2}}return true}
let splatT=0;
function scoppio(x,z,da){const g=new T.Group();mesh(sph(1,14,10),new T.MeshBasicMaterial({color:'#ffb04a',transparent:true,opacity:.8,fog:false}),0,1,0,g);g.position.set(x,0,z);scene.add(g);haz.push({type:'botto',g,x,z,life:.45,own:da.own,id:'-'});if(Math.hypot(me.x-x,me.z-z)<50){A.sfx('hit');shake=Math.max(shake,.6)}
 for(const o of K)if(o.mio&&Math.hypot(o.x-x,o.z-z)<8&&o.y<3)colpo(o,da.type=='vigile'?'Multa. Eri primo':'Botti in faccia')}
/* oggetti in mano */
function estrai(k){const p=Math.max(1,posOf(k)),f=p==1?0:p<=4?1:p<=7?2:3,l=[];for(const i in OGGETTI){if(i=='vigile'&&(time<25||haz.some(h=>h.type=='vigile')))continue;if(i=='malocchio'&&time<30)continue;for(let n=0;n<OGGETTI[i].w[f];n++)l.push(i)}return pick(l)}
function prendi(k){if(!k.item){k.item=estrai(k);k.usi=/3$/.test(k.item)?3:1;k.itemT=k.u&&k.n==me.n?1.1:.6;k.ai.use=1+R()*4}else if(!k.item2)k.item2=estrai(k);else return;if(io(k))A.sfx('item')}
function premi(k){if(!k.item||k.itemT>0||k.spin>0||k.dance>0||k.ape>0||k.done||k.hold)return;if(TIENI[k.item])k.hold=true;else usa(k,1)}
function lascia(k,dir){if(!k.hold)return;k.hold=false;if(k.spin>0||k.dance>0||k.done)return;usa(k,dir)}
function usa(k,dir){const it=k.item;if(!it)return;if(--k.usi<=0){k.item=k.item2;k.item2=null;k.usi=k.item?(/3$/.test(k.item)?3:1):0;k.itemT=k.item?.25:0}else k.itemT=.25;
 if(io(k)&&it!='sax')A.voce('oggetto',.9,1.5);
 if(it=='birra'||it=='birre3'){boost(k,1.9);return}
 if(it=='euro'){k.shield=12;if(io(k))A.sfx('item');return}
 if(it=='corno'){k.star=7.5;k.small=0;if(io(k))A.sfx('sing');return}
 if(it=='ape'){k.ape=4.6;k.small=0;k.drift=0;if(io(k))A.sfx('boost');return}
 const av=it=='acqua'||it=='pizza'?(dir==2?12:-3.6):(dir<0?-3.6:3.4),h=dir<0&&(it=='cozza'||it=='cozze3')?k.h+Math.PI:k.h,i=order.indexOf(k);
 evento({t:it,k:k.n,x:+(k.x+Math.sin(k.h)*av).toFixed(1),z:+(k.z+Math.cos(k.h)*av).toFixed(1),h:+h.toFixed(3),d:dir,g:it=='panzerotto'&&i>0?order[i-1].n:-1})}

/* ---------- guida ---------- */
// Derapata: saltello, direzione bloccata, tre livelli di scintille; verso l'interno carica prima
const SOGLIE=[.85,1.95,3.3],TURBI=[.6,1.2,1.95];
const livello=c=>c>SOGLIE[2]?2:c>SOGLIE[1]?1:c>SOGLIE[0]?0:-1;
function drive(k,inp,dt){const p=k.p,x0=k.x,z0=k.z;
 for(const n of['boost','spin','inv','slow','dance','shield','star','ape','small','ink','itemT'])if(k[n]>0)k[n]=Math.max(0,k[n]-dt);
 if(k.ape>0||k.done)inp=pilota(k,dt,true);
 const forte=k.star>0||k.ape>0,loc=k.loc||locate(k.x,k.z),off=loc.over>0&&k.y<.1;let st=inp.steer;
 let max=CC.max*(1+(p.vel-1)*.8)*(1+.008*k.coins)*(inp.pace||1);
 if(off&&k.boost<=0&&!forte)max*=.52;if(k.slow>0&&!forte)max*=.6;if(k.small>0)max*=.72;if(loc.p==C&&!forte)max*=C.lento;if(k.star>0)max*=1.16;if(k.ape>0)max*=1.5;else if(k.boost>0)max*=1.3;
 if(k.dance>0){max*=.35;st=Math.sin(time*9)*.6}
 if(k.spin>0){k.v*=Math.exp(-3.2*dt);k.drift=0;k.hop=0}
 else if(inp.brake&&!k.ape){k.v=k.v>0?Math.max(0,k.v-46*dt):Math.max(-9,k.v-16*dt)}
 else if(inp.gas){if(k.v<max)k.v=Math.min(max,k.v+(k.boost>0||forte?75:24*p.acc*(1.1-k.v/max)+1.5)*dt);else k.v+=(max-k.v)*Math.min(1,2.4*dt)}
 else k.v*=Math.exp(-.9*dt);
 k.steer+=(st-k.steer)*Math.min(1,dt*20);
 const giu=inp.drift&&!k.pd;k.pd=inp.drift;
 if(giu&&k.y<.05&&k.spin<=0&&k.v>9){k.vy=3.3;k.hop=.45}
 if(giu&&k.y>0&&k.salto>0&&!k.acro){k.acro=1;if(io(k)){dice(k,pick(['Sbu!','DADA!','Daedae!']));A.sfx('throw')}}
 if(k.salto>0)k.salto-=dt;
 if(k.hop>0&&k.y<=.01&&k.vy<=0){k.hop-=dt;if(!inp.drift)k.hop=0;else if(Math.abs(st)>.2&&k.v>13){k.drift=Math.sign(st);k.charge=0;k.hop=0}}
 if(k.drift){const l=livello(k.charge);if(inp.brake||k.v<9){k.drift=0;k.charge=0}
  else if(!inp.drift){k.drift=0;k.charge=0;if(l>=0)boost(k,TURBI[l]*(.94+p.acc*.06))}
  else{const q=k.steer*k.drift;k.charge+=dt*(1+(q>0?.55*q:.3*q));if(io(k)&&livello(k.charge)>l)A.sfx('beep2')}}
 const g=cl(k.v/10,-1,1)*(1-.12*Math.max(0,k.v/CC.max-1)),rate=k.drift?k.drift*(1.18+.86*cl(k.steer*k.drift,-1,1)):k.steer*1.72;
 if(k.spin<=0)k.h-=rate*p.man*g*dt;
 k.vh+=wrap(k.h-k.vh)*Math.min(1,dt*(k.drift?9:24));
 k.x+=Math.sin(k.vh)*k.v*dt;k.z+=Math.cos(k.vh)*k.v*dt;
 if(k.px||k.pz){k.x+=k.px*dt;k.z+=k.pz*dt;k.px*=Math.exp(-5*dt);k.pz*=Math.exp(-5*dt);if(Math.abs(k.px)+Math.abs(k.pz)<.3)k.px=k.pz=0}
 k.vy-=26*dt;k.y+=k.vy*dt;if(k.y<=0){if(k.acro&&k.vy<-3){boost(k,.95);k.acro=0}if(k.salto<=0)k.acro=0;k.y=0;k.vy=0}
 let l=locate(k.x,k.z);
 if(l.wall>0&&l.d>.01){const ex=(k.x-l.px)/l.d,ez=(k.z-l.pz)/l.d;k.x-=ex*l.wall;k.z-=ez*l.wall;const into=Math.sin(k.vh)*ex+Math.cos(k.vh)*ez;if(into>.05){k.v*=1-Math.min(.6,into)*7*dt;if(into>.5&&k.drift){k.drift=0;k.charge=0}if(solo1(k)&&into>.45&&k.v>18)shake=Math.max(shake,.4);const ta=Math.atan2(l.tx,l.tz),d=wrap(ta-k.h);if(Math.abs(d)<1.6){k.h+=d*3*dt;k.vh+=wrap(ta-k.vh)*6*dt}}l=locate(k.x,k.z)}
 k.loc=l;
 // scia
 let sc=false;if(k.v>CC.max*.75&&k.boost<=0)for(const o of K)if(o!=k){const dx=o.x-k.x,dz=o.z-k.z,f=dx*Math.sin(k.vh)+dz*Math.cos(k.vh);if(f>3&&f<19&&Math.abs(dx*Math.cos(k.vh)-dz*Math.sin(k.vh))<1.9&&o.v>12){sc=true;break}}
 k.scia=cl(k.scia+(sc?dt:-2*dt),0,2);if(k.scia>1.7){k.scia=0;boost(k,1);dice(k,'Scia')}
 let ds=l.s-k.s;if(ds>L/2)ds-=L;if(ds<-L/2)ds+=L;const s0=k.s;if(Math.abs(ds)<90)k.prog+=ds;k.s=l.s;
 if(l.p==M&&s0<sR+2&&l.s>=sR+2&&ds<10&&Math.abs(l.lat)<4.4&&k.y<.6&&k.v>12){k.vy=10.5;k.salto=.55;k.drift=0;k.charge=0;if(k.hop>0||giu){k.acro=1;k.hop=0}if(inp.acro)k.acro=1}
 if(![k.x,k.z,k.h,k.v,k.prog,k.y].every(Number.isFinite)){const a=M.at(k.s=Number.isFinite(k.s)?k.s:0);k.x=Number.isFinite(x0)?x0:a.x;k.z=Number.isFinite(z0)?z0:a.z;k.h=k.vh=Math.atan2(a.tx,a.tz);k.v=k.y=k.vy=k.steer=k.px=k.pz=0;if(!Number.isFinite(k.prog))k.prog=Math.max(0,k.lap-1)*L+k.s}
 const lap=Math.floor(k.prog/L)+1;
 if(lap>k.lap){const pr=k.lap;k.lap=lap;if(lap>P.giri&&!k.done){k.done=+time.toFixed(3);k.hold=false;if(solo1(k)){giroFatto();fineMia()}else if(scr())dice(k,'Arrivato')}else if(scr()&&pr>0){dice(k,lap==P.giri?'Ultimo giro':'Giro '+lap);if(lap==P.giri)A.speedUp()}else if(io(k)&&pr>0){giroFatto();A.sfx('lap');msg(lap==P.giri?'ULTIMO GIRO':'GIRO '+lap,1.6);if(lap==P.giri)A.speedUp()}}}
let tGiro=0;function giroFatto(){const t=time-tGiro;tGiro=time;if(t>15&&!spett&&(!prof.stat.giro||t<prof.stat.giro)){prof.stat.giro=+t.toFixed(2);salva(prof);toast('Giro migliore: '+fmt(t))}}
// kart degli altri: si segue l'ultima posizione ricevuta, prolungata nel tempo
function segui(k,dt){for(const n of['boost','spin','slow','dance','shield','star','ape','small','ink'])if(k[n]>0)k[n]=Math.max(0,k[n]-dt);const r=k.r;if(!r)return;const e=Math.min(.6,(performance.now()-r.t)/1000+.04),w=k.drift?-k.drift*.9:-k.steer*1.2,hh=r.vh+w*e*.5,tx=r.x+Math.sin(hh)*r.v*e,tz=r.z+Math.cos(hh)*r.v*e,f=Math.min(1,dt*(Math.hypot(tx-k.x,tz-k.z)>14?60:11));
 k.x+=(tx-k.x)*f;k.z+=(tz-k.z)*f;k.y+=(r.y-k.y)*Math.min(1,dt*14);k.h+=wrap(r.h+w*e-k.h)*Math.min(1,dt*12);k.vh=k.h;k.v=r.v;k.prog=r.prog+r.v*e;k.s=mod(k.prog,L);k.loc=null}
function pilota(k,dt,semplice){const a=k.ai,l=k.loc||locate(k.x,k.z),look=9+k.v*.42;
 if(l.p==M&&l.s>sF-60&&l.s<sF-50&&!a.visto){a.cut=R()<.35;a.visto=1}else if(l.s<sF-70||l.s>sM)a.visto=0;
 let pace=1;if(!semplice){const u=K.filter(q=>q.u&&!q.done),ref=u.length?u.reduce((s,q)=>s+q.prog,0)/u.length:k.prog;pace=CC.bot+a.sk-.012+cl((ref-k.prog)/900,-.075,.075)}
 let t,lat=a.lat*(.6+.4*Math.sin(time*.4+k.n*2)),cu=l.p==C?l.u:0;if(a.cut&&l.p==M&&l.s>sF&&l.s<sF+120){const q=proj(C,k.x,k.z);if(q.over<2)cu=q.u}
 const inCut=l.p==C||cu>0||(a.cut&&l.s+look>sF+3&&l.s<=sF);
 if(inCut){const u=cu>0?cu+look:l.s+look-sF;if(u>C.L-1)t=M.at(sM+u-C.L);else t=C.at(u);lat=cl(lat,-2.2,2.2);let bd=30;for(const c of cars){const d=Math.hypot(k.x-c.x,k.z-c.z);if(d<bd&&c.u>cu){bd=d;lat=-Math.sign(c.lat)*2.9}}}else t=M.at(l.s+look);
 if(k.n%3)for(const h of haz)if(h.type=='acqua'||h.type=='pizza'){const dx=h.x-k.x,dz=h.z-k.z,f=dx*Math.sin(k.h)+dz*Math.cos(k.h);if(f>0&&f<16){const hl=proj(l.p,h.x,h.z).lat;if(Math.abs(hl-lat)<4)lat=hl+(hl>0?-4.6:4.6)}}
 if(k.ink>0)lat+=Math.sin(time*2.3+k.n)*3;
 const x=t.x-t.tz*lat,z=t.z+t.tx*lat,d=wrap(Math.atan2(x-k.x,z-k.z)-k.h);
 if(semplice)return{steer:cl(-d*2.6,-1,1),gas:true,brake:false,drift:false};
 // derapata del computer: scintille vere, turbo all'uscita della curva
 const c1=M.at(l.s+4),c2=M.at(l.s+30),cv=wrap(Math.atan2(c2.tx,c2.tz)-Math.atan2(c1.tx,c1.tz));if(l.p==M&&Math.abs(cv)>.3&&k.v>15&&k.spin<=0){a.curva+=dt;if(a.curva>.25)k.fd=-Math.sign(cv)}else{if(a.curva>1.1&&CC.bot>.9&&k.spin<=0)boost(k,TURBI[a.curva>2.3?1:0]);a.curva=0;k.fd=0}k.fc=a.curva;
 if(k.item&&k.itemT<=0){a.use-=dt;if(a.use<0){if(TIENI[k.item]&&!k.hold){k.hold=true;a.use=.4+R()*3}else{const pr=order[order.indexOf(k)-1],dir=k.item=='cozza'||k.item=='cozze3'?(pr&&dist(pr,k)<30?1:-1):1;k.hold?lascia(k,dir):premi(k);a.use=1.2+R()*3.5}}}
 return{steer:cl(-d*2.6,-1,1),gas:true,brake:Math.abs(d)>.9&&k.v>17,drift:false,pace,acro:k.n%2}}

/* ---------- comandi ---------- */
const key={},inp={steer:0,gas:false,brake:false,drift:false};let tSteer=0,tDrift=false,tBrake=false,tGas=false,muted=!!prof.muto;
let touch=matchMedia('(pointer:coarse)').matches;
const scrive=()=>/INPUT|SELECT/.test(document.activeElement?.tagName),dirOgg=()=>key.ArrowDown||key.KeyS||tBrake?-1:key.ArrowUp&&key.KeyQ?2:1;
const lasciaMio=()=>{if(!me||scr())return;const it=me.item,b=dirOgg()<0;lascia(me,it=='acqua'?(b?1:key.KeyQ?2:1):b?-1:1)};
addEventListener('keydown',e=>{if(scrive())return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)&&(state=='race'||state=='count'))e.preventDefault();if(e.repeat)return;key[e.code]=1;
 if(state=='race'&&!spett&&!scr()&&['KeyE','ShiftLeft','ShiftRight','Enter'].includes(e.code)){e.preventDefault();premi(me)}if(['KeyE','ShiftLeft','ShiftRight','Enter'].includes(e.code))tOgg=true;if(e.code=='Escape'||e.code=='KeyP')pause();if(e.code=='KeyM'){A.mute(muted=!muted);salva({muto:muted})}
 if(state=='menu'&&$('online').hidden){if(e.code=='ArrowLeft')scegli(sel-1);if(e.code=='ArrowRight')scegli(sel+1)}});
addEventListener('keyup',e=>{key[e.code]=0;if(['KeyE','ShiftLeft','ShiftRight','Enter'].includes(e.code)){tOgg=false;lasciaMio()}});
const molla=()=>{for(const k in key)key[k]=0;tSteer=0;tDrift=tBrake=tGas=false;if(me?.hold)lasciaMio()};addEventListener('blur',molla);
function read(){const r=(key.ArrowRight||key.KeyD?1:0)-(key.ArrowLeft||key.KeyA?1:0);inp.steer=cl(r+tSteer,-1,1);inp.brake=!!(key.ArrowDown||key.KeyS||tBrake)&&!(me?.hold&&(key.ArrowUp||key.KeyW||tGas||tDrift));inp.gas=!!(key.ArrowUp||key.KeyW||tGas||tDrift);inp.drift=!!(key.Space||tDrift);return inp}
{let id=null,x0=0;const pad=$('pad'),kn=$('knob');pad.onpointerdown=e=>{id=e.pointerId;try{pad.setPointerCapture(id)}catch{}x0=e.clientX;const b=pad.getBoundingClientRect();kn.style.left=e.clientX-b.left+'px';kn.style.top=e.clientY-b.top+'px'};
 pad.onpointermove=e=>{if(e.pointerId!=id)return;const d=cl(e.clientX-x0,-46,46);tSteer=Math.abs(d)<5?0:d/46;kn.style.setProperty('--x',d*.7+'px')};
 pad.onpointerup=pad.onpointercancel=e=>{if(e.pointerId!=id)return;id=null;tSteer=0;kn.style.setProperty('--x','0px')};
 const hold=(b,f)=>{b=$(b);b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}f(true)};b.onpointerup=b.onpointercancel=()=>f(false)};hold('bDrift',v=>tDrift=v);hold('bBrake',v=>tBrake=v);hold('bGas',v=>tGas=v);hold('bItem',v=>{tOgg=v;if(state=='race'&&!spett&&!scr())v?premi(me):lasciaMio()});
 addEventListener('contextmenu',e=>e.preventDefault())}

/* ---------- simulazione ---------- */
// comandi di un kart: mio, oppure dal telefono di chi lo guida
function comando(k){if(auto)return null;if(scr()){if(!k.u)return null;const p=ge.find(p=>p.id==k.pid&&p.vivo&&!p.via),a=p?.d.in;if(!Array.isArray(a)||a.length!=5||!a.every(nTol)){k.po=0;return null}
  if(state=='race'&&time>0){if(a[4]&&!k.po)premi(k);if(!a[4]&&k.po)lascia(k,a[2]?(k.item=='acqua'?1:-1):1)}k.po=a[4];return{steer:cl(a[0],-1,1),gas:!!a[1],brake:!!a[2]&&!(k.hold&&a[1]),drift:!!a[3]}}
 return k==me&&!spett?read():null}
const lungo=[];const monG=cyl(.75,.75,.16,18);monG.rotateX(Math.PI/2);const monM=new T.InstancedMesh(monG,new T.MeshLambertMaterial({color:'#c79a35',emissive:'#6d4d10'}),24);monM.frustumCulled=false;scene.add(monM);
function passo(h,dt){h.life-=dt;h.arm-=dt;
 if(h.type=='panzerotto'||h.type=='vigile'){const l=locate(h.x,h.z);let tx,tz;const tg=h.type=='vigile'?order[0]:h.tgt,dd=tg&&!tg.done?Math.hypot(tg.x-h.x,tg.z-h.z):1e9;if(h.type=='vigile'){if(!tg||tg.done){h.life=0;return}if(dd<9){h.arr+=dt;if(h.arr>.7){h.life=0;tolti.add(h.id);scoppio(tg.x,tg.z,h);return}}}
  if(dd<(h.type=='vigile'?26:36)){tx=tg.x;tz=tg.z}else{const a=l.p==C?C.at(l.u+10):M.at(l.s+10);tx=a.x;tz=a.z}h.h+=cl(wrap(Math.atan2(tx-h.x,tz-h.z)-h.h),-6*dt,6*dt);const v=h.arr>0?Math.min(h.v,dd*7):h.v;h.x+=Math.sin(h.h)*v*dt;h.z+=Math.cos(h.h)*v*dt;h.g.position.set(h.x,h.type=='vigile'?1.6+h.arr*4:1.1,h.z);h.g.rotation.y+=(h.type=='vigile'?9:14)*dt;if(l.wall>1&&h.type!='vigile')h.life=0}
 if(h.type=='cozza'){h.x+=Math.sin(h.h)*h.v*dt;h.z+=Math.cos(h.h)*h.v*dt;const l=locate(h.x,h.z);if(l.wall>-.6&&l.d>.01){const ex=(h.x-l.px)/l.d,ez=(h.z-l.pz)/l.d,vx=Math.sin(h.h),vz=Math.cos(h.h),d=vx*ex+vz*ez;if(d>0){h.h=Math.atan2(vx-2*d*ex,vz-2*d*ez);if(--h.rim<0)h.life=0}h.x-=ex*(l.wall+.6);h.z-=ez*(l.wall+.6)}h.g.position.set(h.x,0,h.z);h.g.rotation.y+=16*dt}
 if(h.type=='botti'){if(h.y>0||h.vy>0){h.vy-=24*dt;h.y=Math.max(0,h.y+h.vy*dt);h.x+=Math.sin(h.h)*h.v*dt;h.z+=Math.cos(h.h)*h.v*dt;if(h.y==0){h.v=0;h.vy=0}}h.g.position.set(h.x,h.y,h.z);h.f.visible=Math.sin(h.life*24)>0;if(h.life<=0&&!tolti.has(h.id)){tolti.add(h.id);scoppio(h.x,h.z,h)}}
 if(h.type=='onda')h.g.scale.setScalar(1+(.6-h.life)*28);
 if(h.type=='botto')h.g.scale.setScalar(1+(.45-h.life)*17);
 if(h.type=='show'){h.x=h.own.x;h.z=h.own.z;h.g.position.set(h.x,3.3+Math.abs(Math.sin(time*9))*.5,h.z);h.g.rotation.y=h.own.h+Math.PI+Math.sin(time*6)*.5}}
function sim(dt){const prima=time;time+=dt;
 for(const [i,c] of cars.entries()){c.u=mod(C.L*i/P.auto-P.velAuto*time,C.L);const a=C.at(c.u);c.e=cl(Math.min(c.u,C.L-c.u)/9,.01,1);c.x=a.x-a.tz*c.lat;c.z=a.z+a.tx*c.lat;c.tx=a.tx;c.tz=a.tz;c.honk-=dt}
 if(time<0){const n=Math.ceil(-time);if(n!=lastCount){lastCount=n;if(n<4){$('card').hidden=true;msg(String(n),.9);A.sfx('beep')}if(time>-9.4)$('card').hidden=true;}if(prima<-4&&time>=-4&&gelo===null)A.voce('partenza',1.1);for(const k of K){if(!k.mio){segui(k,dt);continue}const g=comando(k)?.gas;if(g)k.gd??=-time;else k.gd=null}return}
 if(prima<0||state=='count'){state='race';$('card').hidden=true;if(prima<0){tGiro=0;msg(pick(['DADA!','VIA!']),1);A.sfx('via');A.reset();for(const k of K)if(k.mio){if(comando(k)){if(k.gd==null){}else if(k.gd>2.05){k.slow=.9;dice(k,'Troppo presto: motore ingolfato')}else{const q=1-Math.min(1,Math.abs(k.gd-1.85)/1.6);boost(k,.45+q*1.15);dice(k,q>.8?'Partenza perfetta':'Buona partenza')}}else if(R()<.55)boost(k,.4+R()*.8)}}A.music(true);show()}
 order=rank();
 for(const k of K){if(!k.mio){segui(k,dt);continue}drive(k,comando(k)||pilota(k,dt),dt)}
 for(let i=0;i<K.length;i++)for(let j=i+1;j<K.length;j++){const a=K[i],b=K[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d<2.4&&d>.01&&Math.abs(a.y-b.y)<1.5){const fa=a.star>0||a.ape>0,fb=b.star>0||b.ape>0;if(fa!=fb){colpo(fa?b:a,fa&&a.ape>0||fb&&b.ape>0?'Investito da un’Ape':'Toccato dal corno');continue}
  const pa=a.p.p||1,pb=b.p.p||1,o=(2.4-d)/d,qa=pb/(pa+pb),qb=1-qa,dv=(a.v-b.v)*.12;if(a.mio){a.x-=dx*o*qa;a.z-=dz*o*qa;a.v-=dv*qa*2}if(b.mio){b.x+=dx*o*qb;b.z+=dz*o*qb;b.v+=dv*qb*2}if(a.small>0&&b.small<=0)a.slow=Math.max(a.slow,a.mio?.6:0);if(b.small>0&&a.small<=0)b.slow=Math.max(b.slow,b.mio?.6:0)}}
 for(const c of cars){if(c.e<.6)continue;for(const k of K){if(!k.mio)continue;const fx=k.x-c.x,fz=k.z-c.z,al=Math.abs(fx*c.tx+fz*c.tz),ac=Math.abs(-fx*c.tz+fz*c.tx);if(al<3.2&&ac<1.75&&k.y<1.6){if(colpo(k,'Frontale! Eri contromano'))k.v*=-.25}else if(k==me&&al<34&&c.honk<0&&k.loc?.p==C){c.honk=4;A.sfx('horn')}}}
 for(const o of parked)for(const k of K){if(!k.mio)continue;const dx=k.x-o.x,dz=k.z-o.z,d=Math.hypot(dx,dz);if(d<2.7&&d>.01&&k.y<1.4){k.x+=dx/d*(2.7-d);k.z+=dz/d*(2.7-d);k.v*=1-3*dt;if(solo1(k)&&k.v>15)shake=Math.max(shake,.3)}}
 for(const b of boxes){if(b.t>0){b.t-=dt;continue}for(const k of K)if((k.x-b.x)**2+(k.z-b.z)**2<5.3&&k.y<2.5){b.t=2.5;if(k.mio&&!k.done&&k.ape<=0)prendi(k);break}}
 for(const m of lungo){if(m.t>0){m.t-=dt;continue}for(const k of K)if((k.x-m.x)**2+(k.z-m.z)**2<3.6&&k.y<2){m.t=7;if(k.mio&&k.coins<10){k.coins++;k.boost=Math.max(k.boost,.12);if(io(k))A.sfx('coin')}break}}
 for(const h of [...haz]){if(h.life<=0)continue;passo(h,dt);if(!h.r||h.life<=0)continue;
  // un oggetto tenuto dietro para i colpi che arrivano
  if(h.type=='panzerotto'||h.type=='cozza')for(const k of K)if(k.mio&&k.hold&&k!=h.own&&Math.hypot(k.x-Math.sin(k.h)*3-h.x,k.z-Math.cos(k.h)*3-h.z)<2.2){k.hold=false;if(--k.usi<=0){k.item=k.item2;k.item2=null;k.usi=k.item?(/3$/.test(k.item)?3:1):0}evento({t:'via',id:h.id,v:k.n});dice(k,'Parato');h.life=0;break}
  if(h.life<=0)continue;
  if(h.type!='pizza'&&h.type!='acqua'&&h.type!='botti')for(const q of haz)if(q!=h&&q.life>0&&(q.type=='acqua'||q.type=='cozza'||q.type=='panzerotto')&&Math.hypot(q.x-h.x,q.z-h.z)<1.8){h.life=q.life=0;tolti.add(h.id);tolti.add(q.id)}
  for(const k of K){if(!k.mio||(k==h.own&&(h.type=='panzerotto'||h.arm>0))||k.y>1.8||k.done)continue;if(Math.hypot(k.x-h.x,k.z-h.z)>h.r)continue;
   if(h.type=='pizza'){if(k!=h.own&&k.star<=0&&k.ape<=0){if(k.slow<=0)dice(k,'Che puzza di cipolla');k.slow=Math.max(k.slow,.8)}continue}
   if(k.inv>0&&h.type=='acqua')continue;
   if(h.type!='botti')colpo(k,{acqua:"Scivolato sull'acqua",panzerotto:'Panzerotto bollente in faccia',cozza:'Preso da una cozza'}[h.type],h.type=='panzerotto');evento({t:'via',id:h.id,v:k.n});h.life=0;break}}
 haz=haz.filter(h=>h.life>0||(scene.remove(h.g),h.g.traverse(o=>{if(o.isMesh&&!o.geometry.userData.c)o.geometry.dispose()}),false));
 order=rank();if(tolti.size>400)tolti=new Set([...tolti].slice(-150));istante(dt)}

/* ---------- disegno ---------- */
const cp=V(0,8,-20),ct=V(0,0,0),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,dum=new T.Object3D();let camH=0;
const CV=new WeakMap();
function draw(dt){modelli(dt);const W=innerWidth,Hh=innerHeight;
 if(scr()&&K.length==10&&state!='menu'){const io0=me,l=K.filter(k=>k.u),n=Math.max(1,l.length);if(time<-4.2&&gelo===null&&state!='race'){rend.setScissorTest(false);rend.setViewport(0,0,W,Hh);inquadra(l[0]||me,dt,W,Hh);riquadri([]);return}
  const c=n==1?1:n<=4?2:n<=6?3:n<=9?3:4,rr=Math.ceil(n/c),w=W/c,h=Hh/rr;rend.setScissorTest(true);(l.length?l:[me]).forEach((k,i)=>{const x=(i%c)*w,y=Hh-(Math.floor(i/c)+1)*h;rend.setViewport(x,y,w-2,h-2);rend.setScissor(x,y,w-2,h-2);me=k;inquadra(k,i?0:dt,w,h)});me=l.length?l[0]:io0;rend.setScissorTest(false);riquadri(l,c,rr);return}
 rend.setScissorTest(false);rend.setViewport(0,0,W,Hh);inquadra(me,dt,W,Hh)}
function modelli(dt){
 const tt=performance.now()/1000;for(const k of K){const g=k.g,b=g.body;scia(k,dt);g.position.set(k.x,k.y,k.z);g.shadow.position.y=.1-k.y;const bo=Math.min(1,k.v/25),pi=k.small>0?.55:1;g.scale.setScalar(g.scale.x+(pi-g.scale.x)*Math.min(1,dt*8));b.scale.y=1+Math.sin(tt*31+k.n)*.012*bo+(k.boost>0?-.06:0)+(k.dance>0?Math.sin(time*12)*.12:0);b.rotation.x=Math.sin(tt*23+k.n*2)*.008*bo-(k.boost>0?.09:0);g.rotation.y=k.h;
  const dr=k.drift||(k.mio&&k.fd)||0,ch=k.drift?k.charge:k.fc||0;b.rotation.y+=((k.spin>0?0:-dr*(.36+.2*k.steer*dr))-b.rotation.y)*Math.min(1,dt*10);if(k.spin>0)b.rotation.y=k.spin/1.15*Math.PI*4;if(k.dance>0)b.rotation.y=Math.sin(time*10+k.n)*.9;if(k.acro&&k.y>0)b.rotation.y=k.y*2.4;
  b.rotation.z=k.steer*.1;b.position.y=k.dance>0?Math.abs(Math.sin(time*12))*.6:0;b.visible=!(k.ape>0);g.apeM.visible=k.ape>0;
  g.flame.visible=k.boost>0;g.flame.scale.set(1,.7+R()*.7,1);const lv=livello(ch);g.spark.forEach(s=>{s.visible=!!dr&&ch>.15;s.material.color.set(['#777a80','#2f8dff','#ff8a1a','#ff3fb4'][lv+1]);s.rotation.set(R()*6,R()*6,0);s.scale.setScalar(lv<0?.35+R()*.3:.8+R()*.8+lv*.35)});
  if(k.star>0||g.luc){g.luc=k.star>0;g.body.traverse(o=>{if(o.isMesh&&o.material.emissiveMap)o.material.emissiveIntensity=k.star>0?.9+Math.sin(tt*22)*.6:.3})}
  const hi=k.hold&&k.item&&ICONE[k.item];g.hold.visible=!!hi;if(hi&&g.hold.nm!=k.item){g.hold.nm=k.item;g.hold.material.map=icona(k.item);g.hold.material.needsUpdate=true}
  g.guard.visible=k.shield>0;if(k.shield>0){const a=tt*3.2;g.guard.position.set(Math.sin(a)*2.7,0,Math.cos(a)*2.7);g.guard.rotation.y=a}}
 for(const c of cars)if(c.e!==undefined){c.g.position.set(c.x,0,c.z);c.g.rotation.y=Math.atan2(-c.tx,-c.tz);c.g.scale.setScalar(c.e)}
 for(const b of boxes){b.m.visible=b.t<=0;b.m.rotation.y+=dt*1.6;b.m.rotation.x=.3}
 lungo.forEach((m,i)=>{dum.position.set(m.x,m.t>0?-5:1.1,m.z);dum.rotation.set(0,tt*3+i,0);dum.updateMatrix();monM.setMatrixAt(i,dum.matrix)});monM.instanceMatrix.needsUpdate=true;
 vento(dt)}
function inquadra(k0,dt,W,Hh){const tt=performance.now()/1000;let cv=CV.get(k0);if(!cv){cv={h:k0.h,f:68};CV.set(k0,cv)}let camH=cv.h,fov=cv.f;const dr=scr()?1/60*(K.filter(k=>k.u).length?1:1):dt;if(!dt)dt=dr;cam.aspect=W/Hh;
 const giro=(state=='count'||state=='attesa')&&time<-4.2&&gelo===null;
 bigP.position.set(cam.position.x*.5-60+Math.sin(tt*.05)*160,150+Math.sin(tt*.4)*8,-330);bigP.rotation.set(.9,tt*.25,.3);
 if(giro){ripresaPista();fov=58}
 else if(state=='menu'){const a=tt*.35,k=me;const w=cam.aspect<1?9.5:6.4;cam.position.set(k.x+Math.sin(a)*w,2.9,k.z+Math.cos(a)*w);cam.lookAt(k.x,1.7,k.z);fov=60}
 else{const k=me,back=k.done?9:7.6;camH+=wrap((k.drift?k.vh:k.h)-camH)*Math.min(1,dt*(k.spin>0?1:6.5));if(k.done)camH+=dt*.8;const tx=k.x-Math.sin(camH)*back,tz=k.z-Math.cos(camH)*back;cp.set(tx,k.y*.6+3.9,tz);ct.set(k.x+Math.sin(camH)*5,k.y*.7+1.7,k.z+Math.cos(camH)*5);cam.position.copy(cp);if(shake>0){shake=Math.max(0,shake-dt*2);if(!calm){cam.position.x+=(R()-.5)*shake*.8;cam.position.y+=(R()-.5)*shake*.8}}cam.lookAt(ct);
  fov+=((68+((k.boost>0||k.ape>0)&&!calm?13:0)+(cam.aspect<1?14:0))-fov)*Math.min(1,dt*5)}
 cv.h=camH;cv.f=fov;if(state=='menu')cam.setViewOffset(W,Hh,W>Hh?W*.17:0,W>Hh?-Hh*.02:Hh*.14,W,Hh);else cam.clearViewOffset();cam.fov=fov;cam.updateProjectionMatrix();sky.position.copy(cam.position);luna.position.set(cam.position.x+90,175,cam.position.z-560);teste.color.set(Math.sin(tt*2.3)>.93&&R()<.4?'#5a431f':'#ffbe5c');
 {const vx=Math.sin(me.vh||0)*me.v*dt,vz=Math.cos(me.vh||0)*me.v*dt;for(let i=0;i<NP;i++){const j=i*6;let y=rp[j+1]-34*dt;if(y<-3)y+=26;rp[j+1]=y;let x=rp[j]-vx,z=rp[j+2]-vz;if(x>30)x-=60;if(x<-30)x+=60;if(z>30)z-=60;if(z<-30)z+=60;rp[j]=x;rp[j+2]=z;rp[j+3]=x+.1;rp[j+4]=y+1.1;rp[j+5]=z}rg.attributes.position.needsUpdate=true;pioggia.position.set(cam.position.x,0,cam.position.z)}
 for(const c of corvi){const a=tt*.25+c.k*.7;c.position.set(cam.position.x*.7+Math.sin(a)*(40+c.k*5),24+c.k*2+Math.sin(tt+c.k)*2,cam.position.z-60+Math.cos(a)*(30+c.k*4));c.rotation.y=a+1.57;const f=Math.sin(tt*7+c.k)*.6;c.children[0].rotation.z=-f;c.children[1].rotation.z=f}
 faro.position.set(me.x-Math.sin(me.h),3.2,me.z-Math.cos(me.h));faro.target.position.set(me.x+Math.sin(me.h)*22,0,me.z+Math.cos(me.h)*22);
 for(const k of K){k.g.tag.visible=state!='menu'&&k!=me&&Math.hypot(k.x-cam.position.x,k.z-cam.position.z)>12&&dist(k,me)<(k.u?130:70);k.g.visible=k==me||state!='menu'&&Math.hypot(k.x-cam.position.x,k.z-cam.position.z)>3.4}
 $('titolo').hidden=!giro||time<-9.4;if(lampo>0)lampo-=dt;moonL.intensity=lampo>0?7:.9;rend.render(scene,cam)}
// tre riprese della pista prima del via
const RIP=[[()=>L-70,70,9,-9,()=>P.n],[()=>L*.4,130,13,10,()=>ZONE.filter(z=>z[0]<=L*.4+40).pop()[1]],[()=>sF-60,105,10,-6,()=>P.cart[0]+', contromano']];
function ripresaPista(){const u=cl((time+9.4)/5.2,0,.9999)*3,i=Math.floor(u),q=u-i,r=RIP[i],s=r[0]()+r[1]*q,a=i==2&&q>.45?C.at((q-.45)*150):M.at(s),b=i==2&&q>.45?C.at((q-.45)*150+30):M.at(s+34),ty=r[2]*(1-.35*q);cam.position.set(a.x-a.tz*r[3]*(1-q*.6),ty,a.z+a.tx*r[3]*(1-q*.6));cam.lookAt(b.x,1.5,b.z);const tt=r[4]();if($('titolo').textContent!=tt)$('titolo').textContent=tt}
// scia: nastri dietro chi ha il turbo, righe d'aria a chi sta nella scia di un altro
const NS=16;function scia(k,dt){let t=k.g.nastro;if(!t){const g=new T.BufferGeometry(),ix=[];g.setAttribute('position',new T.BufferAttribute(new Float32Array(NS*12),3));for(let q=0;q<2;q++)for(let i=0;i<NS-1;i++){const a=q*NS*2+i*2;ix.push(a,a+1,a+2,a+2,a+1,a+3)}g.setIndex(ix);t=k.g.nastro=new T.Mesh(g,new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,fog:false}));t.frustumCulled=false;t.st=[];scene.add(t)}
 const lv=livello(k.drift?k.charge:0),on=k.g.visible!==false&&K.length>1&&(k.boost>0||k.star>0||k.ape>0||lv>=0),m=t.material;m.opacity+=((on?.5:0)-m.opacity)*Math.min(1,dt*7);t.visible=m.opacity>.02&&K.length>1;if(!t.visible){t.st.length=0;return}m.color.set(k.star>0?'#ffcf33':k.boost>0||k.ape>0?'#ff7a2a':['#2f8dff','#ff8a1a','#ff3fb4'][Math.max(0,lv)]);
 const bx=k.x-Math.sin(k.h)*1.7,bz=k.z-Math.cos(k.h)*1.7;t.st.unshift([bx,bz,Math.cos(k.h),-Math.sin(k.h),k.y]);t.st.length=Math.min(t.st.length,NS);const p=t.geometry.attributes.position.array;for(let q=0;q<2;q++)for(let i=0;i<NS;i++){const a=t.st[Math.min(i,t.st.length-1)],w=.24*(1-i/NS),o=(q?1:-1)*.75,j=(q*NS*2+i*2)*3;p[j]=a[0]+a[2]*(o-w);p[j+1]=a[4]+.32;p[j+2]=a[1]+a[3]*(o-w);p[j+3]=a[0]+a[2]*(o+w);p[j+4]=a[4]+.32;p[j+5]=a[1]+a[3]*(o+w)}t.geometry.attributes.position.needsUpdate=true}
const NV=26,vp=new Float32Array(NV*6),vq=Array.from({length:NV},()=>[(R()-.5)*7,.4+R()*3,R()*14-4]),vg=new T.BufferGeometry();vg.setAttribute('position',new T.BufferAttribute(vp,3));const aria=new T.LineSegments(vg,new T.LineBasicMaterial({color:'#dfe6f2',transparent:true,opacity:0,fog:false}));aria.frustumCulled=false;scene.add(aria);
function vento(dt){const k=scr()?K.filter(k=>k.u).sort((a,b)=>b.scia-a.scia)[0]||me:me,o=aria.material;o.opacity+=((k.scia>.2?.25+k.scia*.4:0)-o.opacity)*Math.min(1,dt*8);aria.visible=o.opacity>.02;if(!aria.visible)return;const s=Math.sin(k.h),c=Math.cos(k.h);vq.forEach((q,i)=>{q[2]-=dt*46;if(q[2]<-5){q[2]+=15;q[0]=(R()-.5)*7}const j=i*6;for(const[e,z]of[[0,q[2]],[3,q[2]+2.6]]){vp[j+e]=k.x+c*q[0]+s*z;vp[j+e+1]=q[1];vp[j+e+2]=k.z-s*q[0]+c*z}});vg.attributes.position.needsUpdate=true}
let rqF='';function riquadri(l,c,rr){const f=l.map(k=>k.n).join()+c;if(f!=rqF){rqF=f;$('viste').replaceChildren(...l.map((k,i)=>{const d=document.createElement('div');d.className='rq';d.style.cssText=`left:${(i%c)*100/c}%;top:${Math.floor(i/c)*100/rr}%;width:${100/c}%;height:${100/rr}%`;d.innerHTML='<svg class="inkq" viewBox="0 0 100 60" preserveAspectRatio="none"></svg><b></b><i></i><em></em><s></s><u></u>';d.children[0].innerHTML=$('ink').innerHTML;d.children[2].textContent=k.nome;return d}))}
 l.forEach((k,i)=>{const d=$('viste').children[i];if(!d)return;d.children[0].style.opacity=k.ink>0?Math.min(.95,k.ink):0;const p=posOf(k)+'°';if(d.children[1].textContent!=p)d.children[1].textContent=p;d.children[3].textContent=k.done?fmt(k.done):`Giro ${cl(k.lap,1,P.giri)}/${P.giri}   ${k.coins} €`;const it=(k.itemT>.3?OGG[Math.floor(performance.now()/70)%OGG.length]:k.item)||'';if(d.it!=it){d.it=it;d.children[4].innerHTML=ICONE[it]||''}k.avT=(k.avT||0)-1/60;const a=k.avT>0?k.av:'';if(d.children[5].textContent!=a)d.children[5].textContent=a})}
const fmt=t=>`${Math.floor(t/60)}:${(t%60).toFixed(2).padStart(5,'0')}`;
const MP={k:1,x:0,z:0},mx=$('map').getContext('2d'),mp=(x,z,k=1)=>[(120+(x-MP.x)*MP.k)*k,(120+(z-MP.z)*MP.k)*k];
function disegnaMappa(c,k){c.lineJoin=c.lineCap='round';for(const[w,s,cc]of[[15,'#000','#000'],[8,'#d8d6cc','#e01b28']])for(const p of[C,M]){c.beginPath();p.q.forEach(o=>c.lineTo(...mp(o.x,o.z,k)));if(p.closed)c.closePath();c.lineWidth=w*k*(p==C?.75:1);c.strokeStyle=p==C?cc:s;c.stroke()}
 for(let i=0;i<9;i++){const a=M.at((i+.5)*L/9),[x,y]=mp(a.x,a.z,k),d=5*k;c.save();c.translate(x,y);c.rotate(Math.atan2(a.tz,a.tx));c.fillStyle='#000';c.beginPath();c.moveTo(d*.8,0);c.lineTo(-d*.6,-d*.7);c.lineTo(-d*.6,d*.7);c.fill();c.restore()}
 const[x,y]=mp(0,0,k);c.fillStyle='#e01b28';c.fillRect(x-2*k,y-9*k,4*k,18*k)}
const mapBg=document.createElement('canvas');mapBg.width=mapBg.height=240;let ZONE=[[0,'']];
function mappaPista(){let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const p of[M,C])for(const o of p.q){a=Math.min(a,o.x);b=Math.max(b,o.x);c=Math.min(c,o.z);d=Math.max(d,o.z)}MP.k=212/Math.max(b-a,d-c);MP.x=(a+b)/2;MP.z=(c+d)/2;const g=mapBg.getContext('2d');g.clearRect(0,0,240,240);disegnaMappa(g,1);
 const G=$('bigmap').getContext('2d'),fatt=[];G.clearRect(0,0,624,624);disegnaMappa(G,2.6);G.font='700 24px "Barlow Condensed",Arial';G.lineWidth=7;G.strokeStyle='#000';ZONE=P.vie.map(([q,n])=>[q?nm(...q):0,n]);const lab=(t,x,z,col)=>{const[u,v0]=mp(x,z,2.6),w=G.measureText(t).width;let v=v0;for(const f of fatt)if(Math.abs(f[1]-v)<25&&Math.abs(f[0]-u)<(w+f[2])/2+8)v=f[1]+26;fatt.push([u,v,w]);const X=cl(u,w/2+6,618-w/2);G.textAlign='center';G.fillStyle=col;G.strokeText(t,X,v+7);G.fillText(t,X,v+7)};
 const visti=new Set();P.vie.forEach(([q,n],i)=>{if(visti.has(n))return;visti.add(n);const s=ZONE[i][0],e=(ZONE[i+1]?.[0]??L),a=M.at((s+e)/2);lab(n,a.x,a.z,'#fff')});const h=C.at(C.L/2);lab('Contromano',h.x,h.z,'#ff4450');
 $('cT').textContent=P.n;$('cB').textContent=P.cart[0]}
let zn='',male=0;
function zona(){if(state!='race'||!me.loc)return;const z=me.loc.p==C?P.cart[0]+', contromano':ZONE.filter(z=>z[0]<=me.s).pop()[1];if(z!=zn){zn=z;$('zona').textContent=z;$('zona').classList.toggle('rosso',me.loc.p==C)}const d=Math.sin(me.h)*me.loc.tx+Math.cos(me.h)*me.loc.tz;male=d<-.35&&me.spin<=0?male+.1:0;if(male>.8){msg('INDIETRO NO',.4)}}

let hudT=0,lastItem='x',lastItem2='x',lastPos=0;
function hud(dt){for(const[o,i]of[[toast,'toast'],[msg,'msg']])if(o.t>0&&(o.t-=dt)<=0)$(i).textContent='';if(splatT>0&&(splatT-=dt)<=0)$('splat').style.opacity=0;
 const ro=me.itemT>.3,it=ro?OGG[Math.floor(performance.now()/70)%OGG.length]:me.item||'';if(it!=lastItem){lastItem=it;$('slot').innerHTML=$('bItem').innerHTML=ICONE[it]||'';if(it&&!ro&&!spett)toast(OGGETTI[it].t)}if(me.item2!=lastItem2){lastItem2=me.item2;$('slot2').innerHTML=ICONE[me.item2]||''}
 $('ink').style.opacity=me.ink>0?Math.min(.96,me.ink):0;
 if((hudT-=dt)>0)return;hudT=.1;const p=Math.max(1,posOf(me));if(p>lastPos&&lastPos>0&&time>5&&!me.done&&!spett&&K.some(k=>k!=me&&posOf(k)<p&&dist(k,me)<16))A.voce('sorpasso',.95,8);if(p!=lastPos){lastPos=p;$('pos').innerHTML=p+'<small>°</small>'}
 $('lap').innerHTML=`Giro ${cl(me.lap,1,P.giri)}/${P.giri}<span>${fmt(Math.max(0,me.done||time))}</span>`;$('mon').textContent=me.coins+' €'+(me.usi>1?`   x${me.usi}`:'');
 mx.clearRect(0,0,240,240);mx.drawImage(mapBg,0,0);for(const k of K)if(k!=me){mx.beginPath();mx.arc(...mp(k.x,k.z),k.u?7:5,0,7);mx.fillStyle=k.u?'#fff':'#8c8f96';mx.fill();mx.lineWidth=2;mx.strokeStyle='#000';mx.stroke()}
 mx.save();mx.translate(...mp(me.x,me.z));mx.rotate(Math.PI-me.h);mx.beginPath();mx.moveTo(0,-15);mx.lineTo(11,11);mx.lineTo(0,5);mx.lineTo(-11,11);mx.closePath();mx.fillStyle='#e01b28';mx.fill();mx.lineWidth=3;mx.strokeStyle='#fff';mx.stroke();mx.restore();zona();
 $('rete').textContent=net?(connesso()?'':'Collegamento perso, riprovo…'):'';
 A.engine(state=='race'||state=='count'?Math.abs(me.v):-1);{const f=M.at(0);A.folla(cl(1-Math.hypot(me.x-f.x,me.z-f.z)/110,0,1)*.75+(me.done?.3:0))}}

/* ---------- arbitro e torneo ---------- */
const sonoArbitro=()=>!net||net.arb;
const cambia=p=>{S={...S,...p,ver:S.ver+1};conserva();if(net){net.arch=1}applicaS()};
function conserva(){salva({torneo:S&&S.fase!='lobby'||net?{S,pid:mioId,on:!!net,cod:S.code,sch:net?.schermo?1:0}:null})}
function impacca(k){const o=[k.n];for(const f of PK){const v=k[f]||0;o.push(Math.round(v*(f=='h'||f=='vh'||f=='steer'?1000:f=='done'?1000:100))/(f=='h'||f=='vh'||f=='steer'||f=='done'?1000:100))}o.push(k.item?OGG.indexOf(k.item):-1,k.item2?OGG.indexOf(k.item2):-1,k.hold?1:0,k.usi);return o}
function spacca(a,k){if(!Array.isArray(a)||a.length!=PK.length+5||!a.every(nTol))return false;const o={};PK.forEach((f,i)=>o[f]=a[i+1]);if(Math.abs(o.x)>2000||Math.abs(o.z)>2000||Math.abs(o.v)>120)return false;const j=PK.length+1;o.item=OGG[a[j]]||null;o.item2=OGG[a[j+1]]||null;o.hold=!!a[j+2];o.usi=cl(a[j+3]|0,0,3);return o}
function ricevi(k,a,duro){const o=spacca(a,k);if(!o)return;const r={x:o.x,z:o.z,y:o.y,h:o.h,vh:o.vh,v:o.v,prog:o.prog,t:performance.now()};if(duro)Object.assign(k,o),k.s=mod(k.prog,L),k.loc=null,k.vy=0;else{const{x,z,y,h,vh,prog,...al}=o;Object.assign(k,al);if(!k.r)Object.assign(k,{x,z,y,h,vh,prog})}k.r=r}
let snapT=0,fineT=0;
function istante(dt){if(spett&&!scr()&&(!me||me.done)){const l=order.find(k=>!k.done);if(l)me=l}
 if((snapT-=dt)<0){snapT=2;if(sonoArbitro()&&state=='race'&&S.fase=='gara')salva({scatto:{tid:S.tid,rid:S.rid,t:+time.toFixed(2),k:K.map(impacca)}})}
 if(!sonoArbitro()||S.fase!='gara'||time<5)return;
 const um=K.filter(k=>k.u&&(!net||presente(k.pid))),fatti=um.filter(k=>k.done),primo=Math.min(...K.filter(k=>k.u&&k.done).map(k=>k.done)),tutti=um.length?fatti.length==um.length:false;
 if((tutti&&time>Math.max(...fatti.map(k=>k.done))+3.2)||(primo<1e9&&time>primo+45)||time>600)chiudiGara()}
function chiudiGara(){const r=rank().map(k=>k.n),N={...S,pil:S.pil.map(p=>({...p}))};assegna(N,r);cambia({pil:N.pil,ris:r,fase:'punti',tp:T0()})}
let fatta='';
function applicaS(){ // porta la schermata dove dice il torneo
 if(!S)return;if(scr()&&!net?.schermo){padVista();return}CC=CILINDRATE[S.cc]||CILINDRATE[1];
 if(S.fase=='lobby'){if(state!='menu'){A.music(false);A.engine(-1);state='menu';show();scegli(sel)}disegnaStanza();return}
 const kid=S.tid+S.rid;if((S.fase=='carica'||S.fase=='gara')&&fatta!=kid){fatta=kid;prepara(kid);return}
 if(S.fase=='gara'&&S.t0&&(state=='attesa'||state=='race'||state=='count'))parti();
 if((S.fase=='punti'||S.fase=='fine')&&mostrati!=S.fase+kid){mostrati=S.fase+kid;fatta=kid;punti()}}
// questo dispositivo fa da joystick per lo schermo
function padVista(){if(S.fase=='lobby'){if(state!='menu'){state='menu';A.engine(-1);show();$('online').hidden=false;scegli(sel)}disegnaStanza();return}pronto=S.rid;if(state!='pad'){state='pad';$('online').hidden=true;$('end').hidden=true;tPausa=0;show()}}
let padF='',padC=0;function padHud(a){const b=Array.isArray(a)&&a.find(v=>Array.isArray(v)&&v[0]==S.pil.findIndex(p=>p.id==mioId)),f=JSON.stringify([b,S.fase,S.gara,net.senza?1:0]);if(f==padF)return;padF=f;const it=b?OGG[b[3]]||'':'';$('slot').innerHTML=$('bItem').innerHTML=ICONE[it]||'';$('slot2').innerHTML=ICONE[OGG[b?.[5]]]||'';$('pos').innerHTML=b?(b[1]|0)+'<small>°</small>':'';$('lap').textContent=b?`Giro ${cl(b[2]|0,1,P.giri)}/${P.giri}`:'';$('mon').textContent=b?`${b[6]|0} €${b[4]>1?'   x'+(b[4]|0):''}`:'';
 $('padT').textContent=net.senza?'Lo schermo si è scollegato, aspetto che torni…':!b&&S.pil.length&&!S.pil.some(p=>p.id==mioId)?'Entri alla prossima gara':S.fase=='punti'?'Guarda i punti sullo schermo':S.fase=='fine'?'Torneo finito':b?.[7]?'Preso!':it?OGGETTI[it].t:'Guarda lo schermo grande';if(b?.[7]&&!padC)try{navigator.vibrate?.(180)}catch{}padC=b?.[7]}
let mostrati='',pronto=0,tPausa=0;
async function prepara(kid){state='carico';menuMsg('Arrivano…');A.music(false);A.engine(-1);$('online').hidden=true;$('end').hidden=true;show();caric++;let q=0;const gs=await Promise.all(S.pil.map(p=>kart(p.c).then(g=>{menuMsg(`Arrivano ${++q}/10`);return g})));if(fatta!=kid||!S)return;mondo(PISTE[S.ps?.[S.gara]]?S.ps[S.gara]:0);menuMsg('');
 for(const k of K)k.g.visible=false;pulisciHaz();tolti.clear();ev=[];boxes.forEach(b=>b.t=0);lungo.forEach(b=>b.t=0);const po=S.ord.length?S.ord:S.pil.map((_,i)=>i);K=S.pil.map((p,i)=>creaKart(i,po.indexOf(i),gs[i],p));K.forEach(k=>k.g.visible=true);
 const mk=K.find(k=>k.pid==mioId);spett=!mk;me=mk||(scr()&&K.find(k=>k.u))||K[0];order=rank();time=-12;lastCount=9;splatT=0;snapT=2;hudT=0;zn='';male=0;lastItem=lastItem2='x';for(const i of['msg','toast','zona'])$(i).textContent='';$('splat').style.opacity=0;state='attesa';pronto=S.rid;proprieta(true);show();document.activeElement?.blur?.();
 const sc=prof.scatto;if(S.fase=='gara'){if(sc&&sc.tid==S.tid&&sc.rid==S.rid&&sonoArbitro()&&ripresa){sc.k.forEach((a,i)=>K[i]&&ricevi(K[i],a,true));time=sc.t;ripresa=false;S={...S,t0:T0()-time*1000+3500,ver:S.ver+1};gelo=time;geloT=3;msg('Si riprende',2.5);parti()}else if(sonoArbitro()){ripresa=false;S={...S,t0:T0()+12000,ver:S.ver+1};parti()}else{ // rientro a gara in corso
   for(const k of K)k.mio=false;net.rientro=performance.now();net.accolto=false;parti()}}
 else{ripresa=false;if(!net)cambia({fase:'gara',t0:T0()+12000})}}
let ripresa=false,gelo=null,geloT=0;
function parti(){if(state=='attesa'){state=time<0||gelo!==null?'count':'race';if(conOra()){const t=(T0()-S.t0)/1000;if(gelo===null)time=Math.max(-12,t)}if(time>=0&&gelo===null){A.music(true);state='race'}show()}}
function fineMia(){const p=rank().indexOf(me)+1;prof.stat.gare++;if(p==1)prof.stat.vittorie++;salva(prof);msg(p==1?'DADA':p<4?'SBU':'NE SOUFFRE',2.8);A.say(pick(me.p.t))}
const riga=(...t)=>{const l=document.createElement('li');t.forEach(x=>{const s=document.createElement('span');s.textContent=x;l.append(s)});return l};
function pannello(tit,righe,bot,sotto=''){$('endT').textContent=tit;$('rank').replaceChildren(...righe);$('endS').textContent=sotto;$('endB').replaceChildren(...bot.map(([t,f,c])=>{const b=document.createElement('button');b.className='go'+(c?' '+c:'');b.textContent=t;b.onclick=f;return b}));$('end').hidden=false}
function punti(){state='end';A.music(false);A.engine(-1);A.folla(.9);const cl0=classifica(S),i0=S.pil.findIndex(p=>p.id==mioId),fin=S.fase=='fine',p=S.ris.indexOf(i0)+1;
 const righe=cl0.map((i,q)=>{const x=S.pil[i],r=S.ris.indexOf(i),l=riga(q+1+'°',x.n,fin||r<0?'':'+'+PUNTI[r],x.pt+' pt');if(i==i0)l.className='me';else if(x.u)l.className='um';return l});
 if(fin){const q=cl0.indexOf(i0)+1;if(S.gare>1&&q&&!prof['f'+S.tid]){prof.stat.tornei++;if(q==1)prof.stat.coppe++;salva(prof)}salva({scatto:null,torneo:net?dati().torneo:null})}
 const tit=fin?(S.gare>1?`Coppa a ${S.pil[cl0[0]].n}`:p?`${p}° posto`:'Fine'):`${PISTE[S.ps[S.gara]]?.n||''}, gara ${S.gara+1} di ${S.gare}`+(p?`: ${p}°`:'');
 const b=[];if(fin){if(sonoArbitro())b.push([net?'Nuovo torneo':'Ancora',()=>net?riapri():avviaSolo(S.gare,S.cc,S.ps)])}else if(sonoArbitro())b.push(['Prossima gara',prossima]);b.push([net?'Esci dalla stanza':'Menu',net?lasciaStanza:alMenu,'sec']);
 pannello(tit,righe,b,fin?'':S.gara+1<S.gare?'Prossima: '+PISTE[S.ps[S.gara+1]].n:'');show()}
function prossima(){if(!sonoArbitro()||S.fase!='punti')return;if(S.gara+1>=S.gare)return cambia({fase:'fine'});const N={...S,gara:S.gara+1};N.pil=net?iscrivi(S,umani(),NOMI):S.pil;N.ord=griglia(N);cambia({gara:N.gara,pil:N.pil,ord:N.ord,ris:[],rid:S.rid+1,fase:'carica',t0:0,tp:T0()})}
const NOMI=PILOTI.map(p=>p.n);
const cop=()=>COPPE[+$('coppa').value]||COPPE[0];
function avviaSolo(gare,cc,ps){ps??=gare==1?[+$('pista').value]:[...cop().p];gare=ps.length;if(state=='carico')return;net=null;mioId=prof.pid;schermo();const N=nuovo('SOLO',{gare,cc,ps});N.pil=iscrivi(N,[{id:mioId,n:mioNome(),c:sel}],NOMI);N.ord=griglia(N);N.rid=1;N.fase='carica';S=N;mostrati='';ripresa=false;conserva();applicaS()}
function alMenu(){A.folla(0);fatta='';mostrati='';S=null;net=null;A.music(false);A.engine(-1);state='menu';spett=false;$('end').hidden=true;show();scegli(sel);continuaBtn()}
function schermo(){A.start();if(muted)A.mute(true);if(touch&&!document.fullscreenElement)document.documentElement.requestFullscreen?.().then(()=>screen.orientation?.lock?.('landscape').catch(()=>{})).catch(()=>{})}
function continuaBtn(){const t=prof.torneo,b=$('cont');b.hidden=!t||!!net;if(t)b.textContent=t.on?`Rientra in stanza ${t.cod}`:`Riprendi gara ${t.S.gara+1} di ${t.S.gare}`}
function continua(){const t=prof.torneo;if(!t)return;schermo();if(t.on){entraStanza(t.cod);return}const X=pulisci(t.S,PILOTI.length);if(!X){salva({torneo:null,scatto:null});continuaBtn();return}net=null;mioId=t.pid;S=X;ripresa=true;fatta=mostrati='';if(S.fase=='carica')S.fase='carica';applicaS()}
/* ---------- online ---------- */
const mioNome=()=>nome($('nick').value)||PILOTI[sel].n;
const TAB=(()=>{const n=Math.random().toString(36).slice(2,8);try{return sessionStorage.dadaTab??=n}catch{return n}})();
let viste=new Map(); // peer -> {q,t}
function gente(){const ora=performance.now(),l=[];for(const p of vicini()){const q=p.presence||{};let v=viste.get(p.peer);if(!v){v={q:q.q,t:p.sameTab?ora:q.q===undefined?-1e9:ora,ev:null};viste.set(p.peer,v)}if(q.q!==v.q){v.q=q.q;v.t=ora}l.push({peer:p.peer,io:p.sameTab,id:p.sameTab?mioId:typeof q.id=='string'?q.id.slice(0,16):null,n:nome(q.n)||'Senza nome',c:Number.isInteger(q.c)&&q.c>=0&&q.c<PILOTI.length?q.c:0,vivo:p.sameTab||ora-v.t<4000,via:!p.sameTab&&!!q.aw||p.sameTab&&document.hidden,pad:p.sameTab?!!(scr()||net?.offerta?.scr)&&!net?.schermo:!!q.pad,sch:p.sameTab?!!net?.schermo:!!q.sch,H:p.sameTab?(net?.arb?S.term:0):Number.isInteger(q.H)?q.H:0,d:q,v})}return l}
let ge=[];const presente=id=>ge.some(p=>p.id==id&&p.vivo&&!p.via&&(scr()||p.io?net?.accolto!==false:(p.d.gid==S.rid||time<6)));
const umani=()=>ge.filter(p=>p.vivo&&p.id&&!(p.io&&net?.schermo)&&!p.sch).sort((a,b)=>a.peer<b.peer?-1:1).filter((p,i,a)=>a.findIndex(q=>q.id==p.id)==i).map(p=>({id:p.id,n:p.n,c:p.c}));
async function entraStanza(code,mia){if(!/^[A-Z]{4}$/.test(code)){menuNet('Il codice ha 4 lettere');return}if(RETE.stato!='ok'){menuNet(testoRete());$('online').hidden=false;return}menuNet('Entro…');$('online').hidden=false;mioId=prof.pid;try{sessionStorage.dadaIn=code}catch{}
 await entra(code);if(RETE.code!=code)return;viste.clear();net={schermo:!!(mia?.scr),arb:false,off:0,camp:[],da:performance.now(),code,mia,accolto:true,offerta:null,t:0};S=mia||null;fatta=mostrati='';
 if(!mia){const t=prof.torneo;if(t?.on&&t.cod==code){net.offerta=pulisci(t.S,PILOTI.length);if(t.pid)mioId=t.pid;if(t.sch)net.schermo=true}ripesca(code).then(x=>{const y=x&&pulisci(x,PILOTI.length);if(net?.code==code&&y&&(!net.offerta||y.tid==net.offerta.tid&&piuNuovo(y,net.offerta)))net.offerta=y})}
 else{net.arb=true;conserva()}
 menuNet('');disegnaStanza();passoRete()}
function creaStanza(sc){schermo();const c=codice(),N=nuovo(c,{gare:cop().p.length,ps:[...cop().p],cc:+$('cc').value,scr:sc===true});entraStanza(c,N)}
async function lasciaStanza(){try{delete sessionStorage.dadaIn}catch{}if(net?.arb)pubblica({H:null,S:null,aw:1});vetrina(null);const e=esci();net=null;salva({torneo:null,scatto:null});alMenu();disegnaStanza();await e}
function riapri(){if(!net?.arb)return;const N=nuovo(S.code,{gare:S.gare,cc:S.cc,scr:S.scr,ps:S.ps});N.term=S.term;N.ver=S.ver;S=N;$('end').hidden=true;fatta=mostrati='';cambia({})}
function avviaOnline(){if(!net?.arb||S.fase!='lobby')return;if(scr()&&!umani().length){menuNet('Collega almeno un telefono');return}menuNet('');const N={...S,cc:+$('cc').value,pil:[],gara:0,ps:[...cop().p],gare:cop().p.length};N.pil=iscrivi(N,umani(),NOMI);N.ord=griglia(N);cambia({cc:N.cc,ps:N.ps,gare:N.gare,pil:N.pil,ord:N.ord,gara:0,ris:[],rid:S.rid+1,fase:'carica',t0:0,tp:T0()})}
function proprieta(forza){if(!net||scr()){for(const k of K)k.mio=true;return}for(const k of K){let m;if(k.pid==mioId&&!spett)m=net.accolto&&!document.hidden;else m=net.arb&&!(k.u&&presente(k.pid));if(forza&&S.fase=='carica')m=k.pid==mioId?true:net.arb&&!k.u;if(m&&!k.mio&&k.r){k.vy=0;k.loc=null;k.s=mod(k.prog,L)}if(!m&&k.mio)k.r=null;k.mio=m}}
let arbStanco=0;
function passoRete(){if(!net||!RETE.st)return;const ora=performance.now();ge=gente();const con=connesso(),io_=ge.find(p=>p.io);
 // stessa persona su due schede: la seconda prende un'altra identità
 const dop=ge.find(p=>!p.io&&p.id==mioId&&p.vivo&&p.d.tab!=TAB&&ora-p.v.t<1200&&ora-net.da>1500);if(dop&&io_&&!net.cambiato&&dop.peer<io_.peer){net.cambiato=true;mioId=(prof.pid+'x'+TAB).slice(0,16)}
 const arb=arbitro(ge);
 if(net.arb&&arb&&!arb.io){net.arb=false} // qualcuno ha un mandato più alto
 if(arb&&!arb.io){if(net.vuota){net.vuota=false;menuNet('')}net.senza=0;if(state=='pad')padHud(arb.d.pv);if(nTol(arb.d.clk)&&arb.v.clk!==arb.d.clk){arb.v.clk=arb.d.clk;net.camp.push([ora,arb.d.clk-Date.now()]);net.camp=net.camp.filter(c=>ora-c[0]<15000);const m=Math.max(...net.camp.map(c=>c[1]));net.off=Math.abs(m-net.off)>250?m:net.off+(m-net.off)*.1}
  const X=pulisci(arb.d.S,PILOTI.length);if(X&&X.code==net.code&&(!S||X.tid!=S.tid||piuNuovo(X,S))){S=X;net.offerta=null;conserva();applicaS()}}
 else if(!net.arb&&con&&!document.hidden){net.senza=(net.senza||0)||ora;if(ora-net.da>3000&&ora-net.senza>1200&&candidato(ge)?.io){ // divento arbitro col torneo più recente che si conosca
   let B=S||net.offerta;for(const p of ge){const X=p.d.S&&pulisci(p.d.S,PILOTI.length);if(X&&X.code==net.code&&(!B||(X.tid==B.tid&&piuNuovo(X,B))))B=X}
   if(!B||(B.scr&&!net.schermo)){net.vuota=true;if(!B&&ora-net.da>7000)menuNet('In questa stanza non c’è nessuno. Controlla il codice.');sSt='';if(state=='pad')padHud(null);net.pausaRete=1}else{const nuovoT=false;net.arb=true;net.senza=0;if(!S){ripresa=true}S={...B,term:B.term+1};if(!nuovoT&&state!='menu')toast('Ora il torneo lo tieni tu');if(S.fase=='carica')S.tp=T0();cambia({})}}}
 // kart degli altri
 if(K.length==10&&S&&!scr()&&(state=='race'||state=='count'||state=='attesa')){for(const p of ge){if(p.io||p.d.gid!=S.rid||!p.vivo)continue;const mk=p.d.k,k=K.find(k=>k.pid==p.id);if(k&&!k.mio&&!p.via&&Array.isArray(mk)&&p.v.k!=p.d.q){p.v.k=p.d.q;ricevi(k,mk)}
   if(p.H&&arb==p&&Array.isArray(p.d.b)&&p.v.b!=p.d.q){p.v.b=p.d.q;for(const a of p.d.b.slice(0,10)){const o=K[a?.[0]];if(!o)continue;if(o.pid==mioId&&!net.accolto){ricevi(o,a,true);if(ora-net.rientro>500){net.accolto=true;proprieta();toast('Sei rientrato')}}else if(!o.mio)ricevi(o,a)}}
   if(Array.isArray(p.d.ev)){const l=p.d.ev.slice(-24).filter(e=>e&&Number.isInteger(e.i));const u=p.v.ev??0;for(const e of l)if(e.i>u){applica({...e,o:p.id})}p.v.ev=Math.max(u,...l.map(e=>e.i),0)}}
  if(!net.accolto&&ora-net.rientro>3500){net.accolto=true;const k=K.find(k=>k.pid==mioId);if(k&&!k.r&&k.prog<0&&time>10){k.prog=Math.min(...K.map(q=>q.prog));const a=M.at(k.prog);k.x=a.x;k.z=a.z;k.h=k.vh=Math.atan2(a.tx,a.tz);k.s=mod(k.prog,L)}}
  proprieta()}
 // arbitro: fa avanzare il torneo
 if(net.arb&&S){if(S.fase=='carica'&&fatta==S.tid+S.rid&&state=='attesa'){const um=ge.filter(p=>p.vivo&&!p.via&&S.pil.some(q=>q.id==p.id)),ok=um.every(p=>p.io||p.d.rd==S.rid);if(ok||T0()-S.tp>25000)cambia({fase:'gara',t0:T0()+12000})}
  if(S.fase=='punti'&&T0()-S.tp>14000)prossima();
  if(S.fase=='gara'&&state=='race'&&time>8&&!K.some(k=>k.u&&presente(k.pid)))fineT+=.1;
  vetrina({c:S.code,n:umani().length,h:scr()?'schermo':mioNome(),f:S.fase=='lobby'?0:1});if(net.arch&&ora-(net.archT||0)>1500){net.arch=0;net.archT=ora;archivia(S.code,S)}}
 else if(net.mostrato){vetrina(null);net.mostrato=0}if(net.arb)net.mostrato=1;
 const vel=state=='pad'?33:state=='race'||state=='count'?75:400;if(ora-net.t>=vel){net.t=ora;net.q=(net.q||0)+1;const gara=S&&K.length==10&&pronto==S.rid&&(state=='race'||state=='count'||state=='attesa');const mk=gara&&!spett?K.find(k=>k.pid==mioId):null,E=ev.filter(e=>Date.now()-e._<2600).map(({_,o,...e})=>e);
  const m={q:net.q,id:mioId,n:mioNome(),c:sel,tab:TAB,rd:pronto||0,aw:document.hidden?1:null,H:net.arb&&!document.hidden?S.term:null,clk:net.arb?Math.round(T0()):null,S:net.arb?S:(!arb&&(S||net.offerta))||null,gid:gara?S.rid:null,k:mk?.mio?impacca(mk):null,in:state=='pad'?(i=>[+i.steer.toFixed(2),+i.gas,+i.brake,+i.drift,tOgg?1:0])(read()):null,pad:scr()&&!net.schermo?1:null,sch:net.schermo?1:null,pv:gara&&scr()&&net.arb?K.filter(k=>k.u).map(k=>[k.n,posOf(k),k.lap,k.item&&k.itemT<.3?OGG.indexOf(k.item):-1,k.usi,k.item2?OGG.indexOf(k.item2):-1,k.coins,k.spin>0||k.dance>0?1:0]):null,b:gara&&net.arb&&!scr()?K.filter(k=>k.mio&&k!=mk).map(impacca):null,ev:gara&&E.length?E:null};
  if(m.ev){while(m.ev.length&&JSON.stringify(m).length>3700)m.ev=m.ev.slice(1)}net.peso=JSON.stringify(m).length;pubblica(m)}
 if(S?.fase=='lobby'||!S)disegnaStanza()}
setInterval(()=>{try{passoRete()}catch(e){guasto(e)}},33);
RETE.perso=()=>{if(!net)return;const inG=state=='race'||state=='count'||state=='attesa';net=null;for(const k of K){k.mio=true;if(k.pid!=mioId)k.u=0}if(inG){S={...S,pil:S.pil.map(p=>({...p,u:p.id==mioId?1:0}))};if(S.fase=='carica')S={...S,fase:'gara',t0:Date.now()+12000};conserva();applicaS();toast('Collegamento finito: continui da solo')}else if(S&&S.fase!='lobby'){applicaS()}else alMenu()};
const testoRete=()=>({cerco:'Cerco il collegamento… può volerci fino a un minuto.',assente:'Non trovo la rete per collegarti. Controlla internet (alcune reti di scuole e uffici bloccano il gioco), poi ricarica.',ok:''})[RETE.stato];
let qrC='';const linkInv=c=>location.origin+location.pathname+'#'+c;async function invito(c){$('oInv').hidden=false;$('oInv').onclick=async()=>{const u=linkInv(c);try{if(touch&&navigator.share)await navigator.share({title:'Dada Kart',text:'Entra nella stanza '+c,url:u});else{await navigator.clipboard.writeText(u);menuNet('Invito copiato: '+u)}}catch{menuNet(u)}};if(qrC==c)return;qrC=c;$('qr').textContent='';try{const q=(await import('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/+esm')).default(0,'M');q.addData(linkInv(c));q.make();const m=document.createElement('img');m.alt='Codice da inquadrare col telefono';m.src=q.createDataURL(6,0);if(qrC==c)$('qr').replaceChildren(m)}catch{}}
let sSt='';
function disegnaStanza(){if($('online').hidden)return;const den=!!net&&!!RETE.st;const l=den?ge.filter(p=>p.vivo&&p.id&&!(p.sch)):[],st=den?[]:stanze(),f=JSON.stringify([den,RETE.stato,l.map(p=>[p.id,p.n,p.c,p.H,p.via]),st,S?.fase,net?.arb,net?.code]);if(f==sSt)return;sSt=f;
 $('oFuori').hidden=den;$('oDentro').hidden=!den;$('oSchermo').disabled=$('oCrea').disabled=$('oEntra').disabled=RETE.stato!='ok';if(!den&&RETE.stato!='ok')menuNet(testoRete());else if(!den&&$('oMsg').textContent==testoRete.u)menuNet('');testoRete.u=testoRete();
 $('oStanze').replaceChildren(...st.map(s=>{const b=document.createElement('button');b.className='stz';b.textContent=`Stanza ${s.c} di ${nome(s.h)||'qualcuno'}, ${s.n} ${s.n==1?'persona':'persone'}${s.f?', torneo in corso':''}`.replace('di schermo','sullo schermo grande');b.onclick=()=>{schermo();entraStanza(s.c)};return b}));
 if(den){$('oCod').textContent=net.code;invito(net.code);$('oGente').replaceChildren(...l.map(p=>{const r=riga(p.n,PILOTI[p.c].n,p.H?'tiene il torneo':p.via?'assente':'');if(p.io)r.className='me';return r}));$('oVia').hidden=!net.arb||S?.fase!='lobby';const sch=!!net.schermo;$('oDentro').classList.toggle('sch',sch);$('oAtt').textContent=!S?'Mi collego alla stanza…':sch&&S.fase=='lobby'?'Inquadrate il codice con la fotocamera del telefono. Quando ci siete tutti, premete Inizia torneo qui.':scr()&&S.fase=='lobby'?'Questo dispositivo sarà il tuo joystick. Scegli il pilota chiudendo questa finestra, poi guarda lo schermo.':S.fase=='lobby'?(net.arb?'I posti vuoti li riempie il computer.':'Aspetta che chi tiene il torneo faccia partire la gara.'):'Torneo in corso: entri appena possibile.'}}
const menuNet=t=>$('oMsg').textContent=t,menuMsg=t=>{$('carico').textContent=t;$('carico').hidden=!t};
RETE.onStato=()=>{sSt='';disegnaStanza()};

/* ---------- flusso ---------- */
$('splat').innerHTML=Array.from({length:17},(_,i)=>{const x=8+rnd()*84,y=5+rnd()*48,r=5+rnd()*11;return`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*.8}" fill="${['#5a0a0c','#a39a80','#3a0607'][i%3]}"/>`}).join('');
$('ink').innerHTML=Array.from({length:9},()=>{const x=10+rnd()*80,y=4+rnd()*40,r=7+rnd()*8;return`<path fill="#050508" d="M${x-r} ${y}a${r} ${r*.8} 0 1 1 ${2*r} 0l-${r*.2} ${r*1.3}-${r*.3}-${r*.7}-${r*.2} ${r*1.2}-${r*.4}-${r}-${r*.3} ${r*.9}z"/>`}).join('');
$('griglia').innerHTML=PILOTI.map((p,i)=>`<button data-i="${i}" aria-label="${p.n}" style="background-position:${i%7*100/6}% ${Math.floor(i/7)*100/3}%"></button>`).join('');$('griglia').onclick=e=>{const i=e.target.dataset.i;if(i!=null)scegli(+i)};
function who(){const p=PILOTI[sel],b=v=>Math.round((v-.9)/.2*100)+'%';$('who').innerHTML=`<b></b><i></i><div class="st">Velocità<u style="--v:${b(p.vel)}"></u>Scatto<u style="--v:${b(p.acc)}"></u>Sterzo<u style="--v:${b(p.man)}"></u></div>`;$('who').children[0].textContent=p.n;$('who').children[1].textContent='«'+p.t[0]+'»';[...$('griglia').children].forEach((e,i)=>{e.classList.toggle('on',i==sel);if(i==sel&&state=='menu')e.scrollIntoView({block:'nearest',inline:'center'})})}
let caric=0;async function scegli(i){sel=(i+PILOTI.length)%PILOTI.length;salva({sel});who();const n=++caric,g=await kart(sel);if(n!=caric||state!='menu')return;mondo(S?.ps?.[S.gara]??(+$('pista').value||0));for(const k of K)k.g.visible=false;pulisciHaz();K=[creaKart(0,0,g,{id:mioId,n:PILOTI[sel].n,c:sel,u:1})];me=K[0];me.g.visible=true;who()}
function show(){const pd=state=='pad',g=state=='race'||state=='count'||state=='attesa'||pd;document.body.classList.toggle('pad',pd);document.body.classList.toggle('scr',scr()&&!!net?.schermo&&g);$('viste').hidden=!(scr()&&net?.schermo&&g);if(!g||pd)$('titolo').hidden=true;$('card').hidden=!(state=='attesa'||(state=='count'&&time<-9.4));$('menu').hidden=state!='menu';$('hud').hidden=!g;$('end').hidden=state!='end'&&!(tPausa&&g);$('touch').hidden=!(pd||touch&&!spett);document.body.classList.toggle('touch',touch);const s=prof.stat;$('stat').textContent=s.gare?`Gare ${s.gare}, vittorie ${s.vittorie}, coppe ${s.coppe}${s.giro?', giro migliore '+fmt(s.giro):''}`:'Otto piste vere di Bari, di notte, sotto la pioggia.'}
function pause(){if(tPausa){tPausa=0;$('end').hidden=true;last=performance.now();if(state=='race')A.music(true);return}if(state!='race'&&state!='count'&&state!='attesa'&&state!='pad')return;tPausa=1;molla();if(!net){A.music(false);A.engine(-1)}
 pannello(net?'La gara continua':'Pausa',(state=='pad'?[]:rank()).map((k,i)=>{const l=riga(i+1+'°',k.nome,k.done?fmt(k.done):'in pista');if(k==me)l.className='me';return l}),[['Riprendi',pause],[net?'Esci dalla stanza':'Salva ed esci',()=>{tPausa=0;if(net)lasciaStanza();else{salva({scatto:{tid:S.tid,rid:S.rid,t:Math.max(0,time),k:K.map(impacca)}});if(time<0)salva({scatto:null});alMenu()}},'sec']])}
$('gTorneo').onclick=()=>avviaSolo(4,+$('cc').value);$('gVeloce').onclick=()=>avviaSolo(1,+$('cc').value);$('gOnline').onclick=()=>{$('online').hidden=false;sSt='';disegnaStanza()};$('cont').onclick=continua;$('pause').onclick=pause;
$('oCrea').onclick=()=>creaStanza();$('oSchermo').onclick=()=>creaStanza(true);$('oEntra').onclick=()=>{schermo();entraStanza($('oIn').value.trim().toUpperCase())};$('oVia').onclick=avviaOnline;$('oEsci').onclick=lasciaStanza;$('oChiudi').onclick=()=>{$('online').hidden=true};
const musT=l=>{$('musN').textContent=l.length?(l.length==1?l[0]:l.length+' brani tuoi'):'quella del gioco';$('musX').hidden=!l.length};$('musF').onchange=async e=>{A.music(false);musT(await A.brano(e.target.files));e.target.value=''};$('musX').onclick=async()=>musT(await A.brano([]));
$('nick').value=prof.nick||'';$('nick').oninput=()=>{salva({nick:nome($('nick').value)});$('nick2').value=$('nick').value};$('nick2').value=prof.nick||'';$('nick2').oninput=()=>{$('nick').value=$('nick2').value;salva({nick:nome($('nick2').value)})};$('coppa').innerHTML=COPPE.map((c,i)=>`<option value="${i}">${c.n}</option>`).join('');$('pista').innerHTML=PISTE.map((c,i)=>`<option value="${i}">${c.n}</option>`).join('');$('coppa').value=String(COPPE[prof.coppa]?prof.coppa:0);$('pista').value=String(PISTE[prof.pista]?prof.pista:0);$('coppa').onchange=()=>salva({coppa:+$('coppa').value});$('pista').onchange=()=>{salva({pista:+$('pista').value});if(!net)scegli(sel)};$('cc').value=String(prof.cc??1);$('cc').onchange=()=>salva({cc:+$('cc').value});
addEventListener('touchstart',()=>{if(!touch){touch=true;help();show()}},{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(net&&scr()&&net.schermo){}else if(net){if(net.arb)net.arb=false;net.accolto=false;pubblica({aw:1,H:null,q:(net.q=(net.q||0)+1)});for(const k of K)if(k.pid==mioId)k.r=null;proprieta()}else if(state=='race'||state=='count'){if(!tPausa)pause()}A.music(false);A.engine(-1)}
 else{last=performance.now();if(net){net.rientro=performance.now();net.senza=0;net.da=Math.max(net.da,performance.now()-2500);pubblica({aw:null});if(state=='race')A.music(true)}}});
addEventListener('pagehide',()=>{if(net)pubblica({aw:1,H:null})});
function help(){$('help').textContent=touch?'GAS per andare, pollice sinistro per sterzare. In curva tieni DERAPA: scintille blu, arancio, rosa. Lascialo e parte il turbo. L’oggetto: tienilo premuto per pararti dietro, lascialo per tirarlo. Con FRENO lo tiri indietro.':'W o freccia su è il gas. In curva tieni Spazio: scintille blu, arancio, rosa. Lascialo e parte il turbo. E o Shift per l’oggetto: tenuto premuto ti para dietro, lasciato parte. Con S lo tiri indietro. Sul salto premi Spazio.'}
/* ---------- guasti ---------- */
let guasti=[];
function guasto(e){console.error('guasto',e);const o=performance.now();guasti=guasti.filter(t=>o-t<8000);guasti.push(o);if(guasti.length==1)try{for(const h of haz)if(![h.x,h.z].every(Number.isFinite))h.life=0;pulisciHaz();for(const k of K)if(k.mio&&!Number.isFinite(k.x+k.z)){k.r&&Object.assign(k,{x:k.r.x,z:k.r.z})}}catch{}
 if(guasti.length>5&&$('guasto').hidden){window.dada.stop=true;$('guasto').hidden=false;$('gTxt').textContent=String(e?.message||e).slice(0,140)}}
$('gRic').onclick=()=>location.reload();addEventListener('unhandledrejection',e=>console.warn('promessa',e.reason));
$('c').addEventListener('webglcontextlost',e=>{e.preventDefault();toast('La grafica si riavvia')});$('c').addEventListener('webglcontextrestored',()=>resize());
const H=1/60;let last=performance.now(),slowF=0;
resize();help();show();await scegli(sel);$('load').hidden=true;continuaBtn();apri().then(()=>{let c=null;try{c=sessionStorage.dadaIn}catch{}const hc=location.hash.slice(1).toUpperCase();if(/^[A-Z]{4}$/.test(hc)){c=hc;history.replaceState(null,'',location.pathname)}if(c&&RETE.stato=='ok'&&!net&&state=='menu'){entraStanza(c)}});if(location.hash=='#schermo'||location.hash=='#online')$('gOnline').click();A.ricorda().then(musT);setInterval(()=>{if(!net&&!$('online').hidden)disegnaStanza()},1000);
function avanza(dt){if(state!='race'&&state!='count')return;
 if(gelo!==null){geloT-=dt;if(conOra()?(T0()-S.t0)/1000<gelo:geloT>0)return;gelo=null;state='race';A.music(true);show()}
 if(conOra()){const t=(T0()-S.t0)/1000;if(t-time>1.2){time=t-2*H}let n=0;while(time+H<=t&&n++<8)sim(H)}
 else if(!tPausa){accT+=dt;let n=0;while(accT>=H&&n++<6){sim(H);accT-=H}if(n>=6)accT=0}}
function frame(now){requestAnimationFrame(frame);if(window.dada.stop)return;const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;try{avanza(dt);
 if(state!='carico'&&state!='pad'&&me&&!(tPausa&&!net)&&!window.dada.nodraw){draw(dt);if(state=='race'||state=='count'||state=='attesa')hud(dt)}}catch(e){guasto(e)}
 slowF=dt>.028?slowF+1:Math.max(0,slowF-1);if(slowF>70&&quality>.8){quality=Math.max(.8,quality-.3);slowF=0;resize()}}
// ganci per le prove automatiche
window.dada={info:()=>{let mn=1e9;for(let s=0;s<L;s+=6)for(let q=s+70;q<L-70+Math.min(s,70);q+=6){const a=M.at(s),b=M.at(q);mn=Math.min(mn,Math.hypot(a.x-b.x,a.z-b.z))}return{L:Math.round(L),diff:Math.round(sM-sF),C:Math.round(C.L),lento:+C.lento.toFixed(2),vicine:Math.round(mn)}},mondo,PISTE,alto(){const W2=.95;const c=new T.OrthographicCamera(-300,300,450,-450,1,900);c.left=-450*W2;c.right=450*W2;c.top=450*W2;c.bottom=-450*W2;c.updateProjectionMatrix();c.position.set(MP.x,500,MP.z);c.up.set(0,0,-1);c.lookAt(MP.x,0,MP.z);scene.fog=null;scene.add(new T.AmbientLight('#fff',5));sky.visible=false;rend.render(scene,c)},stop:false,nodraw:false,look:s=>M.at(s),solo:avviaSolo,sim,draw,hud,avanza,get auto(){return auto},set auto(v){auto=v},get s(){return{state,time,K,me,cars,haz,L,sF,sM,CL:C.L,order,S,net,spett,ge,prof,mioId,CC}},rend,usa,premi,lascia,evento,give:(k,i)=>{k.item=i;k.usi=/3$/.test(i)?3:1;k.itemT=0},colpo,entraStanza,creaStanza,avviaOnline,lasciaStanza,prossima,continua,RETE};
requestAnimationFrame(frame);

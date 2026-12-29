// Collegamento senza account: i dispositivi si trovano tramite due centralini pubblici (MQTT) e poi si parlano direttamente (WebRTC).
// Se due non riescono a parlarsi, un altro giocatore fa da ponte; il centralino si usa solo se manca anche quello. Offre al gioco le stesse chiamate di claude.use('room').
(()=>{
const BASE='dadakart-bari-7f3k/',CENTR=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'],STUN=[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}];
const B0=Date.now()-performance.now(),ORA=window.dadaOra=()=>B0+performance.now();
const io=Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>(b%36).toString(36)).join(''),enc=new TextEncoder(),dec=new TextDecoder();
const str=s=>{const b=enc.encode(s);return[b.length>>8,b.length&255,...b]},len=n=>{const o=[];do{let b=n%128;n=n>>7;if(n)b|=128;o.push(b)}while(n);return o};
class Centralino{constructor(url){this.url=url;this.ok=false;this.lat=999;this.latT=0;this.att=1000;this.temi=new Set();this.apri()}
 apri(){let w;try{w=new WebSocket(this.url,'mqtt')}catch{return}this.w=w;w.binaryType='arraybuffer';this.resto=new Uint8Array(0);
  w.onopen=()=>{const v=[...str('MQTT'),4,2,0,30,...str('dk'+io+Math.random().toString(36).slice(2,6))];w.send(new Uint8Array([16,...len(v.length),...v]))};
  w.onmessage=e=>{if(!(e.data instanceof ArrayBuffer)||e.data.byteLength+this.resto.length>400000){this.resto=new Uint8Array(0);return}const n=new Uint8Array(e.data),b=new Uint8Array(this.resto.length+n.length);b.set(this.resto);b.set(n,this.resto.length);let i=0;for(;;){let j=i+1,m=1,l=0,c;if(j>=b.length)break;do{if(j>=b.length){c=-1;break}c=b[j++];l+=(c&127)*m;m*=128}while(c&128);if(c===-1||j+l>b.length)break;const t=b[i]>>4;if(t==2){this.ok=b[j+1]==0;this.att=1000;for(const x of this.temi)this.iscr(x);cambio()}else if(t==3){const k=b[j]*256+b[j+1],tema=dec.decode(b.subarray(j+2,j+2+k));try{arriva(tema,JSON.parse(dec.decode(b.subarray(j+2+k,j+l))),this)}catch{}}i=j+l}this.resto=b.slice(i)};
  w.onclose=()=>{this.ok=false;clearInterval(this.pi);cambio();setTimeout(()=>this.apri(),this.att);this.att=Math.min(15000,this.att*1.7)};w.onerror=()=>{try{w.close()}catch{}};clearInterval(this.pi);this.pi=setInterval(()=>{if(this.ok)w.send(new Uint8Array([192,0]))},20000)}
 iscr(t){this.temi.add(t);if(this.ok){const v=[0,1,...str(t),0];this.w.send(new Uint8Array([130,...len(v.length),...v]))}}
 via(t){this.temi.delete(t);if(this.ok){const v=[0,2,...str(t)];this.w.send(new Uint8Array([162,...len(v.length),...v]))}}
 manda(t,s,fisso,max=60000){if(!this.ok||this.w.bufferedAmount>max)return;const a=str(t),b=enc.encode(s),h=[fisso?49:48,...len(a.length+b.length),...a],o=new Uint8Array(h.length+b.length);o.set(h);o.set(b,h.length);this.w.send(o)}}
const cen=CENTR.map(u=>new Centralino(u)),stz=new Map(),cc=new Set(),su=()=>cen.some(c=>c.ok);let era=false;
function cambio(){const s=su();if(s!=era){era=s;for(const f of cc)try{f(s)}catch{}}}
const VT=BASE+'voti/',VOTI=new Map();let onV=()=>{};
// voti delle piste: ognuno lascia il suo sul centralino (resta anche dopo) e ne tiene copia
const segnaV=(k,v,q)=>{if(!/^[a-z0-9-]{2,30}\/[a-z0-9]{4,20}$/.test(k)||v!==1&&v!==-1)return;const o=VOTI.get(k);if(o&&o.q>=q)return;VOTI.set(k,{v,q});try{localStorage['dadakart.voti']=JSON.stringify([...VOTI].slice(-600))}catch{}onV()};try{for(const[k,o]of JSON.parse(localStorage['dadakart.voti']||'[]'))if(o)segnaV(k,o.v,+o.q||0)}catch{}
window.dadaVoti={vota(p,id,v){const k=p+'/'+id,q=Date.now();segnaV(k,v,q);for(const c of cen)c.manda(VT+k,JSON.stringify({v,q}),true)},conta(p){let a=0,b=0;for(const[k,o]of VOTI)if(k.startsWith(p+'/'))o.v>0?a++:b++;return[a,b]},mio:(p,id)=>VOTI.get(p+'/'+id)?.v,on:f=>onV=f,rimanda(id){for(const[k,o]of VOTI)if(k.endsWith('/'+id))for(const c of cen)c.manda(VT+k,JSON.stringify(o),true)}};
// tempi migliori fatti su questo dispositivo: chiave pista.lunghezza/cilindrata/giocatore; resta il più basso
const TT=BASE+'tempi/',TEMPI=new Map(),reK=/^[a-z0-9-]{2,30}\.\d{3,5}\/\d{2,3}\/[a-z0-9]{4,20}$/;let tS=0;
const segnaT=(k,o)=>{if(!reK.test(k)||!o||!Number.isFinite(o.t)||o.t<40||o.t>1500||typeof o.n!='string'||!Number.isInteger(o.c)||o.c<0||o.c>99)return false;const v=TEMPI.get(k);if(v&&v.t<=o.t||!v&&TEMPI.size>4000)return false;TEMPI.set(k,{t:Math.round(o.t*1000)/1000,n:o.n.replace(/[<>&\p{Cc}]/gu,'').slice(0,16)||'Anonimo',c:o.c});clearTimeout(tS);tS=setTimeout(()=>{try{localStorage['dadakart.tempi2']=JSON.stringify([...TEMPI])}catch{}},400);return true};
try{for(const[k,o]of JSON.parse(localStorage['dadakart.tempi2']||'[]'))segnaT(k,o)}catch{}
const primi=(p,n=3)=>[...TEMPI].filter(([k])=>k.startsWith(p+'/')).map(([k,o])=>({...o,id:k.split('/')[2]})).sort((a,b)=>a.t-b.t).slice(0,n);
window.dadaTempi={primi,segna(p,id,o){const k=p+'/'+id;return segnaT(k,o)}};
const manda=(t,o)=>{const s=JSON.stringify(o);for(const c of cen)c.manda(t,s)};
function arriva(tema,m,c){if(tema.startsWith(TT)){if(m)for(const x of cen)x.manda(tema,'',true);return}if(tema.startsWith(VT)){if(m&&Number.isFinite(m.q)&&m.q<Date.now()+864e5)segnaV(tema.slice(VT.length),m.v,m.q);return}const s=stz.get(tema);if(!s||!m||typeof m.p!='string')return;if(m.p==io){if(m.e){c.lat=c.lat*.6+(performance.now()-m.e)*.4;c.latT=performance.now()}return}s.ricevi(m,'c')}
const RAP=new Set(['q','k','b','tk','clk','in','pv']),CH=/^[a-zA-Z_]{1,6}$/;
function Stanza(nome,diretto){const tema=BASE+(diretto?'r3/':'v3/')+nome,mia_=tema+'/'+io,P=new Map(),L=new Map();let len_={},vel={},ver=Date.now()%1e9,n=ver,spL=false,spV=false,cambi={},ultL=0,ultV=0,ultC=0,ultP=0,lista=null,chiusa=false,fretta=0;
 const io_={peer:io,by:null,isMe:true,sameTab:true,kind:'viewer',guest:false,presence:{},updatedAt:Date.now()},ora=()=>performance.now();
 const viva=p=>{const l=L.get(p);return!!l&&l.k?.readyState=='open'&&l.r?.readyState=='open'&&!['disconnected','failed','closed'].includes(l.pc.connectionState)&&ora()-l.rx<2200};
 const maschera=()=>cen.reduce((a,c,i)=>a|(c.ok?1<<i:0),0);
 // il centralino migliore che abbiamo in comune
 const scelto=p=>{const m=P.get(p)?.len._b??3,l=cen.filter((c,i)=>c.ok&&m>>i&1).sort((a,b)=>a.lat-b.lat);return l[0]||cen.find(c=>c.ok)};
 const ponte=p=>{let b=null,t=1e9;for(const[q,v]of P)if(q!=p&&viva(q)&&Array.isArray(v.len._l)&&v.len._l.includes(p)){const w=v.rtt||200;if(w<t){t=w;b=q}}return b};
 const dc=(p,str,sicuro)=>{const l=L.get(p),d=sicuro?l.r:l.k;if(d.bufferedAmount>(sicuro?300000:12000))return false;try{d.send(str);return true}catch{return false}};
 // un messaggio per una persona: diretto, poi ponte, poi centralino
 function verso(p,o,sicuro,cent=true){if(viva(p))return dc(p,JSON.stringify(o),sicuro);const b=ponte(p);if(b)return dc(b,JSON.stringify({p:io,r:p,m:o}),sicuro);if(cent){const c=scelto(p);c?.manda(tema+'/'+p,JSON.stringify(o),false,sicuro?60000:6000);return true}return false}
 const intero=()=>({p:io,v:ver,s:{...len_,_b:maschera(),_l:[...L.keys()].filter(viva)}});
 const annuncia=()=>{ultC=ora();const s=JSON.stringify({...intero(),e:ora()});for(const c of cen)c.manda(tema,s)};
 const rifai=v=>{v.o=Object.freeze({peer:v.p,by:null,isMe:false,sameTab:false,kind:'viewer',guest:true,presence:Object.freeze({...v.len,...v.vel}),updatedAt:Date.now()});lista=null};
 const oggetto=o=>o&&typeof o=='object'&&!Array.isArray(o);
 const Z={ricevi(m,da){const p=m.p;if(typeof p!='string'||!/^[a-z0-9]{6,24}$/.test(p)||p==io)return;
   if(m.r){if(da=='d'&&viva(m.r)&&m.m?.p==p){const s=JSON.stringify(m.m);if(s.length<24000)dc(m.r,s,!m.m.f&&!m.m.pi&&!m.m.po)}else if(m.r==io&&m.m?.p==p)Z.ricevi(m.m,'p');return}
   if(m.to&&m.to!=io)return;if(m.x){if(P.delete(p))lista=null;chiudi(p);return}if(m.g){segnale(p,m.g);return}
   let v=P.get(p);
   if(m.pi){if(v)verso(p,{p:io,to:p,po:m.pi,ora:ORA()},false);return}
   if(m.po){if(v&&Number.isFinite(m.po)&&Number.isFinite(m.ora)){const t=ora()-m.po;if(t>=0&&t<4000){v.rtt=v.rtt?v.rtt*.7+t*.3:t;v.cam.push([t,m.ora+t/2-ORA()]);if(v.cam.length>14)v.cam.shift()}}return}
   if(m.rq){if(v)verso(p,intero(),true);return}
   if(!v){if(P.size>=60||!oggetto(m.s))return;v={p,n:-1,v:-1,len:{},vel:{},cam:[],rtt:0,t:ora(),rq:0};P.set(p,v);fretta=ora()+3000;if(ora()-ultC>250)annuncia();else ultC=0;if(diretto)collega(p)}
   v.t=ora();
   if(m.f){if(!Number.isInteger(m.n)||!oggetto(m.f)||m.n<=v.n&&v.n-m.n<1e7)return;v.n=m.n;const o={};for(const k in m.f)if(RAP.has(k))o[k]=m.f[k];v.vel=o;rifai(v);if(Number.isInteger(m.v)&&m.v>v.v&&ora()-v.rq>600){v.rq=ora();verso(p,{p:io,to:p,rq:1},true)}return}
   if(!Number.isInteger(m.v))return;
   if(oggetto(m.s)){if(m.v<v.v&&v.v-m.v<1e7)return;const o={};for(const k in m.s)if(CH.test(k)&&!RAP.has(k))o[k]=m.s[k];const pr=v.v;v.v=m.v;if(pr==m.v&&JSON.stringify(o)==v.js)return;v.js=JSON.stringify(o);
     // tiene gli stessi oggetti quando non cambiano: chi legge non deve ricontrollarli
     for(const k in o)if(v.len[k]&&typeof o[k]=='object'&&JSON.stringify(o[k])==JSON.stringify(v.len[k]))o[k]=v.len[k];v.len=o;rifai(v)}
   else if(oggetto(m.c)&&m.v>v.v){if(m.w!=v.v){if(ora()-v.rq>400){v.rq=ora();verso(p,{p:io,to:p,rq:1},true)}return}const o={...v.len};for(const k in m.c)if(CH.test(k)&&!RAP.has(k)){if(m.c[k]===null)delete o[k];else o[k]=m.c[k]}v.len=o;v.v=m.v;v.js='';rifai(v)}}};
 stz.set(tema,Z);stz.set(mia_,Z);for(const c of cen){c.iscr(tema);if(diretto)c.iscr(mia_)}
 // collegamento diretto: chiama chi ha il nome più basso. Due canali: uno veloce che può perdere pacchetti, uno sicuro
 const segna=(p,g)=>{for(const c of cen)c.manda(tema+'/'+p,JSON.stringify({p:io,to:p,g}))};
 function lk(p){let l=L.get(p);if(!l){const pc=new RTCPeerConnection({iceServers:STUN});l={pc,k:null,r:null,ice:[],nato:ora(),rx:0};L.set(p,l);pc.onicecandidate=e=>{if(e.candidate)segna(p,{c:e.candidate.toJSON()})};pc.ondatachannel=e=>usa(l,p,e.channel);pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(pc.connectionState)&&L.get(p)==l)chiudi(p)}}return l}
 function usa(l,p,d){if(d.label!='k'&&d.label!='r')return;l[d.label]=d;d.onmessage=e=>{if(typeof e.data!='string'||e.data.length>90000)return;l.rx=ora();try{const m=JSON.parse(e.data);if(m.p==p)Z.ricevi(m,'d');else if(m.p&&m.p!=io)Z.ricevi(m,'p')}catch{}};d.onopen=()=>{l.rx=ora();if(l.k?.readyState=='open'&&l.r?.readyState=='open'){prove.delete(p);dc(p,JSON.stringify(intero()),true);spL=spV=true;fretta=ora()+1500}}}
 const prove=new Map();
 async function collega(p){if(!window.RTCPeerConnection||io>p||L.has(p))return;const q=prove.get(p)||{n:0,t:0};if(ora()<q.t)return;prove.set(p,{n:q.n+1,t:ora()+Math.min(60000,14000*(q.n+1))});try{const l=lk(p);usa(l,p,l.pc.createDataChannel('k',{ordered:false,maxRetransmits:0}));usa(l,p,l.pc.createDataChannel('r'));await l.pc.setLocalDescription(await l.pc.createOffer());segna(p,{d:l.pc.localDescription.toJSON()})}catch{}}
 async function segnale(p,s){if(!window.RTCPeerConnection)return;try{if(s.d){const f=JSON.stringify(s.d).length+s.d.type+s.d.sdp?.slice(0,120);let l=L.get(p);if(l?.visto==f)return;if(s.d.type=='offer')chiudi(p);l=lk(p);l.visto=f;await l.pc.setRemoteDescription(s.d);for(const c of l.ice)l.pc.addIceCandidate(c).catch(()=>{});l.ice=[];if(s.d.type=='offer'){await l.pc.setLocalDescription(await l.pc.createAnswer());segna(p,{d:l.pc.localDescription.toJSON()})}}else if(s.c){const l=L.get(p)||lk(p);l.pc.remoteDescription?l.pc.addIceCandidate(s.c).catch(()=>{}):l.ice.length<60&&l.ice.push(s.c)}}catch{}}
 function chiudi(p){const l=L.get(p);if(l){L.delete(p);try{l.k?.close();l.r?.close();l.pc.close()}catch{}}}
 // telefono usato come joypad: i comandi hanno una corsia loro, solo verso lo schermo. Partono appena cambiano; se la strada diretta manca vanno su tutte le altre insieme e vale la prima che arriva
 let mira=null,passoV=32,inS='',inB='',inT=0,dN=0,dT=0,cN=0,cT=0,inN=0,bN=0,cB=0;
 const mandaIn=()=>{if(!mira||!vel.in||!P.has(mira))return;const o=ora(),j=JSON.stringify(vel.in);if(j!=inS){inS=j;inT=o;inN++;const b=JSON.stringify(vel.in.slice(1));if(b!=inB){inB=b;bN++}}
  const l=L.get(mira),ap=l?.k?.readyState=='open',ok=ap&&viva(mira)&&o-l.rx<900,fr=o-inT<260,f={q:vel.q,in:vel.in};let m=null;const mk=()=>m??=JSON.stringify({p:io,n:++n,v:ver,f});
  if(ap&&(dN!=inN&&o-dT>=12||o-dT>=(fr?33:150))&&l.k.bufferedAmount<3000){dN=inN;dT=o;try{l.k.send(mk())}catch{}}
  if(!ok&&(cB!=bN||cN!=inN&&o-cT>=50||o-cT>=(fr?90:400))){let via=false;const b=ponte(mira);if(b)via=dc(b,JSON.stringify({p:io,r:mira,m:JSON.parse(mk())}),false);for(const c of cen)if(c.ok&&c.w.bufferedAmount<1200){c.manda(tema+'/'+mira,mk(),false,1200);via=true}if(via){cN=inN;cB=bN;cT=o}}};
 const iv=setInterval(()=>{const o=ora();for(const[p,v]of P)if(o-v.t>15000){P.delete(p);lista=null;chiudi(p);prove.delete(p)}
  if(!diretto){if((spL&&o-ultC>=600)||o-ultC>1800){spL=false;annuncia()}return}
  for(const p of P.keys()){const l=L.get(p);if(!l)collega(p);else if(!viva(p)&&o-Math.max(l.nato,l.rx)>(l.rx?6000:14000)&&io<p)chiudi(p)}
  // chi c'è e quale strada fa: ping per l'orologio e per accorgersi subito se una strada muore
  if(o-ultP>(fretta>o?250:700)){ultP=o;for(const p of P.keys()){const l=L.get(p);if(l?.k?.readyState=='open')dc(p,JSON.stringify({p:io,to:p,pi:o}),false);if(!viva(p)&&(!P.get(p).pT||o-P.get(p).pT>1500)){P.get(p).pT=o;verso(p,{p:io,to:p,pi:o},false)}}const k=[...L.keys()].filter(viva).sort().join();if(k!=Z.lk){Z.lk=k;cambi._l=k?k.split(','):[];spL=true}}
  if(spL&&o-ultL>=30&&P.size){ultL=o;spL=false;const w=ver;ver++;const m={p:io,v:ver,w,c:cambi};cambi={};for(const p of P.keys())verso(p,m,true)}else if(spL&&!P.size){spL=false;ver++;cambi={}}
  if(mira)mandaIn();
  if(spV&&o-ultV>=(mira?700:passoV)){ultV=o;spV=false;const m={p:io,n:++n,v:ver,f:vel},s=JSON.stringify(m),senza=[];for(const p of P.keys()){if(viva(p))dc(p,s,false);else if(!verso(p,m,false,false))senza.push(p)}
   // dal centralino passa poco: chi riceve non deve prenderne più di una trentina al secondo in tutto, e se la strada rallenta si dimezza
   const passo=p=>{const v=P.get(p),da=Math.max(1,P.size-(Array.isArray(v.len._l)?v.len._l.length:0));return Math.max(75,da*32)*(v.rtt>1500?3:v.rtt>600?1.8:1)};
   if(senza.length>2){if(o-ultB>=Math.max(...senza.map(passo))){ultB=o;scelto(senza[0])?.manda(tema,s,false,6000)}else spV=true}else for(const p of senza){const v=P.get(p);if(o-(v.iT||0)>=passo(p)){v.iT=o;scelto(p)?.manda(tema+'/'+p,s,false,6000)}}}
  if(o-ultC>(P.size?4000:1300))annuncia()},16);let ultB=0;
 const addio=()=>{if(chiusa)return;chiusa=true;clearInterval(iv);const x=JSON.stringify({p:io,x:1});for(const p of L.keys())if(viva(p))dc(p,x,true);manda(tema,{p:io,x:1});setTimeout(()=>{for(const p of[...L.keys()])chiudi(p)},250);stz.delete(tema);stz.delete(mia_);for(const c of cen){c.via(tema);if(diretto)c.via(mia_)}};addEventListener('pagehide',()=>{if(chiusa)return;const x=JSON.stringify({p:io,x:1});for(const p of L.keys())if(viva(p))dc(p,x,true);manda(tema,{p:io,x:1})});
 return{name:nome,async presence(p){for(const k in p){const v=p[k]??null;if(RAP.has(k)){if(v===null)delete vel[k];else vel[k]=v;spV=true;continue}const a=len_[k]??null;if(a===v||typeof v=='object'&&a&&v&&JSON.stringify(a)==JSON.stringify(v))continue;if(v===null)delete len_[k];else len_[k]=v;cambi[k]=v;spL=true}if(mira&&p.in)mandaIn();io_.presence={...len_,...vel};io_.updatedAt=Date.now();lista=null},
  peers(){return lista??=[io_,...[...P.values()].filter(v=>v.o).map(v=>v.o)]},onPeers:()=>()=>{},connected:()=>su()||[...L.keys()].some(viva),onConnection(f){cc.add(f);return()=>cc.delete(f)},emit:async()=>{},on:()=>()=>{},async leave(){addio()},
  ritmo(p,ms){if(p!=mira){mira=p;inS='';dT=cT=0}passoV=ms||32},
  diretti:()=>[...L.keys()].filter(viva).length,strade:()=>[...P.keys()].map(p=>viva(p)?'diretto':ponte(p)?'ponte':'centralino'),
  // differenza tra il mio orologio e il suo, presa dal giro più veloce
  scarto(p){const v=P.get(p);if(!v||v.cam.length<2)return null;let b=v.cam[0];for(const c of v.cam)if(c[0]<b[0])b=c;return b[1]},rtt:p=>P.get(p)?.rtt||0}}
for(const c of cen){c.iscr(VT+'#');c.iscr(TT+'#')}const lobby=Stanza('ingresso',false);lobby.join=async nome=>Stanza(nome,true);
const pronta=new Promise(r=>{const t=Date.now(),k=setInterval(()=>{if(su()){clearInterval(k);r(lobby)}else if(Date.now()-t>25000){clearInterval(k);r(null)}},100)});
window.claude={use:async n=>n=='room'?pronta:null};window.SITO=true;window.dadaVia=()=>{for(const t of stz.keys())manda(t,{p:io,x:1})};
})();

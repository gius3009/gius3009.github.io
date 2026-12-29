// Collegamento senza account: i dispositivi si trovano tramite due centralini pubblici (MQTT) e poi si parlano direttamente (WebRTC).
// Se il collegamento diretto non riesce, si continua dal centralino. Offre al gioco le stesse chiamate di claude.use('room').
(()=>{
const BASE='dadakart-bari-7f3k/',CENTR=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'],STUN=[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}];
const io=Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>(b%36).toString(36)).join(''),enc=new TextEncoder(),dec=new TextDecoder();
const str=s=>{const b=enc.encode(s);return[b.length>>8,b.length&255,...b]},len=n=>{const o=[];do{let b=n%128;n=n>>7;if(n)b|=128;o.push(b)}while(n);return o};
class Centralino{constructor(url){this.url=url;this.ok=false;this.att=1000;this.temi=new Set();this.apri()}
 apri(){let w;try{w=new WebSocket(this.url,'mqtt')}catch{return}this.w=w;w.binaryType='arraybuffer';this.resto=new Uint8Array(0);
  w.onopen=()=>{const v=[...str('MQTT'),4,2,0,30,...str('dk'+io+Math.random().toString(36).slice(2,6))];w.send(new Uint8Array([16,...len(v.length),...v]))};
  w.onmessage=e=>{if(!(e.data instanceof ArrayBuffer)||e.data.byteLength+this.resto.length>400000){this.resto=new Uint8Array(0);return}const n=new Uint8Array(e.data),b=new Uint8Array(this.resto.length+n.length);b.set(this.resto);b.set(n,this.resto.length);let i=0;for(;;){let j=i+1,m=1,l=0,c;if(j>=b.length)break;do{if(j>=b.length){c=-1;break}c=b[j++];l+=(c&127)*m;m*=128}while(c&128);if(c===-1||j+l>b.length)break;const t=b[i]>>4;if(t==2){this.ok=b[j+1]==0;this.att=1000;for(const x of this.temi)this.iscr(x);cambio()}else if(t==3){const k=b[j]*256+b[j+1],tema=dec.decode(b.subarray(j+2,j+2+k));try{arriva(tema,JSON.parse(dec.decode(b.subarray(j+2+k,j+l))))}catch{}}i=j+l}this.resto=b.slice(i)};
  w.onclose=()=>{this.ok=false;clearInterval(this.pi);cambio();setTimeout(()=>this.apri(),this.att);this.att=Math.min(15000,this.att*1.7)};w.onerror=()=>{try{w.close()}catch{}};clearInterval(this.pi);this.pi=setInterval(()=>{if(this.ok)w.send(new Uint8Array([192,0]))},20000)}
 iscr(t){this.temi.add(t);if(this.ok){const v=[0,1,...str(t),0];this.w.send(new Uint8Array([130,...len(v.length),...v]))}}
 via(t){this.temi.delete(t);if(this.ok){const v=[0,2,...str(t)];this.w.send(new Uint8Array([162,...len(v.length),...v]))}}
 manda(t,s,fisso){if(!this.ok||this.w.bufferedAmount>60000)return;const a=str(t),b=enc.encode(s),h=[fisso?49:48,...len(a.length+b.length),...a],o=new Uint8Array(h.length+b.length);o.set(h);o.set(b,h.length);this.w.send(o)}}
const cen=CENTR.map(u=>new Centralino(u)),stz=new Map(),cc=new Set(),su=()=>cen.some(c=>c.ok);let era=false;
function cambio(){const s=su();if(s!=era){era=s;for(const f of cc)try{f(s)}catch{}}}
const VT=BASE+'voti/',VOTI=new Map();let onV=()=>{};
// voti delle piste: ognuno lascia il suo sul centralino (resta anche dopo) e ne tiene copia
const segnaV=(k,v,q)=>{if(!/^[a-z0-9-]{2,30}\/[a-z0-9]{4,20}$/.test(k)||v!==1&&v!==-1)return;const o=VOTI.get(k);if(o&&o.q>=q)return;VOTI.set(k,{v,q});try{localStorage['dadakart.voti']=JSON.stringify([...VOTI].slice(-600))}catch{}onV()};try{for(const[k,o]of JSON.parse(localStorage['dadakart.voti']||'[]'))if(o)segnaV(k,o.v,+o.q||0)}catch{}
window.dadaVoti={vota(p,id,v){const k=p+'/'+id,q=Date.now();segnaV(k,v,q);for(const c of cen)c.manda(VT+k,JSON.stringify({v,q}),true)},conta(p){let a=0,b=0;for(const[k,o]of VOTI)if(k.startsWith(p+'/'))o.v>0?a++:b++;return[a,b]},mio:(p,id)=>VOTI.get(p+'/'+id)?.v,on:f=>onV=f,rimanda(id){for(const[k,o]of VOTI)if(k.endsWith('/'+id))for(const c of cen)c.manda(VT+k,JSON.stringify(o),true)}};
// tempi migliori delle piste: chiave pista.lunghezza/cilindrata/giocatore; resta il più basso, sul centralino e su ogni dispositivo
const TT=BASE+'tempi/',TEMPI=new Map(),reK=/^[a-z0-9-]{2,30}\.\d{3,5}\/\d{2,3}\/[a-z0-9]{4,20}$/;let tS=0;
const segnaT=(k,o)=>{if(!reK.test(k)||!o||!Number.isFinite(o.t)||o.t<40||o.t>1500||typeof o.n!='string'||!Number.isInteger(o.c)||o.c<0||o.c>99)return false;const v=TEMPI.get(k);if(v&&v.t<=o.t||!v&&TEMPI.size>4000)return false;TEMPI.set(k,{t:Math.round(o.t*1000)/1000,n:o.n.replace(/[<>&\p{Cc}]/gu,'').slice(0,16)||'Anonimo',c:o.c});clearTimeout(tS);tS=setTimeout(()=>{try{localStorage['dadakart.tempi']=JSON.stringify([...TEMPI])}catch{}},400);return true};
try{for(const[k,o]of JSON.parse(localStorage['dadakart.tempi']||'[]'))segnaT(k,o)}catch{}
const primi=(p,n=3)=>[...TEMPI].filter(([k])=>k.startsWith(p+'/')).map(([k,o])=>({...o,id:k.split('/')[2]})).sort((a,b)=>a.t-b.t).slice(0,n);
window.dadaTempi={primi,segna(p,id,o){const k=p+'/'+id;if(!segnaT(k,o))return false;for(const c of cen)c.manda(TT+k,JSON.stringify(TEMPI.get(k)),true);return true},
 // se il centralino si è dimenticato qualcosa glielo ridà chi ce l’ha
 rimanda(){const g=new Set([...TEMPI.keys()].map(k=>k.split('/').slice(0,2).join('/')));for(const p of g)for(const o of primi(p))for(const c of cen)c.manda(TT+p+'/'+o.id,JSON.stringify({t:o.t,n:o.n,c:o.c}),true)}};
setTimeout(()=>window.dadaTempi.rimanda(),25000);
const manda=(t,o)=>{const s=JSON.stringify(o);for(const c of cen)c.manda(t,s)};
function arriva(tema,m){if(tema.startsWith(TT)){segnaT(tema.slice(TT.length),m);return}if(tema.startsWith(VT)){if(m&&Number.isFinite(m.q)&&m.q<Date.now()+864e5)segnaV(tema.slice(VT.length),m.v,m.q);return}const s=stz.get(tema);if(s&&m&&typeof m.p=='string'&&m.p!=io)s.ricevi(m)}
function Stanza(nome,diretto){const tema=BASE+nome,P=new Map(),L=new Map();let mia={},n=Date.now()%1e9,sporco=true,ult=0,ultD=0,lista=null,chiusa=false;
 const io_={peer:io,by:null,isMe:true,sameTab:true,kind:'viewer',guest:false,presence:{},updatedAt:Date.now()};
 const Z={ricevi(m,dir){if(m.to&&m.to!=io||!/^[a-z0-9]{6,24}$/.test(m.p)||!P.has(m.p)&&P.size>=60&&!m.x)return;if(m.x){if(P.delete(m.p))lista=null;chiudi(m.p);return}if(m.s){segnale(m.p,m.s);return}if(!Number.isInteger(m.n)||!m.d||typeof m.d!='object')return;const v=P.get(m.p);if(v&&m.n<=v.n&&v.n-m.n<1e7)return;P.set(m.p,{n:m.n,t:Date.now(),o:Object.freeze({peer:m.p,by:null,isMe:false,sameTab:false,kind:'viewer',guest:true,presence:Object.freeze(m.d),updatedAt:Date.now()})});lista=null;if(!v){sporco=true;ult=0;if(diretto)collega(m.p)}}};
 stz.set(tema,Z);for(const c of cen)c.iscr(tema);
 // collegamento diretto: chiama chi ha il nome più basso
 function lk(p){let l=L.get(p);if(!l){const pc=new RTCPeerConnection({iceServers:STUN});l={pc,dc:null,ice:[],nato:Date.now()};L.set(p,l);pc.onicecandidate=e=>{if(e.candidate)manda(tema,{p:io,to:p,s:{c:e.candidate.toJSON()}})};pc.ondatachannel=e=>usa(l,e.channel);pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(pc.connectionState))chiudi(p)}}return l}
 function usa(l,dc){l.dc=dc;dc.onmessage=e=>{if(typeof e.data!='string'||e.data.length>90000)return;try{const m=JSON.parse(e.data);if(m.p!=io)Z.ricevi(m,true)}catch{}};dc.onopen=()=>sporco=true}
 async function collega(p){if(!window.RTCPeerConnection||io>p||L.has(p))return;try{const l=lk(p);usa(l,l.pc.createDataChannel('k',{ordered:false,maxRetransmits:0}));const o=await l.pc.createOffer();await l.pc.setLocalDescription(o);manda(tema,{p:io,to:p,s:{d:l.pc.localDescription.toJSON()}})}catch{}}
 async function segnale(p,s){try{if(s.d){if(s.d.type=='offer')chiudi(p);const l=lk(p);await l.pc.setRemoteDescription(s.d);for(const c of l.ice)l.pc.addIceCandidate(c).catch(()=>{});l.ice=[];if(s.d.type=='offer'){await l.pc.setLocalDescription(await l.pc.createAnswer());manda(tema,{p:io,to:p,s:{d:l.pc.localDescription.toJSON()}})}}else if(s.c){const l=lk(p);l.pc.remoteDescription?l.pc.addIceCandidate(s.c).catch(()=>{}):l.ice.push(s.c)}}catch{}}
 function chiudi(p){const l=L.get(p);if(l){L.delete(p);try{l.dc?.close();l.pc.close()}catch{}}}
 const iv=setInterval(()=>{const o=Date.now();for(const[p,v]of P)if(o-v.t>12000){P.delete(p);lista=null;chiudi(p)}
  if(diretto)for(const p of P.keys()){const l=L.get(p);if(!l)collega(p);else if(l.dc?.readyState!='open'&&o-l.nato>15000&&io<p)chiudi(p)}
  const ap=[...P.keys()].map(p=>L.get(p)?.dc).filter(d=>d?.readyState=='open'),tutti=ap.length==P.size&&P.size>0;let m=null;const mk=()=>m??=JSON.stringify({p:io,n:++n,d:mia});
  if(sporco&&ap.length&&o-ultD>=30){ultD=o;const s=mk();for(const d of ap)if(d.bufferedAmount<30000)try{d.send(s)}catch{}if(tutti)sporco=false}
  if((sporco&&o-ult>=(diretto?70:600))||o-ult>(tutti?2500:1800)){ult=o;sporco=false;const s=mk();for(const c of cen)c.manda(tema,s);if(!tutti)for(const d of ap)try{d.send(s)}catch{}}},16);
 const addio=()=>{if(chiusa)return;chiusa=true;clearInterval(iv);manda(tema,{p:io,x:1});for(const p of[...L.keys()])chiudi(p);stz.delete(tema);for(const c of cen)c.via(tema)};addEventListener('pagehide',()=>manda(tema,{p:io,x:1}));
 return{name:nome,async presence(p){const q={...mia,...p};for(const k in q)if(q[k]===null||q[k]===undefined)delete q[k];mia=q;io_.presence=mia;io_.updatedAt=Date.now();sporco=true;lista=null},peers(){return lista??=[io_,...[...P.values()].map(v=>v.o)]},onPeers:()=>()=>{},connected:()=>su()||[...L.values()].some(l=>l.dc?.readyState=='open'),onConnection(f){cc.add(f);return()=>cc.delete(f)},emit:async()=>{},on:()=>()=>{},async leave(){addio()},diretti:()=>[...L.values()].filter(l=>l.dc?.readyState=='open').length}}
for(const c of cen){c.iscr(VT+'#');c.iscr(TT+'#')}const lobby=Stanza('ingresso',false);lobby.join=async nome=>Stanza(nome,true);
const pronta=new Promise(r=>{const t=Date.now(),k=setInterval(()=>{if(su()){clearInterval(k);r(lobby)}else if(Date.now()-t>25000){clearInterval(k);r(null)}},100)});
window.claude={use:async n=>n=='room'?pronta:null};window.SITO=true;window.dadaVia=()=>{for(const t of stz.keys())manda(t,{p:io,x:1})};
})();

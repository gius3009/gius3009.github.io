// Musica originale generata al volo: cassa distorta, basso in levare, synth cattivi.
let ac,mst,mus,noiseB,eng,engG,next=0,step=0,timer,fast=false,on=false,muted=false;
const hz=n=>440*2**((n-69)/12);
export function start(){ if(!ac){ try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch{return}
  const comp=ac.createDynamicsCompressor();mst=ac.createGain();mst.gain.value=.5;mst.connect(comp).connect(ac.destination);
  mus=ac.createGain();mus.gain.value=.55;mus.connect(mst);
  noiseB=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noiseB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const o=ac.createOscillator(),f=ac.createBiquadFilter();engG=ac.createGain();engG.gain.value=0;o.type='sawtooth';f.type='lowpass';f.frequency.value=420;o.connect(f).connect(engG).connect(mst);o.start();eng=o;
  const w=ac.createBufferSource(),wf=ac.createBiquadFilter(),wg=ac.createGain();w.buffer=noiseB;w.loop=true;wf.type='bandpass';wf.frequency.value=2600;wf.Q.value=.4;wg.gain.value=.05;w.connect(wf).connect(wg).connect(mst);w.start()} // pioggia
 ac.resume?.();voci()}
const curve=(()=>{const c=new Float32Array(257);for(let i=0;i<257;i++)c[i]=Math.tanh((i/128-1)*5);return c})();
let dist;const dst=()=>{if(!dist){dist=ac.createWaveShaper();dist.curve=curve;const g=ac.createGain();g.gain.value=.5;dist.connect(g).connect(mus)}return dist};
function tone(t,f,len,type,v,out,f2){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+len);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(out);o.start(t);o.stop(t+len+.02)}
function hiss(t,len,v,fr,out){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseB;f.type='highpass';f.frequency.value=fr;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(f).connect(g).connect(out);s.start(t,Math.random()*.5);s.stop(t+len)}
const ROOT=[33,33,34,33,31,31,34,32];
const LA=[0,,1,,,,7,,6,,,3,,,1,], LB=[12,,,13,,,8,,7,,6,,3,,1,0];
function tick(){ if(!on)return; if(next<ac.currentTime-.3)next=ac.currentTime+.05; const s16=60/(fast?172:152)/4;
 while(next<ac.currentTime+.15){const b=Math.floor(step/16),i=step%16,r=ROOT[b%8],sec=Math.floor(b/8)%3,t=next;
  if(i%4==0)tone(t,170,.26,'sine',1,dst(),42);
  if(i%4)tone(t,hz(r+(i%4==3?12:0)),s16*.95,'sawtooth',.3,dst());
  if(i%4==2)hiss(t,.05,.22,8000,mus); if(i%8==4)hiss(t,.16,.35,1500,mus);
  const L=(sec==1?LB:LA)[i]; if(b>1&&L!==undefined&&sec<3){for(const d of[-.09,.09])tone(t,hz(r+24+L+d),s16*1.8,'sawtooth',.1,mus);if(sec==2)tone(t,hz(r+36+L),s16,'square',.05,mus)}
  if(b%8==7&&i>=8)hiss(t,.06,.05*(i-7),3000,mus);
  step++;next+=s16}}
export function music(p){voglio=p;if(brani.length){on=false;clearInterval(timer);if(p){if(el)el.play().catch(()=>{});else suona()}else el?.pause();return}if(!ac)return;on=p;clearInterval(timer);if(p){next=ac.currentTime+.05;timer=setInterval(tick,30)}}
export const reset=()=>{step=0;fast=false;if(el)el.playbackRate=1};
export const speedUp=()=>{fast=true;if(el)el.playbackRate=1.08};
export function engine(v){if(!ac)return;eng.frequency.setTargetAtTime(45+v*3.4,ac.currentTime,.05);engG.gain.setTargetAtTime(v<0?0:.05,ac.currentTime,.05)}
export function mute(m){muted=m;if(mst)mst.gain.value=m?0:.5;if(el)el.muted=m}
export function sfx(n){if(!ac||muted)return;const t=ac.currentTime;
 if(n=='beep')for(const[r,v]of[[1,.5],[2.02,.25],[2.74,.18],[5.4,.08]])tone(t,131*r,1.6/r**.4,'sine',v,mst); // campana a morto
 if(n=='via'){for(const r of[1,1.5,2.02,2.74])tone(t,196*r,2,'sine',.25,mst);tone(t,60,1,'sawtooth',.4,mst,30)}
 if(n=='beep2')tone(t,700,.09,'triangle',.18,mst,1100);
 if(n=='coin'){tone(t,988,.07,'square',.09,mst);tone(t+.07,1319,.22,'square',.09,mst)}
 if(n=='item'){[0,4,7,12].forEach((k,i)=>tone(t+i*.06,hz(72+k),.12,'square',.14,mst))}
 if(n=='boost'){hiss(t,.6,.35,700,mst);tone(t,120,.5,'sawtooth',.25,mst,520)}
 if(n=='hit'){hiss(t,.35,.5,300,mst);tone(t,400,.6,'square',.25,mst,60)}
 if(n=='horn'){tone(t,330,.5,'square',.16,mst);tone(t,415,.5,'square',.16,mst)}
 if(n=='throw')tone(t,300,.25,'triangle',.4,mst,900);
 if(n=='splash')hiss(t,.4,.3,1800,mst);
 if(n=='sax'&&voce('sax',.9,1))return;
 if(n=='sax')[62,65,69,74,72,69].forEach((k,i)=>{tone(t+i*.1,hz(k),.2,'sawtooth',.2,mst,hz(k)*1.03)});
 if(n=='sing')[69,72,71,69,68,69].forEach((k,i)=>{tone(t+i*.22,hz(k),.35,'triangle',.4,mst,hz(k)*(i%2?.97:1.03))});
 if(n=='lap')[0,7,12].forEach((k,i)=>tone(t+i*.09,hz(76+k),.2,'square',.16,mst))}
export function say(txt){if(muted)return;try{const s=window.speechSynthesis;if(!s||s.speaking)return;const u=new SpeechSynthesisUtterance(txt);u.lang='it-IT';u.pitch=.1+Math.random()*1.8;u.rate=.7+Math.random()*.6;s.speak(u)}catch{}}

// Voci e rumori veri (cartella voci/)
const VOCI=['partenza','sorpasso','oggetto','preso','sax','folla'],buf={};let caricate=false,fG,fS;const ult={};
async function voci(){if(caricate||!ac)return;caricate=true;for(const v of VOCI)fetch('./voci/'+v+'.mp3').then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b)).then(b=>{buf[v]=b;if(v=='folla'){fS=ac.createBufferSource();fS.buffer=b;fS.loop=true;fG=ac.createGain();fG.gain.value=0;fS.connect(fG).connect(mst);fS.start()}}).catch(e=>console.warn('voce',v,e))}
export function voce(n,v=1,pausa=0){if(!ac||muted||!buf[n])return false;const t=ac.currentTime;if(t-(ult[n]??-99)<pausa)return false;ult[n]=t;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[n];g.gain.value=v*1.7;s.connect(g).connect(mst);s.start();mus.gain.setTargetAtTime(.25,t,.05);mus.gain.setTargetAtTime(.55,t+s.buffer.duration,.25);if(el&&!el.paused){el.volume=.25;clearTimeout(rit);rit=setTimeout(()=>el.volume=.6,s.buffer.duration*1000)}return true}
let rit;export function folla(v){if(fG)fG.gain.setTargetAtTime(v,ac.currentTime,.3)}
// Musica scelta dal giocatore: resta sul suo dispositivo, non viene mandata a nessuno
let el=null,brani=[],qi=0;
const idb=()=>new Promise((o,k)=>{const q=indexedDB.open('dadakart',1);q.onupgradeneeded=()=>q.result.createObjectStore('musica');q.onsuccess=()=>o(q.result);q.onerror=()=>k(q.error)});
export async function brano(files){brani=[...files].slice(0,20);qi=0;if(el){el.pause();el=null}try{const d=await idb(),t=d.transaction('musica','readwrite').objectStore('musica');brani.length?t.put(brani.map(f=>({n:f.name,b:f})),'lista'):t.delete('lista')}catch{}return brani.map(b=>b.name)}
export async function ricorda(){try{const d=await idb();return await new Promise(o=>{const q=d.transaction('musica').objectStore('musica').get('lista');q.onsuccess=()=>{brani=(q.result||[]).map(x=>Object.assign(x.b,{}));o((q.result||[]).map(x=>x.n))};q.onerror=()=>o([])})}catch{return[]}}
function suona(){const f=brani[qi%brani.length];const u=URL.createObjectURL(f);el=new Audio(u);el.volume=.6;el.muted=muted;el.playbackRate=fast?1.08:1;el.onended=()=>{URL.revokeObjectURL(u);qi++;suona()};el.onerror=()=>{brani.splice(qi%brani.length,1);el=null;if(brani.length)suona();else if(voglio)music(true)};el.play().catch(()=>{})}
let voglio=false;

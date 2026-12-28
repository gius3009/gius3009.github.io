// Collegamento tra giocatori: ognuno pubblica il proprio stato completo, più volte al secondo.
const att=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(undefined),ms))]);
export const R={stato:'cerco',room:null,db:null,uid:null,st:null,fall:false,code:null,perso:null,onStato:()=>{}};
const set=s=>{R.stato=s;R.onStato(s)};
export async function apri(){try{const c=window.claude;if(!c?.use){set('assente');return}c.use('user').then(async u=>R.uid=await u?.id()).catch(()=>{});c.use('db').then(d=>R.db=d).catch(()=>{});
 const r=await c.use('room');if(!r){set('assente');return}R.room=r;r.onConnection(()=>{},e=>{set('assente');R.perso?.(e)});set('ok')}catch{set('assente')}}
export const connesso=()=>{try{return!!R.room?.connected()}catch{return false}};
export async function entra(code){await esci();R.code=code;const n='dada-'+code.toLowerCase();try{R.st=await R.room.join(n);R.fall=false;R.st.onConnection(()=>{},()=>{if(R.st&&R.code==code){const c=code;R.st=null;setTimeout(()=>R.code==c&&entra(c).catch(()=>{}),1500)}})}
 catch(e){if(R.code!=code)return;R.st=R.room;R.fall=true}}
export async function esci(){const s=R.st,f=R.fall;R.st=null;R.code=null;if(!s)return;try{if(f)await s.presence({q:null,s:null,id:null,n:null,c:null,tab:null,clk:null,rd:null,aw:null,H:null,S:null,gid:null,k:null,b:null,ev:null});else await att(s.leave(),2500)}catch{}}
export function pubblica(p){if(!R.st)return;if(R.fall)p={...p,s:R.code};R.st.presence(p).catch(()=>{})}
export function vicini(){if(!R.st)return[];let l;try{l=R.st.peers()}catch{return[]}return l.filter(p=>p.kind=='viewer'&&(!R.fall||p.presence?.s==R.code||p.sameTab))}
export function vetrina(v){R.room?.presence({st:v}).catch(()=>{})}
export function stanze(){if(!R.room)return[];const o=new Map(),ora=Date.now();try{for(const p of R.room.peers()){const s=p.presence?.st;if(s&&/^[A-Z]{4}$/.test(s.c)&&Number.isInteger(s.n)&&!p.sameTab&&ora-p.updatedAt<30000)o.set(s.c,s)}}catch{}return[...o.values()]}
export async function archivia(code,S){if(!R.db)return false;try{await R.db.doc('tornei/'+code).set({s:JSON.stringify(S)});return true}catch{return false}}
export async function ripesca(code){if(!R.db)return null;try{const d=await att(R.db.doc('tornei/'+code).get(),4000);return d?.exists?JSON.parse(d.data().s):null}catch{return null}}

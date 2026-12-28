// Regole del torneo e dell'arbitro. Nessuna grafica: si prova da solo.
export const PUNTI=[15,12,10,9,8,7,6,5,4,3],POSTI=10;
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ';
export const codice=()=>Array.from({length:4},()=>LET[Math.floor(Math.random()*LET.length)]).join('');
export const nuovo=(code,cfg={})=>({tid:Math.random().toString(36).slice(2,9),code,term:1,ver:1,fase:'lobby',gara:0,gare:cfg.gare||4,cc:cfg.cc??1,scr:cfg.scr?1:0,ps:cfg.ps||[0,1,2,3],rid:0,t0:0,tp:0,pil:[],ord:[],ris:[]});
export const piuNuovo=(a,b)=>!b||a.term>b.term||(a.term==b.term&&a.ver>b.ver);
const num=v=>typeof v=='number'&&isFinite(v),int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
export const nome=s=>String(s??'').replace(/[^\p{L}\p{N} ._'!?-]/gu,'').trim().slice(0,14);
// Quello che arriva dagli altri si controlla prima di usarlo
export function pulisci(S,nP){try{if(!S||typeof S!='object'||!/^[a-z0-9]{1,12}$/.test(S.tid)||!/^[A-Z]{4}$/.test(S.code)||!int(S.term,1,1e6)||!int(S.ver,1,1e7)||!['lobby','carica','gara','punti','fine'].includes(S.fase)||!int(S.gare,1,12)||!int(S.gara,0,S.gare-1)||!int(S.cc,0,3)||!int(S.rid,0,1e6)||!num(S.t0)||!num(S.tp)||!Array.isArray(S.pil)||S.pil.length>POSTI)return null;
 if(S.fase!='lobby'&&S.pil.length!=POSTI)return null;
 const perm=a=>Array.isArray(a)&&(a.length==0||(a.length==S.pil.length&&new Set(a).size==a.length&&a.every(i=>int(i,0,POSTI-1))));if(!perm(S.ord)||!perm(S.ris))return null;
 const pil=S.pil.map(p=>({id:String(p.id).slice(0,16),n:nome(p.n)||'Senza nome',c:p.c,pt:p.pt,u:p.u?1:0}));if(pil.some(p=>!int(p.c,0,nP-1)||!int(p.pt,0,999))||new Set(pil.map(p=>p.c)).size!=pil.length||new Set(pil.map(p=>p.id)).size!=pil.length)return null;
 return{tid:S.tid,code:S.code,term:S.term,ver:S.ver,fase:S.fase,gara:S.gara,gare:S.gare,cc:S.cc,scr:S.scr?1:0,ps:Array.isArray(S.ps)&&S.ps.length>=S.gare&&S.ps.every(i=>int(i,0,63))?S.ps.slice(0,12):[0,1,2,3,4,5,6,7,0,1,2,3].slice(0,S.gare),rid:S.rid,t0:S.t0,tp:S.tp,pil,ord:[...S.ord],ris:[...S.ris]}}catch{return null}}
const mesc=a=>{a=[...a];for(let i=a.length;i--;){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// umani: [{id,n,c}]. Chi c'era già tiene posto e punti; chi arriva prende il posto di un pilota del computer
export function iscrivi(S,umani,nomi){const pil=S.pil.map(p=>({...p}));
 for(const u of umani){let p=pil.find(q=>q.id==u.id);if(!p){if(pil.filter(q=>q.u).length>=POSTI)continue;if(pil.length<POSTI)pil.push(p={id:u.id,pt:0,u:1});else{p=pil.filter(q=>!q.u).sort((a,b)=>a.pt-b.pt)[0];if(!p)continue;p.id=u.id;p.pt=0;p.u=1}p.c=-1}p.n=nome(u.n)||'Senza nome';
  const occ=c=>pil.some(q=>q!=p&&q.c==c&&q.u);if(p.c!=u.c||occ(p.c)){let c=u.c;while(occ(c))c=(c+1)%nomi.length;const bot=pil.find(q=>q!=p&&!q.u&&q.c==c);p.c=c;if(bot)bot.c=-1}}
 const lib=()=>mesc(nomi.map((_,i)=>i).filter(i=>!pil.some(p=>p.c==i)));let l=lib();
 for(const p of pil)if(p.c<0){p.c=l.pop();p.n=nomi[p.c]}
 while(pil.length<POSTI){const c=l.pop();pil.push({id:'cpu'+pil.length,n:nomi[c],c,pt:0,u:0})}
 return pil}
export function griglia(S){const i=S.pil.map((_,i)=>i);if(!S.gara){const b=mesc(i.filter(i=>!S.pil[i].u)),u=mesc(i.filter(i=>S.pil[i].u));return[...b,...u]}return i.sort((a,b)=>S.pil[a].pt-S.pil[b].pt)}
export function assegna(S,ris){ris.forEach((i,p)=>S.pil[i].pt+=PUNTI[p]);S.ris=ris}
export const classifica=S=>S.pil.map((p,i)=>i).sort((a,b)=>S.pil[b].pt-S.pil[a].pt||S.ris.indexOf(a)-S.ris.indexOf(b));
// arbitro: vale chi lo dichiara col mandato più alto, a parità il nome più basso
export function arbitro(l){const c=l.filter(p=>p.vivo&&!p.via&&p.H);c.sort((a,b)=>b.H-a.H||(a.peer<b.peer?-1:1));return c[0]||null}
export function candidato(l){const c=l.filter(p=>p.vivo&&!p.via&&!p.pad);c.sort((a,b)=>a.peer<b.peer?-1:1);return c[0]||null}

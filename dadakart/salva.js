// Salvataggi sul dispositivo: due copie alternate con controllo, così una scrittura interrotta non perde tutto.
const K='dadakart.',som=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0};
let turno=0,mem={};
function leggi(k){try{const r=JSON.parse(localStorage[K+k]);if(r&&som(r.d)===r.c)return{n:r.n,v:JSON.parse(r.d)}}catch{}return null}
export function carica(){const c=[leggi('a'),leggi('b')].filter(Boolean).sort((x,y)=>y.n-x.n);if(c[0]){turno=c[0].n;mem=c[0].v||{}}return mem}
export function salva(p){Object.assign(mem,p);for(const k in mem)if(mem[k]===null)delete mem[k];try{const d=JSON.stringify(mem);turno++;localStorage[K+(turno%2?'a':'b')]=JSON.stringify({n:turno,c:som(d),d});return true}catch{return false}}
export const dati=()=>mem;

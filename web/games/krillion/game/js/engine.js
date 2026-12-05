"use strict";
/* parse(): "Name:pct~alias;..." or a "#"-ranked list "Name~alias;Name2;..." (most to least likely; pct comes from a rank curve, the last entry is the One in a Krillion). */
function parse(s){const rk=s[0]==="#",sx=rk&&s[1]==="@",a=s.slice(rk?(sx?2:1):0).split(";"),n=a.length,seen=new Set();return a.map((x,i)=>{let nm,p,al;if(rk){[nm,...al]=x.split("~");p=i===n-1?1.5:+(3+52*Math.exp(-i/(n/6))).toFixed(1)}else{const[q,r]=x.split(":");nm=q;[p,...al]=r.split("~");p=+p}
const ks=[nm,...al].map(norm);ks.forEach(k=>seen.add(k));
if(sx){const w=nm.split(" ");for(let j=1;j<w.length;j++){const k=norm(w.slice(j).join(" "));if(k&&!seen.has(k)){seen.add(k);ks.push(k)}}}
return{name:nm,pct:p,keys:ks}})}
/* Each category has exactly ONE "One in a Krillion" answer: its single rarest entry (under 3%). */
const CATS=RAW.map(([tag,title,s])=>{const items=parse(s);const k=items.reduce((m,i)=>i.pct<m.pct?i:m);items.forEach(i=>{if(i!==k&&i.pct<3)i.pct=3});return{tag,title,items,k}});
const tierOf=(i,c)=>i===c.k&&i.pct<3?"krillion":i.pct<10?"deep":i.pct<20?"rare":i.pct<30?"school":i.pct<40?"clever":"plank";
function lev(a,b){const m=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=m[0];m[0]=i;for(let j=1;j<=b.length;j++){const t=m[j];m[j]=Math.min(m[j]+1,m[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return m[b.length]}
/* exact match first, then plural/singular variants (so "egg" finds Eggs, "elf" finds Elfs), then typo-tolerant fuzzy match for 5+ letters */
function find(c,q){const v=[q];if(q.length>2){v.push(q+"s",q+"es");if(q.endsWith("s"))v.push(q.slice(0,-1));if(q.endsWith("es"))v.push(q.slice(0,-2));if(q.endsWith("ies"))v.push(q.slice(0,-3)+"y")}
 for(const w of v)for(const it of c.items)if(it.keys.includes(w))return it;if(q.length<5)return null;let best=null,bd=9;for(const it of c.items)for(const k of it.keys){if(k.length<5)continue;const d=lev(q,k);if(d<bd){bd=d;best=it}}return bd<=(q.length>=9?2:1)?best:null}
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hash=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
const shuf=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const dk=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const dayKey=()=>dk(new Date());
const dayNo=()=>{const n=new Date();return Math.round((new Date(n.getFullYear(),n.getMonth(),n.getDate())-new Date(2026,0,1))/864e5)+1};
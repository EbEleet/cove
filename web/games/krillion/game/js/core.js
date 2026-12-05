"use strict";
const $=i=>document.getElementById(i);
const norm=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/^\s*the\s+/,"").replace(/\+/g,"plus").replace(/#/g,"sharp").replace(/&/g,"and").replace(/[^a-z0-9]/g,"");
/* restart a CSS animation by toggling its class */
const anim=(e,c)=>{e.classList.remove(c);void e.offsetWidth;e.classList.add(c)};
/* expanding ring from the middle of the screen, in a tier colour */
const ripple=(c)=>{if(RM)return;const d=document.createElement("div");d.className="rip";d.style.borderColor=c;document.body.appendChild(d);setTimeout(()=>d.remove(),1100)};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const TIERS={
 krillion:{n:"One in a Krillion",pt:100,m:1000,c:"#a855f7",sq:"🟪",r:"Only 1 answer · under 3%"},
 deep:{n:"Deep Cut",pt:85,m:850,c:"#38bdf8",sq:"🟦",r:"3–10%"},
 rare:{n:"Rare",pt:60,m:600,c:"#fbbf24",sq:"🟨",r:"10–20%"},
 school:{n:"Schooler",pt:30,m:300,c:"#34d399",sq:"🟩",r:"20–30%"},
 clever:{n:"Too Clever",pt:15,m:150,c:"#fb923c",sq:"🟧",r:"30–40%"},
 plank:{n:"Plankton",pt:10,m:100,c:"#94a3b8",sq:"⬜",r:"40%+"},
 pass:{n:"Pass",pt:0,m:0,c:"#fb7185",sq:"🟥",r:"Pass / time out"}};
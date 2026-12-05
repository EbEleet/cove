"use strict";
/* UI: legend, help, stats, modals, sound buttons, keys, title screen. Runs last: it starts the render loop and the first screen. */

$("helpBody").innerHTML=`<p>Each dive has <b>7 prompts</b> and <b>25 seconds</b> per prompt. Type <b>ONE</b> answer. The less common it is among divers, the more points you score and the deeper your sub dives (max 7,000 m).</p>`+Object.values(TIERS).map(T=>`<div class="mono sm" style="color:${T.c}">● ${T.n} · ${T.r} · ${T.pt} pts · +${T.m} m</div>`).join("")+`<p class="mu sm">Every prompt hides exactly ONE “One in a Krillion” answer: its single rarest entry. Unrecognized answers cost nothing, but the clock keeps ticking. The clock pauses while this window is open. Daily Dive is the same 7 prompts for everyone each day.</p><p class="mu sm">No spoilers: a prompt’s full ranked answer list is never shown mid-dive. Once all 7 are done, tap any prompt on the results screen to see every answer ranked. A pass or time-out earns 0 m, so the sub holds its depth.</p>`;
/* modals: lock the page behind them (inert), pause the prompt timer, hand focus back on close */
let lastF=null;
const anyM=()=>!!document.querySelector(".modal:not(.hid)");
const openM=id=>{if(!anyM())lastF=document.activeElement;pauseRun();$("wrap").inert=true;const m=$(id);m.classList.remove("hid");(m.querySelector("[data-x]")||m.querySelector("button")).focus()};
const closeM=m=>{m.classList.add("hid");if(anyM()){const o=document.querySelector(".modal:not(.hid)");(o.querySelector("[data-x]")||o.querySelector("button")).focus();return}
 $("wrap").inert=false;resumeRun();const f=S.ph==="answer"?$("inp"):lastF;if(f&&f.focus)f.focus({preventScroll:true});lastF=null};
function showStats(){const T=ST.tiers,c=(b,l)=>`<div><b>${b}</b><span class="sm mu">${l}</span></div>`;
 $("statsBody").innerHTML=`<div class="cards mono">${c(ST.dives,"DIVES")+c(ST.best.toLocaleString()+"m","BEST DEPTH")+c(ST.krill,"KRILLIONS")+c("🔥"+liveStreak(),"DAILY STREAK")+c(ST.maxStreak,"BEST STREAK")+c(ST.dives?Math.round(ST.pts/ST.dives):0,"AVG SCORE")}</div>`+Object.keys(TIERS).map(k=>`<div class="mono sm" style="color:${TIERS[k].c}">${TIERS[k].n}: ${T[k]||0}</div>`).join("");if($("statsM").classList.contains("hid"))openM("statsM")}
$("bStats").onclick=showStats;$("bHelp").onclick=()=>openM("helpM");
$("reset").onclick=()=>ask("CLEAR ALL LOGS?","This wipes every dive log, your streak, today’s Daily result and any Unlimited dive in progress.","CLEAR",()=>{try{localStorage.removeItem(SK)}catch(e){}Object.assign(ST,{dives:0,best:0,krill:0,streak:0,maxStreak:0,last:"",pts:0,tiers:{},daily:null,recent:[],free:null,mode:"daily"});showStats();toast("Logs cleared")});
document.querySelectorAll(".modal").forEach(m=>m.onclick=e=>{if(e.target===m||e.target.hasAttribute("data-x"))closeM(m)});
/* sound buttons */
const sndUI=()=>{$("bMute").textContent=AU.mute?"🔇":"🔊";$("bMusic").classList.toggle("off",!AU.music||AU.mute);$("bMusic").setAttribute("aria-pressed",String(AU.music&&!AU.mute))};
$("bMute").onclick=()=>{AU.init();AU.setMute(!AU.mute);AU.musicState();sndUI()};
$("bMusic").onclick=()=>{AU.init();if(AU.mute)AU.setMute(false);AU.setMusic(!AU.music);sndUI()};sndUI();
/* mode buttons: tapping the mode you're already in does nothing (it used to restart the dive) */
$("mDaily").onclick=()=>{if(S.mode!=="daily"||S.ph==="idle")start("daily")};
$("mFree").onclick=()=>{if(S.mode!=="free"||S.ph==="idle"||S.ph==="end")start("free")};
/* tiny sounds + particles on buttons / typing; pause audio when the tab is hidden */
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("button");if(b){AU.click();popAt(e.clientX,e.clientY,"#5ee7f2",6)}});
document.addEventListener("pointerover",e=>{const b=e.target.closest&&e.target.closest("button");if(b&&b!==sndUI.last&&e.pointerType==="mouse")AU.hover();sndUI.last=b});
$("inp").addEventListener("input",e=>{if(e.inputType&&e.inputType.startsWith("insert")){AU.key();const r=$("inp").getBoundingClientRect();popAt(r.left+Math.min(r.width-20,24+$("inp").value.length*13),r.top+6,"#bff0ff",1)}});
document.addEventListener("visibilitychange",()=>{if(AU.c){if(document.hidden)AU.c.suspend();else AU.c.resume()}});
addEventListener("pointerdown",e=>{AU.init();if(e.target.closest("button")||anyM())return;});
/* keys: ENTER dives / skips the dive, ESC closes a modal, or passes when pressed twice within 1.6 s */
addEventListener("keydown",e=>{AU.init();const mo=anyM()&&document.querySelector(".modal:not(.hid)");
 if(document.body.classList.contains("titled")){if(e.key==="Escape"&&mo){closeM(mo);return}if(e.key==="Enter"&&!mo&&!e.repeat&&!e.target.closest("button")){e.preventDefault();leaveTitle("daily")}return}
 if(e.key==="Escape"){if(mo){closeM(mo);return}
  if(S.ph==="answer"){if(Date.now()-S.escT<1600){S.escT=0;resolve(null,"PASSED")}else{S.escT=Date.now();hint(1);AU.tick();setTimeout(()=>{if(S.escT&&Date.now()-S.escT>=1550){S.escT=0;hint()}},1600)}}
  return}
 if(e.key==="Enter"&&!e.repeat&&!mo&&S.ph==="reveal"&&!e.target.closest("button")){e.preventDefault();next()}});
/* ---- title / home screen: shows on load and whenever ⌂ is pressed; the buttons say whether a dive can be continued ---- */
function runState(){const dl=ST.daily&&ST.daily.day===dayKey()?ST.daily:null,fr=ST.free&&Array.isArray(ST.free.qs)&&ST.free.h&&ST.free.h.length<7?ST.free:null;
 return{done:!!(dl&&!dl.p),dIn:!!(dl&&dl.p),dN:dl?dl.h.length:0,fIn:!!fr,fN:fr?fr.h.length:0}}
function title(){
 const r=runState();clearRun();S.ph="idle";S.rv=0;
 document.body.classList.add("titled");const t=$("title");t.classList.remove("hid","out");$("end").classList.add("hid");
 $("logo").innerHTML="KRILLION".split("").map((ch,i)=>`<span style="--k:${i}">${ch}</span>`).join("");
 $("tSub").textContent="DAILY DIVE #"+dayNo();
 $("tDive").textContent=r.done?"TODAY’S RESULTS ▸":r.dIn?`CONTINUE DAILY · ${r.dN}/7 ▸`:"DIVE ▸";
 $("tDive").classList.toggle("long",r.done||r.dIn);$("tFree").textContent=r.fIn?`CONTINUE UNLIMITED · ${r.fN}/7`:"UNLIMITED";
 const td=ST.daily&&ST.daily.day===dayKey()&&!ST.daily.p?ST.daily.h:null;
 $("tStat").innerHTML=td?`<span>TODAY</span>${td.map(x=>`<i style="background:${TIERS[x.t].c}"></i>`).join("")}<b>${td.reduce((a,x)=>a+TIERS[x.t].m,0).toLocaleString()} m</b>`:"";
 $("tStat").classList.toggle("hid",!td);
 $("tMeta").textContent=ST.dives?`BEST ${ST.best.toLocaleString()} m · 🔥 ${liveStreak()} DAY STREAK · ${ST.krill} KRILLIONS`:"7 PROMPTS · 25 SECONDS · HOW DEEP CAN YOU GO?";
 $("tCue").textContent=r.done?`next daily in ${cdLeft()}`:r.dIn?"your daily is waiting · the timer kept running":"enter to dive · rarer answers sink deeper";
 $("tSnd").textContent=AU.mute?"🔇":"🔊";
 setDepth(0,1200);setTimeout(()=>{if(document.body.classList.contains("titled"))$("tDive").focus({preventScroll:true})},900)}
const cdLeft=()=>{const n=new Date(),s=Math.max(0,Math.floor((new Date(n.getFullYear(),n.getMonth(),n.getDate()+1)-n)/1000));return`${s/3600|0}h ${String(s%3600/60|0).padStart(2,"0")}m`};
function leaveTitle(mode){if(!document.body.classList.contains("titled")||$("title").classList.contains("out"))return;
 AU.init();AU.whoosh();$("title").classList.add("out");
 setTimeout(()=>{$("title").classList.add("hid");document.body.classList.remove("titled");begin(mode)},RM?0:620)}
$("tDive").onclick=()=>leaveTitle("daily");$("tFree").onclick=()=>leaveTitle("free");
$("tHelp").onclick=()=>openM("helpM");$("tStats").onclick=showStats;$("bHome").onclick=goHome;
$("tSnd").onclick=()=>{AU.init();AU.setMute(!AU.mute);AU.musicState();sndUI();$("tSnd").textContent=AU.mute?"🔇":"🔊"};
/* boot: always land on the home screen (a dive in progress shows up there as CONTINUE) */
requestAnimationFrame(loop);window.__kb=1;
title();wipeGo(WC,1,null,[0,800]);

"use strict";
/* Game flow: home screen (ui.js) → begin() → load() prompt → resolve() tier + Krillion/Deep Cut sequence → reveal() card (no ranked list) → next() DIVE cinematic → load() … → showEnd() results (ranked lists behind a tap).
   Phases in S.ph: idle · answer · reveal · dive · next · end.
   A run in progress is saved after every step (daily → ST.daily, unlimited → ST.free), so a refresh resumes it. */
var S={rv:0,seq:null,day:"",dno:0,mode:"daily",qs:[],i:0,h:[],ph:"idle",end:0,last:0,tm:0,cd:0,at:0,paused:false,rem:0,escT:0,dv:0};
const total=()=>S.h.reduce((s,x)=>s+TIERS[x.t].m,0),pts=()=>S.h.reduce((s,x)=>s+TIERS[x.t].pt,0);
const toast=m=>{const d=document.createElement("div");d.className="toast";d.textContent=m;$("toasts").appendChild(d);setTimeout(()=>d.remove(),2600)};
const shake=big=>{const w=$("wrap");w.classList.remove("shk","shk2");void w.offsetWidth;w.classList.add(big?"shk2":"shk")};
const flash=()=>anim($("flash"),"go");
/* numbers that count up (data-n = target, data-p/data-s = prefix/suffix) */
const countUp=(e,ms,delay)=>{if(RM)return;const to=+e.dataset.n,p=e.dataset.p||"",s=e.dataset.s||"";if(!to)return;e.textContent=p+0+s;
 setTimeout(()=>{const t0=performance.now(),f=n=>{const k=Math.min(1,(n-t0)/ms);e.textContent=p+Math.round(to*(1-Math.pow(1-k,3))).toLocaleString()+s;if(n-(e._t||0)>70&&k<1){e._t=n;AU.count()}if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)},delay)};
/* text decodes out of random glyphs, left to right */
const GL="▓▒░#%&@$*+=?/<>";
function scramble(el,txt){clearInterval(el._sc);if(RM){el.textContent=txt;return}const t0=performance.now(),dur=380+txt.length*14;
 el._sc=setInterval(()=>{const k=(performance.now()-t0)/dur;if(k>=1){el.textContent=txt;clearInterval(el._sc);return}const n=Math.floor(txt.length*k);el.textContent=txt.slice(0,n)+txt.slice(n).replace(/\S/g,()=>GL[Math.random()*GL.length|0])},33)}
const WC=[8,14,52],KP=["#d19bff","#ffb3e8","#5ee7f2","#fbbf24"];
function pips(just){const n=pts(),sc=$("score"),up=n>+sc.textContent;sc.textContent=n;if(up)anim(sc,"bump");
 $("pips").innerHTML=S.qs.map((_,k)=>{const h=S.h[k];return`<i class="${k===S.i&&!h?"cur":""}${just&&h&&k===S.h.length-1?" fresh":""}" style="${h?`background:${TIERS[h.t].c};box-shadow:0 0 10px ${TIERS[h.t].c}`:""}"></i>`}).join("")}
/* seven prompts, no repeated tag until every tag is used */
function pick7(r,avoid){const seen=new Set(),out=[],rest=[],sh=shuf(CATS,r),av=avoid||new Set();for(const c of sh.filter(c=>!av.has(c.title)).concat(sh.filter(c=>av.has(c.title)))){if(out.length<7&&!seen.has(c.tag)){seen.add(c.tag);out.push(c)}else rest.push(c)}return out.concat(rest).slice(0,7)}
/* save the run in progress (end = this prompt's deadline, only while answering) */
function persist(end){const o={h:S.h.slice(),p:1};if(end)o.end=end;
 o.qs=S.qs.map(q=>q.title);if(S.mode==="daily"){o.day=S.day;ST.daily=o}else ST.free=o;ST.mode=S.mode;save()}
function hint(arm){const e=$("hint");e.textContent=arm?"PRESS ESC AGAIN TO PASS":"ENTER = dive · ESC ×2 = pass";e.classList.toggle("arm",!!arm)}
function clearRun(){clearInterval(S.tm);clearInterval(S.cd);clearSeq();clearTimeout(S.dv);S.paused=false;document.body.classList.remove("crit","diving");$("meter").classList.remove("live")}
/* start(): mode switches go through the pixel curtain. opt.first = page load (curtain only uncovers), opt.fresh = always a new Unlimited dive */
function start(mode,opt){opt=opt||{};
 if(opt.first){begin(mode,opt);wipeGo(WC,1,null,[0,800]);return}
 if(wipeBusy())return;
 const go=()=>{clearRun();S.ph="next";AU.whoosh();MU.tension(0);wipeGo(WC,1,()=>begin(mode,opt))};
 if(S.mode==="daily"&&mode!=="daily"&&(S.ph==="answer"||S.ph==="reveal"))ask("LEAVE TODAY’S DIVE?","Your Daily is saved, but this prompt’s timer keeps running while you’re away.","LEAVE",go);
 else go()}
/* a saved Daily keeps the exact prompts it started with, even if the question pool changes mid-day */
function dayQs(dl){const q=dl&&Array.isArray(dl.qs)?dl.qs.map(t=>CATS.find(c=>c.title===t)):null;return q&&q.length===7&&q.every(Boolean)?q:pick7(rng(hash("krillion"+S.day)))}
function begin(mode,opt){opt=opt||{};
 clearRun();clearSeq();S.rv=0;S.mode=mode;ST.mode=mode;S.day=dayKey();S.dno=dayNo();save();
 $("mDaily").classList.toggle("on",mode==="daily");$("mFree").classList.toggle("on",mode==="free");
 $("dayLbl").textContent=mode==="daily"?"DAILY DIVE #"+S.dno:"UNLIMITED DIVE";
 let end=0;
 if(mode==="daily"){const dl=ST.daily&&ST.daily.day===dayKey()?ST.daily:null;
  S.qs=dayQs(dl);if(dl&&!dl.p){S.h=dl.h;showEnd(true);return}
  S.h=dl?dl.h.slice():[];end=dl&&dl.end||0}
 else{const fr=!opt.fresh&&ST.free&&Array.isArray(ST.free.qs)?ST.free:null,qs=fr?fr.qs.map(t=>CATS.find(c=>c.title===t)):null;
  if(fr&&qs.length===7&&qs.every(Boolean)&&fr.h.length<7){S.qs=qs;S.h=fr.h.slice();end=fr.end||0}
  else{S.qs=pick7(Math.random,new Set(ST.recent||[]));S.h=[];const ts=S.qs.map(q=>q.title);ST.recent=(ST.recent||[]).filter(t=>!ts.includes(t)).concat(ts).slice(-21);ST.free=null;save()}}
 S.i=S.h.length;if(S.i>=7){showEnd(false);return}
 $("end").classList.add("hid");$("play").classList.remove("hid");setDepth(total(),900);bubbles(25);load(end)}
function load(end){
 const c=S.qs[S.i];S.ph="answer";S.escT=0;hint();
 $("pNum").textContent=$("hNum").textContent=`PROMPT ${S.i+1} OF 7`;$("pTag").textContent=c.tag;pips();
 anim($("prompt"),"in");scramble($("pTitle"),c.title);
 $("ban").classList.add("hid");$("rev").classList.add("hid");$("form").classList.remove("hid");$("inp").value="";
 if(S.i)scrollTo({top:0,behavior:"smooth"});$("inp").focus({preventScroll:true});
 S.end=end||Date.now()+25000;S.last=26;clearInterval(S.tm);persist(S.end);
 AU.ping();S.tm=setInterval(tick,100);tick()}
function tick(){if(S.paused)return;const l=Math.max(0,S.end-Date.now()),s=Math.ceil(l/1000);
 $("form").style.setProperty("--t",l/25000);$("tRing").style.strokeDashoffset=138.2*(1-l/25000);$("tNum").textContent=s;$("form").classList.toggle("low",s<=8);
 const cr=s<=5&&S.ph==="answer";$("form").classList.toggle("crit",cr);document.body.classList.toggle("crit",cr);
 if(s!==S.last){S.last=s;if(s<=5&&s>0){AU.tick();AU.beat()}}MU.tension(cr);if(l<=0){clearInterval(S.tm);resolve(null,"TIME OUT")}}
/* timer pauses while a modal is open (ui.js calls these) */
function pauseRun(){if(S.ph!=="answer"||S.paused)return;S.paused=true;S.rem=Math.max(0,S.end-Date.now());clearInterval(S.tm);MU.tension(0)}
function resumeRun(){if(!S.paused)return;S.paused=false;S.end=Date.now()+S.rem;persist(S.end);S.tm=setInterval(tick,100);tick()}
$("form").onsubmit=e=>{e.preventDefault();if(S.ph!=="answer"||S.paused)return;const raw=$("inp").value,q=norm(raw);if(!q)return;const m=find(S.qs[S.i],q);
 AU.submit();const r=$("inp").getBoundingClientRect();popAt(r.left+r.width/2,r.top+r.height/2,"#5ee7f2",14);
 if(m)resolve(m,0,raw);else{AU.buzz();shudder(.7);anim($("flashBad"),"go");$("ban").classList.remove("hid");anim($("ban"),"in");const i=$("inp");i.classList.remove("err");void i.offsetWidth;i.classList.add("err")}};
$("pass").onclick=()=>resolve(null,"PASSED");
/* ---- reveal: the tier lands right after you answer (with the Krillion / Deep Cut sequences), but the ranked answer list stays hidden: it only lives on the results screen, behind a tap ---- */
function resolve(it,lbl,typed){
 if(S.ph!=="answer"||S.paused)return;S.ph="reveal";clearInterval(S.tm);document.body.classList.remove("crit");$("form").classList.remove("crit");MU.tension(0);MU.duck();
 const c=S.qs[S.i],t=it?tierOf(it,c):"pass",T=TIERS[t],o={t,ans:it?it.name:lbl,pct:it?it.pct:0,title:c.title};
 if(it&&typed&&norm(typed)!==norm(it.name))o.ty=typed.trim().slice(0,40);
 S.h.push(o);persist();$("form").classList.add("hid");$("ban").classList.add("hid");if(t!=="krillion")pips(1);
 if(t==="krillion"){/* the takeover handles every hit itself: total blackout first, nothing else may fire */}
 else if(T.m){AU.rumble();shake(t==="deep");sonar(T.c,{deep:3,rare:2}[t]||1);shock({deep:4,rare:3}[t]||2);bubbles(Math.round(10+T.m/14));lunge({deep:4.5,rare:3.5,school:2.5,clever:2,plank:1.4}[t])}
 else{AU.buzz();shudder();AU.creak()}
 const wait=RM?0:t==="krillion"?takeover():t==="deep"?deepCut(it.name):0;S.at=Date.now()+wait;
 /* the sub sinks WHILE the rarity is revealed: on the Krillion hit, as the Deep Cut word drops, or with the card for everything else */
 clearTimeout(S.skT);S.sunk=false;S.skT=setTimeout(sink,RM?0:t==="krillion"?KR_HIT:t==="deep"?180:wait);
 S.rvT=setTimeout(()=>{if(S.ph==="reveal"&&S.h.length===S.i+1)reveal(it,lbl,typed,c,t)},wait)}
/* One in a Krillion: the game fades to pure black and goes silent... then it all flashes back in black-and-white static,
   KRILLION slams in letter by letter, rays turn, shockwaves roll out, the krill swarm bursts. No confetti, just aura. */
const KR_HIT=1250,KR_LEN=4600;
function takeover(){S.ovUntil=Date.now()+KR_LEN;const k=$("kroll");anim(k,"go");krStatic(KR_LEN);document.body.classList.add("krb");
 AU.beat();setTimeout(()=>AU.beat(),520);setTimeout(()=>AU.beat(),900);setTimeout(()=>AU.riser(),420);
 setTimeout(()=>{document.body.classList.add("mono");AU.boom();AU.aura();AU.rumble();shock(7);shake(true);sonar("#ffffff",4);krillSwarm(700);lunge(6);bubbles(60)},KR_HIT);
 setTimeout(()=>{krillBurst();for(let i=0;i<12;i++)setTimeout(()=>auraUp(10),i*110)},KR_HIT+700);
 setTimeout(()=>AU.sparkle(),KR_HIT+900);setTimeout(()=>AU.glint(),KR_HIT+1700);
 setTimeout(()=>document.body.classList.remove("mono","krb"),KR_LEN-500);return KR_LEN-250}
/* black-and-white TV static, drawn small and scaled up (cheap), only while the takeover runs */
function krStatic(ms){const cv=$("krSt");if(!cv||RM)return;const x=cv.getContext("2d"),w=cv.width,h=cv.height,img=x.createImageData(w,h),u=new Uint32Array(img.data.buffer),t0=performance.now();
 cancelAnimationFrame(krStatic.r);const f=n=>{if(n-t0>ms){x.clearRect(0,0,w,h);return}for(let i=0;i<u.length;i++){const v=Math.random()*255|0;u[i]=0xff000000|v<<16|v<<8|v}
  /* a rolling bright band, like a detuned TV */const by=((n-t0)/9)%(h+20)-10;for(let y=Math.max(0,by|0);y<Math.min(h,by+5);y++)for(let i=y*w;i<y*w+w;i++)u[i]|=0xffc0c0c0;
  x.putImageData(img,0,0);krStatic.r=requestAnimationFrame(f)};krStatic.r=requestAnimationFrame(f)}
/* Deep Cut: the answer drops into a spotlight and sinks away trailing bubbles, light streaks cross it, then the card */
function deepCut(word){S.ovUntil=Date.now()+1750;$("dcWord").textContent=`“${word.toUpperCase()}”`;anim($("dcut"),"go");AU.deep();
 setTimeout(()=>{sonar("#7dd3fc",2);shock(3)},260);setTimeout(()=>AU.glint(),760);setTimeout(()=>AU.glint(),1130);return 1700}
function reveal(it,lbl,typed,c,t){
 const T=TIERS[t],r=$("rev"),last=S.i>=6;if(t==="krillion")pips(1);
 AU.chime(t);setTimeout(()=>AU.stamp(),160);ripple(T.c);if(t==="krillion"||t==="deep")setTimeout(()=>AU.sparkle(),300);
 if(t!=="krillion")burst(T.c,{deep:70,rare:50,school:34,clever:20,plank:12,pass:0}[t]);else burst("#ffffff",40);
 const ans=it?it.name:lbl==="TIME OUT"?"Time’s up!":"Passed",btn=last?"VIEW DIVE LOG ▸":"NEXT PROMPT ▸";
 r.style.setProperty("--tc",T.c);r.className="glass rv"+(t==="krillion"?" kr":"");
 r.innerHTML=`<span class="badge mono" style="color:${T.c};border-color:${T.c}">${T.n}</span><h3 class="ans${t==="krillion"?" glitch":""}" data-text="${esc(ans)}">${esc(ans)}</h3>`
 +(it?`<div class="mono mu">${it.pct}% of divers said this</div>${typed&&norm(typed)!==norm(it.name)?`<div class="mono mu sm">counted “${esc(typed.trim())}” as ${esc(it.name)}</div>`:""}`:`<div class="mono mu">No answer logged · the sub holds its depth</div>`)
 +`<div class="pts mono"><b data-n="${T.pt}" data-p="+" data-s=" pts">+${T.pt} pts</b><b data-n="${T.m}" data-p="+" data-s=" m" style="color:${T.c}">+${T.m.toLocaleString()} m</b></div>`
 +`<button id="nx" class="go dsp">${btn}</button><div class="mono sm mu">full ranked answers unlock on the results screen</div>`;
 $("nx").onclick=next;r.classList.remove("hid");r.querySelectorAll("[data-n]").forEach((e,i)=>countUp(e,650,380+i*120));r.scrollIntoView({behavior:"smooth",block:"nearest"})}
/* ---- the sink runs alongside the reveal (UI stays up); a pass or time-out earns 0 m, so nothing moves ---- */
function sink(){S.sunk=true;const to=total(),m=to-shown;if(m<1){setDepth(to,0);return}
 const ms=RM?0:Math.min(2300,900+m*1.3);S.sinkTo=Date.now()+ms+300;AU.dive(m);setDepth(to,ms);bubbles(Math.round(12+m/30))}
/* next prompt: if the sink is still finishing it just keeps going under the new prompt */
function next(){
 if(S.ph!=="reveal"||Date.now()-S.at<600||wipeBusy()||$("rev").classList.contains("hid"))return;
 clearTimeout(S.skT);if(!S.sunk)sink();
 S.ph="next";AU.whoosh();S.i++;if(S.i<7)load();else showEnd(false)}
const RK=[[7000,"Krillion Legend"],[5000,"Hadal Explorer"],[3500,"Abyssal Submaster"],[2000,"Midnight Navigator"],[1000,"Twilight Diver"],[0,"Surface Paddler"]];
function rowHTML(x,i,open){const T=TIERS[x.t];
 if(!open)return`<button type="button" class="rwb" disabled><b class="mono mu">${i+1}</b><div><strong class="mu">• • •</strong><small>${esc(x.title)}</small></div><em class="mu">?</em><span class="cv"></span></button><div class="rk hid"></div>`;
 return`<button type="button" class="rwb" aria-expanded="false" title="Show every answer, ranked"><b class="mono mu">${i+1}</b><div><strong>${esc(x.ans)}</strong><small>${esc(x.title)}${x.ty?` · you typed “${esc(x.ty)}”`:""}</small></div><em style="color:${T.c}">${T.n}<small>${x.t==="pass"?"":x.pct+"% · "}+${T.m.toLocaleString()} m</small></em><span class="cv">▾</span></button><div class="rk hid"></div>`}
/* the full ranked answer list for one prompt, built only when the player opens it (so nothing is spoiled by default) */
function ranked(x){const c=CATS.find(k=>k.title===x.title);if(!c)return`<p class="mu sm">This prompt isn’t in the game any more.</p>`;
 const it=[...c.items].sort((a,b)=>b.pct-a.pct),mx=it[0].pct;
 return`<ol>${it.map((a,j)=>{const T=TIERS[tierOf(a,c)];return`<li class="${a.name===x.ans?"me":""}${a===c.k?" kk":""}"><span class="mono mu">${j+1}</span><b>${a===c.k?"✦ ":""}${esc(a.name)}</b><i style="--w:${Math.max(3,a.pct/mx*100)}%;background:${T.c}"></i><em class="mono" style="color:${T.c}">${a.pct}%</em></li>`}).join("")}</ol>`}
function clearSeq(){clearTimeout(S.rvT);clearTimeout(S.skT);S.seq=null}
function showEnd(old){
 clearRun();S.ph="end";const h=S.h,d=total(),p=pts(),kc=h.filter(x=>x.t==="krillion").length,rank=RK.find(r=>d>=r[0])[1],hi=d>=5000;
 if(!old)record(h,d,p,kc);setDepth(d,old?1800:600);S.i=7;pips();$("hNum").textContent="DIVE COMPLETE";
 const bd=[];if(kc)bd.push(`✦ ${kc}× One in a Krillion`);if(!h.some(x=>x.t==="pass"))bd.push("🎯 No Passes");if(h.filter(x=>x.t==="krillion"||x.t==="deep").length>=4)bd.push("🔱 Deep Cut Diver");if(d>=7000)bd.push("👑 Trench Floor Reached");if(h.every(x=>x.t==="plank"))bd.push("🦐 Pure Plankton");
 const share=`Krillion ${S.mode==="daily"?"Daily Dive #"+S.dno:"Dive"} 🦐\n${h.map(x=>TIERS[x.t].sq).join("")}\n${d.toLocaleString()} m · ${p}/700 pts · ${rank}`;
 $("end").className="glass en hid"+(hi?" hi":"");
 $("end").innerHTML=`<span class="chip mono">DIVE COMPLETE${old?" · TODAY’S RESULT":""}</span><h3 class="dsp${hi?" glitch":""}" data-text="${rank}">${rank}</h3>`
 +`<div class="tiles">${h.map((x,i)=>`<i class="lit" style="--k:${i};--c:${TIERS[x.t].c}" title="${TIERS[x.t].n}"></i>`).join("")}</div>`
 +`<div class="stat mono"><span data-n="${d}" data-s=" m">${d.toLocaleString()} m</span><span data-n="${p}" data-s=" pts">${p} pts</span></div><div class="mono mu sm">${zoneOf(d)[1].toUpperCase()}</div>`
 +`<div class="mono mu sm spl">tap a prompt to see every answer ranked · spoilers inside</div>`
 +`<div class="tbl">${h.map((x,i)=>`<div class="rw shown t-${x.t}" data-i="${i}" style="--k:${i}">${rowHTML(x,i,1)}</div>`).join("")}</div>`
 +`<div class="bdg">${bd.map((x,j)=>`<span style="--k:${j}">${x}</span>`).join("")}</div><div class="row"><button class="go dsp" id="shr">SHARE DIVE LOG</button><button id="again">${S.mode==="daily"?"Dive again · Unlimited":"Play another dive"}</button><button id="eHome">⌂ Home</button></div>`
 +(S.mode==="daily"?`<div class="mono mu sm">NEXT DAILY DIVE IN <b id="cdn"></b></div>`:"");
 $("end").querySelector(".tbl").onclick=e=>{const b=e.target.closest(".rwb");if(!b)return;const r=b.parentNode,k=r.querySelector(".rk"),op=k.classList.contains("hid");
  if(op&&!k.innerHTML)k.innerHTML=ranked(S.h[+r.dataset.i]);k.classList.toggle("hid",!op);b.setAttribute("aria-expanded",String(op));r.classList.toggle("open",op);if(op)AU.bub()};
 $("shr").onclick=()=>copy(share);$("again").onclick=()=>start("free",{fresh:1});$("eHome").onclick=goHome;
 $("play").classList.add("hid");$("end").classList.remove("hid");$("end").querySelectorAll("[data-n]").forEach((e,i)=>countUp(e,1200,old?300:1500+i*200));
 if($("cdn")){cdTick();S.cd=setInterval(cdTick,1000)}
 if(!old){h.forEach((x,i)=>setTimeout(()=>AU.tile(i,x.t),500+i*140));
  setTimeout(()=>{burst("#fbbf24",hi?120:50);AU.chime(hi?"krillion":"rare");AU.fanfare(d);MU.finale(d);if(hi)shock(5)},1400);
  if(d>=3500&&!RM)for(let i=0;i<7;i++)setTimeout(()=>{confetti(KP,40);AU.sparkle()},1600+i*420)}
 scrollTo({top:0,behavior:"smooth"})}
/* ---- home screen: back to the title from anywhere (a run in progress stays saved) ---- */
function goHome(){if(wipeBusy()||document.body.classList.contains("titled"))return;
 const go=()=>{clearSeq();clearRun();S.ph="idle";AU.whoosh();MU.tension(0);wipeGo(WC,1,()=>{$("end").classList.add("hid");title()})};
 if(S.ph==="answer")ask("BACK TO THE SURFACE?","Your dive is saved, but this prompt’s timer keeps running while you’re away.","HOME",go);else go()}
function cdTick(){const n=new Date(),s=Math.max(0,Math.floor((new Date(n.getFullYear(),n.getMonth(),n.getDate()+1)-n)/1000)),f=v=>String(v).padStart(2,"0"),e=$("cdn");if(!e)return;if(S.day!==dayKey()){clearInterval(S.cd);e.parentNode.innerHTML=`<button class="go dsp" id="newD">NEW DAILY DIVE READY ▸</button>`;$("newD").onclick=()=>start("daily");return}e.textContent=`${f(s/3600|0)}:${f(s%3600/60|0)}:${f(s%60)}`}
function record(h,d,p,kc){ST.dives++;ST.best=Math.max(ST.best,d);ST.krill+=kc;ST.pts+=p;h.forEach(x=>ST.tiers[x.t]=(ST.tiers[x.t]||0)+1);
 if(S.mode==="daily"){const [yy,mm,dd]=S.day.split("-").map(Number),y=new Date(yy,mm-1,dd-1);ST.streak=ST.last===dk(y)?ST.streak+1:1;ST.last=S.day;ST.maxStreak=Math.max(ST.maxStreak,ST.streak);ST.daily={day:S.day,h,qs:S.qs.map(q=>q.title)}}else ST.free=null;save()}
async function copy(t){try{await navigator.clipboard.writeText(t);toast("Dive log copied!")}catch(e){const x=document.createElement("textarea");x.value=t;document.body.appendChild(x);x.select();try{document.execCommand("copy");toast("Dive log copied!")}catch(_){toast("Couldn’t copy. Select the text manually.")}x.remove()}}
/* in-game confirm (replaces the browser's confirm box) */
function ask(title,body,yes,cb){$("askT").textContent=title;$("askB").textContent=body;$("askY").textContent=yes;$("askY").onclick=()=>{closeM($("askM"));cb()};openM("askM")}

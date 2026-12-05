"use strict";
/* Depth model. Depths are real metres. The sea is drawn on a nonlinear "screens" scale (ZU) so every zone gets its own stretch of screen:
   U(d) = depth in screens, Uinv(u) = back to metres. Zone labels, water colour, light, creatures, walls and the floor all key off the same metres.
   This file must load BEFORE ocean.js / life.js (they call U at start-up). */
const ZN=[[0,"Sunlight Zone"],[200,"Twilight Zone"],[1000,"Midnight Zone"],[4000,"Abyssal Plain"],[6000,"Hadal Trench"],[7000,"Trench Floor"]];
const ZU=[0,1.2,2.6,5,6.8,8.2],FLU=8.3;
const ZF=["Warm, bright and crowded","Last light fades. Many animals glow","No sunlight. Life makes its own","Near freezing and crushing pressure","The walls close in","The bottom. Hot vents feed odd life"];
const U=d=>{d=Math.max(0,Math.min(7000,d));for(let i=1;i<ZN.length;i++)if(d<=ZN[i][0])return ZU[i-1]+(ZU[i]-ZU[i-1])*(d-ZN[i-1][0])/(ZN[i][0]-ZN[i-1][0]);return ZU[5]};
const Uinv=u=>{if(u<=0)return 0;for(let i=1;i<ZN.length;i++)if(u<=ZU[i])return ZN[i-1][0]+(ZN[i][0]-ZN[i-1][0])*(u-ZU[i-1])/(ZU[i]-ZU[i-1]);return 7000};
const zoneOf=d=>{let z=ZN[0];for(const q of ZN)if(d>=q[0])z=q;return z};
const zi=d=>{let k=0;ZN.forEach((q,i)=>{if(d>=q[0])k=i});return k};
/* readouts: pressure (atm), temperature (C), daylight (%) */
const press=d=>1+d/10,temp=d=>2+18*Math.exp(-d/350),light=d=>100*Math.exp(-d/32),amb=d=>Math.exp(-d/150);
let shown=0,twRaf=0,zPrev=0,bnT=0;
const diving=()=>typeof S!=="undefined"&&(S.ph==="dive"||S.sinkTo>Date.now());
/* crossing into a deeper zone during a long sink slides a banner across the screen */
function banner(i){if(RM)return;const b=$("zoneBn");b.classList.toggle("low",S.ph==="reveal");b.querySelector("b").textContent=ZN[i][1];b.querySelector("em").textContent=ZN[i][0].toLocaleString()+" m · "+ZF[i];anim(b,"go");AU.zone();sonar("#5ee7f2",2);shock(3);anim($("meter"),"hit")}
const PV={r:-1,env:"",g:-1,deep:null,dk:-1,zn:""},DKE=[$("vig"),document.querySelector(".grain")].filter(Boolean);
function paint(d){dpT=d;const r=Math.round(d);
 if(r!==PV.r){PV.r=r;const t=r.toLocaleString();$("depthTx").textContent=t+"m";if(diving())$("mDepth").textContent=t+" m";
  const env=Math.round(press(d)).toLocaleString()+" ATM · "+Math.round(temp(d))+"°C · ☀"+(light(d)<.5?0:Math.round(light(d)))+"%";if(env!==PV.env){PV.env=env;$("envTx").textContent=env}}
 const zn=zoneOf(d)[1];if(zn!==PV.zn){PV.zn=zn;$("zoneTx").textContent=zn;if(diving())$("mZone").textContent=zn}else if(diving()&&$("mZone").textContent!==zn)$("mZone").textContent=zn;
 const g=Math.round(Math.min(100,d/70)*4)/4;if(g!==PV.g){PV.g=g;$("gaugeI").style.top=g+"%"}
 const dpp=d>4000;if(dpp!==PV.deep){PV.deep=dpp;$("depthPnl").classList.toggle("deep",dpp)}
 const dk=Math.round(d/70)/100;if(dk!==PV.dk){PV.dk=dk;for(const e of DKE)e.style.setProperty("--dk",dk)}
 const z=zi(d);if(z!==zPrev){anim($("zoneTx"),"flip");MU.zone(z);if(z>zPrev&&diving()&&!document.body.classList.contains("krb")){clearTimeout(bnT);bnT=setTimeout(()=>banner(z),Math.max(220,((S.ovUntil||0)-Date.now())+150))}else clearTimeout(bnT);zPrev=z}}
function setDepth(to,ms){cancelAnimationFrame(twRaf);if(RM)ms=0;const from=shown,t0=performance.now(),f=n=>{const k=ms?Math.min(1,(n-t0)/ms):1;shown=from+(to-from)*(1-Math.pow(1-k,3));paint(shown);if(k<1)twRaf=requestAnimationFrame(f)};twRaf=requestAnimationFrame(f)}

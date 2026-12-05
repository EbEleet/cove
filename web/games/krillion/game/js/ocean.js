"use strict";
/* Pixel ocean v4 (low-res canvas scaled up). dp/dpT are REAL METRES; U() in ruler.js turns them into screens, so the world is stretched zone by zone.
   Layers: sky + sun + clouds + boat + gulls, depth-coloured water, light shafts + caustics, [life.js: walls, floor, vents, creatures], marine snow (3 parallax layers),
   sub (pitches nose-down while sinking) + headlight, then the fx canvas (bubbles, sparks, sonar, speed streaks, curtain wipe).
   Exposes: dpT, bubbles(n), burst(c,n,x,y), sonar(c,n), lunge(v), shudder(k), splash(x,y,n), popAt(cx,cy,c,n), wipeGo(...), lit(x,y). */
/* A draws the scene into an offscreen canvas (OC); post() copies it to #sea (V) with the underwater wobble. B = #fx, BEHIND the UI. TC = #top, over the UI (curtain + confetti). */
const sea=$("sea"),fx=$("fx"),tcv=$("top"),OC=document.createElement("canvas"),A=OC.getContext("2d"),V=sea.getContext("2d"),B=fx.getContext("2d"),TC=tcv.getContext("2d"),PX=3,RM=matchMedia("(prefers-reduced-motion:reduce)").matches;
let W,H,dp=0,dpT=0,vel=0,pitch=0,tt=0,boost=0,lastT=performance.now(),emit=0,bub=[],sp=[],rings=[],kick=0,kv=0,shud=0,wipe=null,SY=0,SX=0,LX=0,LY=0,lampA=0,lastBio=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a.map((v,i)=>Math.round(v+(b[i]-v)*k)),rgb=c=>`rgb(${c})`,any=a=>a[Math.random()*a.length|0];
const RAMP=[[0,[62,134,206]],[60,[42,108,188]],[200,[22,58,130]],[600,[14,32,88]],[1000,[8,17,54]],[2500,[5,10,36]],[4000,[3,6,25]],[6000,[3,5,20]],[7000,[30,8,34]]];
function waterRaw(d){d=clamp(d,0,7000);for(let i=1;i<RAMP.length;i++)if(d<=RAMP[i][0]){const a=RAMP[i-1],b=RAMP[i];return mix(a[1],b[1],(d-a[0])/(b[0]-a[0]))}return RAMP[RAMP.length-1][1]}
const WLA=[],WLS=[];for(let i=0;i<=700;i++){const c=waterRaw(i*10);WLA.push(c);WLS.push(rgb(c))}
const wi=d=>d<=0?0:d>=7000?700:Math.round(d/10),water=d=>WLA[wi(d)],waterS=d=>WLS[wi(d)];
/* quantised rgba strings, built once */
const QS=(r,g,b,n,mx)=>Array.from({length:n+1},(_,i)=>`rgba(${r},${g},${b},${(i/n*mx).toFixed(3)})`),SHAFT=QS(210,245,255,40,.16),CAUS=QS(200,245,255,24,.5);
/* sprites: rows of letters, palette maps letter -> colour. Each (sprite, palette, flip, zoom) is drawn once into a small canvas and reused. */
let SPID=0;const mk=a=>{const w=Math.max(...a.map(r=>r.length)),o=a.map(r=>r.padEnd(w,"."));o.id=++SPID;return o};
const SPC=new Map();
function spr(rows,pal,x,y,flip,z){z=z||1;let k=rows.id+(flip?"f":"n")+z;for(const p in pal)k+=p+pal[p];let cv=SPC.get(k);
 if(!cv){if(SPC.size>900)SPC.clear();const w=rows[0].length;cv=document.createElement("canvas");cv.width=w*z;cv.height=rows.length*z;const c=cv.getContext("2d");
  rows.forEach((r,j)=>{for(let i=0;i<w;i++){const col=pal[r[i]];if(col){c.fillStyle=col;c.fillRect((flip?w-1-i:i)*z,j*z,z,z)}}});SPC.set(k,cv)}
 A.drawImage(cv,x,y)}
const SUBR=mk(["..........rr","..........r","......hhhhhhhhhh","....hhhhhhhhhhhhhhhh....p","..hh################hh.pp",".###w###w###w#########.pp","..##yyyyyyyyyyyyyyyy##.p","...##################",".....################"]),
 SUBC={"#":"#1d2a6b",h:"#3f55b8",y:"#f2d45c",r:"#e0607e",w:"#5ee7f2"},
 BOAT=mk(["......w..","......ww.","....wwww.","...wwwwww","hhhhhhhhhhh",".hhhhhhhhh."]);
const CLOUDS=Array.from({length:5},()=>({x:Math.random(),y:.02+Math.random()*.07,w:18+(Math.random()*26|0),v:.00005+Math.random()*.0001})),
 GULLS=Array.from({length:3},(_,i)=>({x:Math.random(),y:.05+i*.035,v:.0004+Math.random()*.0003,p:Math.random()*6}));
/* marine snow: 3 parallax layers (k = how strongly the camera moves them) */
const snow=Array.from({length:120},(_,i)=>({x:Math.random(),y:Math.random(),s:Math.random()*.0004+.0001,o:Math.random()*.5+.25,k:[.35,.7,1.25][i%3]}));
const glow=Array.from({length:16},()=>({x:Math.random(),y:Math.random(),p:Math.random()*6,h:Math.random()<.5?"94,231,242":"224,96,126"}));
let KR=new Uint8Array(4096),cauC=null,cauT=0;
/* caustics strip (W x 34) under the surface, redrawn every 3rd frame */
function cauDraw(){if(!cauC||cauC.width!==W){cauC=document.createElement("canvas");cauC.width=W;cauC.height=34}const c=cauC.getContext("2d");c.clearRect(0,0,W,34);
 for(let r=0;r<33;r+=3){const f=Math.exp(-(r+3)/22);for(let x=0;x<W;x+=2){const a=Math.sin(x*.21+tt*2+(r+3)*.3)*Math.sin(x*.13-tt*1.3+(r+3)*.2);if(a>.5){c.fillStyle=CAUS[Math.min(24,Math.round((a-.5)*f*48))];c.fillRect(x,r,2,1)}}}}
function rz(){W=OC.width=sea.width=fx.width=tcv.width=Math.ceil(innerWidth/PX);H=OC.height=sea.height=fx.height=tcv.height=Math.ceil(innerHeight/PX);if(typeof cracks!=="undefined")cracks=null}let rzT=0;addEventListener("resize",()=>{clearTimeout(rzT);rzT=setTimeout(rz,120)});rz();
/* ---- effects API ---- */
const bubbles=n=>{boost=1;for(let i=0;i<n;i++)bub.push({x:Math.random()*W,y:H+Math.random()*50,r:1+(Math.random()*2|0),v:Math.random()*1+.5,w:Math.random()*6})};
const burst=(c,n,x,y)=>{for(let i=0;i<n;i++){const a=Math.random()*6.283,v=Math.random()*3+.6;sp.push({x:x==null?SX+12:x,y:y==null?LY:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1,l:1,c:Array.isArray(c)?any(c):c})}};
const splash=(x,y,n)=>{for(let i=0;i<n;i++)sp.push({x:x+(Math.random()-.5)*14,y,vx:(Math.random()-.5)*2.4,vy:-1.5-Math.random()*3.2,l:1,c:any(["#bff0ff","#fff","#7fb2f0"])})};
const popAt=(cx,cy,c,n)=>{if(RM)return;for(let i=0;i<n;i++)up.push({x:cx/PX,y:cy/PX,vx:(Math.random()-.5)*2,vy:-Math.random()*1.8-.4,l:.8,c})};
const sonar=(c,n)=>{for(let i=0;i<(n||1);i++)rings.push({c,r:4,a:1,d:i*7,w:i?1:2})};
const lunge=v=>{kv+=v*.5},shudder=k=>{shud=k||1.6};
/* headlight: how much of a point (canvas px) is lit by the sub's lamp (0..1) */
function lit(x,y){const dx=LX-x,dy=y-LY;let l=0;if(dx>0&&dx<50){const w=2+dx*.3;const o=Math.abs(dy-dx*pitch*.8);if(o<w)l=(1-dx/50)*(1-o/w*.6)}const r=Math.hypot(x-(SX+12),y-LY),g=r<20?.6*(1-r/20):0;return clamp(Math.max(l,g)*lampA,0,1)}
/* pixel-curtain wipe: blocks sweep in (cover), mid() fires at full cover, then sweep out. dir 1 = down (diving), -1 = up (surfacing); ms = [cover, uncover]; ms[0]=0 = intro that starts covered. */
const CELL=7,wipeBusy=()=>!!wipe&&!wipe.intro;
function wipeGo(col,dir,mid,ms){
 const w={col:rgb(col),c2:rgb(mix(col,[40,64,140],.45)),dir,ph:0,t:0,ms:ms||[240,340],fired:0,intro:!(ms&&ms[0])&&!!ms};
 w.fire=()=>{if(!w.fired){w.fired=1;if(mid)mid()}};
 if(RM){w.fire();return}
 w.cols=Math.ceil(W/CELL);w.rows=Math.ceil(H/CELL);w.th=new Float32Array(w.cols*w.rows);
 for(let y=0;y<w.rows;y++)for(let x=0;x<w.cols;x++)w.th[y*w.cols+x]=((dir>0?y/w.rows:1-y/w.rows)*.7+x/w.cols*.3)*.8+Math.random()*.2;
 if(!w.ms[0]){w.fire();w.ph=1}
 wipe=w;setTimeout(w.fire,w.ms[0]+700);setTimeout(()=>{if(wipe===w)wipe=null},w.ms[0]+w.ms[1]+1500)}
/* ---- main loop. dt = elapsed 60fps frames (clamped) so speed is identical on 60/120/144 Hz and after a background tab wakes ---- */
let envT=0;
function loop(ts){
 const dt=Math.max(0,Math.min(3,((ts||lastT)-lastT)/16.667));lastT=ts||lastT;
 const slow=RM?.3:1;tt+=.016*slow*dt;
 const pd=dp;dp+=(dpT-dp)*(1-Math.pow(.96,dt));
 const Uc=U(dp),du=Uc-U(pd);vel+=((dt>0?du/dt*60:0)-vel)*(1-Math.pow(.9,dt));
 boost*=Math.pow(.97,dt);emit+=dt;kv-=kick*.16*dt;kv*=Math.pow(.86,dt);kick+=kv*dt;shud*=Math.pow(.93,dt);
 pitch+=(clamp(vel*.1,-.1,.22)-pitch)*(1-Math.pow(.92,dt));
 const AN=H*.5,sy=Math.round(AN-Uc*H);SY=sy;               /* the sub always sits at AN: the world scrolls past it, and AN is exactly depth dp */
 SX=Math.round(W*.24)+Math.round(kick*2)+(shud>.15?Math.round((Math.random()-.5)*shud*4):0);
 const sbY=Math.round(AN-7+Math.sin(tt*2)*(dp<4?1.2:1.5)),ny=sbY+5+Math.round(pitch*12);LX=SX;LY=ny;
 lampA=clamp(1-amb(dp)*.9,0,1)*Math.min(1,dp/25)*(dp>6000&&Math.random()<.03?.5:1);
 if(pd<1.5&&dp>=1.5&&!RM){splash(SX+10,sy,28);AU.splash()}else if(pd>1.5&&dp<=1.5&&!RM)splash(SX+10,sy,14);
 /* water, banded by the real depth at each screen row */
 const nb=24;for(let i=0;i<nb;i++){const y0=Math.floor(i*H/nb);A.fillStyle=waterS(Uinv((y0+H/nb/2-sy)/H));A.fillRect(0,y0,W,Math.ceil(H/nb)+1)}
 /* light shafts fade with real depth; caustics ripple just under the surface */
 if(dp<300&&sy>-H){const y0=Math.max(sy,0);let yEnd=H;for(let y=y0;y<H;y+=2){const q=Math.round(Math.exp(-Uinv((y-sy)/H)/90)*250);if(q<1){yEnd=y;break}KR[y]=q}
  for(let i=0;i<5;i++){const bx=W*(.1+i*.2)+Math.sin(tt*.35+i*2)*8,w=5+i%3*3;for(let y=y0;y<yEnd;y+=2){A.fillStyle=SHAFT[KR[y]];A.fillRect(Math.round(bx+(y-sy)*.4),y,w,2)}}
  if(sy>-40){if((cauT+=dt)>=3||!cauC){cauT=0;cauDraw()}A.drawImage(cauC,0,sy+3)}}
 drawFar(sy,Uc,AN);drawTicks(sy,Uc,AN);drawBottom(sy,dt);drawLife(sy,dt,slow);
 /* marine snow: 3 parallax layers; flakes streak when you sink fast and glint inside the headlight */
 const aN=amb(dp),stl=Math.min(14,Math.abs(du)*H*.9|0);
 for(const s of snow){s.y+=s.s*dt*.6-du*s.k;if(s.y<0){s.y+=1;s.x=Math.random()}else if(s.y>1){s.y-=1;s.x=Math.random()}
  const px=Math.round(s.x*W),py=Math.round(s.y*H);if(py<sy)continue;A.fillStyle="#bfe9ff";A.globalAlpha=clamp(s.o*(.3+.4*aN)+lit(px,py)*.9,0,1);A.fillRect(px,py,1,1+(stl*s.k|0))}A.globalAlpha=1;
 /* bioluminescent motes appear below the twilight zone */
 const ga=clamp((dp-180)/500,0,1);
 if(ga>0)for(const o of glow){const k=(Math.sin(tt*1.4+o.p)+1)/2,x=Math.round(o.x*W+Math.sin(tt*.3+o.p)*8),y=Math.round(((o.y*H-tt*3*(1+o.p/6)+du*H*-.5)%H+H)%H);A.fillStyle=`rgba(${o.h},${ga*k*.8})`;A.fillRect(x,y,2,2);A.fillStyle=`rgba(${o.h},${ga*k*.25})`;A.fillRect(x-1,y-1,4,4)}
 /* sky, sun, clouds, gulls, boat and the wavy surface line (only while the surface is on screen) */
 if(sy>-30){const wy=x=>Math.round(sy+Math.sin(x*.11+tt*1.6)*1.4+Math.sin(x*.045-tt*.9)*1.2),sk=A.createLinearGradient(0,0,0,sy+4);sk.addColorStop(0,"#7fb2f0");sk.addColorStop(1,"#fbe3d0");
  A.fillStyle=sk;A.fillRect(0,0,W,Math.max(0,sy-3));for(let x=0;x<W;x++){const t=wy(x)-sy+3;if(t>0)A.fillRect(x,sy-3,1,t)}
  const sx2=Math.round(W*.82),sun=Math.round(sy*.45);A.fillStyle="rgba(255,244,170,.22)";for(let dy=-13;dy<=13;dy++){const hw=Math.round(Math.sqrt(169-dy*dy));A.fillRect(sx2-hw,sun+dy,hw*2+1,1)}
  A.fillStyle="#fff3b0";for(let dy=-7;dy<=7;dy++){const hw=Math.round(Math.sqrt(49-dy*dy));A.fillRect(sx2-hw,sun+dy,hw*2+1,1)}
  for(const c of CLOUDS){c.x+=c.v*slow*dt;if(c.x>1.2)c.x=-.2;const cx=Math.round(c.x*W),cy=Math.round(Math.min(c.y*H,sy-10));A.fillStyle="rgba(255,255,255,.92)";A.fillRect(cx,cy,c.w,3);A.fillRect(cx+3,cy-2,c.w-9,2);A.fillRect(cx+(c.w*.3|0),cy-4,c.w*.35|0,2);A.fillStyle="rgba(190,205,240,.85)";A.fillRect(cx+2,cy+3,c.w-4,1)}
  A.fillStyle="#fff";for(const g of GULLS){g.x+=g.v*slow*dt;if(g.x>1.1)g.x=-.1;const gx=Math.round(g.x*W),gy=Math.round(sy*(.3+g.y*2.4)+Math.sin(tt+g.p)*2),f=(tt*6+g.p|0)%2;A.fillRect(gx,gy+f,2,1);A.fillRect(gx+2,gy+1-f,2,1);A.fillRect(gx+4,gy+f,2,1)}
  const bx=Math.round(W*.62+Math.sin(tt*.05)*6);spr(BOAT,{w:"#fff",h:"#8a4b2a"},bx,wy(bx)-5,false,1);
  for(let x=0;x<W;x++){const y=wy(x);A.fillStyle="#bff0ff";A.fillRect(x,y,1,1);A.fillStyle="#4f86d0";A.fillRect(x,y+1,1,1)}}
 /* sub: headlight cone (follows the pitch), glow, hull sheared by pitch so it noses down when sinking */
 if(lampA>.02){for(let dx=1;dx<=50;dx++){const hh=Math.round(1+dx*.26),cy=ny+Math.round(dx*(.1+pitch*.8));A.fillStyle=`rgba(255,240,170,${lampA*(1-dx/50)*.42})`;A.fillRect(SX+1-dx,cy-hh,1,hh*2)}A.fillStyle=`rgba(255,240,170,${lampA*.14})`;A.fillRect(SX-5,ny-5,12,11)}
 SUBR.forEach((r,j)=>{for(let i=0;i<r.length;i++){const ch=r[i],c=ch==="p"?((tt*22|0)%2?"#cfd8ff":"#6a7ad6"):SUBC[ch];if(!c)continue;A.fillStyle=c;A.fillRect(SX+i,sbY+j+Math.round(pitch*(12-i)),1,1)}});
 if(lampA>.02){A.fillStyle="#fff6b0";A.fillRect(SX,ny,2,2)}
 const m=Math.abs(vel);if(emit>=8){emit-=8;if(m>.12||Math.abs(dpT-dp)>.5){bub.push({x:SX+23,y:ny,r:1,v:.6,w:Math.random()*6});if(m>1)bub.push({x:SX+21,y:ny-2,r:1,v:.9,w:Math.random()*6})}}
 if((envT+=dt)>5){envT=0;AU.env(dp,vel)}
 post(sy,dt);
 /* fx layer (behind the UI) */
 B.clearRect(0,0,W,H);B.lineWidth=1;
 if(m>.3&&!RM){const n=Math.min(24,m*10|0);B.fillStyle="#bee9ff";for(let i=0;i<n;i++){B.globalAlpha=.1+Math.random()*.25;B.fillRect(Math.round(Math.random()*W),Math.round(Math.random()*H),1,Math.round(5+Math.random()*14*Math.min(2,m)))}B.globalAlpha=1}
 for(let i=bub.length-1;i>=0;i--){const u=bub[i];u.y-=u.v*dt;u.x+=Math.sin(tt*3+u.w)*.3*dt;if(u.y<-10){bub.splice(i,1);continue}B.strokeStyle="rgba(210,245,255,.7)";B.strokeRect(Math.round(u.x),Math.round(u.y),u.r*2,u.r*2)}
 for(let i=sp.length-1;i>=0;i--){const s=sp[i];s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=.06*dt;s.vx*=Math.pow(.985,dt);s.l-=.014*dt;if(s.l<=0){sp.splice(i,1);continue}B.globalAlpha=s.l;B.fillStyle=s.c;B.fillRect(Math.round(s.x),Math.round(s.y),2,2)}
 for(let i=rings.length-1;i>=0;i--){const g=rings[i];g.d-=dt;if(g.d>0)continue;g.r+=H*.012*dt;g.a-=.02*dt;if(g.a<=0){rings.splice(i,1);continue}B.globalAlpha=g.a;B.strokeStyle=g.c;B.lineWidth=g.w;B.beginPath();B.arc(SX+12,LY,g.r,0,6.283);B.stroke()}
 B.lineWidth=1;B.globalAlpha=1;drawFrame();
 /* top layer (over the UI) */
 drawUp(dt);drawKrill(dt);
 if(wipe){const w=wipe,dur=w.ms[w.ph];w.t+=dt*16.667;const p=dur?Math.min(1,w.t/dur):1;
  for(let y=0;y<w.rows;y++)for(let x=0;x<w.cols;x++){const th=w.th[y*w.cols+x];if(w.ph?th<p:th>=p)continue;TC.fillStyle=Math.abs(th-p)<.045?"#bff0ff":(x+y)&1?w.col:w.c2;TC.fillRect(x*CELL,y*CELL,CELL,CELL)}
  if(p>=1){if(w.ph)wipe=null;else{w.fire();w.ph=1;w.t=0}}}
 requestAnimationFrame(loop)}
/* the loop is started from ui.js once every script has loaded (a frame could otherwise fire before life.js exists) */

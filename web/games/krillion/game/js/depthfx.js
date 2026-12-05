"use strict";
/* Depth FX, all called from the ocean.js loop:
   post()      underwater wobble: the scene is copied to the screen row by row with a tiny sideways shimmer (stronger while sinking) + shock rings from reveals
   drawFar()   a distant cliff (the continental slope) on the right that scrolls at half speed, so you can SEE yourself sinking past something
   drawTicks() depth markings down the left edge, labelled in a 3x5 pixel font (50 m / 100 m / 250 m steps by zone, zone boundaries in gold)
   drawFrame() the porthole: a riveted steel rim grows in below 800 m, and the glass cracks in the trench
   krillSwarm()/drawKrill()  hundreds of krill spiral around the sub (One in a Krillion)
   confetti()/drawUp()        particles on the top canvas, over the UI: confetti, button + key pops */
let shk={r:0,a:0},krl=[],up=[],crackN=0;
var cracks=null; /* var (not let) so ocean.js can safely check it before this file runs, even when all scripts are bundled into one */
const shock=a=>{if(!RM)shk={r:0,a:Math.max(shk.a,a)}};
function post(sy,dt){
 V.drawImage(OC,0,0);if(RM)return;
 const amp=.55+Math.min(1.3,Math.abs(vel)*.3);if(shk.a>.05){shk.r+=4.5*dt;shk.a*=Math.pow(.965,dt);if(shk.r>H*1.2)shk.a=0}
 const off=y=>{let o=Math.sin(y*.09+tt*2.1)*Math.sin(y*.023-tt*.7+1)*amp;if(shk.a>.05){const d=Math.abs(y-LY)-shk.r;if(d>-16&&d<16)o+=shk.a*Math.sin(d*.45)*(1-Math.abs(d)/16)}return Math.round(o)};
 let y=Math.max(0,sy+2);while(y<H){const o=off(y);let y2=y+1;while(y2<H&&off(y2)===o)y2++;if(o)V.drawImage(OC,0,y,W,y2-y,o,y,W,y2-y);y=y2}}
function drawFar(sy,Uc,AN){
 for(let y=Math.max(0,sy+1);y<H;y+=2){const hu=Uc+(y-AN)/(H*.55);if(hu<.05)continue;
  const n=.55+.25*Math.sin(hu*6.1)+.13*Math.sin(hu*15.7+1.3)+.07*Math.sin(hu*41+2),ledge=(hu*2.2%1)<.035?.5:0,w=Math.round(W*.13*(n+ledge)*Math.min(1,hu*3));if(w<1)continue;
  const i=wi(Uinv((y-sy)/H));A.fillStyle=FARS[i];A.fillRect(W-w,y,w,2);A.fillStyle=FARE[i];A.fillRect(W-w,y,1,2)}}
const FARS=WLA.map(c=>rgb(mix(c,[0,0,0],.32))),FARE=WLA.map((c,i)=>rgb(mix(mix(c,[0,0,0],.32),[90,140,200],.12*amb(i*10)+.05)));
const FONT={0:"111101101101111",1:"010110010010111",2:"111001111100111",3:"111001111001111",4:"101101111001001",5:"111100111001111",6:"111100111101111",7:"111001001001001",8:"111101111101111",9:"111101111001111",m:"000000111111101",",":"000000000010100"};
function txt(s,x,y){for(const ch of s){const g=FONT[ch];if(g)for(let i=0;i<15;i++)if(g[i]==="1")A.fillRect(x+i%3,y+(i/3|0),1,1);x+=ch===","?2:4}}
const STEP=[50,100,250,250,250,250];
function drawTicks(sy,Uc,AN){
 const dT=Uinv(Math.max(0,Uc+(0-AN)/H)),dB=Uinv(Uc+(H-AN)/H);if(dB<=0)return;
 for(let z=0;z<6;z++){const a=ZN[z][0],b=z<5?ZN[z+1][0]:7000,st=STEP[z];if(b<dT||a>dB)continue;
  for(let v=Math.max(a,Math.ceil(dT/st)*st);v<=Math.min(b,dB);v+=st){if(v<=0||(v===b&&z<5))continue;
   const y=Math.round(AN+(U(v)-Uc)*H);if(y<sy+3||y>H-2)continue;const major=ZN.some(q=>q[0]===v);
   A.fillStyle=major?"rgba(255,220,140,.8)":"rgba(190,230,255,.42)";A.fillRect(0,y,major?9:5,1);txt(v.toLocaleString("en-US")+"m",major?11:7,y-2)}}}
function rrect(c,x,y,w,h,r){c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function line(x0,y0,x1,y1,c){c=c||B;let dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1,e=dx+dy;for(let g=0;g<80;g++){c.fillRect(x0,y0,1,1);if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx}if(e2<=dx){e+=dx;y0+=sy}}}
/* cracks scale with the screen: small phones get 2 short cracks hugging the rim, big screens 3 longer ones */
function mkCracks(t){const out=[],sc=clamp(W/420,.35,1),all=[[W-t-2,t+6,-.6,.4],[t+4,H-t-10,.7,-.5],[W-t-2,H*.62,-1,.1]],roots=W<220?all.slice(0,2):all;
 const walk=(x,y,a,len,st)=>{for(let i=0;i<len;i++){const l=(4+Math.random()*6)*Math.max(.6,sc);a+=(Math.random()-.5)*.9;const nx=x+Math.cos(a)*l,ny=y+Math.sin(a)*l;out.push([x|0,y|0,nx|0,ny|0,st+i]);
  if(Math.random()<.28*sc&&len>3)walk(nx,ny,a+(Math.random()<.5?-1:1)*(.7+Math.random()*.6),3+(Math.random()*3|0),st+i+1);x=nx;y=ny}};
 for(const[x,y,dx,dy]of roots)walk(x,y,Math.atan2(dy,dx),Math.round((12+Math.random()*6)*sc)+2,0);return out.sort((a,b)=>a[4]-b[4])}
function drawFrame(){
 const k=clamp((dp-800)/4500,0,1);if(k<=0){crackN=0;return}const t=Math.round(2+k*Math.min(W,H)*.06),key=t+"x"+W+"x"+H;
 if(rimK!==key){rimK=key;rimC=rimC||document.createElement("canvas");rimC.width=W;rimC.height=H;const c=rimC.getContext("2d"),r=t*2.4;
  c.fillStyle="rgba(8,10,22,.93)";c.beginPath();c.rect(0,0,W,H);rrect(c,t,t,W-2*t,H-2*t,r);c.fill("evenodd");
  c.strokeStyle="rgba(70,82,140,.8)";c.lineWidth=1;c.beginPath();rrect(c,t+.5,t+.5,W-2*t-1,H-2*t-1,r);c.stroke();
  if(t>=5){c.fillStyle="#3c4678";for(let x=t*3;x<W-t*3;x+=22){c.fillRect(x,t/2-1|0,2,2);c.fillRect(x,H-t/2-1|0,2,2)}for(let y=t*3;y<H-t*3;y+=22){c.fillRect(t/2-1|0,y,2,2);c.fillRect(W-t/2-1|0,y,2,2)}}}
 B.drawImage(rimC,0,0);
 const kc=clamp((dp-5600)/1400,0,1);if(kc<=0){crackN=0;return}if(!cracks){cracks=mkCracks(t);crkN=-1}
 const n=Math.floor(cracks.length*kc);if(n>crackN){if(!crackN&&typeof cap==="function")cap("*the viewport is cracking*");AU.crack();crackN=n}
 if(n!==crkN||!crkC||crkC.width!==W){crkN=n;crkC=crkC||document.createElement("canvas");crkC.width=W;crkC.height=H;const c=crkC.getContext("2d");
  for(let i=0;i<n;i++){const s=cracks[i];c.fillStyle="rgba(0,0,0,.55)";line(s[0]+1,s[1]+1,s[2]+1,s[3]+1,c);c.fillStyle="rgba(225,240,255,.75)";line(s[0],s[1],s[2],s[3],c)}}
 B.drawImage(crkC,0,0)}
let rimC=null,rimK="",crkC=null,crkN=-1;
function krillSwarm(n){if(RM)return;for(let i=0;i<n;i++){const t=6+Math.pow(Math.random(),.7)*Math.min(W,H)*.42;
 krl.push({a:Math.random()*6.283,r:t*2.2+30,t,w:(.02+Math.random()*.03)*(Math.random()<.85?1:-1)*(1+18/(t+4)),g:-Math.random()*30,l:1,c:any(["#ff9ec7","#ffc4dc","#ff6fa8","#ffd9e8"])})}}
/* on the big hit the swarm blows outward */
const krillBurst=()=>{for(const k of krl){k.g=Math.max(k.g,170);k.b=2+Math.random()*3}};
/* aura: glowing motes rising up the middle of the screen (top layer) */
const auraUp=n=>{if(RM)return;for(let i=0;i<n;i++)up.push({x:W/2+(Math.random()-.5)*W*.55,y:H*(.62+Math.random()*.3),vx:(Math.random()-.5)*.25,vy:-(.5+Math.random()*1.1),g:-.006,l:1,c:any(["#e9c3ff","#ff9ec7","#ffe08a","#b48cff","#fff"])})};
function drawKrill(dt){const cx=SX+12,cy=LY;for(let i=krl.length-1;i>=0;i--){const k=krl[i];k.g+=dt;if(k.g<0)continue;k.a+=k.w*dt;
 if(k.g<170)k.r+=(k.t-k.r)*.045*dt;else{k.r+=(1.4+(k.b||0))*dt;k.l-=.02*dt}if(k.l<=0){krl.splice(i,1);continue}
 TC.globalAlpha=Math.min(1,k.g/12)*k.l;TC.fillStyle=k.c;TC.fillRect(Math.round(cx+Math.cos(k.a)*k.r*1.5),Math.round(cy+Math.sin(k.a)*k.r*.55+Math.sin(k.a*3+k.g*.1)*2),1,1)}TC.globalAlpha=1}
const confetti=(cols,n)=>{if(RM)return;for(let i=0;i<n;i++)up.push({x:Math.random()*W,y:-Math.random()*H*.4,vx:(Math.random()-.5)*.5,vy:.3+Math.random()*.7,l:1,c:Array.isArray(cols)?any(cols):cols,f:Math.random()*6,g:.004,cf:1})};
function drawUp(dt){TC.clearRect(0,0,W,H);for(let i=up.length-1;i>=0;i--){const p=up[i];p.x+=(p.vx+(p.cf?Math.sin(tt*4+p.f)*.35:0))*dt;p.y+=p.vy*dt;p.vy+=(p.g!=null?p.g:.06)*dt;p.l-=(p.cf?.0045:.014)*dt;
 if(p.l<=0||p.y>H+4){up.splice(i,1);continue}TC.globalAlpha=Math.min(1,p.l*1.5);TC.fillStyle=p.c;TC.fillRect(Math.round(p.x),Math.round(p.y),p.cf&&Math.sin(tt*9+p.f)>0?2:1,2)}TC.globalAlpha=1}

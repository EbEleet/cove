"use strict";
/* Sea life + seabed. Every animal lives at a real depth (metres) and is only as visible as the light there: sunlight fades with depth, then your headlight (lit() in ocean.js) and sonar pings reveal them.
   Biomes: sunlight = schools, fish, sharks, moon jellies · twilight = lanternfish, squid, jellies, sperm whales · midnight = glowing jellies, anglers, giant squid, vipers
           abyssal = pale ghost fish, dumbo octopus · hadal = trench walls, amphipods, vents with tube worms. Cameos (whale, shark, bloom...) drift in now and then with a caption + sound. */
const FISH=mk(["..bbbb.","t.bbbbb","ttbbbeb","t.bbbbb","..bbbb."]),SCH=mk(["tbb.","tbbe"]),
 SHARK=mk(["........bb.......","t......bbbb......","tt.bbbbbbbbbbbbbb.","ttbbbbbbbbbbbbbbeb","t.bwwwwwwwwwwwwwb.","....bb.......b...."]),
 LANT=mk(["..bbbb.","t.bbbbb","ttbbbeb","tgbgbgb","..bbbb."]),
 WHALE=mk(["..........bbbbbbbbbbbbbbbbbbbb....","........bbbbbbbbbbbbbbbbbbbbbbbbb.","tt....bbbbbbbbbbbbbbbbbbbbbbbbbbbbb","tttbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",".tttbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbe","..tbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.","....bbbbwwwwwwwwwwwwwwwwbbbbbbbb...","......bbbbbbbbbbbbbbbbbbbbbb....."]),
 VIPER=mk(["....bbb..","tbbbbbbbe","tt.bbbbfb","...gg..g."]),GHOST=mk(["..bbbb.","tbbbbbb","tbbbbeb",".tbbbb."]),
 DUMBO=mk(["..b...b..",".bbbbbbb.","bbebbbebb",".bbbbbbb.","b.b.b.b.b"]),
 JELLY=mk(["..bbbbb..",".bbbbbbb.","bbwbbbwbb","bbbbbbbbb"]),
 SQUID=mk(["...b...","..bbb..",".bbbbb.",".bwbwb.",".bbbbb.","..b.b..","..b.b..",".b...b."]),
 ANGL=mk(["......bbbbbb","...bbbbbbbbbbb.t","..bbbbbbbbbbbbtt",".bbbebbbbbbbbbtt",".wbwbwbbbbbbbt","..bbbbbbbbbbbb","....bbbbbbbbb"]);
const KRILL=mk(["........","........","........","........"]);
const SPR={krill:KRILL,fish:FISH,sch:SCH,shark:SHARK,lant:LANT,whale:WHALE,viper:VIPER,ghost:GHOST,dumbo:DUMBO,amph:SCH,jelly:JELLY,squid:SQUID,gsq:SQUID,angler:ANGL};
const COL={krill:[[255,150,190],[255,190,210]],fish:[[255,150,60],[255,210,80],[90,220,200],[240,90,120]],sch:[[200,230,255],[255,220,120]],shark:[[96,112,140]],jelly:[[120,230,255],[240,140,220],[170,150,255]],lant:[[100,140,200]],squid:[[255,120,110],[210,90,140]],
 whale:[[84,98,128]],angler:[[96,84,140]],gsq:[[210,80,90]],viper:[[80,92,140]],ghost:[[225,230,248]],dumbo:[[245,175,195]],amph:[[235,195,165]]};
const SZ={whale:2,gsq:3},rnd=(a,b)=>a+Math.random()*(b-a);
function mkc(k,d,x,v){const s=SPR[k];return{k,d,u:U(d),x,v,s:rnd(.6,2.1),p:rnd(0,6),z:SZ[k]||(k==="fish"&&Math.random()<.35?2:1),c:any(COL[k]),w:s[0].length,h:s.length,hit:0,glow:k==="jelly"}}
/* kind, from m, to m, count */
const SPEC=[["krill",10,180,6],["krill",220,700,5],["school",15,170,5],["fish",8,190,9],["shark",40,180,2],["jelly",30,190,3],
 ["lant",220,950,12],["squid",250,950,5],["jelly",220,950,5],["whale",350,950,1],
 ["jelly",1050,3900,10],["angler",1100,3900,6],["gsq",1200,3800,2],["viper",1100,3900,6],
 ["ghost",4100,5900,5],["angler",4100,5900,3],["dumbo",4200,5900,3],["viper",4100,5900,3],
 ["ghost",6050,6950,6],["amph",6050,6950,12],["dumbo",6100,6900,2]];
const SPD={fish:2,sch:2,shark:2.6,whale:.35,gsq:.6,amph:1.5,jelly:.5,dumbo:.6};
const wild=[];
for(const [k,a,b,n] of SPEC)for(let i=0;i<n;i++){const d=rnd(a,b),x=Math.random(),v=rnd(.0002,.0007)*(Math.random()<.5?-1:1);
 if(k==="school"){for(let j=0;j<6;j++)wild.push(mkc("sch",d+rnd(-6,6),x+rnd(0,.05),v*SPD.sch))}else wild.push(mkc(k,d,x,v*(SPD[k]||1)))}
const VENTS=[.18,.52,.84],flashes=[];
const cap=t=>{const e=$("cap");e.textContent=t;anim(e,"go")};
/* a creature drawn with the light it actually gets: daylight at its depth + headlight + sonar flash */
function creature(o,x,y,d){
 const a=amb(o.d),L=Math.max(lit(x+o.w*o.z/2,y+o.h*o.z/2),o.hit);let f=clamp(a+(1-a)*L,0,1)*.92+.08;if(o.glow)f=Math.max(f,.85*(1-a)+.1);if(o.tmp)f=Math.max(f,.55);   /* cameos are always readable */
 f=Math.round(f*16)/16;if(o._f!==f){o._f=f;const wc=water(o.d);o._c=[rgb(mix(wc,o.c,f)),rgb(mix(wc,mix(o.c,[0,0,0],.35),f)),rgb(mix(wc,mix(o.c,[255,255,255],.5),f))]}
 const c0=o._c[0],t0=o._c[1],bl=o._c[2],dk=1-a;
 if(o.k==="krill"){for(let i=0;i<26;i++){const a=i*2.39+o.p,r=2+(i*7%11),kx=x+Math.round(Math.cos(a+tt*.6)*r*1.4+Math.sin(tt*3+i)*1),ky=y+Math.round(Math.sin(a+tt*.6)*r*.6);A.fillStyle=i%3?c0:bl;A.fillRect(kx,ky,1,1)}return}
 if(o.k==="jelly"){const by=y+Math.round(Math.sin(tt*2.2+o.p)*1.5);A.fillStyle=`rgba(${o.c},${.05+.16*dk})`;A.fillRect(x-3,by-3,15,9);spr(JELLY,{b:c0,w:"#fff"},x,by,false,1);A.fillStyle=c0;
  for(let k=1;k<9;k+=2)for(let j=0;j<7;j++){A.globalAlpha=.7-j*.08;A.fillRect(x+k+Math.round(Math.sin(tt*2+j*.8+k)),by+4+j,1,1)}A.globalAlpha=1}
 else if(o.k==="angler"){spr(ANGL,{b:c0,t:t0,e:"#f2d45c",w:"#e8f6ff"},x,y,d,1);const lx=x+(d?13:1),ly=y-4,p=(Math.sin(tt*3+o.p)+1)/2;A.fillStyle=t0;A.fillRect(lx,ly+1,1,3);A.fillStyle=`rgba(255,240,140,${.2+.25*p})`;A.fillRect(lx-2,ly-2,5,5);A.fillStyle="#fff6b0";A.fillRect(lx,ly,1,1)}
 else if(o.k==="squid"||o.k==="gsq")spr(SQUID,{b:c0,w:"#fff"},x,y,false,o.z);
 else{spr(SPR[o.k],{b:c0,t:t0,e:"#fff",w:bl,f:"#fff",g:"#8ff3ff"},x,y,o.k==="angler"?d:!d,o.z);
  if(o.k==="lant"||o.k==="viper"){A.fillStyle=`rgba(143,243,255,${.1+.2*dk})`;A.fillRect(x-1,y+1,o.w+2,o.h+1)}}}
function drawLife(sy,dt,slow){
 for(let i=wild.length-1;i>=0;i--){const o=wild[i];o.x+=o.v*slow*dt;const m=o.z>=2?.45:.08;
  if(o.tmp&&(o.v>0?o.x>1+m:o.x<-m)){wild.splice(i,1);continue}if(o.x<-m)o.x=1+m;if(o.x>1+m)o.x=-m;o.hit*=Math.pow(.94,dt);
  const y=Math.round(sy+o.u*H+Math.sin(tt*o.s+o.p)*3);if(y<-o.h*o.z-30||y>H+10)continue;const x=Math.round(o.x*W);
  for(const g of rings){if(g.d>0)continue;if(Math.abs(Math.hypot(x-(SX+12),y-LY)-g.r)<5)o.hit=1}
  creature(o,x,y,o.v>0)}
 if(dp>400&&tt-lastBio>1.2+Math.random()*2.5&&!RM){lastBio=tt;flashes.push({x:Math.random()*W,y:Math.random()*H*.9,l:1,c:any(["120,240,255","255,120,200","170,150,255"])})}
 const dk=1-amb(dp);for(let i=flashes.length-1;i>=0;i--){const f=flashes[i];f.l-=.025*dt;if(f.l<=0){flashes.splice(i,1);continue}for(let k=0;k<8;k++){const a=k*.785+f.l*2,r=(1-f.l)*9;A.fillStyle=`rgba(${f.c},${f.l*.8*dk})`;A.fillRect(f.x+Math.cos(a)*r|0,f.y+Math.sin(a)*r|0,2,2)}}}
/* trench walls close in below 5500 m; the floor sits below 7000 m with hot vents + tube worms */
function drawBottom(sy,dt){
 const wu=sy+U(5500)*H;
 if(wu<H)for(let y=Math.max(0,Math.floor(wu));y<H;y+=2){const k=clamp((Uinv((y-sy)/H)-5500)/1500,0,1);if(k<=0)continue;const w=Math.round(k*W*.17*(.78+.22*Math.sin(y*.21)*Math.sin(y*.047+1)));
  A.fillStyle=(y>>1)%3?"#170d21":"#1f1229";A.fillRect(0,y,w,2);A.fillRect(W-w,y,w,2);A.fillStyle="#4a2a58";A.fillRect(w,y,1,2);A.fillRect(W-w-1,y,1,2);const L=lit(w+2,y);if(L>.04){A.fillStyle=`rgba(150,100,160,${L*.55})`;A.fillRect(w-1,y,3,2)}}
 const fl=sy+Math.round(FLU*H);if(fl>=H+4)return;
 for(let x=0;x<W;x++){const y=fl+Math.round(Math.sin(x*.05)*3+Math.sin(x*.19)*2+(x*7%5)*.4);A.fillStyle="#1c1026";A.fillRect(x,y,1,H-y+2);const L=lit(x,y);A.fillStyle=L>.05?`rgb(${74+L*120|0},${40+L*70|0},${72+L*90|0})`:"#4a2848";A.fillRect(x,y,1,1)}
 for(const v of VENTS){const vx=Math.round(W*v),vy=fl-2;A.fillStyle="rgba(255,120,60,.18)";A.fillRect(vx-7,vy-18,15,14);A.fillStyle="#120a1a";A.fillRect(vx-3,vy-8,7,10);A.fillRect(vx-2,vy-11,5,3);
  for(let k=0;k<16;k++){A.fillStyle=`rgba(255,${150-k*5},80,${.7-k*.04})`;A.fillRect(vx+Math.round(Math.sin(tt*1.6+k*.6)*k*.35),vy-12-k*3-((tt*18)%3|0),2,2)}
  for(let i=-8;i<=8;i+=2){if(i>-3&&i<3)continue;const h=4+(i*i%4);A.fillStyle="#e8e2f0";A.fillRect(vx+i,vy-h+2,1,h);A.fillStyle="#d8405a";A.fillRect(vx+i,vy-h+1,1,2)}}}
/* cameos: a rare visitor drifts across the lamp with a caption and a sound */
function cameo(k,du,v,n){for(let i=0;i<(n||1);i++){const d=Uinv(U(dp)+du+(n?rnd(-.12,.12):0)),o=mkc(k,d,v>0?-(SZ[k]>=2?.3:.1)-i*.04:1.1+(SZ[k]>=2?.2:0)+i*.04,v);o.tmp=1;wild.push(o)}}
const EVT=[[10,160,"a shark cruises past",()=>cameo("shark",rnd(-.05,.2),(Math.random()<.5?-1:1)*.0016)],
 [260,2200,"a sperm whale glides by",()=>{cameo("whale",rnd(.02,.2),(Math.random()<.5?-1:1)*.0012);AU.whale()}],
 [250,900,"lanternfish flash all around you",()=>cameo("lant",0,(Math.random()<.5?-1:1)*.0014,9)],
 [400,6000,"a jellyfish bloom drifts through",()=>cameo("jelly",0,(Math.random()<.5?-1:1)*.0005,9)],
 [1200,3800,"a giant squid eyes the lamp",()=>cameo("gsq",rnd(-.05,.2),(Math.random()<.5?-1:1)*.001)],
 [1000,6900,"*the hull creaks*",()=>{AU.creak();shudder(.6)}],
 [4000,6900,"something pale glides past",()=>cameo("ghost",rnd(-.05,.25),(Math.random()<.5?-1:1)*.0009)],
 [6000,7000,"amphipods swarm the lamp",()=>cameo("amph",0,(Math.random()<.5?-1:1)*.001,12)]];
function fireEvent(){const ok=EVT.filter(e=>dp>=e[0]&&dp<=e[1]);if(!ok.length)return;const e=any(ok);cap(e[2]);e[3]()}
setInterval(()=>{if(!RM&&typeof S!=="undefined"&&S.ph==="answer"&&!S.paused&&!document.hidden&&Math.random()<.75)fireEvent()},9000);

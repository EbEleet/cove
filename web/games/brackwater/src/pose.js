/* ---------- what everybody's body is doing: swings with a wind-up and a follow-through, a proper way to hold each tool, and people who look like they work here */
let swN=0,idleT9=0,wasA=0;const HP9=[0,0,0,0],zero4=[0,0,0,0];
/* one blow, u from 0 to 1: lift, strike, let it carry through. Gives [right arm, twist, lean, left arm] */
const blow9=(u,out,two=1)=>{const e=(a,b)=>smooth(a,b,u);let z,w,l;if(u<.44){const k=e(0,.44);z=-1.08*k;w=.42*k;l=-.12*k}else if(u<.58){const k=(u-.44)/.14,q=k*k;z=mix(-1.08,-.16,q);w=mix(.42,-.4,q);l=mix(-.12,.36,q)}else{const k=e(.58,1);z=mix(-.16,-.05,k);w=mix(-.4,0,k);l=mix(.36,0,k)}out[0]=z;out[1]=w;out[2]=l;out[3]=two?z*2.3:0;return out};
const B9=[0,0,0,0];
/* how you hold each tool, t is the clock. [right arm, twist, lean, left arm, crouch] */
const TPOSE={
 axe:t=>[-.3+Math.sin(t*2)*.02,.18,.08,-.85,.1],pick:t=>[-.34+Math.sin(t*2)*.02,.12,.1,-.85,.12],hammer:t=>{blow9(t*1.35%1,B9,0);return[B9[0],B9[1]*.6,.12+B9[2]*.7,-.75,.08]},
 rod:t=>[-.36+Math.sin(t*1.7)*.025,-.22,-.02+Math.sin(t*1.1)*.02,-.95+Math.sin(t*1.7)*.06,.06],oar:t=>{const a=t*3.1;return[-.42+Math.cos(a)*.12,Math.sin(a)*.34,.26+Math.cos(a)*.12,-1.05+Math.cos(a)*.3,.12]},ladle:t=>{const a=t*3.4;return[-.4+Math.cos(a)*.07,Math.sin(a)*.2,.2+Math.cos(a)*.05,-.5,.05]},
 pan:t=>{const u=t*.7%1,k=u<.16?Math.sin(u/.16*Math.PI):0;return[-.4-k*.22,Math.sin(t*2)*.05,.12-k*.1,-.35,.05+k*.12]},saw:t=>{const s=Math.sin(t*9);return[-.36+s*.13,.2+s*.16,.34-s*.05,-.8,.16]},knife:t=>[-.44+Math.sin(t*12)*.05,.1,.22,-1.15,.05],needle:t=>{const s=Math.sin(t*4.5);return[-.44-Math.max(0,s)*.14,.08+Math.max(0,s)*.14,.18,-1.15,.03]},
 tongs:t=>[-.42+Math.sin(t*2.2)*.03,-.1,.16+Math.sin(t*2.2)*.03,-.6,.12],shovel:t=>{const u=t*.9%1,k=u<.4?smooth(0,.4,u):1-smooth(.4,.75,u);return[-.24-k*.24,.5-k*.95,.34-k*.2,-.9-k*.4,.22]},spade:t=>[-.26,.1,.3,-.7,.24],sickle:t=>{const s=Math.sin(t*5);return[-.3+s*.05,s*.32,.62,-.75,.62]},
 hook:t=>{const s=Math.sin(t*5.2);return[-.46+s*.13,s*.2,-.16-Math.abs(s)*.08,-1.2-s*.36,.24]}};
/* a way to stand for anybody with that tool in their hand */
const holdPose=(q,tool,t)=>{const f=TPOSE[tool];if(!f)return false;const p=f(t);q.pull=p[0];const o=q.pose===zero4||!q.pose?q.pose=[0,0,0,0]:q.pose;o[0]=p[1];o[1]=p[2];o[2]=p[3];o[3]=p[4];return true};
function poseHero(dt,t){swingAnim=Math.min(1,swingAnim+dt*2.45);if(swingAnim<wasA-.05||swingAnim<.06&&wasA>=.06)swN++;wasA=swingAnim;const p=hero.pose??=[0,0,0,0],w=[0,0,0,0];let z=0,k=dt*13;hero.lunge=0;const busy=job&&job.phase!=='go'&&job.act&&job.act<4,tool=busy?(toolT>0?toolNow:TOOLFOR(job))?.[0]:toolT>0?toolNow?.[0]:null,W=wkind(),fighting=!busy&&!mounted&&(inFight()&&(job?.kind==='fight'||pit||fight||hitT<4||threats.length));
 if(hero.h!=null&&!fight&&!job?.act||down>0||cine){hero.pull+=(0-Math.max(0,hero.pull||0))*Math.min(1,dt*9)-Math.min(0,hero.pull||0);for(let i=0;i<4;i++)p[i]*=1-Math.min(1,dt*9);if(job?.kind==='gull')hero.pull=1;return}
 if(tool&&TPOSE[tool]){const q=TPOSE[tool](t);z=q[0];w[0]=q[1];w[1]=q[2];w[2]=q[3];w[3]=q[4]}
 else if(hero.carry||busy){z=1;w[1]=.06;if(['steal','offer','snare','heave','clam','rescue'].includes(job?.kind)){z=.55+Math.sin(t*6)*.06;w[1]=.55;w[3]=.5}}
 else if(fighting){const b=Math.sin(t*5.4)*.5+.5,m=1-Math.min(1,hero.mv*1.4);if(W==='bow'){w[0]=.55*m;w[2]=-.7;z=-.2}else if(W==='staff'){w[0]=.3*m;z=-.3;w[2]=-.35}else{w[0]=.34*m;z=-.34;w[2]=-.62}w[3]=(.16+b*.07)*m;w[1]=.1*m}
 /* the swing itself: over the top, across, and back the other way */
 if(swingAnim<1){const u=swingAnim,n=swN%3,two=tool?1:0;k=dt*40;
  if(fighting&&W==='bow'){const d=u<.12?u/.12:1-smooth(.5,1,u);w[0]=.95*d;w[1]=-.05*d;w[2]=-1.55*d-.7*(1-d);z=-.56*d+(u<.14?0:.12*d);w[3]=.12}
  else if(fighting&&W==='staff'){const d=u<.2?u/.2:1-smooth(.42,1,u);z=mix(-.3,-.82,d);w[0]=mix(.3,-.42,d);w[1]=.24*d;w[2]=-.35-.5*d;hero.lunge=.2*d}
  else if(tool||n===0||!fighting){const b=blow9(mix(.16,1,u),B9,two);z=b[0];w[0]=b[1];w[1]=b[2]+(tool?.05:0);w[2]=two?b[3]:-.3;w[3]=.12+Math.max(0,b[2])*.5;if(tool==='axe'){w[0]=b[1]*2.1;z*=.62;w[2]*=.62}hero.lunge=fighting?Math.max(0,b[2])*.6:0}
  else{const s=n===1?1:-1,d=u<.2?u/.2:u<.42?1-(u-.2)/.11:-1+smooth(.42,1,u);z=-.62-.06*Math.abs(d);w[0]=1.15*d*s;w[1]=.16;w[2]=-.3;w[3]=.2;hero.lunge=u<.5?.24*Math.sin(u/.5*Math.PI):0;if(u>.42){const e=smooth(.42,1,u);z=mix(z,-.34,e);w[0]=mix(-1.15*s,.34,e)}}}
 if(dialog&&!busy&&!fighting){z=0}
 if(z<0||hero.pull<0&&z<=0){const a=Math.min(0,hero.pull||0);hero.pull=a+(z-a)*Math.min(1,k);if(hero.pull>-.004&&z===0)hero.pull=0}else hero.pull=Math.max(0,hero.pull||0)+(z-Math.max(0,hero.pull||0))*Math.min(1,dt*9);
 /* nothing to do: scratch your head, roll your shoulders, look at your hands */
 if(!busy&&!tool&&!fighting&&swingAnim>=1&&hero.mv<.05&&!hero.emo&&!dialog&&!mounted&&hero.h==null){idleT9+=dt;const c=idleT9-7;if(c>0){const n=Math.floor(c/9)%3,u=c%9;if(u<1.8){const e=Math.sin(u/1.8*Math.PI);if(n===0){hero.pull=-.98*e;w[1]=.05*e;w[0]=-.1*e}else if(n===1){w[0]=.5*Math.sin(u/1.8*Math.PI*2);w[1]=-.16*e;w[2]=-.4*e;hero.pull=-.15*e}else{w[2]=-1.15*e;w[1]=.2*e;hero.pull=-.42*e}}}}else idleT9=0;
 for(let i=0;i<4;i++)p[i]+=(w[i]-p[i])*Math.min(1,k)}

/* ---- everybody else: smiths hit things, cooks stir things, miners mine, and anyone you talk to talks with their hands */
const WORK9={smith:'hammer',dsmith:'hammer',cook:'ladle',bisque:'ladle'};
function poseFolk(dt,t){for(const q of folk){if(q.hide||Math.abs(q.x-hero.x)>34||Math.abs(q.y-hero.y)>34)continue;const moving=q.mv>.15,o=q.pose;
 if(q.busy>0&&!moving||q===talkQ9&&dialog){const p=q.pose===zero4||!o?q.pose=[0,0,0,0]:o,a=t*2.3+(q.ph||0),e=Math.min(1,dt*7);q.pull=Math.min(0,(q.pull||0)+(-.2-.16*Math.max(0,Math.sin(a))-Math.min(0,q.pull||0))*e);p[0]+=(Math.sin(a*.6)*.14-p[0])*e;p[1]+=(.03-p[1])*e;p[2]+=(-.3-.5*Math.max(0,Math.sin(a*.8+2))-p[2])*e;p[3]*=1-e;q.wk=1;continue}
 const w=q.kind!=='named'&&(q.look==='miner'||q.look==='dmine')?(t+q.ph*3)%11<5?'pick9':null:WORK9[q.look];
 if(w&&!moving&&!(q.path&&q.path.length)){if(w==='pick9'){const p=q.pose===zero4||!o?q.pose=[0,0,0,0]:o;blow9((t*.62+q.ph)%1,B9);q.pull=B9[0];p[0]=B9[1];p[1]=B9[2]+.08;p[2]=B9[3];p[3]=.14}else if((t+q.ph*2)%13<8.5)holdPose(q,w,t+q.ph);else calm9(q,dt);q.wk=1;continue}
 /* a wave, now and then, instead of a shout */
 if(q.wv>0){q.wv-=dt;const p=q.pose===zero4||!o?q.pose=[0,0,0,0]:o,e=Math.min(1,q.wv*4,(1.5-q.wv)*5);q.pull=(-.98+Math.sin(t*13)*.07)*e;p[0]=-.12*e;q.wk=1;continue}
 if(q.wk)calm9(q,dt)}}
function calm9(q,dt){const e=Math.min(1,dt*8),p=q.pose;q.pull=(q.pull||0)*(1-e);let m=Math.abs(q.pull);if(p)for(let i=0;i<4;i++){p[i]*=1-e;m+=Math.abs(p[i])}if(m<.02){q.pull=0;q.wk=0;if(p)q.pose=undefined}}

/* ---------- feet: dust on roads, splashes in puddles, and prints of snow */
let stepA=0;function feet(dt){const g=hero._g;if(!g||hero.h!=null||cine||mounted||hero.lift>.1)return;const n=Math.floor(g.ph/Math.PI);if(n===stepA)return;stepA=n;if(g.A<.35)return;const s=n%2?1:-1,x=hero.x+Math.cos(hero.a)*.13*s-Math.sin(hero.a)*.1,y=hero.y+Math.sin(hero.a)*.13*s+Math.cos(hero.a)*.1,h=surf(x,y)+.05,f=underfoot(x,y);if(f==='wet'){burst(x,h,y,4,['#dff6fb'],1.5,.7,.6,'drop');ring9(x,h+.02,y,.75,'#dff6fb',.5,.5)}else if(f)burst(x,h,y,2,[f],.35,.35,.62+g.A*.25,'puff')}
function underfoot(x,y){const i=Math.floor(x),j=Math.floor(y);if(indoors)return null;if(x>=MOX&&x<MOX+MAINM.w){const f=MAINM.FL[j*MAINM.w+i-MOX];return f===3?'#e6cd96':f===4?'#f4f9fc':f===2?'#b89c74':f===5?null:null}if(zone==='town'){if(typeof TIDAL!=='undefined'&&low&&fl(x,y)===TIDAL)return'wet';const f=FL[j*N+i];return f===DIRT?'#b89c74':f===PAVE?null:H(x,y)<.75&&f!==undefined&&!DK[j*N+i]?'#dcc898':null}return zone==='scour'?'#cfc6b4':zone==='grim'?'#6b6066':null}

"use strict";
/* Procedural background music (WebAudio only). Calm by design: no drums or hi-hats, consonant pentatonic/suspended harmony, soft sine/triangle voices,
   slow attacks, a generated reverb plus a gentle echo. Each depth zone retunes it (key, tempo 72 → 40 bpm, brightness, how sparse the melody is);
   the zone changes on the next bar, so sinking drifts the music from warm and open to slow, low and spacious.
   API: MU.init(ctx,out) · MU.play() / MU.pause() · MU.zone(i) · MU.tension(bool) · MU.duck() · MU.finale(depth). MU.fill(t) schedules notes up to time t. */
const MZ=[
 {bpm:72,root:146.8,sc:[0,2,4,7,9],ch:[[0,4,7,14],[-3,0,4,9],[5,9,12,16],[7,11,14,19]],pad:.05,cut:1500,mel:.34,bell:.06,wet:.38},
 {bpm:64,root:146.8,sc:[0,3,5,7,10],ch:[[0,7,12,15],[-4,3,8,12],[-2,5,10,14],[-5,2,7,10]],pad:.05,cut:1150,mel:.26,bell:.12,wet:.46},
 {bpm:56,root:110,sc:[0,3,5,7,10],ch:[[0,7,12,15],[-4,3,8,15],[5,12,17],[-2,5,10,14]],pad:.055,cut:850,mel:.18,bell:.2,wet:.54},
 {bpm:50,root:98,sc:[0,2,3,7,10],ch:[[0,7,14],[-2,5,12],[-4,3,10],[0,7,10,15]],pad:.055,cut:640,mel:.12,bell:.24,wet:.6},
 {bpm:44,root:82.4,sc:[0,2,7,10],ch:[[0,7,14],[5,12,19],[-2,5,14],[0,7,12]],pad:.06,cut:500,mel:.08,bell:.26,wet:.66},
 {bpm:40,root:73.4,sc:[0,2,7,9],ch:[[0,7,16],[5,12,16],[0,7,14],[-5,2,9]],pad:.06,cut:440,mel:.07,bell:.28,wet:.7}];
const MU={c:null,out:null,on:false,zi:0,pz:0,s:0,nt:0,ten:0,vol:.34,tm:0,
 init(c,out){this.c=c;this.out=out;const i=this.in=c.createGain();i.connect(out);
  /* reverb: a generated 3.4 s stereo tail */
  const len=Math.round(c.sampleRate*3.4),ir=c.createBuffer(2,len,c.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let k=0;k<len;k++)d[k]=(Math.random()*2-1)*Math.pow(1-k/len,2.6)}
  const cv=c.createConvolver(),rl=c.createBiquadFilter(),rg=this.rg=c.createGain();cv.buffer=ir;rl.type="lowpass";rl.frequency.value=2600;rg.gain.value=.38;i.connect(cv);cv.connect(rl);rl.connect(rg);rg.connect(out);
  /* soft echo */
  const dl=this.dl=c.createDelay(2),fb=c.createGain(),wl=c.createBiquadFilter(),eg=c.createGain();dl.delayTime.value=.62;fb.gain.value=.38;wl.type="lowpass";wl.frequency.value=1200;eg.gain.value=.16;
  i.connect(dl);dl.connect(wl);wl.connect(fb);fb.connect(dl);wl.connect(eg);eg.connect(out)},
 play(){if(!this.c||this.on)return;this.on=true;this.nt=this.c.currentTime+.1;if(this.out.gain){this.out.gain.cancelScheduledValues(this.c.currentTime);this.out.gain.setTargetAtTime(this.vol,this.c.currentTime,1.2)}
  clearInterval(this.tm);this.tm=setInterval(()=>this.fill(this.c.currentTime+.5),120)},
 pause(){if(!this.c)return;this.on=false;clearInterval(this.tm);if(this.out.gain)this.out.gain.setTargetAtTime(0,this.c.currentTime,.25)},
 zone(i){this.pz=i},tension(b){this.ten=b?1:0},
 duck(){if(!this.on||!this.out.gain)return;const t=this.c.currentTime;this.out.gain.setTargetAtTime(this.vol*.45,t,.08);this.out.gain.setTargetAtTime(this.vol,t+.9,.6)},
 fill(until){while(this.nt<until){this.stp(this.nt);this.nt+=60/MZ[this.zi].bpm/2}},
 stp(t){const s=this.s++;if(s%16===0&&this.pz!==this.zi){this.zi=this.pz;const z=MZ[this.zi];this.dl.delayTime.setTargetAtTime(60/z.bpm*.75,t,.5);this.rg.gain.setTargetAtTime(z.wet,t,1)}
  const z=MZ[this.zi],sd=60/z.bpm/2,ch=z.ch[(s>>5)&3],n=(semi,o)=>z.root*Math.pow(2,(semi+12*(o||0))/12),pick=a=>a[Math.random()*a.length|0];
  if(s%32===0)this.pad(t,ch.map(x=>n(x,0)),sd*32,z);
  if(s%16===0)this.bass(t,n(ch[0],-1),sd*16);
  if(s%2===0&&Math.random()<z.mel)this.glass(t,n(Math.random()<.6?pick(ch):pick(z.sc),1+(Math.random()<.25?1:0)),sd*6);
  if(s%4===2&&Math.random()<z.bell)this.bell(t,n(pick(z.sc),2));
  if(this.ten&&s%4===0)this.pulse(t,n(0,-1))},
 /* warm pad: detuned triangles through a low filter, slow swell, long overlap into the next chord */
 pad(t,fs,d,z){const c=this.c;fs.forEach(f=>[-5,5].forEach(dt=>{const o=c.createOscillator(),g=c.createGain(),lp=c.createBiquadFilter();o.type="triangle";o.frequency.value=f;o.detune.value=dt;lp.type="lowpass";lp.frequency.value=z.cut;lp.Q.value=.3;
   const v=z.pad/fs.length;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+d*.4);g.gain.setValueAtTime(v,t+d*.85);g.gain.linearRampToValueAtTime(.0001,t+d*1.35);o.connect(lp);lp.connect(g);g.connect(this.in);o.start(t);o.stop(t+d*1.4)}))},
 bass(t,f,d){const c=this.c,o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.055,t+.4);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(this.in);o.start(t);o.stop(t+d+.05)},
 /* glassy melody note: sine + a quiet octave, soft attack, long fade */
 glass(t,f,d){const c=this.c;[[1,.032],[2,.007]].forEach(([m,v])=>{const o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.value=f*m;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.03);g.gain.exponentialRampToValueAtTime(.0004,t+d);o.connect(g);g.connect(this.in);o.start(t);o.stop(t+d+.05)})},
 /* soft bell: harmonic partials only, so it chimes instead of clanging */
 bell(t,f){const c=this.c;[[1,.026],[2,.007],[3,.003]].forEach(([m,v])=>{const o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.value=f*m;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0003,t+3.2/m+.4);o.connect(g);g.connect(this.in);o.start(t);o.stop(t+3.8)})},
 /* last 5 seconds: a soft low pulse, felt more than heard */
 pulse(t,f){const c=this.c,o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.07,t+.04);g.gain.exponentialRampToValueAtTime(.001,t+.45);o.connect(g);g.connect(this.in);o.start(t);o.stop(t+.5)},
 /* end screen: a slow rising bell arpeggio, longer the deeper you got */
 finale(d){if(!this.c||!this.on)return;const t=this.c.currentTime+.15,sc=[0,4,7,12,14,16,19,24],n=Math.min(8,3+Math.floor(d/1000));for(let i=0;i<n;i++)this.bell(t+i*.18,261.6*Math.pow(2,sc[i]/12))}};

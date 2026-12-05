"use strict";
/* Audio: 100% procedural WebAudio, no files. Buses: sfx / amb (underwater ambience) / mus (music.js) -> master -> compressor.
   AU.env(depth, speed) retunes the ambience as you sink: waves at the surface, a muffled rumble that closes down with depth, a deep drone, and a rush while you sink fast. All kept soft: the ambience sits well under the music. */
const SND="krillion.snd";
const AU={c:null,mute:false,music:true,
 load(){try{const s=JSON.parse(localStorage.getItem(SND)||"{}");if(typeof s.mute==="boolean")this.mute=s.mute;if(typeof s.music==="boolean")this.music=s.music}catch(e){}},
 save(){try{localStorage.setItem(SND,JSON.stringify({mute:this.mute,music:this.music}))}catch(e){}},
 init(){try{if(!this.c){const c=this.c=new(window.AudioContext||window.webkitAudioContext)();this.m=c.createGain();this.m.gain.value=this.mute?0:.85;const cp=c.createDynamicsCompressor();this.m.connect(cp);cp.connect(c.destination);
   this.sfx=c.createGain();this.amb=c.createGain();this.mus=c.createGain();this.amb.gain.value=.3;this.mus.gain.value=0;[this.sfx,this.amb,this.mus].forEach(g=>g.connect(this.m));
   const nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=nb.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){b=b*.96+(Math.random()*2-1)*.2;d[i]=b*3}this.nb=nb;this.ambience();MU.init(c,this.mus);this.musicState()}
  if(this.c.state==="suspended")this.c.resume()}catch(e){}},
 /* noise source with its own filter; returns {s,f,g} */
 nz(type,f,q,v,dest){const c=this.c,s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nb;s.loop=true;fl.type=type;fl.frequency.value=f;fl.Q.value=q||1;g.gain.value=v;s.connect(fl);fl.connect(g);g.connect(dest);s.start();return{s,f:fl,g}},
 ambience(){const c=this.c;this.w=this.nz("bandpass",650,.7,0,this.amb);this.r=this.nz("lowpass",700,.3,.1,this.amb);this.h=this.nz("bandpass",1700,.6,0,this.amb);
  const lf=c.createOscillator(),lg=c.createGain();lf.frequency.value=.07;lg.gain.value=.025;lf.connect(lg);lg.connect(this.w.g.gain);lf.start();
  this.dr=c.createGain();this.dr.gain.value=0;const lp=c.createBiquadFilter();lp.type="lowpass";lp.frequency.value=150;[55,82.4,110.5].forEach(f=>{const o=c.createOscillator();o.type="triangle";o.frequency.value=f;o.connect(lp);o.start()});lp.connect(this.dr);this.dr.connect(this.amb)},
 env(d,v){if(!this.c)return;const t=this.c.currentTime,k=Math.min(1,d/4000),a=Math.min(1,Math.abs(v)*.06);
  this.w.g.gain.setTargetAtTime(d<40?.06*(1-d/40):0,t,.6);this.r.f.frequency.setTargetAtTime(80+620*Math.pow(.04,k),t,.8);this.r.g.gain.setTargetAtTime(.1-.04*k,t,.8);
  this.dr.gain.setTargetAtTime(.006+.035*k,t,1.2);this.h.g.gain.setTargetAtTime(a*.07*(d>5?1:0),t,.25);this.h.f.frequency.setTargetAtTime(700+Math.abs(v)*180,t,.25);
  if(d>700&&Math.abs(v)>1.4&&Math.random()<.04)this.creak()},
 setMute(m){this.mute=m;this.save();if(this.m)this.m.gain.setTargetAtTime(m?0:.85,this.c.currentTime,.05)},
 setMusic(m){this.music=m;this.save();this.musicState()},
 musicState(){if(!this.c)return;if(this.music&&!this.mute)MU.play();else MU.pause()},
 /* ---- one-shot building blocks ---- */
 t(f,d,ty,v,to,dl){if(this.mute||!this.c)return;try{const c=this.c,o=c.createOscillator(),g=c.createGain(),s=c.currentTime+(dl||0);o.type=ty;o.frequency.setValueAtTime(f,s);if(to)o.frequency.exponentialRampToValueAtTime(to,s+d);g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g);g.connect(this.sfx);o.start(s);o.stop(s+d)}catch(e){}},
 n(d,v,type,f1,f2,q,dl){if(this.mute||!this.c)return;try{const c=this.c,s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain(),t0=c.currentTime+(dl||0);s.buffer=this.nb;fl.type=type;fl.Q.value=q||1;fl.frequency.setValueAtTime(f1,t0);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t0+d);g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(.001,t0+d);s.connect(fl);fl.connect(g);g.connect(this.sfx);s.start(t0,Math.random());s.stop(t0+d)}catch(e){}},
 /* ---- game sounds ---- */
 ping(){this.t(950,.8,"sine",.12,450);this.t(950,.8,"sine",.05,450,.28)},tick(){this.t(1200,.05,"triangle",.07)},buzz(){this.t(150,.22,"triangle",.13,95)},rumble(){this.t(60,1.4,"sine",.22,26);this.n(1.1,.12,"lowpass",300,50)},
 whoosh(){this.t(900,.4,"triangle",.035,110);this.n(.5,.1,"bandpass",300,2600,1.2)},zone(){this.t(98,.9,"triangle",.14,196);this.t(196,.7,"sine",.08,392,.15);this.t(49,1.2,"sine",.12,49)},
 chime(k){const ns=({krillion:[523,659,784,1047,1319,1568],deep:[440,554,659,880],rare:[349,440,523],school:[294,370,440],clever:[262,330],plank:[220,262],pass:[180,130]})[k];ns.forEach((f,i)=>{this.t(f,.45,"sine",.1,0,i*.07);if(k!=="pass")this.t(f*2.76,.3,"sine",.025,0,i*.07)})},
 click(){this.t(780,.04,"square",.035,520)},hover(){this.t(1500,.025,"sine",.03)},key(){this.t(520+Math.random()*220,.03,"triangle",.04)},submit(){this.t(660,.07,"sine",.08);this.t(990,.12,"sine",.08,0,.06)},
 splash(){this.n(.7,.2,"lowpass",3200,300);this.n(.35,.1,"highpass",2500,6000,.7);this.bub(6)},
 bub(n){for(let i=0;i<n;i++){const f=280+Math.random()*500,dl=Math.random()*.5;this.t(f,.09,"sine",.05,f*1.8,dl)}},
 creak(){this.t(58,1.1,"triangle",.08,44);this.t(61,1.1,"triangle",.05,48,.05);this.n(1,.07,"bandpass",180,120,5)},
 whale(){const t=(f,to,d,dl)=>{this.t(f,d,"sine",.09,to,dl);this.t(f*2,d,"sine",.03,to*2,dl)};t(160,300,1.3);t(300,190,1.6,1.2);t(190,260,1.2,2.6)},
 stamp(){this.t(95,.25,"sine",.18,38);this.n(.08,.12,"highpass",3000,3000)},count(){this.t(1700+Math.random()*300,.02,"triangle",.025)},
 beat(){this.t(72,.14,"sine",.2,42);this.t(66,.16,"sine",.15,40,.17)},
 sparkle(){for(let i=0;i<9;i++)this.t(1800+Math.random()*2400,.35,"sine",.04,0,i*.07)},
 dive(m){const k=Math.min(1,m/1000);this.t(520,1.1+k,"sine",.07,70);this.t(260,1.2+k,"triangle",.05,45,.05);this.n(1.3+k,.13,"bandpass",1400,180,1.4);this.bub(8+(k*10|0))},
 riser(){this.n(.7,.12,"bandpass",180,4200,2.5);this.t(110,.7,"triangle",.06,880);this.t(55,.7,"sine",.12,110)},
 boom(){this.t(62,1.8,"sine",.3,26);this.n(1.2,.22,"lowpass",900,60);this.t(1046,1.4,"triangle",.06,0,.02);this.t(1568,1.4,"triangle",.05,0,.06)},
 crack(){this.n(.18,.2,"highpass",2400,6000,.8);this.t(3400,.07,"square",.03,1600);this.t(2200,.05,"square",.025,900,.04)},
 tile(i,t){const p={krillion:1568,deep:1175,rare:988,school:784,clever:659,plank:523,pass:262}[t]||523;this.t(p,.18,"square",.035,0);this.t(p*2,.12,"sine",.03,0,.02)},
 deep(){this.t(98,1.7,"sine",.17,46);this.t(392,1,"sine",.06,196,.05);this.t(1318,1.3,"sine",.05,1318,.3);this.n(1.5,.09,"bandpass",700,160,2);this.bub(14)},
 glint(){this.t(2637,.5,"sine",.035,0);this.t(3951,.4,"sine",.02,0,.03)},
 aura(){if(this.mute||!this.c)return;try{const c=this.c,t0=c.currentTime;[261.6,329.6,392,493.9,659.3,987.8].forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain();o.type=i%2?"sine":"triangle";o.frequency.value=f;o.detune.value=(i-2.5)*4;
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.045,t0+.35);g.gain.exponentialRampToValueAtTime(.001,t0+2.2);o.connect(g);g.connect(this.sfx);o.start(t0);o.stop(t0+2.3)})}catch(e){}},
 fanfare(d){const r=261.6,sc=[0,4,7,12,16,19,24],n=Math.min(7,3+Math.floor(d/1500));for(let i=0;i<n;i++){const f=r*Math.pow(2,sc[i]/12);this.t(f,.9,"triangle",.09,0,i*.11);this.t(f*2,.6,"sine",.04,0,i*.11)}}};
AU.load();

/* ---------- the soundtrack: 24 songs made for Brackwater (snd/ holds the code that plays every note of them), one for every kind of place and trouble.
   They sit next to the page as music/<name>.mp3, or inside it in the offline copy. Only the ones you need get loaded. Off with the sound, or by itself */
const MUSIC_AT=document.documentElement.dataset.music||'music/',SONGK=Object.keys(TRACKS).filter(k=>k!=='win');
const mus={out:null,lp:null,cur:null,buf:new Map,busy:new Map,bad:new Map,at:{},want:'',hold:0,since:0,pin:'',turn:{},fk:{},fm:null,afterF:0,wins:-1,dull:0,told:0,tk:0};
const musVol=()=>.4*musV();
function musUp(){if(mus.out?.context===ac)return;const v=ac.createGain(),l=ac.createBiquadFilter();l.type='lowpass';l.frequency.value=2e4;l.Q.value=.3;v.gain.value=musVol();l.connect(v).connect(ac.destination);mus.out=v;mus.lp=l;mus.cur=null;mus.dull=0}
async function songData(k){const el=document.getElementById('song-'+k);if(el){const b=atob(el.textContent.trim()),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer}const r=await fetch(MUSIC_AT+k+'.mp3');if(!r.ok)throw Error('song '+r.status);return r.arrayBuffer()}
/* 32,000 samples a second loses nothing you can hear in these files, and takes a third less memory on a phone */
const decode=a=>{const O=window.OfflineAudioContext||window.webkitOfflineAudioContext,b=a.slice(0);try{return new O(2,1,32000).decodeAudioData(a).catch(()=>ac.decodeAudioData(b))}catch(e){return ac.decodeAudioData(b)}};
function loadSong(k){if(mus.buf.has(k)||mus.busy.has(k)||(mus.bad.get(k)||0)>performance.now())return;mus.busy.set(k,songData(k).then(decode).then(b=>{mus.buf.set(k,b);mus.bad.delete(k);for(const q of mus.buf.keys()){if(mus.buf.size<=3)break;if(q!==k&&q!==mus.cur?.k&&q!==mus.want&&q!==mus.pin&&q!=='win')mus.buf.delete(q)}}).catch(()=>mus.bad.set(k,performance.now()+15000)).finally(()=>mus.busy.delete(k)))}
/* where a song has got to, how often it has gone round, and which beat it's on */
const songPos=c=>{const S=TRACKS[c.k],e=Math.max(0,ac.currentTime-c.t0),L=S.le-S.ls;return e<S.le?[e,0]:[S.ls+(e-S.ls)%L,Math.floor((e-S.ls)/L)]},beatNow=()=>mus.cur&&ac?.state==='running'?songPos(mus.cur)[0]*TRACKS[mus.cur.k].bpm/60:null;
function dropSong(f=1){const c=mus.cur;if(!c)return;mus.cur=null;const t=ac.currentTime;if(c.k!=='win')mus.at[c.k]={p:songPos(c)[0],w:Date.now()};c.g.gain.cancelScheduledValues(t);c.g.gain.setValueAtTime(c.g.gain.value,t);c.g.gain.linearRampToValueAtTime(0,t+f);c.s.stop(t+f+.05)}
function playSong(k,f=1.2,top=false){const b=mus.buf.get(k),S=TRACKS[k],o=mus.at[k];if(!b)return false;dropSong(f);const t=ac.currentTime+.03,s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.loop=true;s.loopStart=S.ls;s.loopEnd=Math.min(S.le,b.duration-.01);
 /* come back to a place soon and its song carries on from the bar it was on */
 const bar=240/S.bpm,p=!top&&o&&Date.now()-o.w<3e5?Math.floor(o.p/bar)*bar:0;g.gain.setValueAtTime(p?0:1,t);if(p)g.gain.linearRampToValueAtTime(1,t+f);s.connect(g).connect(mus.lp);s.start(t,p);mus.cur={k,s,g,t0:t-p};mus.since=0;nowPlaying(k);return true}
/* ---- what should be playing here */
const Z9K=()=>zone==='tomb'&&KG.on>0&&!kingQ.hide&&hero.y>76,HOTS=new Set(['king','fight','raid','boss','bigboss','champ','arena','race','storm']);
/* a song and who takes over once you've heard it a few times */
const SWAP={town:'home',townnight:'home',road:'road2',road2:'road',roadnight:'deep',crown:'road',lock:'townnight',dune:'road2',wick:'road',spire:'title',grim:'deep',scour:'roadnight',sea:'title',deep:'roadnight',home:'townnight'};
const cityBy=()=>{let b='',d=1e9;for(const k in MAINM.CITY){const c=MAINM.CITY[k],q=Math.hypot(hero.x-MOX-c[1],hero.y-c[2])-c[3];if(q<d){d=q;b=k}}return[b,d]};
/* chickens don't get a battle theme. Something your size does, unless you've been farming it */
const bigFight=()=>{const m=job?.kind==='fight'?job.m:null;if(m!==mus.fm){mus.fm=m;if(m&&!m.d){const q=mus.fk[m.kind]??={n:0,t:0},w=Date.now();if(w-q.t>4e5)q.n=0;q.t=w;q.n++}}const d=m&&foe(m);if(d&&!d.tame&&!m.tut&&(threats.length>2||(d.atk||0)*1.12>=combat()&&(mus.fk[m.kind]?.n||0)<4&&combat()>5))mus.afterF=5;return mus.afterF>0};
function placeSong(){const Z=zone;if(Z==='tomb')return'tombs';if(Z==='bath')return hero.y>60?'home':'lock';if(Z==='home'||Z==='chart')return'home';if(Z==='scour')return'scour';if(Z==='sea')return'sea';if(Z==='grim')return'grim';
 if(Z==='main'){if(Math.hypot(hero.x-MOX-136,hero.y-172)<27)return'arena';const [k,d]=cityBy();if(d<10)return{crown:'crown',lock:'lock',dune:'dune',wick:'wick',spire:'spire',well:'dune'}[k]||'road2';if(d<34&&(k==='wick'||k==='spire'))return k;if(MAINM.sandy(hero.x-MOX,hero.y)>.5)return'dune';return isNight()?'roadnight':'road'}
 if(Z!=='town')return'deep';if(isNight())return hero.x>82&&hero.x<192&&hero.y>54&&hero.y<184?'townnight':'roadnight';return hero.x>82&&hero.x<192&&hero.y>54&&hero.y<184?'town':'road'}
function troubleSong(){if(cine)return'title';const m=job?.kind==='fight'?job.m:null;if(TH9||m?.kind==='wyrm'||slam?.m?.kind==='wyrm')return'bigboss';if(TY)return TY.i>=8?'champ':'arena';if(pit?.boss)return'storm';
 if(zone==='scour'){const u=surgeU();if(u>=0&&u<SG.warn+SG.sweep)return'storm';if(ext||rit||rvUp().some(m=>Math.hypot(m.x-hero.x,m.y-hero.y)<24))return'raid'}
 if(Z9K())return'king';if(fight||slam?.m&&foe(slam.m).boss||m&&foe(m).boss)return'boss';if(pit)return pit.wave%5===4?'raid':'fight';if(ride||job?.kind==='sled'||zone==='sea'&&SEA_.race)return'race';if(zone==='town'&&low&&onBare())return tideNow().left<27?'storm':TW.k==='ghost'?'champ':'race';
 if(ev?.k==='raid'&&!ev.won&&zone==='town'&&Math.hypot(ev.x-hero.x,ev.y-hero.y)<60)return'raid';if(zone==='sea'){if(SEA_.on&&seaFoes().some(q=>q.mad&&Math.hypot(q.x-SEA_.x,q.y-SEA_.y)<50))return'raid';if(SEA_.stormy>.4)return'storm'}return bigFight()?'fight':''}
function songHere(){const h=troubleSong();if(h)return h;const p=placeSong(),c=mus.cur;if(c&&(c.k===p||c.k===SWAP[p])&&!mus.pin){const [,n]=songPos(c);if(n>=(c.k===p?3:1)&&SWAP[p])mus.turn[p]=c.k===p?1:0}return mus.turn[p]?SWAP[p]:p}
/* every boss, champion and crown adds one here; when it goes up, that's a win */
const BOSSK=Object.keys(G.MOBS).filter(k=>G.MOBS[k].boss),winN=()=>BOSSK.reduce((t,k)=>t+(me.n.kills[k]||0),0)+(me.n.krak||0)+(me.n.slag||0)+(me.n.under||0)+(me.n.thal||0)+(me.crown?.w||0);
/* ---- run every frame, does something ten times a second */
let bandOff=0;function bandStep(dt){if(bandOff>0){bandOff-=dt;return}try{band(dt)}catch(e){bandOff=4;console.error('music: '+e.message+' '+String(e.stack).split('\n')[1])}}
function band(dt){mus.tk+=dt;if(mus.tk<.1)return;const st=Math.min(mus.tk,.5);mus.tk=0;if(!(loud&&me.music&&ac?.state==='running')){if(mus.cur)dropSong(.25);mus.wins=-1;return}
 musUp();mus.since+=st;if(mus.afterF>0)mus.afterF-=st;const w=winN();if(mus.wins>=0&&w>mus.wins&&!mus.pin)songWin();mus.wins=w;loadSong('win');
 /* knocked out: the record slows down and stops */
 if(down>0&&mus.cur&&!mus.cur.dead){const c=mus.cur,t=ac.currentTime;c.dead=1;c.s.playbackRate.setValueAtTime(1,t);c.s.playbackRate.linearRampToValueAtTime(.02,t+1.1);c.g.gain.setTargetAtTime(0,t+.7,.2)}if(mus.cur?.dead){if(down>0)return;mus.cur.g.gain.value=0;const k=mus.cur.k;dropSong(.05);delete mus.at[k]}
 const want=mus.pin||songHere(),hot=!!mus.pin||HOTS.has(want);if(want!==mus.want){mus.want=want;mus.hold=0}else mus.hold+=st;loadSong(want);
 const c=mus.cur;if((!c||c.k!==want)&&!(mus.jing>ac.currentTime)&&mus.buf.has(want)){const wait=!c?0:hot?.12:HOTS.has(c.k)?.8:mus.since<9?4:1.7;if(mus.hold>=wait)playSong(want,!c?.5:hot?.28:1.6,HOTS.has(want))}
 /* indoors it's coming through the wall. Nearly dead, it goes underwater */
 const f=mus.pin?2e4:me.hp<maxHp()*.22&&!down&&!cine&&(threats.length||job?.kind==='fight'||fight||pit||TY)?520:indoors&&(zone==='town'||zone==='main')?1150:2e4;if(f!==mus.dull){mus.dull=f;const t=ac.currentTime;mus.lp.frequency.cancelScheduledValues(t);mus.lp.frequency.setTargetAtTime(f,t,.16)}
 const k=mus.cur?.k;if(k&&!mus.pin&&mus.since>4&&!(me.songs||='').split(' ').includes(k)){me.songs=(me.songs+' '+k).trim();dirty=true}}
/* two seconds of showing off */
function songWin(){const b=mus.buf.get('win');if(!b)return;dropSong(.12);const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;g.gain.value=1;s.connect(g).connect(mus.out);s.start();mus.jing=ac.currentTime+4.4}
/* a tab nobody is looking at plays nothing */
document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden)ac.suspend();else if(loud)ac.resume()});
/* ---- the line that says what's on, and the list of everything */
let npT=0;function nowPlaying(k){const e=$('np');if(!e||k==='win')return;e.innerHTML=`<i class="eq"><u></u><u></u><u></u></i>${esc(TRACKS[k].t)}`;e.style.setProperty('--b',60/TRACKS[k].bpm+'s');e.hidden=false;e.classList.remove('out');clearTimeout(npT);npT=setTimeout(()=>{e.classList.add('out');npT=setTimeout(()=>e.hidden=true,600)},5200)}
const heardN=()=>(me.songs||'').split(' ').filter(k=>SONGK.includes(k)).length;
let songY=0;const songDialog=()=>(songY=-1,{title:'Soundtrack',close:'Done',drawn(){const l=$('shop').querySelector('.songs'),p=l.querySelector('[aria-pressed=true]');l.scrollTop=songY<0?(p?p.offsetTop-l.offsetTop-60:0):songY;songY=l.scrollTop;l.onscroll=()=>songY=l.scrollTop},html:()=>{const on=loud&&me.music?mus.pin||mus.cur?.k:'',h=(me.songs||'').split(' ');return`<p>${heardN()} of ${SONGK.length} heard out in the world. Pick any song and it stays on wherever you go.</p><div class="songs">${SONGK.map(k=>`<button data-song="${k}" aria-pressed="${k===on}" style="--b:${60/TRACKS[k].bpm}s"><i class="eq${k===on?'':' still'}"><u></u><u></u><u></u></i><span>${esc(TRACKS[k].t)}<small>${TRACKS[k].w}</small></span><em>${h.includes(k)?'heard':''}</em></button>`).join('')}</div>`},pick({song}){if(!TRACKS[song])return;if(!me.music)me.music=1;if(!loud)setSound(true);mus.pin=song;loadSong(song);mus.hold=9;delete mus.at[song];dirty=true},buttons:()=>mus.pin?[["Follow the world again",()=>{mus.pin='';mus.hold=9},'go']]:[]});
$('np').onclick=()=>{if(!dialog&&!PAUSE())openDialog(songDialog())};

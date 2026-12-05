/* C0VE: colorways, sound and small helpers (loaded before the page script). */
/* name, mode, bg, s1, s2, line, ink, mute, acc, onAcc, blk, onBlk */
const P=[
 ['Cargo Olive','d','#1b1d14','#25281c','#2e3223','#414631','#e6e1cd','#a29d86','#e2832f','#1b1d14','#6e7340','#f0ead4'],
 ['Mocha','d','#1c1510','#2a2019','#33271e','#4a3a2c','#eadbc2','#a8957c','#4b8df0','#0f0b08','#b07a48','#1c1510']
];

const KEYS=['bg','s1','s2','line','ink','mute','acc','onacc','blk','onblk'];
const DEFAULT_CW='Cargo Olive';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const seeded=str=>{let s=[...str].reduce((a,c)=>(a*31+c.charCodeAt(0))%2147483647,7)||1;return()=>(s=s*16807%2147483647)/2147483647};
const root=document.documentElement, meta=document.querySelector('meta[name=theme-color]');

/* sound: off until someone turns it on */
const AU={c:null,on:store.get('lagoon-sound')==='1',
  init(){try{this.c=this.c||new(window.AudioContext||window.webkitAudioContext)();if(this.c.state==='suspended')this.c.resume()}catch(e){}},
  t(f,d,ty,v,to,dl){if(!this.on)return;this.init();if(!this.c)return;try{const c=this.c,o=c.createOscillator(),g=c.createGain(),st=c.currentTime+(dl||0);o.type=ty;o.frequency.setValueAtTime(f,st);if(to)o.frequency.exponentialRampToValueAtTime(to,st+d);g.gain.setValueAtTime(v,st);g.gain.exponentialRampToValueAtTime(.001,st+d);o.connect(g);g.connect(c.destination);o.start(st);o.stop(st+d+.02)}catch(e){}},
  noise(d,v,f){if(!this.on)return;this.init();if(!this.c)return;try{const c=this.c,b=c.createBuffer(1,c.sampleRate*d,c.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;const s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=b;fl.type='bandpass';fl.frequency.value=f;g.gain.setValueAtTime(v,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+d);s.connect(fl);fl.connect(g);g.connect(c.destination);s.start()}catch(e){}},
  tick(){this.t(1400,.04,'triangle',.05)},
  swap(){this.noise(.28,.22,2600);this.t(900,.05,'square',.02)},
  chime(){[523,659,784,1047].forEach((f,i)=>this.t(f,.35,'sine',.07,0,i*.06))},
  ping(){this.t(980,.5,'sine',.08,520)}};
const SVG=p=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
const SND1=SVG('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>'),SND0=SVG('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>');
function wireSound(){
  const bs=$$('[data-snd]');if(!bs.length)return;
  const label=()=>bs.forEach(b=>{b.setAttribute('aria-pressed',AU.on);if(b.classList.contains('ib')){b.innerHTML=AU.on?SND1:SND0;b.title=AU.on?'Sound on':'Sound off'}else b.textContent=AU.on?'Sound on':'Sound off'});
  label();bs.forEach(b=>b.addEventListener('click',()=>{AU.on=!AU.on;store.set('lagoon-sound',AU.on?'1':'0');label();AU.ping()}));
}

/* colorways: the pick is saved on this device and read back by the inline script in each page head */
const favSvg=p=>"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='"+p[2]+"'/><rect x='18' y='16' width='28' height='42' rx='6' fill='"+p[10]+"'/><rect x='24' y='6' width='16' height='12' rx='3' fill='"+p[8]+"'/></svg>";
let cur=Math.max(0,P.findIndex(p=>p[0]===DEFAULT_CW));
const lum=h=>{const n=parseInt(h.slice(1),16),c=[n>>16&255,n>>8&255,n&255].map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
function wear(i,save){
  cur=(i+P.length)%P.length;const p=P[cur];
  KEYS.forEach((k,j)=>root.style.setProperty('--'+k,p[j+2]));
  root.style.colorScheme=p[1]==='l'?'light':'dark';
  {const led=lum(p[8])>.1?p[8]:'#f2c230'; /* cabinet glow: the accent, unless it's too dark to read on black */
   root.style.setProperty('--led',led);root.style.setProperty('--led-ink',lum(led)>.3?'#141210':'#ffffff')}
  if(meta)meta.content=p[2];
  $$('[data-cw-name]').forEach(e=>e.textContent=p[0]);
  {const b=$('#cwBtn');if(b){const nx=P[(cur+1)%P.length][0];b.setAttribute('aria-label','Colorway: '+p[0]+'. Switch to '+nx);b.title='Colorway: '+p[0]}}
  $$('.can').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.i===cur));
  const fv=$('#fav');if(fv)fv.href='data:image/svg+xml,'+encodeURIComponent(favSvg(p));
  if(save){store.set('lagoon-cw',p[0]);store.set('lagoon-vars2',JSON.stringify(p));
    try{const t=JSON.parse(store.get('cove-cw-tried')||'[]');if(!t.includes(p[0])){t.push(p[0]);store.set('cove-cw-tried',JSON.stringify(t.slice(-40)))}}catch(e){}}
}
function wearSaved(){const s=P.findIndex(p=>p[0]===store.get('lagoon-cw'));wear(s<0?cur:s,false)}

/* spray can cursor: a short paint trail behind the mouse (mouse only, off with reduced motion) */
(function(){
  if(!matchMedia('(pointer: fine)').matches)return;
  root.classList.add('can-cur');
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const cv=document.createElement('canvas');cv.className='trail';cv.setAttribute('aria-hidden','true');document.body.appendChild(cv);
  const g=cv.getContext('2d');if(!g)return;
  let W=0,H=0,parts=[],raf=0,col='#e2832f',colAt=0;
  const fit=()=>{const d=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0)};
  fit();addEventListener('resize',fit);
  function tick(){
    g.clearRect(0,0,W,H);
    parts=parts.filter(p=>--p.l>0);
    for(const p of parts){g.globalAlpha=p.l/p.L*.5;g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y+(p.L-p.l)*p.v,p.r,0,6.283);g.fill()}
    g.globalAlpha=1;raf=parts.length?requestAnimationFrame(tick):0;
  }
  addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse')return;
    const t=performance.now();if(t-colAt>400){colAt=t;col=getComputedStyle(root).getPropertyValue('--acc').trim()||col}
    for(let i=0;i<3;i++){const a=Math.random()*6.283,d=Math.random()*7,l=24+(Math.random()*16|0);parts.push({x:e.clientX+Math.cos(a)*d,y:e.clientY+Math.sin(a)*d,r:.6+Math.random()*1.8,l,L:l,v:Math.random()<.15?.3:0,c:col})}
    if(parts.length>260)parts.splice(0,parts.length-260);
    if(!raf)raf=requestAnimationFrame(tick);
  },{passive:true});
})();

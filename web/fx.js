/* ================= motion =================
   The big moments: changing tabs (each page has its own), opening and closing a game, leveling up, popups landing and leaving.
   Everything here only moves layers that sit on top of the page (transform and opacity, so a Chromebook can keep up), never the layout.
   A click or Esc skips it. Off with Animations in Profile settings, and with reduced motion: then things just switch, like before.
   fxOn() is the one question to ask before playing something. */
const fxOn=()=>tabFx&&!calm()&&!document.hidden;
const fxR=(a,b)=>a+Math.random()*(b-a);
const fxA=(el,kf,ms,delay,ease)=>el.animate(kf,{duration:ms,delay:delay||0,easing:ease||'ease-out',fill:'both'});
const fxEl=(cls,html,p)=>{const d=document.createElement('div');d.className=cls;if(html)d.innerHTML=html;if(p)p.appendChild(d);return d};
const SLAM='cubic-bezier(.2,1.35,.4,1)',THUD='cubic-bezier(.55,0,.85,.4)',AWAY='cubic-bezier(.5,0,.85,.45)';
/* a hit: everything in el jumps and settles */
function fxShake(el,px,ms,delay){const k=[[0,0],[-1,.6],[.85,-.75],[-.6,-.45],[.45,.5],[-.2,.25],[0,0]];return el.animate(k.map(p=>({transform:'translate('+p[0]*px+'px,'+p[1]*px+'px)'})),{duration:ms||300,delay:delay||0})}
/* paint specks or paper scraps thrown from a spot; they fly out, then fall */
function fxBits(p,o){
  for(let i=0;i<o.n;i++){
    const s=fxR(o.s||6,(o.s||6)*2.6),a=fxR(0,6.283),d=fxR(.35,1)*o.d,b=fxEl('fx-bit'+(o.cls?' '+o.cls:''),'',p);
    b.style.cssText='left:'+(o.x+fxR(-1,1)*(o.w||0))+'px;top:'+(o.y+fxR(-1,1)*(o.h||0))+'px;width:'+s+'px;height:'+(o.cls?s*fxR(.5,1.5):s)+'px;background:'+o.c[i%o.c.length];
    const x=Math.cos(a)*d*1.35,y=Math.sin(a)*d*.8-d*.35,r=fxR(-400,400);
    fxA(b,[{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'translate('+x*.3+'px,'+y*.5+'px) rotate('+r*.2+'deg)',offset:.06},{opacity:1,transform:'translate('+x*.85+'px,'+y+'px) rotate('+r*.6+'deg)',offset:.4,easing:'ease-in'},{opacity:0,transform:'translate('+x*1.1+'px,'+(y+d*1.5+90)+'px) rotate('+r+'deg)'}],o.ms||700,(o.at||0)+fxR(0,40));
  }
}
/* whatever el looked like when it closed, falling off the wall */
function fxDrop(el){
  if(!el||!fxOn())return;const r=el.getBoundingClientRect();if(!r.width)return;
  /* the copy keeps its box's class, so it's styled the same, and nothing on it plays again */
  const c=el.cloneNode(true),w=fxEl('fx-off fx-still '+(el.parentNode.className||''),'',document.body),s=fxR(0,1)<.5?-1:1;w.setAttribute('aria-hidden','true');w.inert=true;
  /* its drawings get their own names for gradients: the ones they shared belong to a page that's hidden now */
  c.querySelectorAll('svg').forEach(x=>{if(x.querySelector('[id]'))x.outerHTML=x.outerHTML.replace(/(\sid="|url\(#|href="#|url\(&quot;#)/g,'$1off-')});
  c.style.cssText+=';position:absolute;left:'+(r.left+r.width/2-el.offsetWidth/2)+'px;top:'+(r.top+r.height/2-el.offsetHeight/2)+'px;width:'+el.offsetWidth+'px;height:'+el.offsetHeight+'px;margin:0;animation:none';w.append(c);
  const m=getComputedStyle(el).transform,b=m==='none'?'':m;AU.noise(.16,.12,1800);
  fxA(c,[{transform:b},{transform:'translate('+s*8+'px,-14px) rotate('+s*3+'deg) '+b,offset:.22,easing:'cubic-bezier(.5,0,.9,.5)'},{transform:'translate('+s*60+'px,'+(innerHeight-r.top+140)+'px) rotate('+s*17+'deg) '+b}],430).onfinish=()=>w.remove();
  setTimeout(()=>w.remove(),900);
}

/* ---------- changing tabs ----------
   SWAPS[tab](layer, name) covers the screen and returns { full: when nothing shows through, hold: when it may leave, out(): leaves and
   returns how long that takes, cues: [[ms, sound]] }. The page changes at `full`, and it only leaves once the new page is painted. */
const SWAP={el:null,timers:[],run:null,to:'',seen:new Set()};
function swapEnd(){
  SWAP.timers.forEach(clearTimeout);SWAP.timers=[];removeEventListener('keydown',swapKey,true);
  const r=SWAP.run;SWAP.run=null;SWAP.to='';if(r)r();
  if(SWAP.el){SWAP.el.remove();SWAP.el=null}
}
function swapKey(e){if(e.key==='Escape'){e.preventDefault();swapEnd()}}
function fxOK(t){return fxOn()&&t!==TAB&&!INTRO.on&&player.hidden}
function swapFx(t,run){
  swapEnd();
  const el=fxEl('sw-'+t),st=fxEl('sw-st','',el);el.id='swap';el.setAttribute('aria-hidden','true');document.body.appendChild(el);
  SWAP.el=el;SWAP.run=run;SWAP.to=t;el.addEventListener('click',swapEnd);addEventListener('keydown',swapKey,true);
  /* quicker the second time you go somewhere */
  const fast=SWAP.seen.has(t)?1.35:1;SWAP.seen.add(t);
  const s=(SWAPS[t]||SWAPS.about)(st,TAB_NAME[t]||''),t0=performance.now(),at=(ms,f)=>SWAP.timers.push(setTimeout(f,ms/fast)),pace=()=>{if(fast!==1)el.getAnimations({subtree:true}).forEach(a=>{a.playbackRate=fast})};
  pace();(s.cues||[]).forEach(([ms,f])=>at(ms,f));
  at(s.full,()=>{const r=SWAP.run;SWAP.run=null;if(r)r();
    requestAnimationFrame(()=>{if(SWAP.el!==el)return;at(Math.max(30,s.hold-(performance.now()-t0)*fast),()=>{const ms=s.out();pace();at(ms,swapEnd)})})});
}
/* the page's name, slammed on in paint */
function fxTag(p,name,at){
  const d=fxEl('sw-tag',piece(name,true,'sw'),p);
  fxA(d,[{opacity:0,transform:'translate(-50%,-50%) rotate(-11deg) scale(1.9)'},{opacity:1,transform:'translate(-50%,-50%) rotate(-4deg) scale(1.2)',offset:.4},{opacity:1,transform:'translate(-50%,-50%) rotate(-3deg) scale(1)'}],250,at,SLAM);
  fxShake(p,9,280,at+110);
  fxBits(p,{n:14,x:innerWidth/2,y:innerHeight/2,w:innerWidth*.2,h:30,d:Math.min(360,innerWidth*.4),s:5,at:at+100,c:['var(--acc)','#f0ead4','#17120e']});
  return d;
}
const fxTagOut=(d,ms,at)=>fxA(d,[{opacity:1,transform:'translate(-50%,-50%) rotate(-3deg) scale(1)'},{opacity:0,transform:'translate(-50%,-50%) rotate(-3deg) scale(1.3)'}],ms||190,at||0,'ease-in');
const fxThud=()=>{AU.t(80,.16,'square',.07,48);AU.noise(.09,.26,800)},fxSplat=()=>{AU.noise(.12,.24,2600);AU.t(130,.1,'square',.05,70)};
const SWAPS={
  /* Games: the wall gets pasted over with posters, then they all fall off */
  games(p,name){
    const W=innerWidth,H=innerHeight,c=W>H?5:3,r=W>H?3:5,w=W/c,h=H/r,G=released().filter(g=>g.shot),N=c*r,o=[...Array(N).keys()].sort(()=>Math.random()-.5),k=Math.random()*G.length|0,S=[];
    const base=fxEl('sw-base','',p);fxA(base,[{opacity:0},{opacity:1}],70,300,'linear');
    o.forEach((i,n)=>{const g=G[(k+i*3+(i/c|0))%G.length],d=fxEl('sw-sheet',cover(g,true,false).replace('loading="lazy" decoding="async"','decoding="sync"'),p),a=fxR(-5,5);
      d.style.cssText='left:'+((i%c)*w-w*.12)+'px;top:'+((i/c|0)*h-h*.12)+'px;width:'+w*1.24+'px;height:'+h*1.24+'px';d._a=a;S.push(d);
      fxA(d,[{opacity:0,transform:'rotate('+(a+fxR(-16,16))+'deg) scale(1.7)'},{opacity:1,offset:.35},{opacity:1,transform:'rotate('+a+'deg) scale(1)'}],170,n*13,SLAM)});
    const tag=fxTag(p,name,370);
    return{full:400,hold:690,cues:[0,70,140,210,280].map(m=>[m,()=>{AU.noise(.05,.15,1500);AU.t(200,.04,'square',.025)}]).concat([[390,fxThud],[690,()=>AU.noise(.3,.12,1100)]]),
      out(){base.style.display='none';S.forEach(d=>fxA(d,[{transform:'rotate('+d._a+'deg)'},{transform:'translate('+fxR(-60,60)+'px,'+(H*1.35)+'px) rotate('+(d._a+fxR(-38,38))+'deg)'}],360,fxR(0,110),AWAY));fxTagOut(tag);return 480}};
  },
  /* Online: subway doors shut on the page with the name sprayed across them, rattle down the tunnel, and split it open */
  online(p,name){
    const leaf=s=>'<div class="sw-leaf '+s+'"><div class="sw-win"><i></i></div><div class="sw-strip"></div><div class="sw-half"><div class="sw-tag">'+piece(name,true,'sw'+s)+'</div></div></div>';
    p.innerHTML='<div class="sw-car">'+leaf('l')+leaf('r')+'</div><div class="sw-sign"><span class="bul" style="--bc:#ff6319">C</span><span class="sw-nx">Next stop</span><b>'+esc(name)+'</b></div>';
    const car=p.firstChild,L=car.children[0],R=car.children[1],sg=p.lastChild,T=[...p.querySelectorAll('.sw-tag')],W=[...p.querySelectorAll('.sw-win i')];
    [[L,-1],[R,1]].forEach(([e,d])=>fxA(e,[{transform:'translateX('+d*102+'%)',easing:THUD},{transform:'none',offset:.6,easing:'ease-out'},{transform:'translateX('+d*2.2+'%)',offset:.76,easing:'ease-in'},{transform:'none'}],350,0,'linear'));
    fxA(sg,[{opacity:0},{opacity:1}],110,80);fxA(sg,[{color:'#4a3410'},{color:'#ffb020',offset:.3},{color:'#4a3410',offset:.5},{color:'#ffb020'}],260,250,'steps(4)');
    W.forEach(w=>fxA(w,[{transform:'translateX(-50%)'},{transform:'none'}],900,0,'cubic-bezier(.2,.2,.5,1)'));
    T.forEach(d=>fxA(d,[{opacity:0,transform:'translate(-50%,-50%) rotate(-11deg) scale(1.9)'},{opacity:1,offset:.4},{opacity:1,transform:'translate(-50%,-50%) rotate(-3deg) scale(1)'}],240,300,SLAM));
    fxShake(p,10,240,205);fxShake(car,7,260,410);car.animate([0,1,0,-1,0].map(y=>({translate:'0 '+y*1.6+'px'})),{duration:120,iterations:6,delay:240});
    return{full:225,hold:700,cues:[[0,()=>{AU.noise(.25,.1,500);AU.t(70,.25,'sawtooth',.02,45)}],[210,fxThud],[300,()=>{AU.t(659,.16,'sine',.08);AU.t(523,.28,'sine',.08,0,.18)}],[400,fxSplat],[700,()=>AU.noise(.3,.12,900)]],
      out(){[[L,-1],[R,1]].forEach(([e,d])=>fxA(e,[{transform:'none'},{transform:'translateX('+d*2.5+'%)',offset:.16,easing:'cubic-bezier(.5,0,.4,1)'},{transform:'translateX('+d*104+'%)'}],330,0,'linear'));fxA(sg,[{opacity:1},{opacity:0}],130);return 340}};
  },
  /* Social: you ride up past a building while its windows light up, with people in some of them */
  social(p,name){
    const W=innerWidth,H=innerHeight,c=W>H?7:4,r=W>H?4:6,lit=[];let h='';
    for(let i=0;i<c*r;i++)h+='<i class="sw-wd"><b></b>'+(Math.random()<.24?cubeSvg(Math.random()*9|0):'')+'</i>';
    const b=fxEl('sw-bld','<div class="sw-gr" style="grid-template:repeat('+r+',1fr)/repeat('+c+',1fr)">'+h+'</div>',p);
    fxA(b,[{transform:'translateY(104%)',easing:'cubic-bezier(.3,.1,.25,1)'},{transform:'translateY(-1.6%)',offset:.82,easing:'ease-in-out'},{transform:'none'}],390,0,'linear');
    b.querySelectorAll('.sw-wd').forEach(w=>{const g=w.firstChild;if(Math.random()<.7)fxA(g,[{opacity:0},{opacity:1,offset:.3},{opacity:.3,offset:.5},{opacity:1}],130,fxR(200,520),'steps(5)');else g.style.opacity=0});
    const tag=fxTag(p,name,390);
    return{full:345,hold:740,cues:[[0,()=>{AU.noise(.34,.1,420);AU.t(55,.34,'sawtooth',.02,90)}],[330,()=>AU.t(70,.12,'square',.05)],[490,fxSplat]].concat([240,300,350,420,500].map(m=>[m,()=>AU.t(fxR(1700,2400),.02,'square',.012)])).concat([[740,()=>AU.noise(.28,.1,500)]]),
      out(){fxA(b,[{transform:'none'},{transform:'translateY(-106%)'}],340,0,'cubic-bezier(.6,0,.75,.5)');fxA(tag,[{transform:'translate(-50%,-50%) rotate(-3deg)'},{transform:'translate(-50%,calc(-50% - 115vh)) rotate(-3deg)'}],340,0,'cubic-bezier(.6,0,.75,.5)');return 345}};
  },
  /* Compete: two sides crash into each other, sparks in the middle, then they're thrown apart */
  compete(p,name){
    const W=innerWidth,H=innerHeight,J=[];for(let i=0;i<=8;i++)J.push((63-i*3.25+(i%2?2.6:-2.6)).toFixed(1)+'% '+(i*12.5)+'%');
    const a=fxEl('sw-sl a','',p),b=fxEl('sw-sl b','',p);a.style.clipPath='polygon(0 0,'+J.join(',')+',0 100%)';b.style.clipPath='polygon(100% 0,'+J.join(',')+',100% 100%)';
    fxA(a,[{transform:'translate(-68%,0)',easing:THUD},{transform:'none',offset:.62,easing:'ease-out'},{transform:'translate(-1.6%,0)',offset:.78,easing:'ease-in'},{transform:'none'}],350,0,'linear');
    fxA(b,[{transform:'translate(68%,0)',easing:THUD},{transform:'none',offset:.62,easing:'ease-out'},{transform:'translate(1.6%,0)',offset:.78,easing:'ease-in'},{transform:'none'}],350,0,'linear');
    const fl=fxEl('sw-fl','',p);fxA(fl,[{opacity:0},{opacity:.85,offset:.15},{opacity:0}],200,205);
    fxShake(p,16,330,212);fxBits(p,{n:26,x:W/2,y:H/2,w:W*.05,h:H*.4,d:Math.min(460,W*.5),s:5,at:205,ms:640,c:['#ffd24a','#fff6d8','var(--acc)']});
    const tag=fxTag(p,name,330);
    return{full:232,hold:690,cues:[[0,()=>{AU.noise(.2,.12,700);AU.t(110,.2,'sawtooth',.03,240)}],[210,()=>{AU.noise(.16,.36,1500);AU.t(70,.3,'square',.1,34)}],[430,fxSplat],[690,()=>AU.noise(.26,.12,900)]],
      out(){fxA(a,[{transform:'none'},{transform:'translate(-72%,14%) rotate(-9deg)'}],330,0,AWAY);fxA(b,[{transform:'none'},{transform:'translate(72%,-14%) rotate(-9deg)'}],330,0,AWAY);fxTagOut(tag);return 335}};
  },
  /* Leaderboards: second, first and third place shoot up and fill the screen, then drop back down */
  boards(p,name){
    const base=fxEl('sw-base','',p);fxA(base,[{opacity:0},{opacity:1}],70,300,'linear');
    const C=[[2,70,'#cfc9b8'],[1,0,'var(--acc)'],[3,140,'#8f7a55']].map(([n,d,c],i)=>{const e=fxEl('sw-col','<b>'+n+'</b>',p);e.style.cssText='left:'+(i*33.34-.3)+'%;--c:'+c;
      fxA(e,[{transform:'translateY(106%)'},{transform:'translateY('+(n===1?0:n===2?3.5:7)+'%)'}],270,d,'cubic-bezier(.2,1.25,.4,1)');fxA(e.firstChild,[{opacity:0,transform:'scale(2)'},{opacity:1,transform:'none'}],170,d+170,SLAM);return e});
    fxShake(p,8,240,210);fxShake(p,8,240,350);const tag=fxTag(p,name,470);tag.style.top='62%';
    return{full:375,hold:820,cues:[[0,()=>AU.t(130,.2,'sawtooth',.03,330)],[70,()=>AU.t(130,.2,'sawtooth',.03,300)],[140,()=>AU.t(130,.2,'sawtooth',.03,260)],[200,fxThud],[345,fxThud],[570,fxSplat],[820,()=>AU.t(300,.3,'sawtooth',.02,70)]],
      out(){fxA(base,[{opacity:1},{opacity:0}],90);[2,0,1].forEach((i,k)=>fxA(C[i],[{transform:'translateY('+[3.5,0,7][i]+'%)'},{transform:'translateY(110%)'}],270,k*50,AWAY));fxTagOut(tag);return 375}};
  },
  /* Profile: your own cube jumps the spikes across the screen and paints everything behind it */
  profile(p,name){
    const W=innerWidth,H=innerHeight,k=PR.kit,S=Math.max(64,Math.min(W,H)*.15),fy=H*.74,pan=fxEl('sw-pan','<i class="sw-sky"></i><i class="sw-gnd"></i>',p),sp=fxEl('sw-sps','',p),cu=fxEl('sw-cu',kitIco(PR.av,0,0),p),K=[];
    pan.style.setProperty('--k1',k.c1);pan.style.setProperty('--k2',k.c2);p.style.setProperty('--fy',fy+'px');
    cu.style.cssText='width:'+S+'px;height:'+S+'px;top:'+(fy-S)+'px';
    [.22,.52,.82].forEach(x=>{const s=fxEl('sw-spk','',sp);s.style.cssText='left:'+(x*W-S*.42)+'px;top:'+(fy-S*.62)+'px;width:'+S*.84+'px;height:'+S*.62+'px'});
    fxA(sp,[{opacity:0,transform:'translateY(40px)'},{opacity:1,transform:'none'}],90,0);
    for(let i=0;i<=36;i++){const t=i/36,x=-.1+t*1.24;let y=0,r=0;[.22,.52,.82].forEach(c=>{const u=(x-c)/.13;if(u>-1&&u<1)y=(1-u*u)*S*1.75;r+=Math.max(0,Math.min(1,(u+1)/2))*180});K.push({transform:'translate('+(x*W-S/2)+'px,'+(-y)+'px) rotate('+r+'deg)'})}
    fxA(cu,K,480,0,'linear');fxA(pan,[{transform:'translateX(-'+(W*1.1+S*.5)+'px)'},{transform:'translateX('+(W*.14-S*.5)+'px)'}],480,0,'linear');
    const tag=fxTag(p,name,440);
    return{full:452,hold:790,cues:[30,145,262].map(m=>[m,()=>AU.t(260,.13,'square',.045,620)]).concat([0,.1,.2,.3].map(m=>[m*1000,()=>AU.noise(.1,.05,3200)])).concat([[540,fxSplat],[790,()=>AU.noise(.22,.1,1500)]]),
      out(){const e=pan;fxA(e,[{transform:'translateX('+(W*.14-S*.5)+'px)'},{transform:'translateX('+(W*1.16)+'px)'}],300,0,'cubic-bezier(.5,0,.7,.6)');fxA(tag,[{transform:'translate(-50%,-50%) rotate(-3deg)'},{transform:'translate(calc(-50% + '+W*1.05+'px),-50%) rotate(-3deg)'}],300,0,'cubic-bezier(.5,0,.7,.6)');sp.style.display='none';return 305}};
  },
  /* Shop: the store's awning drops over everything, bounces, and winds back up */
  shop(p,name){
    const a=fxEl('sw-awn','<i></i>',p);
    fxA(a,[{transform:'translateY(-103%)',easing:THUD},{transform:'none',offset:.56,easing:'ease-out'},{transform:'translateY(-4%)',offset:.72,easing:'ease-in'},{transform:'none',offset:.86},{transform:'translateY(-1%)',offset:.93},{transform:'none'}],460,0,'linear');
    fxShake(p,10,260,262);const tag=fxTag(p,name,350);
    return{full:272,hold:700,cues:[[0,()=>AU.noise(.26,.12,1300)],[258,fxThud],[450,fxSplat]].concat([0,1,2,3,4,5].map(i=>[700+i*50,()=>AU.t(170+(i%3)*34,.04,'sawtooth',.025,100)])),
      out(){fxA(a,[{transform:'none'},{transform:'translateY(2%)',offset:.2,easing:'cubic-bezier(.6,0,.75,.6)'},{transform:'translateY(-106%)'}],370,0,'linear');fxTagOut(tag);return 375}};
  },
  /* About: sprayed over by one can, then the paint slides off */
  about(p,name){
    const H=innerHeight,W=innerWidth,B=[0,1,2,3].map(i=>{const b=fxEl('sw-b','',p);b.style.setProperty('--i',i);fxA(b,[{transform:'scaleX(0)'},{transform:'none'}],95,i*90,'linear');return b}),can=fxEl('sw-can',CAN_SVG+'<span class="sw-mist"></span>',p);
    const K=[];[[.11,0],[.37,1],[.62,0],[.87,1]].forEach(([y,d],i)=>K.push({offset:i/4,transform:'translate('+(d?W*1.04:-W*.06)+'px,'+y*H+'px) rotate(-28deg)'},{offset:Math.min(1,(i+.97)/4),transform:'translate('+(d?-W*.06:W*1.04)+'px,'+(y+.01)*H+'px) rotate(-28deg)'}));
    fxA(can,K,370,0,'linear').onfinish=()=>can.remove();const tag=fxTag(p,name,350);
    return{full:375,hold:690,cues:[[0,()=>AU.noise(.36,.13,6000)],[450,fxSplat],[690,()=>AU.noise(.25,.08,1200)]],
      out(){B.forEach((b,i)=>fxA(b,[{transform:'none'},{transform:'translateY(128vh)'}],290,(3-i)*38,AWAY));fxTagOut(tag);return 410}};
  }
};

/* ---------- opening a game ----------
   Its poster comes off the wall, fills the screen with a thud and the name gets slapped on. The game loads behind it, and when it's
   ready the poster rips down the middle. Closing puts the poster back where it was. */
const LN={el:null,g:null,src:null,t:[],poll:0,ripped:false,landed:false};
function lnEnd(){
  LN.t.forEach(clearTimeout);LN.t=[];clearInterval(LN.poll);player.classList.remove('ln-wait');
  if(LN.src){LN.src.style.visibility='';LN.src=null}
  if(LN.el){LN.el.remove();LN.el=null}LN.g=null;lnKeys();
}
/* a game starting up keeps the computer busy, so it waits until its poster has landed (its download doesn't) */
const lnReady=()=>new Promise(r=>{const f=()=>{if(!LN.el||LN.ripped||Date.now()-LN.t0>640)r();else setTimeout(f,40)};f()});
const lnKeys=()=>{if(document.activeElement===player&&!player.hidden)try{frame.focus()}catch(e){}};
/* the picture that was clicked, when there is one on the screen */
function lnFrom(g,from){
  const box=from&&from.closest&&from.closest('.wp,.row,li,.qm,.door,[data-play]'),c=[box,document.getElementById('g-'+g.code)];
  for(const b of c){const i=b&&b.isConnected&&(b.querySelector('.po-a>*,.thumb>*')||b.querySelector('img[src="'+CSS.escape(g.shot||'').replace(/\\/g,'')+'"]'));if(!i)continue;
    const r=i.getBoundingClientRect();if(r.width>36&&r.height>36&&r.bottom>40&&r.top<innerHeight-20&&r.right>10&&r.left<innerWidth-10)return{i,r,a:parseFloat(getComputedStyle(b).getPropertyValue('--r'))||0}}
  return null;
}
function lnMake(g,two){
  const S=Math.max(innerWidth,innerHeight)*1.12,el=fxEl('lnch'),P=[];el.setAttribute('aria-hidden','true');
  for(let i=0;i<=16;i++)P.push([50+(i&&i<16?fxR(-1.9,1.9):0),i*6.25]);
  const poly=(s,o)=>'polygon('+(s==='l'?'0 0,':'100% 0,')+P.map(([x,y],i)=>(x+o*(.7+(i*7%5)*.16)).toFixed(2)+'% '+y+'%').join(',')+(s==='l'?',0 100%)':',100% 100%)');
  const art=cover(g,false,false).replace('loading="lazy" decoding="async"','decoding="sync"'),n=esc(g.title),ttl='<div class="ln-n'+(g.title.length>16?' sm':'')+'"><b>'+n+'</b><small>'+esc(g.genre)+'</small></div>';
  const half=s=>'<div class="ln-h '+s+'"><i style="clip-path:'+poly(s,s==='l'?1.1:-1.1)+'"></i><div class="ln-c" style="clip-path:'+poly(s,s==='l'?.3:0)+'"><div class="ln-a">'+art+'</div>'+ttl+'</div></div>';
  el.innerHTML='<div class="ln-s"><div class="ln-w" style="width:'+S+'px;height:'+S+'px">'+(two?half('l')+half('r'):'<div class="ln-h"><div class="ln-c"><div class="ln-a">'+art+'</div></div></div>')+'</div></div>'+(two?ttl.replace('ln-n','ln-n ln-up'):'')+(two?'<p class="ln-l">Loading</p>':'');
  el._S=S;document.body.append(el);return el;
}
const lnCut=f=>{const k=f.r.height/f.r.width,y=Math.max(0,(1-k)*50),x=Math.max(0,(1-1/k)*50);return 'inset('+y.toFixed(1)+'% '+x.toFixed(1)+'%)'};
const lnAt=(f,S)=>'translate(-50%,-50%) translate('+(f.r.left+f.r.width/2-innerWidth/2)+'px,'+(f.r.top+f.r.height/2-innerHeight/2)+'px) rotate('+f.a*.42+'deg) scale('+Math.max(f.r.width,f.r.height)/S+')';
function launchFx(g,from){
  lnEnd();if(!fxOn()||INTRO.on||(typeof GT!=='undefined'&&GT.on))return;
  const f=lnFrom(g,from),el=lnMake(g,true),S=el._S,w=el.querySelector('.ln-w'),st=el.firstChild,top=el.querySelector('.ln-up'),T=(ms,fn)=>LN.t.push(setTimeout(fn,ms));
  LN.el=el;LN.g=g;LN.t0=Date.now();LN.ripped=LN.landed=false;player.classList.add('ln-wait');player.tabIndex=-1;player.focus({preventScroll:true});if(f){LN.src=f.i;f.i.style.visibility='hidden'}
  const a=f?lnAt(f,S):'translate(-50%,-50%) translateY(20vh) rotate(-8deg) scale(.1)';
  fxA(w,[{opacity:f?1:0,transform:a},{opacity:1,transform:a.replace(/scale\(([\d.]+)\)/,(m,x)=>'scale('+x*1.13+')').replace(/rotate\(([-\d.]+)deg\)/,(m,x)=>'rotate('+(x*1-5)+'deg)'),offset:.22,easing:'cubic-bezier(.6,0,.75,.35)'},{opacity:1,transform:'translate(-50%,-50%) rotate(1.6deg) scale(1.05)',offset:.86},{opacity:1,transform:'translate(-50%,-50%)'}],400,0,'linear');
  if(f)w.animate([{clipPath:lnCut(f)},{clipPath:'inset(0%)'}],{duration:170,easing:'ease-in'});
  AU.noise(.1,.16,3000);T(60,()=>AU.noise(.28,.09,700));
  T(345,()=>{LN.landed=true;player.classList.remove('ln-wait');if(LN.src){LN.src.style.visibility='';LN.src=null}fxThud();fxShake(st,13,300)});
  const Z='translate(-50%,-50%) rotate(-4deg)';
  fxA(top,[{opacity:0,transform:'translate(-50%,-50%) rotate(-13deg) scale(2.3)'},{opacity:1,offset:.45},{opacity:1,transform:Z}],230,430,SLAM);
  T(540,()=>{fxSplat();fxShake(st,9,240)});fxBits(el,{n:16,x:innerWidth/2,y:innerHeight/2,w:innerWidth*.22,h:30,d:Math.min(380,innerWidth*.45),s:6,at:545,c:['var(--acc)','#f0ead4','#17120e']});
  const t0=LN.t0,min=1020;
  /* it rips when the game has something to show, or there's something to read about why it doesn't */
  const ok=()=>{try{const d=frame.contentDocument;if(!frame.hasAttribute('srcdoc')&&/about:blank$/.test(frame.src||'about:blank'))return !plMsg.hidden&&!/^(Loading|Starting) /.test(plMsg.textContent);return !d||d.readyState==='complete'&&d.body&&d.body.childElementCount>0&&d.URL!=='about:blank'}catch(e){return true}};
  LN.poll=setInterval(()=>{const t=Date.now()-t0;if(plGame!==g||player.hidden){lnEnd();return}if(t>1500)el.classList.add('wait');if(t>=min&&(ok()||t>14000))lnRip()},60);
  el.addEventListener('click',()=>{if(LN.landed)lnRip();else lnEnd()});
}
function lnRip(){
  const el=LN.el;if(!el||LN.ripped)return;LN.ripped=true;clearInterval(LN.poll);lnKeys();el.classList.add('rip');
  const [l,r]=el.querySelectorAll('.ln-h'),W=innerWidth,H=innerHeight;
  [[l,-1],[r,1]].forEach(([e,d])=>fxA(e,[{transform:'none'},{transform:'translateX('+d*.5+'%) rotate('+d*1.1+'deg)',offset:.2,easing:'cubic-bezier(.5,0,.8,.45)'},{transform:'translate('+d*74+'%,'+(d<0?16:24)+'%) rotate('+d*24+'deg)'}],500,0,'linear'));
  fxBits(el,{n:18,x:W/2,y:H*.42,w:W*.03,h:H*.42,d:Math.min(300,W*.4),s:9,ms:620,cls:'pp',at:60,c:['#efe7d8','#fbfaf6','#e3d8c2']});
  AU.noise(.34,.34,3400);setTimeout(()=>AU.noise(.16,.2,1500),90);
  LN.t.push(setTimeout(()=>{if(LN.el===el)lnEnd()},640));
}
/* closing: the game turns back into its poster, and that goes back up on the wall */
function backFx(g,from){
  lnEnd();if(!g||!fxOn()||!g.shot)return;
  const f=lnFrom(g,from),el=lnMake(g,false),w=el.querySelector('.ln-w'),S=el._S;LN.el=el;LN.g=g;el.classList.add('back');
  if(f){LN.src=f.i;fxA(w,[{transform:'translate(-50%,-50%)'},{transform:'translate(-50%,-50%) rotate(-3deg) scale(.94)',offset:.16,easing:'cubic-bezier(.5,0,.25,1)'},{transform:lnAt(f,S)}],410);w.animate([{clipPath:'inset(0%)'},{clipPath:lnCut(f)}],{duration:190,delay:215,fill:'forwards',easing:'ease-out'});AU.noise(.24,.08,900)}
  else{fxA(w,[{transform:'translate(-50%,-50%)'},{transform:'translate(-50%,-50%) rotate(2deg) scale(.96)',offset:.2,easing:AWAY},{transform:'translate(-50%,75%) rotate(11deg) scale(.9)'}],430);AU.noise(.3,.1,1000)}
  el.addEventListener('click',lnEnd);
  LN.t.push(setTimeout(()=>{if(LN.el!==el)return;const b=f&&f.i.closest('.wp');lnEnd();if(f){SFX.slap();AU.noise(.06,.2,1300)}if(b){b.classList.remove('wob');void b.offsetWidth;b.classList.add('wob')}},f?405:430));
}

/* ---------- leveling up ----------
   Two tapes cross the screen, the new number lands on top of the old one, the tapes snap. Clicks go through it. Returns how long it takes */
function levelFx(a,b){
  const n=(/LV (\d+)/.exec(a)||[])[1],big=n?'LV '+n:a,old=n?'LV '+(n-1):'',W=innerWidth,H=innerHeight,el=fxEl('lvx');el.setAttribute('aria-hidden','true');
  const words='<div class="trk">'+('<span>'+(n?'Level up':esc(a))+'</span><i></i>').repeat(22)+'</div>',tape=(c,y,r)=>'<div class="ct '+c+'" style="top:'+y+'%;--a:'+r+'deg"><div class="h l">'+words+'</div><div class="h r">'+words+'</div></div>';
  el.innerHTML='<div class="lv-d"></div><div class="lv-s">'+tape('x',34,-8)+tape('y',66,6)+(old?'<div class="lv-o">'+esc(old)+'</div>':'')+'<div class="lv-n">'+piece(big,true,'lv')+'</div><div class="lv-p">'+esc(b||'')+'</div></div>';
  document.body.append(el);const q=s=>el.querySelector(s),st=q('.lv-s'),X=q('.ct.x'),Y=q('.ct.y'),C='translate(-50%,-50%) ';
  fxA(q('.lv-d'),[{opacity:0},{opacity:1}],180);
  fxA(X,[{transform:'translateX(-135vw) rotate(-8deg)'},{transform:'rotate(-8deg)'}],380,40,'cubic-bezier(.2,1.15,.35,1)');fxA(Y,[{transform:'translateX(135vw) rotate(6deg)'},{transform:'rotate(6deg)'}],380,150,'cubic-bezier(.2,1.15,.35,1)');
  el.querySelectorAll('.trk').forEach((t,i)=>fxA(t,[{transform:'none'},{transform:'translateX('+(i<2?-16:16)+'vw)'}],2600,0,'linear'));
  if(old)fxA(q('.lv-o'),[{opacity:0,transform:C+'scale(.7)'},{opacity:1,transform:C+'scale(1)',offset:.3},{opacity:1,transform:C+'scale(1.04)',offset:.93},{opacity:0,transform:C+'scale(1.3)'}],560,130);
  const t=old?620:380;
  fxA(q('.lv-n'),[{opacity:0,transform:C+'rotate(-13deg) scale(2.5)'},{opacity:1,offset:.4},{opacity:1,transform:C+'rotate(-4deg) scale(1)'}],270,t,SLAM);
  fxShake(st,17,360,t+120);fxBits(st,{n:34,x:W/2,y:H/2,w:W*.16,h:40,d:Math.min(560,W*.62),s:7,ms:1050,at:t+120,c:['var(--acc)','#ffd24a','#f0ead4','var(--blk)']});
  fxA(q('.lv-p'),[{opacity:0,transform:C+'rotate(9deg) scale(1.9)'},{opacity:1,transform:C+'rotate(-2deg) scale(1)'}],220,t+330,SLAM);
  const at=(ms,f)=>setTimeout(f,ms);at(60,()=>{AU.noise(.07,.22,1400);AU.t(150,.09,'square',.04)});at(190,()=>{AU.noise(.07,.22,1400);AU.t(150,.09,'square',.04)});
  at(t+110,()=>{AU.noise(.2,.34,1600);AU.t(75,.35,'square',.1,36);AU.chime()});at(t+400,()=>AU.t(320,.05,'square',.05,140));
  const end=t+1550;
  at(end,()=>{AU.noise(.1,.3,2600);fxShake(st,8,200);[X,Y].forEach((e,i)=>{fxA(e.children[0],[{transform:'none',opacity:1},{transform:'translate(-62vw,'+(20+i*9)+'vh) rotate(-24deg)',opacity:.2}],420,i*40,AWAY);fxA(e.children[1],[{transform:'none',opacity:1},{transform:'translate(62vw,'+(24+i*9)+'vh) rotate(21deg)',opacity:.2}],420,i*40,AWAY)});
    fxA(q('.lv-n'),[{transform:C+'rotate(-4deg)'},{transform:C+'translateY(-16px) rotate(-5deg)',offset:.25,easing:AWAY},{transform:C+'translateY(95vh) rotate(9deg)'}],460);fxA(q('.lv-p'),[{transform:C+'rotate(-2deg)'},{transform:C+'translateY(90vh) rotate(-15deg)'}],430,50,AWAY);fxA(q('.lv-d'),[{opacity:1},{opacity:0}],320,140)});
  at(end+520,()=>el.remove());return end+520;
}

/* ---------- the shop ---------- */
/* "Yours" stamped over what was just bought */
function stampFx(el,word){
  if(!el||!fxOn())return;const s=fxEl('fx-stamp',esc(word),el);if(getComputedStyle(el).position==='static')el.style.position='relative';
  fxA(s,[{opacity:0,transform:'translate(-50%,-50%) rotate(-24deg) scale(3)'},{opacity:1,transform:'translate(-50%,-50%) rotate(-12deg) scale(1)',offset:.16,easing:'linear'},{opacity:1,transform:'translate(-50%,-50%) rotate(-12deg) scale(1)',offset:.86},{opacity:0,transform:'translate(-50%,-50%) rotate(-12deg) scale(1)'}],1500,0,'cubic-bezier(.3,0,.5,1)').onfinish=()=>s.remove();
  fxShake(el,5,240,215);setTimeout(()=>{AU.noise(.07,.3,900);AU.t(110,.12,'square',.07,60)},210);
}
/* a layer over the page for specks that come from something on it */
function popFx(el,o){if(!el||!fxOn())return;const r=el.getBoundingClientRect(),p=fxEl('fx-off','',document.body);p.setAttribute('aria-hidden','true');fxBits(p,Object.assign({x:r.left+r.width/2,y:r.top+r.height/2,w:r.width*.25,h:r.height*.25,d:260},o));setTimeout(()=>p.remove(),(o.ms||700)+(o.at||0)+120)}
/* the crate bursts: planks everywhere, and what was in it lands next to it */
function crateFx(box){
  if(!box||!fxOn())return;const a=box.querySelector('.cr-art'),g=box.querySelector('.got');
  popFx(a,{n:16,s:16,d:330,ms:820,cls:'pk',c:['#8a5a2a','#b07a3c','#f2c230','#5e3b18']});
  if(a)fxA(a,[{transform:'scale(1.28) rotate(3deg)'},{transform:'scale(.9)',offset:.4},{transform:'none'}],380,0);
  if(g)fxA(g,[{opacity:0,transform:'rotate(-7deg) scale(1.7)'},{opacity:1,offset:.5},{opacity:1,transform:'none'}],300,120,SLAM);
  const w=box.closest('.sh-g')||box;fxShake(w,9,300);AU.noise(.26,.4,1100);AU.t(85,.25,'square',.09,38);setTimeout(()=>AU.noise(.07,.25,1400),260);
}

/* ================= Coming soon =================
   Games that aren't out yet are the cars of a subway train at the bottom of the Games tab, each one painted end to end for its game.
   A game is on the train while it has no `src` and no `url` in GAMES, and moves up to the wall by itself once it has one.
   To paint a new one, add its code to SOON_ART: a scene drawn on a 480 x 176 car side. Without one, the car wears the game's cover. */
const soonGames=()=>GAMES.filter(g=>!g.src&&!g.url);
const n1=v=>+v.toFixed(1);
const SOON_ART={
  /* The Lagoon: wave after wave closing in on one lantern buoy */
  'CV-002':{sky:['#0b2a3a','#17606a','#e9b15a'],ink:'#f7efd9',mid:'#f2b43c',low:'#c4472c',edge:'#071a26',draw(r){
    let s='<rect width="480" height="176" fill="#123f4e"/><path d="M0 0H480V70L400 58 330 74 240 60 150 76 70 58 0 72Z" fill="#0b2a3a"/><circle cx="240" cy="72" r="60" fill="#f2b43c"/><circle cx="240" cy="72" r="60" fill="none" stroke="#f7dc9a" stroke-width="5"/><path d="M184 92h112M196 108h88M214 122h52" stroke="#123f4e" stroke-width="6"/>';
    const row=(y,h,c,f,step,off,dir)=>{let d='M'+(-60)+' 190';const cr=[];for(let x=-60+off;x<560;x+=step){const mid=Math.abs(x+step/2-240)/240,H=h*(.35+.85*Math.min(1,mid)),w=step;const L=x+step/2<240?1:-1;
        d+=L>0?' L'+n1(x)+' '+n1(y)+' C'+n1(x+w*.2)+' '+n1(y-H*.5)+' '+n1(x+w*.42)+' '+n1(y-H)+' '+n1(x+w*.74)+' '+n1(y-H)+' C'+n1(x+w*1.02)+' '+n1(y-H)+' '+n1(x+w*1.1)+' '+n1(y-H*.6)+' '+n1(x+w*.92)+' '+n1(y-H*.44)+' C'+n1(x+w*.8)+' '+n1(y-H*.6)+' '+n1(x+w*.62)+' '+n1(y-H*.4)+' '+n1(x+w)+' '+n1(y)
          :' L'+n1(x)+' '+n1(y)+' C'+n1(x+w*.38)+' '+n1(y-H*.4)+' '+n1(x+w*.2)+' '+n1(y-H*.6)+' '+n1(x+w*.08)+' '+n1(y-H*.44)+' C'+n1(x-w*.1)+' '+n1(y-H*.6)+' '+n1(x-w*.02)+' '+n1(y-H)+' '+n1(x+w*.26)+' '+n1(y-H)+' C'+n1(x+w*.58)+' '+n1(y-H)+' '+n1(x+w*.8)+' '+n1(y-H*.5)+' '+n1(x+w)+' '+n1(y);
        cr.push([x,H,L])}
      return '<path d="'+d+' L560 190Z" fill="'+c+'"/>'+cr.map(([x,H,L])=>{const w=step;return L>0?'<path d="M'+n1(x+w*.3)+' '+n1(y-H*.62)+'C'+n1(x+w*.45)+' '+n1(y-H*.98)+' '+n1(x+w*.95)+' '+n1(y-H*1.06)+' '+n1(x+w*.95)+' '+n1(y-H*.5)+'" fill="none" stroke="'+f+'" stroke-width="5" stroke-linecap="round"/>':'<path d="M'+n1(x+w*.7)+' '+n1(y-H*.62)+'C'+n1(x+w*.55)+' '+n1(y-H*.98)+' '+n1(x+w*.05)+' '+n1(y-H*1.06)+' '+n1(x+w*.05)+' '+n1(y-H*.5)+'" fill="none" stroke="'+f+'" stroke-width="5" stroke-linecap="round"/>'}).join('')};
    s+=row(122,104,'#17606a','#8fd0c2',104,0)+row(150,92,'#1f8580','#c9ece0',92,28)+row(182,84,'#0f4a58','#e9f7ee',112,-30);
    /* what's in the waves */
    [[52,64],[106,96],[24,120],[428,60],[372,98],[456,122],[150,134],[330,134]].forEach(([x,y],i)=>{const k=i<2||i===3?1.25:.95;s+='<g class="ts-eye" style="--d:'+n1(r()*5)+'s" transform="translate('+x+' '+y+') scale('+k+')"><path d="M-13-2Q-7-9 0-1Q-7 4-13-2ZM13-2Q7-9 0-1Q7 4 13-2Z" transform="translate(0 0)" fill="#ffd65c" stroke="#071a26" stroke-width="2"/><circle cx="-7" cy="-2" r="1.7" fill="#071a26"/><circle cx="7" cy="-2" r="1.7" fill="#071a26"/></g>'});
    return s}},
  /* First Light: canyon country a minute after sunrise, all flat angles */
  'CV-003':{ink:'#fff3d6',mid:'#f08a34',low:'#7a2f52',edge:'#25142f',dust:'#8c3558',draw(){
    return '<rect width="480" height="176" fill="#3a2250"/><path d="M0 26 120 10 260 30 400 8 480 22V176H0Z" fill="#7a2f52"/><path d="M0 58 90 44 220 62 360 40 480 56V176H0Z" fill="#c4473c"/><path d="M0 86 140 72 250 88 380 70 480 84V176H0Z" fill="#f08a34"/><path d="M0 108 120 98 300 110 480 98V176H0Z" fill="#ffcb63"/>'
      +'<g class="ts-sun"><path d="M240 40 268 48 290 68 298 96 290 124 268 144 240 152 212 144 190 124 182 96 190 68 212 48Z" fill="#fff0b8"/><path d="M240 56 262 62 276 78 282 96 276 114 262 130 240 136 218 130 204 114 198 96 204 78 218 62Z" fill="#ffffff" opacity=".7"/></g>'
      +'<path d="M0 118 22 116 30 78 86 74 96 112 128 116 138 132 176 134 480 134V176H0Z" fill="#a8364a"/><path d="M30 78 58 76 62 116 22 116Z" fill="#cf5148"/><path d="M330 134 344 92 352 90 356 62 398 58 404 88 414 92 430 134Z" fill="#a8364a"/><path d="M356 62 378 60 376 134H338L344 92 352 90Z" fill="#cf5148"/>'
      +'<path d="M440 134 446 104 480 100V134Z" fill="#a8364a"/><path d="M0 142 70 130 150 146 240 132 330 146 420 130 480 140V176H0Z" fill="#5b2350"/><path d="M70 130 150 146 110 176H40Z" fill="#743062"/><path d="M240 132 330 146 290 176H214Z" fill="#743062"/><path d="M420 130 480 140V176H396Z" fill="#743062"/>'
      +[[20,70],[48,52],[150,48],[312,50],[446,66],[470,48],[128,34]].map(([x,h])=>'<path d="M'+x+' '+(172-h)+'l'+n1(h*.24)+' '+n1(h*.42)+'h-'+n1(h*.1)+'l'+n1(h*.2)+' '+n1(h*.36)+'h-'+n1(h*.68)+'l'+n1(h*.2)+'-'+n1(h*.36)+'h-'+n1(h*.1)+'Z" fill="#25142f"/>').join('')
      +'<path d="M0 162 120 154 260 164 400 154 480 162V176H0Z" fill="#25142f"/><path d="M206 162 234 130 262 162Z" fill="#ffcb63"/><path d="M234 130 262 162H242Z" fill="#f08a34"/><path d="M228 162 234 142 240 162Z" fill="#7a2f52"/>'}},
  /* Something Lives in the Woods: one torch, and whatever the torch isn't on */
  'CV-004':{ink:'#eef6da',mid:'#8fbf5a',low:'#23614a',edge:'#06110f',draw(r){
    let s='<rect width="480" height="176" fill="#0e2b2a"/><path d="M0 0H480V92Q360 70 240 92T0 84Z" fill="#17453f"/><circle cx="396" cy="34" r="19" fill="#e8efc2"/><circle cx="404" cy="29" r="17" fill="#17453f"/>';
    const eyes=(x,y,k,c)=>'<g class="ts-eye" style="--d:'+n1(r()*6)+'s" transform="translate('+x+' '+y+') scale('+k+')"><path d="M-15-5Q-8-7-3 2-10 7-15-5ZM15-5Q8-7 3 2 10 7 15-5Z" fill="'+c+'"/><circle cx="-8.500" cy="-.5" r="1.900" fill="#06110f"/><circle cx="8.500" cy="-.5" r="1.900" fill="#06110f"/></g>';
    const trunk=(x,w,c,k)=>'<path d="M'+x+' -4H'+(x+w)+'L'+n1(x+w*.92)+' 80 '+n1(x+w*1.35)+' 180H'+n1(x-w*.35)+'L'+n1(x+w*.08)+' 80Z" fill="'+c+'"/>'+(k?'<path d="M'+n1(x+w*.8)+' 48l'+n1(w*1.5)+'-34 4 7-'+n1(w*1.4)+' 42ZM'+n1(x+w*.2)+' 72l-'+n1(w*1.6)+'-26-3 7 '+n1(w*1.6)+' 32Z" fill="'+c+'"/>':'');
    [[30,13],[84,10],[138,14],[206,11],[262,13],[322,10],[362,14],[430,12]].forEach(([x,w])=>s+=trunk(x,w,'#1d5a4d'));
    s+='<path d="M0 128Q80 108 170 126T330 122 480 130V176H0Z" fill="#1a4d42"/>'+eyes(66,104,1,'#ffd65c')+eyes(104,134,.8,'#f4f0d2')+eyes(196,136,.9,'#ffd65c')+eyes(292,138,.75,'#f4f0d2')+eyes(150,20,.75,'#ffd65c');
    [[4,26,1],[166,22,1],[338,28,1],[452,26,0]].forEach(([x,w,k])=>s+=trunk(x,w,'#0a201e',k));
    s+=eyes(404,122,2.1,'#ff8f3a');
    s+='<path class="ts-torch" d="M52 158 480 60V176H70Z" fill="#f3e08a" opacity=".3"/><path d="M52 158 300 116 330 176H70Z" fill="#f3e08a" opacity=".22"/>';
    s+='<path d="M0 150Q60 138 130 152T290 148 420 156 480 148V176H0Z" fill="#071614"/><g fill="#071614">'+[10,96,142,230,284,372,440].map(x=>'<path d="M'+x+' 156q4-20 14-26-3 14 0 20 8-16 18-18-8 12-8 24Z"/>').join('')+'</g>'
      +'<g transform="translate(38 152)"><circle cx="0" cy="-22" r="6.5" fill="#071614"/><path d="M-7-14h14l3 26H-10Z" fill="#071614"/><path d="M4-10 18-2" stroke="#071614" stroke-width="5" stroke-linecap="round"/><circle cx="20" cy="-1" r="4" fill="#fff6c9"/></g>'
      +[[206,160],[218,164],[356,162]].map(([x,y])=>'<path d="M'+(x-7)+' '+y+'q7-12 14 0Z" fill="#ff8f3a"/><path d="M'+(x-2)+' '+y+'h4v9h-4Z" fill="#eef6da"/>').join('');
    return s}}
};
/* one car, 480 x 232 with its wheels */
function soonCar(g,i){
  const r=seeded('car'+g.code),a=SOON_ART[g.code]||{ink:'#fff3d6',mid:'#e2832f',low:'#7a3a22',edge:'#17120e'},id='ts'+i,two=g.title.split(/\s+/).length>3,win=[[26,64],[190,42],[248,42],[390,64]],door=[118,308];
  const scene=a.draw?a.draw(r):cover(g,true).replace('<svg ','<svg x="0" y="-152" width="480" height="480" ').replace('<img ','<image x="0" y="-152" width="480" height="480" ').replace(' src=',' href=');
  const glass=(x,y,w,h)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="5" fill="#0b0f12" opacity=".42"/><rect class="ts-lit" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="5" fill="#ffd98a"/><path d="M'+(x+w*.55)+' '+(y+3)+'h'+n1(w*.2)+'L'+n1(x+w*.3)+' '+(y+h-3)+'h-'+n1(w*.2)+'Z" fill="#fff" opacity=".16"/><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="5" fill="none" stroke="#c9ccc6" stroke-width="3.5"/>';
  let over='';for(let k=0;k<34;k++)over+='<circle cx="'+n1(8+r()*464)+'" cy="'+n1(30+r()*168)+'" r="'+n1(.7+r()*2.4)+'" fill="'+(r()<.5?a.ink:a.mid)+'" opacity="'+n1(.35+r()*.5)+'"/>';
  return '<svg class="ts-svg" viewBox="0 0 480 236" aria-hidden="true" focusable="false"><defs><clipPath id="'+id+'b"><rect x="5" y="30" width="470" height="170" rx="6"/></clipPath><linearGradient id="'+id+'s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6d8d2"/><stop offset=".5" stop-color="#a9aca6"/><stop offset="1" stop-color="#7c7f79"/></linearGradient></defs>'
    +'<rect x="-6" y="150" width="12" height="34" fill="#0d0c0a"/><rect x="474" y="150" width="12" height="34" fill="#0d0c0a"/><path d="M20 200H460V212H20Z" fill="#191714"/>'+[[44,30],[196,88],[406,30]].map(([x,w])=>'<rect x="'+x+'" y="206" width="'+w+'" height="14" rx="3" fill="#26231e"/>').join('')
    +[70,112,368,410].map(x=>'<circle cx="'+x+'" cy="217" r="14" fill="#0d0c0a"/><circle cx="'+x+'" cy="217" r="9.5" fill="#5d5f59"/><circle cx="'+x+'" cy="217" r="3.4" fill="#17140f"/>').join('')
    +'<path d="M14 14Q16 5 28 5H452Q464 5 466 14Z" fill="#6d706a"/><rect x="2" y="12" width="476" height="192" rx="9" fill="url(#'+id+'s)"/><path d="M4 18H476M4 23.500H476" stroke="#7f827c" stroke-width="1.6"/>'
    +'<g clip-path="url(#'+id+'b)"><g transform="translate(0 28)">'+scene+'</g>'+over+'</g>'
    +win.map(([x,w])=>glass(x,58,w,54)).join('')+door.map(x=>'<rect x="'+x+'" y="40" width="54" height="160" fill="none" stroke="#c9ccc6" stroke-width="3.5"/><path d="M'+(x+27)+' 40V200" stroke="#17140f" stroke-width="2.6"/>'+glass(x+6,56,16,58)+glass(x+32,56,16,58)).join('')
    +'<rect x="5" y="30" width="470" height="170" rx="6" fill="none" stroke="#5d605a" stroke-width="2"/><rect x="200" y="14" width="80" height="17" rx="3" fill="#0c0a08"/><text class="ts-roll" x="240" y="27" text-anchor="middle">'+esc(g.code)+'</text></svg>'
    +'<span class="ts-tag'+(two?' two':'')+'" style="--pr:'+a.ink+';--pl:'+a.edge+';--pe:'+a.edge+';--ps:'+(a.dust||a.mid)+';--pf0:'+a.ink+';--pf1:'+a.mid+';--pf2:'+a.low+'" aria-hidden="true">'+piece(g.title,!two,id)+'</span>';
}

/* the platform: the sign, the train, and a notice for each car. Wanting a game is a like on its code, so the count is real */
const wantN=c=>GST&&GST.likes&&GST.likes[c]||0,wantOn=c=>GST?(GST.mine||[]).includes(c):PR.gotm.includes('want:'+c);
const wantB=g=>{const on=wantOn(g.code),n=wantN(g.code);return ACCT.user?'<button class="btn sm" type="button" data-want="'+esc(g.code)+'" aria-pressed="'+on+'">'+(on?'You want this':'I want this')+'</button>'+(n?'<small>'+num(n)+(n===1?' player wants':' players want')+' it</small>':''):'<button class="btn sm" type="button" data-gate>Sign in to say you want it</button>'};
function soonPaint(){
  const el=$('#soon');if(!el)return;const L=soonGames();el.hidden=!L.length;if(!L.length)return;
  const k=L.map(g=>g.code).join();
  if(el.dataset.k!==k){el.dataset.k=k;
    el.innerHTML='<div class="ts-in"><div class="ts-band" aria-hidden="true"><i></i><b>C0VE</b><i></i><b>C0VE</b><i></i></div><div class="ts-sign"><h2 id="soonH">Coming soon</h2><p>'+(L.length===1?'1 game on the way':L.length+' games on the way')+'</p></div><div class="ts-view" style="--n:'+L.length+'" tabindex="0" role="group" aria-label="Games on the way"><ul class="ts-train">'
      +L.map((g,i)=>'<li id="g-'+esc(g.code)+'"><div class="ts-car">'+soonCar(g,i)+'</div><div class="ts-note"><h3>'+esc(g.title)+'</h3><p>'+esc(g.text)+'</p><div class="ts-w" data-tsw="'+esc(g.code)+'"></div></div></li>').join('')+'</ul></div></div>';
    if(calm()||!('IntersectionObserver' in window))el.classList.add('in');
    else new IntersectionObserver((e,o)=>{if(e.some(x=>x.isIntersecting)){o.disconnect();el.classList.add('in');AU.noise(1.5,.1,180)}},{threshold:.28}).observe(el);
    /* the eyes only blink while the train is on screen */
    if('IntersectionObserver' in window)new IntersectionObserver(e=>el.classList.toggle('on',e[e.length-1].isIntersecting)).observe(el)}
  $$('#soon [data-tsw]').forEach(d=>{const h=wantB(GAMES.find(g=>g.code===d.dataset.tsw));if(d.dataset.h!==h){d.dataset.h=h;d.innerHTML=h}});
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-want]');if(!b||!ACCT.user)return;const c=b.dataset.want,on=!wantOn(c),k='want:'+c;
  if(GST){GST.mine=on?(GST.mine||[]).concat([c]):(GST.mine||[]).filter(x=>x!==c);GST.likes[c]=Math.max(0,(GST.likes[c]||0)+(on?1:-1))}
  PR.gotm=PR.gotm.filter(x=>x!==k);if(on)PR.gotm.push(k);saveP();if(COVE_ACCT.games)COVE_ACCT.games.like(c,on).catch(()=>{});MEMO.delete('gst');on?AU.ping():AU.tick();soonPaint();
  const n=$('#soon [data-want="'+c+'"]');if(n)n.focus();if(on)toast({a:'Got it',b:'C0VE tells you the day '+gTitle(c)+' is out'})});
/* a game someone wanted has come out: tell them once */
function wantCheck(){const out=PR.gotm.filter(x=>/^want:/.test(x)).map(x=>GAMES.find(g=>g.code===x.slice(5))).filter(g=>g&&(g.src||g.url));if(!out.length)return;PR.gotm=PR.gotm.filter(x=>!out.some(g=>x==='want:'+g.code));saveP();out.forEach(g=>toast({a:g.title+' is out',b:'You said you wanted it. It\'s on the wall now'}))}
addEventListener('cove:auth',()=>setTimeout(()=>{wantCheck();soonPaint()},3600));
soonPaint();

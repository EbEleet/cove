/* ========================================================================================================
   Chat, challenges and tourneys: the Social and Compete tabs, the chat button on every page, awards on cards.
   This runs inside the hub's script (tools/build_gas.py puts it there). Styles are in social.css, the server side is in Code.gs.
   ======================================================================================================== */

/* ================= awards: a subway token, a bottle cap, a manhole cover or a crown, painted by whoever hosted ================= */
const TIER4=['Bronze','Silver','Gold','Legendary'],TIER_IS=['Token','Bottle cap','Manhole cover','Crown'],TIER_PLACE=['Top 25','Top 10','Top 3','#1'],TIER_MIN=[2,4,6,8],TIER_PER=[25,50,100,200],TIER_CAP=[300,1000,2500,5000];
const AWC=['#c8352b','#e0711f','#c99a12','#3c8c3a','#16877f','#2566c0','#5b45b8','#a83a8c','#2a2a2e','#8a5a34','#f0d13a','#efe7d2'];
const AWI=[
'M4 18h16v2H4zM4 7l4 4 4-7 4 7 4-4-1.6 9H5.6z','M7 3h10v2h3v3a4 4 0 0 1-4 4 5 5 0 0 1-3 2.6V18h3v2H8v-2h3v-3.4A5 5 0 0 1 8 12a4 4 0 0 1-4-4V5h3zM6 7v1a2 2 0 0 0 1 1.7V7zm12 0h-1v2.7A2 2 0 0 0 18 8z','M12 2.5l2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.4-6 3.4 1.3-6.7-5-4.6 6.8-.8z','M13 2 5 13.5h5L9 22l9-12h-5.5z','M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2 1-3 1.6-4.6.6 1.4 1.4 2 2.4 2.2C11.6 8 11 5 12 2z','M12 3a8 8 0 0 0-4.5 14.6V21h9v-3.4A8 8 0 0 0 12 3zM9 9.4A1.9 1.9 0 1 1 9 13.200 1.900 1.900 0 0 1 9 9.400zm6 0a1.900 1.900 0 1 1 0 3.800 1.900 1.900 0 0 1 0-3.800zM12 13.500l1.100 2h-2.200z','M2 12c4-6 11-7 15-1l4-3.500v9L17 13c-4 6-11 5-15-1zm5-1.800a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400z','M2 15c2.500 0 2.500-2 5-2s2.500 2 5 2 2.500-2 5-2 2.500 2 5 2v3c-2.500 0-2.500-2-5-2s-2.500 2-5 2-2.500-2-5-2-2.500 2-5 2zM4 10c3-5 8-6 11-3-3 0-4 2-3 4-3-2-5-2-8-1z','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 3a6 6 0 1 1 0 12 6 6 0 0 1 0-12zm0 3.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z','M19 3l2 2-9.500 9.500 1.500 1.500-1.500 1.500-2-2L6 19l-1.500-.500L4 17l3.500-3.500-2-2L7 10l1.500 1.500L18 3z','M12 2l8 3v6c0 5-3.500 8.500-8 11-4.500-2.500-8-6-8-11V5z','M7 3h10l5 6-10 12L2 9zm1.500 2L6 8h4zm7 0L14 8h4zM12 5.500 10.500 8h3zM5.500 10l5 7L8.500 10zm13 0h-3l-2 7z','M12 2c4 2.500 5 7 4.500 11L19 16v4l-4-2H9l-4 2v-4l2.500-3C7 9 8 4.500 12 2zm0 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 2.500a6.500 6.500 0 0 1 6 4H6a6.500 6.500 0 0 1 6-4zM5.500 12H9l1.500 6.200A6.500 6.500 0 0 1 5.500 12zm8 6.200L15 12h3.500a6.500 6.500 0 0 1-5 6.200z','M9 2h5v3H9zM7.500 9A4.500 4.500 0 0 1 11.500 5.500 4.500 4.500 0 0 1 15.500 9v12.500h-8zM17 3h2v1.500h-2zm2.500 1.500h2V6h-2zM17 6h2v1.500h-2z','M8 4h8v2h4v13H4V6h4zm0 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm8 0a3 3 0 1 0 0 6 3 3 0 0 0 0-6z','M3 9c3 1 5-1 6-4l3 1 2 4 7 3c1 .500 1 2 1 4H3z','M12 5c5 0 8.500 4 10 7-1.500 3-5 7-10 7S3.500 15 2 12c1.500-3 5-7 10-7zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z','M12 21C5 16 2.500 12.500 2.500 8.500A5 5 0 0 1 12 6.500a5 5 0 0 1 9.500 2C21.500 12.500 19 16 12 21z','M12 3a4 4 0 0 1 3 6.600A4 4 0 1 1 13.500 16l1 5h-5l1-5A4 4 0 1 1 9 9.600 4 4 0 0 1 12 3z','M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zM11 5v3L8 9l-1.500 3L9 14v4a7 7 0 0 1-4-7 7 7 0 0 1 6-6zm3 .300A7 7 0 0 1 19 12l-3 1-2-2 1-2z','M8 21h9c0-3-1-4-1-7 0-5-2-9-6-10L9.500 2 8.500 4.500C6 6 4.500 9 4 12l2 2 3-1.500c0 3-1.500 4-1.500 6z','M8 6a5 5 0 1 0 4.600 7H15v3h3v-3h3v-3h-8.400A5 5 0 0 0 8 6zm0 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4z','M4 5h7v3H7v8h10V8h-4V5h7v14H4z M10 10h4v4h-4z',
'M6 3h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3l2 2h-2.500l-2-2h-7l-2 2H4l2-2a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zm0 3v5h5V6zm7 0v5h5V6zM7.500 14a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zm9 0a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z',
'M12 22 3 6c5-4 13-4 18 0zM9 9a1.600 1.600 0 1 0 0 3.200A1.600 1.600 0 0 0 9 9zm5.500 1a1.600 1.600 0 1 0 0 3.200 1.600 1.600 0 0 0 0-3.200zM12 14.500a1.400 1.400 0 1 0 0 2.800 1.400 1.400 0 0 0 0-2.800z',
'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm3 3.500a1.600 1.600 0 1 0 0 3.200 1.600 1.600 0 0 0 0-3.200zm8 0a1.600 1.600 0 1 0 0 3.200 1.600 1.600 0 0 0 0-3.200zm-4 4a1.600 1.600 0 1 0 0 3.200 1.600 1.600 0 0 0 0-3.200zm-4 4a1.600 1.600 0 1 0 0 3.200 1.600 1.600 0 0 0 0-3.200zm8 0a1.600 1.600 0 1 0 0 3.200 1.600 1.600 0 0 0 0-3.200z',
'M12 3a9 9 0 0 0-9 9v6a3 3 0 0 0 3 3h2v-8H5.500v-1a6.500 6.500 0 0 1 13 0v1H16v8h2a3 3 0 0 0 3-3v-6a9 9 0 0 0-9-9z',
'M12 2a4 4 0 0 1 4 4v5a4 4 0 0 1-8 0V6a4 4 0 0 1 4-4zM5 10h2v1a5 5 0 0 0 10 0v-1h2v1a7 7 0 0 1-6 6.900V20h3v2H8v-2h3v-2.100A7 7 0 0 1 5 11z',
'M10 2h4v1.500a4 4 0 0 1 3 3.500h1v2h-1v2h2v4h-2v4h1v3H6v-3h1v-4H5v-4h2V9H6V7h1a4 4 0 0 1 3-3.500zM12 11a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
'M10.500 2h3l1.300 5H9.200zM8.600 9h6.800l1.100 4.500H7.500zM7 15.500h10l1.200 3.500H21v2.500H3V19h2.800z',
'M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zM11 4.600V11H8.900A9 9 0 0 0 7 6.300a7.400 7.400 0 0 1 4-1.700zm2 0a7.400 7.400 0 0 1 4 1.700A9 9 0 0 0 15.100 11H13zM5.600 7.700A7 7 0 0 1 6.900 11H4.600a7.400 7.400 0 0 1 1-3.300zm12.800 0a7.400 7.400 0 0 1 1 3.300h-2.300a7 7 0 0 1 1.300-3.300zM4.600 13h2.300a7 7 0 0 1-1.300 3.300 7.400 7.400 0 0 1-1-3.300zm4.300 0H11v6.400a7.400 7.400 0 0 1-4-1.700A9 9 0 0 0 8.900 13zM13 13h2.100a9 9 0 0 0 1.900 4.700 7.400 7.400 0 0 1-4 1.700zm4.100 0h2.300a7.400 7.400 0 0 1-1 3.300 7 7 0 0 1-1.300-3.300z',
'M15 3a4 4 0 0 1 4 3.600L22 8l-3 .800V10c0 5-4 8-9 8H8l-5 3v-4l-1-3 6-1c2-2 3-4 3-6a4 4 0 0 1 4-4zm.500 2.500a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM9 18h1.500v3H9zm4 0h1.500v3H13z',
'M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zm0 6a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7zm0 2.300a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400zM12 4.500V6a6 6 0 0 0-6 6H4.500A7.500 7.500 0 0 1 12 4.500z',
'M2 8c2 0 2 2 4 2h12c2 0 2-2 4-2v2c-1.500 0-2 2.500-4.500 2.500h-11C4 12.500 3.500 10 2 10zm5 5.500a2.200 2.200 0 1 1 0 4.400 2.200 2.200 0 0 1 0-4.400zm10 0a2.200 2.200 0 1 1 0 4.400 2.200 2.200 0 0 1 0-4.400z',
'M4 3h13v2h3v7h-7v2h1.500v8h-5v-8H11v-4h7V7h-1v2H4z'];
const AW_NAME=['Crown','Trophy','Star','Bolt','Flame','Skull','Fish','Wave','Target','Sword','Shield','Gem','Rocket','Wheel','Spray can','Boombox','Sneaker','Eye','Heart','Clover','Globe','Knight','Key','Arcade','Train','Slice','Dice','Headphones','Mic','Hydrant','Cone','Ball','Pigeon','Record','Skateboard','Roller'];
const PATS=['Plain','Split','Stripes','Rays','Dots','Drips','Checks'];
const lumOf=h=>{const n=parseInt(h.slice(1),16);return(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255))/255};
let awN=0;
function awSvg(a,cls){
  const c=AWC[a.c|0]||AWC[0],c2=AWC[a.c2==null?8:a.c2|0]||AWC[8],p=a.p|0,t=Math.max(0,Math.min(3,a.t|0)),id='aw'+(++awN);
  const ring=(n,r1,r2,o)=>'M'+Array.from({length:n*2},(_,i)=>{const an=(i+(o||0))*Math.PI/n-Math.PI/2,r=i%2?r2:r1;return(32+Math.cos(an)*r).toFixed(1)+' '+(32+Math.sin(an)*r).toFixed(1)}).join('L')+'Z';
  const at=(n,r,f)=>Array.from({length:n},(_,i)=>{const an=i*2*Math.PI/n-Math.PI/2;return f(32+Math.cos(an)*r,32+Math.sin(an)*r,an)}).join('');
  const m=[['#f0b483','#8a4f22'],['#fbfcfd','#8b949c'],['#ffe07a','#b57a08'],['#fff3bd','#e08a12']][t],K='#141210',cy=t===3?37:32,R=t===3?17:20;
  /* the painted face */
  const pat=p===1?'<path d="M-2-2H66L-2 66Z" fill="'+c2+'"/>':p===2?Array.from({length:7},(_,i)=>'<path d="M'+(-30+i*14)+' 70 '+(14+i*14)+' -6h7L'+(-23+i*14)+' 70z" fill="'+c2+'"/>').join(''):p===3?Array.from({length:8},(_,i)=>{const q=i*Math.PI/4,w=.19;return'<path d="M32 '+cy+'L'+(32+Math.cos(q-w)*30).toFixed(1)+' '+(cy+Math.sin(q-w)*30).toFixed(1)+' '+(32+Math.cos(q+w)*30).toFixed(1)+' '+(cy+Math.sin(q+w)*30).toFixed(1)+'z" fill="'+c2+'"/>'}).join('')
    :p===4?Array.from({length:49},(_,i)=>{const x=i%7,y=i/7|0;return'<circle cx="'+(11+x*7+(y%2?3.500:0))+'" cy="'+(12+y*7)+'" r="'+(1+y*.38).toFixed(1)+'" fill="'+c2+'"/>'}).join(''):p===5?'<path d="M8 8h48v'+(cy-14)+'q0 5-3 5t-3-5v-3q0-3-3-3t-3 3v10q0 4-3 4t-3-4v-7q0-3-3-3t-3 3v13q0 4-3 4t-3-4V'+(cy-3)+'q0-3-3-3t-3 3v3q0 4-3 4t-3-4z" fill="'+c2+'"/>':p===6?Array.from({length:36},(_,i)=>(i%6+(i/6|0))%2?'<path d="M'+(11+i%6*7)+' '+(cy-21+(i/6|0)*7)+'h7v7h-7z" fill="'+c2+'"/>':'').join(''):'';
  const ink=lumOf(c)>.62&&(p===0||lumOf(c2)>.5)?K:'#fff',edge=ink===K?'none':K;
  const fr=t===0?'<circle cx="32" cy="32" r="29.500" fill="url(#'+id+')" stroke="'+K+'" stroke-width="2.500"/><circle cx="32" cy="32" r="25.500" fill="none" stroke="#6b3a16" stroke-width="1.200" opacity=".7"/>'+at(4,25.200,(x,y,an)=>'<path d="M-3.600-2.600 0 2.200 3.600-2.600z" transform="translate('+x.toFixed(1)+' '+y.toFixed(1)+') rotate('+(an*180/Math.PI+90).toFixed(0)+')" fill="'+K+'"/>')
    :t===1?'<path d="'+ring(21,31,27.500)+'" fill="url(#'+id+')" stroke="'+K+'" stroke-width="2" stroke-linejoin="round"/><circle cx="32" cy="32" r="23.600" fill="none" stroke="#fff" stroke-width="1.400" opacity=".8"/><circle cx="32" cy="32" r="22.300" fill="none" stroke="#59626a" stroke-width="1.200"/>'
    :t===2?'<circle cx="32" cy="32" r="30.500" fill="url(#'+id+')" stroke="'+K+'" stroke-width="2.500"/><circle cx="32" cy="32" r="28" fill="none" stroke="#6d4703" stroke-width="1.300"/>'+at(24,25,(x,y,an)=>'<rect x="-1.500" y="-2.300" width="3" height="4.600" rx=".8" transform="translate('+x.toFixed(1)+' '+y.toFixed(1)+') rotate('+(an*180/Math.PI+90).toFixed(0)+')" fill="#6d4703"/>')
    :'<path d="'+ring(14,30.500,24)+'" fill="'+K+'" opacity=".9"/><path d="M8 27 5 9l12.500 8L32 1l14.500 16L59 9l-3 18-4 5H12z" fill="url(#'+id+')" stroke="'+K+'" stroke-width="2.200" stroke-linejoin="round"/><circle cx="5.500" cy="9" r="3.200" fill="'+c+'" stroke="'+K+'" stroke-width="1.600"/><circle cx="58.500" cy="9" r="3.200" fill="'+c+'" stroke="'+K+'" stroke-width="1.600"/><circle cx="32" cy="3.800" r="3.400" fill="'+c+'" stroke="'+K+'" stroke-width="1.600"/><circle cx="32" cy="37" r="20.500" fill="url(#'+id+')" stroke="'+K+'" stroke-width="2.200"/>';
  const k=t===3?1.05:1.25,o=12*k;
  return '<svg class="aw t'+t+(cls?' '+cls:'')+'" viewBox="0 0 64 64" role="img" aria-label="'+esc(TIER4[t]+' award'+(a.n?': '+a.n:''))+'"><defs><linearGradient id="'+id+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+m[0]+'"/><stop offset="1" stop-color="'+m[1]+'"/></linearGradient><clipPath id="'+id+'c"><circle cx="32" cy="'+cy+'" r="'+R+'"/></clipPath></defs>'+fr+'<circle cx="32" cy="'+cy+'" r="'+R+'" fill="'+c+'"/>'+(pat?'<g clip-path="url(#'+id+'c)">'+pat+'</g>':'')+'<circle cx="32" cy="'+cy+'" r="'+R+'" fill="none" stroke="'+K+'" stroke-width="2"/><g transform="translate('+(32-o)+' '+(cy-o)+') scale('+k+')"><path d="'+(AWI[a.ic|0]||AWI[0])+'" fill="'+ink+'" fill-rule="evenodd" stroke="'+edge+'" stroke-width="2" paint-order="stroke" stroke-linejoin="round"/></g>'+(t===3?'<path class="aw-sh" d="M17 21 23 15" stroke="#fff" stroke-width="3" stroke-linecap="round"/>':'')+'</svg>'+((a.x|0)>1?'<b class="aw-x">x'+a.x+'</b>':'');
}
/* the small one next to a name: "icon.color.size.color2.pattern" from the server */
const awTiny=s=>{const m=/^(\d+)\.(\d+)\.(\d)(?:\.(\d+)\.(\d))?$/.exec(String(s||''));return m?'<span class="aw-i" title="'+TIER4[+m[3]]+' award">'+awSvg({ic:+m[1],c:+m[2],t:+m[3],c2:m[4]?+m[4]:8,p:m[5]?+m[5]:0})+'</span>':''};
const AWS=new Map();   /* player id -> their awards */
async function awLoad(uid){if(!ACCT.user||!COVE_ACCT.comp)return[];try{const a=await memo('aw|'+uid,60e3,()=>COVE_ACCT.comp.awards(uid));AWS.set(uid,a||[]);return a||[]}catch(e){return AWS.get(uid)||[]}}
/* the awards on a player's card (up to 3 they picked) */
const awCard=uid=>{const l=(AWS.get(uid)||[]).filter(a=>a.pin).slice(0,3);return l.length?'<div class="pk-aw">'+l.map(a=>'<figure title="'+esc(a.cn+', hosted by '+a.by+'. '+a.of+' players, '+new Date(a.at).toLocaleDateString())+'"><span class="aw-w">'+awSvg(a)+'</span><figcaption>'+esc(a.n)+'<small>'+esc(gTitle(a.g))+'</small></figcaption></figure>').join('')+'</div>':''};

/* ================= stickers people slap on messages. The number is what the server keeps, so new ones go at the end ================= */
const RXST=[
['W','<text x="32" y="46" text-anchor="middle" class="stx" style="font-size:46px">W</text>','#3c8c3a'],
['L','<text x="32" y="46" text-anchor="middle" class="stx" style="font-size:46px">L</text>','#c8352b'],
['Cap','<path d="M14 34c0-10 8-16 18-16s17 6 18 14l10 3c2 1 1 4-1 4H16c-2 0-2-2-2-5z" fill="#fff"/><path d="M32 18v14" stroke="#2566c0" stroke-width="2.500"/><circle cx="32" cy="17" r="2.500" fill="#fff"/>','#2566c0'],
['Fire','<path d="M32 10c3 10 14 13 14 27a14 14 0 0 1-28 0c0-6 3-9 5-13 1 4 3 6 6 6 1-7-1-13 3-20z" fill="#fff"/><path d="M32 34c1 5 6 6 6 11a6 6 0 0 1-12 0c0-5 5-6 6-11z" fill="#e0711f"/>','#e0711f'],
['Eyes','<ellipse cx="21" cy="32" rx="10" ry="13" fill="#fff"/><ellipse cx="43" cy="32" rx="10" ry="13" fill="#fff"/><circle cx="25" cy="34" r="5" fill="#141210"/><circle cx="47" cy="34" r="5" fill="#141210"/>','#5b45b8'],
['Heart','<path d="M32 50C16 38 13 31 13 25a9.500 9.500 0 0 1 19-2 9.500 9.500 0 0 1 19 2c0 6-3 13-19 25z" fill="#fff"/>','#d2417c'],
['Skull','<path d="M32 11c-11 0-19 7-19 17 0 6 3 10 7 12v9h24v-9c4-2 7-6 7-12 0-10-8-17-19-17z" fill="#fff"/><circle cx="24" cy="29" r="5" fill="#141210"/><circle cx="40" cy="29" r="5" fill="#141210"/><path d="M32 35l3 5h-6zM27 44v5M32 44v5M37 44v5" stroke="#141210" stroke-width="1.500" fill="#141210"/>','#2a2a2e'],
['Real','<text x="32" y="40" text-anchor="middle" class="stx" style="font-size:25px">REAL</text>','#16877f']];
const rxs=(n,cls)=>{const s=RXST[n];if(!s)return'';return '<svg class="rxs'+(cls?' '+cls:'')+'" viewBox="0 0 64 64" aria-hidden="true"><path d="M9 7Q32 1 55 7 62 30 57 55 33 63 8 57 1 32 9 7z" fill="#fff"/><path d="M12.500 10.500Q32 5.500 51.500 10.500 57.500 31 53.500 52 33 58.500 11.500 53.500 5.500 32 12.500 10.500z" fill="'+s[2]+'"/>'+s[1]+'</svg>'};

/* ================= chat =================
   CH.open is the chat on screen: 'all' (everyone), a friend's id, 'pod' or 't:<tourney>'. One small request carries everything new. */
const CH={open:null,box:false,c:{},ix:{},an:0,pod:null,duels:[],tm:[],out:0,busy:0,t:0,seen:+store.get('cove-chat-all')||0,first:true,known:new Set(),err:'',draft:{},re:null,ty:0,tray:0,share:''};
const cOf=k=>CH.c[k]||(CH.c[k]={m:[],n:-1,d:0,e:0});
const chatOK=()=>!!(ACCT.user&&fameOn()&&window.COVE_ACCT&&COVE_ACCT.chat);
const chatOn=()=>CH.open&&(TAB==='social'||CH.box)&&!document.hidden;
const myUid=()=>ACCT.user&&ACCT.user.uid;
const isDM=k=>!!k&&k!=='all'&&k!=='pod'&&!k.startsWith('t:');
const setNow=()=>SOC&&SOC.set||{dm:1,ch:'friends',hide:0,bl:[]};
const isBl=uid=>setNow().bl.some(b=>b.uid===uid);
const dmUnread=uid=>{const x=CH.ix[uid];return x&&x.by!==myUid()&&x.i>x.r&&isFriend(uid)?x.i-x.r:0};
const unreadN=()=>Object.keys(CH.ix).reduce((n,u)=>n+(dmUnread(u)?1:0),0);
const podNew=()=>{const p=CH.pod;return p&&p.by!==myUid()&&p.n>podSeen()?1:0},podSeen=()=>{const[a,n]=(store.get('cove-chat-pod')||'').split('|');return CH.pod&&a===CH.pod.name?+n||0:0};
const duelsIn=()=>CH.duels.filter(d=>d.st==='sent'&&d.me==='b');
const cName=k=>k==='all'?'Everyone':k==='pod'?((CH.pod&&CH.pod.name)||'Your')+' pod':k.startsWith('t:')?((CPS||[]).concat(cpD||[]).find(c=>c.id===k.slice(2))||{}).name||'Tourney chat':(PEOPLE.get(k)||{}).tag||'Friend';
async function chatTick(now){
  clearTimeout(CH.t);const quick=chatOn();
  CH.t=setTimeout(chatTick,quick?3500:document.hidden?60000:MATCH?5000:CH.tm.some(t=>t.st==='live'&&t.fmt==='bracket')?8000:CH.duels.some(d=>(d.st==='sent'||d.st==='open')&&d.me==='a')?6000:20000);
  if(!chatOK()||CH.busy)return;CH.busy=1;const op=CH.open,uid=myUid();
  try{
    const o={};if(op&&quick){const c=cOf(op);o.k=op;o.i=c.n;o.d=c.d;o.e=c.e;o.seen=1;if(isDM(op)&&Date.now()-CH.ty<5000)o.ty=1}
    const r=await COVE_ACCT.chat.sync(o);if(myUid()!==uid)return;const c=r.c;
    if(c&&c.err){if(CH.open===c.k&&/notfriend|nopod|notin/.test(c.err)){CH.open=null;chPaint()}}
    else if(c){chMerge(cOf(c.k),c);if(c.k==='all'&&CH.open==='all'){CH.seen=c.n;store.set('cove-chat-all',String(c.n))}}
    if(r.an!=null)CH.an=r.an;CH.pod=r.pod||null;if(CH.open==='pod'&&CH.pod&&quick)store.set('cove-chat-pod',CH.pod.name+'|'+CH.pod.n);
    const was=CH.ix;CH.ix=r.ix||{};CH.out=r.out||0;
    /* a friend wrote while their chat isn't on screen */
    if(!CH.first)Object.entries(CH.ix).forEach(([u,x])=>{const o=was[u];if(x.by!==uid&&x.i>x.r&&(!o||x.i>o.i)&&!(CH.open===u&&chatOn())&&isFriend(u)){const p=PEOPLE.get(u)||{};toast({i:'tag',p:1,a:(p.tag||'A friend')+' sent you a message',b:x.s});SFX.knock()}});
    duelsGot(r.ch||[]);tmGot(r.tm||[]);CH.first=false;
    if(c)chPaintMsgs();chPaintList();chBadge();
  }catch(e){}finally{CH.busy=0;if(now===2)chatTick()}
}
function chMerge(c,r){
  if(r.all)c.m=c.m.filter(m=>m.wait).concat(r.m);else{const have=new Set(c.m.map(m=>m.i));c.m=c.m.filter(m=>!m.wait||!r.m.some(x=>x.u===myUid()&&x.s===m.s)).concat(r.m.filter(m=>!have.has(m.i)));(r.ch||[]).forEach(x=>{const i=c.m.findIndex(m=>m.i===x.i);if(i>=0)c.m[i]=x})}
  c.m=c.m.sort((a,b)=>(a.wait?1:0)-(b.wait?1:0)||a.i-b.i).slice(-150);c.n=r.n;c.d=r.d;c.e=r.e;c.pin=r.pin||null;c.ty=r.ty||0;c.sr=r.sr||0;
}
function chBadge(){
  const n=ACCT.user?unreadN()+duelsIn().length+(SOC?SOC.incoming.length:0)+podNew():0;
  [['#frBadge',n],['#cbN',n],['#plN',n]].forEach(([s,k])=>{const b=$(s);if(b){b.hidden=!k;b.textContent=k>9?'9+':String(k)}});
  const t=$('#tabSocial');if(t)t.setAttribute('aria-label',n?'Social, '+n+' new':'Social');
  const b=$('#chatBtn');if(b){b.hidden=TAB==='social'||!ACCT.user||CH.box;b.classList.toggle('pub',CH.an>CH.seen)}
}
function openChat(k){if(!chatOK()){showGate();return}CH.open=k;CH.err='';CH.re=null;CH.tray=0;CH.share='';if(TAB!=='social')CH.box=true;chPaint();chatTick();setTimeout(()=>{const i=$('.ch-in:not([hidden]) input');if(i&&innerWidth>700)i.focus();if(TAB==='social'&&innerWidth<=900){const m=$('#chMain');if(m)m.scrollIntoView({block:'start'})}},50)}
/* the same chat is drawn on the Social tab and in the little window */
const chMounts=()=>[TAB==='social'?$('#chMain'):null,CH.box?$('#chatBox'):null].filter(Boolean);
function chPaint(){
  const bx=$('#chatBox');if(bx)bx.hidden=!CH.box;
  document.body.classList.toggle('ch-has',!!CH.open);
  if(CH.box&&bx)bx.innerHTML='<header class="cb-h">'+(CH.open?'<button class="cb-b" type="button" data-chback aria-label="All chats">&lsaquo;</button>':'')+'<b>'+(CH.open?esc(cName(CH.open)):'Chats')+'</b><button class="cb-b" type="button" data-chfull title="Open the Social tab" aria-label="Open the Social tab"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 3H3v5M12 17h5v-5M3 3l6 6m8 8-6-6" fill="none" stroke="currentColor" stroke-width="2.200"/></svg></button><button class="cb-b" type="button" data-chx2 aria-label="Close chat">&times;</button></header><div class="cb-body"></div>';
  chPaintList();
  chMounts().forEach(el=>{const b=el.id==='chatBox'?el.querySelector('.cb-body'):el;if(!b)return;if(!CH.open){if(el.id==='chMain')b.innerHTML='<div class="ch-empty"><p>'+(ACCT.user?'Pick a chat on the left.':'Sign in to chat with your friends.')+'</p>'+(ACCT.user?'':'<button class="btn sm" type="button" data-gate>Sign in or create account</button>')+'</div>';return}b.innerHTML=chHTML(el.id==='chatBox')});
  chPaintMsgs(true);chBadge();
}
const CHAT_I='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4.500h18v12H11l-5 4v-4H3z" fill="currentColor"/></svg>',POD_I='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7zm8 1a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM2 19c0-4 3-6.500 6-6.500s6 2.500 6 6.500zm13.500 0c0-2.300-.8-4.300-2-5.700 3.800-1.600 8.500.700 8.500 5.700z" fill="currentColor"/></svg>',CUP_I='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+AWI[1]+'" fill="currentColor"/></svg>';
function chHTML(mini){
  const k=CH.open,dm=isDM(k),p=dm?PEOPLE.get(k)||{}:{},on=dm&&(onOf(k)||(SOC&&SOC.friends.find(f=>f.uid===k)||{}).on),at=on&&atOf(k);
  const rules=store.get('cove-chat-rules')!=='1';
  return (mini?'':'<header class="ch-h">'+(!dm?'<span class="ch-pub" aria-hidden="true">'+(k==='all'?CHAT_I:k==='pod'?POD_I:CUP_I)+'</span><div><h3>'+esc(cName(k))+'</h3><small>'+(k==='all'?'The whole site can read this':k==='pod'?'Only your pod':'Everyone in this tourney')+'</small></div>':'<button class="ch-who" type="button" data-peek="'+esc(k)+'"><span class="ap-av" aria-hidden="true">'+avIco(p.av)+'</span><span><h3>'+esc(p.tag||'Friend')+'</h3><small>'+(at?at.g==='CITY'?'In C0VE City':'Playing '+esc(gTitle(at.g)):on?'Online now':'Offline')+'</small></span></button>')+'<button class="chip sm ch-back" type="button" data-chback>All chats</button></header>')
    +(dm?'<div class="ch-act"><button class="chip sm" type="button" data-duel="'+esc(k)+'">Challenge '+esc(p.tag||'them')+'</button>'+joinBtn(Object.assign({uid:k},p)).replace('btn sm pk-join','chip sm')+(mini?'<button class="chip sm" type="button" data-peek="'+esc(k)+'">Card</button>':'')+'</div>':'')
    +'<div class="ch-pin" hidden></div><ol class="ch-m" aria-live="polite" aria-label="Messages"></ol><p class="ch-ty" hidden></p>'
    +(rules?'<div class="ch-rules"><b>Before you chat</b><p>Be decent. Don\'t share your real name, number, address, socials or links. Messages are filtered and kept for 7 days. Anyone can report a message, and admins read the reports.</p><button class="btn sm" type="button" data-chrules>Got it</button></div>':'')
    +'<p class="ch-err" role="status">'+esc(CH.err)+'</p><div class="ch-share" hidden></div><div class="ch-reb" hidden></div><form class="ch-in" data-chf'+(rules?' hidden':'')+'><button class="ch-plus" type="button" data-chplus aria-label="Share something" aria-expanded="false">+</button><input maxlength="200" autocomplete="off" placeholder="'+(k==='all'?'Say something to everyone':'Message '+esc(cName(k)))+'" aria-label="Message" value="'+esc(CH.draft[k]||'')+'"><button class="btn sm" type="submit">Send</button></form>';
}
const chWhen=t=>{const d=new Date(t),n=new Date();return (d.toDateString()===n.toDateString()?'':d.toLocaleDateString('en-US',{weekday:'short'})+' ')+d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})};
/* @names stand out, and a message that says yours is marked */
const chText=s=>esc(s).replace(/(^|\s)@([\w.-]{2,17})/g,'$1<b class="ch-at">@$2</b>');
const atMe=s=>{const n=ACCT.user&&ACCT.user.uname;return !!(n&&String(s).toLowerCase().split(/[^\w@.-]+/).includes('@'+n.toLowerCase()))};
/* something shared in a message: a room, a score, an award, a tourney, an open 1v1 or the city */
function chCard(m){
  const k=m.k,my=m.u===myUid(),box=(a,b,c,btn)=>'<div class="ck"><span class="ck-i">'+a+'</span><span class="ck-t"><b>'+b+'</b><small>'+c+'</small></span>'+btn+'</div>';
  if(k.k==='inv'){const g=Object.keys(MPCODE).find(x=>x===k.p),c=g&&MPCODE[g];return c?box(cover(chGame(c),true),esc(gTitle(c)),'There\'s a spot in the room',my?'':'<button class="btn sm" type="button" data-joinr="'+g+'|'+esc(k.code)+'">Join</button>'):''}
  if(k.k==='best')return box(cover(chGame(k.g),true),(k.g==='CV-009'?rcTime(k.v):num(k.v)+' '+esc(chOf(k.g)[2]||'')),esc(gTitle(k.g))+(k.rk?', #'+k.rk+' of all time':''),my?'':'<button class="chip sm" type="button" data-play="'+k.g+'">Beat it</button>');
  if(k.k==='aw')return box(awSvg(k),esc(k.n),'Won in '+esc(k.cn)+', '+esc(gTitle(k.g)),'');
  if(k.k==='comp')return box(cover(chGame(k.g),true),esc(k.n),esc(gTitle(k.g))+' tourney','<button class="chip sm" type="button" data-cpopen="'+esc(k.id)+'">See it</button>');
  if(k.k==='city')return box('<span class="ch-pub">'+ico('pin')+'</span>','C0VE City','Lobby '+k.l,my?'':'<button class="btn sm" type="button" data-gocity="'+k.l+'">Meet up</button>');
  if(k.k==='open'){const old=Date.now()-m.t>6e5;return box(cover(chGame(k.g),true),'Who wants a 1v1?',esc(gTitle(k.g))+(k.bo>1?', best of '+k.bo:'')+(old?'. Too late for this one':''),my||old?'':'<button class="btn sm" type="button" data-dtake="'+esc(k.id)+'">I\'m in</button>')}
  return'';
}
function chPaintMsgs(jump){
  if(!CH.open)return;const k=CH.open,c=cOf(k),me=myUid(),dm=isDM(k);
  const list=c.m.filter(m=>!isBl(m.u));let last=null,lastMine=0;list.forEach(m=>{if(m.u===me&&!m.wait)lastMine=m.i});
  const h=list.length?list.map((m,n)=>{const same=last&&last.u===m.u&&m.t-last.t<180000&&!m.re;last=m;const my=m.u===me,p=PEOPLE.get(m.u)||{};
    if(!dm&&!PEOPLE.has(m.u)&&!my)PEOPLE.set(m.u,{uid:m.u,tag:m.g,av:m.av,x:m.x||'',adm:m.adm,aw:m.aw});
    const rx=m.rx?Object.keys(m.rx):[];
    return '<li data-mi="'+m.i+'" class="'+(my?'my':'')+(same?' same':'')+(m.wait?' wait':'')+(!my&&atMe(m.s)?' men':'')+(CH.tray===m.i?' tray':'')+'">'+(same?'':'<div class="ch-n">'+(!dm&&!my?'<button type="button" data-peek="'+esc(m.u)+'"><span class="ap-av" aria-hidden="true">'+avIco(m.av)+'</span><b class="ns-'+xDec(m.x).ns+'">'+esc(m.g||p.tag||'?')+'</b></button>'+awTiny(m.aw)+admB({adm:m.adm},1):'')+'<time>'+chWhen(m.t)+'</time></div>')
      +(m.re?'<div class="ch-q"><b>'+esc(m.re.u===me?'You':m.re.g||'')+'</b> '+esc(m.re.s)+'</div>':'')
      +'<div class="ch-b">'+(m.k?chCard(m):'')+(m.s?'<span class="ch-tx">'+chText(m.s)+'</span>':'')+(m.wait?'':'<button class="ch-mo" type="button" data-chmore="'+m.i+'" aria-label="Stickers, reply and more" aria-expanded="'+(CH.tray===m.i)+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v10l-6 6H4zM14 20v-6h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button>')+'</div>'
      +(rx.length?'<div class="ch-rx">'+rx.map((q,j)=>'<button type="button" data-chrx="'+m.i+':'+q+'" aria-pressed="'+!!m.rx[q][1]+'" title="'+(RXST[q]||[''])[0]+'" style="--r:'+(((m.i*7+q*13)%17)-8)+'deg">'+rxs(+q)+(m.rx[q][0]>1?'<i>'+m.rx[q][0]+'</i>':'')+'</button>').join('')+'</div>':'')
      +(CH.tray===m.i?trayHTML(m,my):'')+(dm&&my&&m.i===lastMine&&c.sr>=m.i?'<small class="ch-seen">Seen</small>':'')+'</li>'}).join('')
    :'<li class="ch-none">'+(c.n<0?'Loading…':k==='all'?'Quiet in here. Say hi.':'No messages yet.')+'</li>';
  $$('.ch-m').forEach(o=>{if(o.dataset.h===h&&!jump)return;const end=o.scrollHeight-o.scrollTop-o.clientHeight<90;o.dataset.h=h;o.innerHTML=h;if(end||jump===true)o.scrollTop=o.scrollHeight});
  $$('.ch-err').forEach(e=>{e.textContent=CH.err||(CH.out?'You can chat again in '+CH.out+' minute'+(CH.out===1?'':'s')+'.':'')});
  $$('.ch-ty').forEach(e=>{e.hidden=!c.ty;if(c.ty&&!e.firstChild)e.innerHTML='<i></i><i></i><i></i><span>'+esc(cName(k))+' is typing</span>'});
  $$('.ch-pin').forEach(e=>{e.hidden=!c.pin;if(c.pin)e.innerHTML='<b>'+esc(c.pin.g)+'</b> '+chText(c.pin.s)+(ACCT.admin?'<button class="lnk" type="button" data-chpin="'+c.pin.i+':0">Unpin</button>':'')});
  $$('.ch-reb').forEach(e=>{e.hidden=!CH.re;if(CH.re)e.innerHTML='<span>Replying to <b>'+esc(CH.re.u===me?'yourself':CH.re.g||(PEOPLE.get(CH.re.u)||{}).tag||'')+'</b>: '+esc((CH.re.s||'').slice(0,60))+'</span><button type="button" data-chre="0" aria-label="Don\'t reply">&times;</button>'});
}
/* under a message: the sticker sheet, reply, and report or block (admins can take it down) */
const trayHTML=(m,my)=>'<div class="ch-tr"><div class="ch-tr-s">'+RXST.map((s,i)=>'<button type="button" data-chrx="'+m.i+':'+i+'" aria-label="'+s[0]+' sticker">'+rxs(i)+'</button>').join('')+'</div><div class="ch-tr-b"><button type="button" data-chre="'+m.i+'">Reply</button>'+(my?'':'<button type="button" data-chrep="'+m.i+'">Report</button><button type="button" data-block="'+esc(m.u)+'">Block '+esc(m.g||(PEOPLE.get(m.u)||{}).tag||'them')+'</button>')
  +(ACCT.admin?(isDM(CH.open)?'':'<button type="button" data-chpin="'+m.i+':1">Pin it</button>')+'<button type="button" data-chdel="'+m.i+'">Take it down</button>'+(my?'':'<button type="button" data-chdel="'+m.i+'" data-mins="60">Down + 1 hour timeout</button><button type="button" data-chdel="'+m.i+'" data-mins="1440">Down + 1 day timeout</button>'):'')+'</div></div>';
/* the + button: things to share. The server checks each one, so nobody can post a score they didn't get */
const myRoom=()=>{const r=window.COVE_PARTY&&COVE_PARTY.room;return r&&r.id&&MPCODE[r.g]&&plGame&&!player.hidden&&!MATCH?r:null};
function chShare(){
  const k=CH.open,el=$$('.ch-share'),r=myRoom();$$('[data-chplus]').forEach(b=>b.setAttribute('aria-expanded',!!CH.share));if(!CH.share){el.forEach(e=>{e.hidden=true;e.innerHTML=''});return}
  const mineB=(PEOPLE.get(myUid())||{}).places||[],aw=AWS.get(myUid())||[];let h='';
  if(CH.share==='top')h=(r?'<button type="button" data-sh="inv">Invite to your '+esc(gTitle(MPCODE[r.g]))+' room</button>':'')+(k==='all'?'<button type="button" data-shm="open">Who wants a 1v1?</button>':'')+(CITY_LOB?'<button type="button" data-sh="city">Meet up in C0VE City</button>':'')+'<button type="button" data-shm="best">A score of yours</button><button type="button" data-shm="aw">An award of yours</button>'+(k==='all'||k==='pod'?'<button type="button" data-shm="comp">A tourney</button>':'');
  else if(CH.share==='best')h=mineB.length?mineB.slice(0,8).map(b=>'<button type="button" data-sh="best:'+b.c+'">'+esc(gTitle(b.c))+': '+num(b.v)+'</button>').join(''):'<p>Get on a game\'s board first, then you can share it.</p>';
  else if(CH.share==='aw')h=aw.length?aw.slice(0,8).map(a=>'<button type="button" class="sh-aw" data-sh="aw:'+esc(a.id)+'">'+awSvg(a)+esc(a.n)+'</button>').join(''):'<p>No awards yet. Win a tourney.</p>';
  else if(CH.share==='open')h=Object.keys(LIVE_G).filter(chGame).map(c=>'<button type="button" data-sh="open:'+c+'">'+esc(gTitle(c))+'</button>').join('');
  else if(CH.share==='comp'){const l=(CPS||[]).filter(c=>c.st==='up'||c.st==='live');h=l.length?l.slice(0,8).map(c=>'<button type="button" data-sh="comp:'+esc(c.id)+'">'+esc(c.name)+'</button>').join(''):CPS?'<p>Nothing on right now.</p>':'<p>Loading…</p>';if(!CPS)COVE_ACCT.comp.list().then(x=>{CPS=x;if(CH.share==='comp')chShare()}).catch(()=>{})}
  el.forEach(e=>{e.hidden=false;e.innerHTML=h});
}
async function shareIt(v){
  const i=v.indexOf(':'),k=i<0?v:v.slice(0,i),x=i<0?'':v.slice(i+1),to=CH.open;CH.share='';chShare();CH.err='';
  try{
    if(k==='open'){const d=await COVE_ACCT.duel.send('*',x,{bo:1});CH.duels.unshift(d);toast({a:'It\'s up in the chat',b:'The game opens as soon as someone takes it'});chatTick();return}
    const m=await COVE_ACCT.chat.send(to,'',k==='inv'?{k,code:myRoom().id}:k==='best'?{k,g:x}:k==='city'?{k,l:CITY_LOB}:{k,id:x});const c=cOf(to);if(!c.m.some(q=>q.i===m.i))c.m.push(m);AU.tick();
  }catch(e){CH.err=/gone/.test(String(e))?'That isn\'t open anymore.':/nobest/.test(String(e))?'You\'re not on that board yet.':/already/.test(String(e))?'You already have a 1v1 going.':chErr(e)}chPaintMsgs(true);
}
/* the list: requests first, then everyone, your pod, tourneys you're in, then friends (newest message first, then who's on) */
function chListHTML(){
  if(!ACCT.user)return '<div class="ch-si"><p>Make a free account to add friends, chat and challenge people.</p><button class="btn sm" type="button" data-gate>Sign in or create account</button></div>';
  const fr=SOC?SOC.friends.slice().sort((a,b)=>{const x=CH.ix[a.uid],y=CH.ix[b.uid];return (y?y.t:0)-(x?x.t:0)||b.on-a.on||b.xp-a.xp}):[];
  const row=(k,av,name,sub,n,on)=>'<li><button type="button" class="cl-r'+(CH.open===k?' on':'')+(n?' un':'')+'" data-chat="'+esc(k)+'"><span class="ap-av" aria-hidden="true">'+av+'</span><span class="cl-t"><b>'+(on==null?'':dot(on))+name+'</b><small>'+sub+'</small></span>'+(n?'<i class="tab-n">'+(n>9?'9+':n)+'</i>':'')+'</button></li>';
  return (TAB!=='social'&&SOC&&SOC.incoming.length?'<h4 class="ap-h">Friend requests</h4><ul class="cl-q">'+SOC.incoming.map(p=>'<li><span class="ap-av" aria-hidden="true">'+avIco(p.av)+'</span><b>'+esc(p.tag)+unB(p)+'</b><button class="chip sm" type="button" data-facc="'+esc(p.uid)+'">Accept</button><button class="chip sm" type="button" data-fdrop="'+esc(p.uid)+'" aria-label="Decline '+esc(p.tag)+'">No</button></li>').join('')+'</ul>':'')
    +duelRows()
    +'<ul class="cl">'+row('all','<span class="ch-pub">'+CHAT_I+'</span>','Everyone',CH.an>CH.seen?'New messages':'The public chat',0,null)
    +(CH.pod?row('pod','<span class="ch-pub pod">'+POD_I+'</span>',esc(CH.pod.name)+' pod',CH.pod.s?esc(CH.pod.s):'Your pod\'s chat',podNew(),null):'')
    +CH.tm.filter(t=>t.st!=='done'&&!t.house).slice(0,3).map(t=>row('t:'+t.id,'<span class="ch-pub cup">'+CUP_I+'</span>',esc(t.name),'Tourney chat',0,null)).join('')
    +fr.map(p=>{const x=CH.ix[p.uid],at=atOf(p.uid)||(p.at?{g:p.at.split('|')[0]}:null);return row(p.uid,avIco(p.av),esc(p.tag)+admB(p,1),x&&dmUnread(p.uid)?esc(x.s):at&&p.on&&gTitle(at.g)?at.g==='CITY'?'In C0VE City':'Playing '+esc(gTitle(at.g)):x?(x.by===myUid()?'You: ':'')+esc(x.s):p.on?'Online now':'Say hi',dmUnread(p.uid),p.on)}).join('')+'</ul>'
    +(SOC&&SOC.outgoing.length?'<p class="ap-out">Waiting on: '+SOC.outgoing.map(p=>esc(p.tag)+' <button class="lnk" type="button" data-fdrop="'+esc(p.uid)+'">cancel</button>').join(', ')+'</p>':'');
}
function chPaintList(){
  bldPaint();const h=chListHTML(),a=$('#chList');if(a&&TAB==='social'&&a.dataset.h!==h){a.dataset.h=h;a.innerHTML=h}
  if(CH.box&&!CH.open){const b=$('#chatBox .cb-body');if(b&&!(b.contains(document.activeElement)&&document.activeElement.tagName==='INPUT'))b.innerHTML='<div class="cb-list">'+h+(ACCT.user?'<form class="fr-add" data-fform><input class="search" name="u" maxlength="17" placeholder="Add by username" aria-label="Add a friend by username" autocomplete="off" spellcheck="false"><button class="chip sm" type="submit">Add</button></form><p class="fr-msg" role="status"></p>':'')+'</div>'}
}
const chErr=e=>{const c=String(e&&e.message||e),m=/timeout:(\d+)/.exec(c),w=/word:(\d+)/.exec(c);
  return m?'You can chat again in '+m[1]+' minute'+(m[1]==='1'?'':'s')+'.':w?'That isn\'t okay here, so it wasn\'t sent.'+(+w[1]?' You can chat again in '+(+w[1]>=60?Math.round(w[1]/60)+' hour'+(w[1]>=120?'s':''):w[1]+' minutes')+'.':' Next time you\'ll get a timeout.'):/chat-word/.test(c)?'Try that again without the swearing.':/chat-link/.test(c)?'Links can\'t be sent here.':/chat-info/.test(c)?'Keep numbers, addresses, emails and social accounts to yourself. That wasn\'t sent.'
    :/chat-care/.test(c)?'That wasn\'t sent, but it matters. If you\'re having a hard time, talk to someone you trust, or call or text 988 any time (US). It\'s free.':/chat-long/.test(c)?'That\'s too long. 200 characters is the most.':/toofast/.test(c)?'Slow down a little.':/repeat/.test(c)?'You just said that.':/muted/.test(c)?'An admin turned off your chat.':/nodm/.test(c)?'They aren\'t taking messages.':/notfriend/.test(c)?'You can only message friends.':/cove-fn/.test(c)?'Chat needs the newest C0VE script. Ask the site owner to update it.':'That didn\'t send. Try again.'};
let chSending=false;
document.addEventListener('submit',async e=>{
  const f=e.target.closest&&e.target.closest('[data-chf]');if(!f)return;e.preventDefault();const i=f.querySelector('input'),s=i.value.trim(),k=CH.open;if(!s||chSending||!chatOK())return;chSending=true;
  const c=cOf(k),re=CH.re,tmp={i:1e9+Date.now()%1e6,t:Date.now(),u:myUid(),s,wait:1,av:PR.av,re:re?{u:re.u,g:re.g,s:re.s||''}:undefined};c.m.push(tmp);i.value='';CH.draft[k]='';CH.err='';CH.re=null;CH.ty=0;CH.share='';chShare();chPaintMsgs(true);
  try{const m=await COVE_ACCT.chat.send(k,s,null,re?re.i:0);c.m=c.m.filter(x=>x!==tmp);if(!c.m.some(x=>x.i===m.i))c.m.push(m);if(k==='all')CH.seen=Math.max(CH.seen,m.i);AU.tick()}
  catch(x){c.m=c.m.filter(y=>y!==tmp);CH.err=chErr(x);if(!i.value&&!/word/.test(String(x)))i.value=s}
  chSending=false;chPaintMsgs(true);
});
document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('[data-chf]')&&CH.open){CH.draft[CH.open]=e.target.value;CH.ty=e.target.value?Date.now():0}});
const socSave=async o=>{try{const s=await COVE_ACCT.chat.set(o);if(SOC)SOC.set=s;return true}catch(e){toast({a:'Couldn\'t save that',b:'Try again in a moment'});return false}};
document.addEventListener('click',async e=>{
  const q=s=>e.target.closest(s);let b;
  if(b=q('[data-chat]')){AU.tick();openChat(b.dataset.chat);return}
  if(q('#chatBtn')||q('#plChat')){AU.tick();CH.box=!CH.box;CH.open=null;chPaint();chatTick();return}
  if(q('[data-chx2]')){CH.box=false;CH.open=null;chPaint();return}
  if(q('[data-chback]')){CH.open=null;chPaint();return}
  if(q('[data-chfull]')){const o=CH.open;CH.box=false;if(plGame&&!player.hidden){toast({a:'Close the game first'});CH.box=true;return}nav('social');CH.open=o;chPaint();return}
  if(q('[data-chrules]')){store.set('cove-chat-rules','1');chPaint();return}
  if(b=q('[data-chmore]')){const i=+b.dataset.chmore;CH.tray=CH.tray===i?0:i;chPaintMsgs();const li=$('.ch-m li.tray');if(li)li.scrollIntoView({block:'nearest'});return}
  if(b=q('[data-chrx]')){const[i,n]=b.dataset.chrx.split(':').map(Number),k=CH.open,c=cOf(k),m=c.m.find(x=>x.i===i);if(!m)return;SFX.slap();CH.tray=0;m.rx=Object.assign({},m.rx);const o=m.rx[n]||[0,0],on=!o[1];m.rx[n]=[o[0]+(on?1:-1),on?1:0];if(m.rx[n][0]<1)delete m.rx[n];chPaintMsgs();
    try{const r=await COVE_ACCT.chat.react(k,i,n);const j=c.m.findIndex(x=>x.i===i);if(r&&j>=0)c.m[j]=r}catch(x){CH.err=chErr(x)}chPaintMsgs();return}
  if(b=q('[data-chre]')){const i=+b.dataset.chre;CH.re=i?cOf(CH.open).m.find(x=>x.i===i)||null:null;CH.tray=0;chPaintMsgs();const n=$('.ch-in input');if(i&&n)n.focus();return}
  if(q('[data-chplus]')){CH.share=CH.share?'':'top';if(CH.share&&!AWS.has(myUid()))awLoad(myUid());if(CH.share)wantMyBest();chShare();return}
  if(b=q('[data-shm]')){CH.share=b.dataset.shm;chShare();return}
  if(b=q('[data-sh]')){shareIt(b.dataset.sh);return}
  if(b=q('[data-chrep]')){try{await COVE_ACCT.chat.report(CH.open,+b.dataset.chrep);CH.err='Reported. An admin will look at it.'}catch(x){CH.err='That report didn\'t send. Try again.'}CH.tray=0;chPaintMsgs();return}
  if((b=q('[data-chdel]'))||(b=q('[data-chpin]'))){try{const o={k:chFile(CH.open)};if(b.dataset.chpin){const[i,p]=b.dataset.chpin.split(':');o.i=+i;o.pin=+p;cOf(CH.open).pin=null}else{o.i=+b.dataset.chdel;o.del=1;o.mins=+b.dataset.mins||0}await COVE_ACCT.chat.mod(o);const c=cOf(CH.open);c.n=-1;c.d=-1;chatTick()}catch(x){}CH.tray=0;return}
  if(b=q('[data-block]')){const u=b.dataset.block;if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Block for sure? Tap again';return}if(await socSave({block:u})){toast({a:'Blocked',b:'You won\'t see their messages. Unblock them in Profile settings.'});if(CH.open===u)CH.open=null;CH.tray=0;unpeek();await socLoad(true);chPaint()}return}
  if(b=q('[data-unblock]')){await socSave({unblock:b.dataset.unblock});renderSocSet();return}
  if(b=q('[data-sset]')){const[k,v]=b.dataset.sset.split(':');await socSave({[k]:k==='ch'?v:+v});renderSocSet();return}
});
/* the chat's name on the server */
const chFile=k=>k==='all'?'all':k==='pod'?'p-'+((SOC&&SOC.pod&&SOC.pod.id)||''):k.startsWith('t:')?'t-'+k.slice(2):[myUid(),k].sort().join('~');
addEventListener('keydown',e=>{if(e.key==='Escape'&&CH.box&&$('#peek').hidden&&!$('#duelDlg')){CH.box=false;CH.open=null;chPaint()}});
/* Profile settings: who can reach you */
function renderSocSet(){
  const el=$('#socSet');if(!el)return;if(!ACCT.user||!SOC){el.innerHTML='';return}const s=setNow(),c=(k,v,t,on)=>'<button class="chip" type="button" data-sset="'+k+':'+v+'" aria-pressed="'+on+'">'+t+'</button>';
  el.innerHTML='<div class="set-g"><span class="set-l">Messages</span><div class="ctl">'+c('dm',1,'From friends',!!s.dm)+c('dm',0,'Off',!s.dm)+'</div></div><div class="set-g"><span class="set-l">Challenges</span><div class="ctl">'+c('ch','all','From anyone',s.ch==='all')+c('ch','friends','From friends',s.ch==='friends')+c('ch','none','Off',s.ch==='none')+'</div></div>'
    +'<div class="set-g"><span class="set-l">Online status</span><div class="ctl">'+c('hide',0,'Show it',!s.hide)+c('hide',1,'Hide it',!!s.hide)+'</div><small class="set-note">When it\'s hidden you look offline to everyone, and you can\'t play in bracket tourneys.</small></div>'
    +(s.bl.length?'<div class="set-g"><span class="set-l">Blocked</span><div class="ctl">'+s.bl.map(b=>'<button class="chip sm" type="button" data-unblock="'+esc(b.uid)+'">@'+esc(b.n)+': unblock</button>').join('')+'</div></div>':'');
}
/* sounds: a payphone, a knock, a sticker, the gate */
const SFX={
  ring(){if(!AU.on)return;for(let k=0;k<2;k++)for(let i=0;i<14;i++)setTimeout(()=>AU.t(i%2?1320:1060,.045,'square',.018),k*620+i*30)},
  knock(){[0,130].forEach(d=>setTimeout(()=>AU.t(190,.07,'sine',.16,120),d))},
  slap(){AU.t(320,.05,'square',.05,140)},
  gate(up){if(!AU.on)return;const n=up?11:7;for(let i=0;i<n;i++)setTimeout(()=>AU.t(150+(i%3)*34,.05,'sawtooth',.03,90),i*(up?62:38));if(!up)setTimeout(()=>AU.t(95,.28,'square',.09,42),n*38+30)},
  spray(){if(!AU.on)return;[0,70,140].forEach(d=>setTimeout(()=>AU.t(2300,.02,'square',.02),d));for(let i=0;i<26;i++)setTimeout(()=>AU.t(4200+Math.random()*2600,.03,'sawtooth',.007),260+i*22)}
};

/* ================= the building: every friend is a window =================
   Lit = online, a flickering TV = in a game, dark = off. Friend requests wait at the door, and you add people with the buzzer. */
function bldPaint(){
  const el=$('#blW');if(!el||TAB!=='social')return;const box=$('#bldg');box.hidden=!ACCT.user;if(!ACCT.user)return;
  const fr=(SOC?SOC.friends:[]).slice().sort((a,b)=>b.on-a.on||b.xp-a.xp),h=[];
  fr.forEach((p,n)=>{const at=p.on&&(atOf(p.uid)||(p.at?{g:p.at.split('|')[0]}:null)),g=at&&gTitle(at.g)?at.g:'',city=g==='CITY',un=dmUnread(p.uid),du=duelsIn().some(d=>d.o.uid===p.uid),st=!p.on?'off':city?'out':g?'tv':'lit';
    h.push('<li><button type="button" class="wn '+st+(n%3===1?' ac':'')+(n%5===2?' pl':'')+'" data-peek="'+esc(p.uid)+'" aria-label="'+esc(p.tag+', '+(!p.on?'offline':city?'in C0VE City':g?'playing '+gTitle(g):'online')+(un?', '+un+' new messages':'')+(du?', challenged you':''))+'"><span class="wn-g" aria-hidden="true">'+(p.on?(st==='tv'?'<i class="tvl"></i><span class="tvs">'+cover(chGame(g),true)+'</span>':'')+(city?'<em>Out in the city</em>':'<span class="wn-a">'+avIco(p.av)+'</span>'):'<i class="bld"></i>')+(un?'<b class="wn-n">'+(un>9?'9+':un)+'</b>':'')+(du?'<b class="wn-p">'+PHONE+'</b>':'')+'</span><span class="wn-t"><b>'+esc(p.tag)+'</b><small>'+(!p.on?'Lights off':city?'C0VE City':g?esc(gTitle(g)):'Home')+'</small></span></button></li>')});
  const cols=Math.max(3,Math.floor((el.clientWidth||900)/116)),need=innerWidth<620&&fr.length?(cols-fr.length%cols)%cols:Math.max(cols,Math.ceil(Math.max(1,fr.length+(fr.length<4?2:1))/cols)*cols)-fr.length;
  for(let i=0;i<need;i++)h.push('<li><span class="wn vac'+(i%4===1?' bd':'')+'"><span class="wn-g" aria-hidden="true"><i class="bld"></i></span><span class="wn-t"><small>Vacant</small></span></span></li>');
  const s=h.join('');if(el.dataset.h!==s){el.dataset.h=s;el.innerHTML=s}
  const d=$('#blDoor'),rq=SOC?SOC.incoming:[],n=fr.filter(p=>p.on).length,dh=(rq.length?rq.slice(0,3).map(p=>'<div class="bl-rq"><span class="ap-av" aria-hidden="true">'+avIco(p.av)+'</span><p><b>'+esc(p.tag)+'</b> is at the door</p><button class="btn sm" type="button" data-facc="'+esc(p.uid)+'">Let them in</button><button class="chip sm" type="button" data-fdrop="'+esc(p.uid)+'">No</button></div>').join(''):'')+'<p class="bl-n">'+(fr.length?n+' of '+fr.length+' home':'Nobody lives here yet. Buzz someone in.')+'</p>';
  if(d.dataset.h!==dh){d.dataset.h=dh;d.innerHTML=dh}
}
addEventListener('resize',()=>{if(TAB==='social')bldPaint()});

/* ================= challenges: a 1v1 in any game =================
   Party games open a room for the two of you, one game or a best of 3 or 5. Score games are a duel: your first finished run after
   accepting counts. */
const LIVE_G={'CV-011':'ch','CV-013':'wg','CV-015':'pg','CV-008':'bp','CV-007':'pp'},SCORE_G=['CV-001','CV-005','CV-006','CV-010'];
const PHONE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.500 9.500C6 4 18 4 21.500 9.500c.6 1 .3 2-.4 2.700l-1.600 1.500c-.6.600-1.500.500-2.100 0l-1.900-1.700a1.500 1.500 0 0 1-.4-1.500l.3-1.200c-2-.7-4.800-.7-6.800 0l.3 1.200c.2.500 0 1.100-.4 1.500l-1.900 1.700c-.6.500-1.500.600-2.100 0l-1.600-1.500c-.7-.7-1-1.700-.4-2.700z" fill="currentColor"/></svg>';
const duelWhat=d=>d.k==='live'?(d.bo>1?'Best of '+d.bo:'One game')+', right now':d.k==='race'?'Fastest time on '+rcTrack(d.tr).name:'Best first run';
const duelVal=(d,v)=>d.k==='race'?rcTime(v):num(v)+' '+(chOf(d.g)[2]||'');
let MATCH=null;   /* the challenge or tourney match you're in: { kind, id, g, code, vs, av, bo, sc, gm } */
/* a challenge's game: in Party Games it can name one of the six */
const dT=d=>gTitle(d.g)+(d.pg&&PGN[d.pg]?': '+PGN[d.pg]:'');
const matchOf=d=>({kind:'duel',id:d.id,g:d.g,code:d.code,vs:d.o.tag,uid:d.o.uid,av:d.o.av,lv:d.o.lv,bo:d.bo||1,pg:d.pg||'',sc:d.sc||[0,0],gm:d.gm||1}),matchOfT=t=>({kind:'comp',id:t.id,g:t.g,code:t.code,vs:t.opp,uid:t.ou,av:t.oav,bo:t.bo||1,sc:t.s||[0,0],gm:1+((t.s||[0,0])[0]|0)+((t.s||[0,0])[1]|0),name:t.name,rd:t.rd});
function duelsGot(list){
  const was=new Map(CH.duels.map(d=>[d.id,d]));CH.duels=list;
  list.forEach(d=>{const o=was.get(d.id);
    /* a series moved on to its next game */
    if(d.st==='on'&&d.k==='live'&&o&&o.st==='on'&&o.code!==d.code&&MATCH&&MATCH.id===d.id&&MATCH.code!==d.code){gateNext(d);return}
    if(d.st==='done'&&MATCH&&MATCH.id===d.id&&!MATCH.over){gateOver(d)}
    const key='d:'+d.id+':'+d.st;if(CH.known.has(key))return;CH.known.add(key);
    if(d.st==='on'&&d.me==='a'&&o&&(o.st==='sent'||o.st==='open')){if(d.k==='live'&&!(plGame&&!player.hidden))enterMatch(matchOf(d));else if(d.k!=='live')toast({i:'up',p:1,a:d.o.tag+' accepted your challenge',b:dT(d)+': your first run counts'})}
    if(d.st==='no'&&d.me==='a'&&!CH.first)toast({a:d.o.tag+' can\'t play right now',b:dT(d)});
    if(d.st==='done'&&!CH.first&&!(MATCH&&MATCH.id===d.id))toast({i:d.w===1?'crown':'up',p:1,r:d.w===1?'u':'c',a:d.w===1?'You beat '+d.o.tag:d.w===0?'Tied with '+d.o.tag:d.o.tag+' beat you',b:dT(d)+(d.k!=='live'&&d.mine!=null&&d.theirs!=null&&d.theirs!=='in'?': '+duelVal(d,d.mine)+' to '+duelVal(d,d.theirs):d.bo>1?', '+d.sc[0]+'-'+d.sc[1]:'')});
  });
  callBar();
}
/* a strip at the top of the page: the payphone when someone calls you out, or your next tourney match */
let ringT=0,ringN=0,ringId='';
function callBar(){
  const el=$('#callBar');if(!el)return;const inGame=plGame&&!player.hidden,d=duelsIn()[0],on=CH.duels.find(x=>x.st==='on'&&x.k==='live'&&!(MATCH&&MATCH.id===x.id)&&Date.now()-x.t<20*60000),t=CH.tm.find(x=>x.code&&!x.sent&&!(MATCH&&MATCH.code===x.code&&inGame)&&!(GT.on&&MATCH&&MATCH.id===x.id));
  let h='',ring='';
  if(t)h='<i class="cb-ph cup">'+CUP_I+'</i><p><b>'+esc(t.name)+'</b><span>Your match vs '+esc(t.opp)+' is ready'+(t.s&&(t.s[0]||t.s[1])?' ('+t.s[0]+'-'+t.s[1]+')':'')+'. Be there within '+Math.max(1,Math.ceil(t.left/60000))+' min.</span></p><button class="btn sm" type="button" data-tmgo="'+esc(t.id)+'">Play</button>';
  else if(d){ring=d.id;h='<i class="cb-ph ring">'+PHONE+'</i><p><b>'+esc(d.o.tag)+' is calling you out</b><span>'+esc(dT(d))+'. '+esc(duelWhat(d))+'.'+(d.note?' <q>'+esc(d.note)+'</q>':'')+'</span></p><button class="btn sm" type="button" data-dyes="'+esc(d.id)+'">Pick up</button><button class="chip sm" type="button" data-dno="'+esc(d.id)+'">Hang up</button>'}
  else if(on&&!inGame)h='<i class="cb-ph">'+PHONE+'</i><p><b>'+esc(on.o.tag)+' is ready</b><span>'+esc(gTitle(on.g))+(on.bo>1?', '+on.sc[0]+'-'+on.sc[1]+' in a best of '+on.bo:'')+'</span></p><button class="btn sm" type="button" data-dgo="'+esc(on.id)+'">Play</button><button class="chip sm" type="button" data-dno="'+esc(on.id)+'">Cancel</button>';
  if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h;el.hidden=!h}
  /* it rings four times */
  if(ring!==ringId){ringId=ring;ringN=0;clearInterval(ringT);if(ring){SFX.ring();ringT=setInterval(()=>{if(++ringN>3||!ringId){clearInterval(ringT);const r=$('.cb-ph.ring');if(r)r.classList.remove('ring');return}SFX.ring()},2600)}}
}
function duelRows(){
  const L=CH.duels.filter(d=>d.st!=='no');if(!L.length)return'';
  return '<h4 class="ap-h">Challenges</h4><ul class="cl-d">'+L.slice(0,6).map(d=>'<li><span class="pl-g">'+(chGame(d.g)?cover(chGame(d.g),true):'')+'</span><span class="cl-t"><b>'+esc(d.st==='open'?'Open 1v1':d.o.tag)+'</b><small>'+esc(dT(d))+(d.k==='race'?', '+esc(rcTrack(d.tr).name):d.bo>1&&!(d.st==='sent'&&d.me==='b')?', best of '+d.bo:'')+'. '
    +(d.st==='open'?'Waiting for someone to take it':d.st==='sent'?(d.me==='b'?esc(duelWhat(d)):'Ringing…'):d.st==='on'?(d.k==='live'?(d.bo>1?d.sc[0]+'-'+d.sc[1]+' so far':'Ready to play'):d.mine!=null?'You: '+duelVal(d,d.mine)+'. Waiting for theirs':d.theirs==='in'?'They\'re done. Your turn':'Your first run counts'):d.w===1?'You won':d.w===0?'Tied':'You lost')+(d.st==='done'&&d.k!=='live'&&d.mine!=null&&d.theirs!=null&&d.theirs!=='in'?', '+duelVal(d,d.mine)+' to '+duelVal(d,d.theirs):d.st==='done'&&d.bo>1?', '+d.sc[0]+'-'+d.sc[1]:'')+'</small></span>'
    +(d.st==='sent'&&d.me==='b'?'<button class="chip sm" type="button" data-dyes="'+esc(d.id)+'">Pick up</button><button class="lnk" type="button" data-dno="'+esc(d.id)+'">No</button>':d.st==='sent'||d.st==='open'?'<button class="lnk" type="button" data-dno="'+esc(d.id)+'">Cancel</button>':d.st==='on'&&(d.k==='live'||d.mine==null)?'<button class="chip sm" type="button" data-dgo="'+esc(d.id)+'">Play</button>':d.st==='done'&&d.o.uid?'<button class="chip sm" type="button" data-dagain="'+esc(d.id)+'">Run it back</button>':'')+'</li>').join('')+'</ul>';
}
/* pick a game to challenge someone to */
let DD=null;
function duelDlg(uid,g){
  const p=PEOPLE.get(uid);if(!p)return;if(!chatOK()){showGate();return}
  const old=$('#duelDlg');if(old)old.remove();const d=document.createElement('div');d.id='duelDlg';d.className='peek';DD={uid,g:g||'',bo:1,pg:'',note:'',tr:''};document.body.append(d);
  if(CH.box&&!plGame){CH.box=false;CH.open=null;chPaint()}
  ddPaint();const f=d.querySelector('[data-dg][aria-pressed=true]')||d.querySelector('[data-dg]');if(f)f.focus();
}
function ddPaint(){
  const d=$('#duelDlg');if(!d||!DD)return;const p=PEOPLE.get(DD.uid)||{},live=!!LIVE_G[DD.g],y=d.firstChild?d.firstChild.scrollTop:0;
  const cardOf=c=>{const g=chGame(c);return g&&g.src?'<button type="button" class="dg" data-dg="'+c+'" aria-pressed="'+(DD.g===c)+'"><span class="pl-g">'+cover(g,true)+'</span><b>'+esc(g.title)+'</b></button>':''};
  d.innerHTML='<div class="dd-card" role="dialog" aria-modal="true" aria-labelledby="ddT"><button class="pk-x" type="button" data-ddx aria-label="Close">&times;</button><h3 id="ddT">Call out '+esc(p.tag)+'</h3>'+(H2H.get(DD.uid)||'').replace('pk-h2h','dd-h2h')+'<h4>Play each other now</h4><div class="dg-g">'+Object.keys(LIVE_G).map(cardOf).join('')+'</div><h4>Best first run wins, any time in the next day</h4><div class="dg-g">'+SCORE_G.concat('CV-009').map(cardOf).join('')+'</div>'
    +'<form class="dd-go" id="ddGo"'+(DD.g?'':' hidden')+'>'+(live?'<div class="dd-bo" role="group" aria-label="How many games">'+[[1,'One game'],[3,'Best of 3'],[5,'Best of 5']].map(([n,t])=>'<button class="chip sm" type="button" data-dbo="'+n+'" aria-pressed="'+(DD.bo===n)+'">'+t+'</button>').join('')+'</div>'+(DD.g==='CV-015'?'<div class="dd-bo" role="group" aria-label="Which game">'+[['','Surprise us']].concat(Object.entries(PGN)).map(([k,t])=>'<button class="chip sm" type="button" data-dpg="'+k+'" aria-pressed="'+(DD.pg===k)+'">'+t+'</button>').join('')+'</div>':''):DD.g==='CV-009'?'<label class="dd-tr">Track<select id="ddTr">'+trackOpts()+'</select></label>':'')
    +'<div class="dd-r"><input class="dd-n" name="note" maxlength="60" autocomplete="off" placeholder="Say something (optional)" aria-label="A short message" value="'+esc(DD.note)+'"><button class="btn sm" type="submit">'+PHONE+' Call</button></div></form><p class="fr-msg" role="status"></p></div>';
  d.firstChild.scrollTop=y;if(DD.tr&&$('#ddTr'))$('#ddTr').value=DD.tr;
}
/* from a game: which friend? */
function challengeFriend(g){
  if(!chatOK()){showGate();return}const fr=SOC?SOC.friends.slice().sort((a,b)=>b.on-a.on):[],old=$('#duelDlg');if(old)old.remove();const d=document.createElement('div');d.id='duelDlg';d.className='peek';
  d.innerHTML='<div class="dd-card" role="dialog" aria-modal="true" aria-labelledby="ddT"><button class="pk-x" type="button" data-ddx aria-label="Close">&times;</button><h3 id="ddT">Who are you calling out?</h3>'+(LIVE_G[g]?'<button class="btn sm dd-any" type="button" data-dany="'+g+'">Anyone: put it in the public chat</button>':'')+(fr.length?'<ul class="dd-f">'+fr.map(p=>'<li><button type="button" data-dwho="'+esc(p.uid)+'" data-g="'+esc(g||'')+'"><span class="ap-av" aria-hidden="true">'+avIco(p.av)+'</span><b>'+dot(p.on)+esc(p.tag)+'</b></button></li>').join('')+'</ul>':'<p>No friends yet. Add some on the Social tab.</p>')+'<p class="fr-msg" role="status"></p></div>';document.body.append(d);d.querySelector('button').focus();
}
/* from the city: ask friends to come to your lobby */
function cityInvite(l){
  if(!chatOK()){showGate();return}const fr=SOC?SOC.friends.filter(p=>p.on):[],old=$('#duelDlg');if(old)old.remove();const d=document.createElement('div');d.id='duelDlg';d.className='peek';
  d.innerHTML='<div class="dd-card" role="dialog" aria-modal="true" aria-labelledby="ddT"><button class="pk-x" type="button" data-ddx aria-label="Close">&times;</button><h3 id="ddT">Bring someone to lobby '+l+'</h3>'+(fr.length?'<ul class="dd-f">'+fr.map(p=>'<li><button type="button" data-cinv="'+esc(p.uid)+'" data-l="'+l+'"><span class="ap-av" aria-hidden="true">'+avIco(p.av)+'</span><b>'+esc(p.tag)+'</b><em>Invite</em></button></li>').join('')+'</ul>':'<p>None of your friends are on right now.</p>')+'<p class="fr-msg" role="status"></p></div>';document.body.append(d);d.querySelector('button').focus();
}
const trackOpts=()=>Object.entries(window.PT_TRACKS||{}).map(([id,t])=>'<option value="'+esc(id)+'">'+esc(t[0])+'</option>').join('');
const duelErr=e=>{const c=String(e&&e.message||e);return /nochal/.test(c)?'They aren\'t taking challenges right now.':/already/.test(c)?'You already have one going.':/toofast/.test(c)?'You have a lot of challenges out. Finish one first.':/cove-name/.test(c)?'Try a different message.':/muted|timeout/.test(c)?'You can\'t send challenges right now.':/cove-fn/.test(c)?'Challenges need the newest C0VE script. Ask the site owner to update it.':/gone/.test(c)?'Someone got there first, or it\'s gone.':'That didn\'t work. Try again.'};
async function duelSendNow(to,g,o){const d=await COVE_ACCT.duel.send(to,g,o);CH.duels.unshift(d);AU.ping&&AU.ping();toast({a:'Ringing '+d.o.tag,b:d.k==='live'?'The gate opens as soon as they pick up':gTitle(g)+', best first run wins'});chPaintList();chatTick();return d}
document.addEventListener('input',e=>{if(DD&&e.target.name==='note'&&e.target.closest('#ddGo'))DD.note=e.target.value;if(DD&&e.target.id==='ddTr')DD.tr=e.target.value});
document.addEventListener('submit',async e=>{if(e.target.id!=='ddGo')return;e.preventDefault();const b=e.target.querySelector('[type=submit]'),m=$('#duelDlg .fr-msg');b.disabled=true;try{await duelSendNow(DD.uid,DD.g,{bo:DD.bo,pg:DD.pg,note:DD.note,track:DD.g==='CV-009'?$('#ddTr').value:''});$('#duelDlg').remove();DD=null}catch(x){m.textContent=duelErr(x);b.disabled=false}});
document.addEventListener('click',async e=>{
  const q=s=>e.target.closest(s);let b;
  if(b=q('[data-duel]')){AU.tick();const u=b.dataset.duel;unpeek();duelDlg(u);return}
  if(e.target.id==='duelDlg'||q('[data-ddx]')){$('#duelDlg').remove();DD=null;return}
  if(b=q('[data-dg]')){DD.g=b.dataset.dg;AU.tick();ddPaint();const f=$('#ddGo');if(f)f.scrollIntoView({block:'nearest'});return}
  if(b=q('[data-dbo]')){DD.bo=+b.dataset.dbo;ddPaint();return}
  if(b=q('[data-dpg]')){DD.pg=b.dataset.dpg;ddPaint();return}
  if(b=q('[data-dwho]')){duelDlg(b.dataset.dwho,b.dataset.g);return}
  if(b=q('[data-dany]')){b.disabled=true;try{const d=await COVE_ACCT.duel.send('*',b.dataset.dany,{bo:1});CH.duels.unshift(d);$('#duelDlg').remove();toast({a:'It\'s up in the public chat',b:'The game opens as soon as someone takes it'});chatTick()}catch(x){$('#duelDlg .fr-msg').textContent=duelErr(x);b.disabled=false}return}
  if(b=q('[data-cinv]')){b.disabled=true;const m=b.querySelector('em');try{await COVE_ACCT.chat.send(b.dataset.cinv,'',{k:'city',l:+b.dataset.l});m.textContent='Invited'}catch(x){m.textContent=/toofast/.test(String(x))?'Too fast, try again':'Couldn\'t send';b.disabled=false}return}
  if(b=q('[data-dagain]')){const d=CH.duels.find(x=>x.id===b.dataset.dagain);if(!d)return;b.disabled=true;try{await duelSendNow(d.o.uid,d.g,{bo:d.bo,pg:d.pg,track:d.tr})}catch(x){toast({a:duelErr(x)});b.disabled=false}return}
  if(b=q('[data-dyes]')){b.disabled=true;ringId='';clearInterval(ringT);try{const d=await COVE_ACCT.duel.answer(b.dataset.dyes,true);CH.duels=CH.duels.map(x=>x.id===d.id?d:x);callBar();chPaintList();chBadge();if(d.k==='live')enterMatch(matchOf(d));else{if(d.k==='race')toast({a:'Race on '+rcTrack(d.tr).name,b:'Your first finish counts'});openGame(d.g)}}catch(x){toast({a:duelErr(x)});chatTick()}return}
  if(b=q('[data-dtake]')){b.disabled=true;try{const d=await COVE_ACCT.duel.take(b.dataset.dtake);CH.duels.unshift(d);CH.known.add('d:'+d.id+':on');enterMatch(matchOf(d))}catch(x){CH.err=/own/.test(String(x))?'That one\'s yours.':duelErr(x);chPaintMsgs();b.disabled=false}return}
  if(b=q('[data-dno]')){b.disabled=true;try{await COVE_ACCT.duel.answer(b.dataset.dno,false)}catch(x){}CH.duels=CH.duels.filter(x=>x.id!==b.dataset.dno);callBar();chPaintList();chBadge();return}
  if(b=q('[data-dgo]')){const d=CH.duels.find(x=>x.id===b.dataset.dgo);if(!d)return;if(d.k==='live')enterMatch(matchOf(d));else openGame(d.g);return}
  if(b=q('[data-tmgo]')){const t=CH.tm.find(x=>x.id===b.dataset.tmgo);if(t)enterMatch(matchOfT(t));return}
});

/* ================= the gate: a rolled-down store gate in front of every challenge and tourney match =================
   It comes down with both players pasted on it, rolls up when the game starts, and slams back down with the winner sprayed across. */
const GT={on:false,mode:'',t:0,n:0};
const gSlats='<i class="gt-lock" aria-hidden="true"></i>';
const gPaste=(tag,av,lv,side,s)=>'<figure class="gt-p '+side+'"><span class="gt-av" aria-hidden="true">'+av+'</span><figcaption><b>'+esc(tag)+'</b>'+(lv?'<small>LV '+lv+'</small>':'')+'</figcaption>'+(s!=null?'<i class="gt-s">'+s+'</i>':'')+'</figure>';
/* a name in spray paint: outlines first, then the fill, then it drips */
function sprayed(txt,sub,cls){
  const n=String(txt||'').slice(0,14),r=seeded('sp'+n+Date.now()),fs=Math.min(150,Math.round(1180/Math.max(4,n.length))),w=Math.min(800,n.length*fs*.56);
  return '<div class="gt-sp '+(cls||'')+'"><svg viewBox="0 0 900 250" role="img" aria-label="'+esc(n)+'"><g transform="rotate(-4 450 130)">'+Array.from({length:44},()=>'<circle class="sp-d" cx="'+(450+(r()-.5)*(w+190)).toFixed(0)+'" cy="'+(30+r()*190).toFixed(0)+'" r="'+(1+r()*4.5).toFixed(1)+'" style="--d:'+(.1+r()*.7).toFixed(2)+'s"/>').join('')
    +'<text x="450" y="165" text-anchor="middle" class="sp-o" style="font-size:'+fs+'px">'+esc(n)+'</text><text x="450" y="165" text-anchor="middle" class="sp-f" style="font-size:'+fs+'px">'+esc(n)+'</text>'+Array.from({length:Math.max(3,Math.min(7,Math.round(w/95)))},(_,i,k=Math.max(3,Math.min(7,Math.round(w/95))))=>'<rect class="sp-r" x="'+(450-w/2+(i+.25+r()*.5)*w/k).toFixed(0)+'" y="'+(160+r()*10).toFixed(0)+'" width="'+(4+r()*4).toFixed(1)+'" height="'+(24+r()*56).toFixed(0)+'" rx="3" style="--d:'+(.7+r()*.6).toFixed(2)+'s"/>').join('')+'</g></svg>'+(sub?'<p>'+sub+'</p>':'')+'</div>';
}
function mGate(html,mode){
  let g=$('#mgate');if(!g){g=document.createElement('div');g.id='mgate';g.setAttribute('role','dialog');g.setAttribute('aria-modal','true');g.setAttribute('aria-label','Match');document.body.append(g)}
  g.innerHTML='<div class="gt-door">'+gSlats+'<div class="gt-in">'+html+'</div></div><div class="gt-box" aria-hidden="true"><b>C0VE</b></div>';g.dataset.m=mode;g.hidden=false;GT.on=true;GT.mode=mode;g.classList.remove('up','down');void g.offsetWidth;g.classList.add('down');SFX.gate(false);if(mode==='win')setTimeout(()=>SFX.spray(),520);
}
function gateUp(){const g=$('#mgate');if(!GT.on||!g)return;GT.on=false;g.classList.remove('down');g.classList.add('up');SFX.gate(true);setTimeout(()=>{if(!GT.on)g.hidden=true},900);try{frame.contentWindow.focus()}catch(e){}}
const meP=()=>[PR.tag||(ACCT.user&&ACCT.user.uname)||'You',kitIco(PR.av),myLv().L];
function gateIntro(m){
  const me=meP();mGate('<p class="gt-k">'+(m.kind==='comp'?esc(m.name||'Tourney')+(m.rd===1?', the final':m.rd===2?', semifinal':''):'Challenge')+'</p><div class="gt-vs">'+gPaste(me[0],me[1],me[2],'l',m.bo>1?m.sc[0]:null)+'<b class="gt-v" aria-hidden="true">VS</b>'+gPaste(m.vs,avIco(m.av|0),m.lv,'r',m.bo>1?m.sc[1]:null)+'</div><p class="gt-g"><b>'+esc(gTitle(m.g))+'</b>'+(m.bo>1?'<span>Game '+m.gm+' of '+m.bo+'</span>':'')+'</p><p class="gt-w" role="status">Waiting for '+esc(m.vs)+'</p><div class="gt-b"><button class="chip" type="button" data-gtup hidden>Look inside</button><button class="chip" type="button" data-gtquit>Leave</button></div>','intro');
}
/* opens the game and walks into the room. The room was made for these two players, so nobody else can take the seat */
const JOIN_ACT={ch:'joinroom',bp:'joinroom',pp:'joinRoom',pg:'join'};
function enterMatch(m){
  const g=LIVE_G[m.g];if(!g)return;MATCH=m;CH.box=false;CH.open=null;const dl=$('#duelDlg');if(dl)dl.remove();gateIntro(m);const at=Date.now();
  const go=()=>{if(MATCH!==m)return;openGame(m.g);chPaint();callBar();let n=0;
    clearInterval(GT.t);const t=GT.t=setInterval(()=>{n++;if(MATCH!==m||n>220){clearInterval(t);if(MATCH===m)gateUp();return}if(!plGame||plGame.code!==m.g||player.hidden)return;
      let w=null,d=null;try{w=frame.contentWindow;d=frame.contentDocument}catch(e){}if(!d||!d.body||d.readyState==='loading'||n<3)return;
      const rm=window.COVE_PARTY&&COVE_PARTY.room,inRoom=rm&&rm.id===m.code;
      if(!inRoom){if(n%8!==3)return;if(g==='wg'?!w.WG||!w.WG.Online&&!w.WG.Duels:false)return;const b=d.createElement('button');b.type='button';b.hidden=true;b.dataset.code=m.code;if(g==='wg')b.dataset.wgJoin=m.code;else b.dataset.act=JOIN_ACT[g];(d.querySelector('#app')||d.body).append(b);b.click();setTimeout(()=>b.remove(),50);return}
      if(!m.in){m.in=Date.now();const s=$('.gt-w');if(s)s.textContent='You\'re in the room. Setting up'}
      /* the game has started: roll it up (never before the posters have had a moment) */
      if(rm.phase&&rm.phase!=='lobby'&&!m.up){if(Date.now()-at<2600)return;m.up=1;const s=$('.gt-w');if(s)s.textContent='Go';setTimeout(gateUp,250);if(g!=='wg'){clearInterval(t);return}}
      const l=$('[data-gtup]');if(l&&Date.now()-m.in>7000)l.hidden=false;if(m.up&&n%6===0){clearInterval(t);return}
      /* games with a Start or Ready button start on their own here */
      if(n%2)return;const clk=s=>{const b=[...d.querySelectorAll(s)].find(x=>!x.disabled&&x.offsetParent);if(b)b.click();return!!b};
      if(g==='bp'){clk('[data-act="ready"][aria-pressed="false"]')||clk('[data-act="start"]')}else if(g==='pp')clk('[data-act="start"]');else if(g==='wg'){const O=w.WG.Online||w.WG.Duels;if(O&&O.isHost&&O.isHost()&&!O.isActive()&&d.querySelectorAll('[data-wg-seat],.seat').length!==1)try{O.start()}catch(e){}if(O&&O.isActive&&O.isActive()&&!m.up&&Date.now()-at>2600){m.up=1;gateUp()}}
    },500)};
  if(plGame&&!player.hidden){closeGame(true);setTimeout(go,350)}else setTimeout(go,600);
}
/* how a match came out, from the game's own report */
addEventListener('message',e=>{
  const m=e.data;if(!MATCH||!m||m.type!=='cove:result'||!plGame||e.source!==frame.contentWindow||plGame.code!==MATCH.g||MATCH.done)return;
  if(m.mode==='bot'||m.mode==='local'||!window.COVE_PARTY||!COVE_PARTY.room||COVE_PARTY.room.id!==MATCH.code)return;
  const r=m.res==='win'?'w':m.res==='loss'?'l':m.res==='draw'?'d':m.score>=m.max?'w':'l',x=MATCH;x.done=1;x.r=r;if(r!=='d')x.sc=[x.sc[0]+(r==='w'?1:0),x.sc[1]+(r==='l'?1:0)];
  const A=x.kind==='duel'?()=>COVE_ACCT.duel.result(x.id,r,x.code):()=>COVE_ACCT.comp.result(x.id,x.code,r);
  let n=0;const send=()=>A().then(()=>chatTick(2),()=>{if(++n<5)setTimeout(send,2500*n)});send();
  /* a moment to see how it ended, then the gate slams down */
  setTimeout(()=>{if(MATCH!==x)return;gateResult(x)},2600);
});
function gateResult(x){
  const me=meP(),w=x.r==='w'?me[0]:x.r==='l'?x.vs:'Draw',need=Math.floor(x.bo/2)+1,over=x.kind==='duel'&&(x.bo===1||x.sc[0]>=need||x.sc[1]>=need)||x.kind==='comp'&&(x.r!=='d'&&(x.sc[0]>=need||x.sc[1]>=need));
  mGate(sprayed(w,(x.bo>1?'<b>'+x.sc[0]+' - '+x.sc[1]+'</b> ':'')+esc(over?(x.r==='w'?'You beat '+x.vs:x.r==='l'?x.vs+' takes it':'Nobody wins this one'):x.r==='d'?'You\'ll play that one again':(x.r==='w'?'You take game ':x.vs+' takes game ')+x.gm),x.r==='l'?'lost':'')
    +'<p class="gt-w" role="status">'+(over?x.kind==='comp'?x.r==='w'?'Your next match shows up here':'You\'re out. Good run':'':'Next game coming up')+'</p><div class="gt-b">'+(over&&x.kind==='duel'?'<button class="btn sm" type="button" data-gtagain>Run it back</button>':'')+(x.kind==='comp'?'<button class="btn sm" type="button" data-gtbr>See the bracket</button>':'')+'<button class="chip" type="button" data-gtup>Look at the game</button><button class="chip" type="button" data-gtquit>Done</button></div>','win');
  if(over)x.over=1;if(x.nextD){const d=x.nextD;x.nextD=null;gateNext(d)}
}
/* the next game of a series: a short count, then straight in */
function gateNext(d){const x=MATCH;if(!x)return;if(!(GT.on&&GT.mode==='win')){if(x.done){x.nextD=d;if(!GT.on&&x.shown)countNext(matchOf(d))}return}countNext(matchOf(d))}
function countNext(m){x0=MATCH;let n=5;const s=$('.gt-w');clearInterval(GT.c);const f=()=>{if(MATCH!==x0){clearInterval(GT.c);return}if(n<=0){clearInterval(GT.c);enterMatch(m);return}if(s)s.textContent=(m.kind==='comp'&&m.gm===1?'Next match, vs '+m.vs+', in ':'Game '+m.gm+' in ')+n--;AU.tick()};f();GT.c=setInterval(f,1000)}
let x0=null;
function gateOver(d){MATCH.over=1;MATCH.sc=d.sc||MATCH.sc}
document.addEventListener('click',async e=>{
  const q=s=>e.target.closest(s);let b;
  if(q('[data-gtup]')){if(MATCH)MATCH.shown=1;gateUp();return}
  if(q('[data-gtquit]')){clearInterval(GT.c);MATCH=null;gateUp();if(plGame&&!player.hidden)closeGame(true);callBar();return}
  if(q('[data-gtbr]')){const id=MATCH&&MATCH.id;MATCH=null;gateUp();if(plGame&&!player.hidden)closeGame(true);cpTab='now';cpId=id||'';nav('compete');competeIn();return}
  if(b=q('[data-gtagain]')){const x=MATCH;if(!x)return;b.disabled=true;b.textContent='Ringing '+x.vs;try{const d=await duelSendNow(x.uid,x.g,{bo:x.bo,pg:x.pg});CH.known.delete('d:'+d.id+':on');MATCH=null;if(plGame&&!player.hidden)closeGame(true)}catch(y){b.textContent=duelErr(y)}return}
});
setInterval(()=>{if(MATCH&&!GT.on&&(!plGame||player.hidden||plGame.code!==MATCH.g))MATCH=null;callBar();
  /* a tourney match that got its next game while the result is up */
  if(MATCH&&MATCH.kind==='comp'&&MATCH.done&&GT.on){const t=CH.tm.find(x=>x.id===MATCH.id);if(t&&t.code&&t.code!==MATCH.code&&!t.sent&&x0!==MATCH)countNext(matchOfT(t))}},1500);

/* ================= Compete: tourneys, C0VE's own cups, the bracket as a subway map, and the wall of winners ================= */
let CPS=null,cpT=0,cpId='',cpD=null,cpTab='now',cpHost=null,cpF=null,cpHall=null;
const cpOK=()=>!!(chatOK()&&COVE_ACCT.comp);
const TRK=c=>c.track?rcTrack(c.track).name:'';
const inT=ms=>{const s=Math.max(0,Math.round(ms/1000));return s<60?s+'s':s<3600?Math.floor(s/60)+'m '+(s<600?s%60+'s':''):s<172800?Math.floor(s/3600)+'h '+Math.floor(s%3600/60)+'m':Math.floor(s/86400)+' days'};
const cpWhen=c=>{const n=Date.now();return c.st==='up'?'Starts in '+inT(c.start-n):c.st==='live'?(c.fmt==='score'?'Ends in '+inT(c.end-n):'Being played now'):c.st==='off'?(c.why==='few'?'Called off: not enough players showed up':'Called off'):'Finished '+ago(c.start)};
const WINS_G=['CV-007','CV-008','CV-012','CV-015'],WATCH_G=['CV-015'];
const cpRule=c=>c.fmt==='bracket'?'Bracket, '+(c.g==='CV-015'?(PGN[c.pg]||'a new game each match')+', ':'')+(c.bo===3?'best of 3':'one game each round')+', up to '+c.max+' players':WINS_G.includes(c.g)?'Most online wins':c.g==='CV-009'?'Fastest time on '+TRK(c):'Best score';
const cpVal=(c,v)=>c.g==='CV-009'?rcTime(v):num(v)+(WINS_G.includes(c.g)?v===1?' win':' wins':' '+(chOf(c.g)[2]||''));
function tmGot(list){
  list.forEach(t=>{const say1=(k,x)=>{const id='t:'+t.id+':'+k;if(CH.known.has(id))return;CH.known.add(id);if(PR.gotm.includes(id))return;PR.gotm.push(id);PR.gotm=PR.gotm.slice(-80);saveP();toast(x)};
    const left=t.start-Date.now();if(t.st==='up'&&left<300000&&left>0)say1('soon',{i:'crown',p:1,a:t.name+' starts in '+Math.ceil(left/60000)+' min',b:t.fmt==='bracket'?'Stay on C0VE. Your match shows up at the top of the page':gTitle(t.g)});
    if(t.st==='live'&&t.fmt==='score'&&!t.house)say1('go',{i:'crown',p:1,a:t.name+' is live',b:'Runs in '+gTitle(t.g)+' count until it ends'});
    if(t.code&&!(MATCH&&MATCH.id===t.id))say1('m'+t.code,{i:'crown',p:1,a:'Your match is ready',b:'vs '+t.opp+' in '+t.name});
    if(t.st==='done')say1('end',{i:'crown',p:1,r:t.aw?'u':'c',big:0,a:t.aw?(t.pl===1?'You won '+t.name:'You got the award in '+t.name):t.name+' is over',b:t.aw?'The award is on your card'+(t.coins?', plus '+num(t.coins)+' coins':''):t.pl?'You came #'+t.pl+(t.coins?' and got '+num(t.coins)+' coins':''):'You didn\'t get a result in'});
    if(t.st==='done'&&t.aw&&!CH.known.has('aw:'+t.id)){CH.known.add('aw:'+t.id);MEMO.delete('aw|'+myUid());awLoad(myUid()).then(()=>{if(cpTab==='awards'&&!cpId)cpPaint()})}});
  CH.tm=list;callBar();
}
async function cpLoad(force){
  clearTimeout(cpT);if(TAB!=='compete')return;cpT=setTimeout(cpLoad,cpId?8000:25000);if(document.hidden&&!force)return;
  if(!cpOK()){cpPaint();return}
  try{if(cpId){const d=await COVE_ACCT.comp.get(cpId);if(d&&d.id===cpId)cpD=d}else if(cpTab==='wall')cpHall=await COVE_ACCT.comp.hall();else CPS=await COVE_ACCT.comp.list()}catch(e){if(cpId&&/gone/.test(String(e))){cpId='';toast({a:'That tourney is gone'});cpLoad(true);return}CPS=CPS||[];CPS.err=/cove-fn/.test(String(e))?1:0}
  if(!cpF)cpPaint();
}
/* C0VE's own cups are big posters at the top. Nobody signs up: play the game and you're in */
const cpCup=c=>{const g=chGame(c.g),up=c.st==='up',top=c.top||[];return '<li class="cupx'+(c.house==='w'?' party':'')+'" style="--tear:'+tear('cup'+c.id,6,16)+'"><article><div class="cup-a">'+awSvg(Object.assign({t:c.tier===0?0:c.tier},c.aw),'xl')+'</div><div class="cup-t"><h3>'+esc(c.name)+'</h3><p class="cup-g"><span class="cp-g">'+(g?cover(g,true):'')+'</span><span><b>'+esc(gTitle(c.g))+'</b>'+esc(cpRule(c))+'<br><i class="cp-w" data-w="'+esc(c.id)+'">'+esc(cpWhen(c))+'</i></span></p><p class="cup-go">'+(up?'<span>'+(c.house==='w'?'Runs all weekend.':'A new one every day.')+' Play once it starts and you\'re in.</span>':'<button class="btn" type="button" data-play="'+c.g+'"'+(c.g==='CV-009'&&c.track?' data-cuptrack="'+esc(c.track)+'"':'')+'>Play</button><span>No sign-up. Your best counts.</span>')+'</p></div>'
  +'<ol class="cup-l">'+(top.length?top.map((r,i)=>'<li'+(r[0]===myUid()?' class="me"':'')+'><span>'+(i+1)+'</span><button type="button" class="lnk cp-p" data-cpp="'+esc(r[0])+'" data-tag="'+esc(r[1])+'" data-av="'+(r[2]|0)+'"><span class="ap-av" aria-hidden="true">'+avIco(r[2])+'</span>'+esc(r[1])+'</button><b>'+esc(cpVal(c,r[3]))+'</b></li>').join(''):'<li class="none">'+(up?'Nobody yet':'Nobody has played yet. First place is open.')+'</li>')+(c.mr>3?'<li class="me"><span>'+c.mr+'</span><span>You</span><b>'+esc(cpVal(c,c.mv))+'</b></li>':'')+(top.length?'<li class="all"><button class="lnk" type="button" data-cp="'+esc(c.id)+'">All '+c.n+' players</button></li>':'')+'</ol></article></li>'};
const cpPoster=c=>{const g=chGame(c.g);return '<li class="wp cp st-'+c.st+'" style="--tear:'+tear('cp'+c.id,5,9)+';--r:'+((c.start%5)-2)*.35+'deg"><article class="paper"><button type="button" class="cp-b" data-cp="'+esc(c.id)+'"><span class="cp-g">'+(g?cover(g,true):'')+'</span><span class="cp-t"><b>'+esc(c.name)+'</b><span>'+esc(gTitle(c.g))+'. '+esc(cpRule(c))+'</span><span>'+(c.house?'A C0VE cup':'Hosted by '+esc(c.tag)+(c.rk?', #'+c.rk+' in the game':''))+'</span></span><span class="cp-a">'+awSvg(Object.assign({t:c.st==='done'&&c.got>=0?c.got:c.tier},c.aw))+'<small>'+esc(c.aw.n)+'</small></span></button><footer><span class="cp-w" data-w="'+esc(c.id)+'">'+esc(cpWhen(c))+'</span><span>'+c.n+(c.n===1?' player':' players')+(c.pay&&c.st!=='done'?', coins up to '+num(TIER_CAP[c.tier]):'')+'</span>'+(c.st==='done'?(c.awt?'<span class="cp-win">Won by '+esc(c.awt)+'</span>':''):c.me?'<span class="cp-in">You\'re in</span>':c.st==='up'||c.fmt==='score'&&c.st==='live'?'<button class="btn sm" type="button" data-cpj="'+esc(c.id)+'">Join</button>':'')+'</footer></article></li>'};
function cpPaint(){
  const el=$('#cpMain');if(!el||TAB!=='compete')return;
  $$('#cpTabs [data-cpt]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cpt===cpTab&&!cpId));
  if(!ACCT.user||!fameOn()){el.innerHTML=note('Sign in to join tourneys and win awards.','<button class="btn sm" type="button" data-gate>Sign in or create account</button>');return}
  if(CPS&&CPS.err){el.innerHTML=note('Tourneys need the newest C0VE script. Ask the site owner to update it.');return}
  if(cpId){el.innerHTML=cpD&&cpD.id===cpId?cpOne(cpD):note('Loading…');return}
  if(cpTab==='host'){el.innerHTML=cpForm();cpPrev();return}
  if(cpTab==='wall'){el.innerHTML=cpHall?cpWall(cpHall):note('Loading the wall…');return}
  if(cpTab==='awards'){const l=AWS.get(myUid());if(!l){el.innerHTML=note('Loading…');awLoad(myUid()).then(()=>cpTab==='awards'&&!cpId&&cpPaint());return}
    el.innerHTML=l.length?'<p class="cp-hint">Pick up to 3 for your card. The first one also shows next to your name on the boards and in chat.</p><ul class="aws">'+l.map(a=>'<li><button type="button" data-awpin="'+esc(a.id)+'" aria-pressed="'+!!a.pin+'"><span class="aw-w">'+awSvg(a)+'</span><b>'+esc(a.n)+'</b><small>'+TIER4[a.t]+' '+TIER_IS[a.t].toLowerCase()+', '+esc(gTitle(a.g))+'<br>'+esc(a.cn)+'</small><span>'+(a.pin?'On your card':'Put on card')+'</span></button></li>').join('')+'</ul>':note('No awards yet. Win a tourney and its award goes on your card.','<button class="btn sm" type="button" data-cpt="now">See tourneys</button>');return}
  if(!CPS){el.innerHTML=note('Loading tourneys…');return}
  const cups=CPS.filter(c=>c.house&&(c.st==='up'||c.st==='live')).sort((a,b)=>(b.house==='w')-(a.house==='w'));
  const L=cpTab==='done'?CPS.filter(c=>c.st==='done'||c.st==='off'):CPS.filter(c=>!c.house&&(c.st==='up'||c.st==='live')).sort((a,b)=>(b.st==='live')-(a.st==='live')||a.start-b.start);
  el.innerHTML=(cpTab==='now'&&cups.length?'<ul class="cups">'+cups.map(cpCup).join('')+'</ul>':'')+(cpTab==='now'?'<h3 class="cp-sub">Player tourneys</h3>':'')+(L.length?'<ul class="cps">'+L.map(cpPoster).join('')+'</ul>':note(cpTab==='done'?'No finished tourneys yet.':'No player tourneys right now. If you\'re in the top 25 of any game, you can start one.',cpTab==='done'?'':'<button class="btn sm" type="button" data-cpt="host">Host a tourney</button>'));
}

/* the bracket is a subway map: every match is a station, the winner's line carries on, the loser's ends there. The final is the last stop */
const LINES=['#d8362a','#2b62c4','#2f9a4b','#ef7f1a','#8b3fa8','#e9b90c','#1f9aa8','#8a5a34'];
function cpMap(c){
  const me=myUid(),P=u=>c.p[u]||['?',0,0,0,0,0],N=c.br.length,W=218,GX=78,H=74,GY=20,m0=c.br[0].length,TH=Math.max(1,m0)*(H+GY),X=i=>i*(W+GX),Y=(i,j)=>(j+.5)*TH/c.br[i].length,wd=X(N-1)+W+150,ht=TH+44;
  const col=[];c.br.forEach((r,i)=>{col[i]=r.map((m,j)=>i===0?LINES[j%LINES.length]:!m.w?null:m.w===m.a?col[i-1][2*j]:col[i-1][2*j+1])});
  const run=(x1,y1,x2,y2)=>{const d=Math.min(Math.abs(y2-y1),(x2-x1)/2),s=Math.sign(y2-y1),mx=(x1+x2)/2;return'M'+x1+' '+y1+'H'+(mx-d/2)+(d<Math.abs(y2-y1)?'L'+mx+' '+(y1+s*d/2)+'V'+(y2-s*d/2)+'L'+(mx+d/2)+' '+y2:'L'+(mx+d/2)+' '+y2)+'H'+x2};
  let svg='',cards='';
  c.br.forEach((r,i)=>r.forEach((m,j)=>{const y=Y(i,j)+44,x=X(i),done=!!m.w;
    if(i<N-1){const y2=Y(i+1,j>>1)+44+(j%2?13:-13);svg+=done?'<path d="'+run(x+W,y,X(i+1),y2)+'" stroke="'+(col[i][j]||'#888')+'" class="ln"/>':'<path d="'+run(x+W,y,X(i+1),y2)+'" class="ln nx"/>'}
    else svg+=done?'<path d="M'+(x+W)+' '+y+'h54" stroke="'+(col[i][j]||'#888')+'" class="ln"/>':'<path d="M'+(x+W)+' '+y+'h54" class="ln nx"/>';
    const s=(u,k)=>'<div class="'+(m.w?m.w===u?'w':'l':m.dead?'l':'')+'">'+(u?'<button type="button" class="lnk cp-p" data-cpp="'+esc(u)+'"><span class="ap-av" aria-hidden="true">'+avIco(P(u)[1])+'</span>'+esc(P(u)[0])+'</button>':'<span class="cp-tbd">'+(m.bye||i===0?'Empty seat':'Next train')+'</span>')+(u&&c.bo===3?'<b>'+m.s[k]+'</b>':'')+'</div>';
    cards+='<div class="sta'+(m.on?' on':'')+(m.a===me||m.b===me?' me':'')+(done?' done':'')+'" style="left:'+x+'px;top:'+(y-H/2)+'px;width:'+W+'px;height:'+H+'px;--l:'+(i===0?LINES[j%LINES.length]:col[i][j]||'#777')+'">'+s(m.a,0)+s(m.b,1)+(m.on?'<small>'+(m.code?'<button class="btn sm" type="button" data-cpgo="'+esc(m.code)+'">Play</button>':m.wc&&WATCH_G.includes(c.g)?'<button class="chip sm" type="button" data-cpw="'+esc(m.wc)+'">Watch</button>':'<i>Now playing</i>')+'</small>':m.ff&&done?'<small><i>No-show</i></small>':'')+'</div>'}));
  const heads=c.br.map((r,i)=>'<h4 style="left:'+X(i)+'px;width:'+W+'px">'+(i===N-1?'Final':i===N-2?'Semifinals':i===N-3?'Quarterfinals':'Round '+(i+1))+'</h4>').join(''),fy=Y(N-1,0)+44,wn=c.br[N-1][0].w;
  return '<div class="smap" tabindex="0" role="group" aria-label="Bracket"><div style="width:'+wd+'px;height:'+ht+'px"><svg width="'+wd+'" height="'+ht+'" aria-hidden="true">'+svg+'</svg>'+heads+cards+'<div class="last" style="left:'+(X(N-1)+W+46)+'px;top:'+(fy-46)+'px">'+awSvg(Object.assign({t:Math.max(0,c.st==='done'?c.got:c.tier)},c.aw))+'<b>'+(wn?esc(P(wn)[0]):'Last stop')+'</b></div></div></div>';
}
function cpOne(c){
  const g=chGame(c.g),me=myUid(),mine=c.by===me,P=u=>c.p[u]||['?',0,0,0,0,0],who=u=>'<button type="button" class="lnk cp-p" data-cpp="'+esc(u)+'"><span class="ap-av" aria-hidden="true">'+avIco(P(u)[1])+'</span>'+esc(P(u)[0])+'</button>';
  Object.keys(c.p).forEach(u=>{if(!PEOPLE.has(u))PEOPLE.set(u,{uid:u,tag:P(u)[0],av:P(u)[1]})});
  const join=c.st==='done'||c.st==='off'?'':c.house?(c.st==='live'?'<button class="btn" type="button" data-play="'+c.g+'">Play</button>':''):c.me?'<span class="cp-in">You\'re in</span>'+(c.st==='live'&&c.fmt==='score'?'<button class="btn sm" type="button" data-play="'+c.g+'">Play</button>':'')+(c.st==='up'?'<button class="chip sm" type="button" data-cpleave="'+esc(c.id)+'">Leave</button>':''):c.st==='up'||c.fmt==='score'?'<button class="btn" type="button" data-cpj="'+esc(c.id)+'">Join</button>':'<span class="cp-in">Sign-ups are closed</span>';
  const T=c.st==='done'?c.got:c.tier;let body='';
  if(c.br)body=cpMap(c);
  else if(c.fmt==='bracket')body='<h4 class="cp-h4">On the platform</h4><p class="cp-ps">'+(Object.keys(c.p).map(who).join('')||'Nobody yet.')+'</p><p class="cp-hint">The bracket is drawn when it starts, from everyone who signed up and has C0VE open. You have 3 minutes to show up for each match.</p>';
  if(c.fmt==='score'){const L=Object.keys(c.p).sort((a,b)=>{const x=P(a),y=P(b);return (y[3]>0)-(x[3]>0)||(c.g==='CV-009'?x[2]-y[2]:y[2]-x[2])||x[5]-y[5]});body='<ol class="cp-st">'+(L.length?L.map((u,i)=>'<li'+(u===me?' class="me"':'')+'><span>'+(P(u)[3]?i+1:'')+'</span>'+who(u)+'<b>'+(P(u)[3]?esc(cpVal(c,P(u)[2])):'No run yet')+'</b></li>').join(''):'<li>'+(c.house?'Nobody has played yet. First place is open.':'Nobody has joined yet.')+'</li>')+'</ol>'}
  const res=c.st==='done'?(c.awt?sprayed(c.awt,'','still'):'')+'<p class="cp-res">'+(c.awt?(c.win[0]!==c.aww?'<b>'+esc(P(c.win[0])[0])+'</b> came first, but hosts can\'t win their own award, so it went to <b>'+esc(c.awt)+'</b> ('+TIER4[c.got]+')':'<b>'+esc(c.awt)+'</b> won the '+esc((TIER4[c.got]||'').toLowerCase())+' '+esc((TIER_IS[c.got]||'award').toLowerCase()))+(c.got<c.tier?'. It went down from '+TIER4[c.tier]+' because '+c.win.length+' people played':'')+'.':'No award: too few people played.')+(Object.keys(c.coins).length?' Coins: '+c.win.filter(u=>c.coins[u]).map(u=>esc(P(u)[0])+' '+num(c.coins[u])).join(', ')+'.':'')+'</p>':'';
  const rm=c.br&&c.st==='live'?c.br.reduce((n,r)=>n+r.filter(m=>m.on).length,0):0;
  return '<article class="cp1"><button class="chip sm" type="button" data-cpback>All tourneys</button><header><span class="cp-g">'+(g?cover(g,true):'')+'</span><div><h3>'+esc(c.name)+'</h3><p>'+esc(gTitle(c.g))+'. '+esc(cpRule(c))+'.</p><p>'+(c.house?'A C0VE cup. '+(c.house==='w'?'It runs every weekend.':'There\'s a new one every day.'):'Hosted by '+who2(c)+(c.rk?', #'+c.rk+' in the game':''))+'</p><p class="cp-w" data-w="'+esc(c.id)+'">'+esc(cpWhen(c))+(rm>1?', '+rm+' matches':'')+'</p></div><div class="cp-a big">'+awSvg(Object.assign({t:T>=0?T:0},c.aw))+'<b>'+esc(c.aw.n)+'</b><small>'+(TIER4[T]?TIER4[T]+' '+TIER_IS[T].toLowerCase():'No award')+(c.pay?', '+TIER_PER[c.tier]+' coins per player':'')+'</small></div></header><div class="cp-j">'+join+(c.me&&!c.house||mine?'<button class="chip sm" type="button" data-chat="t:'+esc(c.id)+'">Tourney chat</button>':'')+(c.st==='up'&&mine||ACCT.admin&&c.st!=='done'&&c.st!=='off'?'<button class="chip sm" type="button" data-cpoff="'+esc(c.id)+'">Call it off</button>':'')+'</div>'+res+body+'</article>';
}
const who2=c=>{if(!PEOPLE.has(c.by))PEOPLE.set(c.by,{uid:c.by,tag:c.tag,av:c.av});return '<button type="button" class="lnk" data-peek="'+esc(c.by)+'">'+esc(c.tag)+'</button>'};
/* the wall: the newest winner paints over whoever was there. Everyone's awards add up below */
function cpWall(h){
  const spots=[[50,46,1.18,-4],[23,27,.8,-9],[77,29,.78,7],[25,71,.8,5],[75,73,.82,-6],[50,17,.62,3],[50,83,.62,-3],[12,49,.54,-12],[88,51,.54,10],[37,13,.46,-6],[64,90,.46,5],[11,89,.44,8],[90,11,.44,-8],[36,92,.42,3]];
  const L=(h.wall||[]).slice(0,14);
  return '<section class="wallx" aria-label="The wall"><div class="wx">'+(L.length?L.map((w,i)=>{const s=spots[i],d=avDec(w.av||0),a=lumOf(d.c1)<.28?'#efe7d2':d.c1;return '<button type="button" class="wx-n t'+w.t+'" data-cp="'+esc(w.id)+'" style="--x:'+s[0]+'%;--y:'+s[1]+'%;--s:'+(s[2]*Math.min(1,9/Math.max(4,w.tag.length)+.12)).toFixed(2)+';--r:'+s[3]+'deg;--a:'+a+';--b:'+(d.c2===a?'#17120e':d.c2)+';--o:'+(1-i*.045).toFixed(2)+';z-index:'+(20-i)+'" title="'+esc(w.n+', '+gTitle(w.g))+'"><span data-t="'+esc(w.tag)+'">'+esc(w.tag)+'</span><small>'+esc(w.n)+'</small></button>'}).join(''):'<p class="wx-0">Nobody\'s up yet. Win a tourney and your name goes here.</p>')+'</div></section>'
    +'<h3 class="cp-sub">Most decorated</h3>'+(h.top&&h.top.length?'<ol class="hof">'+h.top.map((t,i)=>{if(!PEOPLE.has(t.uid))PEOPLE.set(t.uid,{uid:t.uid,tag:t.tag,av:t.av,x:t.x,aw:t.aw});return '<li'+(t.uid===myUid()?' class="me"':'')+'><span>'+(i+1)+'</span><button type="button" class="lnk cp-p" data-cpp="'+esc(t.uid)+'"><span class="ap-av" aria-hidden="true">'+avIco(t.av)+'</span>'+esc(t.tag)+'</button><span class="hof-n">'+[3,2,1,0].filter(k=>t.n[k]).map(k=>'<i title="'+TIER4[k]+'">'+awSvg({ic:0,c:8,t:k})+t.n[k]+'</i>').join('')+'</span><b>'+num(t.p)+(t.p===1?' point':' points')+'</b></li>'}).join('')+'</ol><p class="cp-hint">A crown is worth 10 points, a manhole cover 6, a bottle cap 3 and a token 1.</p>':note('No awards given out yet.'));
}
/* hosting: your place in a game's all-time board decides the best award you can give. You can always pick a smaller one */
function cpForm(){
  if(!cpHost){COVE_ACCT.comp.host().then(h=>{cpHost=h||{};if(cpTab==='host'&&!cpId)cpPaint()}).catch(()=>{cpHost={}; cpPaint()});return note('Checking your places on the boards…')}
  const gs=Object.keys(cpHost).filter(c=>chGame(c));if(!gs.length){cpHost=null;return note('You host by being good at something. Get into the top 25 of any game\'s board and come back. A higher place lets you give a bigger award.','<a class="btn sm" href="#boards" data-go="boards">See the boards</a>')}
  const d=cpF||(cpF={g:gs.sort((a,b)=>cpHost[b].tier-cpHost[a].tier)[0],fmt:'score',tier:-1,ic:14,c:1,c2:8,p:0,name:'',n:'',when:10,len:60,bo:1,max:16,pay:true});const h=cpHost[d.g];if(d.tier<0||d.tier>h.tier)d.tier=h.tier;
  const br=!!LIVE_G[d.g],sc=d.g!=='CV-011';if(!br)d.fmt='score';if(!sc)d.fmt='bracket';
  const seg=(k,l,v)=>l.map(([x,t,off])=>'<button class="chip sm" type="button" data-cpf="'+k+':'+x+'" aria-pressed="'+(String(v)===String(x))+'"'+(off?' disabled':'')+'>'+t+'</button>').join('');
  return '<form class="cpf" id="cpForm"><section><h3>The tourney</h3><label>Name<input class="search" name="name" maxlength="28" value="'+esc(d.name)+'" placeholder="Friday night floors" required></label><label>Game<select name="g">'+gs.map(c=>'<option value="'+c+'"'+(c===d.g?' selected':'')+'>'+esc(gTitle(c))+(cpHost[c].rk?' (you\'re #'+cpHost[c].rk+')':'')+'</option>').join('')+'</select></label>'
    +(d.g==='CV-009'?'<label>Track<select name="track">'+trackOpts()+'</select></label>':'')
    +'<div class="cpf-r"><span>How it works</span><div>'+seg('fmt',[['score',WINS_G.includes(d.g)?'Most wins':d.g==='CV-009'?'Fastest time':'Best score',!sc],['bracket','Bracket',!br]],d.fmt)+'</div></div>'
    +'<div class="cpf-r"><span>Starts in</span><div>'+seg('when',[[5,'5 min'],[10,'10 min'],[30,'30 min'],[60,'1 hour'],[180,'3 hours'],[1440,'1 day']],d.when)+'</div></div>'
    +(d.fmt==='score'?'<div class="cpf-r"><span>Runs for</span><div>'+seg('len',[[30,'30 min'],[60,'1 hour'],[180,'3 hours'],[1440,'1 day'],[4320,'3 days']],d.len)+'</div></div>':'<div class="cpf-r"><span>Each round</span><div>'+seg('bo',[[1,'1 game'],[3,'Best of 3']],d.bo)+'</div></div>'+(d.g==='CV-015'?'<label>Which game<select name="pg"><option value="">A different one each match</option>'+Object.entries(PGN).map(([k,t])=>'<option value="'+k+'"'+(d.pg===k?' selected':'')+'>'+t+'</option>').join('')+'</select></label>':'')+'<div class="cpf-r"><span>Most players</span><div>'+seg('max',[[4,4],[8,8],[16,16],[32,32]],d.max)+'</div></div>')
    +'<div class="cpf-r"><span>Coins</span><div>'+seg('pay',[['true','Yes'],['false','No']],d.pay)+'<small class="set-note">C0VE pays them, not you: '+TIER_PER[d.tier]+' per player, up to '+num(TIER_CAP[d.tier])+', split between the top 3.</small></div></div>'
    +'</section><section><h3>The award</h3><div class="cpf-p" id="cpPrev"></div><label>Award name<input class="search" name="n" maxlength="20" value="'+esc(d.n)+'" placeholder="Night owl" required></label>'
    +'<div class="cpf-r"><span>Size</span><div class="cpf-t">'+TIER4.map((t,i)=>'<button type="button" data-cpf="tier:'+i+'" aria-pressed="'+(d.tier===i)+'"'+(i>h.tier?' disabled':'')+'>'+awSvg({ic:d.ic,c:d.c,c2:d.c2,p:d.p,t:i})+'<b>'+t+'</b><small>'+(i>h.tier?'For '+TIER_PLACE[i]:'Needs '+TIER_MIN[i]+' players')+'</small></button>').join('')+'</div></div>'
    +awPick(d,'data-cpf')
    +'</section><div class="cpf-go"><p>You can play in your own tourney, but the award and coins go to the best player who isn\'t you. If too few people play, the award drops to a smaller size.</p><button class="btn" type="submit">Post the tourney</button><p class="fr-msg" role="status"></p></div></form>';
}
/* icon, paint and pattern pickers */
const awPick=(d,at)=>'<div class="cpf-r"><span>Icon</span><div class="cpf-i">'+AWI.map((p,i)=>'<button type="button" '+at+'="ic:'+i+'" aria-pressed="'+(d.ic===i)+'" aria-label="'+AW_NAME[i]+'"><svg viewBox="0 0 24 24"><path d="'+p+'" fill="currentColor" fill-rule="evenodd"/></svg></button>').join('')+'</div></div>'
    +'<div class="cpf-r"><span>Paint</span><div class="cpf-c">'+AWC.map((c,i)=>'<button type="button" '+at+'="c:'+i+'" aria-pressed="'+(d.c===i)+'" aria-label="Color '+(i+1)+'" style="background:'+c+'"></button>').join('')+'</div></div>'
    +'<div class="cpf-r"><span>Pattern</span><div class="cpf-pt">'+PATS.map((p,i)=>'<button type="button" '+at+'="p:'+i+'" aria-pressed="'+(d.p===i)+'">'+awSvg({ic:d.ic,c:d.c,c2:d.c2,p:i,t:0})+'<small>'+p+'</small></button>').join('')+'</div></div>'
    +(d.p?'<div class="cpf-r"><span>Second paint</span><div class="cpf-c">'+AWC.map((c,i)=>'<button type="button" '+at+'="c2:'+i+'" aria-pressed="'+(d.c2===i)+'" aria-label="Second color '+(i+1)+'" style="background:'+c+'"></button>').join('')+'</div></div>':'');
function cpPrev(){const e=$('#cpPrev'),d=cpF;if(e&&d)e.innerHTML=awSvg({ic:d.ic,c:d.c,c2:d.c2,p:d.p,t:d.tier,n:d.n},'xl')+'<b>'+esc(d.n||'Your award')+'</b><small>'+TIER4[d.tier]+' '+TIER_IS[d.tier].toLowerCase()+'</small>'}
const cpErr=e=>{const c=String(e&&e.message||e);return /cove-name/.test(c)?'Pick different names. They need at least 3 letters and have to be clean.':/onelive/.test(c)?'You already have one going. Wait for it to finish.':/week3/.test(c)?'You can host 3 tourneys a week.':/norank/.test(c)?'You need to be in the top 25 of that game.':/full/.test(c)?'It\'s full.':/started/.test(c)?'It already started.':/gone/.test(c)?'That tourney is over.':/muted|banned/.test(c)?'You can\'t do that right now.':'That didn\'t work. Try again.'};
/* open a game and watch someone else's match in it */
function watchMatch(g,code){
  openGame(g);let n=0;const t=setInterval(()=>{n++;if(!plGame||plGame.code!==g||player.hidden||n>60){clearInterval(t);return}let d=null;try{d=frame.contentDocument}catch(e){}if(!d||!d.body||d.readyState==='loading'||n<4||!d.querySelector('[data-act]'))return;clearInterval(t);const b=d.createElement('button');b.type='button';b.hidden=true;b.dataset.code=code;b.dataset.act='watch';(d.querySelector('#app')||d.body).append(b);b.click();setTimeout(()=>b.remove(),50)},500);
}
document.addEventListener('input',e=>{const f=e.target.closest&&e.target.closest('#cpForm');if(!f||!cpF)return;const n=e.target.name;if(n==='name'||n==='n'){cpF[n]=e.target.value;cpPrev()}});
document.addEventListener('change',e=>{const f=e.target.closest&&e.target.closest('#cpForm');if(!f||!cpF)return;if(e.target.name==='g'){cpF.g=e.target.value;cpF.tier=-1;cpPaint()}if(e.target.name==='track')cpF.track=e.target.value;if(e.target.name==='pg')cpF.pg=e.target.value});
document.addEventListener('submit',async e=>{if(e.target.id!=='cpForm')return;e.preventDefault();const d=cpF,b=e.target.querySelector('[type=submit]'),m=e.target.querySelector('.fr-msg'),tr=e.target.elements.track;b.disabled=true;
  try{const id=await COVE_ACCT.comp.make({g:d.g,name:d.name,fmt:d.fmt,tier:d.tier,aw:{n:d.n,ic:d.ic,c:d.c,c2:d.c2,p:d.p},start:Date.now()+d.when*60000,len:d.len,bo:d.bo,max:d.max,pay:d.pay,pg:d.pg||'',track:tr?tr.value:''});cpF=null;cpTab='now';cpId=id;cpD=null;AU.ping&&AU.ping();toast({i:'crown',p:1,a:'Your tourney is up',b:'It\'s on the Compete tab and in the live feed'});cpPaint();cpLoad(true);scrollTo(0,0)}catch(x){m.textContent=cpErr(x);b.disabled=false}});
document.addEventListener('click',async e=>{
  const q=s=>e.target.closest(s);let b;
  if(b=q('[data-cpt]')){cpTab=b.dataset.cpt;cpId='';if(cpTab!=='host')cpF=null;else cpHost=null;if(cpTab==='awards'){MEMO.delete('aw|'+myUid());AWS.delete(myUid())}AU.tick();cpPaint();cpLoad(true);return}
  if(b=q('[data-cpf]')){const[k,v]=b.dataset.cpf.split(':');if(cpF){cpF[k]=k==='fmt'?v:k==='pay'?v==='true':+v;AU.tick();const y=scrollY;cpPaint();scrollTo(0,y)}return}
  if(b=q('[data-cpj]')){b.disabled=true;try{await COVE_ACCT.comp.join(b.dataset.cpj,true);AU.tick();toast({a:'You\'re in',b:'C0VE tells you when it starts'});chatTick();await cpLoad(true)}catch(x){toast({a:cpErr(x)});b.disabled=false}return}
  if(b=q('[data-cpleave]')){b.disabled=true;try{await COVE_ACCT.comp.join(b.dataset.cpleave,false)}catch(x){toast({a:cpErr(x)})}cpLoad(true);return}
  if(b=q('[data-cpoff]')){if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Sure? Tap again';return}try{await COVE_ACCT.comp.cancel(b.dataset.cpoff)}catch(x){toast({a:cpErr(x)})}cpId='';cpLoad(true);return}
  if(b=q('[data-cpgo]')){const t=CH.tm.find(x=>x.id===cpId&&x.code===b.dataset.cpgo);const N=cpD.br.length,i=cpD.br.findIndex(r=>r.some(m=>m.code===b.dataset.cpgo)),m=i<0?null:cpD.br[i].find(m=>m.code===b.dataset.cpgo),u=m&&(m.a===myUid()?m.b:m.a),q=u&&cpD.p[u]||['Your opponent',0],sc=m?(m.a===myUid()?m.s:[m.s[1],m.s[0]]):[0,0];enterMatch(t?matchOfT(t):{kind:'comp',id:cpId,g:cpD.g,code:b.dataset.cpgo,vs:q[0],uid:u,av:q[1],bo:cpD.bo||1,sc,gm:1+sc[0]+sc[1],name:cpD.name,rd:N-i});return}
  if(b=q('[data-cpw]')){watchMatch(cpD.g,b.dataset.cpw);return}
  if(b=q('[data-cpp]')){const u=b.dataset.cpp;if(!PEOPLE.has(u))PEOPLE.set(u,{uid:u,tag:b.dataset.tag||b.textContent,av:+b.dataset.av||0});peek(u,b);return}
  if(b=q('[data-cpopen]')){cpId=b.dataset.cpopen;cpD=null;cpTab='now';CH.box=false;CH.open=null;if(TAB!=='compete')nav('compete');cpPaint();cpLoad(true);return}
  if(b=q('[data-cp]')){cpId=b.dataset.cp;cpD=null;AU.tick();cpPaint();cpLoad(true);scrollTo(0,0);return}
  if(q('[data-cpback]')){cpId='';cpPaint();cpLoad(true);return}
  if(b=q('[data-awpin]')){const l=AWS.get(myUid())||[],a=l.find(x=>x.id===b.dataset.awpin);if(!a)return;let p=l.filter(x=>x.pin).map(x=>x.id);p=a.pin?p.filter(x=>x!==a.id):p.concat(a.id);if(p.length>3){toast({a:'3 is the most',b:'Take one off your card first'});return}try{const r=await COVE_ACCT.comp.pin(p);AWS.set(myUid(),r);MEMO.delete('aw|'+myUid());AU.tick();cpPaint()}catch(x){}return}
});

/* ================= admins: reported messages ================= */
async function repLoad(){
  const el=$('#repOut');if(!el||!ACCT.admin||!COVE_ACCT.chat)return;let l=[];try{l=await COVE_ACCT.chat.reports()}catch(e){el.innerHTML='<p>Couldn\'t load reports.</p>';return}
  const at=k=>k==='all'?'Public chat':k==='city'?'C0VE City':k.startsWith('p-')?'Pod chat':k.startsWith('t-')?'Tourney chat':'Private chat';
  el.innerHTML=l.length?'<ul class="reps">'+l.map(r=>'<li><p><b>'+esc(r.tag)+'</b>: '+esc(r.s||'(something they shared)')+'</p><small>'+at(r.k)+', '+ago(r.mt)+'. Reported by @'+esc(r.by)+(r.n>1?' and '+(r.n-1)+' more':'')+'</small><div>'+(r.k==='city'?[['It\'s fine','ok:1'],['1 hour timeout','ok:1:60'],['1 day timeout','ok:1:1440']]:[['It\'s fine','undo:1'],['Take down','del:1'],['Take down, 1 hour timeout','del:1:60'],['Take down, 1 day timeout','del:1:1440']]).map(([t,a])=>'<button class="chip sm" type="button" data-rep="'+a+'" data-k="'+esc(r.k)+'" data-i="'+r.i+'" data-u="'+esc(r.u)+'">'+t+'</button>').join('')+'</div></li>').join('')+'</ul>':'<p>No reports waiting.</p>';
}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-rep]');if(b&&b.dataset.k){const[a,,m]=b.dataset.rep.split(':');b.disabled=true;try{await COVE_ACCT.chat.mod({k:b.dataset.k,i:+b.dataset.i,u:b.dataset.u,[a]:1,mins:+m||0})}catch(x){}repLoad();return}if(e.target.closest('[data-repload]'))repLoad()});

/* ================= starting up ================= */
function socialIn(){if(!CH.open&&innerWidth>900)CH.open='all';CH.box=false;chPaint();chatTick()}
function competeIn(){cpLoad(true);cpPaint()}
function cpGoTab(){chBadge();if(TAB!=='social'&&!CH.box)CH.open=null;const b=$('#chatBox');if(b&&TAB==='social'){CH.box=false;b.hidden=true}}
addEventListener('cove:auth',()=>{Object.assign(CH,{open:null,c:{},ix:{},pod:null,duels:[],tm:[],first:true,out:0,re:null,tray:0,share:''});CPS=null;cpHost=null;cpF=null;cpHall=null;AWS.clear();setTimeout(()=>{chatTick();if(ACCT.user)awLoad(myUid());chPaint();if(TAB==='social')socialIn();if(TAB==='compete')competeIn()},2200);chBadge()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)chatTick()});
setInterval(()=>{if(TAB==='compete'&&!document.hidden)$$('#cpMain [data-w]').forEach(w=>{const c=(CPS||[]).concat(cpD||[]).find(x=>x.id===w.dataset.w);if(c){const t=cpWhen(c);if(w.textContent!==t)w.textContent=t}})},1000);

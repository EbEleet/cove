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

/* ================= places =================
   The sky behind Social and Compete follows your clock. Every chat has a spot of its own (the roof for everyone, a stoop for two, the
   basement for a pod, a platform for a tourney) and the people in it stand around there as their cubes. */
const skyNow=()=>{const d=new Date(),h=d.getHours()+d.getMinutes()/60,w=[10,11,0,1].includes(d.getMonth()),a=w?7:6,z=w?16.8:19.6;return h<a-1||h>z+1.4?'nt':h<a+.9?'dn':h>z-1.5?'gd':'dy'};
function skyline(seed,W,H,lo,hi,lit){
  let x=-10,i=0,p='M-10 '+H,l='';const r=()=>(hashStr(seed+':'+i++)%997)/997,f=n=>Math.round(n);
  while(x<W+10){const bw=f(28+r()*54),y=f(H-lo-r()*(hi-lo)),t=r();p+='V'+y;if(t<.2)p+='h6v-7h3v-12l8-7 8 7v12h3v7';else if(t<.36)p+='h'+f(bw/2)+'v-17h2v17';else if(t<.55)p+='h5v-7h'+f(bw/3)+'v7';p+='H'+(x+bw);
    for(let c=x+6;c<x+bw-7;c+=9)for(let q=y+9;q<H-6;q+=13)if(r()<lit)l+='M'+c+' '+q+'h4v6h-4z';x+=bw}
  return[p+'V'+H+'z',l];
}
let SKYH='';
function skyPut(){
  if(!SKYH){const a=skyline('far',1600,230,60,170,.16),b=skyline('near',1600,230,24,104,.24);SKYH='<i class="orb"></i><svg viewBox="0 0 1600 230" preserveAspectRatio="xMidYMax slice"><path class="sk-f" d="'+a[0]+'"/><path class="sk-l" d="'+a[1]+'" opacity=".5"/><path class="sk-n" d="'+b[0]+'"/><path class="sk-l" d="'+b[1]+'"/></svg>'}
  $$('.sky').forEach(e=>{if(!e.firstChild)e.innerHTML=SKYH;const c='sky k-'+skyNow();if(e.className!==c)e.className=c});
}
const bulbs=(x0,x1,y,n)=>{const w=(x1-x0)/n;let s='',b='';for(let i=0;i<n;i++){const x=x0+i*w;s+='M'+x+' '+y+'q'+w/2+' 22 '+w+' 0';for(let k=1;k<4;k++){const q=k/4;b+='<circle cx="'+(x+q*w).toFixed(0)+'" cy="'+(y+44*q*(1-q)+4).toFixed(0)+'" r="3.4"/>'}}return'<path d="'+s+'" fill="none" stroke="#17120e" stroke-width="1.6"/><g class="blb">'+b+'</g>'};
const SCN=(()=>{const v=(k,a)=>'<svg class="scn-v" viewBox="0 0 1200 130" preserveAspectRatio="x'+(k==='roof'?'Max':'Mid')+'YMax slice" aria-hidden="true">'+a+'</svg>',br='M0 104H1200M0 113H1200M0 122H1200'+Array.from({length:40},(_,i)=>'M'+(i*30+8)+' 95v9M'+(i*30+23)+' 104v9M'+(i*30+8)+' 113v9M'+(i*30+23)+' 122v9').join('');return{
  roof:v('roof','<g fill="#221d18"><path d="M1112 24l32-20 32 20v5h-64z"/><path d="M1116 31h56v34h-56z"/><path d="M1121 65l-6 25h5l6-25zM1161 65l6 25h5l-6-25zM1140 65h5v25h-5z"/><path d="M958 44h74v46h-74z"/><path d="M952 38h86v7h-86z"/></g><path d="M978 54h30v36h-30z" fill="#6e4a2a"/><circle cx="1002" cy="74" r="2.500" fill="#e2b13c"/><path d="M880 90V62m-9-6q9 13 20 4" stroke="#221d18" stroke-width="4" fill="none"/>'+bulbs(300,1120,8,6)+'<path d="M0 94h1200v36H0z" fill="#6b392d"/><path d="'+br+'" stroke="rgba(0,0,0,.22)" stroke-width="1.500"/><path d="M0 86h1200v9H0z" fill="#b9ab8d"/><path d="M0 95h1200v3H0z" fill="rgba(0,0,0,.35)"/>'),
  stoop:v('stoop','<path d="M0 0h1200v130H0z" fill="#7d4f3c"/><path d="M0 30H1200M0 60H1200M0 90H1200M90 0v30M330 0v30M870 0v30M1110 0v30M210 30v30M990 30v30M90 60v30M330 60v30M870 60v30M1110 60v30" stroke="rgba(40,14,8,.4)" stroke-width="2"/><g fill="#efe4cd"><path d="M226 14h64v60h-64zM910 14h64v60h-64z"/></g><path d="M232 20h52v48h-52zM916 20h52v48h-52z" fill="#f3b95d"/><path d="M218 74h80v7h-80zM902 74h80v7h-80z" fill="#a36f58"/><path d="M400 90h400v40H400z" fill="#9b6850"/><path d="M380 104h440v26H380z" fill="#a9755c"/><path d="M356 118h488v12H356z" fill="#b8846a"/><path d="M400 90h400v4H400zM380 104h440v4H380zM356 118h488v4H356z" fill="#d3a58a"/><path d="M392 44v60M808 44v60M372 58v60M828 58v60" stroke="#17120e" stroke-width="4"/><path d="M386 44h-20v16M814 44h20v16" stroke="#17120e" stroke-width="5" fill="none"/>'),
  base:v('base','<path d="M0 0h1200v130H0z" fill="#3b3e3f"/><path d="M0 44H1200M0 88H1200M150 0v44M450 0v44M750 0v44M1050 0v44M300 44v44M600 44v44M900 44v44" stroke="rgba(0,0,0,.3)" stroke-width="2"/><path d="M0 12h1200M860 12v80" stroke="#8a5a34" stroke-width="9"/><path d="M0 24h1200" stroke="#6d7478" stroke-width="5"/><path d="M600 0v22" stroke="#17120e" stroke-width="2"/><circle class="blb" cx="600" cy="28" r="8"/><path d="M0 112h1200v18H0z" fill="#25211c"/><path d="M300 72q0-14 14-14h572q14 0 14 14v46H300z" fill="#4f3a6b"/><path d="M280 82q0-10 11-10t11 10v36h-22zM898 82q0-10 11-10t11 10v36h-22z" fill="#64498a"/><path d="M302 92h596v20H302z" fill="#64498a"/><path d="M500 92v20M700 92v20" stroke="#3b2a52" stroke-width="3"/><g transform="translate(958 80)"><path d="M0 0h64v34H0z" fill="#17120e"/><circle cx="16" cy="18" r="10" fill="#8f897b"/><circle cx="48" cy="18" r="10" fill="#8f897b"/><path d="M8 0q24-18 48 0" stroke="#17120e" stroke-width="4" fill="none"/></g>'),
  plat:v('plat','<path d="M0 0h1200v130H0z" fill="#dcd6c4"/><path d="M0 20H1200M0 40H1200M0 60H1200M0 80H1200'+Array.from({length:24},(_,i)=>'M'+(i*50)+' 0v20M'+(i*50+25)+' 20v20M'+(i*50)+' 40v20M'+(i*50+25)+' 60v20').join('')+'" stroke="#b9b29c" stroke-width="2"/><path d="M0 26h1200v13H0z" fill="#2b62c4"/><path d="M0 26h1200M0 39h1200" stroke="#e9b90c" stroke-width="3"/><g fill="#2f5a45"><path d="M330 0h26v92h-26zM846 0h26v92h-26z"/><path d="M322 84h42v8h-42zM838 84h42v8h-42z"/></g><path d="M0 90h1200v12H0z" fill="#8f8a7d"/><path d="M0 102h1200v9H0z" fill="#e9b90c"/><path d="M0 111h1200v19H0z" fill="#1b1916"/><path d="M0 125h1200" stroke="#6d7478" stroke-width="3"/>')}})();
const spotOf=k=>k==='all'?'roof':k==='pod'?'base':k.startsWith('t:')?'plat':'stoop';
/* who's standing there. Everyone's order stays put while the chat is open, so nobody jumps around */
function scnWho(k){
  const me=myUid(),mine1={uid:me,tag:PR.tag||ACCT.user.uname,on:1},t=k.startsWith('t:')?(cpD&&cpD.id===k.slice(2)?cpD:(CPS||[]).find(c=>c.id===k.slice(2))):null;
  if(isDM(k)){const p=PEOPLE.get(k)||{};return[mine1,{uid:k,tag:p.tag||'Friend',av:p.av,on:onOf(k)||p.on}]}
  let L=k==='pod'?(SOC&&SOC.pod?SOC.pod.m.map(x=>({uid:x.uid,tag:x.tag,av:x.av,on:onOf(x.uid)||isOnF(x.uid)})):[]):t?(t.p?Object.entries(t.p).map(([u,x])=>({uid:u,tag:x[0],av:x[1],on:onOf(u)})):(t.pv||[]).map(x=>({uid:x[0],tag:x[1],av:x[2],on:onOf(x[0])}))):(ONL?ONL.list.map(x=>({uid:x.uid,tag:x.tag,av:x.av,on:1})):[]);
  L=L.filter(x=>!isBl(x.uid));if(k==='all'&&!L.some(x=>x.uid===me))L.unshift(mine1);
  if(CH.ordK!==k){CH.ordK=k;const r=[...new Set(cOf(k).m.slice(-30).reverse().map(m=>m.u))];CH.ord=L.map(x=>x.uid).sort((a,b)=>(b===me)-(a===me)||((r.indexOf(a)+99)%99)-((r.indexOf(b)+99)%99))}
  L.forEach(x=>{if(!CH.ord.includes(x.uid))CH.ord.push(x.uid)});return L.sort((a,b)=>CH.ord.indexOf(a.uid)-CH.ord.indexOf(b.uid));
}
const isOnF=u=>!!(SOC&&SOC.friends.some(f=>f.uid===u&&f.on));
const cuHTML=(x,cls)=>'<li class="cu'+(x.on?'':' off')+(cls?' '+cls:'')+'" data-cu="'+esc(x.uid)+'"><button type="button" data-peek="'+esc(x.uid)+'" aria-label="'+esc(x.tag)+(x.on?'':', offline')+'"><span class="ap-av" aria-hidden="true">'+avOf(x.uid,x.av)+'</span><b aria-hidden="true">'+esc(x.tag)+'</b></button></li>';
function scnPaint(){
  if(!CH.open||!ACCT.user)return;const k=CH.open;
  $$('.scn-p').forEach(u=>{const all=scnWho(k),n=Math.max(2,Math.floor((u.clientWidth||500)/(isDM(k)?1:50))),L=all.slice(0,n);
    L.forEach(x=>{if(!PEOPLE.has(x.uid))PEOPLE.set(x.uid,{uid:x.uid,tag:x.tag,av:x.av})});
    let h;if(isDM(k)){const r=DMH.get(k);h=cuHTML(L[0],'l')+'<li class="scb"><b>'+(r?r[0]:0)+'</b><i>to</i><b>'+(r?r[1]:0)+'</b><small>'+(r&&r[0]+r[1]?esc(r[2]):'No games yet')+'</small></li>'+(L[1]?cuHTML(L[1],'r'):'')}
    else h=L.map(x=>cuHTML(x)).join('')+(all.length>L.length?'<li class="cu-m">+'+(all.length-L.length)+'</li>':'');
    if(u.dataset.h!==h){u.dataset.h=h;u.innerHTML=h}});
}
/* what someone just said pops up over their cube */
function scnSay(uid,t){$$('.cu[data-cu="'+uid+'"]').forEach(c=>{const o=c.querySelector('.cu-s');if(o)o.remove();c.classList.remove('hop');void c.offsetWidth;c.classList.add('hop');const i=document.createElement('i');i.className='cu-s';i.textContent=t.length>30?t.slice(0,29)+'…':t;c.append(i);const L=c.parentNode.getBoundingClientRect(),b=c.getBoundingClientRect();if(b.left-L.left<70)i.classList.add('le');else if(L.right-b.right<70)i.classList.add('ri');setTimeout(()=>i.remove(),5200)})}
/* you against one friend: [your wins, theirs, the games] */
const DMH=new Map();
async function dmhLoad(uid){if(!COVE_ACCT.duel)return;try{const r=await memo('h2h|'+uid,30e3,()=>COVE_ACCT.duel.h2h(uid)),g=Object.entries(r||{}).sort((a,b)=>b[1][0]+b[1][1]-a[1][0]-a[1][1]);let w=0,l=0;g.forEach(([,v])=>{w+=v[0];l+=v[1]});DMH.set(uid,[w,l,g.slice(0,2).map(([c,v])=>gTitle(c)+' '+v[0]+'-'+v[1]).join(', ')]);scnPaint()}catch(e){}}

/* ================= down to play: for 45 minutes everyone can see you want a game, and anybody may challenge you ================= */
const DN=()=>{try{const d=JSON.parse(store.get('cove-down')||'null');return d&&d.till>Date.now()&&d.u===myUid()?d:null}catch(e){return null}};
const dnName=g=>g==='any'?'anything':gTitle(g);
const dnTag=p=>p&&p.dn&&!mine(p.uid)?'<em class="dn-t">'+(p.dn==='any'?'Down to play':'Down for '+esc(dnName(p.dn)))+'</em>':'';
function dnPaint(){
  const el=$('#dnBox');if(!el)return;if(!chatOK()){el.innerHTML='';return}if(el.contains(document.activeElement)&&document.activeElement.tagName==='SELECT')return;const d=DN(),left=d?Math.max(1,Math.ceil((d.till-Date.now())/60000)):0;
  const h=d?'<p><b>You\'re down for '+esc(dnName(d.g))+'</b><small>Everyone can see it for '+left+' more min</small></p><button class="chip sm" type="button" data-dnoff>Stop</button>':'<label for="dnSel">Down to play?</label><select id="dnSel"><option value="">Not right now</option><option value="any">Yes, anything</option>'+Object.keys(LIVE_G).filter(chGame).map(c=>'<option value="'+c+'">Yes, '+esc(gTitle(c))+'</option>').join('')+'</select>';
  if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h;el.classList.toggle('on',!!d)}
}
async function dnSet(g){try{const r=await COVE_ACCT.social.down(g);store.set('cove-down',r&&r.g?JSON.stringify({g:r.g,till:Date.now()+r.left*1000,u:myUid()}):'');AU.tick();MEMO.delete('onl');if(r&&r.g)toast({a:'You\'re down for '+dnName(r.g),b:'Anyone can challenge you for the next 45 minutes'})}catch(e){toast({a:/cove-fn|not a function/.test(String(e))?'This needs the newest C0VE script':'That didn\'t work. Try again'})}const el=$('#dnBox');if(el)el.dataset.h='';if(document.activeElement&&document.activeElement.id==='dnSel')document.activeElement.blur();dnPaint()}
document.addEventListener('change',e=>{if(e.target.id==='dnSel')dnSet(e.target.value)});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-dnoff],[data-dnp]');if(!b)return;if(!b.dataset.dnp){dnSet('');return}const[u,g]=b.dataset.dnp.split('|');if(g==='any'){duelDlg(u);return}b.disabled=true;try{await duelSendNow(u,g,{bo:1})}catch(x){toast({a:duelErr(x,u)})}b.disabled=false});

/* ================= chat =================
   CH.open is the chat on screen: 'all' (everyone), a friend's id, 'pod' or 't:<tourney>'. One small request carries everything new. */
const CH={open:null,box:false,c:{},ix:{},an:0,pod:null,duels:[],tm:[],out:0,busy:0,t:0,seen:+store.get('cove-chat-all')||0,first:true,known:new Set(),err:'',draft:{},re:null,ty:0,tray:0,share:'',nf:0,ord:[],ordK:'',feed:[]};
const cOf=k=>CH.c[k]||(CH.c[k]={m:[],n:-1,d:0,e:0});
const chatOK=()=>!!(ACCT.user&&fameOn()&&window.COVE_ACCT&&COVE_ACCT.chat);
/* a game covers the page under it, so a chat there isn't being read (the little window sits on top of the game) */
const inGame=()=>!!(plGame&&!player.hidden);
const chatOn=()=>CH.open&&(CH.box||!inGame()&&(TAB==='social'||TAB==='compete'&&!!$('#cpChat')))&&!document.hidden;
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
    else if(c){const had=cOf(c.k).n;chMerge(cOf(c.k),c);if(had>=0&&CH.open===c.k)(c.m||[]).forEach(m=>{if(m.i>had&&m.u!==uid)scnSay(m.u,m.s||(m.k&&m.k.k==='stk'?'':'Look at this'))});if(c.k==='all'&&quick)chFeed();if(c.k==='all'&&CH.open==='all'){CH.seen=c.n;store.set('cove-chat-all',String(c.n))}}
    if(r.an!=null)CH.an=r.an;CH.pod=r.pod||null;if(CH.open==='pod'&&CH.pod&&quick)store.set('cove-chat-pod',CH.pod.name+'|'+CH.pod.n);
    const was=CH.ix;CH.ix=r.ix||{};CH.out=r.out||0;
    /* a friend wrote while their chat isn't on screen */
    if(!CH.first)Object.entries(CH.ix).forEach(([u,x])=>{const o=was[u];if(x.by!==uid&&x.i>x.r&&(!o||x.i>o.i)&&!(CH.open===u&&chatOn())&&isFriend(u)){const p=PEOPLE.get(u)||{};toast({i:'tag',p:1,a:(p.tag||'A friend')+' sent you a message',b:x.s});SFX.knock()}});
    duelsGot(r.ch||[]);tmGot(r.tm||[]);CH.first=false;
    if(c)chPaintMsgs();chPaintList();scnPaint();chBadge();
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
/* where the new messages start: everything after the last one you'd seen */
const nfOf=k=>k==='all'?CH.seen:k==='pod'?podSeen():isDM(k)?(CH.ix[k]||{}).r||0:0;
/* puts the little window away; on the Social tab the chat you had open there comes back */
function chShut(){CH.box=false;CH.open=TAB==='social'?CH.keep||null:null;CH.keep=null;chPaint()}
function openChat(k){if(!chatOK()){showGate();return}CH.nf=nfOf(k);CH.open=k;CH.err='';CH.re=null;CH.tray=0;CH.share='';if(TAB!=='social')CH.box=true;chPaint();chatTick();setTimeout(()=>{const i=$('.ch-in:not([hidden]) input');if(i&&innerWidth>700)i.focus();if(TAB==='social'&&innerWidth<=900){const m=$('#chMain');if(m)m.scrollIntoView({block:'start'})}},50)}
/* the same chat is drawn on the Social tab and in the little window */
const chMounts=()=>[TAB==='social'?$('#chMain'):null,TAB==='compete'&&!CH.box?$('#cpChat'):null,CH.box?$('#chatBox'):null].filter(Boolean);
function chPaint(){const cc=$('#cpChat');if(cc)cc.style.visibility=CH.box?'hidden':'';
  const bx=$('#chatBox');if(bx)bx.hidden=!CH.box;
  document.body.classList.toggle('ch-has',!!CH.open);
  if(CH.box&&bx)bx.innerHTML='<header class="cb-h">'+(CH.open?'<button class="cb-b" type="button" data-chback aria-label="All chats">&lsaquo;</button>':'')+'<b>'+(CH.open?esc(cName(CH.open)):'Chats')+'</b><button class="cb-b" type="button" data-chfull title="Open the Social tab" aria-label="Open the Social tab"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 3H3v5M12 17h5v-5M3 3l6 6m8 8-6-6" fill="none" stroke="currentColor" stroke-width="2.200"/></svg></button><button class="cb-b" type="button" data-chx2 aria-label="Close chat">&times;</button></header><div class="cb-body"></div>';
  chPaintList();
  chMounts().forEach(el=>{const b=el.id==='chatBox'?el.querySelector('.cb-body'):el;if(!b)return;if(!CH.open){if(el.id==='chMain')b.innerHTML=ACCT.user?'<div class="ch-empty"><p>Pick a window to talk to someone.</p></div>':'<header class="scn s-roof">'+SCN.roof+'</header><div class="ch-empty so-out"><h3>Get on the roof</h3><p>With a free account you can chat, add friends, call people out for a 1v1 and start a pod with your crew.</p><button class="btn" type="button" data-gate>Sign in or create account</button></div>';return}b.innerHTML=chHTML(el.id==='chatBox')});
  if(CH.open&&isDM(CH.open)&&ACCT.user)dmhLoad(CH.open);if(CH.open==='all')chFeed();
  scnPaint();chPaintMsgs(true);chBadge();
}
const CHAT_I='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4.500h18v12H11l-5 4v-4H3z" fill="currentColor"/></svg>',POD_I='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7zm8 1a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM2 19c0-4 3-6.500 6-6.500s6 2.500 6 6.500zm13.500 0c0-2.300-.8-4.300-2-5.700 3.800-1.600 8.500.700 8.500 5.700z" fill="currentColor"/></svg>',CUP_I='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+AWI[1]+'" fill="currentColor"/></svg>';
function chHTML(mini){
  const k=CH.open,dm=isDM(k),p=dm?PEOPLE.get(k)||{}:{},on=dm&&(onOf(k)||isOnF(k)),at=on&&atOf(k),spot=spotOf(k);
  const rules=store.get('cove-chat-rules')!=='1',last=dm&&CH.duels.find(d=>d.st==='done'&&d.o.uid===k);
  const sub=dm?(at?at.g==='CITY'?'In C0VE City':'Playing '+esc(gTitle(at.g)):on?'Online now':'Offline'):k==='all'?'The whole site can read this':k==='pod'?'Only your pod':'Everyone in this tourney';
  const acts=(dm?'<button class="btn sm" type="button" data-duel="'+esc(k)+'">Challenge</button>'+(last?'<button class="chip sm" type="button" data-dagain="'+esc(last.id)+'">Run it back: '+esc(dT(last))+'</button>':'')+joinBtn(Object.assign({uid:k},p)).replace('btn sm pk-join','chip sm'):k==='all'?'<button class="chip sm" type="button" data-shm="open">Who wants a 1v1?</button>':k.startsWith('t:')&&TAB!=='compete'?'<button class="chip sm" type="button" data-cpopen="'+esc(k.slice(2))+'">See the tourney</button>':'');
  return (mini?(dm?'<div class="ch-act"><button class="chip sm" type="button" data-duel="'+esc(k)+'">Challenge '+esc(p.tag||'them')+'</button>'+joinBtn(Object.assign({uid:k},p)).replace('btn sm pk-join','chip sm')+'<button class="chip sm" type="button" data-peek="'+esc(k)+'">Card</button></div>':'')
      :'<header class="scn s-'+spot+'">'+SCN[spot]+'<div class="scn-h"><h3>'+esc(cName(k))+'</h3><small>'+(dm?dot(on):'')+sub+'</small></div><div class="scn-a">'+acts+'<button class="chip sm ch-back" type="button" data-chback>All chats</button></div><ul class="scn-p" aria-label="Who\'s here"></ul></header>')
    +'<div class="ch-pin" hidden></div><div class="ch-box"><ol class="ch-m" aria-live="polite" aria-label="Messages"></ol><button class="ch-dn" type="button" data-chdn hidden>New messages</button></div><p class="ch-ty" hidden></p>'
    +(rules?'<div class="ch-rules"><b>Before you chat</b><p>Be decent. Don\'t share your real name, number, address, socials or links. Messages are filtered and kept for 7 days. Anyone can report a message, and admins read the reports.</p><button class="btn sm" type="button" data-chrules>Got it</button></div>':'')
    +'<p class="ch-err" role="status">'+esc(CH.err)+'</p><div class="ch-share" hidden></div><div class="ch-reb" hidden></div><ul class="ch-men" hidden></ul><form class="ch-in" data-chf'+(rules?' hidden':'')+'><button class="ch-plus" type="button" data-chplus aria-label="Share something" aria-expanded="false">+</button><button class="ch-plus ch-stb" type="button" data-shm="stk" aria-label="Send a sticker">'+rxs(3)+'</button><input maxlength="200" autocomplete="off" placeholder="'+(k==='all'?'Say something to everyone':'Message '+esc(cName(k)))+'" aria-label="Message" value="'+esc(CH.draft[k]||'')+'"><button class="btn sm" type="submit">Send</button></form>';
}
/* what's happening on C0VE runs through the public chat as announcements */
async function chFeed(){if(!ACCT.user||!COVE_ACCT.feed)return;try{const f=await memo('feed',60e3,()=>COVE_ACCT.feed());const n=JSON.stringify(f).length;CH.feed=feedTidy(f).filter(x=>feedLine(x)&&x.k!=='flag');if(CH.feedN!==n){CH.feedN=n;chPaintMsgs()}}catch(e){}}
const chDay=t=>{const d=new Date(t),n=new Date(),y=new Date(n-864e5);return d.toDateString()===n.toDateString()?'Today':d.toDateString()===y.toDateString()?'Yesterday':d.toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'})};
const chWhen=t=>{const d=new Date(t),n=new Date();return (d.toDateString()===n.toDateString()?'':d.toLocaleDateString('en-US',{weekday:'short'})+' ')+d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})};
/* @names stand out, and a message that says yours is marked */
const chText=s=>esc(s).replace(/(^|\s)@([\w.-]{2,17})/g,'$1<b class="ch-at">@$2</b>');
const atMe=s=>{const n=ACCT.user&&ACCT.user.uname;return !!(n&&String(s).toLowerCase().split(/[^\w@.-]+/).includes('@'+n.toLowerCase()))};
/* something shared in a message: a room, a score, an award, a tourney, an open 1v1 or the city */
function chCard(m){
  const k=m.k,my=m.u===myUid();if(k.k==='stk')return '<span class="ch-stk" style="--r:'+((m.i*7%19)-9)+'deg" role="img" aria-label="'+esc((RXST[k.n]||['A'])[0])+' sticker">'+rxs(k.n)+'</span>';const box=(a,b,c,btn)=>'<div class="ck"><span class="ck-i">'+a+'</span><span class="ck-t"><b>'+b+'</b><small>'+c+'</small></span>'+btn+'</div>';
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
  const list=c.m.filter(m=>!isBl(m.u));let last=null,lastMine=0,day='',nw=0;list.forEach(m=>{if(m.u===me&&!m.wait)lastMine=m.i});
  const from=list.length?list[0].t:0,ev=k==='all'?CH.feed.filter(x=>x.t>=from).slice(0,list.length?14:6).map(x=>({ev:x,t:x.t})):[];
  /* people come first: announcements in a row become one line, the newest, with how many more there were. A new tourney keeps its own */
  const flow=list.concat(ev).sort((a,b)=>(a.wait?1:0)-(b.wait?1:0)||a.t-b.t).reduce((o,m)=>{const l=o[o.length-1];if(m.ev&&m.ev.k!=='comp'&&l&&l.ev&&l.ev.k!=='comp'){m.more=(l.more||0)+1;o[o.length-1]=m}else o.push(m);return o},[]);
  const quiet=k==='all'&&c.n>=0&&!list.length;
  const h=flow.length?flow.map(m=>{let pre='';const dd=chDay(m.t);if(dd!==day){day=dd;pre='<li class="ch-day"><span>'+dd+'</span></li>';last=null}
    if(m.ev){last=null;const[t,ic]=feedLine(m.ev);return pre+'<li class="ch-ev"><span aria-hidden="true">'+ico(ic)+'</span><p>'+t+'</p>'+(m.ev.k==='comp'&&m.ev.id?'<button class="lnk" type="button" data-cpopen="'+esc(m.ev.id)+'">See it</button>':m.more?'<a class="lnk" href="#online" data-go="online">'+m.more+' more</a>':'')+'</li>'}
    if(!nw&&CH.nf>0&&m.i>CH.nf&&m.u!==me&&!m.wait){nw=1;pre+='<li class="ch-new"><span>New</span></li>';last=null}
    const same=last&&last.u===m.u&&m.t-last.t<240000&&!m.re;last=m;const my=m.u===me,p=PEOPLE.get(m.u)||{};
    if(!dm&&!PEOPLE.has(m.u)&&!my)PEOPLE.set(m.u,{uid:m.u,tag:m.g,av:m.av,x:m.x||'',adm:m.adm,aw:m.aw});
    const rx=m.rx?Object.keys(m.rx):[],stk=m.k&&m.k.k==='stk',av=m.av!=null?m.av:p.av;
    return pre+'<li data-mi="'+m.i+'" class="'+(my?'my':'')+(same?' same':'')+(m.wait?' wait':'')+(!my&&atMe(m.s)?' men':'')+(CH.tray===m.i?' tray':'')+'"'+(my?'':' style="--k:'+avDec(av||0).c1+'"')+'>'+(my||same?'':'<button class="ch-av" type="button" data-peek="'+esc(m.u)+'" aria-label="'+esc(m.g||p.tag||'Player')+'"><span class="ap-av" aria-hidden="true">'+avIco(av)+'</span></button>')
      +(same?'':'<div class="ch-n">'+(my?'':'<b class="ns-'+xDec(m.x||p.x).ns+'">'+esc(m.g||p.tag||'?')+'</b>'+(dm?'':awTiny(m.aw)+admB({adm:m.adm},1)))+'<time>'+chWhen(m.t)+'</time></div>')
      +(m.re?'<div class="ch-q"><b>'+esc(m.re.u===me?'You':m.re.g||'')+'</b> '+esc(m.re.s)+'</div>':'')
      +'<div class="ch-b">'+(m.k?chCard(m):'')+(m.s&&!stk?'<span class="ch-tx">'+chText(m.s)+'</span>':'')+(m.wait?'':'<button class="ch-mo" type="button" data-chmore="'+m.i+'" aria-label="Stickers, reply and more" aria-expanded="'+(CH.tray===m.i)+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v10l-6 6H4zM14 20v-6h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button>')+'</div>'
      +(rx.length?'<div class="ch-rx">'+rx.map(q=>'<button type="button" data-chrx="'+m.i+':'+q+'" aria-pressed="'+!!m.rx[q][1]+'" title="'+(RXST[q]||[''])[0]+'" style="--r:'+(((m.i*7+q*13)%17)-8)+'deg">'+rxs(+q)+(m.rx[q][0]>1?'<i>'+m.rx[q][0]+'</i>':'')+'</button>').join('')+'</div>':'')
      +(CH.tray===m.i?trayHTML(m,my):'')+(dm&&my&&m.i===lastMine&&c.sr>=m.i?'<small class="ch-seen">Seen</small>':'')+'</li>'}).join('')+(quiet?'<li class="ch-none">Nobody\'s said anything yet. Say hi.</li>':'')
    :'<li class="ch-none">'+(c.n<0?'Loading…':k==='all'?'Nobody\'s said anything yet. Say hi.':dm?'Nothing yet. Say something, or call them out.':'No messages yet.')+'</li>';
  $$('.ch-m').forEach(o=>{if(o.dataset.h===h&&!jump)return;const end=o.scrollHeight-o.scrollTop-o.clientHeight<90,more=o.dataset.n&&+o.dataset.n<c.n;o.dataset.h=h;o.dataset.n=c.n;o.innerHTML=h;const dn=o.parentNode.querySelector('.ch-dn');if(end||jump===true){o.scrollTop=o.scrollHeight;if(dn)dn.hidden=true}else if(more&&dn)dn.hidden=false});
  $$('.ch-err').forEach(e=>{e.textContent=CH.err||(CH.out?'You can chat again in '+CH.out+' minute'+(CH.out===1?'':'s')+'.':'')});
  $$('.ch-ty').forEach(e=>{e.hidden=!c.ty;if(c.ty&&!e.firstChild)e.innerHTML='<i></i><i></i><i></i><span>'+esc(cName(k))+' is typing</span>'});
  $$('.ch-pin').forEach(e=>{e.hidden=!c.pin;if(c.pin)e.innerHTML='<b>'+esc(c.pin.g)+'</b> '+chText(c.pin.s)+(ACCT.admin?'<button class="lnk" type="button" data-chpin="'+c.pin.i+':0">Unpin</button>':'')});
  $$('.ch-reb').forEach(e=>{e.hidden=!CH.re;if(CH.re)e.innerHTML='<span>Replying to <b>'+esc(CH.re.u===me?'yourself':CH.re.g||(PEOPLE.get(CH.re.u)||{}).tag||'')+'</b>: '+esc((CH.re.s||'').slice(0,60))+'</span><button type="button" data-chre="0" aria-label="Don\'t reply">&times;</button>'});
}
/* type @ and the first letters of a name: up to 5 people to pick from */
function menList(inp){
  const el=inp.form.parentNode.querySelector('.ch-men');if(!el)return;const m=/(?:^|\s)@([\w.-]{0,16})$/.exec(inp.value.slice(0,inp.selectionStart));
  if(!m||isDM(CH.open)){el.hidden=true;return}const q=m[1].toLowerCase(),L=scnWho(CH.open).concat(cOf(CH.open).m.map(x=>({uid:x.u,tag:x.g,av:x.av})).reverse()),seen=new Set([myUid()]),o=[];
  for(const x of L){if(seen.has(x.uid)||o.length>4)continue;seen.add(x.uid);const n=(PEOPLE.get(x.uid)||{}).uname||String(x.tag||'').replace(/\s+/g,'');if(n&&(n.toLowerCase().startsWith(q)||String(x.tag).toLowerCase().startsWith(q)))o.push([n,x])}
  el.hidden=!o.length;el.innerHTML=o.map(([n,x])=>'<li><button type="button" data-chmen="'+esc(n)+'"><span class="ap-av" aria-hidden="true">'+avOf(x.uid,x.av)+'</span>'+esc(x.tag)+'</button></li>').join('');
}
/* under a message: the sticker sheet, reply, and report or block (admins can take it down) */
const trayHTML=(m,my)=>'<div class="ch-tr"><div class="ch-tr-s">'+RXST.map((s,i)=>'<button type="button" data-chrx="'+m.i+':'+i+'" aria-label="'+s[0]+' sticker">'+rxs(i)+'</button>').join('')+'</div><div class="ch-tr-b"><button type="button" data-chre="'+m.i+'">Reply</button>'+(my?'':'<button type="button" data-chrep="'+m.i+'">Report</button><button type="button" data-block="'+esc(m.u)+'">Block '+esc(m.g||(PEOPLE.get(m.u)||{}).tag||'them')+'</button>')
  +(ACCT.admin?(isDM(CH.open)?'':'<button type="button" data-chpin="'+m.i+':1">Pin it</button>')+'<button type="button" data-chdel="'+m.i+'">Take it down</button>'+(my?'':'<button type="button" data-chdel="'+m.i+'" data-mins="60">Down + 1 hour timeout</button><button type="button" data-chdel="'+m.i+'" data-mins="1440">Down + 1 day timeout</button>'):'')+'</div></div>';
/* the + button: things to share. The server checks each one, so nobody can post a score they didn't get */
/* the sticker sheet by the message box: one tap sends it */
const h0=el=>el.forEach(e=>{e.hidden=false;e.innerHTML='<div class="stk-s">'+RXST.map((s,i)=>'<button type="button" data-sh="stk:'+i+'" aria-label="Send the '+esc(s[0])+' sticker">'+rxs(i)+'</button>').join('')+'</div>'});
const myRoom=()=>{const r=window.COVE_PARTY&&COVE_PARTY.room;return r&&r.id&&MPCODE[r.g]&&plGame&&!player.hidden&&!MATCH?r:null};
function chShare(){
  const k=CH.open,el=$$('.ch-share'),r=myRoom();$$('.ch-m').forEach(m=>{if(m.scrollHeight-m.scrollTop-m.clientHeight<60)setTimeout(()=>m.scrollTop=m.scrollHeight)});$$('[data-chplus]').forEach(b=>b.setAttribute('aria-expanded',!!CH.share));if(!CH.share){el.forEach(e=>{e.hidden=true;e.innerHTML=''});return}
  if(CH.share==='stk'){h0(el);return}
  const mineB=(PEOPLE.get(myUid())||{}).places||[],aw=AWS.get(myUid())||[];let h='';
  if(CH.share==='top')h=(r?'<button type="button" data-sh="inv">Invite to your '+esc(gTitle(MPCODE[r.g]))+' room</button>':'')+(k==='all'?'<button type="button" data-shm="open">Who wants a 1v1?</button>':'')+(CITY_LOB?'<button type="button" data-sh="city">Meet up in C0VE City</button>':'')+'<button type="button" data-shm="best">A score of yours</button><button type="button" data-shm="aw">An award of yours</button>'+(k==='all'||k==='pod'?'<button type="button" data-shm="comp">A tourney</button>':'');
  else if(CH.share==='best')h=mineB.length?mineB.slice(0,8).map(b=>'<button type="button" data-sh="best:'+b.c+'">'+esc(gTitle(b.c))+': '+num(b.v)+'</button>').join(''):'<p>Get on a game\'s board first, then you can share it.</p>';
  else if(CH.share==='aw')h=aw.length?aw.slice(0,8).map(a=>'<button type="button" class="sh-aw" data-sh="aw:'+esc(a.id)+'">'+awSvg(a)+esc(a.n)+'</button>').join(''):'<p>No awards yet. Win a tourney.</p>';
  else if(CH.share==='open')h=Object.keys(LIVE_G).filter(chGame).map(c=>'<button type="button" data-sh="open:'+c+'">'+esc(gTitle(c))+'</button>').join('');
  else if(CH.share==='comp'){const l=(CPS||[]).filter(c=>c.st==='up'||c.st==='live');h=l.length?l.slice(0,8).map(c=>'<button type="button" data-sh="comp:'+esc(c.id)+'">'+esc(c.name)+'</button>').join(''):CPS?'<p>Nothing on right now.</p>':'<p>Loading…</p>';if(!CPS)COVE_ACCT.comp.list().then(x=>{CPS=x;if(CH.share==='comp')chShare()}).catch(()=>{})}
  el.forEach(e=>{e.hidden=false;e.innerHTML=h});
}
async function shareIt(v){
  const i=v.indexOf(':'),k=i<0?v:v.slice(0,i),x=i<0?'':v.slice(i+1),to=CH.open;if(!to){chPaint();return}CH.share='';chShare();CH.err='';
  try{
    if(k==='open'){const d=await COVE_ACCT.duel.send('*',x,{bo:1});CH.duels.unshift(d);toast({a:'It\'s up in the chat',b:'The game opens as soon as someone takes it'});chatTick();return}
    const m=await COVE_ACCT.chat.send(to,'',k==='inv'?{k,code:myRoom().id}:k==='best'?{k,g:x}:k==='stk'?{k,n:+x}:k==='city'?{k,l:CITY_LOB}:{k,id:x});const c=cOf(to);if(!c.m.some(q=>q.i===m.i))c.m.push(m);k==='stk'?SFX.slap():AU.tick();
  }catch(e){CH.err=/gone/.test(String(e))?'That isn\'t open anymore.':/nobest/.test(String(e))?'You\'re not on that board yet.':/already/.test(String(e))?'You already have a 1v1 going.':k==='stk'&&/chat-empty|cove-chat-|cove-msg/.test(String(e))?'Stickers need the newest C0VE script.':chErr(e)}chPaintMsgs(true);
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
  bldPaint();const h=CH.box&&!CH.open?chListHTML():'';
  if(CH.box&&!CH.open){const b=$('#chatBox .cb-body');if(b&&!(b.contains(document.activeElement)&&document.activeElement.tagName==='INPUT'))b.innerHTML='<div class="cb-list">'+h+(ACCT.user?'<form class="fr-add" data-fform><input class="search" name="u" maxlength="17" placeholder="Add by username" aria-label="Add a friend by username" autocomplete="off" spellcheck="false"><button class="chip sm" type="submit">Add</button></form><p class="fr-msg" role="status"></p>':'')+'</div>'}
}
const chErr=e=>{const c=String(e&&e.message||e),m=/timeout:(\d+)/.exec(c),w=/word:(\d+)/.exec(c);
  return m?'You can chat again in '+m[1]+' minute'+(m[1]==='1'?'':'s')+'.':w?'That isn\'t okay here, so it wasn\'t sent.'+(+w[1]?' You can chat again in '+(+w[1]>=60?Math.round(w[1]/60)+' hour'+(w[1]>=120?'s':''):w[1]+' minutes')+'.':' Next time you\'ll get a timeout.'):/chat-word/.test(c)?'Try that again without the swearing.':/chat-link/.test(c)?'Links can\'t be sent here.':/chat-info/.test(c)?'Keep numbers, addresses, emails and social accounts to yourself. That wasn\'t sent.'
    :/chat-care/.test(c)?'That wasn\'t sent, but it matters. If you\'re having a hard time, talk to someone you trust, or call or text 988 any time (US). It\'s free.':/chat-long/.test(c)?'That\'s too long. 200 characters is the most.':/toofast/.test(c)?'Slow down a little.':/repeat/.test(c)?'You just said that.':/muted/.test(c)?'An admin turned off your chat.':/nodm/.test(c)?'They aren\'t taking messages.':/notfriend/.test(c)?'You can only message friends.':/cove-fn/.test(c)?'Chat needs the newest C0VE script. Ask the site owner to update it.':'That didn\'t send. Try again.'};
let chSending=false;
document.addEventListener('submit',async e=>{
  const f=e.target.closest&&e.target.closest('[data-chf]');if(!f)return;e.preventDefault();const i=f.querySelector('input'),s=i.value.trim(),k=CH.open;if(!k){chPaint();return}if(!s||chSending||!chatOK())return;chSending=true;$$('.ch-men').forEach(x=>x.hidden=true);
  const c=cOf(k),re=CH.re,tmp={i:1e9+Date.now()%1e6,t:Date.now(),u:myUid(),s,wait:1,av:PR.av,re:re?{u:re.u,g:re.g,s:re.s||''}:undefined};c.m.push(tmp);i.value='';CH.draft[k]='';CH.err='';CH.re=null;CH.ty=0;CH.share='';chShare();chPaintMsgs(true);
  try{const m=await COVE_ACCT.chat.send(k,s,null,re?re.i:0);c.m=c.m.filter(x=>x!==tmp);if(!c.m.some(x=>x.i===m.i))c.m.push(m);if(k==='all')CH.seen=Math.max(CH.seen,m.i);CH.nf=0;scnSay(myUid(),s);AU.tick()}
  catch(x){c.m=c.m.filter(y=>y!==tmp);CH.err=chErr(x);if(!i.value&&!/word/.test(String(x)))i.value=s}
  chSending=false;chPaintMsgs(true);
});
document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('[data-chf]')&&CH.open){CH.draft[CH.open]=e.target.value;CH.ty=e.target.value?Date.now():0;menList(e.target)}});
const socSave=async o=>{try{const s=await COVE_ACCT.chat.set(o);if(SOC)SOC.set=s;return true}catch(e){toast({a:'Couldn\'t save that',b:'Try again in a moment'});return false}};
document.addEventListener('click',async e=>{
  const q=s=>e.target.closest(s);let b;
  if(b=q('[data-chat]')){AU.tick();openChat(b.dataset.chat);return}
  if(q('#chatBtn')||q('#plChat')){AU.tick();if(CH.box)chShut();else{CH.keep=TAB==='social'?CH.open:null;CH.box=true;CH.open=null;chPaint()}chatTick();return}
  if(q('[data-chx2]')){chShut();cpBack();return}
  if(q('[data-chback]')){CH.open=null;chPaint();return}
  if(b=q('[data-chdn]')){const o=b.parentNode.querySelector('.ch-m');o.scrollTop=o.scrollHeight;b.hidden=true;return}
  if(b=q('[data-chmen]')){const i=b.closest('.so-c,.cb-body').querySelector('.ch-in input'),at=i.selectionStart,a=i.value.slice(0,at).replace(/@[\w.-]*$/,'@'+b.dataset.chmen+' ');i.value=a+i.value.slice(at);CH.draft[CH.open]=i.value;b.closest('.ch-men').hidden=true;i.focus();i.setSelectionRange(a.length,a.length);return}
  if(q('[data-chfull]')){const o=CH.open;CH.box=false;if(plGame&&!player.hidden){toast({a:'Close the game first'});CH.box=true;return}nav('social');CH.open=o;chPaint();return}
  if(q('[data-chrules]')){store.set('cove-chat-rules','1');chPaint();return}
  if(b=q('[data-chmore]')){const i=+b.dataset.chmore;CH.tray=CH.tray===i?0:i;chPaintMsgs();const li=$('.ch-m li.tray');if(li)li.scrollIntoView({block:'nearest'});return}
  if(b=q('[data-chrx]')){const[i,n]=b.dataset.chrx.split(':').map(Number),k=CH.open,c=cOf(k),m=c.m.find(x=>x.i===i);if(!m)return;SFX.slap();CH.tray=0;m.rx=Object.assign({},m.rx);const o=m.rx[n]||[0,0],on=!o[1];m.rx[n]=[o[0]+(on?1:-1),on?1:0];if(m.rx[n][0]<1)delete m.rx[n];chPaintMsgs();
    try{const r=await COVE_ACCT.chat.react(k,i,n);const j=c.m.findIndex(x=>x.i===i);if(r&&j>=0)c.m[j]=r}catch(x){CH.err=chErr(x)}chPaintMsgs();return}
  if(b=q('[data-chre]')){const i=+b.dataset.chre;CH.re=i?cOf(CH.open).m.find(x=>x.i===i)||null:null;CH.tray=0;chPaintMsgs();const n=$('.ch-in input');if(i&&n)n.focus();return}
  if(q('[data-chplus]')){CH.share=CH.share?'':'top';if(CH.share&&!AWS.has(myUid()))awLoad(myUid());if(CH.share)wantMyBest();chShare();return}
  if(b=q('[data-shm]')){CH.share=CH.share===b.dataset.shm?'':b.dataset.shm;chShare();return}
  if(b=q('[data-sh]')){shareIt(b.dataset.sh);return}
  if(b=q('[data-chrep]')){try{await COVE_ACCT.chat.report(CH.open,+b.dataset.chrep);CH.err='Reported. An admin will look at it.'}catch(x){CH.err='That report didn\'t send. Try again.'}CH.tray=0;chPaintMsgs();return}
  if((b=q('[data-chdel]'))||(b=q('[data-chpin]'))){try{const o={k:chFile(CH.open)};if(b.dataset.chpin){const[i,p]=b.dataset.chpin.split(':');o.i=+i;o.pin=+p;cOf(CH.open).pin=null}else{o.i=+b.dataset.chdel;o.del=1;o.mins=+b.dataset.mins||0}await COVE_ACCT.chat.mod(o);const c=cOf(CH.open);c.n=-1;c.d=-1;chatTick()}catch(x){}CH.tray=0;return}
  if(b=q('[data-block]')){const u=b.dataset.block;if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Block for sure? Tap again';return}if(await socSave({block:u})){toast({a:'Blocked',b:'You won\'t see their messages. Unblock them in Profile settings.'});if(CH.open===u)CH.open=null;CH.tray=0;unpeek();await socLoad(true);chPaint()}return}
  if(b=q('[data-unblock]')){await socSave({unblock:b.dataset.unblock});renderSocSet();return}
  if(b=q('[data-sset]')){const[k,v]=b.dataset.sset.split(':');await socSave({[k]:k==='ch'?v:+v});renderSocSet();return}
});
/* the chat's name on the server */
const chFile=k=>k==='all'?'all':k==='pod'?'p-'+((SOC&&SOC.pod&&SOC.pod.id)||''):k.startsWith('t:')?'t-'+k.slice(2):[myUid(),k].sort().join('~');
/* Tab picks the first name from the @ list */
document.addEventListener('keydown',e=>{const f=e.key==='Tab'&&!e.shiftKey&&e.target.closest&&e.target.closest('[data-chf]'),b=f&&f.parentNode.querySelector('.ch-men:not([hidden]) [data-chmen]');if(b&&e.target.tagName==='INPUT'){e.preventDefault();b.click()}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&CH.box&&$('#peek').hidden&&!$('#duelDlg')){chShut();cpBack()}});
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

/* ================= the building: every friend is a window, and a window is their chat =================
   Lit = online, a flickering TV = in a game, dark = off. Signs up top lead to the group chats, requests wait at the door, and the
   buzzer adds people. */
function bldPaint(){
  const el=$('#blW');if(!el||TAB!=='social')return;const user=!!ACCT.user;$('#bldg').classList.toggle('shut',!user);
  const sgn=(k,cls,ic,name,sub,n)=>'<li><button type="button" class="bl-c '+cls+(CH.open===k?' sel':'')+(n?' un':'')+'" data-chat="'+esc(k)+'"><span aria-hidden="true">'+ic+'</span><b>'+name+'</b><small>'+sub+'</small>'+(n?'<i class="tab-n">'+(n===true?'!':n)+'</i>':'')+'</button></li>';
  const ch=user?sgn('all','c-all',CHAT_I,'Everyone','The roof',CH.an>CH.seen&&CH.open!=='all'?true:0)+(CH.pod?sgn('pod','c-pod',POD_I,esc(CH.pod.name),'The basement',podNew()):'<li><button type="button" class="bl-c c-no" data-gopods><span aria-hidden="true">'+POD_I+'</span><b>Start a pod</b><small>Your own crew chat</small></button></li>')
    +CH.tm.filter(t=>t.st!=='done'&&!t.house).slice(0,2).map(t=>sgn('t:'+t.id,'c-cup',CUP_I,esc(t.name),'The platform',0)).join(''):'';
  const c0=$('#blCh');if(c0.dataset.h!==ch){c0.dataset.h=ch;c0.innerHTML=ch}
  const fr=(user&&SOC?SOC.friends:[]).slice().sort((a,b)=>b.on-a.on||b.xp-a.xp),h=[];
  fr.forEach((p,n)=>{const at=p.on&&(atOf(p.uid)||(p.at?{g:p.at.split('|')[0]}:null)),g=at&&gTitle(at.g)?at.g:'',city=g==='CITY',un=dmUnread(p.uid),du=duelsIn().some(d=>d.o.uid===p.uid),st=!p.on?'off':city?'out':g?'tv':'lit';
    h.push('<li><button type="button" class="wn '+st+(n%5===1?' ac':'')+(n%7===3?' pl':'')+(CH.open===p.uid?' sel':'')+'" data-chat="'+esc(p.uid)+'" aria-label="'+esc(p.tag+', '+(!p.on?'offline':city?'in C0VE City':g?'playing '+gTitle(g):'online')+(p.dn?', down for '+dnName(p.dn):'')+(un?', '+un+' new messages':'')+(du?', challenged you':''))+'"><span class="wn-g" aria-hidden="true">'+(p.on?(st==='tv'?'<i class="tvl"></i><span class="tvs">'+cover(chGame(g),true)+'</span>':'')+(city?'<em>Out in the city</em>':'<span class="wn-a">'+avIco(p.av)+'</span>'):'<i class="bld"></i>')+(p.dn&&p.on?'<em class="wn-d">Down</em>':'')+(un?'<b class="wn-n">'+(un>9?'9+':un)+'</b>':'')+(du?'<b class="wn-p">'+PHONE+'</b>':'')+'</span><span class="wn-t"><b>'+esc(p.tag)+'</b><small>'+(!p.on?'Lights off':p.dn?esc(p.dn==='any'?'For anything':'For '+gTitle(p.dn)):city?'C0VE City':g?esc(gTitle(g)):'Home')+'</small></span></button></li>')});
  const w=el.clientWidth||300,cols=Math.max(3,Math.floor(w/100)),rows=innerWidth>900?Math.floor((el.parentNode.clientHeight-c0.offsetHeight-20)/118):1,need=Math.max(cols*rows,Math.ceil((fr.length+(fr.length?0:1))/cols)*cols)-fr.length;
  el.style.setProperty('--c',cols);for(let i=0;i<need;i++)h.push('<li><span class="wn vac'+(i%4===1?' bd':'')+'"><span class="wn-g" aria-hidden="true"><i class="bld"></i></span><span class="wn-t"><small>Vacant</small></span></span></li>');
  const s=h.join('');if(el.dataset.h!==s){el.dataset.h=s;el.innerHTML=s}
  const d=$('#blDoor'),rq=user&&SOC?SOC.incoming:[],n=fr.filter(p=>p.on).length,du=user?duelRows():'';
  const dh=du+(rq.length?rq.slice(0,3).map(p=>'<div class="bl-rq"><span class="ap-av" aria-hidden="true">'+avIco(p.av)+'</span><p><b>'+esc(p.tag)+'</b><small>Wants in</small></p><button class="btn sm" type="button" data-facc="'+esc(p.uid)+'">Let in</button><button class="chip sm" type="button" data-fdrop="'+esc(p.uid)+'" aria-label="Don\'t let '+esc(p.tag)+' in">No</button></div>').join(''):'')+'<p class="bl-n">'+(!user?'':fr.length?n+' of '+fr.length+' home':'Nobody lives here yet. Buzz someone in.')+(user&&SOC&&SOC.outgoing.length?'<small>Waiting on '+SOC.outgoing.slice(0,3).map(p=>esc(p.tag)+' <button class="lnk" type="button" data-fdrop="'+esc(p.uid)+'">cancel</button>').join(', ')+'</small>':'')+'</p>';
  if(d.dataset.h!==dh){d.dataset.h=dh;d.innerHTML=dh}
}
addEventListener('resize',()=>{if(TAB==='social'){bldPaint();scnPaint()}});
document.addEventListener('click',e=>{if(e.target.closest('[data-gopods]')){const p=$('#pods');p.scrollIntoView({behavior:'smooth',block:'start'});setTimeout(()=>{const i=p.querySelector('[data-pcreate] [name=n]');if(i)i.focus({preventScroll:true})},500)}});

/* ================= challenges: a 1v1 in any game =================
   Party games open a room for the two of you, one game or a best of 3 or 5. Score games are a duel: your first finished run after
   accepting counts. */
const LIVE_G={'CV-011':'ch','CV-014':'bb','CV-013':'wg','CV-015':'pg','CV-018':'gn','CV-008':'bp','CV-007':'pp'},SCORE_G=['CV-001','CV-005','CV-006','CV-010'];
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
  const L=CH.duels.filter(d=>d.st!=='no'&&d.st!=='done');if(!L.length)return'';   /* finished ones: 'Run it back' in that friend's chat */
  return '<ul class="cl-d">'+L.slice(0,6).map(d=>'<li><span class="pl-g">'+(chGame(d.g)?cover(chGame(d.g),true):'')+'</span><span class="cl-t"><b>'+esc(d.st==='open'?'Open 1v1':d.o.tag)+'</b><small>'+esc(dT(d))+(d.k==='race'?', '+esc(rcTrack(d.tr).name):d.bo>1&&!(d.st==='sent'&&d.me==='b')?', best of '+d.bo:'')+'. '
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
const duelErr=(e,u)=>{const c=String(e&&e.message||e);return /nochal/.test(c)?u&&!isFriend(u)?'They only take challenges from friends. Add them first.':'They aren\'t taking challenges right now.':/already/.test(c)?'You already have one going.':/toofast/.test(c)?'You have a lot of challenges out. Finish one first.':/cove-name/.test(c)?'Try a different message.':/muted|timeout/.test(c)?'You can\'t send challenges right now.':/cove-fn/.test(c)?'Challenges need the newest C0VE script. Ask the site owner to update it.':/gone/.test(c)?'Someone got there first, or it\'s gone.':'That didn\'t work. Try again.'};
async function duelSendNow(to,g,o){const d=await COVE_ACCT.duel.send(to,g,o);CH.duels.unshift(d);AU.ping&&AU.ping();toast({a:'Ringing '+d.o.tag,b:d.k==='live'?'The gate opens as soon as they pick up':gTitle(g)+', best first run wins'});chPaintList();chatTick();return d}
document.addEventListener('input',e=>{if(DD&&e.target.name==='note'&&e.target.closest('#ddGo'))DD.note=e.target.value;if(DD&&e.target.id==='ddTr')DD.tr=e.target.value});
document.addEventListener('submit',async e=>{if(e.target.id!=='ddGo')return;e.preventDefault();const b=e.target.querySelector('[type=submit]'),m=$('#duelDlg .fr-msg');b.disabled=true;try{await duelSendNow(DD.uid,DD.g,{bo:DD.bo,pg:DD.pg,note:DD.note,track:DD.g==='CV-009'?$('#ddTr').value:''});$('#duelDlg').remove();DD=null}catch(x){m.textContent=duelErr(x,DD&&DD.uid);b.disabled=false}});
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
  if(b=q('[data-dagain]')){const d=CH.duels.find(x=>x.id===b.dataset.dagain);if(!d)return;b.disabled=true;try{await duelSendNow(d.o.uid,d.g,{bo:d.bo,pg:d.pg,track:d.tr})}catch(x){toast({a:duelErr(x,d.o.uid)});b.disabled=false}return}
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
  const n=String(txt||'').slice(0,14),r=seeded('sp'+n+(cls==='still'?'':Date.now())),fs=Math.min(150,Math.round(1180/Math.max(4,n.length))),w=Math.min(800,n.length*fs*.56);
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
const JOIN_ACT={ch:'joinroom',bp:'joinroom',pp:'joinRoom',bb:'join',pg:'join',gn:'join'};
function enterMatch(m){
  const g=LIVE_G[m.g];if(!g)return;MATCH=m;chShut();const dl=$('#duelDlg');if(dl)dl.remove();gateIntro(m);const at=Date.now();
  const go=()=>{if(MATCH!==m)return;openGame(m.g);chPaint();callBar();let n=0;
    clearInterval(GT.t);const t=GT.t=setInterval(()=>{n++;if(MATCH!==m||n>220){clearInterval(t);if(MATCH===m)gateUp();return}if(!plGame||plGame.code!==m.g||player.hidden)return;
      let w=null,d=null;try{w=frame.contentWindow;d=frame.contentDocument}catch(e){}if(!d||!d.body||d.readyState==='loading'||n<3)return;
      const rm=window.COVE_PARTY&&COVE_PARTY.room,inRoom=rm&&rm.id===m.code;
      if(!inRoom){if(n%8!==3)return;if(g==='wg'?!w.WG||!w.WG.Online&&!w.WG.Duels:false)return;const b=d.createElement('button');b.type='button';b.hidden=true;b.dataset.code=m.code;if(g==='wg')b.dataset.wgJoin=m.code;else b.dataset.act=JOIN_ACT[g];(d.querySelector('#app')||d.body).append(b);b.click();setTimeout(()=>b.remove(),50);return}
      if(!m.in){m.in=Date.now();const s=$('.gt-w');if(s)s.textContent='You\'re in the room. Setting up'}
      /* the game has started: roll it up (never before the posters have had a moment) */
      if(rm.phase&&rm.phase!=='lobby'&&!m.up){if(Date.now()-at<2600)return;m.up=1;const s=$('.gt-w');if(s)s.textContent='Go';setTimeout(gateUp,250);if(g!=='wg'&&g!=='bb'){clearInterval(t);return}}
      const l=$('[data-gtup]');if(l&&Date.now()-m.in>7000)l.hidden=false;if(m.up&&n%6===0){clearInterval(t);return}
      /* games with a Start or Ready button start on their own here */
      if(n%2)return;const clk=s=>{const b=[...d.querySelectorAll(s)].find(x=>!x.disabled&&x.offsetParent);if(b)b.click();return!!b};
      if(g==='bp'){clk('[data-act="ready"][aria-pressed="false"]')||clk('[data-act="start"]')}else if(g==='pp')clk('[data-act="start"]');else if(g==='bb'){clk('#r-start')}else if(g==='wg'){const O=w.WG.Online||w.WG.Duels;if(O&&O.isHost&&O.isHost()&&!O.isActive()&&d.querySelectorAll('[data-wg-seat],.seat').length!==1)try{O.start()}catch(e){}if(O&&O.isActive&&O.isActive()&&!m.up&&Date.now()-at>2600){m.up=1;gateUp()}}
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
  if(b=q('[data-gtagain]')){const x=MATCH;if(!x)return;b.disabled=true;b.textContent='Ringing '+x.vs;try{const d=await duelSendNow(x.uid,x.g,{bo:x.bo,pg:x.pg});CH.known.delete('d:'+d.id+':on');MATCH=null;if(plGame&&!player.hidden)closeGame(true)}catch(y){b.textContent=duelErr(y,x.uid)}return}
});
setInterval(()=>{if(MATCH&&!GT.on&&(!plGame||player.hidden||plGame.code!==MATCH.g))MATCH=null;callBar();
  /* a tourney match that got its next game while the result is up */
  if(MATCH&&MATCH.kind==='comp'&&MATCH.done&&GT.on){const t=CH.tm.find(x=>x.id===MATCH.id);if(t&&t.code&&t.code!==MATCH.code&&!t.sent&&x0!==MATCH)countNext(matchOfT(t))}},1500);

/* ================= Compete =================
   The front has two halves of the same size: C0VE's cup for the day, and the tourneys players run, pasted up on a fence.
   Everything else has its own page: Winners, My awards, Leaderboards. A bracket is a subway map. Anyone can call who wins. */
/* put html in place only when it really changed (award drawings carry ids that are new every time) */
const putH=(el,h)=>{if(!el)return;const k=h.replace(/aw\d+/g,'aw');if(el.dataset.k===k)return;el.dataset.k=k;el.innerHTML=h};
let cpWant=null,CPH=null,CPS=null,cpT=0,cpId='',cpD=null,cpTab='now',cpHost=null,cpF=null,cpHall=null;
const cpOK=()=>!!(chatOK()&&COVE_ACCT.comp);
const TRK=c=>c.track?rcTrack(c.track).name:'';
const inT=ms=>{const s=Math.max(0,Math.round(ms/1000));return s<60?s+'s':s<3600?Math.floor(s/60)+'m '+(s<600?s%60+'s':''):s<172800?Math.floor(s/3600)+'h '+Math.floor(s%3600/60)+'m':Math.floor(s/86400)+' days'};
const cpWhen=c=>{const n=Date.now();return c.st==='up'?'Starts in '+inT(c.start-n):c.st==='live'?(c.fmt==='score'?'Ends in '+inT(c.end-n):'Being played now'):c.st==='off'?(c.why==='few'?'Called off: not enough players showed up':'Called off'):'Finished '+(a=>a==='now'?'just now':a+' ago')(ago(c.dt||c.end||c.start))};
const WINS_G=['CV-007','CV-008','CV-012','CV-014','CV-015'],WATCH_G=['CV-015','CV-018'];
const cpRule=c=>c.fmt==='bracket'?'Bracket, '+(c.g==='CV-015'?(PGN[c.pg]||'a new game each match')+', ':'')+(c.bo===3?'best of 3':'one game each round')+', up to '+c.max+' players':WINS_G.includes(c.g)?'Most online wins':c.g==='CV-009'?'Fastest time on '+TRK(c)+' wins':'Best score wins';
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
/* everything the front needs in one go, or just the list from an older script */
async function cpHomeGet(C){let h=null;try{h=await C.home()}catch(e){if(!/cove-fn|not a function/.test(String(e)))throw e}CPH=h;CPS=h?h.list:await C.list()}
async function cpLoad(force){
  clearTimeout(cpT);if(TAB!=='compete')return;cpT=setTimeout(cpLoad,cpId?8000:25000);if(document.hidden&&!force)return;
  if(!cpOK()){cpPaint();return}
  const C=COVE_ACCT.comp;
  try{
    if(cpId){const d=await C.get(cpId);if(d&&d.id===cpId)cpD=d}
    else if(cpTab==='wall')[cpHall]=await Promise.all([C.hall(),CPS&&!force?0:cpHomeGet(C)]);
    else await cpHomeGet(C);
  }catch(e){if(cpId&&/gone/.test(String(e))){cpId='';toast({a:'That tourney is gone'});cpLoad(true);return}CPS=CPS||[];CPS.err=/cove-fn/.test(String(e))?1:0}
  if(!cpF)cpPaint();
}
const cpKnow=(u,tag,av)=>{if(!PEOPLE.has(u))PEOPLE.set(u,{uid:u,tag,av})};
const cpWho=(u,tag,av)=>{cpKnow(u,tag,av);return '<button type="button" class="lnk cp-p" data-cpp="'+esc(u)+'" data-tag="'+esc(tag)+'" data-av="'+(av|0)+'"><span class="ap-av" aria-hidden="true">'+avOf(u,av)+'</span>'+esc(tag)+'</button>'};
/* three people on milk crates, second and third on either side of first. rows: [player, name, icon, what they've got] */
const CRATE_C=['#d8a01e','#3f7fc0','#c8502f'];
const crates=rows=>'<ol class="crt">'+[1,0,2].map(i=>{const r=rows[i];if(r)cpKnow(r[0],r[1],r[2]);return '<li class="p'+(i+1)+(r&&r[0]===myUid()?' me':'')+'">'+(r?'<button type="button" data-cpp="'+esc(r[0])+'" data-tag="'+esc(r[1])+'" data-av="'+(r[2]|0)+'"><span class="crt-a" aria-hidden="true">'+avOf(r[0],r[2])+'</span><b>'+esc(r[1])+'</b></button>':'<span class="crt-o">Open</span>')+'<span class="crt-b" style="--k:'+CRATE_C[i]+'">'+Array.from({length:3-i},()=>'<i></i>').join('')+'</span><small>'+(r?esc(r[3]):'')+'</small></li>'}).join('')+'</ol>';
/* C0VE's own cup. Nobody signs up: play the game and you're in */
const cpNeed=c=>{if(!c.up||c.mr<2)return '';const n=Math.max(1,c.up[1]-c.mv+1);return ' You need '+(c.g==='CV-009'?'to be '+rcTime(Math.max(1,c.mv-c.up[1]))+' faster':WINS_G.includes(c.g)?n+' more '+(n===1?'win':'wins'):num(n)+' more')+' to pass '+esc(c.up[0])+'.'};
const cpYou=c=>c.st==='up'?'Play once it starts and you\'re in.':c.mr===1?'You\'re <b>#1</b> with '+esc(cpVal(c,c.mv))+'. Hold it.':c.mr>1?'You\'re <b>#'+c.mr+'</b> with '+esc(cpVal(c,c.mv))+'.'+cpNeed(c):'You haven\'t played it yet.';
const cpPlay=(c,t,k)=>'<button class="'+(k||'btn')+'" type="button" data-play="'+c.g+'"'+(c.track?' data-cuptrack="'+esc(c.track)+'"':'')+'>'+t+'</button>';
const cpHow=c=>WINS_G.includes(c.g)?'Every online win':c.g==='CV-009'?'Your fastest time on '+esc(TRK(c)):'Your best run';
const cpNext=()=>{const w=CPH&&CPH.wk,d=w&&w.days.find(x=>x[0]===w.today+1);return d?'<span class="cp-nx">Tomorrow: '+esc(gTitle(d[1]))+'</span>':''};
const cpCup=c=>{
  const g=chGame(c.g),top=c.top||[],T=c.tier||0;
  return '<section class="cp-s"><header class="cp-h"><h3>Today\'s cup: '+esc(gTitle(c.g))+'</h3>'+cpNext()+'<p>You\'re already in. '+cpHow(c)+' counts.</p></header><article class="cnr"><div class="cn-s"><strong>'+esc(c.name)+'</strong><span class="cp-g">'+(g?cover(g,true):'')+'</span><p class="cn-led"><span class="cp-w" data-w="'+esc(c.id)+'">'+esc(cpWhen(c))+'</span></p>'+(c.st==='up'?'':cpPlay(c,'Play'))+'</div>'
    +'<div class="cn-p">'+crates(top.map(r=>[r[0],r[1],r[2],cpVal(c,r[3])]))+'</div>'
    +'<div class="cn-y"><p class="cn-m">'+cpYou(c)+'</p>'+(c.n?'<button class="lnk" type="button" data-cp="'+esc(c.id)+'">'+(c.n===1?'See the board':'See all '+c.n+' players')+'</button>':'')+'<div class="cn-a">'+awSvg(Object.assign({t:T},c.aw))+'<p><b>1st place gets this</b>'+TIER4[T]+' '+TIER_IS[T].toLowerCase()+' for your card.'+(c.pay?' The top 3 split coins.':'')+'</p></div></div></article></section>'};
/* the weekend cup is one line, so there's only ever one big thing on the page */
const cpCupW=c=>{const g=chGame(c.g);return '<section class="cp-s"><div class="cnw"><span class="cp-g">'+(g?cover(g,true):'')+'</span><div><h3>Weekend cup: '+esc(gTitle(c.g))+'</h3><p>'+cpHow(c)+' counts. '+cpYou(c)+' <button class="lnk" type="button" data-cp="'+esc(c.id)+'">See the board</button></p></div><p class="cn-led"><span class="cp-w" data-w="'+esc(c.id)+'">'+esc(cpWhen(c))+'</span></p>'+awSvg(Object.assign({t:c.tier||0},c.aw))+(c.st==='up'?'':cpPlay(c,'Play'))+'</div></section>'};
/* the week on a tear-off calendar: who won, today, and what's next */
function cpWeek(){
  const w=CPH&&CPH.wk;if(!w)return '';
  return '<section class="cp-s"><header class="cp-h"><h3>This week\'s cups</h3></header><ol class="wkp">'+w.days.map(([d,g,id,uid,tag,av,n])=>{const t=d-w.today,dt=new Date(d*864e5),nm=t===0?'Today':t===-1?'Yesterday':t===1?'Tomorrow':dt.toLocaleDateString('en-US',{weekday:'long',timeZone:'UTC'}),G=chGame(g);if(uid)cpKnow(uid,tag,av);
    return '<li class="'+(t<0?'was':t?'nxt':'now')+'"><span class="wk-d">'+nm+'</span><span class="wk-g">'+(G?cover(G,true):'')+(uid?'<span class="ap-av" aria-hidden="true">'+avOf(uid,av)+'</span>':'')+'</span><b>'+esc(gTitle(g))+'</b><small>'+(t<0?(uid?esc(tag)+' won':'Nobody played'):t?'Up next':n?n+(n===1?' player':' players'):'On now')+'</small>'+(id&&n?'<button type="button" class="wk-b" data-cp="'+esc(id)+'" aria-label="'+esc(nm+', '+gTitle(g))+'"></button>':'')+'</li>'}).join('')+'</ol></section>';
}
/* your match is on: nothing on the page matters more */
const cpHot=()=>{const L=(CH.tm||[]).filter(t=>t.code&&t.st==='live');return L.length?'<ul class="tix">'+L.map(t=>'<li class="hot"><b>Your match is on</b><p>vs '+esc(t.opp)+' in '+esc(t.name)+'</p><button class="btn sm" type="button" data-tmgo="'+esc(t.id)+'">Play</button></li>').join('')+'</ul>':''};
/* the community side: every tourney is a poster on the fence. Yours come first, and the wall is never bare: open spots, then the last winners */
let cpAll=false;
const cpPost=(c,i)=>{const g=chGame(c.g),done=c.st==='done',br=c.fmt==='bracket',T=done&&c.got>=0?c.got:c.tier;
  return '<li class="pst'+(done?' old':c.me?' me':'')+'" style="--c:'+AWC[c.aw.c|0]+';--k:'+(lumOf(AWC[c.aw.c|0])>.45?'#17120e':'#fff')+';--r:'+[-.8,.7,.6,-.7][i%4]+'deg"><button type="button" class="ps-b" data-cp="'+esc(c.id)+'"><span class="cp-g">'+(g?cover(g,true):'')+'</span><span class="ps-t"><b>'+esc(c.name)+'</b><small>'+esc(gTitle(c.g))+'. '+(br?'1v1 bracket'+(c.bo===3?', best of 3':''):esc(cpRule(c)))+'</small>'
    +(done?'<em>Won by '+esc(c.awt)+'</em>':'<em><span class="cp-w" data-w="'+esc(c.id)+'">'+esc(cpWhen(c))+'</span></em>')+'</span></button><div class="ps-f">'+awSvg(Object.assign({t:T},c.aw))+'<small>'+(c.me&&!done&&c.mr?'You\'re #'+c.mr+' of '+c.n:c.n?c.n+(br&&c.st==='up'?' of '+c.max:'')+(c.n===1&&!br?' player':' players'):'No players yet')+'</small>'
    +(done?'':c.me?(c.st==='live'&&!br?cpPlay(c,'Play','btn sm'):'<i>You\'re in</i>'):c.st==='up'||!br?'<button class="btn sm" type="button" data-cpj="'+esc(c.id)+'">Join</button>':'<button class="chip sm" type="button" data-cp="'+esc(c.id)+'">Watch</button>')+'</div></li>'};
/* ready-made tourneys to host, for the spots on the fence nobody has filled. They change every day and always say they're ideas */
const CPI=[['CV-014','q','1v1 bracket, 8 players'],['CV-001','h','Deepest dive in an hour wins'],['CV-018','q','1v1 bracket, 8 players'],['CV-006','d','Most floors, open for 3 days'],['CV-015','q','A random party game every round'],['CV-010','h','Most aura in an hour wins'],['CV-008','q','1v1 bracket, 8 players'],['CV-005','d','Best score, open for 3 days'],['CV-013','q','1v1 bracket, 8 players']];
/* which games you can host (top 25 in it, or an admin). Until that's known, every idea can be tried */
let cpCan=null;
function cpCanGet(){if(cpCan||!ACCT.user)return;cpCan={};COVE_ACCT.comp.host().then(h=>{cpCan={ok:h||{}};if(TAB==='compete'&&cpTab==='now'&&!cpId)cpPaint()}).catch(()=>{cpCan=null})}
const cpIdea=([g,k,t],i)=>{const no=cpCan&&cpCan.ok&&!cpCan.ok[g],go=no?'data-play="'+g+'"':'data-cpidea="'+g+':'+k+'"';
  return '<li class="pst pst-i" style="--r:'+[-.8,.7,.6,-.7][i%4]+'deg"><button type="button" class="ps-b" '+go+'><span class="cp-g">'+cover(chGame(g),true)+'</span><span class="ps-t"><b>'+esc(gTitle(g))+(k==='q'?' knockout':k==='h'?' hour':' showdown')+'</b><small>'+esc(t)+'</small></span></button><div class="ps-f"><small>'+(no?'Get in its top 25 to host this':'Nobody\'s hosting this yet')+'</small><button class="btn sm" type="button" '+go+'>'+(no?'Play':'Host it')+'</button></div></li>'};
function cpFence(){
  const L=CPS.filter(c=>!c.house&&(c.st==='up'||c.st==='live')).sort((a,b)=>b.me-a.me||(b.st==='live')-(a.st==='live')||a.start-b.start),D=CPS.filter(c=>!c.house&&c.st==='done'&&c.awt),show=cpAll?L:L.slice(0,4),o=show.map(cpPost);
  if(o.length<4){o.push('<li class="pst-0"><button type="button" data-cpt="host"><b>'+(L.length?'Your tourney here':'This wall\'s for your tourneys')+'</b><small>'+(L.length?'Pick the game and make the award':'Pick a game you\'re good at, make the award, and anyone can join')+'</small></button></li>');D.slice(0,4-o.length).forEach(c=>o.push(cpPost(c,o.length)));
    const ok=CPI.filter(x=>(chGame(x[0])||{}).src&&!L.some(c=>c.g===x[0])),n=Math.floor(Date.now()/864e5);if(o.length<4)cpCanGet();for(let i=0;o.length<4&&i<ok.length;i++)o.push(cpIdea(ok[(n*3+i)%ok.length],o.length))}
  return '<section class="cp-s"><header class="cp-h"><h3>Community tourneys</h3><button class="btn sm" type="button" data-cpt="host">Host one</button><p>Made by players. Win one and you get its award.</p></header><div class="fen"><ul>'+o.join('')+'</ul>'+(L.length>4?'<button class="chip sm" type="button" data-cpall>'+(cpAll?'Show fewer':'See all '+L.length)+'</button>':'')+'</div></section>';
}
/* finished tourneys, one to a line */
const cpRow=c=>{const g=chGame(c.g),live=c.st==='live',done=c.st==='done'||c.st==='off',d=new Date(done&&c.dt||c.start),w='<small class="cp-w" data-w="'+esc(c.id)+'">'+esc(cpWhen(c))+'</small>',T=c.st==='done'&&c.got>=0?c.got:c.tier;
  return '<li class="dpr '+c.st+'"><button type="button" class="dpr-b" data-cp="'+esc(c.id)+'"><span class="cp-g">'+(g?cover(g,true):'')+'</span><span class="dpr-n"><b>'+esc(c.name)+'</b><small>'+esc(gTitle(c.g))+'. '+esc(cpRule(c))+'</small></span>'
    +'<span class="dpr-t">'+(live?'<b>On now</b>'+w:done?'<b>'+d.toLocaleDateString('en-US',{month:'short',day:'numeric'})+'</b>':'<b>'+(d.toDateString()===new Date().toDateString()?'':d.toLocaleDateString('en-US',{weekday:'short'})+' ')+d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})+'</b>'+w)+'</span>'
    +'<span class="dpr-f">'+(c.n?c.n+(c.fmt==='bracket'&&!done?' of '+c.max:''):'None yet')+'</span><span class="dpr-a">'+awSvg(Object.assign({t:T},c.aw))+'<small>'+esc(c.aw.n)+'</small></span></button><span class="dpr-x">'
    +(done?(c.awt?'<small>Won by</small><b>'+esc(c.awt)+'</b>':'<small>No award</small>'):c.st==='up'||c.fmt==='score'?'<button class="btn sm" type="button" data-cpj="'+esc(c.id)+'">Join</button>':'<button class="chip sm" type="button" data-cp="'+esc(c.id)+'">Watch</button>')+'</span></li>'};
function cpPaint(){
  const el=$('#cpMain');if(!el||TAB!=='compete')return;const low=$('#cpLow'),one=!!(cpId&&cpD&&cpD.id===cpId);
  $$('#cpTabs [data-cpt]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cpt===(cpTab==='host'?'now':cpTab)&&!cpId));low.hidden=!one||!ACCT.user;if(!one)cpHush();
  if(!ACCT.user||!fameOn()){putH(el,note('Sign in to join tourneys and win awards.','<button class="btn sm" type="button" data-gate>Sign in or create account</button>'));return}
  if(CPS&&CPS.err){putH(el,note('Tourneys need the newest C0VE script. Ask the site owner to update it.'));return}
  if(cpId){putH(el,one?cpOne(cpD):note('Loading…'));if(one){putH($('#cpSide'),cpUnder(cpD));cpTalk(cpD)}return}
  if(cpTab==='host'){el.dataset.k='';el.innerHTML='<button class="chip sm cp-bk" type="button" data-cpt="now">Back to all tourneys</button>'+cpForm();cpPrev();return}
  if(cpTab==='wall'){putH(el,cpHall?cpWall(cpHall):note('Loading the wall…'));return}
  if(cpTab==='awards'){const l=AWS.get(myUid());if(!l){putH(el,note('Loading…'));awLoad(myUid()).then(()=>cpTab==='awards'&&!cpId&&cpPaint());return}putH(el,cpJacket(l));return}
  if(!CPS){putH(el,note('Loading tourneys…'));return}
  const cups=CPS.filter(c=>c.house&&(c.st==='up'||c.st==='live')),day=cups.find(c=>c.house!=='w'),wk=cups.find(c=>c.house==='w');
  putH(el,cpHot()+'<div class="cp-half'+(cpAll?' all':'')+'">'+(day?cpCup(day):'')+cpFence()+'</div>'+(wk?cpCupW(wk):''));
}
/* the chat beside a tourney you're in */
function cpTalk(c){
  const el=$('#cpChat'),may=(c.me&&!c.house||c.by===myUid())&&c.st!=='off'&&chatOK(),k='t:'+c.id;el.hidden=!may;$('#cpLow').classList.toggle('solo',!may);
  if(may&&CH.open!==k&&!CH.box){CH.nf=0;CH.open=k;CH.ordK='';chPaint();chatTick()}
}
/* the mini chat was closed: put the tourney's own chat back */
const cpBack=()=>{if(TAB==='compete'&&cpId&&cpD&&cpD.id===cpId)cpTalk(cpD)};
function cpHush(){if(CH.open&&CH.open.startsWith('t:')&&!CH.box&&TAB==='compete'){CH.open=null;const e=$('#cpChat');if(e){e.innerHTML='';e.hidden=true}}}

/* the bracket is a subway map: every match is a station, the winner's line carries on, the loser's ends there. The final is the last stop */
const LINES=['#d8362a','#2b62c4','#2f9a4b','#ef7f1a','#8b3fa8','#e9b90c','#1f9aa8','#8a5a34'];
const rdName=(i,N)=>i===N-1?'Final':i===N-2?'Semifinals':i===N-3?'Quarterfinals':'Round '+(i+1);
function cpMap(c){
  const me=myUid(),P=u=>c.p[u]||['?',0,0,0,0,0],N=c.br.length,over=c.st==='done',avail=Math.max(720,Math.min(1240,innerWidth*.9)-54),GX=N>3?58:86,W=Math.max(186,Math.min(270,Math.floor((avail-150-(N-1)*GX)/N))),H=74,GY=22,m0=c.br[0].length,TH=Math.max(1,m0)*(H+GY),X=i=>i*(W+GX),Y=(i,j)=>(j+.5)*TH/c.br[i].length,wd=X(N-1)+W+150,ht=TH+48;
  const col=[];c.br.forEach((r,i)=>{col[i]=r.map((m,j)=>i===0?LINES[j%LINES.length]:!m.w?null:m.w===m.a?col[i-1][2*j]:col[i-1][2*j+1])});
  const run=(x1,y1,x2,y2)=>{const d=Math.min(Math.abs(y2-y1),(x2-x1)/2),s=Math.sign(y2-y1),mx=(x1+x2)/2;return'M'+x1+' '+y1+'H'+(mx-d/2)+(d<Math.abs(y2-y1)?'L'+mx+' '+(y1+s*d/2)+'V'+(y2-s*d/2)+'L'+(mx+d/2)+' '+y2:'L'+(mx+d/2)+' '+y2)+'H'+x2};
  let svg='',cards='',last=null;
  c.br.forEach((r,i)=>r.forEach((m,j)=>{const y=Y(i,j)+48,x=X(i),done=!!m.w,on=m.on&&!over,y2=i<N-1?Y(i+1,j>>1)+48+(j%2?13:-13):0,pa=i<N-1?run(x+W,y,X(i+1),y2):'M'+(x+W)+' '+y+'h54';
    svg+=done?'<path d="'+pa+'" stroke="'+(col[i][j]||'#888')+'" class="ln'+(m.w===me?' mine':'')+'"/>':'<path d="'+pa+'" class="ln nx"/>';if(done&&!m.bye&&(!last||m.dt>last[1]))last=[pa,m.dt,col[i][j]];
    const s=(u,k)=>'<div class="'+(m.w?m.w===u?'w':'l':m.dead?'l':'')+'">'+(u?cpWho(u,P(u)[0],P(u)[1]):'<span class="cp-tbd">'+(m.bye||i===0?'Empty seat':over?'Nobody':'Next train')+'</span>')+(u&&c.bo===3?'<b>'+m.s[k]+'</b>':'')+'</div>';
    cards+='<div class="sta'+(on?' on':'')+(m.a===me||m.b===me?' me':'')+(done?' done':'')+'" style="left:'+x+'px;top:'+(y-H/2)+'px;width:'+W+'px;height:'+H+'px;--l:'+(i===0?LINES[j%LINES.length]:col[i][j]||'#777')+'">'+s(m.a,0)+s(m.b,1)+(on?'<small>'+(m.code?'<button class="btn sm" type="button" data-cpgo="'+esc(m.code)+'">Play</button>':m.wc&&WATCH_G.includes(c.g)?'<button class="chip sm" type="button" data-cpw="'+esc(m.wc)+'">Watch</button>':'<i>Now playing</i>')+'</small>':m.dead||m.ff&&done?'<small><i class="ns">No-show</i></small>':'')+'</div>'}));
  if(last&&!over)svg+='<g class="trn"><rect x="-19" y="-8" width="38" height="16" rx="5" fill="#17120e"/><path d="M-13-3h6v5h-6zM-4-3h6v5h-6zM5-3h6v5H5z" fill="#ffe08a"/><animateMotion dur="3.4s" repeatCount="indefinite" rotate="auto" calcMode="spline" keyTimes="0;.7;1" keyPoints="0;1;1" keySplines=".4 0 .3 1;0 0 1 1" path="'+last[0]+'"/></g>';
  const heads=c.br.map((r,i)=>'<h4 style="left:'+X(i)+'px;width:'+W+'px">'+rdName(i,N)+'</h4>').join(''),fy=Y(N-1,0)+48,wn=over?c.win[0]:c.br[N-1][0].w;
  return '<div class="smap" tabindex="0" role="group" aria-label="Bracket"><div style="width:'+wd+'px;height:'+ht+'px"><svg width="'+wd+'" height="'+ht+'" aria-hidden="true">'+svg+'</svg>'+heads+cards+'<div class="last" style="left:'+(X(N-1)+W+46)+'px;top:'+(fy-46)+'px">'+awSvg(Object.assign({t:Math.max(0,over?c.got:c.tier)},c.aw))+'<b>'+(wn?esc(P(wn)[0]):'Last stop')+'</b></div></div></div>';
}
/* one tourney: its poster, then the bracket or the standings. The calls, the results so far and the chat sit under it */
const cpSort=c=>{const P=u=>c.p[u];return Object.keys(c.p).sort((a,b)=>{const x=P(a),y=P(b);return (y[3]>0)-(x[3]>0)||(c.g==='CV-009'?x[2]-y[2]:y[2]-x[2])||x[5]-y[5]})};
function cpOne(c){
  const g=chGame(c.g),me=myUid(),mine1=c.by===me,P=u=>c.p[u]||['?',0,0,0,0,0],n=Object.keys(c.p).length,T=c.st==='done'?c.got:c.tier,play='data-play="'+c.g+'"'+(c.track?' data-cuptrack="'+esc(c.track)+'"':'');
  Object.keys(c.p).forEach(u=>cpKnow(u,P(u)[0],P(u)[1]));
  const join=c.st==='done'||c.st==='off'?'':c.house?(c.st==='live'?'<button class="btn" type="button" '+play+'>Play it</button>':''):c.me?'<span class="cp-in">You\'re in</span>'+(c.st==='live'&&c.fmt==='score'?'<button class="btn" type="button" '+play+'>Play</button>':'')+(c.st==='up'?'<button class="chip sm" type="button" data-cpleave="'+esc(c.id)+'">Leave</button>':''):c.st==='up'||c.fmt==='score'?'<button class="btn" type="button" data-cpj="'+esc(c.id)+'">Join</button>':'<span class="cp-in">Sign-ups are closed</span>';
  const off=c.st==='up'&&mine1||ACCT.admin&&c.st!=='done'&&c.st!=='off'?'<button class="chip sm" type="button" data-cpoff="'+esc(c.id)+'">Call it off</button>':'',on=c.br&&c.st==='live'?c.br.reduce((k,r)=>k+r.filter(m=>m.on).length,0):0;
  const fact=(k,v)=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>',res=c.st==='done'?(c.awt?(c.win[0]!==c.aww?'<b>'+esc(P(c.win[0])[0])+'</b> came first, but hosts can\'t win their own award, so it went to <b>'+esc(c.awt)+'</b>':'<b>'+esc(c.awt)+'</b> took it')+(c.got<c.tier?'. The award dropped from '+TIER4[c.tier].toLowerCase()+' to '+TIER4[c.got].toLowerCase()+' because '+c.win.length+' people played':'')+'.':'No award this time: too few people played.')+(Object.keys(c.coins).length?' Coins: '+c.win.filter(u=>c.coins[u]).map(u=>esc(P(u)[0])+' '+num(c.coins[u])).join(', ')+'.':''):'';
  let body='';
  if(c.br)body=cpMap(c);
  else if(c.fmt==='bracket')body='<section class="plt"><h3>Signed up so far</h3>'+(n?'<ul>'+Object.keys(c.p).map(u=>'<li class="'+(onOf(u)||isOnF(u)?'':'off')+'">'+cpWho(u,P(u)[0],P(u)[1])+'</li>').join('')+'</ul>':'<p>Nobody yet. Be the first one here.</p>')+'<p>The bracket is drawn when it starts, from everyone who signed up and has C0VE open. You get 3 minutes to show up for each match.</p></section>';
  else{const L=cpSort(c),R=L.filter(u=>P(u)[3]),best=R.length?P(R[0])[2]:1,row=(u,i)=>'<li'+(u===me?' class="me"':'')+'><span>'+(P(u)[3]?i+1:'')+'</span>'+cpWho(u,P(u)[0],P(u)[1])+'<i class="st-b"><i style="width:'+(P(u)[3]?Math.max(3,(c.g==='CV-009'?best/P(u)[2]:P(u)[2]/best)*100).toFixed(0):0)+'%"></i></i><b>'+(P(u)[3]?esc(cpVal(c,P(u)[2])):'No run yet')+'</b></li>';
    body='<section class="stnd"><div class="stnd-p">'+crates(R.slice(0,3).map(u=>[u,P(u)[0],P(u)[1],cpVal(c,P(u)[2])]))+'</div>'+(L.length?'<ol class="cp-st">'+L.map(row).join('')+'</ol>':'<p class="cp-hint">'+(c.house?'Nobody has played yet. First place is open.':'Nobody has joined yet.')+'</p>')+'</section>'}
  return '<article class="cp1"><button class="chip sm" type="button" data-cpback>Back to all tourneys</button><header class="fp" style="--c:'+AWC[c.aw.c|0]+';--tear:'+tear('fp'+c.id,5,14)+'"><div class="fp-i"><span class="cp-g">'+(g?cover(g,true):'')+'</span><div class="fp-t"><h3>'+esc(c.name)+'</h3><p>'+esc(gTitle(c.g))+'. '+esc(cpRule(c))+'. '+(c.house?(c.house==='w'?'C0VE runs it every weekend.':'C0VE runs one every day.'):'Hosted by '+who2(c)+(c.rk?', #'+c.rk+' in the game':'')+'.')+'</p><dl>'+fact(c.st==='up'?'When':'Status','<span class="cp-w" data-w="'+esc(c.id)+'">'+esc(cpWhen(c))+'</span>')+fact('Players',n+(c.fmt==='bracket'&&c.st==='up'?' of '+c.max:''))+(on?fact('Matches on',on):'')+(c.pay?fact('Coins','Up to '+num(TIER_CAP[c.tier])):'')+'</dl><div class="cp-j">'+join+off+'</div></div><div class="cp-a big">'+awSvg(Object.assign({t:T>=0?T:0},c.aw))+'<b>'+esc(c.aw.n)+'</b><small>'+(TIER4[T]?TIER4[T]+' '+TIER_IS[T].toLowerCase():'No award')+'</small></div></div></header>'
    +(res?'<div class="cp-res">'+(c.awt?sprayed(c.awt,'','still'):'')+'<p>'+res+'</p></div>':'')+body+'</article>';
}
/* under it: call the winner, then what's happened so far */
function cpUnder(c){
  let h='';const P=u=>c.p[u]||['?',0,0,0,0,0],N=c.br?c.br.length:0;
  if(c.vt&&!c.house){const V=c.vt,all=Object.values(V).reduce((a,b)=>a+b,0),win=c.st==='done'&&c.win[0],L=Object.keys(c.p).sort((a,b)=>(V[b]|0)-(V[a]|0)||(P(b)[5]||0)-(P(a)[5]||0)).slice(0,10);
    if(c.co?L.length>1:all)h+='<section class="cll"><h3>Who\'s going to win?</h3><p>'+(c.co?'Pick someone before '+(c.fmt==='bracket'?'the first match ends':'it starts')+'. It\'s just for bragging rights.'+(CPH&&CPH.me.call[1]?' You\'ve been right '+CPH.me.call[0]+' of '+CPH.me.call[1]+' times.':''):win&&c.call?(c.call===win?'<b>You called it.</b>':'You had '+esc(P(c.call)[0])+'. '+esc(P(win)[0])+' won.'):all+(all===1?' call':' calls')+' in. Too late to change yours.')+'</p><ul>'+L.map(u=>{const k=V[u]|0,mine2=c.call===u;return '<li><button type="button" data-cpcall="'+esc(u)+'" aria-pressed="'+mine2+'"'+(c.co?'':' disabled')+' class="'+(win===u?'won':'')+'"><i style="width:'+(all?(k/all*100).toFixed(0):0)+'%"></i><span class="ap-av" aria-hidden="true">'+avOf(u,P(u)[1])+'</span><b>'+esc(P(u)[0])+'</b><small>'+(k?k+(k===1?' call':' calls'):'')+'</small></button></li>'}).join('')+'</ul></section>'}
  if(c.br){const E=[];c.br.forEach((r,i)=>r.forEach(m=>{if(m.w&&!m.bye&&m.a&&m.b){const l=m.w===m.a?m.b:m.a;E.push([m.dt||0,i,'<b>'+esc(P(m.w)[0])+'</b> '+(m.ff?'got through. '+esc(P(l)[0])+' didn\'t show':i===N-1?'beat '+esc(P(l)[0])+' in the final':'knocked out '+esc(P(l)[0])+(c.bo===3?', '+Math.max(...m.s)+'-'+Math.min(...m.s):''))])}}));
    E.sort((a,b)=>b[0]-a[0]||b[1]-a[1]);h+='<section class="clg"><h3>Results so far</h3>'+(E.length?'<ol>'+E.slice(0,12).map(e=>'<li><span>'+rdName(e[1],N)+'</span><p>'+e[2]+'</p>'+(e[0]?'<time>'+ago(e[0])+'</time>':'')+'</li>').join('')+'</ol>':'<p>First matches are on. Results show up here.</p>')+'</section>'}
  return h;
}
const who2=c=>{if(!PEOPLE.has(c.by))PEOPLE.set(c.by,{uid:c.by,tag:c.tag,av:c.av});return '<button type="button" class="lnk" data-peek="'+esc(c.by)+'">'+esc(c.tag)+'</button>'};
/* the wall: the newest winner has the middle, everyone before them fits around it. Kings and results are under it */
function cpWall(h){
  const L=(h.wall||[]).slice(0,14),sm=innerWidth<620,rows=(sm?[[1,2],[0],[3,4],[5,6,7]]:[[1,2,3],[5,0,6],[4,7,8],[9,10,11,12,13]]).map(r=>r.filter(i=>L[i])),hs=sm?[22,36,22,20]:[25,38,23,14];
  const pc=(w,i,k)=>{const d=avDec(w.av||0),a=lumOf(d.c1)<.28?'#efe7d2':d.c1,sz=i===0?1:[.62,.74,.66,.52][k];return '<button type="button" class="wx-n t'+w.t+'" data-cp="'+esc(w.id)+'" style="--s:'+sz+';--r:'+[-2,-5,4,-3,4,-7,6,3,-4,-3,4,-2,3,-4][i]+'deg;--a:'+a+';--b:'+(d.c2===a?'#17120e':d.c2)+'" title="'+esc(w.n+', '+gTitle(w.g))+'"><span data-t="'+esc(w.tag)+'">'+esc(w.tag)+'</span><small>'+esc(w.n)+'</small></button>'};
  const D=(CPS||[]).filter(c=>c.st==='done'&&(c.n||!c.house)).slice(0,12);
  setTimeout(()=>{const w=$('#cpMain .wkp'),n=w&&w.querySelector('.now');if(n&&w.scrollWidth>w.clientWidth&&!w.dataset.at){w.dataset.at=1;w.scrollLeft=n.offsetLeft-w.offsetLeft-(w.clientWidth-n.offsetWidth)/2}});
  return '<section class="wallx" aria-label="The wall">'+(L.length?'<div class="wx">'+rows.map((r,k)=>{const len=r.reduce((n,i)=>n+(i===0?1:[.62,.74,.66,.52][k])*(L[i].tag.length+1.6),0);return '<div style="--n:'+len.toFixed(1)+';--h:'+hs[k]+'%">'+r.map(i=>pc(L[i],i,k)).join('')+'</div>'}).join('')+'</div>':'<p class="wx-0">Nobody\'s up yet. Win a tourney and your name goes here.</p>')+'</section>'
    +cpWeek()+'<div class="cp-two even"><section class="kng big"><h3>Kings of C0VE</h3><p>Most award points. Legendary is worth 10, gold 6, silver 3 and bronze 1.</p>'+(h.top&&h.top.length?'<ol>'+h.top.map((t,i)=>'<li'+(t.uid===myUid()?' class="me"':'')+'><span>'+(i+1)+'</span>'+cpWho(t.uid,t.tag,t.av)+'<span class="hof-n">'+[3,2,1,0].filter(k=>t.n[k]).map(k=>'<i title="'+TIER4[k]+'">'+awSvg({ic:0,c:8,t:k})+t.n[k]+'</i>').join('')+'</span><b>'+num(t.p)+'</b></li>').join('')+'</ol>':'<p>No awards given out yet.</p>')
    +((h.eye||[]).length?'<h4>Best at calling it</h4><ol>'+h.eye.map((t,i)=>'<li><span>'+(i+1)+'</span>'+cpWho(t.uid,t.tag,t.av)+'<b>'+t.r+' of '+t.n+'</b></li>').join('')+'</ol>':'')+'</section><section class="dep res"><header><h3>Finished tourneys</h3></header>'+(D.length?'<ul>'+D.map(cpRow).join('')+'</ul>':'<p class="dep-0">Nothing has finished yet.</p>')+'</section></div>';
}
/* your awards, pinned to a denim jacket. The three on the front are on your card */
function cpJacket(l){
  if(!l.length)return note('No awards yet. Win a tourney and its award goes here and on your card.','<button class="btn sm" type="button" data-cpt="now">See what\'s on</button>');
  const pin=l.filter(a=>a.pin),rest=l.filter(a=>!a.pin),one1=(a,big)=>'<li><button type="button" data-awpin="'+esc(a.id)+'" aria-pressed="'+!!a.pin+'"><span class="aw-w">'+awSvg(a)+(a.x>1?'<i class="aw-x">x'+a.x+'</i>':'')+'</span><b>'+esc(a.n)+'</b><small>'+TIER4[a.t]+', '+esc(gTitle(a.g))+'<br>'+esc(a.cn)+', '+new Date(a.at).toLocaleDateString('en-US',{month:'short',day:'numeric'})+'</small><em>'+(big?'Take off':'Put on your card')+'</em></button></li>';
  return '<section class="jkt"><div class="jkt-f"><h3>On your card</h3><p>Pick up to 3. The first one also shows next to your name on the boards and in chat.</p><ul class="aws">'+pin.map(a=>one1(a,1)).join('')+Array.from({length:3-pin.length},()=>'<li class="jkt-0"><span>Empty spot</span></li>').join('')+'</ul></div>'+(rest.length?'<div class="jkt-b"><h3>The rest</h3><ul class="aws">'+rest.map(a=>one1(a)).join('')+'</ul></div>':'')+'</section>';
}
/* hosting: your place in a game's all-time board decides the best award you can give. You can always pick a smaller one */
const HN=['Last train home','Top floor only','Loser buys lunch','One more run','No brakes','Rent is due','Doors closing','Nobody sleeps','Out of service','Corner store rules','Street light hours','Third rail','Express only','Block vs block','The long way up','Sidewalk kings','After the bell','Two dollar bill','Stand clear','Rush hour','Late pass','Fire escape','Quarter water','Wrong side of the tracks'],HA=['Night owl','Block captain','Turnstile','Main character','Last one up','Hydrant','No days off','Rooftop','Express king','Loose change','Fresh paint','Third shift','Top bunk','Window seat','Front row','Cold pizza','Big keys','Side door'];
/* three ways to start in one tap. Everything can still be changed */
const HPRE=[['q','Quick bracket','1v1 rounds, 8 players, starts in 10 minutes'],['h','High score hour','Best run in one hour wins, starts in 5 minutes'],['w','The long one','Runs for 3 days, so everyone gets a turn']];
function cpForm(){
  if(!cpHost){COVE_ACCT.comp.host().then(h=>{cpHost=h||{};if(cpTab==='host'&&!cpId)cpPaint()}).catch(()=>{cpHost={}; cpPaint()});return note('Checking your places on the boards…')}
  const gs=Object.keys(cpHost).filter(c=>chGame(c));if(!gs.length){cpHost=null;return note('You host by being good at something. Get into the top 25 of any game\'s board and come back. A higher place lets you give a bigger award.','<a class="btn sm" href="#boards" data-go="boards">See the boards</a>')}
  const rs=a=>a[Math.floor(Math.random()*a.length)],d=cpF||(cpF={g:gs.sort((a,b)=>cpHost[b].tier-cpHost[a].tier)[0],fmt:'score',tier:-1,ic:Math.floor(Math.random()*36),c:Math.floor(Math.random()*8),c2:8,p:Math.floor(Math.random()*7),name:rs(HN),n:rs(HA),when:10,len:60,bo:1,max:16,pay:true});
  if(cpWant&&gs.includes(cpWant.g))Object.assign(d,{g:cpWant.g,name:cpWant.name.slice(0,28),tier:-1},cpWant.k==='q'?{fmt:'bracket',when:10,bo:1,max:8}:cpWant.k==='h'?{fmt:'score',when:5,len:60}:{fmt:'score',when:60,len:4320});cpWant=null;
  const h=cpHost[d.g];if(d.tier<0||d.tier>h.tier)d.tier=h.tier;
  const br=!!LIVE_G[d.g],sc=d.g!=='CV-011';if(!br)d.fmt='score';if(!sc)d.fmt='bracket';
  const seg=(k,l,v)=>l.map(([x,t,off])=>'<button class="chip sm" type="button" data-cpf="'+k+':'+x+'" aria-pressed="'+(String(v)===String(x))+'"'+(off?' disabled':'')+'>'+t+'</button>').join(''),dice=k=>'<button class="hst-d" type="button" data-cpdice="'+k+'" aria-label="Another name" title="Another name"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+AWI[26]+'" fill="currentColor" fill-rule="evenodd"/></svg></button>',canBr=gs.some(c=>LIVE_G[c]),canSc=gs.some(c=>c!=='CV-011');
  return '<div class="hpre">'+HPRE.map(([k,t,x])=>'<button type="button" data-cppre="'+k+'"'+(k==='q'?canBr?'':' disabled':canSc?'':' disabled')+'><b>'+t+'</b><small>'+x+'</small></button>').join('')+'</div><form class="cpf" id="cpForm"><div class="cpf-m"><section><h3>The tourney</h3><label>Name<span class="hst-n"><input class="search" name="name" maxlength="28" value="'+esc(d.name)+'" required>'+dice('name')+'</span></label><label>Game<select name="g">'+gs.map(c=>'<option value="'+c+'"'+(c===d.g?' selected':'')+'>'+esc(gTitle(c))+(cpHost[c].rk?' (you\'re #'+cpHost[c].rk+')':'')+'</option>').join('')+'</select></label>'
    +(d.g==='CV-009'?'<label>Track<select name="track">'+trackOpts()+'</select></label>':'')
    +'<div class="cpf-r"><span>How it works</span><div>'+seg('fmt',[['score',WINS_G.includes(d.g)?'Most wins':d.g==='CV-009'?'Fastest time':'Best score',!sc],['bracket','Bracket',!br]],d.fmt)+'</div></div>'
    +'<div class="cpf-r"><span>Starts in</span><div>'+seg('when',[[5,'5 min'],[10,'10 min'],[30,'30 min'],[60,'1 hour'],[180,'3 hours'],[1440,'1 day']],d.when)+'</div></div>'
    +(d.fmt==='score'?'<div class="cpf-r"><span>Runs for</span><div>'+seg('len',[[30,'30 min'],[60,'1 hour'],[180,'3 hours'],[1440,'1 day'],[4320,'3 days']],d.len)+'</div></div>':'<div class="cpf-r"><span>Each round</span><div>'+seg('bo',[[1,'1 game'],[3,'Best of 3']],d.bo)+'</div></div>'+(d.g==='CV-015'?'<label>Which game<select name="pg"><option value="">A different one each match</option>'+Object.entries(PGN).map(([k,t])=>'<option value="'+k+'"'+(d.pg===k?' selected':'')+'>'+t+'</option>').join('')+'</select></label>':'')+'<div class="cpf-r"><span>Most players</span><div>'+seg('max',[[4,4],[8,8],[16,16],[32,32]],d.max)+'</div></div>')
    +'<div class="cpf-r"><span>Coins</span><div>'+seg('pay',[['true','Yes'],['false','No']],d.pay)+'<small class="set-note">C0VE pays them, not you: '+TIER_PER[d.tier]+' per player, up to '+num(TIER_CAP[d.tier])+', split between the top 3.</small></div></div>'
    +'</section><section><h3>The award</h3><label>Award name<span class="hst-n"><input class="search" name="n" maxlength="20" value="'+esc(d.n)+'" required>'+dice('n')+'</span></label>'
    +'<div class="cpf-r"><span>Size</span><div class="cpf-t">'+TIER4.map((t,i)=>'<button type="button" data-cpf="tier:'+i+'" aria-pressed="'+(d.tier===i)+'"'+(i>h.tier?' disabled':'')+'>'+awSvg({ic:d.ic,c:d.c,c2:d.c2,p:d.p,t:i})+'<b>'+t+'</b><small>'+(i>h.tier?'For '+TIER_PLACE[i]:'Needs '+TIER_MIN[i]+' players')+'</small></button>').join('')+'</div></div>'
    +awPick(d,'data-cpf')
    +'</section></div><aside class="hst"><div id="cpPrev" aria-live="polite"></div><button class="btn" type="submit">Post it</button><p class="fr-msg" role="status"></p><p class="hst-s">You can play in your own tourney, but the award and coins go to the best player who isn\'t you. If too few people play, the award drops a size.</p></aside></form>';
}
/* icon, paint and pattern pickers */
const awPick=(d,at)=>'<div class="cpf-r"><span>Icon</span><div class="cpf-i">'+AWI.map((p,i)=>'<button type="button" '+at+'="ic:'+i+'" aria-pressed="'+(d.ic===i)+'" aria-label="'+AW_NAME[i]+'"><svg viewBox="0 0 24 24"><path d="'+p+'" fill="currentColor" fill-rule="evenodd"/></svg></button>').join('')+'</div></div>'
    +'<div class="cpf-r"><span>Paint</span><div class="cpf-c">'+AWC.map((c,i)=>'<button type="button" '+at+'="c:'+i+'" aria-pressed="'+(d.c===i)+'" aria-label="Color '+(i+1)+'" style="background:'+c+'"></button>').join('')+'</div></div>'
    +'<div class="cpf-r"><span>Pattern</span><div class="cpf-pt">'+PATS.map((p,i)=>'<button type="button" '+at+'="p:'+i+'" aria-pressed="'+(d.p===i)+'">'+awSvg({ic:d.ic,c:d.c,c2:d.c2,p:i,t:0})+'<small>'+p+'</small></button>').join('')+'</div></div>'
    +(d.p?'<div class="cpf-r"><span>Second paint</span><div class="cpf-c">'+AWC.map((c,i)=>'<button type="button" '+at+'="c2:'+i+'" aria-pressed="'+(d.c2===i)+'" aria-label="Second color '+(i+1)+'" style="background:'+c+'"></button>').join('')+'</div></div>':'');
/* the poster as it'll look on the wall, while you make it */
function cpPrev(){
  const e=$('#cpPrev'),d=cpF;if(!e||!d)return;const g=chGame(d.g),st=new Date(Date.now()+d.when*60000);
  e.innerHTML='<div class="fp up" style="--c:'+AWC[d.c]+';--tear:'+tear('prev',4,14)+'"><div class="fp-i"><h3>'+esc(d.name||'Your tourney')+'</h3><span class="cp-g">'+(g?cover(g,true):'')+'</span><p><b>'+esc(gTitle(d.g))+'</b><br>'+esc(cpRule({fmt:d.fmt,g:d.g,bo:d.bo,max:d.max,pg:d.pg,track:d.track}))+'<br>'+st.toLocaleDateString('en-US',{weekday:'long'})+', '+st.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})+'</p><div class="cp-a big">'+awSvg({ic:d.ic,c:d.c,c2:d.c2,p:d.p,t:d.tier,n:d.n})+'<b>'+esc(d.n||'Your award')+'</b><small>'+TIER4[d.tier]+' '+TIER_IS[d.tier].toLowerCase()+(d.pay?', coins up to '+num(TIER_CAP[d.tier]):'')+'</small></div></div></div>';
}
const cpErr=e=>{const c=String(e&&e.message||e);return /cove-name/.test(c)?'Pick different names. They need at least 3 letters and have to be clean.':/onelive/.test(c)?'You already have one going. Wait for it to finish.':/week3/.test(c)?'You can host 3 tourneys a week.':/norank/.test(c)?'You need to be in the top 25 of that game.':/full/.test(c)?'It\'s full.':/started/.test(c)?'It already started.':/gone/.test(c)?'That tourney is over.':/muted|banned/.test(c)?'You can\'t do that right now.':'That didn\'t work. Try again.'};
/* open a game and watch someone else's match in it */
function watchMatch(g,code){
  openGame(g);let n=0;const t=setInterval(()=>{n++;if(!plGame||plGame.code!==g||player.hidden||n>60){clearInterval(t);return}let d=null;try{d=frame.contentDocument}catch(e){}if(!d||!d.body||d.readyState==='loading'||n<4||!d.querySelector('[data-act]'))return;clearInterval(t);const b=d.createElement('button');b.type='button';b.hidden=true;b.dataset.code=code;b.dataset.act='watch';(d.querySelector('#app')||d.body).append(b);b.click();setTimeout(()=>b.remove(),50)},500);
}
document.addEventListener('input',e=>{const f=e.target.closest&&e.target.closest('#cpForm');if(!f||!cpF)return;const n=e.target.name;if(n==='name'||n==='n'){cpF[n]=e.target.value;cpPrev()}});
document.addEventListener('change',e=>{const f=e.target.closest&&e.target.closest('#cpForm');if(!f||!cpF)return;if(e.target.name==='g'){cpF.g=e.target.value;cpF.tier=-1;cpPaint()}if(e.target.name==='track')cpF.track=e.target.value;if(e.target.name==='pg')cpF.pg=e.target.value;cpPrev()});
document.addEventListener('submit',async e=>{if(e.target.id!=='cpForm')return;e.preventDefault();const d=cpF,b=e.target.querySelector('[type=submit]'),m=e.target.querySelector('.fr-msg'),tr=e.target.elements.track;b.disabled=true;
  try{const id=await COVE_ACCT.comp.make({g:d.g,name:d.name,fmt:d.fmt,tier:d.tier,aw:{n:d.n,ic:d.ic,c:d.c,c2:d.c2,p:d.p},start:Date.now()+d.when*60000,len:d.len,bo:d.bo,max:d.max,pay:d.pay,pg:d.pg||'',track:tr?tr.value:''});cpF=null;cpTab='now';cpId=id;cpD=null;AU.ping&&AU.ping();toast({i:'crown',p:1,a:'Your tourney is up',b:'It\'s on the Compete tab and in the live feed'});cpPaint();cpLoad(true);scrollTo(0,0)}catch(x){m.textContent=cpErr(x);b.disabled=false}});
document.addEventListener('click',async e=>{
  const q=s=>e.target.closest(s);let b;
  if(b=q('[data-cpidea]')){const[g,k]=b.dataset.cpidea.split(':');cpWant={g,k,name:b.closest('.pst').querySelector('.ps-t b').textContent};cpTab='host';cpId='';cpHost=null;cpF=null;scrollTo(0,0);AU.tick();cpPaint();cpLoad(true);return}
  if(b=q('[data-cpt]')){cpWant=null;cpTab=b.dataset.cpt;cpId='';if(TAB!=='compete')nav('compete');scrollTo(0,0);if(cpTab!=='host')cpF=null;else cpHost=null;if(cpTab==='awards'){MEMO.delete('aw|'+myUid());AWS.delete(myUid())}AU.tick();cpPaint();cpLoad(true);return}
  if(b=q('[data-cpf]')){const[k,v]=b.dataset.cpf.split(':');if(cpF){cpF[k]=k==='fmt'?v:k==='pay'?v==='true':+v;AU.tick();const y=scrollY;cpPaint();scrollTo(0,y)}return}
  if(b=q('[data-cpj]')){b.disabled=true;try{await COVE_ACCT.comp.join(b.dataset.cpj,true);AU.tick();toast({a:'You\'re in',b:'C0VE tells you when it starts'});chatTick();await cpLoad(true)}catch(x){toast({a:cpErr(x)});b.disabled=false}return}
  if(b=q('[data-cpleave]')){b.disabled=true;try{await COVE_ACCT.comp.join(b.dataset.cpleave,false)}catch(x){toast({a:cpErr(x)})}cpLoad(true);return}
  if(b=q('[data-cpoff]')){if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Sure? Tap again';return}try{await COVE_ACCT.comp.cancel(b.dataset.cpoff)}catch(x){toast({a:cpErr(x)})}cpId='';cpLoad(true);return}
  if(b=q('[data-cpgo]')){const t=CH.tm.find(x=>x.id===cpId&&x.code===b.dataset.cpgo);const N=cpD.br.length,i=cpD.br.findIndex(r=>r.some(m=>m.code===b.dataset.cpgo)),m=i<0?null:cpD.br[i].find(m=>m.code===b.dataset.cpgo),u=m&&(m.a===myUid()?m.b:m.a),q=u&&cpD.p[u]||['Your opponent',0],sc=m?(m.a===myUid()?m.s:[m.s[1],m.s[0]]):[0,0];enterMatch(t?matchOfT(t):{kind:'comp',id:cpId,g:cpD.g,code:b.dataset.cpgo,vs:q[0],uid:u,av:q[1],bo:cpD.bo||1,sc,gm:1+sc[0]+sc[1],name:cpD.name,rd:N-i});return}
  if(q('[data-cpall]')){cpAll=!cpAll;cpPaint();return}
  if(b=q('[data-cpcall]')){if(!cpD)return;b.disabled=true;try{cpD=await COVE_ACCT.comp.call(cpD.id,b.dataset.cpcall);SFX.slap();cpPaint()}catch(x){toast({a:/started/.test(String(x))?'Too late, it already started':cpErr(x)});cpLoad(true)}return}
  if(b=q('[data-cpdice]')){const k=b.dataset.cpdice,l=k==='name'?HN:HA,i=b.parentNode.querySelector('input');let v;do v=l[Math.floor(Math.random()*l.length)];while(v===cpF[k]);cpF[k]=v;i.value=v;AU.tick();cpPrev();return}
  if(b=q('[data-cppre]')){const k=b.dataset.cppre,gs=Object.keys(cpHost||{}).filter(c=>chGame(c)).sort((x,y)=>cpHost[y].tier-cpHost[x].tier),ok=k==='q'?gs.filter(c=>LIVE_G[c]):gs.filter(c=>c!=='CV-011');if(!cpF||!ok.length)return;if(!ok.includes(cpF.g)){cpF.g=ok[0];cpF.tier=-1}Object.assign(cpF,k==='q'?{fmt:'bracket',when:10,bo:1,max:8}:k==='h'?{fmt:'score',when:5,len:60}:{fmt:'score',when:60,len:4320});AU.tick();cpPaint();return}
  if(b=q('[data-cpw]')){watchMatch(cpD.g,b.dataset.cpw);return}
  if(b=q('[data-cpp]')){const u=b.dataset.cpp;if(!PEOPLE.has(u))PEOPLE.set(u,{uid:u,tag:b.dataset.tag||b.textContent,av:+b.dataset.av||0});peek(u,b);return}
  if(b=q('[data-cpopen]')){cpId=b.dataset.cpopen;cpD=null;cpTab='now';CH.keep=null;CH.box=false;CH.open=null;chPaint();if(TAB!=='compete')nav('compete');cpPaint();cpLoad(true);return}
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
function socialIn(){skyPut();if(CH.open&&CH.open.startsWith('t:')&&!CH.tm.some(t=>'t:'+t.id===CH.open))CH.open=null;if(!CH.open&&innerWidth>900){CH.nf=CH.seen;CH.open='all'}CH.box=false;CH.ordK='';chPaint();dnPaint();chatTick();if(!ONL)loadOnl().then(scnPaint)}
function competeIn(){skyPut();if(!CH.box)CH.open=null;cpLoad(true);cpPaint()}
function cpGoTab(){chBadge();if(TAB!=='social'&&TAB!=='compete'&&!CH.box)CH.open=null;const b=$('#chatBox');if(b&&TAB==='social'){CH.box=false;b.hidden=true}}
addEventListener('cove:auth',()=>{Object.assign(CH,{open:null,c:{},ix:{},pod:null,duels:[],tm:[],first:true,out:0,re:null,tray:0,share:''});CPS=null;CPH=null;cpHost=null;cpCan=null;cpWant=null;cpF=null;cpHall=null;DMH.clear();AWS.clear();setTimeout(()=>{chatTick();if(ACCT.user)awLoad(myUid());chPaint();if(TAB==='social')socialIn();if(TAB==='compete')competeIn()},2200);chBadge()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)chatTick()});
setInterval(()=>{if(TAB==='compete'&&!document.hidden)$$('#t-compete [data-w]').forEach(w=>{const c=(cpId&&cpD?[cpD]:[]).concat(CPS||[]).find(x=>x.id===w.dataset.w);if(c){const t=cpWhen(c);if(w.textContent!==t)w.textContent=t}})},1000);

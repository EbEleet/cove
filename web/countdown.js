/* The opening countdown. Until OPEN, this is the whole site: a shut roller gate with the time left painted on it.
   It writes its own page and hides everything after it (the hub is still in the file, but the browser never builds or runs it).
   From OPEN on it does nothing, so the hub loads as usual with no push needed. To take it down early or for good, remove its
   script tag from index.html and rebuild. It goes by the real time (clock.js), not the player's clock. */
(function(){
var OPEN=Date.UTC(2027,0,4,13,30);   /* Monday, January 4, 2027, 8:30 AM in New York */
var real=function(){return window.COVE_CLOCK?COVE_CLOCK.real():Date.now()};
if(real()>=OPEN)return;
/* the trailer on the TV in the corner. small is a silent copy with the black bars cut off, for the TV; file is the real one, only
   loaded when someone clicks. Both are in this repo: jsDelivr first (it streams, and at is the commit that added them, so nothing old is
   cached), then GitHub. If neither loads, the TV never shows */
var TV={name:'Brackwater',line:'Coming soon: Brackwater',small:'web/trailer/brackwater-tv.mp4',file:'web/trailer/brackwater.mp4',at:'78357ebfaecd0b8654b72feb44d92f6847994ced'};
var URL_='__COVE_URL__',U=['days','hours','minutes','seconds'];
var FAM='&quot;Sedgwick Ave Display&quot;,&quot;Saira Stencil One&quot;,Impact,sans-serif';
var CSS=`
*{box-sizing:border-box;margin:0}html,body{height:100%}body{overflow:hidden;background:#0d0e0a;color:#f0ead4;font:400 18px/1.4 "Saira Stencil One",Impact,"Arial Narrow",sans-serif;-webkit-font-smoothing:antialiased}
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.cd{position:fixed;inset:0;overflow:hidden}
.cd .in{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:20px;padding:24px;text-align:center;visibility:hidden;background:radial-gradient(ellipse at 50% 38%,rgba(255,196,110,.34),transparent 62%),repeating-linear-gradient(0deg,transparent 0 33px,rgba(0,0,0,.42) 33px 36px),repeating-linear-gradient(90deg,transparent 0 87px,rgba(0,0,0,.24) 87px 90px),#3b3326}
.cd.open .in{visibility:visible}.in .piece{height:min(38vh,46vw);width:auto;max-width:92vw}.in p{font-size:clamp(24px,3.4vw,42px);text-transform:uppercase}
.go{display:inline-block;padding:15px 34px 13px;border:3px solid #fbfaf6;border-radius:12px;background:#e08a2c;color:#17130c;font:inherit;font-size:26px;line-height:1.1;text-transform:uppercase;text-decoration:none;cursor:pointer;box-shadow:0 6px 0 rgba(0,0,0,.5)}.go:hover{background:#f2a147}.go:active{transform:translateY(4px);box-shadow:0 2px 0 rgba(0,0,0,.5)}.go:focus-visible{outline:4px solid #fbfaf6;outline-offset:4px}
.sh{position:absolute;inset:0;display:grid;grid-template-rows:auto auto 1fr auto;justify-items:center;align-items:center;gap:clamp(4px,1.6vh,18px);padding:max(3vh,18px) 46px 74px;
 background:radial-gradient(ellipse at 50% 42%,rgba(255,240,200,.13),transparent 58%),linear-gradient(180deg,rgba(0,0,0,.42),transparent 22%,transparent 62%,rgba(0,0,0,.5)),
 repeating-linear-gradient(180deg,#5d6345 0 2px,#474c34 7px,#3a3f2a 26px,#2b2f1f 36px,#14160e 37px 40px)}
.sh::before,.sh::after{content:"";position:absolute;top:0;bottom:0;width:26px;background:linear-gradient(90deg,#15170f,#6d7157 30%,#3a3d2c 58%,#0f110a);box-shadow:0 0 18px rgba(0,0,0,.8)}.sh::before{left:0}.sh::after{right:0}
.sh>*{position:relative}
.hd{font-weight:400;font-size:clamp(25px,min(5vw,8.6vh),84px);line-height:1.02;text-align:center;text-transform:uppercase;text-wrap:balance;color:#fbf6e6;text-shadow:0 .055em 0 #0c0d08,0 0 .5em rgba(0,0,0,.55)}
.sh .piece{display:block;height:min(21vh,30vw);width:auto;max-width:100%;margin:-1vh 0 -2.5vh}
.p-s{fill:#c49c6d}.p-e{fill:#0e0f0a;stroke:#0e0f0a}.p-r{fill:#0e0f0a;stroke:#0e0f0a}.p-l{fill:#fbfaf6;stroke:#fbfaf6}.p-d{fill:#c49c6d;stroke:#0e0f0a}.s0{stop-color:#fff}.s1{stop-color:#d8c9b4}.s2{stop-color:#8b6a4a}.p-s.drip,.drip .p-s{opacity:.9}
.tm{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(4px,1.6vw,26px);width:min(1600px,100%);align-self:center}
.u{display:grid;justify-items:center;min-width:0}.u svg{display:block;width:100%;height:auto;max-height:36vh;overflow:visible}
.u text{font-size:190px;text-anchor:middle;stroke-linejoin:round}
.u .a{fill:#0c0d08;stroke:#0c0d08;stroke-width:40px}.u .b{fill:#fbfaf6;stroke:#fbfaf6;stroke-width:21px}.u .c{fill:#e08a2c}.u .d{fill:url(#cdg)}
.u small{margin-top:-2px;font-size:clamp(14px,2.1vw,27px);line-height:1.1;color:#efe7cf;text-shadow:0 2px 0 rgba(0,0,0,.65)}
.u.tk svg{animation:tk .22s ease-out}@keyframes tk{from{transform:scale(1.045)}}
.nt{max-width:100%;padding:12px 28px 9px;background:#f3ecd9;color:#1a1610;text-align:center;transform:rotate(-1.2deg);box-shadow:4px 6px 0 rgba(0,0,0,.42)}
.nt::before,.nt::after{content:"";position:absolute;top:-10px;width:74px;height:22px;background:rgba(214,190,140,.86)}.nt::before{left:-22px;transform:rotate(-31deg)}.nt::after{right:-22px;transform:rotate(29deg)}
.nt b{display:block;font-weight:400;font-size:clamp(20px,2.7vw,36px);line-height:1.12;text-wrap:balance}
.bt{position:absolute!important;left:0;right:0;bottom:0;height:52px;background:linear-gradient(180deg,#83886a,#4c503a 18%,#2a2d1f 60%,#0c0d08 62%,#1a1a17);box-shadow:0 -6px 14px rgba(0,0,0,.45)}
.lk{position:absolute;left:50%;top:-18px;width:52px;height:66px;margin-left:-26px;padding:0;border:0;background:none;cursor:pointer;transform-origin:50% 12px}.lk svg{display:block;width:100%;height:100%}.lk:focus-visible{outline:3px solid #fbfaf6;outline-offset:3px;border-radius:6px}
.sh.rat{animation:rat .34s}@keyframes rat{20%{transform:translateY(-5px)}45%{transform:translateY(3px)}70%{transform:translateY(-2px)}}.sh.rat .lk{animation:lk .5s}@keyframes lk{25%{rotate:16deg}55%{rotate:-11deg}80%{rotate:5deg}}
/* the last ten seconds: one big number, and the gate starts to shake */
.cd.fin .tv,.cd.fin .nt,.cd.fin #u0,.cd.fin #u1,.cd.fin #u2,.cd.fin .u small{display:none}.cd.fin .sh .tm{display:flex;justify-content:center;align-self:center;width:100%;max-width:none;margin:0}.cd.fin .u svg,.cd.fin.tvon .u svg{width:min(78vw,72vh);max-height:50vh;margin-top:4vh}.cd.fin .u.tk svg{animation:slam .42s cubic-bezier(.2,1.3,.4,1)}@keyframes slam{from{transform:scale(1.75);opacity:0}}
.cd.fin .sh.jolt{animation:rat .3s}.cd.fin .sh.jolt .lk{animation:lk .45s}
/* zero: the lock pops off, the tape snaps in two, the gate catches once and rolls up, and the piece gets sprayed on the wall behind it */
.cd.open .sh{animation:roll 2s .5s cubic-bezier(.55,0,.3,1) both;pointer-events:none}@keyframes roll{0%{transform:none}6%{transform:translateY(-3%)}11%{transform:translateY(-1.500%)}17%{transform:translateY(-6%)}23%{transform:translateY(-5%)}100%{transform:translateY(-103%)}}
.cd.open .lk{transform:translateY(120px) rotate(40deg);opacity:0;transition:transform .5s ease-in,opacity .15s .35s}.cd.open .tm,.cd.open .hd{opacity:0;transition:opacity .16s}
.sh>.tp.hl{clip-path:polygon(0 -20%,50.400% -20%,48.700% 25%,50.600% 55%,49.200% 120%,0 120%)}.sh>.tp.hr{clip-path:polygon(50.400% -20%,100% -20%,100% 120%,49.200% 120%,50.600% 55%,48.700% 25%)}
.cd.open .tp.hl{animation:tl .95s cubic-bezier(.5,0,.9,.6) both}.cd.open .tp.hr{animation:tr .95s cubic-bezier(.5,0,.9,.6) both}@keyframes tl{80%{opacity:1}to{opacity:0;translate:-14vw 118vh;rotate:-34deg}}@keyframes tr{80%{opacity:1}to{opacity:0;translate:14vw 118vh;rotate:34deg}}
.cd.open #cdIn{animation:hit .5s 1.55s cubic-bezier(.2,1.45,.4,1) both}@keyframes hit{from{transform:scale(1.7) rotate(-5deg);opacity:0}}
.cd.open .in p{animation:up .4s 2.05s ease-out both}.cd.open .go{animation:up .4s 2.3s ease-out both}@keyframes up{from{transform:translateY(26px);opacity:0}}
.cd.open .in{animation:lamp 1s .9s both}@keyframes lamp{0%{filter:brightness(.25)}22%{filter:brightness(1.25)}30%{filter:brightness(.4)}46%{filter:brightness(1.35)}100%{filter:none}}
#cdIn{position:relative;display:block}#cdIn i{position:absolute;left:50%;top:50%;width:var(--w);height:var(--w);margin:calc(var(--w)/-2);border-radius:50%;background:var(--c);opacity:0}.cd.open #cdIn i{animation:fleck 1.1s calc(1.62s + var(--d)) cubic-bezier(.1,.8,.3,1) both}@keyframes fleck{0%{transform:translate(0,0) scale(.2);opacity:1}55%{opacity:1}100%{transform:translate(var(--x),var(--y)) scale(1);opacity:0}}
/* the opening's caution tape (same colors, stripes and letters as .ct in wall.css), always with the plain words, behind everything else: one long strip low down and one over each top corner */
.sh>.tp{position:absolute;left:-4%;width:108%;height:clamp(32px,6.4vh,58px);display:flex;align-items:center;justify-content:center;overflow:hidden;background:#6e7340;color:#f0ead4;font-size:clamp(17px,3.2vh,29px);line-height:1;letter-spacing:.07em;white-space:nowrap;text-transform:uppercase;box-shadow:0 6px 0 rgba(0,0,0,.4);pointer-events:none}
.tp span{padding:0 .9em}.tp i{flex:none;width:2.4em;align-self:stretch;background:repeating-linear-gradient(-45deg,#f0ead4 0 10px,#6e7340 10px 20px)}
.sh>.tp.a{bottom:calc(52px + min(6.5vh,58px));transform:rotate(2.6deg)}
.sh>.tp.b,.sh>.tp.c{top:clamp(44px,10vh,100px);width:clamp(250px,38vw,560px)}.sh>.tp.b{left:0;transform:translateX(-27%) rotate(-33deg)}.sh>.tp.c{left:auto;right:0;transform:translateX(27%) rotate(33deg)}
@media(max-width:700px){.sh>.tp.b,.sh>.tp.c{top:34px;width:210px;height:26px;font-size:15px}.sh>.tp.a{bottom:88px}}
/* the TV: sits on the bottom rail in the corner, with its line painted on the gate above it */
.tv{position:absolute!important;right:44px;bottom:52px;width:min(23vw,43vh,440px);text-align:center}.tv[hidden]{display:none}
.tv p{margin:0 -30px 9px;font:400 clamp(18px,min(2.1vw,3.9vh),38px)/1 "Sedgwick Ave Display","Saira Stencil One",Impact,sans-serif;color:#ffb347;text-transform:uppercase;white-space:nowrap;transform:rotate(-2deg);text-shadow:0 2px 0 #0c0d08,2px 0 0 #0c0d08,-2px 0 0 #0c0d08,0 -2px 0 #0c0d08,0 5px 0 rgba(0,0,0,.5)}
.tvb{position:relative;display:block;width:100%;padding:4% 4% 9%;border:3px solid #0c0d08;border-radius:12px 12px 8px 8px;background:linear-gradient(180deg,#6b5136,#4a3622 55%,#33240f);box-shadow:inset 0 2px 0 rgba(255,225,170,.35),0 6px 16px rgba(0,0,0,.6);cursor:pointer;font:inherit;color:#f0ead4}
.tvb:focus-visible{outline:4px solid #fbfaf6;outline-offset:3px}.tvb:hover{background:linear-gradient(180deg,#7d6041,#584129 55%,#3d2b13)}
.tvs{position:relative;display:block;aspect-ratio:1280/536;overflow:hidden;border:3px solid #0c0d08;border-radius:9px;background:#000}.tvs video{display:block;width:100%;height:100%;object-fit:cover}
.tvs::after{content:"";position:absolute;inset:0;background:linear-gradient(160deg,rgba(255,255,255,.17),transparent 32%);pointer-events:none}
.tvl{position:absolute;left:5%;right:5%;bottom:0;height:12.500%;display:flex;align-items:center;justify-content:space-between;font-size:clamp(12px,1.05vw,16px);line-height:1}.tvl i{width:30px;height:9px;background:repeating-linear-gradient(90deg,#17100a 0 3px,transparent 3px 6px)}
.big{position:fixed;inset:0;z-index:9;display:grid;place-items:center;padding:20px;background:rgba(6,7,4,.94)}.big[hidden]{display:none}.big video{display:block;width:min(94vw,calc((100vh - 110px)*16/9));aspect-ratio:16/9;background:#000;border:3px solid #fbfaf6;border-radius:8px}
.big p{margin-top:10px;text-align:center}.big p:empty{display:none}.big button{margin-top:12px;padding:10px 24px 8px;border:2px solid #fbfaf6;border-radius:9px;background:#e08a2c;color:#17130c;font:inherit;cursor:pointer;justify-self:center}.big button:focus-visible{outline:3px solid #fbfaf6;outline-offset:3px}
.cd.tvon .sh .piece{height:min(16vh,30vw)}.cd.tvon .hd{font-size:clamp(25px,min(5vw,7.4vh),84px)}.cd.tvon .u svg{max-height:25vh}.cd.tvon .tm{align-self:start;width:min(1240px,100%)}
@media(max-width:700px),(max-aspect-ratio:1/1){.cd.tvon .sh{grid-template-rows:auto auto auto 1fr auto}.cd.tvon .tm{grid-template-columns:repeat(4,minmax(0,1fr));gap:2px;margin-top:6px}.cd.tvon .u small{font-size:14px}.cd.tvon .sh .piece{height:min(17vh,46vw)}.tv{position:relative!important;right:auto;bottom:auto;width:min(290px,76vw,40vh)}.tv p{margin:0 -40px 10px;font-size:clamp(22px,7vw,31px)}.tvl{font-size:14px}}
@media(max-height:610px) and (min-width:701px){.tv{width:min(23vw,36vh)}.cd.tvon .u svg{max-height:21vh}.tv p{margin-bottom:6px;font-size:18px}}
@media(max-height:460px) and (min-width:461px){.tv p{font-size:15px;margin:0 -20px 4px}.tv{width:min(21vw,40vh)}.tvl i{display:none}.tvl{justify-content:center}.cd.tvon .sh .piece{display:none}}
@media(max-width:700px){.sh{padding:22px 26px 78px}.sh::before,.sh::after{width:14px}.sh .piece{height:min(20vh,50vw)}.hd{font-size:clamp(25px,8.4vw,44px)}.tm{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 8px;max-width:400px}.u svg{max-height:20vh}.u small{font-size:17px}.nt{padding:13px 18px 10px}}
@media(max-height:460px){.sh{gap:2px;padding-top:8px}.sh .piece{display:none}.nt{padding:7px 20px 5px}.u svg{max-height:38vh}}
@media(prefers-reduced-motion:reduce){.u.tk svg,.sh.rat,.sh.rat .lk{animation:none}
 .cd.fin .u.tk svg,.cd.fin .sh.jolt,.cd.fin .sh.jolt .lk,.cd.open .in,.cd.open #cdIn,.cd.open .in p,.cd.open .go,.cd.open .tp{animation:none!important}.cd.open .sh{animation:none;transform:translateY(-103%)}#cdIn i{display:none}}
`;
/*@piece@*/
function txt(c,dy){return '<text class="'+c+'" x="125" y="'+(158+(dy||0))+'" font-family="'+FAM+'">0</text>'}
function tape(k,n){for(var h='',w=['Caution','Do not cross'],i=0;i<n;i++)h+='<span>'+w[i%2]+'</span><i></i>';return '<div class="tp '+k+'" aria-hidden="true">'+h+'</div>'}
function unit(n,i){return '<div class="u" id="u'+i+'"><svg viewBox="0 0 250 196" focusable="false"><g transform="rotate('+[-3,2,-1.5,2.5][i]+' 125 100)">'+txt('a',7)+txt('a')+txt('b')+txt('c',4)+txt('d')+'</g></svg><small>'+n+'</small></div>'}
document.write('<title>C0VE</title><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Saira+Stencil+One&family=Sedgwick+Ave+Display&display=swap" rel="stylesheet" id="cdF"><style>'+CSS+'</style></head><body>'
 +'<main class="cd" id="cd"><div class="in"><span id="cdIn" aria-hidden="true"></span><p>Version 1.2.0 is out</p><a class="go" id="cdGo" href="#">Go in</a></div>'
 +'<div class="sh" id="cdSh">'+tape('b',5)+tape('c',5)+tape('a',16)+'<h1><span class="vh">C0VE</span><span id="cdP" aria-hidden="true"></span></h1>'
 +'<h2 class="hd">Version 1.2.0 releases in:</h2>'
 +'<div class="tm" aria-hidden="true"><svg width="0" height="0" style="position:absolute"><defs><linearGradient id="cdg" x1="0" y1="30" x2="0" y2="165" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff3c9"/><stop offset=".5" stop-color="#f7b04b"/><stop offset="1" stop-color="#d9661c"/></linearGradient></defs></svg>'+U.map(unit).join('')+'</div>'
 +'<div class="tv" id="cdTv" hidden><p>'+TV.line+'</p><button class="tvb" id="cdTvb" type="button" aria-label="Watch the '+TV.name+' trailer with sound"><span class="tvs"><video id="cdV" muted loop playsinline></video></span><span class="tvl"><i></i>Watch with sound<i></i></span></button></div>'
 +'<div class="nt"><b>Monday, January 4 at 8:30 AM</b><span class="vh" id="cdT" role="timer"></span></div>'
 +'<div class="bt"><button class="lk" id="cdLk" type="button" aria-label="Rattle the gate"><svg viewBox="0 0 52 66" aria-hidden="true"><path d="M13 32V18a13 13 0 0 1 26 0v14" fill="none" stroke="#0c0d08" stroke-width="12"/><path d="M13 32V18a13 13 0 0 1 26 0v14" fill="none" stroke="#c9ccc4" stroke-width="7"/><rect x="3" y="28" width="46" height="35" rx="6" fill="#d99a2b" stroke="#0c0d08" stroke-width="3"/><path d="M6 36h40" stroke="#f6cf7c" stroke-width="3"/><circle cx="26" cy="44" r="5" fill="#0c0d08"/><path d="M26 44v10" stroke="#0c0d08" stroke-width="5" stroke-linecap="round"/></svg></button></div></div><div class="big" id="cdBig" role="dialog" aria-modal="true" aria-label="'+TV.name+' trailer" hidden><div style="display:grid"><video id="cdBv" controls playsinline></video><p id="cdBm" role="status"></p><button type="button" id="cdBx">Close</button></div></div></main>');
/* everything after this point in the file turns into hidden plain text */
document.write('<plaintext hidden style="display:none">');
var $=function(i){return document.getElementById(i)},last=[],timer=0,was=-1;
/* the paint that flies off the piece when it lands */
var FL='';for(var q=0;q<34;q++){var an=q/34*6.283+Math.random()*.3,di=24+Math.random()*26;FL+='<i style="--x:'+(Math.cos(an)*di*1.25).toFixed(1)+'vw;--y:'+(Math.sin(an)*di*.8).toFixed(1)+'vw;--w:'+(5+Math.random()*17).toFixed(0)+'px;--d:'+(Math.random()*.12).toFixed(2)+'s;--c:'+['#e08a2c','#fbfaf6','#ffb347','#8b9152'][q%4]+'"></i>'}
/* cuts each strip of tape in two so the halves can fall */
function snap(){var L=[].slice.call(document.querySelectorAll('.sh>.tp'));L.forEach(function(t){var r=t.cloneNode(true);t.classList.add('hl');r.classList.add('hr');t.parentNode.insertBefore(r,t.nextSibling)})}
function paint(){$('cdP').innerHTML=piece('C0VE',true,'cp');$('cdIn').innerHTML=FL+piece('C0VE',true,'ci')}
/* the letters are spaced by measuring them, so paint again once the font is really here */
function refont(){if(document.fonts&&document.fonts.load)document.fonts.load('100px "Sedgwick Ave Display"').then(paint,function(){})}
paint();refont();$('cdF').addEventListener('load',refont);addEventListener('load',refont);
function set(i,v){if(last[i]===v)return;var e=$('u'+i),t=e.querySelectorAll('text');for(var k=0;k<t.length;k++)t[k].textContent=v;e.querySelector('small').textContent=+v===1?U[i].slice(0,-1):U[i];
 if(last[i]!==undefined){e.classList.remove('tk');void e.offsetWidth;e.classList.add('tk')}last[i]=v}
function two(n){return (n<10?'0':'')+n}
function tick(){
 var s=Math.max(0,Math.ceil((OPEN-real())/1000)),d=Math.floor(s/86400),h=Math.floor(s/3600)%24,m=Math.floor(s/60)%60;
 var fin=s>0&&s<=10;set(0,String(d));set(1,two(h));set(2,two(m));
 if(fin&&s!==was){$('cd').classList.add('fin');if(s<6){var g=$('cdSh');g.classList.remove('jolt');void g.offsetWidth;g.classList.add('jolt')}}was=s;
 set(3,fin?String(s):two(s%60));
 var say=d+' days, '+h+' hours and '+m+' minutes left';if($('cdT').textContent!==say)$('cdT').textContent=say;
 if(s<=0){clearInterval(timer);snap();$('cdSh').classList.remove('jolt','rat');$('cd').classList.add('open');$('cdV').pause();$('cdBv').pause();$('cdBig').hidden=true;$('cdSh').inert=true;setTimeout(function(){$('cdGo').focus()},2750)}
}
var go=$('cdGo');if(/^https:/.test(URL_)){go.href=URL_;go.target='_top'}else go.onclick=function(e){e.preventDefault();location.reload()};
$('cdSh').onclick=function(){var x=this;x.classList.remove('rat');void x.offsetWidth;x.classList.add('rat')};
/* plays a file from jsDelivr, or, if that fails, fetches it whole from GitHub and plays it from memory (GitHub doesn't send videos as videos) */
function reel(v,file,ok,bad){
 var once=0;
 v.addEventListener('loadeddata',ok,{once:true});
 v.addEventListener('error',function(){
  if(once++){bad();return}
  fetch('https://raw.githubusercontent.com/EbEleet/cove/main/'+file).then(function(r){if(!r.ok)throw 0;return r.blob()}).then(function(b){v.src=URL.createObjectURL(new Blob([b],{type:'video/mp4'}));v.play().catch(function(){})}).catch(bad)});
 v.src='https://cdn.jsdelivr.net/gh/EbEleet/cove@'+TV.at+'/'+file}
function tvOn(){
 var v=$('cdV'),bv=$('cdBv'),big=$('cdBig'),msg=$('cdBm'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches,got=0;
 function roll(){if(!calm)v.play().catch(function(){})}
 function shut(){bv.pause();big.hidden=true;roll();$('cdTvb').focus()}
 v.muted=true;reel(v,TV.small,function(){$('cdTv').hidden=false;$('cd').classList.add('tvon');roll()},function(){});
 $('cdTvb').onclick=function(e){e.stopPropagation();v.pause();big.hidden=false;
  if(!got){got=1;msg.textContent='Loading the trailer';reel(bv,TV.file,function(){msg.textContent=''},function(){msg.textContent="The trailer didn't load. Reload the page to try again."})}
  else bv.currentTime=0;
  bv.play().catch(function(){});$('cdBx').focus()};
 $('cdBx').onclick=shut;big.onclick=function(e){if(e.target===big)shut()};
 addEventListener('keydown',function(e){if(e.key==='Escape'&&!big.hidden)shut()})}
tvOn();
timer=setInterval(tick,250);tick();
})();

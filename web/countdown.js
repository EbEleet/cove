/* The opening countdown. Until OPEN, this is the whole site: a shut roller gate with the time left painted on it.
   It writes its own page and hides everything after it (the hub is still in the file, but the browser never builds or runs it).
   From OPEN on it does nothing, so the hub loads as usual with no push needed. To take it down early or for good, remove its
   script tag from index.html and rebuild. Players' clocks decide, so a wrong clock opens at the wrong time. */
(function(){
var OPEN=Date.UTC(2027,0,4,13,30);   /* Monday, January 4, 2027, 8:30 AM in New York */
if(Date.now()>=OPEN)return;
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
.cd.open .sh{transform:translateY(-102%);transition:transform 1.7s cubic-bezier(.6,0,.25,1) .5s;pointer-events:none}.cd.open .lk{transform:translateY(120px) rotate(40deg);opacity:0;transition:transform .5s ease-in,opacity .15s .35s}
@media(max-width:700px){.sh{padding:22px 26px 78px}.sh::before,.sh::after{width:14px}.sh .piece{height:min(20vh,50vw)}.hd{font-size:clamp(25px,8.4vw,44px)}.tm{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 8px;max-width:400px}.u svg{max-height:20vh}.u small{font-size:17px}.nt{padding:13px 18px 10px}}
@media(max-height:460px){.sh{gap:2px;padding-top:8px}.sh .piece{display:none}.nt{padding:7px 20px 5px}.u svg{max-height:38vh}}
@media(prefers-reduced-motion:reduce){.u.tk svg,.sh.rat,.sh.rat .lk{animation:none}.cd.open .sh{transition-duration:.01s}}
`;
/*@piece@*/
function txt(c,dy){return '<text class="'+c+'" x="125" y="'+(158+(dy||0))+'" font-family="'+FAM+'">0</text>'}
function unit(n,i){return '<div class="u" id="u'+i+'"><svg viewBox="0 0 250 196" focusable="false"><g transform="rotate('+[-3,2,-1.5,2.5][i]+' 125 100)">'+txt('a',7)+txt('a')+txt('b')+txt('c',4)+txt('d')+'</g></svg><small>'+n+'</small></div>'}
document.write('<title>C0VE</title><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Saira+Stencil+One&family=Sedgwick+Ave+Display&display=swap" rel="stylesheet" id="cdF"><style>'+CSS+'</style></head><body>'
 +'<main class="cd" id="cd"><div class="in"><span id="cdIn" aria-hidden="true"></span><p>C0VE is open</p><a class="go" id="cdGo" href="#">Go in</a></div>'
 +'<div class="sh" id="cdSh"><h1><span class="vh">C0VE</span><span id="cdP" aria-hidden="true"></span></h1>'
 +'<h2 class="hd">Version 1.0.2 releases in:</h2>'
 +'<div class="tm" aria-hidden="true"><svg width="0" height="0" style="position:absolute"><defs><linearGradient id="cdg" x1="0" y1="30" x2="0" y2="165" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff3c9"/><stop offset=".5" stop-color="#f7b04b"/><stop offset="1" stop-color="#d9661c"/></linearGradient></defs></svg>'+U.map(unit).join('')+'</div>'
 +'<div class="nt"><b>Monday, January 4 at 8:30 AM</b><span class="vh" id="cdT" role="timer"></span></div>'
 +'<div class="bt"><button class="lk" id="cdLk" type="button" aria-label="Rattle the gate"><svg viewBox="0 0 52 66" aria-hidden="true"><path d="M13 32V18a13 13 0 0 1 26 0v14" fill="none" stroke="#0c0d08" stroke-width="12"/><path d="M13 32V18a13 13 0 0 1 26 0v14" fill="none" stroke="#c9ccc4" stroke-width="7"/><rect x="3" y="28" width="46" height="35" rx="6" fill="#d99a2b" stroke="#0c0d08" stroke-width="3"/><path d="M6 36h40" stroke="#f6cf7c" stroke-width="3"/><circle cx="26" cy="44" r="5" fill="#0c0d08"/><path d="M26 44v10" stroke="#0c0d08" stroke-width="5" stroke-linecap="round"/></svg></button></div></div></main>');
/* everything after this point in the file turns into hidden plain text */
document.write('<plaintext hidden style="display:none">');
var $=function(i){return document.getElementById(i)},last=[],timer=0;
function paint(){$('cdP').innerHTML=piece('C0VE',true,'cp');$('cdIn').innerHTML=piece('C0VE',true,'ci')}
/* the letters are spaced by measuring them, so paint again once the font is really here */
function refont(){if(document.fonts&&document.fonts.load)document.fonts.load('100px "Sedgwick Ave Display"').then(paint,function(){})}
paint();refont();$('cdF').addEventListener('load',refont);addEventListener('load',refont);
function set(i,v){if(last[i]===v)return;var e=$('u'+i),t=e.querySelectorAll('text');for(var k=0;k<t.length;k++)t[k].textContent=v;e.querySelector('small').textContent=+v===1?U[i].slice(0,-1):U[i];
 if(last[i]!==undefined){e.classList.remove('tk');void e.offsetWidth;e.classList.add('tk')}last[i]=v}
function two(n){return (n<10?'0':'')+n}
function tick(){
 var s=Math.max(0,Math.ceil((OPEN-Date.now())/1000)),d=Math.floor(s/86400),h=Math.floor(s/3600)%24,m=Math.floor(s/60)%60;
 set(0,String(d));set(1,two(h));set(2,two(m));set(3,two(s%60));
 var say=d+' days, '+h+' hours and '+m+' minutes left';if($('cdT').textContent!==say)$('cdT').textContent=say;
 if(s<=0){clearInterval(timer);$('cd').className='cd open';$('cdSh').inert=true;setTimeout(function(){$('cdGo').focus()},2300)}
}
var go=$('cdGo');if(/^https:/.test(URL_)){go.href=URL_;go.target='_top'}else go.onclick=function(e){e.preventDefault();location.reload()};
$('cdSh').onclick=function(){var x=this;x.classList.remove('rat');void x.offsetWidth;x.classList.add('rat')};
timer=setInterval(tick,250);tick();
})();

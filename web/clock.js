/* C0VE's clock. The script stamps the page with the real time as it sends it (doGet in Code.gs). If this device's clock is more than
   3 minutes away from that, because someone moved it or it's just wrong, the page and its games run on the real time instead:
   quests, streaks, the daily deal and daily games. A clock that's right is left alone, and so is everyone on a script from before
   the stamp. Drops and the countdown go by COVE_CLOCK.real(), which is right to a few seconds on every device. Runs before
   everything else on the page. */
(function(){
var R=Date,now=R.now.bind(R),off=0,exact=0,seen=now()-performance.now();
/* gives a window (this one, or a game's) a Date that reads the real time */
function wear(w){
 try{var D=w.Date;if(D.c0ve)return;
 var N=function(){if(!new.target)return new D(D.now()+off).toString();return Reflect.construct(D,arguments.length?arguments:[D.now()+off],new.target===N?D:new.target)};
 N.prototype=D.prototype;N.prototype.constructor=N;N.UTC=D.UTC;N.parse=D.parse;N.now=function(){return D.now()+off};N.c0ve=1;
 Object.defineProperty(N,'length',{value:7});w.Date=N}catch(e){}}
function set(t){if(!(t>1.7e12))return;var d=Math.round(t-now());exact=Math.abs(d)<8e3?0:d;off=Math.abs(d)>18e4?d:0;if(off)wear(window)}
function ask(){var a=now();try{google.script.run.withSuccessHandler(function(t){set(t+Math.min(5e3,(now()-a)/2))}).withFailureHandler(function(){}).clock()}catch(e){}}
set(+'__COVE_NOW__');
window.COVE_CLOCK={get off(){return off},real:function(){return now()+exact},wear:wear,
 /* a game's page, with the real time put in first when this device's clock is off */
 page:function(h){if(!off||typeof h!=='string')return h;var s='<script>try{parent.COVE_CLOCK.wear(window)}catch(e){}<\/script>',m=/<head[^>]*>/i.exec(h)||/<html[^>]*>/i.exec(h)||/<!doctype[^>]*>/i.exec(h),i=m?m.index+m[0].length:0;return h.slice(0,i)+s+h.slice(i)}};
if(exact)addEventListener('load',ask);   /* check it once more: a slow connection, or a page out of a cache, makes the stamp old */
/* a clock that jumps while the page is open (moved by hand, or the lid was shut for a while): ask the script which it was */
setInterval(function(){var s=now()-performance.now();if(Math.abs(s-seen)>12e4)ask();seen=s},2e4);
})();

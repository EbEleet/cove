/* ---------- the first ten steps. One thing at a time, in plain words, and nothing else on the page until they're done (or you say you don't need it) */
const green=()=>me.intro===99&&!me.opt.all9&&(qs('low')<99||qs('iron')<99)&&total()<150&&!QID.some(q=>q!=='low'&&q!=='iron'&&qs(q)>0);
const STEP9=[
 ['low',1,'Fish 5 bits of salvage out of the pools',()=>`Salvage is junk from shipwrecks: nails, glass, old bottles. ${T3} a glowing pool on the beach, then hit Pull when it pops up.`,()=>[count('low',me.n.pulls,5),5],nearSpot('pool')],
 ['low',2,'Sell the salvage to Pim',()=>`He's on the harbour and he buys junk. ${T3} him, then press Sell it all.`,null,P2('pim'),'pim'],
 ['low',3,'Get a sword from Sable',()=>`Her shop is on the west side of the square. ${T3} her. If you're short on gold, she'll sort you out.`,null,P2('sable'),'sable'],
 ['low',4,'Put the sword on',()=>`Open Pack and ${T3.toLowerCase()} the sword.`],
 ['low',5,'Go back to Nell',()=>'She has some armour for you.',null,P2('nell'),'nell'],
 ['iron',0,'Meet Brannock at the Smithy',()=>'He\'ll teach you to make your own gear.',null,P2('brannock'),'brannock'],
 ['iron',1,'Mine 4 copper and 4 tin',()=>`The quarry is west, over the bridge. ${T3} a rock and you keep mining by yourself.`,()=>[Math.min(4,have('copper'))+Math.min(4,have('tin')),8]],
 ['iron',2,'Melt it into 4 bronze bars',()=>`${T3} the furnace in the Smithy. One copper and one tin make a bar.`,()=>[Math.min(4,have('bronzebar')),4]],
 ['iron',3,'Hammer out a bronze helmet',()=>`${T3} the anvil, next to the furnace.`],
 ['iron',4,'Show Brannock',()=>'Then the whole game opens up.',null,P2('brannock'),'brannock']];
const g9At=()=>{const l=qs('low'),i=qs('iron'),n=l<99?STEP9.findIndex(s=>s[0]==='low'&&s[1]===Math.max(1,l)):STEP9.findIndex(s=>s[0]==='iron'&&s[1]===i);return n<0?0:n},gWho=()=>STEP9[g9At()][6]||'';
/* if something's gone missing (sold the ore, lost the salvage) say that instead of the usual words */
const g9How=()=>{const s=STEP9[g9At()],id=s[0]+'_'+s[1];if(id==='low_2'&&!hasFinds())return'You have none left, so fish out another bit first.';if(id==='iron_2'||id==='iron_3'){const n=stepNow('iron');if(n?.how&&/first/.test(n.how))return n.how[0].toUpperCase()+n.how.slice(1)+'.'}return s[3]()},g9Num=()=>{const c=STEP9[g9At()][4]?.();return c?` (${c[0]} of ${c[1]})`:''};
function gTip(){const s=STEP9[g9At()],h=g9How();return`Step ${g9At()+1} of 10: ${s[2]}${g9Num()}.${h===s[3]()?'':' '+h}`}
const greenList=()=>{const at=g9At();return`<ol class="ten">${STEP9.map((s,i)=>`<li class="${i<at?'did':i===at?'now':'later'}"><b>${esc(s[2])}${i===at?g9Num():''}</b>${i===at?`<span>${esc(g9How())}</span>`:''}</li>`).join('')}</ol>`};
const greenAll=()=>{me.opt.all9=1;dirty=true;mnC.v=null;stC.k='';jTab='goals';PANES.quests();show()};
function greenPane(){$('pane').innerHTML=`<h2>First steps <small>${g9At()} of 10 done</small></h2><div class="row"><button class="go" data-g9="go">Show me the way</button></div>${greenList()}<p class="note">After these ten, everything else opens up: more quests, boats, magic, and the six monsters.</p><div class="row"><button data-g9="all">Skip this, show me everything</button></div>`}
{const old=PANES.quests;PANES.quests=()=>{if(!green())return old();const e=$('pane'),y=e.scrollTop,was=e.dataset.j;delete e.dataset.at;greenPane();if(was==='green')e.scrollTop=y;e.dataset.j='green'}}
$('pane').addEventListener('click',e=>{const d=e.target.closest('button')?.dataset.g9;if(d==='go')leadMain();else if(d==='all')greenAll()});
function greenDialog(){return{title:`Step ${g9At()+1} of 10`,close:'Close',html:()=>greenList(),buttons:()=>[['Show me the way',()=>{closeDialog();leadMain()},'go'],['Skip this, show me everything',()=>{closeDialog();greenAll()}]]}}
/* people who matter right now get straight to the point */
function greenTalk(p){if(!green())return false;const s=STEP9[g9At()];
 if(p.id==='nell'&&!qs('low')){startQuest('low');return true}
 if(p.id==='brannock'&&s[0]==='iron'&&s[1]===0){openDialog({title:p.name,html:()=>`<p>${QU.iron.ask}</p>`,buttons:()=>[[QU.iron.yes,()=>{closeDialog();startQuest('iron');me.q.on='main'},'go']],close:'Not now'});return true}
 if(p.id==='pim'&&s[0]==='low'&&hasFinds()){const l=Object.keys(me.bag).filter(k=>!me.lock[k]&&(IT(k).xp||FINDS9.includes(k))),g=l.reduce((t,k)=>t+have(k)*IT(k).gold,0);openDialog({title:p.name,html:()=>`<p>"Let's see what the tide dragged in. ${l.length>1?'Lovely. All':'Lovely'} rubbish. I'll take it."</p><div class="needs">${l.map(k=>`<span class="ok"><img src="${pics[k]||''}" alt="">${have(k)} ${esc(IT(k).name)}</span>`).join('')}</div>`,buttons:()=>[[`Sell it all for ${num(g)} gold`,()=>{sellFinds();closeDialog()},'go']],close:'Not yet'});return true}
 if(p.id==='sable'&&s[0]==='low'&&s[1]===3){const c=G.GEAR.bronze.gold,ok=me.gold>=c,pay=ok?c:Math.floor(me.gold/2);openDialog({title:p.name,html:()=>ok?`<p>"First sword? Bronze. It's honest, it's sharp, and you can afford it."</p>`:`<p>"You've got ${num(me.gold)} gold and it costs ${c}." She looks at your rusty one for a while. "Give me ${num(pay)} and never tell anyone I did this."</p>`,buttons:()=>[[`Buy the Bronze Cutlass for ${num(pay)} gold`,()=>{closeDialog();if(noRoom())return say('Your pack is full. Sell something first.');me.gold-=pay;give('bronze',1);dirty=true;tone(880,.1,'triangle',.08,1320);show()},'go']],close:'Not yet'});return true}
 return false}
/* a card for each new step, then the box on the left keeps hold of it */
let g9Was=-2;function greenStep(){const on=green();if(!on){if(g9Was>=0){g9Was=-2;if(qs('iron')>98){coach({i:'star',t:'That\'s the basics. Everything is open now',s:'Goals always has a few things worth doing, with a Go button. The Six is what you\'re here for.',ms:15000});if(tab==='quests')PANES.quests()}}return}
 if(!qs('low')){if(!dialog&&!cine&&!fight){startQuest('low');me.q.on='main'}return}if(me.q.on!=='main')me.q.on='main';const at=g9At();if(at===g9Was||dialog||cine)return;g9Was=at;const s=STEP9[at];coach({i:s[5]?'map':hand2,t:`${at+1}. ${s[2]}`,s:g9How(),ms:16000});if(tab==='quests')PANES.quests()}
FEATS.push(['knights','Back to bed','Beat all five of the King\'s knights',()=>[KNL.filter(f=>me.n.kills[f.id]).length,5],4]);

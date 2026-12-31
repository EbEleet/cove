/* ---------- the first time you walk into a place, the camera goes up and has a look at it, and you hear why it's there */
const LORE={
 t_saltwick:'Built on salt and shipwrecks. The harbour never freezes, so everybody who ran out of road stopped here.',
 t_barnaclewharves:'Every ship that reaches Barrowmere ties up here first. Yours nearly did.',
 t_kingspier:'A king built it so he could leave quickly. He did.',
 t_harbourrow:'Sailors come ashore with wages. Harbour Row exists to fix that.',
 t_marketsquare:'It started as one woman selling eels. Everybody else came to complain about the eels, and stayed.',
 t_theshoals:'Shallow water over old wrecks. The town was built from what washed off them.',
 t_lowtidewreck:'She sank with her cargo still aboard. The tide gives her back for a few minutes at a time.',
 t_breakersbell:'A bell in a sea cave, hung to warn ships. Divers found it also rings when there\'s treasure.',
 t_tidepools:'The sea leaves things here twice a day. Saltwick\'s first fortune was picked up by hand.',
 t_finnspier:'Finn built it to fish in peace. Then he told everybody how good the fishing was.',
 t_lanternspire:'A tower the sea never managed to knock over. The mages moved in to find out why.',
 t_gullwingrow:'Houses for people who build ships, put up by people who build ships. None of them leak.',
 t_marrowfarm:'Somebody has to feed a town full of sailors. It has been the same family for nine generations.',
 t_blackbeacon:'It kept ships off the rocks for two hundred years. When the fire burns low, stone things come to sit in the dark.',
 t_smithstreet:'All the forges were moved to one street after the third big fire.',
 t_saltstonequarry:'Every wall in Saltwick came out of this hole.',
 t_joistsyard:'Joist saws the planks for the whole town. He\'d like you to know that it shows.',
 t_westwood:'Left standing on purpose. No trees, no ships, no Saltwick.',
 t_wildwoodlodge:'The town used to send hunters out for wolves. They liked it out here and never came back in.',
 t_goblinwood:'The woodcutters sold this one off cheap. Then they found out who else lived in it.',
 t_goblinwarcamp:'Goblins driven down from the hills by something bigger. They won\'t say what it was.',
 t_gullcrest:'Captains who got rich moved uphill, away from the smell of how.',
 t_gullgardens:'A present from a rich widow, so the town would have one place that didn\'t smell of fish.',
 t_barleyfields:'Bread and beer. The harbour gets the songs, but this is what keeps the town alive.',
 t_barrowmoor:'The first people of Barrowmere buried their dead up here, and left the ground alone. Everybody should have.',
 t_barrowstoneabbey:'Monks built it to pray over the barrows. They drowned two hundred years ago, and kept praying.',
 t_thekeep:'Built to watch the sea for pirates. These days it mostly watches the town.',
 t_wyrmsrest:'Nothing grows here, and nobody built it. Something very large lay down.',
 t_windmillhill:'The only wind in Saltwick that nobody complains about.',
 t_agnessgarden:'Agnes grows what heals you next to what doesn\'t. She knows which is which.',
 t_chalkgate:'It was put up to keep the Scour out. The lock is on this side.',
 m_thedryshelf:'It used to be sea floor. The water left one night, and never said where it was going.',
 m_thereedways:'The river gets lost in here. So do people, and the crocodiles are glad of both.',
 m_thelongshore:'Miles of empty beach. Smugglers liked it for exactly that reason.',
 m_lockwater:'A city built on the river, so that nothing could pass without paying. It still can\'t.',
 m_mudlark:'People who dig other people\'s lost things out of the mud. They\'ve made a village of it.',
 m_theoldroad:'It joins the sea to the crown. They laid it twice, because of a cow.',
 m_thecinderslopes:'Ash from the volcano comes down here. The soil is wonderful, if you can stand the heat.',
 m_kingsfields:'Every field here feeds the capital. The King owns the land, and the farmers own the opinions.',
 m_barrowdowns:'Kings from before there were kings, asleep under grass. Mostly asleep.',
 m_thecrownarena:'The crown was once settled by a fight in this ring. Now they just sell tickets.',
 m_amberdune:'The last well before the desert. A whole city grew up around one bucket.',
 m_crossways:'Two roads met, and somebody sold soup where they did.',
 m_thesunkentombs:'They buried a king here, and then stole his crown. He noticed.',
 m_theambersea:'It isn\'t a sea. It moves like one, though, and it has swallowed more towns.',
 m_highcrown:'The first queen climbed the hill to see how much was hers. She built the city so she could keep looking.',
 m_thegreenmile:'The safe strip between the road and the deep woods. Walk on the green.',
 m_wickerwood:'Grown, not built. They asked the trees for houses, and took the silence as a yes.',
 m_whitewater:'Snow from the mountains, in a hurry to become somebody else\'s river.',
 m_drywell:'They dug for water for a year and found sand. Nobody has had the heart to rename it.',
 m_thefroststair:'Monks cut every step by hand. The village children found out you can sled down it.',
 m_hollowpine:'Loggers came for one winter. The snow shut behind them, so they built a pub.',
 m_thewhiteteeth:'The mountains that end the map. Yetis live here because nobody else will.',
 m_coldspire:'Monks climbed up here for some quiet. Ninety years on, they\'ve got it.',
 g_cinderline:'The dwarves were tired of walking to the sea, so they laid track straight through a mountain.',
 g_thegreatforge:'The city came second. First there was a volcano, and a dwarf who said "that\'s free heat".',
 g_hallofthanes:'Dwarves argue here, so that they don\'t argue near the hot metal.',
 g_grimvault:'Four hundred years without a robbery. The one man who tried is a shelf now.',
 g_blastfurnace:'One dwarf bet another that you couldn\'t smelt a bar a second. This is the winner.',
 g_makersguild:'You can\'t call yourself a smith in Grimforge until somebody in here nods.',
 g_thecrackedmug:'Forge work makes you thirsty. The name is from opening night.',
 g_gruffsarms:'Gruff sells weapons to people who came for a drink next door. It works out well for Gruff.',
 g_coggdaughter:'Cogg makes the clockwork. The daughter makes it work.',
 g_pepperdunns:'Human food had no kick, so a dwarf grew something that did.',
 g_pepperbeds:'Peppers planted right on the hot rock. They aren\'t watered. They\'re annoyed into growing.',
 g_steambaths:'The volcano boils the water for nothing. Even dwarves wash eventually.',
 g_charwood:'A forest that burned a hundred years ago and never quite went out.',
 g_obsidianchasm:'The lava cooled here, and then cracked. Something was sleeping in the crack.',
 g_shrine:'For every smith who leaned in too close.',
 g_starirondeeps:'A star fell on the mountain and went straight through. The dwarves went after it.',
 s_wallfoot:'The last warm place. Everybody here is about to go out, or very glad to be back.',
 s_saltflats:'The sea was here once. When it left, it left everything it was carrying.',
 s_saltpans:'Salt was worth more than gold out here, right up until somebody found gold.',
 s_theribs:'Whatever this was, it was bigger than the wall. The hounds are made from what fell off.',
 s_themudding:'The last wet place in the Scour. Everything thirsty ends up here, and so does everything hungry.',
 s_thegraveyard:'A whole fleet, caught when the water left. The reavers moved into the best ones.',
 s_stonewood:'A forest that turned to rock while it was still standing.',
 s_theblacktrench:'The sea hid its deepest part here. There are still things living in what\'s left.',
 s_therift:'Something tore the sky, and all the water went through. Nobody has asked where it goes.',
 e_saltwicksound:'Home water. Everybody who ever sailed off to be somebody went out this way.',
 e_thewhisperingsea:'On a still day you can hear voices. Sailors answer them, to be polite.',
 e_portmerrow:'The islands needed one honest harbour. They got this instead, and it does very well.',
 e_merrowroads:'Ships wait here for the wind. Some of them have been waiting for years.',
 e_kelpwatch:'The last watch before the Dreadwater. They can\'t stop what comes. They just like to know.',
 e_whisperisle:'Three stone heads look out to sea. Nobody carved them, and they don\'t stop talking.',
 e_thelastlight:'One man has kept this lamp lit for forty years. He\'s waiting for a ship.',
 e_skullcove:'Black Meg wanted somewhere nobody would visit. She put a skull on it.',
 e_turtleback:'An island with a village on it. It moves a little every year. Nobody mentions this.',
 e_splitkeelshoals:'Named by the second captain. The first one didn\'t get the chance.',
 e_mahoganyisle:'The best ship timber in the world, a long way from anybody who builds ships.',
 e_cindercay:'It came up out of the sea forty years ago, still hot. A professor moved in the same week.',
 e_thedreadwater:'Charts stop here. Thalassor is why.',
 u_under:'The town flooded, so they built a new one on top. Not everybody moved up.',
 u_mine:'Digging for stone, they hit silver. Digging for silver, they hit spiders.',
 u_crypt:'The abbey buried its brothers here. They still turn up for evening prayers.',
 u_hall:'Where the Warden keeps the town\'s secrets, and his cough medicine.',
 u_deeps:'The hole the star left. It\'s still warm at the bottom.',
 u_tomb:'It said DO NOT DISTURB over the door, in very large letters.'};
/* some places are better looked at from somewhere particular: middle, how far back, which way round */
const SHOT={t_theshoals:[35,40,62,-.35,.5],t_barnaclewharves:[122,62,48,-.88,.5],t_lowtidewreck:[132,14,44,.2,.85],t_breakersbell:[232,42,48,1.74,.5],t_kingspier:[135,40,46,.69,.5],t_tidepools:[200,56,37,-.88,.5],t_finnspier:[166,48,36,.69,.5],t_lanternspire:[222,64,54,-.88,.35,6],t_harbourrow:[132,80,56,.2,.85],t_gullwingrow:[217,107,62,-1.4,.72],t_marrowfarm:[35,97,62,.17,.72],t_blackbeacon:[247,113,62,2.4,.35,9],t_saltwick:[128,104,84,.17,.72],t_marketsquare:[127,113,44,2.79,.72],t_smithstreet:[190,111,34,1.3,.6],t_saltstonequarry:[38,126,43,.69,.72],t_joistsyard:[201,130,34,2.9,.8],t_westwood:[40,161,62,-.35,.72],t_wildwoodlodge:[19,142,36,-1.4,.5],t_goblinwood:[221,195,62,1.74,.5],t_gullcrest:[138,163,56,.2,.85],t_gullgardens:[128,162,34,2.5,.85],t_barleyfields:[104,212,42,2.2,.65],t_barrowmoor:[39,231,46,1,.7],t_barrowstoneabbey:[41,201,50,2.27,.5],t_goblinwarcamp:[214,196,36,-.88,.72],t_thekeep:[150,202,47,.17,.72],t_wyrmsrest:[16,222,36,.17,.72],t_windmillhill:[114,214,34,-.5,.45,4],t_agnessgarden:[188,227,34,-.8,.7],t_chalkgate:[125,240,44,-.6,.6],g_charwood:[27,28,42,5.11,.75],g_pepperdunns:[49,28,42,0,.75],g_pepperbeds:[64,17,42,0,.75],g_steambaths:[85,28,42,5.5,.75],g_gruffsarms:[95,47,42,5.89,.75],g_hallofthanes:[24,48,42,4.71,.75],g_thegreatforge:[62,62,42,5.89,.75],g_cinderline:[108,64,42,1.57,.75],g_obsidianchasm:[21,64,42,4.71,.75],g_blastfurnace:[90,85,42,4.71,.75],g_coggdaughter:[28,78,42,0,.75],g_grimvault:[102,80,42,1.18,.75],g_shrine:[23,96,42,1.96,.75],g_thecrackedmug:[46,101,42,4.71,.75],g_makersguild:[88,102,42,5.11,.75],g_starirondeeps:[64,106,42,2.75,.75],s_saltflats:[42,37,62,-1.4,.5],s_wallfoot:[72,12,49,2.79,.5],s_saltpans:[120,32,62,3.84,.5],s_theribs:[72,76,42,4.36,.5],s_themudding:[76,94,62,2.79,.5],s_thegraveyard:[124,90,42,3.31,.72],s_stonewood:[22,102,50,2.27,.5],s_theblacktrench:[73,128,62,1.74,.5],s_therift:[72,160,62,-1.4,.5],e_thewhisperingsea:[172,68,62,3.31,.72],e_thedreadwater:[296,59,62,.69,.5],e_kelpwatch:[100,46,62,4.36,.5],e_whisperisle:[184,110,62,3.31,.5],e_thelastlight:[38,92,57,2.79,.5],e_skullcove:[322,172,62,-1.4,.5],e_turtleback:[86,168,62,-.35,.5],e_merrowroads:[144,197,62,.69,.5],e_splitkeelshoals:[272,231,62,2.27,.5],e_portmerrow:[200,250,62,-.35,.5],e_mahoganyisle:[94,286,62,1.74,.5],e_cindercay:[312,292,58,3.8,.8],e_saltwicksound:[190,300,56,3.2,.4],m_thedryshelf:[78,122,50,1.22,.5],m_thereedways:[250,54,46,.3,.6],m_thelongshore:[340,86,50,2.2,.6],m_lockwater:[150,106,58,3.31,.72],m_mudlark:[313,90,42,.17,.72],m_theoldroad:[395,194,48,.17,.72],m_thecinderslopes:[330,166,62,1.5,.85],m_kingsfields:[190,190,48,.69,.72],m_barrowdowns:[115,178,56,4.36,.5],m_thecrownarena:[136,172,46,-.88,.72],m_amberdune:[60,197,60,.17,.5],m_crossways:[410,192,42,-.88,.72],m_thesunkentombs:[38,264,48,.69,.5],m_theambersea:[72,248,52,3.84,.5],m_highcrown:[186,240,66,-.88,.72],m_thegreenmile:[318,262,48,4.36,.72],m_wickerwood:[384,274,62,.17,.5],m_whitewater:[260,330,48,3,.7],m_drywell:[112,292,36,.69,.5],m_thefroststair:[172,362,46,1.5,.6],m_hollowpine:[367,363,62,1.2,.95],m_thewhiteteeth:[285,405,62,2.6,.5],m_coldspire:[173,400,56,.2,.9],u_under:[36,28,34,.17,.86],u_mine:[32,31,34,3.31,.86],u_crypt:[25,23,34,3.31,.86],u_hall:[13,12,34,3.31,.86],u_deeps:[36,32,34,-.35,.86],u_tomb:[30,54,34,1.74,.86]};
const drEl=(()=>{const e=document.createElement('div');e.id='drone';e.hidden=true;e.innerHTML='<h2></h2><p></p><small></small>';document.body.append(e);return e})();
let drQ='',drW=0,drGap=0,drV=null;const drSeen=id=>me.seen['d_'+id.slice(0,18)],droneBusy=()=>PAUSE()||dialog||SEA_.on&&!!TH9||hero.h!=null&&!SEA_.on||stun>0||threats.length>0||rolling||job&&(job.kind==='fight'||job.phase&&job.phase!=='go')||mobs.some(m=>!m.hide&&m.wind>0&&Math.hypot(m.x-hero.x,m.y-hero.y)<9)||zone==='tomb'&&(!!TB.ball||!!TB.sand&&!TB.sand.done)||!$('bigmap').hidden;
/* the map tells us where you are; this decides when it's a good moment */
function droneHere(id){if(me.opt.drone===0||!LORE[id])return;if(id[0]==='t'&&!drSeen('t_saltwick'))id='t_saltwick';if(!drSeen(id))drQ=id}
function droneTick(dt){drGap=Math.max(0,drGap-dt);if(!drQ||drGap>0||cine)return;if(droneBusy()){drW=.5;return}if((drW-=dt)>0)return;const id=drQ;drQ='';if(id!=='t_saltwick'&&ATLAS.hereId()!==id)return;droneGo(id)}
function droneGo(id){const p=ATLAS.places()[id];if(!p||cine)return;const z=ZONES[p.z],s=SHOT[id],R9=Math.sqrt(p.c)*4,cave=id[0]==='u',wide=innerWidth>innerHeight;let x,y,d,a,pt=cave?.86:.5;
 if(s)[x,y,d,a,pt]=[z.ox+s[0],s[1],s[2],s[3],s[4]];else{x=z.ox+p.x;y=p.y;/* a very big place is seen from the bit you're in */const h=Math.hypot(x-hero.x,y-hero.y),far=cave?18:34;if(h>far){x=hero.x+(x-hero.x)*far/h;y=hero.y+(y-hero.y)*far/h}d=clamp(R9*1.25,cave?34:36,cave?44:62);a=.3}
 if(!wide)d*=1.2;const g=surfAt9(x,y)+(s?.[5]||0);drV={id,x,y,d,a:a-.4,pt,h:g,from:{x:view.x,y:view.y,h:view.h,yaw:view.yaw,pitch:view.pitch,dist:view.dist},fog:[S.fog.near,S.fog.far],cave,all:s&&id==='t_saltwick'?8.4:Math.max(5.6,2.9+LORE[id].length*.036),out:0,lift:p};
 me.seen['d_'+id.slice(0,18)]=1;dirty=true;if(p.z==='town'&&!built('sea'))water.material.uniforms.uAll.value=1;cine={k:'drone',t:0};document.body.classList.add('cine');document.body.dataset.cine='drone';drEl.hidden=false;drEl.querySelector('h2').textContent=p.n;drEl.querySelector('p').textContent=LORE[id];drEl.querySelector('small').textContent=`${T3} to skip`;drEl.classList.remove('on');void drEl.offsetWidth;drEl.classList.add('on');
 noise(1.5,.16,420);[392,523,659,988].forEach((f,i)=>tone(f,1.3,'triangle',.07,f,.5+i*.14))}
const surfAt9=(x,y)=>{const v=surf(Math.floor(x),Math.floor(y));return Number.isFinite(v)?Math.max(0,v):0};
const turn9=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a));
/* up, round, and back down to exactly where you were */
function droneStep(dt){const v=drV,c=cine;if(!v||dialog||fight){droneEnd();return}calmT=Math.max(calmT,1);const T0=v.all,f=v.from;if(c.t>T0-1.15&&!v.out){v.out=c.t;drEl.classList.remove('on')}
 const k=CALM?1:smooth(0,1,clamp(c.t/1.9,0,1)),o=v.out?smooth(0,1,clamp((c.t-v.out)/1.15,0,1)):0,w=k*(1-o),sw=CALM?0:c.t*.115,pit9=v.pt-(CALM?0:.05*Math.sin(c.t*.4)),yw=turn9(f.yaw,v.a);
 view.x=mix(f.x,v.x,w);view.y=mix(f.y,v.y,w);view.h=mix(f.h,v.h,w);view.yaw=mix(f.yaw,yw+sw,w);view.pitch=mix(f.pitch,pit9,w);view.dist=mix(f.dist,v.d,w);S.fog.near=mix(v.fog[0],Math.max(v.fog[0],v.d+14),w);S.fog.far=mix(v.fog[1],Math.max(v.fog[1],v.d*2.1+30),w);if(v.out&&o>=1)droneEnd()}
function droneSkip(){if(cine?.k!=='drone'||cine.t<.35)return false;if(!drV.out){/* leave from wherever the camera has got to */drV.out=cine.t;drEl.classList.remove('on');if(cine.t<1.9){const w=smooth(0,1,cine.t/1.9);drV.x=view.x;drV.y=view.y;drV.h=view.h;drV.d=view.dist;drV.a=view.yaw-cine.t*.115;drV.pt=view.pitch;drV.all=0;cine.t=1.9;drV.out=1.9}}return true}
function droneEnd(){const v=drV;drV=null;if(cine?.k==='drone')cine=null;document.body.classList.remove('cine');delete document.body.dataset.cine;drEl.hidden=true;if(v){Object.assign(view,v.from);S.fog.near=v.fog[0];S.fog.far=v.fog[1]}drGap=9;water.material.uniforms.uAll.value=0;gate();show()}
for(const e of ['pointerdown','keydown'])addEventListener(e,q=>{if(cine?.k!=='drone'||dialog)return;q.stopPropagation();if(e==='keydown'&&!q.repeat||e==='pointerdown')droneSkip();if(q.key===' '||e==='pointerdown')q.preventDefault()},{capture:true});
for(const e of ['pointerup','click'])addEventListener(e,q=>{if(cine?.k==='drone'&&!dialog)q.stopPropagation()},{capture:true});

/* ---------- the right thing in your hand. Weapons ride on your hip or back until there's a fight; every job has its own tool */
const HELD={},HB=(k,s=1)=>{k.limb=[1.3,0,.6,s>0?Math.PI:0]},heldK=f=>{const k=new Kit;f(k,(...a)=>{const q=typeof a.at(-1)==='object'?a.pop():{};k.box(...a,{j:.03,lo:.84,bot:true,...q})});return biped(k).geo(true)};
const heldCrowd=(id,geo)=>HELD[id]??=crowd(geo(),[],{cap:CROWD+1,part:1});
/* things in the right hand: k.in puts the grip in the fist */
const grip=(k,tilt)=>{HB(k);k.in(.35,.76,.08,0,tilt)};
const HANDS={
 sword:c=>(k,B)=>{grip(k,1.75);B(0,.05,0,.055,.86,.12,c,{tw:.02});B(0,0,0,.09,.07,.26,GOLD);B(0,-.12,0,.05,.12,.06,OAK);k.out()},
 pole:c=>(k,B)=>{grip(k,1.15);B(0,-.7,0,.06,1.9,.06,OAK);B(0,.82,.2,.05,.46,.34,c,{td:.44});B(0,.95,-.12,.05,.16,.2,c);B(0,1.2,0,.05,.4,.12,c,{td:.02});B(0,.78,0,.1,.08,.1,GOLD);k.out()},
 maul:c=>(k,B)=>{grip(k,1.15);B(0,-.7,0,.06,1.9,.06,OAK);B(0,1.05,0,.3,.34,.66,c);for(const z of [-.24,.24])B(0,1.03,z,.33,.38,.09,'#ff6a1e',{j:0});k.out()},
 pick:c=>(k,B)=>{grip(k,1.3);B(0,-.16,0,.055,.92,.055,OAK);B(0,.66,0,.09,.12,.16,c);k.beam([0,.72,.05],[0,.66,.46],.08,c);k.beam([0,.72,-.05],[0,.66,-.46],.08,c);B(0,.62,.46,.05,.08,.1,c,{td:.02});k.out()},
 axe:c=>(k,B)=>{grip(k,1.3);B(0,-.16,0,.055,.88,.055,OAK);B(0,.5,.13,.05,.3,.26,c,{td:.34});B(0,.52,-.05,.08,.2,.1,'#6b6f76');k.out()},
 rod:c=>(k,B)=>{grip(k,.62);B(0,-.2,0,.05,.5,.05,'#3a2a22');B(0,.02,-.06,.09,.09,.07,GOLD);k.beam([0,.3,0],[0,1.15,.05],.035,c);k.beam([0,1.15,.05],[0,1.95,.24],.022,c);k.out()},
 hammer:c=>(k,B)=>{grip(k,1.3);B(0,-.1,0,.05,.62,.05,OAK);B(0,.46,0,.15,.17,.32,c||'#6b6f76');k.out()},
 tongs:()=>(k,B)=>{grip(k,1.2);for(const s of [-1,1]){k.beam([s*.035,-.1,0],[s*.02,.4,0],.035,IRON);k.beam([s*.02,.4,0],[s*.07,.72,0],.035,IRON)}B(0,.68,0,.13,.12,.1,'#ff8a2e',{j:0});k.out()},
 pan:()=>(k,B)=>{grip(k,1.45);B(0,-.02,0,.05,.42,.05,OAK);k.in(0,.62,0,0,Math.PI/2);k.cyl(0,-.04,0,.2,.08,'#3a3d46',{s:9,t:.23});k.out();k.out()},
 ladle:()=>(k,B)=>{grip(k,1.9);B(0,-.05,0,.045,.72,.045,PLANK);B(0,.62,0,.15,.12,.15,IRON);k.out()},
 knife:()=>(k,B)=>{grip(k,1.5);B(0,-.06,0,.06,.2,.06,OAK);B(0,.13,0,.03,.3,.08,'#dfe5ea',{td:.02});k.out()},
 needle:()=>(k,B)=>{grip(k,1.5);B(0,0,0,.02,.36,.02,'#dfe5ea',{tw:.004});B(0,.02,.06,.14,.12,.03,'#4a5f9c');k.out()},
 sickle:()=>(k,B)=>{grip(k,1.4);B(0,-.08,0,.055,.3,.055,OAK);const P=[[0,.22,0],[0,.42,.12],[0,.52,.32],[0,.42,.5]];for(let i=0;i<3;i++)k.beam(P[i],P[i+1],.055,'#cfd6da');k.out()},
 spade:()=>(k,B)=>{grip(k,.75);B(0,-.62,0,.055,1.25,.055,OAK);B(0,.6,0,.26,.05,.06,OAK);B(0,-.98,0,.24,.4,.05,'#8b8f96',{tw:.28});k.out()},
 shovel:()=>(k,B)=>{grip(k,1.05);B(0,-.62,0,.055,1.35,.055,OAK);B(0,.7,0,.28,.36,.06,'#6b6f76',{tw:.24});for(const x of [-.06,.05])B(x,.78,.05,.12,.12,.12,'#1b1512');k.out()},
 saw:()=>(k,B)=>{grip(k,1.5);B(0,-.06,0,.07,.2,.14,OAK);B(0,.14,0,.025,.7,.18,'#cfd6da',{td:.09});k.out()},
 oar:()=>(k,B)=>{grip(k,.8);B(0,-.9,0,.055,1.8,.055,PLANK);B(0,-1.3,0,.2,.5,.05,PLANK);k.out()},
 hook:()=>(k,B)=>{grip(k,.9);for(let i=0;i<5;i++){k.in(0,-.05+i*.03,0,i);k.box(0,0,0,.22,.04,.22,'#b99d68',{j:.05});k.out()}k.out()},
 bow:c=>(k,B)=>{HB(k,-1);k.in(-.38,.8,.16,0,0);const P=[[0,-.72,-.16],[0,-.42,.06],[0,0,.14],[0,.42,.06],[0,.72,-.16]];for(let i=0;i<4;i++)k.beam(P[i],P[i+1],.06,c);B(0,-.1,.14,.08,.2,.08,'#3a2a22');k.beam(P[0],P[4],.014,'#efe6d2');k.out();k.limb=[0,0,0,0]},
 staff:c=>(k,B)=>{const [w,g]=c.split('|');grip(k,.28);B(0,-.72,0,.065,1.75,.065,w);for(const a of [0,2.09,4.19]){k.in(0,1.02,0,a);k.beam([0,0,.02],[0,.16,.14],.04,w);k.beam([0,.16,.14],[0,.34,.07],.035,w);k.out()}k.cyl(0,1.1,0,.03,.14,g,{t:.11,s:6});k.cyl(0,1.24,0,.11,.14,g,{t:.02,s:6});k.out()},
 /* the same, put away */
 _sword:c=>(k,B)=>{k.in(-.27,.92,-.06,0,2.65,.12);B(0,-.02,0,.075,.82,.14,'#4a3322',{tw:.05});B(0,-.03,0,.09,.05,.17,GOLD);B(0,-.2,0,.05,.18,.06,OAK);B(0,-.1,0,.07,.06,.24,c);k.out()},
 _pole:c=>(k,B)=>{k.in(.02,.62,-.24,0,0,.62);B(0,-.5,0,.06,1.7,.06,OAK);B(.16,.86,0,.34,.42,.05,c);k.out()},
 _maul:c=>(k,B)=>{k.in(.02,.62,-.27,0,0,.62);B(0,-.5,0,.06,1.6,.06,OAK);B(0,.92,0,.6,.32,.28,c);k.out()},
 _bow:c=>(k,B)=>{k.in(0,1.08,-.23,0,0,.7);const P=[[-.16,-.72,0],[.06,-.42,0],[.14,0,0],[.06,.42,0],[-.16,.72,0]];for(let i=0;i<4;i++)k.beam(P[i],P[i+1],.06,c);k.beam(P[0],P[4],.014,'#efe6d2');k.out();k.in(.12,.86,-.22,0,0,-.35);k.cyl(0,0,0,.09,.48,'#6b4a2a',{s:7});for(const [x,z] of [[-.03,.02],[.03,-.02],[.02,.04]])B(x,.44,z,.025,.2,.025,'#f7f5ef');k.out()},
 _staff:c=>(k,B)=>{const [w,g]=c.split('|');k.in(.03,.5,-.23,0,0,.42);B(0,-.42,0,.06,1.7,.06,w);k.cyl(0,1.2,0,.03,.12,g,{t:.1,s:6});k.cyl(0,1.32,0,.1,.12,g,{t:.02,s:6});k.out()},
 /* shields: on the arm in a fight, on the back otherwise */
 krak:()=>(k,B)=>{HB(k,-1);k.in(-.47,.62,.1,-Math.PI/2+.15);shieldArt(k,B);k.out();k.limb=[0,0,0,0]},_krak:()=>(k,B)=>{k.in(0,.78,-.24,Math.PI);shieldArt(k,B);k.out()},
 buckler:c=>(k,B)=>{HB(k,-1);k.in(-.47,.62,.08,-Math.PI/2+.15);bucklerArt(k,B,c);k.out();k.limb=[0,0,0,0]},_buckler:c=>(k,B)=>{k.in(0,.78,-.24,Math.PI);bucklerArt(k,B,c);k.out()}};
const shieldArt=(k,B)=>{B(0,-.12,0,.5,.72,.09,'#8f3324',{tw:.62});B(0,.6,0,.62,.2,.09,'#a94330',{tw:.2});for(const e of [-1,1]){k.in(e*.2,.74,0,0,0,-e*.35);B(0,0,0,.13,.34,.1,'#c7583c',{tw:.02});k.out()}B(0,.18,.06,.2,.2,.06,'#e9dcb8')},bucklerArt=(k,B,c)=>{B(0,-.05,0,.5,.66,.08,c,{tw:.6});B(0,.6,0,.6,.12,.08,c,{tw:.3});B(0,.2,.06,.18,.18,.06,GOLD)};
/* which look goes with which weapon */
const weaponLook=k=>{const g=G.GEAR[k];return!g?null:g.kind==='bow'?['bow',g.color]:g.kind==='staff'?['staff',g.color+'|'+(g.gem||'#fff')]:g.long===2?['maul',g.color]:g.long?['pole',g.color]:['sword',g.color]};
/* which tool goes with which job. Anything not here is done with empty hands */
const TOOLFOR=j=>{const c=t=>G.TOOLC[t][me.tools[t]||0];switch(j?.kind){case'gather':return j.tool==='axe'?['axe',c('axe')]:['pick',c('pick')];case'star':return['pick',c('pick')];case'fish':return['rod',c('rod')];case'pull':return['hook',''];case'harvest':return['sickle',''];case'dig':case'wash':return['spade',''];case'blast':return['shovel',''];case'fix':return['hammer',''];case'build':return['hammer',''];case'forage':return['sickle',''];case'make':return{range:['pan',''],anvil:['hammer',''],temper:['hammer','#3a2a26'],furnace:['tongs',''],bench:['needle',''],tub:['oar',''],fletch:['knife',''],cauldron:['ladle',''],saw:['saw','']}[j.r.at]||null}return null};
/* what a job looks like to everyone else: act 1 to 4 as before, then one number per tool */
const TOOLN=['pick','axe','rod','hook','sickle','spade','shovel','hammer','pan','tongs','needle','knife','ladle','saw','oar'];
let toolT=0,toolNow=null,heldK2='';const showTool=(t,s=1)=>{toolNow=[t,''];toolT=s;heldStep(9)};
const FIGHTING=new Set(['fight','krak','slag']);
const inFight=()=>FIGHTING.has(job?.kind)||!!pit||!!fight||zone==='maw'||hitT<4||threats.length>0||rolling;
const actNow=()=>{if(inFight())return 4;const t=toolT>0?toolNow:TOOLFOR(job);if(t&&job?.phase!=='go')return 5+TOOLN.indexOf(t[0]);return job&&job.phase!=='go'?Math.min(3,job.act||0):0};
let heldT=0;function heldStep(dt){if(toolT>0)toolT-=dt;if((heldT-=dt)>0)return;heldT=.12;const want=new Map,put=(look,q)=>{if(!look)return;const id=look.join('~');let l=want.get(id);if(!l)want.set(id,l=[]);l.push(q)};
 const dress=(q,wk,sh,f,tool)=>{const w=weaponLook(wk);if(tool)put(tool,q);if(w)put(f&&!tool?w:['_'+w[0],w[1]],q);if(sh){const s=sh==='krak'?['krak','']:['buckler',sh];put(f&&!tool&&(!w||w[0]==='sword')?s:['_'+s[0],s[1]],q)}};
 if(!cine||cine.k!=='boat'){const f=inFight(),t=f?null:toolT>0?toolNow:job&&job.phase!=='go'?TOOLFOR(job):null,sw=pit&&!pit.boss&&wkind()?'steel':me.wear.blade;dress(hero,sw,me.wear.shield==='krak'?'krak':me.wear.shield?G.GEAR[me.wear.shield].color:'',f,t)}
 for(const p of net.ps.values())if(p.o.here)dress(p.o,p.blade||'steel',p.sh?'#8b8f96':'',p.act===4,p.act>4?[TOOLN[p.act-5]||'hammer','#9a9fa6']:null);
 const key=[...want].map(([k,l])=>k+l.length).join();for(const id in HELD)if(!want.has(id))HELD[id].list.length=0;for(const [id,l] of want){const [n,...c]=id.split('~'),h=heldCrowd(id,()=>heldK(HANDS[n](c.join('~')||'#8b8f96'))).list;h.length=0;h.push(...l)}heldK2=key}
/* tools on the belt */
function beltTool(k){const [t,n]=IT(k).tool,s=G.TOOLS[t].skill,l=G.TIER[n-1];if((me.tools[t]||0)>=n)return say(`You already have something as good on your belt.`);if(lv(s)<l)return say(`You need ${G.SKILLS[s]} ${l} for that.`);take(k);me.tools[t]=n;dirty=true;clang();say(`${IT(k).name}, on your belt. It takes no room in your pack.`);overHead(k,'On your belt','drop heal');show()}
const toolPace=(t,s)=>(1-perk(s,'fast'))*(1-.045*(me.tools[t]||0));

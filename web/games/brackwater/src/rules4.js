/* ---------- the fourth book of rules: Stonesinging. Essence, nine runes, what they power, and stones that take you places */
{const G=RULES,{ITEMS:I,RECIPES:R,TICK}=G,it=(id,name,gold,o={})=>I[id]={name,gold,...o},rec=(at,out,skill,level,xp,need,o={})=>R.push({at,out,skill,level,xp,need,n:1,...o});
it('essence','Quiet essence',4,{stack:10});it('pessence','Pure essence',22,{stack:10});
/* the same stones give pure essence once you know where to hit them */
G.ROCKS.essence={name:'essence stone',level:1,xp:6,item:'essence',back:2.6,ease:.42};G.PURE=30;
/* xp is for each piece of essence. pure = ordinary essence cracks at this altar */
G.RUNES={gale:{name:'Gale',level:1,xp:9,gold:4,c:'#cfeaff',where:'on Windmill Hill'},tide:{name:'Tide',level:8,xp:14,gold:7,c:'#4fb8ff',where:'by the Tide Pools'},stone:{name:'Stone',level:15,xp:20,gold:10,c:'#d9b98a',where:'below the Saltstone quarry'},grove:{name:'Grove',level:22,xp:29,gold:14,c:'#7fe07a',where:'deep in Westwood'},ember:{name:'Ember',level:30,xp:46,gold:24,c:'#ff8a3a',pure:1,where:'in the north of Grimforge'},bone:{name:'Bone',level:38,xp:74,gold:38,c:'#efe6cf',pure:1,where:'on Barrow Moor, by the abbey'},storm:{name:'Storm',level:47,xp:140,gold:70,c:'#ffe86a',pure:1,where:'on Whisper Isle'},star:{name:'Star',level:56,xp:240,gold:115,c:'#ffb0e8',pure:1,where:'at the Last Light'},void:{name:'Void',level:65,xp:370,gold:200,c:'#b07aff',pure:1,where:'at the Rift, in the Scour'}};
for(const k in G.RUNES){const q=G.RUNES[k];it('r_'+k,`${q.name} humstone`,q.gold,{stack:500,rune:k,color:q.c})}
/* the better you know an altar, the more runes come out of one piece */
G.perEss=(l,k)=>Math.max(1,Math.min(5,1+Math.floor((l-G.RUNES[k].level)/14)));
/* what each spell burns. Runes make it hit a quarter harder and cost no mana */
G.SPELLRUNE={bolt:['tide',1],mend:['grove',2],frost:['tide',3],gild:['stone',1],fire:['ember',2],stone:['stone',4],grow:['grove',4],chain:['storm',2],blink:['gale',3],storm:['star',4]};G.RUNEUP=1.25;
/* ---- sigils: scratch one on your gear and it lasts a while. One at a time */
G.SIGILS={sg_gale:['Gale sigil',10,60,{r_gale:14},30,'You attack 8% faster',360],sg_stone:['Stone sigil',26,150,{r_stone:14,r_gale:10},120,'You take 8% less damage',360],sg_ember:['Ember sigil',36,330,{r_ember:14,r_tide:14},260,'You hit 7% harder',360],sg_bone:['Bone sigil',45,760,{r_bone:14,r_grove:16},520,'You heal 1 health every 2 seconds, even in a fight',360],sg_star:['Star sigil',62,2500,{r_star:14,r_storm:14},1900,'You hit 10% harder and take 6% less damage',420]};
for(const id in G.SIGILS){const [name,l,xp,need,gold,note,secs]=G.SIGILS[id],c=G.RUNES[id.slice(3)].c;it(id,name,gold,{brew:id,stack:10,color:c,sigil:1});G.BREWS[id]={name,note,secs,c,sigil:1};rec('etch',id,'runecrafting',l,xp,need,{verb:'etch'})}
/* ---- waystones: break one and you're there */
G.WAYS={ws_town:['Saltwick',5,30,{r_gale:8}],ws_spire:['Lantern Spire',14,54,{r_gale:6,r_tide:6}],ws_lodge:['Wildwood Lodge',24,96,{r_gale:6,r_grove:6}],ws_home:['Home',28,120,{r_stone:8,r_grove:4}],ws_grim:['Grimforge',33,220,{r_ember:6,r_gale:10}],ws_abbey:['Barrowstone',40,400,{r_bone:6,r_gale:12}],ws_wall:['Wallfoot',44,560,{r_bone:6,r_stone:12}]};
for(const id in G.WAYS){const [n,l,xp,need]=G.WAYS[id];it(id,`${n} waystone`,Math.round(20+l*4),{stack:10,way:1});rec('etch',id,'runecrafting',l,xp,need,{verb:'etch'})}
G.CRAFT.etch=TICK*4;
/* ---- 22 skills, the same 22 as the design */
G.TOTAL=Object.keys(G.SKILLS).length*G.CAP;G.TAX=.015
/* ---- what you win on the Crown Ladder */
Object.assign(G.GEAR,{medal9:{name:"Sand fighter's medal",slot:'neck',need:{},acc:6,str:7,def:7,gold:0,color:'#e6b93a'},crownb:{name:'The Crownblade',slot:'blade',need:{attack:50},acc:64,str:62,gold:0,color:'#ffe9a0',spec:'cleave'}});Object.assign(G.GEAR,{khopesh:{name:'Khopesh of Noon',slot:'blade',need:{attack:55},acc:72,str:70,gold:0,color:'#f0b52e',spec:'sear'},kinghelm:{name:'Helm of No Crown',slot:'head',need:{defence:55},acc:4,str:4,def:33,gold:0,color:'#c9973a'},kingplate:{name:'Burial plate',slot:'body',need:{defence:55},acc:4,str:4,def:76,gold:0,color:'#c9973a'},scarabr:{name:'Scarab ring',slot:'ring',need:{defence:45},acc:8,str:8,def:8,gold:0,color:'#2f7f9a'}});for(const [k,g] of [['khopesh',58000],['kinghelm',34000],['kingplate',52000],['scarabr',24000]])G.ITEMS[k]={name:G.GEAR[k].name,gold:g,gear:1};G.ITEMS.medal9={name:"Sand fighter's medal",gold:900,gear:1};G.ITEMS.crownb={name:'The Crownblade',gold:52000,gear:1};
/* ---- what the King's knights were buried with */
Object.assign(G.GEAR,{bramble:{name:'Bramble band',slot:'ring',need:{},acc:4,str:4,racc:2,macc:2,def:4,gold:0,color:'#6f9a4a'},tollshield:{name:'Tollgate shield',slot:'shield',need:{defence:33},acc:3,def:28,gold:0,color:'#6a7f9f',block:1},tollchain:{name:"Toll-keeper's chain",slot:'neck',need:{},racc:9,macc:9,def:8,gold:0,color:'#c9a35a'},walkhood:{name:"Long Walker's hood",slot:'head',need:{defence:35},acc:5,str:3,racc:4,macc:4,def:20,gold:0,color:'#d8bd86'},rimelegs:{name:'Rime greaves',slot:'legs',need:{defence:40},acc:3,str:3,racc:6,macc:6,def:31,gold:0,color:'#9fc8ea'},oathb:{name:'The Last Oath',slot:'blade',need:{attack:45},acc:52,str:51,gold:0,color:'#ffb066',spec:'sear'},oathbow:{name:'Oathkeeper bow',slot:'blade',kind:'bow',need:{ranged:46},racc:56,rstr:30,gold:0,color:'#3a3d46'},oathstaff:{name:'Lantern staff',slot:'blade',kind:'staff',ticks:5,need:{magic:45},macc:56,mstr:54,gold:0,color:'#3a3d46',gem:'#ff8a2e'}});
for(const [k,g] of [['bramble',3000],['tollshield',4000],['tollchain',5200],['walkhood',6000],['rimelegs',9000],['oathb',40000],['oathbow',30000],['oathstaff',42000]])G.ITEMS[k]={name:G.GEAR[k].name,gold:g,gear:1};
/* ---- things that used to be only worth selling. Drake hide is the one armour that suits a bow and a staff alike */
Object.assign(G.GEAR.krak,{def:21,acc:3,str:3});
for(const [id,p,s,m,q] of [['hood','hood','head',1,2],['coat','coat','body',2,4],['chaps','chaps','legs',1.5,3]]){GEAR0('drake'+id,`Drakeskin ${p}`,s,{defence:55},{def:Math.round(18*m),racc:Math.round(12.5*m),macc:Math.round(12.5*m),color:'#4a7a6a',soft:1},Math.round(9000*m));rec('bench','drake'+id,'crafting',54+Math.round((m-1)*4),Math.round(1150*m),{drakeskin:q,leather:2},{verb:'sew'})}
function GEAR0(k,name,slot,need,o,gold){G.GEAR[k]={name,slot,need,gold,...o};I[k]={name,gold,gear:1}}
GEAR0('pearlring','Black pearl ring','ring',{},{acc:9,str:7,racc:4,macc:4,def:6,color:'#3a3550'},9000);rec('bench','pearlring','crafting',50,1500,{blackpearl:2,goldbar:1},{verb:'set'});
GEAR0('pearldrop','Salt pearl drop','neck',{},{pray:.4,def:8,acc:5,str:5,racc:5,macc:5,color:'#f3ecdc'},4200);rec('bench','pearldrop','crafting',30,420,{pearl:1,silk:1},{verb:'string'});
GEAR0('magmac','Magma heart','neck',{defence:50},{def:14,acc:13,str:14,racc:6,macc:6,color:'#ff5a1e'},16000);rec('bench','magmac','crafting',56,2100,{mpearl:1,emberc:1},{verb:'set'});
GEAR0('fallstar','Fallen star','neck',{defence:60},{def:16,acc:16,str:16,racc:8,macc:8,luck:.06,color:'#bfe0ff'},30000);rec('bench','fallstar','crafting',62,3200,{starshard:1,starc:1},{verb:'set'});
/* pk: a little of somebody else's knack, while you wear it */
const M8=o=>Object.fromEntries(['smithing','crafting','cooking','fletching','alchemy','runecrafting'].map(s=>[s,o]));
GEAR0('watch','Cog watch','neck',{},{def:2,pk:M8({fast:.1}),color:'#c9a35a'},1500);
GEAR0('wrassering',"Wrasse's wedding ring",'ring',{},{def:2,pk:{fishing:{dbl:.1}},color:'#6fb8e0'},900);
GEAR0('marrowpin',"Meg's marrow pin",'neck',{},{def:2,pk:{farming:{dbl:.12}},color:'#7fae4e'},900);
GEAR0('barkring','Ring of the Old Man','ring',{},{def:4,pk:{woodcutting:{dbl:.1}},color:'#8a6443'},1200);
GEAR0('flightpin','Goose feather pin','neck',{},{racc:7,pk:{fletching:{dbl:.12}},color:'#f6f0e2'},1200);
GEAR0('sockring',"Socks's collar",'ring',{},{def:2,pk:{agility:{run:.05,rollcd:.1}},color:'#33313d'},1200);
GEAR0('ebbring','Ring of the Ebb','ring',{},{def:4,acc:3,str:3,racc:3,macc:3,luck:.02,pk:{dredging:{dbl:.08},agility:{run:.05}},color:'#7fffd4'},6000);
GEAR0('catspaw',"Cat's-paw ring",'ring',{},{luck:.03,pk:{thieving:{hands:.06,purse:.15}},color:'#5a5f78'},4000);
/* ---- the museum's shelves: what goes on them, and what the museum does for you when one's full */
G.SHELF={tide:['Washed up',{buckle:5,bottle:5,coins:3,fitting:3},'Dredging bites come 15% faster',{dredging:{fast:.15}}],shoal:['Off the Shoals',{crab:4,oyster:4,float:2,sash:2},'+5% XP from gathering of any kind'],forge:['Dwarves dropped it',{slagglass:5,filings:4,cog:3,watch:1},'You make everything 8% faster',M8({fast:.08})],scour:['Under the sea bed',{sovcoin:4,krakcoil:4,relic:2,voidshard:2},'+4% damage'],rare:['Do not touch',{pearl:1,blackpearl:1,mpearl:1,starshard:1},'Rare things turn up a quarter more often']};
}

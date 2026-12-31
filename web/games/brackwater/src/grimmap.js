/* ---------- Grimforge: eight-sided rings stepping down into a crater, worked out in "side" space:
   s is one of eight sides (0 east, then round to the north), r is how far out, t is how far along the side */
const GRIM=(()=>{const w=128,h=128,C=64,T8=Math.PI/4,TAN=Math.tan(Math.PI/8),FL=new Uint8Array(w*h),SO=new Uint8Array(w*h),HT=new Float32Array(w*h);
const RING=[[21,33,5],[33,47,9],[47,60,14]],LAVA=2.6,ISLE=10.5,GAP=1.45,BR=[[25.5,30],[38,43],[51,56]];
const pol=(x,y)=>{const dx=x-C,dy=y-C,s=(Math.round(Math.atan2(dy,dx)/T8)+8)%8,c=Math.cos(s*T8),n=Math.sin(s*T8);return[s,dx*c+dy*n,dy*c-dx*n]},P=(s,r,t=0)=>{const c=Math.cos(s*T8),n=Math.sin(s*T8);return[C+r*c-t*n,C+r*n+t*c]};
const face=s=>Math.atan2(-Math.cos(s*T8),Math.sin(s*T8));   // turn something so its front looks at the middle
/* floor height, in the same terms */
const gh=(x,y)=>{const [s,r,t]=pol(x,y),a=Math.abs(t),q=s%2===0;if(r<ISLE)return 7;if(r<21)return q&&a<2.6?5+2*clamp((20.5-r)/9.5,0,1):LAVA;if(r<33)return q&&a<3.6?5+4*clamp((r-25.5)/7.6,0,1):5;if(r<47)return q&&a<3.6?9+5*clamp((r-39.5)/7.6,0,1):9;return 14};
/* how high the crater rises behind the top ring; the camera uses this so it never ends up inside the rock */
const rim=(x,y)=>{const r=pol(x,y)[1];return r<60?-9:21+Math.min(34,r-60)*.62};
const J=(x,y)=>y*w+x,bridge=r=>BR.some(([a,b])=>r>=a&&r<=b);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){const [s,r,t]=pol(x+.5,y+.5),a=Math.abs(t),q=s%2===0,i=J(x,y);let f=1;if(r>=60)f=0;else if(r<ISLE)f=1;else if(r<21)f=q&&a<2.6?3:2;else if(!q&&a<GAP+.35)f=bridge(r)?3:2;FL[i]=f;SO[i]=f===0||f===2?1:0;HT[i]=gh(x+.5,y+.5);if(r<5.7)SO[i]=1}
const block=(x0,y0,x1,y1,v=1)=>{for(let y=Math.floor(y0);y<=y1;y++)for(let x=Math.floor(x0);x<=x1;x++)if(x>=0&&y>=0&&x<w&&y<h)SO[J(x,y)]=v};
/* halls you can walk into, backed against the cliff behind the market ring, either side of each stair */
const halls=[];for(const [name,kind,r,s,door,lore] of [['Grimvault','bank',[104,69,109,80],'w',[104,74]],["Gruff's Arms",'arms',[104,47,109,58],'w',[104,52]],['The Cracked Mug','mug',[47,104,58,109],'s',[52,104]],['The Makers\' Guild','makers',[69,104,80,109],'s',[74,104]],['Cogg & Daughter','cogg',[18,69,23,80],'e',[23,74]],['Hall of Thanes','thanes',[18,47,23,58],'e',[23,52]],["Pepperdunn's",'pepper',[47,18,58,23],'n',[52,23]],['The Steam Baths','baths',[69,18,80,23],'n',[74,23]]]){
 const [x0,y0,x1,y1]=r,v=s==='e'||s==='w';for(let x=x0;x<=x1;x++)for(const y of [y0,y1])SO[J(x,y)]=1;for(let y=y0;y<=y1;y++)for(const x of [x0,x1])SO[J(x,y)]=1;SO[J(...door)]=0;SO[v?J(door[0],door[1]+1):J(door[0]+1,door[1])]=0;const o={w:[-1,0],e:[1,0],s:[0,-1],n:[0,1]}[s];halls.push({name,kind,r,s,door:[...door,1,s],out:[door[0]+o[0]*2,door[1]+o[1]*2],open:true,H:9,top:8})}
const hall=k=>halls.find(b=>b.kind===k);
/* houses that are only for show: solid blocks on the top ring, and a few on the market ring's corners */
const homes=[];for(const [s,r,t] of [[1,55.6,9],[1,55.6,16.5],[1,55.6,-9],[1,55.6,-16.5],[7,55.6,9],[7,55.6,16.5],[7,55.6,-9],[7,55.6,-16.5],[3,55.6,-16.5],[5,55.6,16.5],[1,43,9.5],[1,43,-9.5],[7,43,9.5],[7,43,-9.5],[3,43,9.5],[3,43,-9.5],[5,43,9.5],[5,43,-9.5]]){const [x,y]=P(s,r,t);homes.push({x,y,s,ry:face(s),h:gh(x,y),n:homes.length});for(let v=Math.floor(y-4);v<y+4;v++)for(let u=Math.floor(x-4);u<x+4;u++){const [,a,b]=pol(u+.5,v+.5);if(Math.abs(a-r)<2.7&&Math.abs(b-t)<3)SO[J(u,v)]=1}}
/* props. Anything with a size blocks the tiles it stands on */
const props=[],lamps=[],SZ={dlamp:1,statue2:3,ingots:[2,1],orecart:[2,2],cog:2,vent:0,fungus:0,dbanner:0,dbench:0,hearth:[3,2],blast:[7,6],anvil:1,furnace:3,table:2,kegs:[2,1],counter:[1,4],counterh:[4,1],range:[3,2],bench2:[2,1],rack:[2,1],shelf:[2,1],shelfv:[1,2],bookv:[1,3],throne:2,altar:[3,1],stall:[3,2],barrel:1,crates:2,crate:1,chest:1,brazier:1,board:[2,1],pool:[4,3],vault:1,woodpile:[2,1],column:1,pots:1,campfire:1,planter:1,crane:2,well:2,bed:[1,2],cart:[2,3]};
const put=(t,x,y,r=0,s=1,o={})=>{const z=SZ[t];if(z){let [a,b]=Array.isArray(z)?z:[z,z];if(Math.abs(Math.sin(r))>.7)[a,b]=[b,a];block(x-a/2+.01,y-b/2+.01,x+a/2-.01,y+b/2-.01)}const p={t,x,y,r,s,...o};props.push(p);return p},on=(t,s,r,l,ry=0,sc=1,o={})=>{const [x,y]=P(s,r,l);return put(t,Math.floor(x)+.5,Math.floor(y)+.5,face(s)+ry,sc,o)};
const lamp=(x,y)=>{x=Math.floor(x);y=Math.floor(y);if(SO[J(x,y)])return;SO[J(x,y)]=1;lamps.push([x,y])};
for(const s of [0,2,4,6]){for(const e of [-1,1]){lamp(...P(s,48.2,e*5));lamp(...P(s,34.2,e*5));lamp(...P(s,38.2,e*5.2));lamp(...P(s,24.4,e*4.6));lamp(...P(s,22,e*4));lamp(...P(s,48.2,e*13));lamp(...P(s,34.2,e*11));lamp(...P(s,58.6,e*15))}}
for(const s of [1,3,5,7])for(const e of [-1,1]){lamp(...P(s,49,e*4));lamp(...P(s,49,e*13));lamp(...P(s,34.6,e*4));lamp(...P(s,34.6,e*12));lamp(...P(s,22.6,e*4));lamp(...P(s,31.6,e*8));lamp(...P(s,58.6,e*4.2))}
/* inside the halls */
const I=(k,t,x,y,r=0,s=1,o={})=>{const b=hall(k);return put(t,b.r[0]+x,b.r[1]+y,r,s,{b:b.name,...o})};
I('bank','counter',3.5,6);I('bank','vault',5.5,1.5);I('bank','vault',5.5,10.5);I('bank','shelfv',5.5,4);I('bank','shelfv',5.5,8);I('bank','ingots',2.5,1.5);I('bank','ingots',2.5,10.5);
I('arms','counter',3.5,6);I('arms','rack',2.5,1.5);I('arms','rack',2.5,10.5,Math.PI);I('arms','shelfv',5.5,4);I('arms','shelfv',5.5,8);I('arms','barrel',4.5,1.5);
I('mug','counterh',3,3.5);I('mug','kegs',2.5,5.4);I('mug','kegs',4.8,5.4);I('mug','range',9,4.6);I('mug','table',8.5,1.9);I('mug','barrel',10.5,2.5);
I('makers','bench2',3,4.5);I('makers','bench2',8.5,4.5);I('makers','shelf',5.5,5.4);I('makers','pots',10.5,2);I('makers','crate',1.5,2);
I('cogg','cog',4,2);I('cogg','bench2',3.2,9.5);I('cogg','cog',1.8,9.5,.5,.8);I('cogg','shelfv',.6+1,6.5);I('cogg','crate',1.5,3.6);
I('thanes','throne',1.9,6,Math.PI/2);I('thanes','brazier',1.5,3.5);I('thanes','brazier',1.5,8.5);I('thanes','bookv',3.5,10.6-1,Math.PI/2);I('thanes','column',4.5,2.5);I('thanes','column',4.5,9.5);
I('pepper','counterh',6,2.5);I('pepper','shelf',3,.6+.9);I('pepper','shelf',9,.6+.9);I('pepper','crates',2,3.6);I('pepper','barrel',10.5,3.5);
I('baths','pool',4,2.6);I('baths','pool',9,2.6);
/* the island, the forge ring, the market and the top ring */
for(const s of [1,3,5,7])on('brazier',s,8.6,0);put('hearth',64+7.4,64,Math.PI/2,1,{key:'hearth'});
put('blast',64+27.5,64+12,-Math.PI/2+Math.PI,1,{key:'blast'});on('ingots',0,31,-7);on('ingots',0,31,-10);on('orecart',0,28,-11,.3);on('crates',0,24.5,-9.5);
for(const t of [-13,-8.6,8.6,13])on('anvil',2,28.5,t);on('furnace',2,31,-10.8);on('furnace',2,31,10.8);on('ingots',2,24.5,9);on('barrel',2,24.5,-8);
on('cog',4,30.6,8,0,1.3);on('cog',4,30.8,11,.4,.9);on('orecart',4,28,-10);on('crates',4,30.5,-7.5);on('woodpile',4,24.5,9);
on('crates',6,30.6,8);on('barrel',6,30.4,-7.6);on('barrel',6,29.4,-7.6);on('dbench',6,23,8);on('dbench',6,23,-8);
for(const [s,t,c] of [[5,10,2],[5,15,0],[5,-10,3],[7,10,5],[7,15,4],[7,-10,1],[1,-11,5],[3,11,0]])on('stall',s,37.2,t,0,1,{c});
for(const [s,t] of [[1,8],[1,-7],[3,8],[3,-8],[5,6.5],[7,-6.5]])on('dbench',s,35.4,t);on('statue2',1,53,22);on('statue2',7,53,-22);
for(const s of [0,2,4,6])for(const e of [-1,1])on('dbanner',s,46.4,e*4.2);on('board',0,37,8.6);on('well',4,36.6,-9);on('well',0,36.6,-9.5);
/* cart station: a platform and rails running out of the east wall */
const station=[117.5,60.5];block(115,63,123,65);on('crates',0,57.6,-9);on('crate',0,57.6,-6.6);on('dbench',0,57.8,8);on('orecart',0,55,11,.2);
/* mine gate, chasm gate, shrine, charwood grove, pepper beds */
on('orecart',2,56.5,7,.2);on('crates',2,57.4,-7.5);on('woodpile',2,57.4,-11);on('ingots',2,57.4,10.6);on('barrel',2,57.4,5);on('statue2',4,56.6,8);on('statue2',4,56.6,-8);on('brazier',4,57.6,4.4);on('brazier',4,57.6,-4.4);on('board',4,54,11.6,.2);
const shrine=on('altar',3,57,10,0,1.2,{b:'shrine'});on('brazier',3,56.4,6.8);on('brazier',3,56.4,13.4);on('statue2',3,56,17.6);
const woods=[];for(const [s,r,t] of [[5,50.5,-5],[5,55,-6],[5,58,-9.5],[5,52.5,-10],[5,56.4,-14],[5,50.4,-14.6],[5,54,-19],[5,50.5,5.4],[5,55.5,6.4],[5,52.4,10.4],[5,57.6,10.6],[4,51,-16],[4,56,-17]]){const [x,y]=P(s,r,t).map(Math.floor);SO[J(x,y)]=1;woods.push(['char',x+.5,y+.5])}
const patches=[[50.5,8.5],[56.5,8.5],[71.5,8.5],[77.5,8.5],[53.5,13.5],[74.5,13.5]];
for(const [s,r,t] of [[6,57.6,-9.5],[6,57.8,3.8],[6,57.8,-4],[3,58,4],[3,58,20],[4,58,18],[2,58,16],[2,58,-16],[5,58,3.6],[1,58.4,4],[7,58.4,-4],[3,45,4],[5,45,-4],[3,31.6,4.5],[5,31.6,-4.5],[1,31.6,12]])on('fungus',s,r,t);
const spots=[];for(const [s,r,t] of [[6,19.4,7],[6,19.4,-7],[5,19.6,5],[7,19.6,-5],[2,19.4,7],[4,19.4,-6.4]])spots.push(['lava',...P(s,r,t)]);for(const [s,r,t] of [[1,23.4,0],[3,35.8,0],[5,23.4,0],[7,35.8,0],[1,48.8,0],[5,48.8,0]]){const [x,y]=P(s,r,t);spots.push(['slag',x,y])}
for(const p of patches)block(p[0]-1,p[1]-1,p[0]+.9,p[1]+.9,0);const vaults=props.filter(p=>p.t==='vault'),reach=(x,y)=>!SO[J(Math.floor(x),Math.floor(y))];
const areas=(x,y)=>{const r=pol(x,y)[1];const b=halls.find(b=>x>=b.r[0]&&x<b.r[2]+1&&y>=b.r[1]&&y<b.r[3]+1);return b?b.name:r<13?'The Great Forge':r<33?'Forge Ring':r<47?'Market Ring':'High Ring'};
return{name:'Grimforge',w,h,FL,SO,HT,C,RING,LAVA,ISLE,GAP,BR,TAN,T8,pol,P,face,gh,rim,halls,hall,homes,props,lamps,station,shrine,woods,patches,spots,vaults,reach,areas,SZ,look:'grim',mobs:[],rocks:[]}})();
/* everything worth keeping a record of */
const LOGS=[['Krak-Maw',['krak','barnacle','snap'],()=>`${me.n.krak} beaten`],['The Slag-Behemoth',['maul','seal','heart2','chisel','pup'],()=>`${me.n.slag} beaten`],['Odds and ends',['mpearl','starshard','medal'],()=>'lava fishing, star-iron, a perfect cart ride']],LOGIDS=LOGS.flatMap(l=>l[1]);
/* below it: the Star-Iron Deeps, and the pit where the Behemoth sleeps */
Object.assign(DUNGEONS,{grim:GRIM,deeps:digOut('The Star-Iron Deeps',72,64,[[27,50,18,12],[4,42,18,16],[50,42,18,16],[26,30,20,12],[3,18,18,18],[51,18,18,18],[4,3,20,11],[27,14,18,10],[48,3,20,11]],{look:'deeps',rough:1,halls:[[36,52,36,36],[28,54,20,50],[44,54,52,50],[12,43,12,34],[59,43,59,34],[20,27,28,35],[51,27,44,35],[12,19,12,12],[59,19,59,12],[23,8,30,16],[48,8,42,16],[36,31,36,22]],water:[[8,47,8,5],[56,46,7,6],[30,18,4,3],[39,18,4,3],[7,24,4,6],[61,24,4,6]],bridges:[],
 props:[['stairup',36,60.5,0,1],['crates',29,59.5],['cart',42,58,.4],['campfire',32.5,56.5],['woodpile',43.5,52.5],['cart',24,33,1.2],['barrel',44.5,31.5],['crates',5,56],['crates',66,56],['cart',18,32,.3],['cart',53,33,-.4],['chest',5.5,5.5,0,1,{steal:1}],['chest',5.5,11.5,0,1,{steal:1}],['column',10.5,5.5],['column',17.5,5.5],['column',10.5,11.5],['column',17.5,11.5],['column',52.5,5.5],['column',63.5,5.5],['column',52.5,11.5],['column',63.5,11.5],['tomb',5,20],['tomb',67,20]],
 rocks:[['star',4,22],['star',4,28],['star',10,19],['star',17,19],['star',19,24],['star',4,34],['star',52,22],['star',60,19],['star',67,27],['star',67,33],['ember',52,31],['ember',15,34],['ember',6,43],['ember',20,56],['ember',51,56],['ember',66,44],['ember',28,15],['ember',43,15],['runite',27,31],['runite',45,40],['coal',30,41],['coal',42,41],['coal',28,51],['coal',43,50],['ember',14,57]],
 lamps:[[33,60],[40,60],[28,55],[43,55],[34,48],[38,44],[24,52],[48,52],[18,44],[6,46],[6,56],[17,55],[53,44],[67,47],[54,56],[66,55],[28,38],[44,38],[36,40],[28,32],[43,32],[14,38],[57,38],[6,31],[17,28],[12,21],[23,30],[49,30],[54,28],[66,22],[58,34],[13,15],[58,15],[8,8],[20,5],[20,12],[26,11],[46,11],[31,16],[41,16],[36,21],[36,27],[51,7],[65,7],[58,12]],
 mobs:[['magmacrab',9,4,42,18,16],['imp',10,50,42,18,16],['hound',8,26,30,20,12],['wight',8,51,18,18,18],['wight',3,27,14,18,10],['hound',4,3,18,18,18],['golem',5,4,3,20,11],['imp',3,27,14,18,10],['nine',1,58,8,1,1]]}),
 chasm:{name:'Obsidian Chasm',w:34,h:34,look:'chasm',FL:new Uint8Array(1156),SO:new Uint8Array(1156).fill(1),props:[],rocks:[],lamps:[],mobs:[]},pit:{name:'The Skirmish Pit',w:30,h:30,look:'pit',FL:new Uint8Array(900),SO:new Uint8Array(900),props:[],rocks:[],lamps:[],mobs:[]},line:{name:'The Cinder Line',w:40,h:12,look:'line',FL:new Uint8Array(480),SO:new Uint8Array(480).fill(1),props:[],rocks:[],lamps:[],mobs:[]}});
{const d=DUNGEONS.chasm;for(let y=0;y<34;y++)for(let x=0;x<34;x++){const a=x+.5-17,b=y+.5-15,r=Math.max(Math.abs(a),Math.abs(b),(Math.abs(a)+Math.abs(b))*.7071);if(r<13){d.FL[y*34+x]=1;d.SO[y*34+x]=(a/6.4)**2+((b-13.6)/6)**2<1?1:0}}}

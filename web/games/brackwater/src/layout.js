/* ---------- the map of Saltwick, drawn in code: x runs east, y runs north, one unit = one tile. No 3D in here, so it can be tested on its own. */
const [SEA,SHOAL,SAND,GRASS,DIRT,PAVE,WOOD,ROCK,POOL,FLOOR,ASH,TIDAL,RIVER,WALL,FIELD]=Array(15).keys();
const LAYOUT=(()=>{
const N=256,FL=new Uint8Array(N*N),SO=new Uint8Array(N*N),ED=new Uint8Array(N*N),TH=new Float32Array(N*N),DK=new Float32Array(N*N),LG=new Uint8Array(N*N),TOWN=new Uint8Array(N*N),HC=new Float32Array((N+1)*(N+1));
seed=4242;const I=(x,y)=>y*N+x,ok=(x,y)=>x>=0&&y>=0&&x<N&&y<N;
const each=(x0,y0,x1,y1,f)=>{for(let y=Math.max(0,y0);y<=Math.min(N-1,y1);y++)for(let x=Math.max(0,x0);x<=Math.min(N-1,x1);x++)f(x,y,I(x,y))};
const line=(p,v)=>{let i=0;while(i<p.length-2&&v>p[i+1][0])i++;const [a,b]=p[i],[c,d]=p[i+1];return mix(b,d,smooth(0,1,clamp((v-a)/(c-a),0,1)))};
const L={N,FL,SO,ED,TH,DK,LG,TOWN,HC,buildings:[],props:[],ramps:[],trees:[],spots:[],rocks:[],woods:[],patches:[],npcs:[],mobs:[],lamps:[],walls:[],piers:[],cuts:[]},keep=new Uint8Array(N*N);

/* ---- coast, river, hills */
const southY=[[0,48],[20,45],[45,50],[62,57],[80,58],[190,56],[198,48],[210,44],[218,32],[224,17],[233,10],[242,14],[247,28],[250,44],[256,60]],eastX=[[0,250],[50,249],[80,240],[97,246],[112,253],[126,246],[150,240],[200,238],[256,234]];
const riverX=y=>70+4.5*Math.sin(y*.047+.6)+(y>200?(y-200)*.05:0),riverW=y=>3.6+(y<72?(72-y)*.28:0);
const land=(x,y)=>{const n=(vn(x*.07,y*.07)-.5)*9+(vn(x*.23+9,y*.23)-.5)*3,q=x>84&&x<190?0:smooth(0,1,x<=84?(84-x)/8:(x-190)/8);if(x>85&&x<189)return y>=58;return y>line(southY,x)+n*q&&x<line(eastX,y)+n*.8};
const M=new Uint8Array(N*N);each(0,0,N-1,N-1,(x,y,i)=>M[i]=land(x,y)?1:0);
const far=v=>{const D=new Float32Array(N*N).fill(99);for(let i=0;i<N*N;i++)if(M[i]!==v)D[i]=0;for(let p=0;p<2;p++){for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=I(x,y);if(x)D[i]=Math.min(D[i],D[i-1]+1);if(y)D[i]=Math.min(D[i],D[i-N]+1,x?D[i-N-1]+1.41:99,x<N-1?D[i-N+1]+1.41:99)}for(let y=N-1;y>=0;y--)for(let x=N-1;x>=0;x--){const i=I(x,y);if(x<N-1)D[i]=Math.min(D[i],D[i+1]+1);if(y<N-1)D[i]=Math.min(D[i],D[i+N]+1,x?D[i+N-1]+1.41:99,x<N-1?D[i+N+1]+1.41:99)}}return D};
const inl=far(1),off=far(0);
/* flat steps the town stands on: harbour, market, upper town, keep */
const HAR=1.1,MAR=4,UPP=8.2,KEEP=12.6,step1=x=>x<104?80:x<152?76:82,step2=x=>x<118?141:x<152?137:143;
const terr=(x,y)=>{if(x>=126&&x<168&&y>=182&&y<215)return KEEP;if(x<86||x>=188||y<58)return 0;if(y<step1(x))return HAR;if(y<step2(x)&&x<187)return MAR;if(x>=98&&x<181&&y<182&&y>=step2(x))return UPP;return 0};
const T4=[[86,58,187,76,HAR],[86,82,186,137,MAR],[98,143,180,181,UPP],[126,182,167,214,KEEP]];
const G2=(x,y,cx,cy,rx,ry)=>Math.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2));
each(0,0,N-1,N-1,(x,y,i)=>{if(!M[i]){TH[i]=-.35-Math.min(off[i],16)*.2;FL[i]=off[i]<3?SHOAL:SEA;SO[i]=1;return}
  const t=terr(x,y);if(t){TH[i]=t;FL[i]=t===KEEP?PAVE:GRASS;TOWN[i]=1;return}
  const west=x<riverX(y),n=(vn(x*.045,y*.045)-.5)*2.4+(vn(x*.13+5,y*.13)-.5)*.8;let h=west?.9+smooth(66,120,y)*2.6+smooth(130,200,y)*3.6:1+smooth(62,110,y)*3+smooth(130,190,y)*4;h+=n*smooth(4,16,inl[i]);
  h+=7.5*G2(x,y,14,140,20,19)+4*G2(x,y,36,150,9,8);h+=6*G2(x,y,243,112,16,17);h+=5.5*G2(x,y,233,28,13,15);h-=1.2*G2(x,y,210,196,18,16);
  /* lean toward the nearest step of the town so roads out of it stay walkable */
  let w=1/9,s=h*w;for(const [a,b,c,d,v] of T4){const q=Math.hypot(Math.max(a-x,0,x-c),Math.max(b-y,0,y-d));if(q<18){const k=(1-smooth(0,18,q))/(q*.35+.35);w+=k;s+=v*k}}h=s/w;
  h=mix(.32,h,smooth(0,x>188&&y<74?5:13,inl[i]));{const k=Math.max(G2(x,y,14,140,20,17)>.3?1:0,G2(x,y,243,112,12,13)>.42&&(y>116||y<107)?1:0,x>206&&y>196&&y<234?smooth(206,214,x)*smooth(196,202,y):0);if(k>.5){const q=2.3,f=h/q,b=Math.floor(f);h=(b+smooth(.72,1,f-b)*.35)*q}}h=Math.max(h,.34);TH[i]=h;FL[i]=GRASS;
  const beach=x<66?10+vn(x*.1,3)*9:x>188&&y<72?0:3.4;if(inl[i]<beach&&h<2.2)FL[i]=SAND;if(x>188&&y<72&&inl[i]<16&&y<68)FL[i]=ROCK;
  if(G2(x,y,14,140,20,17)>.34||G2(x,y,36,150,9,8)>.6)FL[i]=ROCK;if(G2(x,y,233,28,14,17)>.3)FL[i]=ROCK;if(G2(x,y,244,112,11,12)>.45&&x>238)FL[i]=ROCK;if(y>=238)FL[i]=ASH});
/* the river cuts a gorge that gets deeper to the north */
each(40,40,110,N-1,(x,y,i)=>{if(!M[i]&&y<54)return;const d=Math.abs(x+.5-riverX(y)),w=riverW(y);if(d<w){FL[i]=RIVER;SO[i]=1;TH[i]=-.9-.5*(1-d/w)}else if(d<w+6&&!TOWN[i]&&M[i]){TH[i]=mix(.45,TH[i],smooth(w,w+6,d));if(d<w+1.5)FL[i]=TH[i]<1?SAND:ROCK}});

/* ---- things people walk on */
const paint=(x,y,r,f)=>each(Math.floor(x-r),Math.floor(y-r),Math.ceil(x+r),Math.ceil(y+r),(a,b,i)=>{if(Math.hypot(a+.5-x,b+.5-y)<=r&&(FL[i]===GRASS||FL[i]===SAND||FL[i]===ROCK||FL[i]===ASH||FL[i]===FIELD))FL[i]=f});
const road=(pts,r=1.5,f=DIRT)=>{for(let k=0;k<pts.length-1;k++){const [a,b]=pts[k],[c,d]=pts[k+1],n=Math.ceil(Math.hypot(c-a,d-b)*2);for(let j=0;j<=n;j++){const t=j/n,x=mix(a,c,t),y=mix(b,d,t),o=(vn(x*.12+k,y*.12)-.5)*1.6;paint(x+o,y-o,r,f)}}};
const pave=(x0,y0,x1,y1,f=PAVE)=>each(x0,y0,x1,y1,(x,y,i)=>{if(FL[i]!==FLOOR)FL[i]=f});
/* stairs: heights run from low to high along dir (n,s,e,w = the way up) */
const ramp=(x0,y0,x1,y1,lo,hi,dir)=>{L.ramps.push({r:[x0,y0,x1,y1],lo,hi,dir});each(x0,y0,x1,y1,(x,y,i)=>{FL[i]=PAVE;SO[i]=0;TOWN[i]=1;const t=dir==='n'?(y+.5-y0)/(y1-y0+1):dir==='s'?1-(y+.5-y0)/(y1-y0+1):dir==='e'?(x+.5-x0)/(x1-x0+1):1-(x+.5-x0)/(x1-x0+1);TH[i]=mix(lo,hi,t)})};
const flat=(x0,y0,x1,y1,h,m=2)=>{if(h==null){let s=0,n=0;each(x0,y0,x1,y1,(x,y,i)=>{s+=TH[i];n++});h=s/n}each(x0-m-3,y0-m-3,x1+m+3,y1+m+3,(x,y,i)=>{if(TOWN[i]||SO[i])return;const d=Math.max(x0-x,x-x1,y0-y,y-y1,0);TH[i]=mix(h,TH[i],smooth(m-.5,m+3.5,d))});return h};
const block=(x0,y0,x1,y1)=>each(Math.floor(x0),Math.floor(y0),Math.floor(x1),Math.floor(y1),(x,y,i)=>SO[i]=1);
/* props: type, x, y (middle), turn, size. SIZE is how many tiles each blocks, 0 = you can walk through it */
const SIZE={barrel:1,crate:1,crates:2,lamp:1,stall:[3,2],well:2,statue:2,bench:0,cart:[2,3],hay:2,trough:[2,1],sign:0,bush:0,planter:1,fountain:4,board:[2,1],anvil:1,furnace:3,range:[3,2],counter:[1,4],counterh:[4,1],table:2,bed:[1,2],shelf:[2,1],shelfv:[1,2],rack:[2,1],bench2:[2,1],net:[3,1],oven:2,pew:[3,1],altar:[3,1],dummy:1,target:1,grave:1,tomb:[2,3],tent:3,campfire:1,woodpile:[2,1],post:0,banner:0,scare:1,windmill:5,crane:2,kegs:[2,1],rug:0,throne:2,chest:1,beehive:1,boatup:[2,4],anchor:2,cannon:[1,2],column:1,pots:1,loom:2,tub:2,flag:0,bookv:[1,3],keel:[6,14],arch:0,dock:0,stairdown:2,stairup:2,ladder:1,brazier:1,mooring:0};
const prop=(t,x,y,r=0,s=1,o)=>{const z=SIZE[t];if(z){let [w,d]=Array.isArray(z)?z:[z,z];if(Math.abs(Math.sin(r))>.7)[w,d]=[d,w];if(!o?.in){let no=0;each(Math.floor(x-w/2+.01),Math.floor(y-d/2+.01),Math.floor(x+w/2-.01),Math.floor(y+d/2-.01),(a,b,i)=>no|=keep[i]);if(no)return null}block(x-w/2+.01,y-d/2+.01,x+w/2-.01,y+d/2-.01)}const p={t,x,y,r,s,...o};L.props.push(p);return p};
const lamp=(x,y)=>{if(!SO[I(x|0,y|0)]&&!keep[I(x,y)]){L.lamps.push([x+.5,y+.5]);SO[I(x,y)]=1}};
/* buildings: r = tiles, door = [side, tiles along], floors, open = you can walk in */
const B=(name,r,door,o={})=>{const [x0,y0,x1,y1]=r,h=TOWN[I(x0,y0)]?TH[I(x0,y0)]:flat(x0,y0,x1,y1,o.h,2);each(x0,y0,x1,y1,(x,y,i)=>{FL[i]=FLOOR;TH[i]=h;SO[i]=o.open?0:1});
  if(o.open)for(let x=x0;x<=x1;x++){wallEdge(x,y1,1);wallEdge(x,y0,4)}if(o.open)for(let y=y0;y<=y1;y++){wallEdge(x1,y,2);wallEdge(x0,y,8)}
  const [s,k]=door,d=s==='n'?[x0+k,y1,1]:s==='s'?[x0+k,y0,4]:s==='e'?[x1,y0+k,2]:[x0,y0+k,8],out=[d[0]+(s==='e')-(s==='w'),d[1]+(s==='n')-(s==='s')];if(o.open)openEdge(...d);
  for(let j=0;j<3;j++){const x=out[0]+j*((s==='e')-(s==='w')),y=out[1]+j*((s==='n')-(s==='s'));if(ok(x,y)&&FL[I(x,y)]===GRASS)FL[I(x,y)]=TOWN[I(x,y)]?PAVE:DIRT}
  each(out[0]-1,out[1]-1,out[0]+1,out[1]+1,(x,y,i)=>keep[i]=1);const b={name,r,door:[...d,s],out,y:h,floors:o.floors||1,open:!!o.open,...o};L.buildings.push(b);return b};
const OPP={1:[0,1,4],2:[1,0,8],4:[0,-1,1],8:[-1,0,2]},wallEdge=(x,y,s)=>{ED[I(x,y)]|=s;const [a,b,o]=OPP[s];if(ok(x+a,y+b))ED[I(x+a,y+b)]|=o},openEdge=(x,y,s)=>{ED[I(x,y)]&=~s;const [a,b,o]=OPP[s];if(ok(x+a,y+b))ED[I(x+a,y+b)]&=~o};
/* a terrace of houses between x0 and x1 (or y0 and y1 when the doors face east or west) */
const row=(x0,x1,y0,y1,face,o={})=>{const v=face==='e'||face==='w';let a=v?y0:x0;const e=v?y1:x1;while(a+5<=e){let w=Math.min(ri(o.w?.[0]||6,o.w?.[1]||9),e-a+1);if(e-a+1-w<5&&e-a+1-w>0)w=Math.min(e-a+1,11);const s=rnd()<.3?1:0,r=v?[x0+(face==='w'?s:0),a,x1-(face==='e'?s:0),a+w-1]:[a,y0+(face==='s'?s:0),a+w-1,y1-(face==='n'?s:0)],n=v?r[3]-r[1]:r[2]-r[0];B('',r,[face,ri(1,n-1)],{floors:pick(o.floors||[1,2,2]),kind:'house'});a+=w+(rnd()<(o.alley??.3)?ri(1,2):0)}};

/* ---- roads outside town */
road([[84,110],[60,110],[50,112],[40,120],[33,128]],1.7);road([[52,111],[44,100],[32,96],[26,84],[28,70],[24,60]],1.5);road([[98,151],[80,151],[60,152],[50,158],[42,170],[36,186]],1.6);
road([[116,176],[116,190],[121,206],[126,226],[126,240]],1.8);road([[118,196],[104,198],[96,206]],1.4);road([[186,111],[200,112],[216,108],[234,111]],1.7);road([[200,112],[204,130],[206,150],[204,168],[212,184]],1.5);road([[180,174],[190,170],[204,166]],1.4);road([[188,66],[200,72],[212,66],[218,50],[221,40]],1.5);road([[200,112],[202,92],[202,74]],1.4);road([[33,128],[20,124],[2,122]],1.4);road([[204,130],[222,136]],1.2);road([[206,150],[224,160]],1.2);
road([[36,186],[52,192],[56,206]],1.2);road([[44,100],[18,104]],1.2);

/* ---- town: streets first, then the big names, then rows of houses */
pave(86,58,187,63);pave(120,58,135,82);pave(88,64,187,64);
pave(112,98,145,129);pave(124,82,131,98);pave(86,88,185,90);pave(84,110,112,112);pave(145,110,186,112);pave(88,130,184,132);pave(98,84,99,134);pave(162,84,164,134);pave(121,129,134,137);
pave(123,144,132,156);pave(98,150,180,152);pave(100,171,180,173);pave(143,174,150,182);pave(114,153,115,176);pave(142,153,143,171);pave(116,154,141,170,GRASS);pave(127,154,128,170);pave(116,162,141,163);pave(114,174,118,182);
ramp(123,76,132,81,HAR,MAR,'n');ramp(94,80,97,85,HAR,MAR,'n');ramp(168,82,171,87,HAR,MAR,'n');ramp(121,137,134,144,MAR,UPP,'n');ramp(104,141,107,148,MAR,UPP,'n');ramp(171,143,174,150,MAR,UPP,'n');ramp(143,182,150,189,UPP,KEEP,'n');
pave(94,76,97,79);pave(168,64,171,81);pave(104,133,107,140);pave(171,133,174,142);pave(104,149,107,150);
/* harbour */
B('Salvage Buyer',[108,66,117,73],['s',4],{open:1,floors:2,kind:'salvage',roof:'#5e6b66'});B('Harbourmaster',[137,66,145,73],['s',4],{open:1,floors:3,kind:'office',roof:'#39454f',wall:'#cdb68a'});
for(const [a,b] of [[87,93],[99,106],[148,157],[158,166]])B('Warehouse',[a,67,b,74],['s',2+(b-a>>2)],{floors:2,kind:'ware',roof:pick(['#7d4a2c','#75613f','#4c5a49'])});
/* the one at the east end is the Chart House now */Object.assign(L.buildings.at(-1),{name:'The Chart House',kind:'chart'});B('Boatwright',[172,68,179,75],['s',3],{open:1,floors:1,kind:'boat',roof:'#75613f'});
/* around the square */
B('Rusty Anchor',[100,99,111,108],['e',4],{open:1,floors:3,kind:'tavern',roof:'#39454f',wall:'#cdb68a'});B('Blade Shop',[102,114,111,122],['e',4],{open:1,floors:2,kind:'blades',roof:'#86382a'});
B('Cookhouse',[146,99,156,108],['w',4],{open:1,floors:2,kind:'cook',roof:'#a5603a'});B('General Store',[146,114,155,122],['w',4],{open:1,floors:2,kind:'store',roof:'#4c5a49'});
B('Guildhall',[110,91,122,97],['n',6],{open:1,floors:2,kind:'guild',roof:'#39454f',tower:1});B('Counting House',[134,91,145,97],['n',5],{open:1,floors:3,kind:'bank',roof:'#5b3a5c',wall:'#d8d2c0',stone:1});
B('Smithy',[166,100,177,109],['n',5],{open:1,floors:1,kind:'smith',roof:'#4b4440',stone:1});B('Workshop',[166,113,176,121],['s',5],{open:1,floors:2,kind:'craft',roof:'#7d4a2c'});B('Tannery',[179,100,185,109],['n',3],{open:1,floors:1,kind:'tan',roof:'#75613f'});
/* upper town */
B('Chapel of the Tides',[99,155,110,169],['s',5],{open:1,floors:2,kind:'chapel',roof:'#39454f',stone:1,steeple:1});B('Contract Hall',[146,154,156,161],['s',5],{open:1,floors:2,kind:'slayer',roof:'#3a2f3d',wall:'#c9b48c'});B('Library',[159,154,170,162],['s',5],{open:1,floors:3,kind:'library',roof:'#5b3a5c',stone:1});
B('Gullcrest Manor',[146,164,160,170],['n',7],{floors:3,kind:'manor',roof:'#86382a'});B('Vane House',[163,164,177,170],['n',7],{floors:3,kind:'manor',roof:'#38506b'});
/* the keep */
B('Saltwick Keep',[138,201,156,212],['s',9],{floors:4,kind:'keep',stone:1,roof:'#4a4a54'});B('Barracks',[129,194,136,207],['e',6],{open:1,floors:2,kind:'barracks',roof:'#86382a',stone:1});
/* houses */
row(87,97,91,97,'s');row(86,97,102,109,'n');row(87,97,114,121,'s');row(101,109,91,97,'s',{w:[7,9]});row(87,97,122,129,'n');row(101,111,124,129,'n',{floors:[1,2]});row(89,103,133,138,'s',{floors:[1,2]});row(108,119,133,136,'s',{floors:[1]});
row(104,121,84,87,'n',{floors:[1,2],w:[5,8]});row(134,161,84,87,'n',{floors:[1,2],w:[5,8]});row(146,161,91,97,'s');row(165,184,91,98,'s',{floors:[2,2,3]});row(146,161,124,129,'n');row(165,185,123,129,'n');row(136,170,133,136,'s',{floors:[1],w:[6,9]});row(176,186,133,140,'s');row(178,185,113,121,'s');row(158,161,99,108,'e',{w:[5,5],floors:[1]});row(157,161,114,121,'e',{w:[4,8],floors:[2]});
row(108,120,144,149,'n',{floors:[2,3]});row(135,169,145,149,'n',{floors:[2,3]});row(99,113,175,181,'s',{floors:[2,3]});row(120,142,175,181,'s',{floors:[2,3,3]});row(152,179,175,181,'s',{floors:[2,3]});row(172,179,154,162,'w',{floors:[2,3],w:[8,9]});
/* outside: farms, cottages, huts */
B('Barley Farm',[88,196,98,203],['e',4],{open:1,floors:2,kind:'farm',roof:'#a5603a'});B('Barn',[88,208,97,218],['e',5],{floors:2,kind:'barn',roof:'#7a3322',wall:'#8c5a3c'});B('Marrow Farm',[12,100,22,107],['s',5],{open:1,floors:2,kind:'farm',roof:'#a5603a'});B('Cow Barn',[24,106,33,113],['s',4],{floors:2,kind:'barn',roof:'#7a3322',wall:'#8c5a3c'});
for(const [x,y,s] of [[191,116,'s'],[192,100,'n'],[210,116,'s'],[219,98,'n'],[208,96,'w'],[214,128,'w'],[190,124,'e'],[218,138,'s'],[222,120,'s']])B('Cottage',[x,y,x+6,y+5],[s,3],{floors:1,kind:'house'});
for(const [x,y,s] of [[40,130,'w'],[38,138,'s'],[46,124,'s']])B("Miner's Hut",[x,y,x+5,y+4],[s,2],{floors:1,kind:'hut',roof:'#75613f'});for(const [x,y,s] of [[14,72,'s'],[34,74,'s'],[44,68,'s']])B('Shoals Hut',[x,y,x+5,y+4],[s,2],{floors:1,kind:'hut',roof:'#75613f'});
B('Gatehouse',[132,228,138,233],['w',2],{floors:2,kind:'hut',stone:1,roof:'#39454f'});
flat(18,188,45,215,null,3);{const r=[18,188,45,215],h=TH[I(20,190)];each(20,190,43,213,(x,y,i)=>FL[i]=FLOOR);const e=(x,y,s,p)=>{if(rnd()<p)wallEdge(x,y,s)};for(let x=20;x<=43;x++){if(x<30||x>33)e(x,190,4,.86);e(x,213,1,.92)}for(let y=190;y<=213;y++){e(20,y,8,.9);if(y<200||y>202)e(43,y,2,.82)}for(let y=192;y<=211;y++)if(y%4<2){if(y!==200){e(26,y,2,.6);e(37,y,8,.6)}}L.abbey={r,y:h}}

/* ---- walls of the keep and the Tide-Wall */
const wallRun=(x0,y0,x1,y1,h,kind)=>{L.walls.push({r:[x0,y0,x1,y1],h,kind});each(x0,y0,x1,y1,(x,y,i)=>{SO[i]=1;FL[i]=WALL})};
wallRun(126,190,142,191,3.4,'keep');wallRun(151,190,167,191,3.4,'keep');wallRun(126,192,127,214,3.4,'keep');wallRun(166,192,167,214,3.4,'keep');wallRun(128,213,165,214,3.4,'keep');
L.towers=[[126.5,190.5,3.4,7,'keep'],[167,190.5,3.4,7,'keep'],[126.5,214,3.4,8,'keep'],[167,214,3.4,8,'keep'],[141.4,190.8,2.6,6,'keep'],[152.6,190.8,2.6,6,'keep']];
for(const [a,b] of [[0,66],[80,121],[132,238]])wallRun(a,236,b,239,6,'tide');each(67,236,79,239,(x,y,i)=>SO[i]=1);wallRun(122,236,131,239,6,'gate');L.gateway=[124,128];for(const x of [8,34,58,88,108,150,176,202,228])L.towers.push([x,237.6,5,9,'tide']);L.towers.push([119.5,237.6,5,11,'tide'],[133.5,237.6,5,11,'tide']);each(0,240,N-1,N-1,(x,y,i)=>SO[i]=1);each(124,236,128,246,(x,y,i)=>{SO[i]=0;FL[i]=ASH});
each(120,226,133,235,(x,y,i)=>{if(FL[i]===GRASS)FL[i]=DIRT});

/* ---- piers, bridges, the wreck bar */
const DECK=.8,deck=(x0,y0,x1,y1,h=DECK,pier=true)=>{each(x0,y0,x1,y1,(x,y,i)=>{DK[i]=h;FL[i]=WOOD;SO[i]=0});if(pier)L.piers.push([x0,y0,x1,y1])};
for(const p of [[91,38,94,58],[105,32,108,58],[118,28,121,58],[133,20,137,58],[148,34,151,58],[163,40,166,58],[100,36,113,39],[128,24,142,27],[143,40,156,43]])deck(...p);
const bridge=(x0,x1,y0,y1,h0,h1,kind)=>{L.bridge=[...(L.bridge||[]),{x0,x1,y0,y1,h0,h1,kind}];each(x0,y0,x1,y1,(x,y,i)=>{const t=(x+.5-x0)/(x1-x0+1);DK[i]=mix(h0,h1,t)+.55*Math.sin(t*Math.PI);FL[i]=WOOD;SO[i]=0})};
const edgeAt=(y,d)=>{let x=Math.round(riverX(y));while(TH[I(x,y)]<(d.h||1.4)&&Math.abs(x-riverX(y))<14)x+=d.s;return x};
for(const [y0,y1,k] of [[109,111,'wood'],[150,152,'stone']]){const w=Math.floor(riverX(y0)-riverW(y0)-6),e=Math.ceil(riverX(y0)+riverW(y0)+6);bridge(w,e,y0,y1,TH[I(w-1,y0)],TH[I(e+1,y0)],k);for(const [x,s] of [[w-1,-1],[e+1,1]])for(let j=0;j<4;j++)each(x+s*j,y0-1,x+s*j,y1+1,(a,b,i)=>{if(!TOWN[i]){TH[i]=mix(TH[I(x,y0)],TH[i],j/5);FL[i]=DIRT;SO[i]=0}})}
each(100,2,166,23,(x,y,i)=>{const q=((x-133)/25)**2+((y-11)/8.6)**2+(vn(x*.2,y*.2)-.5)*.5;if(q<1&&FL[i]!==WOOD){FL[i]=TIDAL;SO[i]=0;TH[i]=-.28-q*.12}});L.wreck=[133,10];
/* breakwater */
each(176,34,196,57,(x,y,i)=>{const cy=57-(x-176)**2*.0,cx=189-Math.max(0,(48-y))**1.35*.35;if(Math.abs(x-cx)<3.1&&y>36&&y<59&&!M[i]){FL[i]=PAVE;TH[i]=1.15;SO[i]=0;TOWN[i]=1}});each(184,54,192,62,(x,y,i)=>{if(x<188)return;if(!TOWN[i]&&TH[i]<1.4){TH[i]=1.1;FL[i]=PAVE;SO[i]=0}});
/* Bell cape: a causeway up to the cave mouth */
flat(216,34,226,42,1.6,2);each(217,33,226,41,(x,y,i)=>{FL[i]=ROCK;SO[i]=0});L.bell=[233,26];each(222,14,246,38,(x,y,i)=>{if(((x-233.5)/11)**2+((y-25.5)/11.5)**2<1&&!(x<226&&y>33))SO[i]=1});
/* ---- the Bare: when the tide goes, the whole harbour goes with it. All of this is walkable, but only at Lowtide */
const bareE=y=>y>=36?184.4-Math.pow(Math.max(0,48-y),1.35)*.35:Math.min(196,174.4+(36-y)*.8);L.bareE=bareE;L.bare=[2,1,196,57];
each(2,1,196,57,(x,y,i)=>{if(M[i]||DK[i]||FL[i]===WOOD||FL[i]===PAVE||FL[i]===RIVER||x+.5>bareE(y+.5)||x>57&&x<85&&y>52)return;const D=off[i],bar=((x-133)/25)**2+((y-11)/8.6)**2+(vn(x*.2,y*.2)-.5)*.5;
  let h=-.42-2.35*smooth(0,27,D)+((vn(x*.085,y*.085)-.5)*1.7+(vn(x*.31+4,y*.31)-.5)*.35)*smooth(1,10,D);h=mix(h,-1.75,smooth(0,5,Math.min(x-20,74-x,y-18,39-y)));h=clamp(h,-3.5,-.32);if(bar<2.1)h=mix(-.28-Math.min(bar,1)*.12,h,smooth(.75,2.1,bar));FL[i]=TIDAL;SO[i]=0;TH[i]=h});
/* slipways: the ways down off the quay */
L.slips=[[84,58],[123,58],[139,58],[156,58],[171,58]];for(const [x0] of L.slips)each(x0-1,46,x0+6,57,(x,y,i)=>{if(DK[i]||FL[i]!==TIDAL)return;const t=clamp((y+.5-46)/12,0,1),e=x<x0||x>x0+5?.55:1;TH[i]=mix(TH[i],mix(TH[I(x0+2,45)],1.12,t),e)});for(const [x0] of L.slips)each(x0,58,x0+5,59,(x,y,i)=>{keep[i]=1});
L.beacon=[243,112];flat(238,107,248,117,null,2);block(241,110,245,114);

/* ---- heights at the corners, and ledges wherever a step is too tall to walk */
const cliff=1.05;each(0,0,N-1,N-1,(x,y,i)=>{if(DK[i]&&FL[i]===WOOD)return;const h=TH[i];if(SO[i]&&h<0)return;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){if(!ok(x+a,y+b))continue;const j=I(x+a,y+b),hj=FL[j]===WOOD&&DK[j]?DK[j]:TH[j];if(h-hj>(TOWN[i]&&TOWN[j]?.7:cliff)&&FL[i]!==WALL){if(FL[j]===RIVER&&h<1.2)continue;LG[i]=TOWN[i]?1:2}}});
for(const r of L.ramps)each(...r.r,(x,y,i)=>LG[i]=0);each(0,0,N-1,N-1,(x,y,i)=>{if(LG[i]){if(FL[i]===FLOOR)LG[i]=0;else SO[i]=1}});
for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){let s=0,n=0,lo=99,hi=-99;for(const [a,b] of [[0,0],[-1,0],[0,-1],[-1,-1]]){const x=clamp(i+a,0,N-1),y=clamp(j+b,0,N-1),h=TH[I(x,y)];s+=h;n++;lo=Math.min(lo,h);hi=Math.max(hi,h)}HC[j*(N+1)+i]=hi-lo>.7?lo:s/n}
for(const {r:[x0,y0,x1,y1],lo,hi,dir} of L.ramps)for(let j=y0;j<=y1+1;j++)for(let i=x0;i<=x1+1;i++){const t=dir==='n'?(j-y0)/(y1-y0+1):dir==='s'?1-(j-y0)/(y1-y0+1):dir==='e'?(i-x0)/(x1-x0+1):1-(i-x0)/(x1-x0+1);HC[j*(N+1)+i]=mix(lo,hi,t)}

/* ---- gathering: where every skill is trained */
const free=(x,y,r=0)=>{for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){const i=I(clamp(x+a,0,N-1),clamp(y+b,0,N-1));if(SO[i]||FL[i]===FLOOR||DK[i])return false}return true};
const sow=(n,x0,y0,x1,y1,gap,test,add)=>{const got=[];for(let k=0;k<n*60&&got.length<n;k++){const x=ri(x0,x1),y=ri(y0,y1);if(!free(x,y,1)||!test(x,y,I(x,y))||got.some(g=>Math.hypot(g[0]-x,g[1]-y)<gap))continue;got.push([x,y]);add(x,y)}return got};
const nearRoad=(x,y,r)=>{for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++)if(ok(x+a,y+b)&&[DIRT,PAVE].includes(FL[I(x+a,y+b)]))return true;return false};
sow(16,190,42,216,66,5,(x,y,i)=>FL[i]===ROCK&&TH[i]<3.2,(x,y)=>{L.spots.push(['pool',x+.5,y+.5]);block(x-1,y,x+1,y)});sow(16,3,46,58,70,6,(x,y,i)=>FL[i]===SAND,(x,y)=>L.spots.push(['shoals',x+.5,y+.5]));
for(const [x,y] of [[131,9],[136,12],[126,11],[140,9],[122,8]])L.spots.push(['wreck',x+.5,y+.5]);
for(const [x,y] of [[89.6,44],[95.6,50],[103.4,46],[109.8,42],[116.4,34],[116.4,46],[122.8,38],[131.4,32],[139,46],[131.4,50],[146.4,38],[152.8,50],[161.4,46],[167.8,52],[107,30.4],[120,26.4],[135,18.4]])L.spots.push(['fish',x+.0,y+.0]);
/* wood: pines, oaks, hollow willows by the river, heartwood deep in the goblin wood */
const wood=(k,n,x0,y0,x1,y1,g,t=()=>true)=>sow(n,x0,y0,x1,y1,g,(x,y,i)=>FL[i]===GRASS&&!nearRoad(x,y,1)&&t(x,y),(x,y)=>{L.woods.push([k,x+.5,y+.5]);SO[I(x,y)]=1});
wood('pine',26,4,160,60,184,4);wood('pine',22,186,140,236,176,4);wood('oak',14,186,86,234,142,5);wood('oak',14,84,186,122,230,5);wood('oak',10,8,84,54,116,5);wood('willow',16,50,116,90,230,4,(x,y)=>Math.abs(x-riverX(y))<16);wood('heart',10,214,206,236,232,4);wood('oak',10,100,154,142,170,5);
/* ore on the quarry floor and hillside; the good stuff is in the mine */
flat(36,116,48,122,null,1);each(35,115,50,123,(x,y,i)=>{if(FL[i]===GRASS)FL[i]=ROCK});for(const [k,x,y] of [['copper',37,117],['copper',40,116],['tin',43,117],['tin',46,116],['copper',48,119],['tin',37,121],['iron',49,122],['iron',41,122],['iron',35,119],['salt',45,121]]){L.rocks.push([k,x+.5,y+.5]);SO[I(x,y)]=1}
L.mine=[28,131];flat(27,125,35,131,null,2);each(24,132,34,140,(x,y,i)=>{SO[i]=1});
/* farm patches */
for(const [x0,y0,n,m] of [[101,206,3,2],[36,88,3,2],[196,122,2,1]])for(let b=0;b<m;b++)for(let a=0;a<n;a++){const x=x0+a*5,y=y0+b*5;flat(x,y,x+2,y+2,null,1);each(x,y,x+2,y+2,(u,v,i)=>{FL[i]=FIELD;SO[i]=0});L.patches.push([x+1.5,y+1.5])}
/* barley fields and pasture */
L.fields=[];for(const [a,b,c,d] of [[100,220,120,232],[130,217,150,226],[156,218,182,232],[38,76,52,83]]){each(a,b,c,d,(x,y,i)=>{if(FL[i]===GRASS&&!SO[i])FL[i]=FIELD});L.fields.push([a,b,c,d])}
const fence=(x0,y0,x1,y1,gate)=>{for(let x=x0;x<=x1;x++)for(const [y,s] of [[y0,4],[y1,1]])if(!gate.some(g=>g[0]===x&&g[1]===y)&&!SO[I(x,y)]&&FL[I(x,y)]!==DIRT){wallEdge(x,y,s);(L.fence??=[]).push([x,y,s])}for(let y=y0;y<=y1;y++)for(const [x,s] of [[x0,8],[x1,2]])if(!gate.some(g=>g[0]===x&&g[1]===y)&&!SO[I(x,y)]&&FL[I(x,y)]!==DIRT){wallEdge(x,y,s);(L.fence??=[]).push([x,y,s])}};
fence(6,86,22,97,[[14,97],[15,97]]);fence(171,193,185,209,[[177,193],[178,193]]);
/* goblin camps */
L.palisade=[];const camp=(x0,y0,x1,y1,gates,tents)=>{flat(x0,y0,x1,y1,null,1);each(x0,y0,x1,y1,(x,y,i)=>{if(FL[i]===GRASS&&vn(x*.3,y*.3)>.5)FL[i]=DIRT;SO[i]=0});const g=(x,y)=>gates.some(q=>Math.hypot(q[0]-x,q[1]-y)<1.6);for(let x=x0;x<=x1;x++)for(const [y,s] of [[y0,4],[y1,1]])if(!g(x,y)){wallEdge(x,y,s);L.palisade.push([x,y,s])}for(let y=y0;y<=y1;y++)for(const [x,s] of [[x0,8],[x1,2]])if(!g(x,y)){wallEdge(x,y,s);L.palisade.push([x,y,s])}for(const [x,y,s] of tents)prop('tent',x,y,rr(-.6,.6),s||1);prop('campfire',(x0+x1)/2+.5,(y0+y1)/2+.5)};
camp(202,184,228,206,[[212,184],[202,196]],[[206,202,1.1],[212,203,1],[224,202,1.2],[224,188,1.1],[206,188,1],[218,202,1.9]]);camp(188,186,198,194,[[193,186]],[[190,192],[196,192]]);camp(216,152,226,162,[[216,157]],[[219,160],[224,155]]);

/* ---- street furniture */
prop('fountain',128.5,114);for(const [x,y,r,c] of [[116.5,103,0,0],[116.5,108,0,1],[140.5,103,0,2],[140.5,108,0,3],[116.5,119,0,4],[116.5,124,0,1],[140.5,119,0,0],[140.5,124,0,5],[122.5,121,0,2],[134.5,121,0,3],[122.5,105,0,5],[134.5,105,0,4]])prop('stall',x,y,r,1,{c});
prop('board',120,99.5);prop('well',90.5,64.8);prop('statue',128,166.5,0,1.5);prop('statue',147,196,0,1.2);for(const [x,y] of [[118,158],[138,158],[118,168],[138,168],[124,160],[132,160]])prop('bench',x,y,rnd()*6);
for(let x=88;x<186;x+=9)for(const y of [87,91])if(free(x,y))lamp(x,y);for(let x=100;x<180;x+=9)for(const y of [149,153,170,174])if(free(x,y))lamp(x,y);for(const [x,y] of [[112,98],[145,98],[112,129],[145,129],[121,113],[136,113],[122,83],[133,83],[120,136],[135,136],[122,145],[133,145],[142,190],[151,190],[126,133],[101,113],[153,113]])if(free(x,y))lamp(x,y);
for(let x=90;x<186;x+=11)lamp(x,59);for(const [x0,y0,x1,y1] of L.piers)for(let y=y0+2;y<56&&y<=y1;y+=9){L.lamps.push([x0+.35,y+.5]);}
for(const [x,y] of [[82,112],[78,108],[58,113],[46,114],[34,124],[82,154],[58,155],[46,166],[38,184],[119,188],[123,206],[129,226],[190,113],[204,114],[220,111],[236,114],[206,132],[204,150],[202,168],[192,68],[204,73],[216,54],[219,43],[24,64],[30,84],[42,102]])if(free(x,y))lamp(x,y);
{let k=0;for(const b of L.buildings){if(!TOWN[I(b.r[0],b.r[1])])continue;const [x0,y0,x1,y1]=b.r,s=b.door[3];for(let j=0;j<4;j++){const x=s==='e'?x1+1:s==='w'?x0-1:ri(x0,x1),y=s==='n'?y1+1:s==='s'?y0-1:ri(y0,y1);if(!ok(x,y)||Math.hypot(x-b.out[0],y-b.out[1])<2||!free(x,y)||rnd()<.35)continue;prop(pick(b.kind==='ware'||y<76?['barrel','crate','crates','barrel','net']:['barrel','planter','planter','crate','bench','woodpile','pots']),x+.5,y+.5,s==='n'?Math.PI:s==='e'?Math.PI/2:s==='w'?-Math.PI/2:0);k++}}}
for(const [t,x,y,r,s] of [['crane',122.5,60.5,0],['crane',158.5,60.5,.4],['anchor',130,65,.5,1.3],['net',102,60.8,0],['net',146,60.8,.2],['net',94,60.8,-.1],['cart',140.5,63.5,1.5],['cart',113,63.5,1.6],['cart',90,111,1.5],['cart',150,113,1.5],['cannon',150.5,59.5,0],['cannon',154.5,59.5,0],['crates',111,60.5],['crates',127,60.4],['crates',156,64.8],['crates',168,60.8],['kegs',106,64.8],['kegs',160,64.8],['keel',184,67.5,0],['banner',121.4,137.4],['banner',134.6,137.4],['flag',147,213],['dummy',155.5,195.5],['dummy',158.5,195.5],['dummy',161.5,195.5],['target',163.5,198.5],['target',163.5,201.5],['rack',133,192.6],['cannon',138.5,193.5,Math.PI],['cannon',155,193,Math.PI],
  ['windmill',114.5,214.5],['hay',99.5,210.5],['hay',99.5,214.5],['hay',34.5,108.5],['hay',36.5,111],['trough',12,88.5],['trough',181,196.5],['scare',110,226],['scare',140,222],['scare',168,225],['cart',86.5,206.5,.3],['beehive',84.5,212.5],['beehive',86.5,214.5],['well',104.5,201],['well',206,104.8],['boatup',40,60,.7],['boatup',18,56,-.5],['net',30,63,.3],['net',50,64,.1],['crates',47,65.5],['cart',37,126,.6],['cart',44.5,128,.2],['crates',36,132.5],['woodpile',43.5,135.5],['campfire',46.5,132.5],['woodpile',213,121.5],['hay',198.5,128],['well',42,112.5],['crates',224,41],['barrel',218.5,36.5]])prop(t,x,y,r||0,s||1);
/* gardens, hedges */
for(let x=117;x<141;x+=2)for(const y of [154,170])if(free(x,y))prop('bush',x+.5,y+.5,rnd()*6,rr(.9,1.2));for(let y=156;y<170;y+=2)for(const x of [116,141])if(free(x,y))prop('bush',x+.5,y+.5,rnd()*6,rr(.9,1.2));for(let i=0;i<90;i++){const x=ri(88,184),y=ri(80,181);if(FL[I(x,y)]===GRASS&&free(x,y))prop(rnd()<.6?'bush':'planter',x+.5,y+.5,rnd()*6,rr(.8,1.2))}
/* graves */
for(let i=0,n=0;i<400&&n<64;i++){const x=ri(46,62),y=ri(186,218);if(free(x,y)&&FL[I(x,y)]===GRASS&&(x+y)%2===0){prop('grave',x+.5,y+.5,rr(-.15,.15),rr(.9,1.15));n++}}for(const [x,y] of [[50,200],[56,196],[52,212],[58,208]])if(free(x,y,1))prop('tomb',x,y);
/* inside the open buildings: [type, x, y, turn] with x,y from the building's corner */
const IN={salvage:[['counterh',5,5.5],['crates',2,6.8],['crates',8,6.8],['shelf',5,7.6],['barrel',1.5,1.5]],office:[['counterh',4.5,4.5],['shelf',2,7.6],['shelf',7,7.6],['table',1.6,1.8]],boat:[['bench2',3,5.6],['bench2',8,5.6],['woodpile',10.6,1.6],['crates',1.6,5]],
 tavern:[['counter',2.5,5],['kegs',1.4,8.6],['kegs',1.4,1.6],['table',6,2.4],['table',6,8],['table',9.6,8],['stairdown',9.6,1.6]],blades:[['counter',3.5,4.5],['rack',2,8.4],['rack',5,8.4],['rack',8,8.4],['chest',1.5,1.5]],cook:[['range',8.4,5,-1.571],['table',5,8],['shelf',2,9.4],['barrel',10.4,9.4],['pots',10.4,1.6]],
 store:[['counter',6.5,4.5],['shelfv',9.4,2],['shelfv',9.4,7],['crates',2,7.6],['barrel',5.5,.6]],guild:[['counterh',6.5,2.6],['bookv',.6,4],['bookv',12.4,4],['table',3,4.6]],bank:[['counterh',4,2.6],['counterh',8,2.6],['chest',1.6,.8],['chest',6,.8],['chest',10.6,.8]],
 smith:[['furnace',2.4,2.4],['furnace',9.6,2.4],['anvil',5.5,4.5],['anvil',7.5,3.5],['tub',3,7.6],['rack',9.6,8.6]],craft:[['bench2',3,6.6],['bench2',7,6.6],['loom',9.2,2],['shelf',5,8.4],['pots',1.6,2]],tan:[['tub',2,2.4],['tub',5,2.4],['rack',2,7],['counterh',4,5]],
 chapel:[['altar',6,13.4],['pew',3.2,5],['pew',8.8,5],['pew',3.2,7.4],['pew',8.8,7.4],['pew',3.2,9.8],['pew',8.8,9.8],['brazier',2.5,13.5],['brazier',9.5,13.5]],slayer:[['counterh',5.5,5.5],['rack',2,7.4],['rack',9,7.4],['table',2.4,2.4]],library:[['bookv',2.6,5.5],['bookv',5,5.5],['bookv',7.4,5.5],['bookv',9.8,5.5],['table',10,1.9],['shelf',3,8.4],['shelf',6,8.4],['shelf',9,8.4]],
 barracks:[['bed',1.6,2],['bed',1.6,5],['bed',1.6,8],['bed',1.6,11],['rack',5,13.4],['table',5.4,2.2],['chest',.6,12.6]],farm:[['table',4,5],['bed',9.6,6.4],['shelf',2,7.4],['barrel',.6,.6]]};
for(const b of L.buildings)if(b.open)for(const [t,x,y,r] of IN[b.kind]||[])prop(t,b.r[0]+x,b.r[1]+y,r||0,1,{b:b.name,in:1});
prop('stairdown',31.5,209,0,1,{in:1});prop('altar',31.5,211.5,0,1.2,{in:1});for(const [x,y] of [[24.5,193],[39.5,193],[24.5,198],[39.5,198],[24.5,204],[39.5,204],[24.5,209],[39.5,209]])prop('column',x,y,0,rr(.6,1.3));
/* stairs and ladders between the town and what's under it */
prop('ladder',89.5,65.8);prop('ladder',160.5,210.5);

/* ---- trees for looks: thick in the woods, thin on farmland, none on streets */
const dens=(x,y)=>x>184&&y>140?.115:x<62&&y>158&&y<186?.12:x<62&&y>=186?.02:x>190&&y>80?.03:x<62&&y>84?.022:y>184&&x<186?.016:x>76&&x<98&&y>112?.05:.012;
for(let y=62;y<235;y++)for(let x=0;x<N-4;x++){const i=I(x,y);if(FL[i]!==GRASS||TOWN[i]||SO[i]||ED[i]||rnd()>dens(x,y)*(.4+vn(x*.09,y*.09)*1.4)||nearRoad(x,y,2))continue;if(L.patches.some(p=>Math.hypot(p[0]-x,p[1]-y)<8)||L.buildings.some(b=>x>b.r[0]-3&&x<b.r[2]+3&&y>b.r[1]-3&&y<b.r[3]+3))continue;if(x>5&&x<24&&y>84&&y<99||x>169&&x<187&&y>190&&y<212)continue;if(x>200&&x<230&&y>182&&y<208)continue;L.trees.push([x,y]);SO[i]=1}
/* shortcuts for good climbers: [name, Agility level, from, to, kind] */
L.cuts=[['Harbour drainpipe',5,[152,80],[152,84],'climb'],['Stepping stones',12,[0,130],[0,130],'hop'],['Keep wall',18,[125,210],[128,210],'climb'],['Quarry cliff',24,[33,122],[0,0],'climb']];
{const c=L.cuts[1],y=130;let a=Math.floor(riverX(y)),b=a;while(SO[I(a,y)]&&a>40)a--;while(SO[I(b,y)]&&b<100)b++;c[2]=[a,y];c[3]=[b,y];const d=L.cuts[0];let q=78;while(!LG[I(152,q)]&&q<90)q++;d[2]=[152,q-1];while(LG[I(152,q)]||SO[I(152,q)])q++;d[3]=[152,q];
 const e=L.cuts[3];let x=30,t=126;while(!SO[I(24,t)]&&t<150)t++;e[2]=[24,t-1];while(SO[I(24,t)]&&t<150)t++;e[3]=[24,t]}
/* anything nobody can walk to is made solid, so clicks never lead nowhere */
{const D=new Uint8Array(N*N),q=[I(128,108)];D[q[0]]=1;const no=(x,y)=>!ok(x,y)||SO[I(x,y)],go=j=>{if(!D[j]){D[j]=1;q.push(j)}};for(let k=0;k<q.length;k++){const i=q[k],x=i%N,y=i/N|0;for(const [dx,dy,h] of [[0,1,1],[1,0,2],[0,-1,4],[-1,0,8]])if(!no(x+dx,y+dy)&&!(ED[i]&h))go(I(x+dx,y+dy));for(const c of L.cuts){if(c[2][0]===x&&c[2][1]===y)go(I(...c[3]))}}
 for(const [x,y] of [[228,70],[231,69],[233,71],[232,74],[229,74]]){L.rocks.push(['essence',x+.5,y+.5]);SO[I(x,y)]=1}let cut=0;for(let i=0;i<N*N;i++)if(!D[i]&&!SO[i]){SO[i]=1;cut++}L.sealed=cut;L.reach=D}
return{...L,I,ok,free,riverX,HAR,MAR,UPP,KEEP,DECK,each,SIZE};
})();

/* ---------- under the town: rooms cut out of rock. # of tiles wide, [x,y,w,h] rooms, water, and what stands where. y still runs north */
let digOut;const DUNGEONS=(()=>{const make=digOut=(name,w,h,rooms,o={})=>{const FL=new Uint8Array(w*h),SO=new Uint8Array(w*h).fill(1),J=(x,y)=>y*w+x,cut=(x0,y0,x1,y1,f)=>{for(let y=Math.max(1,y0);y<=Math.min(h-2,y1);y++)for(let x=Math.max(1,x0);x<=Math.min(w-2,x1);x++){const i=J(x,y);if(f===2){if(FL[i]!==1||o.wetrooms){FL[i]=2;SO[i]=1}}else{FL[i]=f;SO[i]=0}}};
  for(const [x,y,a,b] of rooms)cut(x,y,x+a-1,y+b-1,1);for(const [x0,y0,x1,y1,r=1] of o.halls||[]){for(let x=Math.min(x0,x1)-r;x<=Math.max(x0,x1)+r;x++)for(let q=-r;q<=r;q++)cut(x,y0+q,x,y0+q,1);for(let y=Math.min(y0,y1)-r;y<=Math.max(y0,y1)+r;y++)for(let q=-r;q<=r;q++)cut(x1+q,y,x1+q,y,1)}
  for(const [x,y,a,b] of o.water||[])for(let v=y;v<y+b;v++)for(let u=x;u<x+a;u++){FL[J(u,v)]=2;SO[J(u,v)]=1}for(const [x,y,a,b] of o.bridges||[])for(let v=y;v<y+b;v++)for(let u=x;u<x+a;u++){FL[J(u,v)]=3;SO[J(u,v)]=0}
  if(o.rough)for(let p=0;p<2;p++)for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++)if(!FL[J(x,y)]&&vn(x*.45+w,y*.45)>.62&&(FL[J(x+1,y)]===1||FL[J(x-1,y)]===1||FL[J(x,y+1)]===1||FL[J(x,y-1)]===1)){FL[J(x,y)]=1;SO[J(x,y)]=0}
  const props=[];for(const [t,x,y,r=0,s=1,q] of o.props||[]){const z=LAYOUT.SIZE[t];if(z){let [a,b]=Array.isArray(z)?z:[z,z];if(Math.abs(Math.sin(r))>.7)[a,b]=[b,a];for(let v=Math.floor(y-b/2+.01);v<=Math.floor(y+b/2-.01);v++)for(let u=Math.floor(x-a/2+.01);u<=Math.floor(x+a/2-.01);u++)if(u>=0&&v>=0&&u<w&&v<h)SO[J(u,v)]=1}props.push({t,x,y,r,s,...q})}
  const rocks=o.rocks||[];for(const [k,x,y] of rocks)SO[J(x,y)]=1;return{name,w,h,FL,SO,props,rocks,lamps:o.lamps||[],mobs:o.mobs||[],exits:o.exits||[],look:o.look,deep:o.deep}};
seed=909;
return{
 under:make('The Undertown',72,56,[[3,39,15,14],[2,4,14,13],[24,38,16,14],[48,38,20,14],[27,5,18,13],[56,4,13,13],[24,20,8,5],[0,20,72,4],[0,29,72,4]],{look:'brick',halls:[[10,17,10,39],[17,45,25,45],[39,45,49,45],[33,37,33,16],[16,10,28,10],[44,10,57,10],[62,16,62,39]],water:[[1,24,70,5]],bridges:[[9,23,3,7],[32,23,3,7],[61,23,3,7]],
  props:[['stairup',10,51,0,1],['ladder',4.5,14.5],['ladder',66.5,14.5],['kegs',5,41.5],['kegs',8,41.5],['kegs',5,46],['crates',15,41],['barrel',16.5,50.5],['table',57,47],['crates',50,50],['crates',52,50],['crates',66,40],['kegs',64,50.5],['chest',66.5,48.5,0,1,{steal:1}],['chest',50.5,40.5,0,1,{steal:1}],['campfire',58.5,42.5],['stall',31.5,15,0,1,{c:5}],['stall',37.5,15,0,1,{c:2}],['stall',40.5,8,0,1,{c:1}],['crates',29,6.5],['barrel',43.5,16.5],['chest',57.5,5.5,0,1,{steal:1}],['crates',26,50],['pots',38.5,39.5]],
  lamps:[[6,52],[14,52],[4,40],[17,47],[8,35],[12,20],[3,5],[14,16],[14,5],[22,12],[28,5],[43,5],[36,17],[29,17],[50,8],[57,16],[67,4],[67,16],[64,20],[64,33],[48,39],[67,39],[58,51],[49,51],[42,47],[25,39],[39,51],[35,20],[31,32],[46,21],[22,31],[52,31],[2,21],[70,32]],mobs:[['rat',10,24,38,16,14],['rat',5,2,20,30,4],['smuggler',8,48,38,20,14],['rat',4,40,29,30,4],['ratking',1,60,8,2,2]]}),
 mine:make('Saltstone Mine',64,62,[[19,42,26,15],[4,22,18,16],[42,22,18,16],[16,3,33,13],[27,56,8,5]],{look:'mine',rough:1,halls:[[30,55,30,44],[22,46,13,36],[42,46,51,36],[13,24,13,17],[13,16,20,10],[51,24,51,12],[51,10,44,10],[20,30,44,30]],water:[[26,20,13,6],[25,34,14,5]],bridges:[],
  props:[['stairup',31,59.5],['cart',24,53,.1],['cart',38,47,1.6],['crates',21,55],['woodpile',42.5,55.5],['cart',8,34,.4],['cart',55,24,.9],['barrel',43.5,43.5],['crates',18,5],['campfire',35.5,53.5]],
  rocks:[['copper',20,46],['copper',22,43],['tin',26,42],['tin',44,48],['copper',44,52],['tin',20,51],['iron',40,43],['iron',36,42],['iron',44,44],['salt',30,43],['iron',5,24],['coal',5,28],['coal',5,32],['coal',9,23],['coal',20,24],['coal',8,37],['coal',17,37],['gem',21,34],['mithril',59,24],['mithril',59,29],['mithril',56,37],['mithril',47,22],['coal',43,25],['gem',43,36],['adamant',17,5],['adamant',19,15],['adamant',28,3],['runite',36,3],['runite',46,5],['adamant',48,13],['gem',40,15]],
  lamps:[[27,57],[34,57],[22,55],[42,54],[20,42],[44,42],[32,46],[26,50],[38,50],[14,38],[6,23],[20,28],[10,31],[13,20],[44,24],[58,34],[52,24],[52,32],[51,16],[22,30],[42,30],[32,30],[18,8],[30,13],[42,6],[46,13],[24,4]],mobs:[['spider',7,4,22,18,16],['bat',6,42,22,18,16],['crawler',6,18,4,29,11],['bat',3,20,28,24,4]]}),
 crypt:make('Barrowstone Crypt',50,46,[[16,28,18,13],[3,24,11,16],[36,24,11,16],[18,15,14,11],[11,2,28,11]],{look:'crypt',halls:[[17,33,13,33],[33,33,37,33],[25,29,25,24],[25,16,25,11],[8,24,8,10],[8,8,12,8],[41,24,41,10],[41,8,38,8]],
  props:[['stairup',25,39.5],['column',19.5,31.5],['column',30.5,31.5],['column',19.5,37.5],['column',30.5,37.5],['tomb',5,28.5],['tomb',5,33.5],['tomb',12,28.5],['tomb',12,36.5],['tomb',45,28.5],['tomb',45,33.5],['tomb',38,36.5],['tomb',20,19.5],['tomb',30,19.5],['tomb',20,23.5],['tomb',30,23.5],['altar',25,11.5,0,1.3,{dead:1}],['brazier',20.5,11.5],['brazier',29.5,11.5],['column',15.5,5.5],['column',34.5,5.5],['column',15.5,9.5],['column',34.5,9.5],['chest',12.5,3.5,0,1,{steal:1}]],
  lamps:[[17,40],[32,40],[17,29],[32,29],[4,39],[13,24],[46,39],[36,25],[19,16],[30,16],[25,22],[8,16],[41,16],[12,12],[37,12],[20,3],[30,3]],mobs:[['skeleton',5,17,29,16,8],['skeleton',5,3,24,11,16],['monk',5,36,24,11,16],['monk',5,18,15,14,10],['abbot',1,25,6,1,1]]}),
 hall:make("The Warden's Hall",26,24,[[2,2,22,20]],{look:'hall',props:[['stairup',13,1.9],['throne',13,20],['counterh',6,14],['counterh',20,14],['column',6.5,5.5],['column',19.5,5.5],['column',6.5,10.5],['column',19.5,10.5],['column',6.5,18.5],['column',19.5,18.5],['bookv',2.6,9],['bookv',23.4,9],['brazier',10.5,20.5],['brazier',15.5,20.5]],lamps:[[4,3],[21,3],[3,14],[22,14],[9,8],[16,8],[9,16],[16,16],[4,20],[21,20]]})}})();

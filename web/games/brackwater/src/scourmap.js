/* ---------- the Scour: the seabed the Tide-Wall keeps out. 144 wide, 176 long, and "depth" goes up a level every three tiles north */
const SCOUR=(()=>{const sd0=seed;seed=9191;const w=144,h=176,FL=new Uint8Array(w*h),SO=new Uint8Array(w*h),HT=new Float32Array(w*h),DKH=new Float32Array(w*h),VH=new Float32Array((w+1)*(h+1)),J=(x,y)=>y*w+x,CAMP=4.2,TOP=5;
/* high ground: [x, y, half width, half depth, height, which ways the ramps go (radians, 0 is north, clockwise)] */
const MESA=[[52,37,4.6,3.8,TOP,[.2,3.4]],[96,38,4.8,4,TOP,[-.3,2.9]],[20,70,7,6,TOP+1,[1.7,3.3]],[124,62,6,5,TOP,[-1.4,3]],[48,64,4.4,4,TOP,[0,2.6]],[97,82,5,4.4,TOP,[-1.5,1.2]],[86,101,5.4,4.6,TOP,[-1.6,2.8]],[18,106,5,4.6,TOP,[1.4,3.1]],[58,113,5,4,TOP,[3.1,-1.4]],[104,113,5.4,4.2,TOP,[3.2,1.6]],[128,112,5,5,TOP,[3.4,-1.6]],[36,146,7,5.4,TOP,[1.5,2.7]],[108,148,6.6,5.4,TOP,[-1.6,3.3]],[72,163,9.5,6.6,TOP+.4,[3.1416,2.2,-2.2]],[127,152,4.6,4.4,TOP,[-1.5,0.1]],[14,140,4.6,4.4,TOP,[1.9]]];
const RAMP=9.5,CR=[[72,12],[50,6],[95,6]];   // the camp's ramps: middle, width
const tr=x=>127+5.5*Math.sin(x*.066+.4)+2.4*Math.sin(x*.17),TW=5.2;
const base=(x,y)=>{let q=1.1+(vn(x*.06+9,y*.06)-.5)*1.5+(vn(x*.17,y*.17+30)-.5)*.5;const d=Math.abs(y-tr(x));if(d<TW+4)q=mix(-3.2,q,smooth(TW-3,TW+3.4,d));return q};
const gh=(x,y)=>{let q=base(x,y);
 for(const [cx,cy,rx,ry,top,ramps] of MESA){const dx=x-cx,dy=y-cy;if(Math.abs(dx)>rx+RAMP+2||Math.abs(dy)>ry+RAMP+2)continue;const k=(Math.abs(dx/rx)**3+Math.abs(dy/ry)**3)**(1/3),R=Math.hypot(dx,dy)||.001,edge=R/Math.max(k,.001),o=R-edge;if(o<=0){q=top;continue}let v=mix(top,q,smooth(0,1.5,o));for(const a of ramps){const s=Math.sin(a),c=Math.cos(a),al=dx*s+dy*c,pe=Math.abs(dx*c-dy*s);if(al<=0||pe>2.7)continue;const ke=(Math.abs(s/rx)**3+Math.abs(c/ry)**3)**(-1/3),t=(al-ke+.8)/RAMP;if(t<1.02)v=Math.max(v,mix(mix(top,q,clamp(t,0,1)),v,smooth(1.9,2.7,pe)))}q=Math.max(q,v)}
 /* the camp stands on the wall's old footing */
 {const ox=Math.max(40-x,x-104,0),oy=Math.max(y-21,0),o=Math.hypot(ox,oy);let v=mix(CAMP,q,smooth(0,1.5,o));if(oy>0&&!ox)for(const [c,W2] of CR){const pe=Math.abs(x-c)-W2/2;if(pe<.9)v=Math.max(v,mix(mix(CAMP,q,clamp((oy-.2)/8,0,1)),v,smooth(0,.9,pe)))}q=o<=0?CAMP:Math.max(q,v)}
 const e=Math.min(x-6-vn(3,y*.12)*5,138-vn(8,y*.12)*5-x);if(e<0)q+=Math.min(15,-e*2.6);if(y<5&&(x<40||x>104))q+=(5-y)*2.4;if(y>171)q=mix(q,-6,smooth(171,176,y));/* and under the gate it slopes up until it is exactly the town */if(y<8&&Math.abs(x-71.5)<4.4)q=mix(q,mix(H(x+55,241+y*.2),CAMP,smooth(0,8,y)),smooth(4.4,3,Math.abs(x-71.5)));return q};
for(let y=0;y<=h;y++)for(let x=0;x<=w;x++)VH[y*(w+1)+x]=gh(x,y);
const corner=(x,y)=>[VH[y*(w+1)+x],VH[y*(w+1)+x+1],VH[(y+1)*(w+1)+x],VH[(y+1)*(w+1)+x+1]];
/* what's underfoot: 1 salt, 2 the trench, 3 planks, 4 black glass, 5 mud */
for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=corner(x,y),lo=Math.min(...c),hi=Math.max(...c),i=J(x,y),n=(vn(x*.11,y*.11+70)-.5)*26;HT[i]=(c[0]+c[1]+c[2]+c[3])/4;FL[i]=y+n>146?4:y+n>62?5:1;if(HT[i]<-.6)FL[i]=2;if(hi-lo>1.05||FL[i]===2||x<4||x>139||y<4&&(x<69||x>73)||y>171)SO[i]=1}
const deck=(x0,y0,x1,y1,H)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=J(x,y),v=typeof H==='function'?H(x+.5,y+.5):H;DKH[i]=v;HT[i]=v;FL[i]=3;SO[i]=0}},block=(x0,y0,x1,y1,v=1)=>{for(let y=Math.floor(y0);y<=y1;y++)for(let x=Math.floor(x0);x<=x1;x++)if(x>=0&&y>=0&&x<w&&y<h)SO[J(x,y)]=v};
/* bridges over the trench */
const bridges=[34,74,111].map(x=>{const c=tr(x+.5),y0=Math.floor(c-TW-4),y1=Math.floor(c+TW+4),a=gh(x+1,y0-.5),b=gh(x+1,y1+1.5);deck(x,y0,x+3,y1,(u,v)=>mix(a,b,(v-y0)/(y1-y0+1))+Math.sin((v-y0)/(y1-y0+1)*Math.PI)*1.1);return{x:x+2,y0,y1,a,b}});
/* stranded ships. The deck is flat and high enough to sit out a surge; one gangplank each. v = lies north to south */
const ships=[];for(const [name,cx,cy,L,W,v,side,c,trim] of [['The Merry Widow',30,46,21,7,1,1,'#5a3a2c','#c2281d'],['Second Wife',118,82,22,7,0,-1,'#4a3a44','#d9a336'],['Regret',116,97,19,6,0,-1,'#3a4650','#e9dcb8'],['Honest Mistake',66,140+4,17,6,0,-1,'#4a4432','#5fc9c0']]){
 const D=4.6,a=v?[cx-(W>>1),cy-(L>>1)+2,cx+(W>>1),cy+(L>>1)-2]:[cx-(L>>1)+2,cy-(W>>1),cx+(L>>1)-2,cy+(W>>1)];const o=v?[cx-(W>>1)-1,cy-(L>>1)-1,cx+(W>>1)+1,cy+(L>>1)+1]:[cx-(L>>1)-1,cy-(W>>1)-1,cx+(L>>1)+1,cy+(W>>1)+1];block(...o);deck(...a,D);
 let g;if(v){const y=cy,x0=side>0?a[2]+1:a[0]-9,x1=x0+8,far=side>0?x1+1:x0-1,b=gh(far,y+.5);deck(x0,y-1,x1,y+1,(u)=>mix(D,b,side>0?(u-x0)/9:(x1+1-u)/9));g=[[side>0?x0:x1+1,y+.5,D],[side>0?x1+1:x0,y+.5,b]]}else{const x=cx,y0=side>0?a[3]+1:a[1]-9,y1=y0+8,b=gh(x+.5,side>0?y1+1.5:y0-.5);deck(x-1,y0,x+1,y1,(u,q)=>mix(D,b,side>0?(q-y0)/9:(y1+1-q)/9));g=[[x+.5,side>0?y0:y1+1,D],[x+.5,side>0?y1+1:y0,b]]}ships.push({name,x:cx+.5,y:cy+.5,L,W,v,D,c,trim,r:a,plank:g})}
/* the leviathan: a spine you can walk under, ribs either side, and the skull at the far end */
const LEV={x:72.5,y0:52,y1:86,ribs:[]};for(let i=0;i<8;i++){const y=54+i*4.4,r=6.4+Math.sin((i+.6)/8*Math.PI)*4;LEV.ribs.push([y,r]);for(const s of [-1,1]){const X=Math.floor(LEV.x+s*r);block(X,y-.4,X,y+.4)}}block(66,89,78,97);
/* props */
const props=[],lamps=[],SZ={...GRIM.SZ,rockspike:1,salty:1,bones:0,tent:[3,3],banner:1,mastf:1,monolith:2,urchin:0,kelpdead:0,bignet:[3,1],longshot:[5,6],hut2:[5,4],cannon:[1,2],riftaltar:[3,2],upturn:[9,6],bench:[2,1],cagebox:[2,2],thump:1,bell:1};
const free=(x,y,r=0)=>{for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++){const a=Math.floor(x)+u,b=Math.floor(y)+v;if(a<4||b<4||a>=w-4||b>=h-4||SO[J(a,b)])return false}return true};
const put=(t,x,y,r=0,s=1,o={})=>{const z=SZ[t];if(z){let [a,b]=Array.isArray(z)?z:[z,z];if(Math.abs(Math.sin(r))>.7)[a,b]=[b,a];block(x-a/2+.01,y-b/2+.01,x+a/2-.01,y+b/2-.01)}const p={t,x,y,r,s,...o};props.push(p);return p},lamp=(x,y)=>{if(!SO[J(x,y)]){SO[J(x,y)]=1;lamps.push([x,y])}};
/* Wallfoot: the last warm place */
put('longshot',57.5,17,0,1,{key:'long'});put('upturn',88,16,0,1,{key:'hull'});put('campfire',72,14,0,1.5);for(const [x,y,r] of [[69.6,12.6,.8],[74.6,12.6,-.8],[69.6,16,2.3],[74.6,16,-2.3]])put('bench',x,y,r);
put('tent',45,17.5,Math.PI,1);put('tent',45,12.5,Math.PI,1);put('tent',100,8.6,Math.PI,1);put('vault',64.6,8.5);put('vault',66.2,8.5);put('vault',67.8,8.5);put('counterh',66.2,10.6-.1,0,1);put('stall',77,8.6,0,1,{c:5});put('stall',82,8.6,0,1,{c:0});put('range',91.5,10.4,0,1);put('table',86,10.4,0,1);put('kegs',94.6,10.4,0,1);
put('furnace',51.5,9.4,0,1);put('anvil',54.6,8.4,0,1);put('bench2',57.6,8.6,0,1);put('board',69.8,19.4,.2,1);put('altar',98.4,14,-Math.PI/2,1);put('crates',61,20,.2);put('crates',62.8,6.8);put('barrel',84.2,20.2);put('barrel',85.3,20.6);put('barrel',48,20);put('crate',49.4,20.2);put('cagebox',95.5,19.4,0,1,{key:'gull'});put('dummy',42.4,9,0,1);put('dummy',42.4,7,0,1);put('cannon',63,20,Math.PI);for(const x of [44,81,102])put('cannon',x+.5,20,Math.PI);
for(const x of [42,56,65,79,90,103])put('banner',x+.5,20.6,0,1);for(const [x,y] of [[47,8],[60,12],[79,12],[91,19],[66,18],[78,18],[52,19],[101,18],[71,6]])lamp(x,y);
/* flare masts: the only places the gull can find you */
const masts=[['The Merry Widow',30.5,53.5],["Keeper's Rock",20.5,71.5],['The Graveyard',111.5,82.5],['South Lip',58.5,113.5],['North Lip',36.5,146.5],['The Rift',80.5,164.5]].map(([name,x,y])=>({name,...put('mastf',x,y,0,1,{key:'mast'})}));
/* things worth stealing */
const stash=[];for(const [x,y] of [[126,81],[112,80],[108,96],[122,98],[70,145],[100.5,150.5],[21.5,66.5]]){SO[J(Math.floor(x),Math.floor(y))]=0;stash.push(put('chest',Math.floor(x)+.5,Math.floor(y)+.5,0,1.1,{steal:1}))}
/* the reavers' camp, between the two wrecks */
put('campfire',116.5,90.5,0,1.4);for(const [x,y,r] of [[110,89,1.4],[123,90,-1.5],[104,90,1.5]])put('tent',x+.5,y+.5,r,1);put('crates',119.5,88);put('barrel',113,88);put('stall',107,86.5,0,1,{c:4});
/* ore, wood, water */
const rocks=[],woods=[],spots=[],scatter=(n,ok,f)=>{for(let i=0,k=0;i<n*60&&k<n;i++){const x=ri(8,135),y=ri(26,168);if(!free(x,y,1)||!ok(x,y))continue;f(x,y);k++}},far=(l,x,y,d)=>l.every(q=>Math.hypot(q[1]-x,q[2]-y)>d);
scatter(13,(x,y)=>x>94&&y>30&&y<58&&far(rocks,x,y,3.4),(x,y)=>{SO[J(x,y)]=1;rocks.push(['geode',x,y])});scatter(5,(x,y)=>x<62&&y>28&&y<44&&far(rocks,x,y,5),(x,y)=>{SO[J(x,y)]=1;rocks.push(['geode',x,y])});
scatter(16,(x,y)=>y>141&&far(rocks,x,y,5)&&HT[J(x,y)]<4,(x,y)=>{SO[J(x,y)]=1;rocks.push(['voidrock',x,y])});
scatter(26,(x,y)=>x<44&&y>86&&y<119&&HT[J(x,y)]<3&&woods.every(q=>Math.hypot(q[1]-x,q[2]-y)>3),(x,y)=>{SO[J(x,y)]=1;woods.push(['stonewood',x+.5,y+.5])});
for(let i=0;i<14;i++){const x=12+i*9+rr(-1.5,1.5);if(bridges.some(b=>Math.abs(b.x-x)<4))continue;const s=i%2?1:-1;for(let d=TW+4;d>1;d-=.25){const y=tr(x)+s*d;if(FL[J(Math.floor(x),Math.floor(y))]===2){spots.push([i%3===2?'deep':'trench',x,y+s*-.3]);break}}}
/* salt pans, spikes, bones and dead kelp */
scatter(34,(x,y)=>HT[J(x,y)]<3.4&&y<64,(x,y)=>put(rnd()<.6?'salty':'rockspike',x+.5,y+.5,rnd()*6,rr(.7,1.5)));scatter(40,(x,y)=>HT[J(x,y)]<3.4&&y>60&&y<142,(x,y)=>put(rnd()<.5?'rockspike':'salty',x+.5,y+.5,rnd()*6,rr(.7,1.4),{v:1}));scatter(20,(x,y)=>y>146&&HT[J(x,y)]<3.4&&Math.hypot(x-72,y-163)>13,(x,y)=>put('monolith',x+.5,y+.5,rnd()*6,rr(.8,1.7)));
scatter(46,(x,y)=>y>50&&HT[J(x,y)]<3.6,(x,y)=>put('bones',x+.5,y+.5,rnd()*6,rr(.7,1.5)));scatter(90,(x,y)=>y>40&&y<140&&HT[J(x,y)]<3.4,(x,y)=>put('kelpdead',x+rnd(),y+rnd(),rnd()*6,rr(.7,1.4)));scatter(40,(x,y)=>HT[J(x,y)]<3.4,(x,y)=>put('urchin',x+rnd(),y+rnd(),rnd()*6,rr(.7,1.3)));
/* where the thumpers go, and the soft ground they wake up */
const soft=[70.5,148.5],thumps=[[58.5,150.5],[84.5,150.5],[70.5,157+.5-4]].map(([x,y])=>{SO[J(Math.floor(x),Math.floor(y))]=0;return[x,y]});const altarP=put('riftaltar',72,166.5,0,1.4,{key:'rift'});
/* everywhere you can walk to from the gate, and anything you can't gets filled in */
const reachM=new Uint8Array(w*h);{const q=[J(72,8)];reachM[q[0]]=1;while(q.length){const k=q.pop(),x=k%w,y=k/w|0;for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+u,b=y+v,j=J(a,b);if(a<0||b<0||a>=w||b>=h||reachM[j]||SO[j]||Math.abs(HT[j]-HT[k])>.85)continue;reachM[j]=1;q.push(j)}}}for(let i=0;i<w*h;i++)if(!reachM[i])SO[i]=1;
const sh=(x,y)=>{const X=clamp(Math.floor(x),0,w-1),Y=clamp(Math.floor(y),0,h-1),d=DKH[J(X,Y)];if(d){const f=y-Y-.5,g=x-X-.5,n=DKH[J(X,clamp(Y+(f>0?1:-1),0,h-1))],m=DKH[J(clamp(X+(g>0?1:-1),0,w-1),Y)];return d+(n&&Math.abs(n-d)<.8?(n-d)*Math.abs(f):0)+(m&&Math.abs(m-d)<.8?(m-d)*Math.abs(g):0)}const u=clamp(x,0,w-.001)-X,v=clamp(y,0,h-.001)-Y,c=corner(X,Y);return mix(mix(c[0],c[1],u),mix(c[2],c[3],u),v)};
const depth=y=>clamp(Math.floor((y-22)/3)+1,0,50),areas=(x,y)=>y<23&&x>39&&x<105?'Wallfoot':x>103&&y>74&&y<104?'The Graveyard':x>92&&y<60?'Salt Pans':Math.abs(x-72)<14&&y>50&&y<100?'The Ribs':x<45&&y>84&&y<121?'Stonewood':Math.abs(y-tr(x))<13?'The Black Trench':y>143?'The Rift':y<64?'Salt Flats':'The Mudding';
const tags=[['Wallfoot',72,11],['The Merry Widow',28,38],['Salt Pans',116,46],["Keeper's Rock",20,79],['The Ribs',72,70],['The Graveyard',116,104],['Stonewood',28,97],['The Black Trench',54,127],['The Rift',72,171]];
seed=sd0;return{name:'The Scour',w,h,FL,SO,HT,DKH,VH,gh,sh,tr,TW,CAMP,MESA,bridges,ships,LEV,props,lamps,masts,stash,rocks,woods,spots,soft,thumps,altar:altarP,reachM,depth,areas,tags,look:'scour',mobs:[]}})();
Object.assign(DUNGEONS,{scour:SCOUR,maw:{name:'Under the Salt',w:44,h:80,look:'maw',FL:new Uint8Array(3520).fill(1),SO:new Uint8Array(3520),props:[],rocks:[],lamps:[],mobs:[]},home:{name:'Your house',w:30,h:26,look:'maw',FL:new Uint8Array(780).fill(1),SO:new Uint8Array(780),props:[],rocks:[],lamps:[],mobs:[]},chart:{name:'The Chart House',w:44,h:38,look:'maw',FL:new Uint8Array(1672).fill(1),SO:new Uint8Array(1672),props:[],rocks:[],lamps:[],mobs:[]}});
/* the Chart House: a hall, stairs up both sides, and a gallery along the back */
const CHW=44,CHH=38,CHUP=2.6,chartH=(x,y)=>y>=28?1+CHUP:y>=22&&(x>=3&&x<9||x>=35&&x<41)?1+CHUP*clamp((y-22)/6,0,1):1;

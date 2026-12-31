/* ---------- the sea south of Saltwick: seven islands, one reef, one place nobody goes. 384 tiles a side */
const SEAM=(()=>{const w=384,h=384,n=w*h,FL=new Uint8Array(n),SO=new Uint8Array(n).fill(1),HT=new Float32Array(n),VH=new Float32Array((w+1)*(h+1)),DKH=new Float32Array(n),PT=new Uint8Array(n);const J=(x,y)=>y*w+x,sd0=seed;seed=8282;
/* key, name, x, y, how big, how lumpy, height of the middle */
const ISLES=[['merrow','Port Merrow',200,250,31,.1,1.5],['mahog','Mahogany Isle',94,286,35,.24,1.7],['cay','Cinder Cay',312,292,28,.16,1.6],['turtle','Turtleback',86,168,20,.05,1.5],['skull','Skull Cove',322,172,32,.26,1.6],['whisper','Whisper Isle',184,110,39,.22,1.8],['gull','The Last Light',38,92,12,.12,1.9],['kelp','Kelpwatch',100,46,29,.13,1.7]].map(([k,name,x,y,r,rag,top],i)=>({k,name,x,y,r,rag,top,s:i*2.37+1}));
const IS=Object.fromEntries(ISLES.map(q=>[q.k,q]));
const edge=(q,a)=>q.r*(1+q.rag*(.55*Math.sin(2*a+q.s)+.42*Math.sin(3*a+q.s*1.7)+.28*Math.sin(5*a+q.s*3.1)));
/* lumps: a volcano, a shell, a skull, a few hills. [island, dx, dy, radius, height, kind] */
const LUMP=[['cay',3,1,15,17,'cone'],['turtle',0,-1,11.5,3.4,'dome'],['skull',9,8,7,1.4,'rock'],['whisper',18,-14,12,5,'rock'],['whisper',-22,-4,9,3.4,'rock'],['mahog',-14,12,12,3.6,'rock'],['merrow',15,-15,9,3.2,'rock'],['mahog',10,-17,9,2.6,'rock']].map(([k,dx,dy,r,H2,kind])=>({k,x:IS[k].x+dx,y:IS[k].y+dy,r,H:H2,kind}));
const coast=x=>352+Math.sin(x*.05)*3+Math.sin(x*.13+2)*1.6+Math.max(0,Math.abs(x-192)-70)*.22;
/* flat places, so buildings stand up straight: [x, y, radius, height] */
const FLATS=[];const flat=(k,dx,dy,r,H2)=>FLATS.push([IS[k].x+dx,IS[k].y+dy,r,H2??IS[k].top]);
flat('merrow',0,9,17);flat('merrow',19,9,8,1.1);flat('mahog',21,1,12);flat('cay',-19,0,7);flat('turtle',14,3,5);flat('skull',-13,-3,13);flat('whisper',0,22,9);flat('whisper',-2,-10,13);flat('gull',0,0,6);flat('kelp',0,2,18);
const sea0=(x,y)=>-6.2+Math.sin(x*.05+1)*Math.sin(y*.043)*1.4;
function gh(x,y){let H2=sea0(x,y);if(y<272&&ISLES.every(q=>Math.abs(x-q.x)>q.r*2||Math.abs(y-q.y)>q.r*2))return H2;for(const q of ISLES){const dx=x-q.x,dy=y-q.y,R4=q.r*2;if(dx>R4||dx<-R4||dy>R4||dy<-R4)continue;const d=Math.sqrt(dx*dx+dy*dy);if(d>R4)continue;const u=d/edge(q,Math.atan2(dy,dx));let v;if(u<.74)v=q.top+(vn(x*.14+q.s*9,y*.14)-.45)*1.1*smooth(.74,.3,u);else if(u<1)v=mix(q.top,.12,smooth(.74,1,u));else v=mix(.12,-7.8,smooth(1,1.75,u));if(v>H2)H2=v}
 for(const [X,Y,r,H3] of FLATS){if(Math.abs(x-X)>r+4||Math.abs(y-Y)>r+4)continue;const d=Math.hypot(x-X,y-Y);if(d<r+4&&H2>.1)H2=mix(H3,H2,smooth(r-1,r+4,d))}
 for(const l of LUMP){if(Math.abs(x-l.x)>l.r||Math.abs(y-l.y)>l.r)continue;const d=Math.hypot(x-l.x,y-l.y)/l.r;if(d>=1)continue;const k=1-d;if(l.kind==='cone'){const c=d<.24?.76-(.24-d)*1.3:k;H2+=l.H*(d<.24?c:k**1.25)+(vn(x*.5,y*.5)-.5)*1.4*k}else if(l.kind==='dome')H2+=l.H*Math.sqrt(1-d*d)*.95;else H2+=l.H*smooth(0,.55,k)*(.8+vn(x*.4+7,y*.4)*.5)}
 const wx=x-64,wy=y-336;/* the harbour floor is the town's own, and the west is Barrowmere's */if(wx>=0){if(y>292)H2=Math.max(H2>-2?H2:-99,mix(H2,H(wx,wy),smooth(292,308,y)))}else if(y>272)H2=Math.max(H2>-2?H2:-99,mix(H2,MAINM.VH[clamp(Math.round(wy+64),0,448)*453+clamp(Math.round(wx+448),0,448)],smooth(272,290,y)*smooth(0,-1,wx)));return H2;const c=coast(x);if(y>c-24){const v=y>c?mix(.3,4.5,smooth(0,14,y-c))+vn(x*.1,y*.1)*1.6*smooth(4,16,y-c):mix(.3,-7,smooth(0,24,c-y));if(v>H2)H2=v}return H2}
{const S1=new Float64Array(w+1),nr=new Uint8Array(w+1);for(let x=0;x<=w;x++)S1[x]=Math.sin(x*.05+1);for(let y=0;y<=h;y++){const s2=Math.sin(y*.043)*1.4;nr.fill(y>=272?1:0);if(y<272)for(const q of ISLES){const R2=q.r*2,dy=Math.abs(y-q.y);if(dy>=R2)continue;const e=Math.sqrt(R2*R2-dy*dy);for(let x=Math.max(0,Math.floor(q.x-e));x<=Math.min(w,q.x+e+1);x++)nr[x]=1}for(let x=0;x<=w;x++)VH[y*(w+1)+x]=nr[x]?gh(x,y):-6.2+S1[x]*s2}}
const c4=(x,y)=>[VH[y*(w+1)+x],VH[y*(w+1)+x+1],VH[(y+1)*(w+1)+x],VH[(y+1)*(w+1)+x+1]];
for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=c4(x,y),i=J(x,y),m=(c[0]+c[1]+c[2]+c[3])/4;HT[i]=m;if(m>.26&&y<326){FL[i]=m<.75?1:2;if(Math.max(...c)-Math.min(...c)<1.15)SO[i]=0}}
/* trodden ground: a line of dirt between two points */
const path=(k,...p)=>{const q=IS[k];for(let i=1;i<p.length;i++){const [x0,y0]=p[i-1],[x1,y1]=p[i],L=Math.hypot(x1-x0,y1-y0);for(let t=0;t<=L;t+=.5){const x=q.x+mix(x0,x1,t/L),y=q.y+mix(y0,y1,t/L);for(let b=-2;b<3;b++)for(let a=-2;a<3;a++){const X=Math.floor(x+a),Y=Math.floor(y+b),d=Math.hypot(X+.5-x,Y+.5-y)+(hash(X,Y)-.5)*.9;if(d<1.7)PT[J(X,Y)]=1}}}},yard=(k,dx,dy,r)=>{const q=IS[k];for(let b=-r-1;b<=r+1;b++)for(let a=-r-1;a<=r+1;a++){const X=Math.floor(q.x+dx+a),Y=Math.floor(q.y+dy+b);if(Math.hypot(a,b)+(hash(X,Y)-.5)*1.6<r)PT[J(X,Y)]=1}};
/* jetties run out into deep water. berth = where the ship lies, a = which way it points */
const DECKH=.95,deck=(x0,y0,x1,y1)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=J(x,y);DKH[i]=DECKH;FL[i]=3;SO[i]=0;HT[i]=DECKH}},DOCKS=[];
const dock=(k,name,x0,y0,x1,y1,land,berth,a)=>{deck(x0,y0,x1,y1);DOCKS.push({k,name,r:[x0,y0,x1,y1],x:land[0],y:land[1],bx:berth[0],by:berth[1],a})};
{const m=IS.merrow;path('merrow',[0,30],[0,16],[0,4]);path('merrow',[0,12],[-15,9]);path('merrow',[0,12],[19,9]);path('merrow',[0,4],[13,-10]);path('merrow',[0,4],[-10,-10]);yard('merrow',0,11,6);dock('merrow','Port Merrow',m.x-2,m.y+22,m.x+1,m.y+45,[m.x,m.y+38.5],[m.x+5.5,m.y+40],Math.PI);
 const a=IS.mahog;path('mahog',[33,1],[21,1],[8,-2],[-8,-6]);path('mahog',[21,1],[8,14]);yard('mahog',21,2,5);dock('mahog','Mahogany Isle',a.x+27,a.y-1,a.x+50,a.y+1,[a.x+43.5,a.y+.5],[a.x+45,a.y-4.5],Math.PI/2);
 const c=IS.cay;path('cay',[-26,0],[-19,0],[-15,9]);path('cay',[-19,0],[-14,-10]);dock('cay','Cinder Cay',c.x-46,c.y-1,c.x-21,c.y+1,[c.x-40.5,c.y+.5],[c.x-42,c.y+5.5],-Math.PI/2);
 const t=IS.turtle;path('turtle',[18,3],[14,3]);dock('turtle','Turtleback',t.x+16,t.y+2,t.x+36,t.y+4,[t.x+30.5,t.y+3.5],[t.x+32,t.y-1.6],Math.PI/2);
 const s=IS.skull;path('skull',[-30,-3],[-13,-3],[2,1]);yard('skull',-12,-3,6);dock('skull','Skull Cove',s.x-50,s.y-4,s.x-24,s.y-2,[s.x-44.5,s.y-2.5],[s.x-46,s.y+2.8],-Math.PI/2);
 const v=IS.whisper;path('whisper',[0,38],[0,22],[-2,6]);yard('whisper',0,22,4);dock('whisper','Whisper Isle',v.x-1,v.y+30,v.x+1,v.y+55,[v.x+.5,v.y+49.5],[v.x+5.5,v.y+51],Math.PI);
 const g=IS.gull;yard('gull',0,0,3);dock('gull','The Last Light',g.x+8,g.y-1,g.x+26,g.y+1,[g.x+20.5,g.y+.5],[g.x+22,g.y-4.4],Math.PI/2);
 DOCKS.push({k:'town',name:'Saltwick',r:[0,0,-1,-1],x:230.5,y:383.5,bx:235,by:380.4,a:0})}
const sh=(x,y)=>{const X=clamp(Math.floor(x),0,w-1),Y=clamp(Math.floor(y),0,h-1),d=DKH[J(X,Y)];if(d)return d;const u=clamp(x,0,w-.001)-X,v=clamp(y,0,h-.001)-Y,c=c4(X,Y);return mix(mix(c[0],c[1],u),mix(c[2],c[3],u),v)};
/* ---- things that stand on the islands */
const props=[],rocks=[],woods=[],spots=[],lamps=[],block=(x0,y0,x1,y1)=>{for(let y=Math.floor(y0);y<=Math.floor(y1);y++)for(let x=Math.floor(x0);x<=Math.floor(x1);x++)SO[J(x,y)]=1},at=(k,dx,dy)=>[IS[k].x+dx,IS[k].y+dy];
const open=(x,y,r=0)=>{for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){const i=J(Math.floor(x)+a,Math.floor(y)+b);if(SO[i]||PT[i]||FL[i]===3)return false}return true};
const put=(t,k,dx,dy,r=0,s=1,o={})=>{const [x,y]=at(k,dx,dy),p={t,x,y,r,s,k,...o};props.push(p);const z=o.size;if(z)block(x-z[0]/2+.01,y-z[1]/2+.01,x+z[0]/2-.01,y+z[1]/2-.01);return p};
/* Port Merrow */
put('tavern2','merrow',-15,12.5,0,1,{size:[9,6]});put('shipyard','merrow',19.5,15.5,0,1,{size:[8,6]});put('office2','merrow',0,-1.5,0,1,{size:[7,5]});put('shed','merrow',-9,-12.5,.0,1,{size:[5,4]});put('light2','merrow',15,-15,0,1,{size:[4,4]});put('slip','merrow',28,9,0,1,{size:[7,4]});
for(const [t,x,y,r,c] of [['stall',-7,4,0,1],['stall',7,4,0,3],['board',4.4,14.4,-.3],['chest',-4.6,15,.2],['range',-9.6,7.4,0],['well',7.5,13,0],['crates',3.4,20,.3],['barrel',-3,20.4,0],['net',13,6.4,.4],['cannon',-7,22,3.14],['cannon',7,22,3.14],['bench',-3,7.6,0],['fletch2',12.4,14,0]])put(t,'merrow',x,y,r,1,{c,size:{stall:[3,2],range:[3,2],well:[2,2],board:[2,1],chest:[1,1],crates:[2,2],barrel:[1,1],net:[3,1],cannon:[1,2],fletch2:[2,1]}[t]});
/* Mahogany Isle */
put('sawmill','mahog',23,8,0,1,{size:[7,5]});put('tent','mahog',15,-5,.6,1,{size:[3,3]});put('tent','mahog',21,-7,-.3,1,{size:[3,3]});put('campfire','mahog',18.5,-1.5,0,1.2,{size:[1,1]});put('woodpile','mahog',27,4.6,0,1.3,{size:[2,1]});put('woodpile','mahog',16,6,1.5,1.3,{size:[2,1]});put('crates','mahog',27,-4,.4,1,{size:[2,2]});put('beehive','mahog',11,7,0,1,{size:[1,1]});put('beehive','mahog',12.6,8.6,0,1,{size:[1,1]});
/* Cinder Cay */
put('tent','cay',-19,5,0,1,{size:[3,3]});put('scope','cay',-15.4,-3,0,1,{size:[1,1]});put('crates','cay',-22,-4,.2,1,{size:[2,2]});put('bench2','cay',-16,3.6,0,1,{size:[2,1]});
/* Turtleback */
put('hut3','turtle',12,7.4,0,1,{size:[4,3]});put('campfire','turtle',14.5,1,0,1.1,{size:[1,1]});put('barrel','turtle',15.6,6.4,0,1,{size:[1,1]});
/* Skull Cove */
put('skullrock','skull',9,8,-1.13,1,{size:[9,9]});put('campfire','skull',-12,-3,0,1.6,{size:[1,1]});for(const [x,y,r] of [[-18,2.4,2.3],[-6,3,-2.4],[-17,-9,.8],[-6,-9.5,-.7]])put('tent','skull',x,y,r,1,{size:[3,3]});for(const [x,y,r] of [[-12.4,3.4,0],[-1,-3,1.2]])put('crates','skull',x,y,r,1,{size:[2,2]});for(const [x,y] of [[-9,-7],[-15,-7.4],[-3.4,.8]])put('barrel','skull',x,y,0,1,{size:[1,1]});for(const [x,y] of [[-23,-7],[-23,1.4],[-2.4,6.4]])put('jolly','skull',x,y,0,1,{size:[1,1]});put('mast2','skull',2,-12,.2,1,{size:[2,2]});
/* Whisper Isle */
put('temple','whisper',-2,-13,0,1,{size:[13,9]});for(const [x,y] of [[-15,4],[11.4,3],[-1.6,13]])put('head','whisper',x,y,0,1,{size:[3,3],key:'head'});put('tent','whisper',5.5,24.4,-.6,1,{size:[3,3]});put('campfire','whisper',2.4,20,0,1,{size:[1,1]});put('crates','whisper',-5,24.6,.2,1,{size:[2,2]});for(const [x,y] of [[-9,-4.6],[5,-4.6],[-12,-12],[8,-12],[14,-3],[-19,9],[9,13],[-9,17]])put('pillar','whisper',x,y,hash(x*3|0,y*7|0)*6,1,{size:[1,1],v:Math.abs(x*7+y|0)%3});
/* The Last Light */
put('light3','gull',-2,2.6,0,1,{size:[4,4]});put('barrel','gull',3,3.4,0,1,{size:[1,1]});put('net','gull',3.4,-3.4,.3,1,{size:[3,1]});
/* what can be chopped, dug, picked up */
const far=(l,x,y,d)=>l.every(q=>Math.hypot(q[1]-x,q[2]-y)>d),strew=(k,num,ok,f,gap=1)=>{const q=IS[k];for(let i=0,c=0;i<num*70&&c<num;i++){const a=rnd()*6.283,d=Math.sqrt(rnd())*q.r*1.05,x=Math.floor(q.x+Math.cos(a)*d),y=Math.floor(q.y+Math.sin(a)*d);if(!open(x,y,gap)||!ok(x,y,HT[J(x,y)]))continue;f(x,y);c++}};
strew('mahog',26,(x,y,H2)=>H2>1&&far(woods,x,y,3.2)&&x<IS.mahog.x+12,(x,y)=>{SO[J(x,y)]=1;woods.push(['teak',x+.5,y+.5])});strew('mahog',15,(x,y,H2)=>H2>1.2&&far(woods,x,y,3.4)&&x<IS.mahog.x-4,(x,y)=>{SO[J(x,y)]=1;woods.push(['mahog',x+.5,y+.5])});
strew('cay',9,(x,y,H2)=>H2>1&&far(rocks,x,y,3.4),(x,y)=>{SO[J(x,y)]=1;rocks.push(['gold',x,y])},0);strew('cay',9,(x,y,H2)=>H2>1&&far(rocks,x,y,3),(x,y)=>{SO[J(x,y)]=1;rocks.push(['firesalt',x,y])},0);strew('whisper',4,(x,y,H2)=>H2>1&&far(rocks,x,y,9),(x,y)=>{SO[J(x,y)]=1;rocks.push(['gold',x,y])});
const PALM={merrow:20,mahog:12,cay:7,turtle:5,skull:15,whisper:12,gull:0};for(const k in PALM)strew(k,PALM[k],(x,y,H2)=>H2>.55&&H2<2.6&&far(woods,x,y,2.4)&&props.every(p=>p.t!=='palm'||Math.hypot(p.x-x,p.y-y)>3.2),(x,y)=>{SO[J(x,y)]=1;props.push({t:'palm',x:x+.5,y:y+.5,r:rnd()*6,s:rr(.85,1.25),k,shake:0})});
strew('whisper',46,(x,y,H2)=>H2>1&&props.every(p=>p.t!=='jungle'||Math.hypot(p.x-x,p.y-y)>2.7),(x,y)=>{SO[J(x,y)]=1;props.push({t:'jungle',x:x+.5,y:y+.5,r:rnd()*6,s:rr(.85,1.35),k:'whisper',v:rnd()*3|0})});strew('mahog',16,(x,y,H2)=>H2>1&&far(woods,x,y,2.2)&&props.every(p=>p.t!=='jungle'||Math.hypot(p.x-x,p.y-y)>3),(x,y)=>{SO[J(x,y)]=1;props.push({t:'jungle',x:x+.5,y:y+.5,r:rnd()*6,s:rr(.8,1.15),k:'mahog',v:rnd()*3|0})});
for(const [k,c] of [['merrow',90],['mahog',120],['turtle',34],['skull',70],['whisper',190],['cay',26],['gull',14]])strew(k,c,(x,y,H2)=>H2>.95,(x,y)=>props.push({t:rnd()<.42?'fern':rnd()<.7?'tuft2':'flower2',x:x+rnd(),y:y+rnd(),r:rnd()*6,s:rr(.7,1.4),k,v:rnd()*4|0}),0);
for(const [k,c] of [['merrow',10],['mahog',12],['cay',26],['turtle',5],['skull',22],['whisper',16],['gull',14]])strew(k,c,(x,y,H2)=>H2>.3,(x,y)=>props.push({t:'stone2',x:x+rnd(),y:y+rnd(),r:rnd()*6,s:rr(.5,1.5),k,v:rnd()*3|0}),0);
/* fishing off the jetties */
for(const d of DOCKS)if(d.k!=='town'){const v=d.r[3]-d.r[1]>d.r[2]-d.r[0];for(const q of [7,13])spots.push(v?['fish',d.r[0]-1.1,d.r[3]-q]:['fish',d.r[2]>d.x+2?d.r[2]-q:d.r[0]+q,d.bx&&d.by>d.y?d.r[1]-1.1:d.r[3]+2.1])}
/* ---- Kelpwatch: a village on stilts round the oldest kelp in the sea. Its own dice, so nothing else moves */
{const s9=seed;seed=3131;const q=IS.kelp;path('kelp',[20,1],[0,1]);path('kelp',[0,1],[-14,8]);path('kelp',[0,1],[-13,-9]);path('kelp',[0,1],[4,17]);yard('kelp',0,2,7);dock('kelp','Kelpwatch',q.x+20,q.y,q.x+48,q.y+2,[q.x+42.5,q.y+1.5],[q.x+43,q.y-3.6],Math.PI/2);
 put('kelptower','kelp',.5,3.5,0,1,{size:[4,4]});for(const [x,y,r,v] of [[-14,12.5,0,0],[-6,14.5,0,1],[11,13,0,2],[-15.5,-5,Math.PI/2,1],[-7,-13.5,Math.PI,2],[5,-14,Math.PI,0],[14.5,-8,-Math.PI/2,1],[17,9,-Math.PI/2,2]])put('stilt','kelp',x+.5,y+.5,r,1,{size:Math.abs(Math.sin(r))>.5?[5,6]:[6,5],v});
 for(const [x,y] of [[-9,3],[9,6],[-5,-6],[7,-5]])put('kelptree','kelp',x+.5,y+.5,x,rr(.9,1.25),{size:[1,1]});put('range','kelp',-10.5,-3.5,Math.PI/2,1,{size:[2,3]});put('kelprack','kelp',4.5,9.5,0,1,{size:[4,1]});put('kelprack','kelp',-2.5,-9.5,0,1,{size:[4,1]});put('stall','kelp',10.5,-1.8,0,1,{size:[3,2],c:2});put('campfire','kelp',-4.5,7.5,0,1.1,{size:[1,1]});put('net','kelp',18.5,-3.5,.3,1,{size:[3,1]});put('barrel','kelp',18,5,0,1,{size:[1,1]});put('bell','kelp',7.5,1.5,0,1,{size:[1,1]});
 strew('kelp',60,(x,y,H2)=>H2>.95,(x,y)=>props.push({t:rnd()<.5?'fern':'tuft2',x:x+rnd(),y:y+rnd(),r:rnd()*6,s:rr(.7,1.3),k:'kelp',v:rnd()*4|0}),0);strew('kelp',18,(x,y,H2)=>H2>.3,(x,y)=>props.push({t:'stone2',x:x+rnd(),y:y+rnd(),r:rnd()*6,s:rr(.5,1.4),k:'kelp',v:rnd()*3|0}),0);
 {const d=DOCKS.at(-1);for(const u of [7,13])spots.push(['fish',d.r[2]-u,d.r[3]+2.1])}seed=s9}
/* only what you can walk to from a jetty counts as ground */
const reachM=new Uint8Array(n);{const q=[];for(const d of DOCKS)if(d.k!=='town'){const i=J(Math.floor(d.x),Math.floor(d.y));reachM[i]=1;q.push(i)}while(q.length){const k=q.pop(),x=k%w,y=k/w|0;for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+u,b=y+v,j=J(a,b);if(a<0||b<0||a>=w||b>=h||reachM[j]||SO[j]||Math.abs(HT[j]-HT[k])>.85)continue;reachM[j]=1;q.push(j)}}}for(let i=0;i<n;i++)if(!reachM[i])SO[i]=1;
/* the Split-Keel Shoals: rocks to hit. [x, y, size] */
const REEF=[],ISL0=ISLES.filter(q=>q.k!=='kelp'),DCK0=DOCKS.filter(q=>q.k!=='kelp');for(let i=0;i<700&&REEF.length<26;i++){const a=rnd()*6.283,d=Math.sqrt(rnd())*34,x=268+Math.cos(a)*d*1.15,y=232+Math.sin(a)*d*.8;if(REEF.every(q=>Math.hypot(q[0]-x,q[1]-y)>12.4)&&ISL0.every(q=>Math.hypot(q.x-x,q.y-y)>q.r+(q.k==='merrow'?29:14)))REEF.push([x,y,rr(1.3,2.9)])}
for(let i=0;i<300&&REEF.length<62;i++){const x=rr(20,364),y=rr(16,330);if(REEF.every(q=>Math.hypot(q[0]-x,q[1]-y)>16)&&ISL0.every(q=>Math.hypot(q.x-x,q.y-y)>q.r*1.4+12)&&DCK0.every(q=>Math.hypot(q.bx-x,q.by-y)>30)&&Math.hypot(x-296,y-58)>54)REEF.push([x,y,rr(1.2,2.6)])}
{const q=IS.kelp;for(let i=REEF.length-1;i>=0;i--)if(Math.hypot(REEF[i][0]-q.x,REEF[i][1]-q.y)<q.r+26)REEF.splice(i,1)}
const DREAD=[296,58,50];
const areas=(x,y)=>{for(const q of ISLES)if(Math.hypot(q.x-x,q.y-y)<q.r+14)return q.name;if(Math.hypot(x-DREAD[0],y-DREAD[1])<DREAD[2]+12)return'The Dreadwater';if(((x-268)/44)**2+((y-232)/32)**2<1)return'Split-Keel Shoals';return y>322?'Saltwick Sound':y<150?'The Whispering Sea':'Merrow Roads'};
const tags=[...ISLES.map(q=>[q.name,q.x,q.y+q.r+6]),['Split-Keel Shoals',268,266],['The Dreadwater',296,58],['Saltwick Sound',200,326]];
/* how much water is under a keel here */
const depth=(x,y)=>{if(y>=336&&x>=64&&x<320){const i=Math.floor(y-336)*N+Math.floor(x-64);if(LAYOUT.DK[i])return-1}const X=clamp(Math.floor(x),0,w-1),Y=clamp(Math.floor(y),0,h-1);return DKH[J(X,Y)]?-1:-sh(x,y)};
seed=sd0;return{name:'The Whispering Sea',w,h,FL,SO,HT,VH,DKH,PT,ISLES,IS,LUMP,DOCKS,props,rocks,woods,spots,lamps,REEF,DREAD,gh,sh,reachM,coast,depth,areas,tags,edge,DECKH,look:'sea',mobs:[]}})();
DUNGEONS.sea=SEAM;

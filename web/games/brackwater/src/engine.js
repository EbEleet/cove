const $=i=>document.getElementById(i),step=t=>{(window.STEPS??=[]).push([t,performance.now()|0]);$('step').textContent=t;return new Promise(r=>setTimeout(r,20))};
let T;
const own=$('three'),src=own?URL.createObjectURL(new Blob([own.textContent.split('<\\/script').join('<'+'/script')],{type:'text/javascript'})):new URL('three.module.min.js',document.baseURI).href;
for(const u of [src,'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js','https://unpkg.com/three@0.170.0/build/three.module.min.js']){try{T=await import(u);break}catch(e){}}
if(!T){$('step').textContent="The 3D engine didn't load. Check the connection and reload the page.";throw new Error('three.js did not load')}
const TEST=location.hash==='#test',CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- the map in 3D: one unit = one tile, north is -z */
await step('Unrolling the map');
const {N,FL,SO,ED,TH,DK,LG,TOWN,HC,DECK}=LAYOUT,PAD=32,SPAN=N+PAD*2,ROOMX=390;
const at=(A,x,y)=>A[clamp(y|0,0,N-1)*N+clamp(x|0,0,N-1)],fl=(x,y)=>at(FL,Math.floor(x),Math.floor(y));
const hv=(i,j)=>HC[clamp(j,0,N)*(N+1)+clamp(i,0,N)],cr=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
function rawH(x,y){const cx=clamp(x,0,N),cy=clamp(y,0,N),i=Math.min(N-1,Math.floor(cx)),j=Math.min(N-1,Math.floor(cy)),u=cx-i,v=cy-j;let lo=99,hi=-99;for(let b=-1;b<3;b++)for(let a=-1;a<3;a++){const h=hv(i+a,j+b);if(h<lo)lo=h;if(h>hi)hi=h}
  let h;if(hi-lo>1.1)h=mix(mix(hv(i,j),hv(i+1,j),u),mix(hv(i,j+1),hv(i+1,j+1),u),v);else{const r=k=>cr(hv(i-1,j+k),hv(i,j+k),hv(i+1,j+k),hv(i+2,j+k),u);h=cr(r(-1),r(0),r(1),r(2),v)}
  const out=Math.hypot(x-cx,y-cy);if(out&&h>.05)h+=smooth(0,14,out)*(vn(x*.13,y*.13)*4-1)*(y>N?1.5:1);return h}
const GR=2,GW=SPAN*GR+1,HG=new Float32Array(GW*GW);for(let j=0;j<GW;j++)for(let i=0;i<GW;i++)HG[j*GW+i]=rawH(i/GR-PAD,j/GR-PAD);
function H(x,y){const a=clamp((x+PAD)*GR,0,GW-1.001),b=clamp((y+PAD)*GR,0,GW-1.001),i=a|0,j=b|0,u=a-i,v=b-j,k=j*GW+i;return mix(mix(HG[k],HG[k+1],u),mix(HG[k+GW],HG[k+GW+1],u),v)}
let zoneFloor=()=>0;const surf=(x,y)=>{if(x>ROOMX)return zoneFloor(x,y);const X=clamp(Math.floor(x),0,N-1),i=clamp(Math.floor(y),0,N-1)*N+X,d=DK[i];if(d){const f=x-X-.5,q=DK[i+(f>0?1:-1)];return q?mix(d,q,Math.abs(f)):d}return H(x,y)+(FL[i]===FLOOR?.06:0)};

/* ---------- renderer, light, shared shader pieces */
await step('Mixing the paint');
let R;try{R=new T.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'})}catch(e){$('step').textContent='This browser has 3D graphics turned off.';throw e}
const HAZE=new T.Color('#b9d2d6'),SUN=new T.Vector3(-.66,.72,.5).normalize(),FOG=[74,176];
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.22;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
const S=new T.Scene();S.background=HAZE.clone();S.fog=new T.Fog(HAZE.clone(),...FOG);
const cam=new T.PerspectiveCamera(38,1,.5,330),town3=new T.Group;S.add(town3);
const hemi=new T.HemisphereLight('#d6e6ff','#9a8260',1.75);S.add(hemi);
const fill=new T.DirectionalLight('#bcd4ff',.85);fill.position.set(.75,.55,.6);S.add(fill);
const LOWMEM=(navigator.deviceMemory||8)<=4,sun=new T.DirectionalLight('#ffe2ad',3.5);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-66,right:66,top:66,bottom:-66,near:10,far:260});sun.shadow.mapSize.set(LOWMEM?2048:4096,LOWMEM?2048:4096);sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;S.add(sun,sun.target);
/* the sun's shadows only cover what's around you, and get redrawn as you travel */
const sunAt={x:-99,y:-99};function moveSun(x,y,force){if(!force&&Math.hypot(x-sunAt.x,y-sunAt.y)<14)return false;x=Math.round(x/4)*4;y=Math.round(y/4)*4;Object.assign(sunAt,{x,y});sun.target.position.set(x,4,-y);sun.position.copy(sun.target.position).addScaledVector(SUN,130);sun.target.updateMatrixWorld();R.shadowMap.needsUpdate=true;return true}
const U={uT:{value:0},uSea:{value:0},tN:{value:null},uSun:{value:SUN},uHero:{value:new T.Vector3(0,-50,0)},uCut:{value:new T.Vector4(0,0,0,0)},uCutH:{value:999},uGlow:{value:1.15},uSee:{value:1},uWide:{value:new T.Vector2(1.7,3.6)},tLM:{value:null},uLM:{value:new T.Vector4(0,0,1,1)},uNite:{value:0},uBare:{value:99},uLo:{value:0},uRush:{value:0}};
{const t=new T.DataTexture(new Uint8Array(4),1,1);t.needsUpdate=true;U.tLM.value=t}
const SKYL=new T.Vector3(1,1,1);
/* where the sea has gone: uBare is how far out it's gone, 99 is not at all */
const BARE=`uniform float uBare,uLo,uRush;bool bare9(vec2 t){return uBare<98.&&t.x<388.&&(t.y<59.5||t.x>200.&&t.y<110.);}
float front9(float x){return uBare+sin(x*.11+uT*.5)*1.1+sin(x*.37+uT*1.3)*.5+sin(x*.9-uT*1.9)*.22;}\n`;
/* how high the water stands anywhere, given the sea floor under it. f = how much of the returning wave this is, how far behind its front, how near a crest */
const EBB=`uniform float uSea;float ebb(vec2 t,float bed,out vec3 f){float s=front9(t.x)-t.y,L=uLo+.05*sin(uT*.8+t.x*.07)+.03*sin(uT*1.3-t.x*.21),cr=0.;
 float far=smoothstep(4.,-50.,t.y);L+=far*(.34*sin(t.y*.21-uT*1.15+sin(t.x*.045)*1.6)+.2*sin(t.y*.37+t.x*.16-uT*1.5)+.12*sin(t.x*.31-t.y*.1+uT));
 float u=fract((t.y-uT*2.1+2.2*sin(t.x*.06+uT*.1)+1.1*sin(t.x*.17))/12.5),en=smoothstep(-42.,-9.,t.y)*(1.-smoothstep(-3.,3.5,t.y))*(.6+.4*sin(t.x*.09+uT*.23)),b=smoothstep(.45,.9,u)*(1.-smoothstep(.92,1.,u));L+=b*en*.85;cr=b*en;
 L=mix(uSea,L,smoothstep(.0,-.12,uLo));float ru=smoothstep(.05,.95,uRush),A=(1.55+.5*sin(t.x*.19+uT*1.1)+.3*sin(t.x*.53-uT*1.7))*smoothstep(60.5,53.,uBare),hi=uSea+.1*sin(t.y*.5-uT*2.2+t.x*.2)+.07*sin(t.x*.7+t.y*.4+uT*2.)+A*exp(-pow((s-6.8)/4.8,2.))+A*.42*exp(-pow((s-17.-1.6*sin(t.x*.13+uT*.6))/2.6,2.))+A*.28*exp(-pow((s-26.-2.*sin(t.x*.09-uT*.5))/3.,2.));
 float wd=6.6+1.5*sin(t.x*.17-uT*.9)+.8*sin(t.x*.43+uT*1.7),face=pow(clamp((s+.15)/wd,0.,1.),.58);{vec2 q=t-vec2(sin(t.x*.1),uBare*.8+uT*.6);float l1=texture2D(tN,q*.034).b-.5,l2=texture2D(tN,q*.11+uT*.03).b-.5;hi+=(l1*3.+l2*1.5)*exp(-pow((s-4.)/5.5,2.))*smoothstep(-.2,1.4,s)*smoothstep(60.,52.,uBare);}
 L=mix(L,hi,face*ru);if(ru>.02&&s>-4.6)L=max(L,bed+.13*smoothstep(-4.6,-1.,s)*ru);
 f=vec3(ru*smoothstep(-5.,-3.,s),s,mix(cr,exp(-pow((s-6.)/2.4,2.))*smoothstep(60.5,53.,uBare),ru*step(-5.,s)));
 /* the river doesn't know it's happening */
 if(t.x>56.&&t.x<87.&&t.y>9.){float w=mix(2.6,12.5,smoothstep(40.,53.,t.y)),c=71.+sin(t.y*.15)*4.5*smoothstep(53.,44.,t.y),m=smoothstep(w,w-1.8,abs(t.x-c));L=max(L,t.y>52.?mix(bed-.2,mix(-.36,uSea,smoothstep(52.,58.8,t.y)),step(.02,m)):mix(bed-.2,bed+.13,m*smoothstep(9.,15.,t.y)));}
 if(t.x>200.)L=mix(L,uSea,smoothstep(62.,108.,t.y));return L;}\n`;
const CLOUD=`uniform sampler2D tN;uniform float uT;float cloud(vec2 p){float n=texture2D(tN,p*.0065+uT*vec2(.0016,.0009)).b*.65+texture2D(tN,p*.017-uT*vec2(.0011,0.)).b*.35;return mix(.66,1.06,smoothstep(.4,.58,n));}
/* lamplight: one small picture of the whole land, r = how lit, g = how high the lamp stands, b = tucked up against something */
uniform sampler2D tLM;uniform vec4 uLM;uniform float uNite;uniform vec3 uHero;
vec4 lmAt(vec2 p){vec2 q=(vec2(p.x,-p.y)-uLM.xy)*uLM.zw;return q.x<0.||q.y<0.||q.x>1.||q.y>1.?vec4(0.):texture2D(tLM,q);}
vec3 lamp(vec3 p){if(uNite<.01)return vec3(0.);vec4 s=lmAt(p.xz);float h=p.y-s.g*64.+8.,k=s.r*s.r*exp(-max(abs(h-1.6)-1.9,0.)*.55),e=max(0.,1.-length(p-uHero)/6.5);return(vec3(1.,.58,.26)*k*2.3+vec3(1.,.72,.45)*e*e*.38)*uNite;}\n`;
const FADE_=`uniform float uSee;uniform vec2 uWide;float bay(vec2 p){return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));}\n`,FADED=`if(uSee>.5&&vW.y>uHero.y-.4){vec3 hd=uHero-cameraPosition;float L=length(hd);hd/=L;vec3 r=vW-cameraPosition;float t=dot(r,hd),q=length(r-hd*t);if(t>1.&&t<L-1.2&&smoothstep(uWide.x,uWide.y,q)<bay(gl_FragCoord.xy))discard;}\n`;
function dress(m,vert='',vhead='',fade=false){m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);if(vhead.includes('dye'))s.vertexShader=s.vertexShader.replace('#include <color_vertex>','#ifdef USE_COLOR\nvColor=color;\n#ifdef USE_INSTANCING_COLOR\nvColor.xyz=dye>5.5?color.xyz*hairc:dye>4.5?color.xyz*skinc:mix(color.xyz,color.xyz*instanceColor.xyz,dye);\n#endif\n#endif');
  s.vertexShader='varying vec3 vW;uniform float uT;'+vhead+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec3 iP=instanceMatrix[3].xyz;\n#else\nvec3 iP=vec3(0.);\n#endif\n'+vert).replace('#include <project_vertex>','#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvW=(modelMatrix*q).xyz;}');
  s.fragmentShader='varying vec3 vW;\n'+CLOUD+(fade?FADE_:'')+s.fragmentShader.replace('#include <clipping_planes_fragment>',fade?FADED:'').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=cloud(vW.xz);').replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*lamp(vW);\n#include <opaque_fragment>')};m.customProgramCacheKey=()=>vert+vhead+fade;return m}
const solidMat=dress(new T.MeshLambertMaterial({vertexColors:true})),shipMat=dress(new T.MeshLambertMaterial({vertexColors:true}),'','',true),glowMat=new T.MeshBasicMaterial({vertexColors:true});

/* tiling noise: rg = slope, b = soft noise, a = cell edges */
const NS=256;{const f=(x,y,p,s)=>{const a=Math.floor(x),b=Math.floor(y),u=smooth(0,1,x-a),v=smooth(0,1,y-b),h=(i,j)=>hash((i%p+p)%p+s,(j%p+p)%p+s);return mix(mix(h(a,b),h(a+1,b),u),mix(h(a,b+1),h(a+1,b+1),u),v)};
  const n=new Float32Array(NS*NS),d=new Uint8Array(NS*NS*4),pt=[];for(let i=0;i<64;i++)pt.push([(i%8+.15+.7*hash(i,1))*32,((i>>3)+.15+.7*hash(i,2))*32]);
  for(let y=0;y<NS;y++)for(let x=0;x<NS;x++){let v=0,a=.5;for(let o=0,p=6;o<4;o++,p*=2,a/=2)v+=a*f(x/NS*p,y/NS*p,p,o*50);n[y*NS+x]=v/.94}
  for(let y=0;y<NS;y++)for(let x=0;x<NS;x++){const g=(i,j)=>n[((y+j)&255)*NS+((x+i)&255)];let a=1e9,b=1e9;for(const p of pt){let dx=Math.abs(x-p[0]),dy=Math.abs(y-p[1]);if(dx>128)dx=256-dx;if(dy>128)dy=256-dy;const q=Math.hypot(dx,dy);if(q<a){b=a;a=q}else if(q<b)b=q}
    d.set([128+clamp((g(-2,0)-g(2,0))*1100,-127,127),128+clamp((g(0,-2)-g(0,2))*1100,-127,127),n[y*NS+x]*255,clamp((b-a)*14,0,255)],(y*NS+x)*4)}
  const t=new T.DataTexture(d,NS,NS);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;U.tN.value=t}

/* painted ground: grass, dirt, sand, rock, flagstones, ash. Each tile repeats every four map tiles. */
const Q=256,LAY=new Uint8Array(Q*Q*4*6);{
  const cv=Object.assign(document.createElement('canvas'),{width:Q,height:Q}),c=cv.getContext('2d',{willReadFrequently:true});
  const wrap=(x,y,r,f)=>{for(const i of [-Q,0,Q])for(const j of [-Q,0,Q])if(x+i>-r&&x+i<Q+r&&y+j>-r&&y+j<Q+r){c.save();c.translate(x+i,y+j);f();c.restore()}};
  const poly=(...p)=>{c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()};
  const save=i=>LAY.set(c.getImageData(0,0,Q,Q).data,i*Q*Q*4);
  const stone=(r,a,b)=>{const p=[];for(let i=0,n=5+rnd()*3|0;i<n;i++){const t=i/n*6.28+rr(0,.5);p.push([Math.cos(t)*r*rr(.8,1.1),Math.sin(t)*r*rr(.6,.9)])}c.fillStyle='rgba(30,18,8,.45)';c.save();c.translate(1,2);poly(...p);c.restore();c.fillStyle=a;poly(...p);c.fillStyle=b;c.save();c.scale(.7,.55);c.translate(-r*.2,-r*.35);poly(...p);c.restore()};
  c.fillStyle='#64783d';c.fillRect(0,0,Q,Q);
  for(let i=0;i<70;i++){const r=rr(14,38),k=pick(['#566c35','#6f8443','#5e733a']);c.globalAlpha=.4;wrap(rr(0,Q),rr(0,Q),r,()=>{c.fillStyle=k;poly([-r,0],[-r*.3,-r*.7],[r*.6,-r*.5],[r,r*.2],[0,r*.7])})}
  c.globalAlpha=.85;for(let i=0;i<1500;i++){const h=rr(7,17),w=rr(1.4,2.8),k=pick(['#48602e','#546b34','#758b47','#86994f','#99a95c','#60773a']),a=rr(-.55,.55);wrap(rr(0,Q),rr(0,Q),18,()=>{c.rotate(a);c.fillStyle=k;poly([-w,0],[w,0],[w*.2,-h])})}c.globalAlpha=1;save(0);
  c.fillStyle='#8a6844';c.fillRect(0,0,Q,Q);
  for(let i=0;i<130;i++){const r=rr(8,30),k=pick(['#7a5a39','#997650','#84623f','#a3825a']);c.globalAlpha=.38;wrap(rr(0,Q),rr(0,Q),r,()=>{c.fillStyle=k;poly([-r,0],[-r*.2,-r*.6],[r*.7,-r*.4],[r,r*.1],[r*.1,r*.6])})}
  c.globalAlpha=1;for(let i=0;i<85;i++){const r=rr(1.6,5.5),s=(seed+i)>>>0;wrap(rr(0,Q),rr(0,Q),9,()=>{const k=seed;seed=s;stone(r,'#94806a','#b7a288');seed=k})}save(1);
  c.fillStyle='#d6bd8a';c.fillRect(0,0,Q,Q);
  for(let i=0;i<13;i++){const y=i*Q/13;for(const [o,k,w] of [[0,'rgba(160,126,78,.38)',3],[3,'rgba(255,238,200,.55)',2.4]]){c.strokeStyle=k;c.lineWidth=w;for(const j of [-Q,0,Q]){c.beginPath();for(let x=-4;x<=Q+4;x+=4){const u=x/Q*6.283;c.lineTo(x,y+o+j+Math.sin(u*2+i*1.7)*4+Math.sin(u*3+i)*2.4)}c.stroke()}}}
  for(let i=0;i<420;i++){c.fillStyle=pick(['#b89a66','#efe0b8','#a88a5a','#f6ebcd']);c.fillRect(rr(0,Q),rr(0,Q),rr(1,2.4),rr(1,2))}save(2);
  const cells=(i,n,jit,edge,shade)=>{const p=[],im=c.createImageData(Q,Q),s=Q/n;for(let a=0;a<n;a++)for(let b=0;b<n;b++)p.push([(a+.5+rr(-jit,jit)+(b%2)*.4)*s%Q,(b+.5+rr(-jit,jit))*s%Q,rnd(),rr(-1,1),rr(-1,1)]);
    for(let y=0;y<Q;y++)for(let x=0;x<Q;x++){let a=1e9,b=1e9,m,ex,ey;for(const q of p){let dx=x-q[0],dy=y-q[1];if(dx>Q/2)dx-=Q;if(dx<-Q/2)dx+=Q;if(dy>Q/2)dy-=Q;if(dy<-Q/2)dy+=Q;const d=Math.hypot(dx,dy);if(d<a){b=a;a=d;m=q;ex=dx;ey=dy}else if(d<b)b=d}im.data.set([...shade(b-a,m[2],(ex*m[3]+ey*m[4])/s,(ex+ey)/s,hash(x,y)),255],(y*Q+x)*4)}c.putImageData(im,0,0);save(i)};
  const tone=(r,g,b,k)=>[r*k,g*k,b*k];
  cells(3,7,.42,2,(e,v,f,l,h)=>tone(132,122,108,(.8+v*.3+f*.42+(h-.5)*.07)*mix(.5,1,smooth(.8,3.4,e))*(1+.16*(l<0)*(1-smooth(3,8,e)))));
  cells(4,7,.3,2,(e,v,f,l,h)=>tone(160,150,134,(.86+v*.24+f*.06+(h-.5)*.09)*mix(.44,1,smooth(1,4.2,e))*(1+(l<0?.17:-.12)*(1-smooth(4,9,e)))));
  cells(5,5,.4,2,(e,v,f,l,h)=>tone(82,72,70,(.78+v*.34+f*.3+(h-.5)*.1)*mix(.45,1,smooth(.8,3.6,e))));
}
const layers=new T.DataArrayTexture(LAY,Q,Q,6);layers.wrapS=layers.wrapT=T.RepeatWrapping;layers.magFilter=T.LinearFilter;layers.minFilter=T.LinearMipmapLinearFilter;layers.generateMipmaps=true;layers.colorSpace=T.SRGBColorSpace;layers.anisotropy=4;layers.needsUpdate=true;

/* which paint goes where, four samples per tile, with ragged edges */
await step('Shaping the coast');
const SR=4,SW=SPAN*SR,AO=new Float32Array(SW*SW).fill(1),W=[];
const LAYER=[2,2,2,0,1,4,2,3,3,1,5,2,2,3,1];
{for(let k=0;k<6;k++)W.push(new Uint8Array(SW*SW));const same=new Uint8Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){let s=1;const f=LAYER[FL[y*N+x]];for(let b=-1;b<2&&s;b++)for(let a=-1;a<2;a++)if(LAYER[at(FL,x+a,y+b)]!==f){s=0;break}same[y*N+x]=s}
  for(let j=0;j<SW;j++)for(let i=0;i<SW;i++){const x=(i+.5)/SR-PAD,y=(j+.5)/SR-PAD;let f=fl(x,y);if(f!==PAVE&&f!==FLOOR&&!at(same,x,y)){const a=(vn(x*.9,y*.9)-.5)*1.1+(vn(x*2.7+9,y*2.7)-.5)*.6,b=(vn(x*.9+40,y*.9)-.5)*1.1+(vn(x*2.7,y*2.7+70)-.5)*.6,g=fl(x+a,y+b);if(g!==PAVE&&g!==FLOOR)f=g}W[LAYER[f]][j*SW+i]=255}
  const tmp=new Uint8Array(SW*SW);for(const A of W)for(let p=0;p<2;p++){for(let j=0;j<SW;j++){const k=j*SW;tmp[k]=A[k];tmp[k+SW-1]=A[k+SW-1];for(let i=1;i<SW-1;i++)tmp[k+i]=(A[k+i-1]+A[k+i]+A[k+i+1])/3}for(let j=0;j<SW;j++){const u=Math.max(j-1,0)*SW,m=j*SW,d=Math.min(j+1,SW-1)*SW;for(let i=0;i<SW;i++)A[m+i]=(tmp[u+i]+tmp[m+i]+tmp[d+i])/3}}}
const stamp=(x0,y0,x1,y1,r,k)=>{const a=v=>clamp(Math.floor((v+PAD)*SR),0,SW-1);for(let j=a(y0-r);j<=a(y1+r);j++)for(let i=a(x0-r);i<=a(x1+r);i++){const x=(i+.5)/SR-PAD,y=(j+.5)/SR-PAD,d=Math.hypot(Math.max(x0-x,x-x1,0),Math.max(y0-y,y-y1,0));AO[j*SW+i]*=mix(k,1,smooth(0,r,d))}};
const weight=(k,x,y)=>W[k][clamp((y+PAD)*SR|0,0,SW-1)*SW+clamp((x+PAD)*SR|0,0,SW-1)]/255;

/* ---------- a small kit for building things out of flat-shaded pieces */
const DYE='#fefefe',WD='#fdfdfd',RD='#fcfcfc',TD='#fbfbfb',SKD='#fafafa',HRD='#f9f9f9',DYES={[DYE]:1,[WD]:1,[RD]:2,[TD]:3,[SKD]:5,[HRD]:6};   /* parts painted these take the wearer's or the house's own colours */
const colr={},col=h=>h.isColor?h:colr[h]??=new T.Color(h),V3=T.Vector3,_n=new V3,_m=new T.Matrix4,_q=new T.Quaternion,_e=new T.Euler,_v=new V3,_w=new V3,UP=new V3(0,1,0);
class Kit{constructor(){this.p=[];this.n=[];this.c=[];this.l=[];this.dy=[];this.g=[];this.lit=0;this.m=new T.Matrix4;this.st=[];this.limb=[0,0,0,0]}
  in(x,y,z,ry=0,rx=0,rz=0,s=1){this.st.push(this.m.clone());this.m.multiply(_m.compose(_v.set(x,y,z),_q.setFromEuler(_e.set(rx,ry,rz,'YXZ')),_w.set(s,s,s)));return this}
  out(){this.m=this.st.pop();return this}
  home(){this.m=new T.Matrix4;return this}
  glow(f){this.lit=1;f(this);this.lit=0;return this}
  tri(a,b,c,h,k=[1,1,1]){const m=this.m.elements,P=this.p,s=P.length;for(const v of [a,b,c])P.push(m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12],m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]);
    const ax=P[s+3]-P[s],ay=P[s+4]-P[s+1],az=P[s+5]-P[s+2],bx=P[s+6]-P[s],by=P[s+7]-P[s+1],bz=P[s+8]-P[s+2];let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;const q=Math.hypot(x,y,z)||1;x/=q;y/=q;z/=q;const o=col(h),d=DYES[h]||0,l=this.limb;for(let i=0;i<3;i++){this.n.push(x,y,z);this.c.push(o.r*k[i],o.g*k[i],o.b*k[i]);this.l.push(l[0],l[1],l[2],l[3]);this.dy.push(d);this.g.push(this.lit)}return this}
  quad(a,b,c,d,h,k=[1,1,1,1]){this.tri(a,b,c,h,[k[0],k[1],k[2]]);return this.tri(a,c,d,h,[k[0],k[2],k[3]])}
  /* box standing on y; top can taper; lo darkens the foot, j varies the colour */
  box(x,y,z,w,h,d,c,{tw=w,td=d,lo=.78,j=.12,sx=0,sz=0,bot=false}={}){const v=1+(rnd()-.5)*2*j,a=w/2,b=d/2,e=tw/2,f=td/2,L=lo*v,K=v,X=x+sx,Z=z+sz,Y=y+h;
    const p=[[x-a,y,z+b],[x+a,y,z+b],[x+a,y,z-b],[x-a,y,z-b]],q=[[X-e,Y,Z+f],[X+e,Y,Z+f],[X+e,Y,Z-f],[X-e,Y,Z-f]];
    for(let i=0;i<4;i++){const n=(i+1)%4;this.quad(p[i],p[n],q[n],q[i],c,[L,L,K,K])}if(tw&&td)this.quad(q[0],q[1],q[2],q[3],c,[K*1.07,K*1.07,K*1.07,K*1.07]);if(bot)this.quad(p[3],p[2],p[1],p[0],c,[L,L,L,L]);return this}
  cyl(x,y,z,r,h,c,{t=r,s=6,lo=.78,j=.08,cap=true,ph=.2}={}){const v=1+(rnd()-.5)*2*j;for(let i=0;i<s;i++){const a=i/s*6.2832+ph,b=(i+1)/s*6.2832+ph,A=[x+Math.sin(a)*r,y,z+Math.cos(a)*r],B=[x+Math.sin(b)*r,y,z+Math.cos(b)*r],E=[x+Math.sin(b)*t,y+h,z+Math.cos(b)*t],F=[x+Math.sin(a)*t,y+h,z+Math.cos(a)*t];t?this.quad(A,B,E,F,c,[lo*v,lo*v,v,v]):this.tri(A,B,[x,y+h,z],c,[lo*v,lo*v,v]);if(cap&&t)this.tri(F,E,[x,y+h,z],c,[v*1.07,v*1.07,v*1.07])}return this}
  /* straight beam between two points */
  beam(a,b,w,c,o={}){const d=new V3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),L=d.length();this.st.push(this.m.clone());this.m.multiply(_m.compose(_v.set(...a),_q.setFromUnitVectors(UP,d.normalize()),_w.set(1,1,1)));this.box(0,0,0,w,L,o.d??w,c,{lo:1,bot:true,...o});return this.out()}
  /* hard-edged boulder */
  rock(x,y,z,w,h,d,c,sd=rnd()*999|0,lo=.62){const g=new T.IcosahedronGeometry(1,0).attributes.position,f=i=>{const X=g.getX(i),Y=g.getY(i),Z=g.getZ(i),k=.74+.42*hash(Math.round(X*50)+sd,Math.round(Y*50)*7+Math.round(Z*50)*13);return[x+X*k*w/2,y+(Y*k+.72)*h/1.72,z+Z*k*d/2]};for(let i=0;i<g.count;i+=3){const p=[f(i),f(i+1),f(i+2)],v=rr(.9,1.1);this.tri(...p,c,p.map(q=>v*mix(lo,1.06,clamp((q[1]-y)/h,0,1))))}return this}
  geo(limb){const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));if(limb){g.setAttribute('limb',new T.Float32BufferAttribute(this.l,4));g.setAttribute('dye',new T.Float32BufferAttribute(this.dy,1))}return g}}

/* ---------- baking: everything that never moves is packed into 32-tile squares, so only the squares in view are drawn.
   prefab() turns a kit into a stamp, put() places a copy, pour() adds a one-off. Colours are kept as square roots in bytes. */
const CH=32,KC=1.3,enc=v=>Math.round(Math.sqrt(clamp(v/KC,0,1))*255);
const prefab=f=>{const k=new Kit;f(k);return pack(k)},pack=k=>{const n=k.p.length/3,o={n,p:new Float32Array(k.p),q:new Int8Array(n*4),c:new Float32Array(k.c),d:new Uint8Array(k.dy),g:new Uint8Array(k.g)};for(let i=0;i<n;i++)for(let j=0;j<3;j++)o.q[i*4+j]=Math.round(k.n[i*3+j]*127);return o};
const SEEN='attribute vec4 col;varying vec4 vC;varying vec3 vW;\n',LOOK=`varying vec4 vC;varying vec3 vW;uniform vec4 uCut;uniform float uCutH,uGlow,uSee;uniform vec2 uWide;
float bay(vec2 p){return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));}\n`;
const bakedMat=new T.MeshLambertMaterial({side:T.DoubleSide,shadowSide:T.FrontSide});bakedMat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=SEEN+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;vC=vec4(col.rgb*col.rgb*'+KC+',col.a);');
  s.fragmentShader=LOOK+CLOUD+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
  bool room=vW.x>uCut.x&&vW.x<uCut.z&&-vW.z>uCut.y&&-vW.z<uCut.w;if(room&&vW.y>uCutH)discard;room=room&&vW.x>uCut.x+.75&&vW.x<uCut.z-.75&&-vW.z>uCut.y+.75&&-vW.z<uCut.w-.75;
  if(uSee>.5&&!room&&vW.y>uHero.y-.5){vec3 hd=uHero-cameraPosition;float L=length(hd);hd/=L;vec3 r=vW-cameraPosition;float t=dot(r,hd),q=length(r-hd*t);if(t>1.&&t<L-1.6&&smoothstep(uWide.x,uWide.y,q)<bay(gl_FragCoord.xy))discard;}`)
  .replace('#include <color_fragment>','diffuseColor.rgb=vC.rgb*cloud(vW.xz);').replace('#include <opaque_fragment>',`if(room)outgoingLight*=vec3(1.75,1.6,1.4);outgoingLight+=vC.rgb*lamp(vW);
  outgoingLight=mix(outgoingLight,vC.rgb*uGlow,vC.a);if(!gl_FrontFacing)outgoingLight=vec3(.022,.014,.009);
  #include <opaque_fragment>`)};
class Baker{constructor(group,light){this.group=group;this.light=light;this.bins=new Map;this.sm=new Map;this.meshes=[]}
  bin(x,y,small){const M=small?this.sm:this.bins,k=Math.floor(x/CH)+','+Math.floor(y/CH);let b=M.get(k);if(!b)M.set(k,b=[]);return b}
  put(P,x,h,y,ry=0,s=1,o={}){this.bin(x,y,o.small).push([P,x,h,-y,ry,s,o.w,o.r,o.t,o.sy??s])}
  pour(f){const k=new Kit;f(k);const P=pack(k),by=new Map;for(let i=0;i<P.n;i+=3){const x=(P.p[i*3]+P.p[i*3+3]+P.p[i*3+6])/3,y=-(P.p[i*3+2]+P.p[i*3+5]+P.p[i*3+8])/3,q=Math.floor(x/CH)+','+Math.floor(y/CH);let l=by.get(q);if(!l)by.set(q,l=[]);l.push(i)}
    for(const [,l] of by){const n=l.length*3,o={n,p:new Float32Array(n*3),q:new Int8Array(n*4),c:new Float32Array(n*3),d:new Uint8Array(n),g:new Uint8Array(n)};l.forEach((i,j)=>{o.p.set(P.p.subarray(i*3,i*3+9),j*9);o.q.set(P.q.subarray(i*4,i*4+12),j*12);o.c.set(P.c.subarray(i*3,i*3+9),j*9);o.g.set(P.g.subarray(i,i+3),j*3)});this.bin(o.p[0],-o.p[2]).push([o,0,0,0,0,1,null,null,null,1])}}
  bake(){let tris=0;for(const [M,small] of [[this.bins,false],[this.sm,true]])for(const [,list] of M){let n=0;for(const q of list)n+=q[0].n;if(!n)continue;tris+=n/3;const p=new Float32Array(n*3),q=new Int8Array(n*4),c=new Uint8Array(n*4);let o=0;
      for(const [P,x,h,z,ry,s,w,r,t,sy] of list){const C=Math.cos(ry),S2=Math.sin(ry),tint=[null,w&&col(w),r&&col(r),t&&col(t)];for(let i=0;i<P.n;i++){const X=P.p[i*3]*s,Y=P.p[i*3+1]*sy,Z=P.p[i*3+2]*s,j=(o+i)*3,k=(o+i)*4;p[j]=x+X*C+Z*S2;p[j+1]=h+Y;p[j+2]=z-X*S2+Z*C;const a=P.q[i*4],b=P.q[i*4+2];q[k]=a*C+b*S2;q[k+1]=P.q[i*4+1];q[k+2]=-a*S2+b*C;
          let R0=P.c[i*3],G0=P.c[i*3+1],B0=P.c[i*3+2];const e=tint[P.d[i]];if(e){R0*=e.r;G0*=e.g;B0*=e.b}if(this.light&&!P.g[i]){const l=this.light(p[j],p[j+1],-p[j+2],q[k]/127,q[k+1]/127,-q[k+2]/127);R0*=l[0];G0*=l[1];B0*=l[2]}c[k]=enc(R0);c[k+1]=enc(G0);c[k+2]=enc(B0);c[k+3]=P.g[i]?255:0}o+=P.n}
      const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(q,4,true));g.setAttribute('col',new T.BufferAttribute(c,4,true));g.computeBoundingSphere();const m=new T.Mesh(g,bakedMat);m.castShadow=!small;m.receiveShadow=true;m.matrixAutoUpdate=false;m.userData={small,c:g.boundingSphere.center,r:g.boundingSphere.radius};this.group.add(m);this.meshes.push(m)}
    this.bins.clear();this.sm.clear();return tris}
  /* hide what's too far away to matter */
  near(x,y,big,small){for(const m of this.meshes){const u=m.userData;m.visible=Math.hypot(u.c.x-x,-u.c.z-y)-u.r*(u.small?.4:1)<(u.small?small:big)}}}
/* trees, grass and stones: copies near you are drawn, the rest wait */
const fields=[];class Field{constructor(geo,mat,list,o={}){const n=list.length;this.far=o.far||80;this.all=new Float32Array(n*16);this.cl=new Float32Array(n*3);this.cell=new Map;this.list=list;const q=new T.Object3D,c=new T.Color;list.forEach((t,i)=>{q.position.set(t.x,t.h??H(t.x,t.y)-(t.sink||0),-t.y);q.rotation.set(t.rx||0,t.r??rnd()*6.28,0);q.scale.set(t.s,t.s*(t.sy||1),t.s);q.updateMatrix();q.matrix.toArray(this.all,i*16);const k=t.v??rr(.86,1.12);t.c?c.set(t.c):c.setRGB(k*rr(.96,1.06),k,k*rr(.9,1.02));c.toArray(this.cl,i*3);const e=Math.floor(t.x/16)+4+Math.floor(t.y/16+4)*1024;let l=this.cell.get(e);if(!l)this.cell.set(e,l=[]);l.push(i)});
    const m=this.m=new T.InstancedMesh(geo,mat,Math.max(1,n));m.setColorAt(0,c);m.castShadow=o.cast??false;m.receiveShadow=true;m.frustumCulled=false;m.count=0;town3.add(m);fields.push(this)}
  refresh(x,y){const m=this.m,F=this.far;let k=0;for(const [e,l] of this.cell){const a=(e%1024-4)*16+8,b=(Math.floor(e/1024)-4)*16+8;if(Math.hypot(a-x,b-y)>F+11)continue;for(const i of l){if(this.list[i].gone)continue;m.instanceMatrix.array.set(this.all.subarray(i*16,i*16+16),k*16);m.instanceColor.array.set(this.cl.subarray(i*3,i*3+3),k*3);k++}}m.count=k;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}
const OAK='#4a3322',DARK='#2c1f17',PLANK='#8a6443',PLASTER='#dcc9a0',STONE='#8b857a',RED='#9c2a20',GOLD='#d9a336',IRON='#34363b';
const wd=new Baker(town3);

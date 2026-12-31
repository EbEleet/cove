/* ---------- lamplight. Every lamp, fire and lit window in a land is painted once into a small picture, and everything that gets drawn looks itself up in it */
await step('Lighting the lamps');
const LM={};function lightMap(k,ox,oy,w,h,ground,lamps,blds,feet=[]){const Z=2,W2=w*Z,H2=h*Z,d=new Uint8Array(W2*H2*4),best=new Float32Array(W2*H2);
 const box=(x0,y0,x1,y1,f)=>{for(let j=Math.max(0,Math.floor(y0*Z));j<Math.min(H2,y1*Z);j++)for(let i=Math.max(0,Math.floor(x0*Z));i<Math.min(W2,x1*Z);i++)f((j*W2+i),(i+.5)/Z,(j+.5)/Z)};
 const lit=(q,v,b)=>{const i=q*4,o=d[i]/255;d[i]=Math.min(1,Math.max(o,v)+Math.min(o,v)*.55)*255;if(v>best[q]){best[q]=v;d[i+1]=clamp((b+8)*4,0,255)}};
 for(const [x,y,r=7,v=1,b] of lamps){const B=b??ground(x,y);box(x-r,y-r,x+r,y+r,(q,a,c)=>{const e=1-((a-x)**2+(c-y)**2)/(r*r);if(e>0)lit(q,e*e*v,B)})}
 for(const [x0,y0,x1,y1,b] of blds)box(x0-3,y0-3,x1+3,y1+3,(q,a,c)=>{const s=Math.hypot(Math.max(x0-a,0,a-x1),Math.max(y0-c,0,c-y1));if(s<3){const in9=s?0:Math.min(a-x0,x1-a,c-y0,y1-c),v=.34*(s?1-s/3:Math.max(0,1-in9/.9));if(v>0)lit(q,v,b-1)}if(s<1.7){const e=1-s/1.7,i=q*4+2;d[i]=Math.max(d[i],e*e*255)}});
 for(const [x,y,r] of feet)box(x-r,y-r,x+r,y+r,(q,a,c)=>{const e=1-Math.hypot(a-x,c-y)/r;if(e>0){const i=q*4+2;d[i]=Math.max(d[i],e*200)}});
 const t=new T.DataTexture(d,W2,H2);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;LM[k]={t,v:new T.Vector4(ox,oy,1/w,1/h)}}
const LM0={t:U.tLM.value,v:new T.Vector4(0,0,1,1)};let lmNow=null;
function lmUse(k){if(lmNow===k&&LM[k])return;lmNow=k;const q=LM[k]||LM0;U.tLM.value=q.t;U.uLM.value.copy(q.v)}
lightMap('town',0,0,N,N,(x,y)=>surf(x,y),[...LAYOUT.lamps.map(([x,y])=>[x,y]),...LAYOUT.props.filter(p=>p.t==='campfire'||p.t==='brazier').map(p=>[p.x,p.y,8,1])],LAYOUT.buildings.map(b=>[b.r[0],b.r[1],b.r[2]+1,b.r[3]+1,b.H]));

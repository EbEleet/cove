/* ---------- ground mesh, cut into squares so off-screen parts are skipped */
{const A=new Uint8Array(SW*SW*4),B=new Uint8Array(SW*SW*4),h16=new Uint16Array(SW*SW);for(let j=0;j<SW;j++)for(let i=0;i<SW;i++){const k=j*SW+i,x=(i+.5)/SR-PAD,y=(j+.5)/SR-PAD;for(let c=0;c<4;c++)A[k*4+c]=W[c+1][k];B[k*4]=W[5][k];B[k*4+1]=clamp(AO[k],.3,1)*255;B[k*4+2]=clamp((vn(x*.07,y*.07)*.6+vn(x*.21+5,y*.21)*.4)*255,0,255);B[k*4+3]=255;h16[k]=T.DataUtils.toHalfFloat(H(x,y))}
  const tex=(d,f,t)=>{const q=new T.DataTexture(d,SW,SW,f,t);q.magFilter=q.minFilter=T.LinearFilter;q.needsUpdate=true;return q};U.tA={value:tex(A,T.RGBAFormat,T.UnsignedByteType)};U.tB={value:tex(B,T.RGBAFormat,T.UnsignedByteType)};U.tH={value:tex(h16,T.RedFormat,T.HalfFloatType)};U.tL={value:layers};
  const m=new T.MeshLambertMaterial;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{skyL:{value:SKYL}});s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='varying vec3 vW;uniform sampler2D tA,tB;uniform highp sampler2DArray tL;uniform vec3 skyL;vec3 sk9;\n'+CLOUD+BARE+EBB+s.fragmentShader.replace('#include <map_fragment>',`
    vec2 t=vec2(vW.x,-vW.z),q=(t+${PAD}.)/${SPAN}.;if(t.y>241.||t.y<0.)discard;vec4 a=texture2D(tA,q),b=texture2D(tB,q);
    float w[6];w[0]=max(0.,1.-a.r-a.g-a.b-a.a-b.r);w[1]=a.r;w[2]=a.g;w[3]=a.b;w[4]=a.a;w[5]=b.r;
    vec3 c=vec3(0.);float z=0.;for(int i=0;i<6;i++){vec2 u=t*(i==3?.27:i==5?.21:.25);vec3 l=texture(tL,vec3(u,float(i))).rgb;if(i==0){l=mix(l,texture(tL,vec3(t.yx*.071,0.)).rgb,.35);l*=mix(vec3(.72,.84,.7),vec3(1.38,1.2,.86),smoothstep(.25,.75,b.b));}
      float k=w[i]*(.3+1.6*sqrt(dot(l,vec3(.333))));k=k*k*k;c+=l*k;z+=k;}c/=max(z,1e-5);
    vec3 sky9=vec3(0.);bool dry=bare9(t);float lv=uSea;if(dry){vec3 f9;lv=ebb(t,vW.y,f9);if(t.x>56.&&t.x<87.&&t.y<52.)lv=min(lv,max(uLo,vW.y+.13));}float d=vW.y-lv,wet=1.-smoothstep(.0,.2,d);c*=mix(1.,.6,wet*(1.-w[0]));
    float cst=1.-smoothstep(0.,.5,texture2D(tN,t*.11+uT*vec2(.013,.009)).a);c*=1.+step(d,-.02)*cst*(dry?.22:1.1)*smoothstep(-1.6,-.1,d);
    c*=mix(vec3(1.),vec3(.5,.82,.86),smoothstep(0.,-1.2,d));
    if(dry&&vW.y<.6&&d>-.05){/* wet sand: dark, ribbed with leftover water, and it shows you the sky */float m=smoothstep(.6,-.35,vW.y),pn=texture2D(tN,t*.023).b*.6+texture2D(tN,t*.071+.3).b*.4,pud=smoothstep(.59,.605,pn),soak=clamp(max(.42+.5*smoothstep(2.2,.0,d),pud),0.,1.);c*=mix(vec3(1.),mix(vec3(.46,.43,.40),vec3(.2,.2,.195),soak),m);vec3 v9=normalize(cameraPosition-vW);vec2 rp=(texture2D(tN,t*.31+uT*.006).rg-.5)*pud;float fr=.03+.97*pow(1.-clamp(v9.y+rp.x*.2,0.,1.),4.2);sky9=vec3(.42,.53,.57)*fr*m*mix(.4*soak,.8,pud);c*=1.-.45*pud*m;}
    diffuseColor.rgb=c*b.g*cloud(vW.xz);sk9=sky9;`).replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*lamp(vW)+sk9*skyL;\n#include <opaque_fragment>')};
  const n=CH*GR,C=SPAN/CH,ix=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*(n+1)+i;(i+j)%2?ix.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1):ix.push(k,k+1,k+n+2,k,k+n+2,k+n+1)}const index=new T.BufferAttribute(new Uint16Array(ix),1),h=(u,v)=>HG[clamp(v,0,GW-1)*GW+clamp(u,0,GW-1)];
  for(let cj=0;cj<C;cj++)for(let ci=0;ci<C;ci++){const p=new Float32Array((n+1)*(n+1)*3),q=new Int8Array((n+1)*(n+1)*4);let k=0,top=-9;for(let j=0;j<=n;j++)for(let i=0;i<=n;i++,k++){const a=ci*n+i,b=cj*n+j,y=h(a,b);if(y>top)top=y;p[k*3]=a/GR-PAD;p[k*3+1]=y;p[k*3+2]=-(b/GR-PAD);const x=h(a-1,b)-h(a+1,b),z=h(a,b+1)-h(a,b-1),l=Math.hypot(x,2/GR,z);q[k*4]=x/l*127;q[k*4+1]=2/GR/l*127;q[k*4+2]=z/l*127}
    if(top<-2.4&&!(ci>0&&cj>0&&cj<5)||!ci/* the mainland starts here */)continue;const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(q,4,true));g.setIndex(index);g.computeBoundingSphere();const o=new T.Mesh(g,m);o.receiveShadow=true;o.castShadow=true;o.matrixAutoUpdate=false;town3.add(o)}}

/* ---------- water */
const water=new T.Mesh(new T.PlaneGeometry(760,760).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,haze:{value:HAZE.clone()},uDay:{value:new T.Vector3(1,1,1)},uAll:{value:0},fogR:{value:new T.Vector2(...FOG)}},
  vertexShader:'varying vec3 vW;void main(){vec4 p=modelMatrix*vec4(position,1.);vW=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`varying vec3 vW;uniform sampler2D tH;uniform float uSea;uniform vec3 uSun,haze,uDay;uniform vec2 fogR;uniform float uAll;${CLOUD}${BARE}
  void main(){vec2 t=vec2(vW.x,-vW.z),q=(t+${PAD}.)/${SPAN}.;if(t.x<0.&&t.x>-900.||t.y<0.&&t.x<388.&&uAll<.5||bare9(t))discard;float d=uSea-texture2D(tH,clamp(q,.002,.998)).r;
    vec4 n1=texture2D(tN,t*.045+uT*vec2(.011,.007)),n2=texture2D(tN,t*.12-uT*vec2(.017,-.012)),n3=texture2D(tN,t*.021+uT*vec2(-.004,.005));
    vec2 s=(n1.rg-.5)*.6+(n2.rg-.5)*1.1+(n3.rg-.5)*.5;vec3 n=normalize(vec3(s.x,1.35,s.y)),v=normalize(cameraPosition-vW);float cl=cloud(vW.xz),k=1.-exp(-max(d,0.)*.9);
    vec3 c=mix(vec3(.13,.47,.44),vec3(.02,.235,.3),smoothstep(0.,.6,k));c=mix(c,vec3(.008,.07,.14),smoothstep(.55,1.,k));
    {float k2=1.-exp(-max(d,0.)*.42),j=t.x<900.?1.-smoothstep(0.,48.,t.y):0.;vec3 c2=mix(vec3(.16,.58,.52),vec3(.03,.32,.38),smoothstep(0.,.55,k2));c2=mix(c2,vec3(.012,.115,.2),smoothstep(.5,1.,k2));c=mix(c,c2,j);}c*=mix(.8,1.25,clamp(dot(n,uSun)*1.4-.25,0.,1.))*cl;float web=1.-smoothstep(.0,.28,n1.a*.6+n2.a*.4);c+=web*vec3(.05,.12,.12)*cl*(1.-k*.55);
    c=mix(c,haze*.92,pow(1.-max(dot(normalize(vec3(s.x*.3,1.35,s.y*.3)),v),0.),4.)*.6);float g=pow(max(dot(n,normalize(v+uSun)),0.),220.);c+=vec3(1.,.88,.66)*smoothstep(.2,.7,g)*smoothstep(.6,.74,texture2D(tN,t*.43+uT*vec2(.03,-.022)).b)*1.3*cl;
    float f=n2.b*.55+n1.b*.45,e=d+(f-.5)*.34;float foam=1.-smoothstep(.02,.075,e);foam=max(foam,smoothstep(.8,.93,sin(d*8.5+uT*.9+f*5.))*(1.-smoothstep(.12,.75,d))*smoothstep(.4,.52,f)*.75);
    c+=lamp(vec3(vW.x+s.x*3.,vW.y+2.,vW.z+s.y*3.))*(.16+.5*web);float al=max(mix(.42,.96,smoothstep(0.,1.1,d)),foam);c=mix(c,vec3(.86,.92,.88)*mix(.8,1.,cl),foam)*uDay;
    c=mix(c,haze,smoothstep(fogR.x,fogR.y,length(cameraPosition-vW)));gl_FragColor=vec4(c,al);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`}));water.position.set(N/2,0,-N/2);water.renderOrder=2;S.add(water);


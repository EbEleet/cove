/* ================= Coming soon =================
   Games that aren't out yet are the cars of a subway train at the bottom of the Games tab, each one painted end to end for its game.
   A game is on the train while it says `soon:1` in GAMES and has no `src`. Give it a `src` and it moves up to the wall by itself.
   To paint a new one, add its code to SOON_ART: a scene drawn on a 480 x 176 car side. Without one, the car wears the game's cover.
   The scenes for The Lagoon, First Light and Something Lives in the Woods stay here for when those games are announced again. */
const soonGames=()=>GAMES.filter(g=>g.soon&&!g.src&&!g.url).sort((a,b)=>a.soon-b.soon);
const n1=v=>+v.toFixed(1);
const SOON_ART={
  /* Party Games: the block party outside the brownstone, with a piece of all six games lying around */
  'CV-015':{ink:'#fff6dc',mid:'#ffc23a',low:'#e2472f',edge:'#2a0d14',dust:'#2aa59a',draw(r){
    let s='<rect width="480" height="176" fill="#17616b"/><path d="M0 0H480V44Q380 62 250 46T0 58Z" fill="#0f4553"/>';
    [[-12,96,18,'#b5442f'],[84,88,2,'#8f3227'],[172,104,14,'#c2563a'],[276,92,0,'#9c3829'],[368,124,20,'#b5442f']].forEach(([x,w,y,c],k)=>{
      s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="176" fill="'+c+'"/><path d="M'+(x-4)+' '+y+'h'+(w+8)+'v9h-'+(w+8)+'Z" fill="#3a1218"/>';
      for(let i=0;i<Math.floor(w/30);i++)for(let j=0;j<4;j++){const on=r()<.62;s+='<rect x="'+n1(x+9+i*30)+'" y="'+n1(y+19+j*36)+'" width="17" height="23" fill="'+(on?'#ffd98a':'#4a161c')+'"/><path d="M'+n1(x+7+i*30)+' '+n1(y+43+j*36)+'h21v4h-21Z" fill="#3a1218"/>'}});
    s+='<path d="M0 138H480V176H0Z" fill="#2b2430"/><path d="M0 138H480V145H0Z" fill="#8f8a96"/>';
    /* lights over the street */
    const L=(x1,y1,x2,y2,d)=>{let b='';for(let i=1;i<9;i++){const t=i/9,x=x1+(x2-x1)*t,y=y1+(y2-y1)*t+d*4*t*(1-t);b+='<circle class="ts-eye" style="--d:'+n1(r()*5)+'s" cx="'+n1(x)+'" cy="'+n1(y+5)+'" r="4.6" fill="'+['#ffd23f','#ff6b57','#7ee0d2','#fff6dc'][i%4]+'"/>'}return '<path d="M'+x1+' '+y1+'Q'+(x1+x2)/2+' '+((y1+y2)/2+d*2)+' '+x2+' '+y2+'" fill="none" stroke="#1a0b10" stroke-width="2.4"/>'+b};
    s+=L(-6,20,244,16,13)+L(236,16,488,24,13);
    const O='stroke="#1a0b10" stroke-width="3.2" stroke-linejoin="round"',pip=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="3.1" fill="#1a0b10"/>';
    s+='<g transform="translate(26 106) rotate(-16)"><rect width="34" height="64" rx="6" fill="#fff6dc" '+O+'/><path d="M4 32H30" stroke="#1a0b10" stroke-width="2.6"/>'+pip(10,10)+pip(24,22)+pip(17,16)+pip(10,42)+pip(24,42)+pip(10,54)+pip(24,54)+'</g>'
      +'<g transform="translate(92 121)"><g transform="rotate(-20)"><rect width="32" height="46" rx="5" fill="#fff" '+O+'/><circle cx="16" cy="23" r="9.500" fill="#2b62c4"/></g><g transform="translate(18 -8) rotate(4)"><rect width="32" height="46" rx="5" fill="#fff" '+O+'/><circle cx="16" cy="23" r="9.500" fill="#d8362a"/></g><g transform="translate(40 -6) rotate(26)"><rect width="32" height="46" rx="5" fill="#fff" '+O+'/><circle cx="16" cy="23" r="9.500" fill="#e9b90c"/></g></g>'
      +'<g transform="translate(200 128)"><path d="M0 14H76L64 38H12Z" fill="#6f7f8c" '+O+'/><path d="M20 14V4H44V14M34 4V-8" fill="#93a3ae" '+O+'/><path d="M52 10H70" stroke="#1a0b10" stroke-width="5"/></g>'
      +[[294,143,'#d8362a'],[316,143,'#2fbf5b'],[305,124,'#e9b90c'],[327,124,'#d8362a']].map(([x,y,c])=>'<path d="M'+x+' '+y+'l11-6.500 11 6.500v13l-11 6.500-11-6.500Z" fill="'+c+'" '+O+'/>').join('')
      +['#7a4fb0','#ef7f1a','#2aa59a','#e2472f'].map((c,i)=>'<g transform="translate('+(362+i*27)+' '+(109+(i%2)*4)+') rotate('+[-5,3,-3,6][i]+')"><rect x="0" y="14" width="21" height="44" rx="4" fill="'+c+'" '+O+'/><path d="M3 14Q4 6 10.500 6T18 14Z" fill="#d9d3c2" '+O+'/><rect x="7.500" y="0" width="6" height="7" fill="#fff6dc" '+O+'/><path d="M0 28H21" stroke="#fff6dc" stroke-width="5"/></g>').join('');
    return s}},
  /* Boost Ball: a rooftop pitch at night, one car already in the air */
  'CV-014':{ink:'#f6ffe2',mid:'#b9f23f',low:'#4d9a24',edge:'#150a2c',dust:'#8b5cf6',draw(r){
    let s='<rect width="480" height="176" fill="#241148"/><path d="M0 96Q120 40 240 62T480 40V176H0Z" fill="#3d1d74"/><path d="M0 118Q140 74 270 92T480 80V176H0Z" fill="#6a34b8"/><circle cx="70" cy="30" r="15" fill="#efe2ff"/>';
    for(let i=0;i<26;i++)s+='<circle cx="'+n1(r()*480)+'" cy="'+n1(r()*54)+'" r="'+n1(.8+r())+'" fill="#efe2ff"/>';
    let x=-6;while(x<486){const w=20+r()*26,h=34+r()*62,y=132-h;s+='<rect x="'+n1(x)+'" y="'+n1(y)+'" width="'+n1(w)+'" height="'+n1(h+4)+'" fill="#160a30"/>';for(let a=x+4;a<x+w-5;a+=7)for(let b=y+5;b<128;b+=9)if(r()<.4)s+='<rect x="'+n1(a)+'" y="'+n1(b)+'" width="3.500" height="5" fill="'+(r()<.7?'#ffd98a':'#b9f23f')+'"/>';x+=w+2}
    s+='<path d="M0 130H480V176H0Z" fill="#1d1a2b"/><path d="M0 130H480V135H0Z" fill="#b9f23f"/><path d="M-20 176Q90 142 240 142T500 176" fill="none" stroke="#fff" stroke-width="3" opacity=".55"/><path d="M240 142V176" stroke="#fff" stroke-width="3" opacity=".55"/>';
    /* floodlights */
    s+='<path d="M20 8 150 140H60Z" fill="#fff6d8" opacity=".13"/><path d="M462 8 420 140H320Z" fill="#fff6d8" opacity=".13"/>'+[[8,2],[448,2]].map(([a,b])=>'<rect x="'+a+'" y="'+b+'" width="26" height="13" rx="2" fill="#150a2c"/><path d="M'+(a+4)+' '+(b+4)+'h18M'+(a+4)+' '+(b+9)+'h18" stroke="#fff6d8" stroke-width="3" stroke-dasharray="4 3"/>').join('');
    /* the goal */
    s+='<path d="M4 172V104H78V172" fill="none" stroke="#8b5cf6" stroke-width="6"/><path d="M12 172V112H70V172" fill="#8b5cf6" opacity=".34"/><path d="M12 124H70M12 138H70M12 152H70M26 112V172M41 112V172M56 112V172" stroke="#efe2ff" stroke-width="1.300" opacity=".6"/>';
    /* the ball and the streak behind it */
    s+='<path d="M344 176Q250 168 158 146L154 158Q250 184 344 190Z" fill="#b9f23f" opacity=".5"/><g transform="translate(142 148) rotate(-12)"><circle r="21" fill="#fff" stroke="#150a2c" stroke-width="3.500"/><path d="M0-8 7.600-2.500 4.700 6.500H-4.700L-7.600-2.500Z" fill="#150a2c"/><path d="M0-8V-20M7.600-2.500 19-6.500M4.700 6.500 11.500 17M-4.700 6.500-11.500 17M-7.600-2.500-19-6.500" stroke="#150a2c" stroke-width="2.600"/><path d="M-7-19.500Q0-15 7-19.500L4-21H-4ZM20-3Q15 1 16.500 9.500L20.500 5ZM-20-3Q-15 1-16.500 9.500L-20.500 5Z" fill="#150a2c"/></g>';
    /* the car */
    s+='<g transform="translate(330 138) rotate(-15)"><path class="ts-eye" style="--d:.6s" d="M116 10 176 2 152 14 186 20 150 24 118 22Z" fill="#ff8f3a"/><path d="M114 12 148 9 136 15 154 19 116 21Z" fill="#fff0b8"/><path d="M0 24 6 13 34 8 54-7 88-7 104 6 120 9 122 25Z" fill="#b9f23f" stroke="#150a2c" stroke-width="3.500" stroke-linejoin="round"/><path d="M40 8 56-3H70V8ZM75-3H86L97 8H75Z" fill="#150a2c"/><path d="M100 6 104-13 128-15" fill="none" stroke="#150a2c" stroke-width="5" stroke-linejoin="round"/><path d="M4 17 40 13" stroke="#fff" stroke-width="3" opacity=".8"/><circle cx="26" cy="25" r="11" fill="#150a2c"/><circle cx="26" cy="25" r="4.500" fill="#efe2ff"/><circle cx="98" cy="25" r="11" fill="#150a2c"/><circle cx="98" cy="25" r="4.500" fill="#efe2ff"/></g>';
    return s}},
  /* Build a Player: hoops on one end of the car, football on the other */
  'CV-018':{ink:'#ffffff',mid:'#ffc06a',low:'#ee6420',edge:'#0a1a45',dust:'#69a0ff',two:1,draw(r){
    let s='<rect width="480" height="176" fill="#1d56d8"/>';for(let i=0;i<18;i++){const a=i*20*Math.PI/180,b=(i*20+10)*Math.PI/180;s+='<path d="M240 96L'+n1(240+420*Math.cos(a))+' '+n1(96+420*Math.sin(a))+' '+n1(240+420*Math.cos(b))+' '+n1(96+420*Math.sin(b))+'Z" fill="#2f73f2"/>'}
    /* the crowd */
    for(let j=0;j<3;j++)for(let i=0;i<42;i++)s+='<circle cx="'+n1(i*12-4+(j%2)*6)+'" cy="'+n1(110+j*9)+'" r="6.500" fill="'+['#0f2f86','#143b9f','#0c2670','#ffb65c','#e8e2d0'][Math.floor(r()*r()*4.990)]+'"/>';
    /* half hardwood, half grass */
    s+='<path d="M0 134H480V176H0Z" fill="#d98a3d"/>'+[0,1,2,3,4,5,6,7,8,9].map(i=>'<path d="M'+(196+i*30)+' 134L'+(150+i*38)+' 176" stroke="#b96f2a" stroke-width="2"/>').join('')+'<path d="M0 134H214L176 176H0Z" fill="#2f8f3f"/>'+[0,1,2,3,4].map(i=>'<path d="M'+(20+i*44)+' 134L'+(-14+i*44)+' 176" stroke="#eaf6e2" stroke-width="3"/>').join('')+'<path d="M214 134 176 176" stroke="#0a1a45" stroke-width="5"/><path d="M0 134H480" stroke="#0a1a45" stroke-width="4"/><path d="M330 176Q352 146 430 146T520 170" fill="none" stroke="#fff" stroke-width="3.500"/>';
    const O='stroke="#0a1a45" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round"';
    /* the posts */
    s+='<path d="M34 134V84M10 84H58M10 84V6M58 84V6" fill="none" stroke="#0a1a45" stroke-width="10" stroke-linecap="round"/><path d="M34 134V84M10 84H58M10 84V6M58 84V6" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/>';
    /* the football */
    s+='<path d="M8 170Q36 156 72 157" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7" stroke-dasharray="14 8"/><g transform="translate(112 150) rotate(-20)"><path d="M-32 0Q-16-20 0-20T32 0Q16 20 0 20T-32 0Z" fill="#8a4522" '+O+'/><path d="M-21-11Q-17 0-21 11M21-11Q17 0 21 11" fill="none" stroke="#fff" stroke-width="4"/><path d="M-10-5H10M-6-9V-1M0-9V-1M6-9V-1" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/></g>';
    /* the hoop, and the ball on its way in */
    s+='<path d="M458 176V70" stroke="#0a1a45" stroke-width="11"/><rect x="398" y="8" width="74" height="54" rx="4" fill="#f3f7ff" '+O+'/><rect x="420" y="26" width="30" height="24" fill="none" stroke="#ee6420" stroke-width="4"/><path d="M404 62H452" stroke="#0a1a45" stroke-width="9" stroke-linecap="round"/><path d="M404 62H452" stroke="#ee6420" stroke-width="5" stroke-linecap="round"/><path d="M406 66 414 98H442L450 66M417 66 424 98M428 66V98M439 66 432 98M410 80H446M413 90H443" fill="none" stroke="#fff" stroke-width="2.600"/>';
    s+='<path d="M262 168Q296 132 330 140" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7" stroke-dasharray="14 8"/><g transform="translate(352 151) rotate(18)"><circle r="21" fill="#ee7a28" '+O+'/><path d="M-21 0H21M0-21V21M-14.500-15Q-4 0-14.500 15M14.500-15Q4 0 14.500 15" fill="none" stroke="#0a1a45" stroke-width="2.800"/></g>';
    return s}},
  /* Brackwater: the sea is out, a ship is stuck on the sand, and something with a lot of teeth is coming back with the tide */
  'CV-019':{ink:'#fff3d0',mid:'#ffc98a',low:'#d8452e',edge:'#0a1a24',dust:'#49b8c9',draw(r){
    const O='stroke="#0a1a24" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"';
    let s='<rect width="480" height="176" fill="#5b3a52"/><path d="M0 40Q120 22 240 40T480 34V176H0Z" fill="#8a4a50"/><path d="M0 74Q120 58 240 72T480 66V176H0Z" fill="#d07a55"/><circle cx="238" cy="96" r="34" fill="#ffd9a0"/>';
    /* the town on the hill */
    s+='<path d="M296 112 330 92 392 88 480 96V130H296Z" fill="#2c2438"/>'+[[318,76,15],[338,66,17],[362,58,14],[382,70,18],[406,62,16],[430,72,17],[454,66,18]].map(([x,y,w],k)=>'<path d="M'+x+' '+y+'l'+w/2+'-12 '+w/2+' 12V104H'+x+'Z" fill="'+['#3a2f48','#2c2438'][k%2]+'"/><rect x="'+(x+w/2-2.500)+'" y="'+(y+7)+'" width="5" height="6" fill="#ffd36b"/>').join('');
    /* the wall of water coming back, with rain in front of it */
    s+='<path d="M0 104Q60 92 120 104T240 108 360 104 480 110V140H0Z" fill="#1c6f86"/><path d="M0 104Q60 92 120 104T240 108 360 104 480 110" fill="none" stroke="#c9f4f2" stroke-width="4"/>';
    for(let i=0;i<34;i++){const x=r()*480,y=r()*90;s+='<path d="M'+n1(x)+' '+n1(y)+'l-3 11" stroke="#ffe9cf" stroke-width="1.300" opacity=".45"/>'}
    /* the crab */
    s+='<g '+O+'><path d="M20 122Q-6 90 22 62L10 46 34 52 40 34 48 58 40 72Q30 92 48 112Z" fill="#a8302c"/><path d="M180 122Q206 90 178 62L190 46 166 52 160 34 152 58 160 72Q170 92 152 112Z" fill="#a8302c"/><path d="M34 138Q38 84 100 82T166 138Z" fill="#7d1f26"/><path d="M74 84 68 58M126 84 132 58" fill="none"/></g>'
      +[[68,54],[132,54]].map(([x,y],k)=>'<g class="ts-eye" style="--d:'+(1+k*.1)+'s"><rect x="'+(x-9)+'" y="'+(y-8)+'" width="18" height="15" rx="3" fill="#1a0f16"/><rect x="'+(x-6)+'" y="'+(y-5)+'" width="12" height="9" fill="#d6f23f"/></g>').join('')
      +'<path d="M54 108H146L138 130H62Z" fill="#14080d"/><path d="'+[0,1,2,3,4,5,6].map(i=>'M'+(56+i*12.600)+' 108l5.500 11 5.500-11Z').join('')+'" fill="#f3e6d0"/><path d="'+[0,1,2,3,4,5].map(i=>'M'+(66+i*11.600)+' 130l5-9 5 9Z').join('')+'" fill="#f3e6d0"/>';
    /* the sea floor, and what it left behind */
    s+='<path d="M0 136Q90 126 200 136T480 132V176H0Z" fill="#c79a66"/><path d="M0 152Q120 142 260 152T480 148V176H0Z" fill="#a87b4c"/>'+[[36,160],[196,164],[250,146],[448,162]].map(([x,y])=>'<ellipse cx="'+x+'" cy="'+y+'" rx="17" ry="3.500" fill="#5fc3cf"/>').join('');
    /* the ship, on its side */
    s+='<g transform="translate(352 142) rotate(9)" '+O+'><path d="M-70 0H70L54 28H-48Z" fill="#5a3420"/><path d="M-66 8H64" stroke="#e0a83c" stroke-width="4"/><path d="M-22 0V-84M30 0V-70" stroke-width="5"/><path d="M-22-80Q8-62 2-26L-22-22ZM-24-78Q-54-56-50-22L-24-22Z" fill="#c8322c"/><path d="M30-66Q56-50 50-20L30-18Z" fill="#a82622"/><path d="M-22-84 -4-90-22-96Z" fill="#14080d"/></g>';
    return s}},
  /* Lights Out: the shop lights just blew, and two jars of glow paint are still shooting */
  'CV-020':{ink:'#fffbe0',mid:'#ffe14a',low:'#ff7a1f',edge:'#0a0d22',dust:'#7fe3c4',draw(r){
    const I='#0a0d22',O='stroke="'+I+'" stroke-width="3.400" stroke-linejoin="round" stroke-linecap="round"';
    let s='<rect width="480" height="176" fill="#141b45"/>';
    /* a pegboard with tools hanging on it, too dark to use */
    for(let j=0;j<8;j++)for(let i=0;i<27;i++)s+='<circle cx="'+(8+i*18)+'" cy="'+(8+j*17)+'" r="1.700" fill="#0c1130"/>';
    s+='<g fill="#0c1130"><path d="M112 14h9v44h-9ZM100 6h33l5 12h-43Z"/><path d="M172 8q11-7 20 2l-7 6 4 8-4 38q-6 5-12 0l-4-38q-6-9 3-16Z"/><path d="M286 6 340 16 338 22 290 34Q280 20 286 6Z"/><path d="M360 6h8v26l5 6v26h-18V38l5-6Z"/></g>';
    /* the lamps, both dead */
    [[60,-9],[420,8]].forEach(([x,a],k)=>{s+='<g transform="translate('+x+' -4) rotate('+a+')"><path d="M0 0V13" stroke="#05071a" stroke-width="4"/><path d="M-9 12H9L25 29H-25Z" fill="#2c3a80" '+O+'/></g>'+'<g class="ts-eye" style="--d:'+(k?2.6:.4)+'s" transform="translate('+(x-a*.45)+' 30)"><path d="M0 0-9 10-3 10-11 22M3 1 9 9 4 11 14 21M0 3 1 16" fill="none" stroke="#fff3a6" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></g>'});
    /* the light the paint gives off */
    [[58,112,'#ff6a1f'],[424,112,'#46e6b4'],[244,158,'#ff5aa8']].forEach(([x,y,c],k)=>{[96,70,46].forEach((q,j)=>{const m=k===2?.62:1;s+='<circle cx="'+x+'" cy="'+y+'" r="'+n1(q*m)+'" fill="'+c+'" opacity="'+(.13+j*.05)+'"/>'})});
    /* the bench */
    s+='<path d="M0 150H480V176H0Z" fill="#3a2540"/><path d="M0 150H480V156H0Z" fill="#6d4660"/><path d="M0 165H190M214 169H480" stroke="#291830" stroke-width="2.200"/>';
    const spl=(x,y,w,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+n1(w*.2)+'" fill="'+c+'"/><circle cx="'+n1(x+w*1.25)+'" cy="'+(y+2)+'" r="2.400" fill="'+c+'"/><circle cx="'+n1(x-w*1.2)+'" cy="'+(y-1)+'" r="1.800" fill="'+c+'"/>';
    s+=spl(132,162,20,'#46e6b4')+spl(322,167,24,'#ff8a3a')+spl(188,171,12,'#ff8a3a')+spl(372,159,11,'#ff5aa8');
    /* paint in the air */
    [[118,136,150,132,'#ff8a3a',6],[168,141,196,139,'#ff8a3a',5],[362,137,334,132,'#46e6b4',6],[316,145,292,143,'#46e6b4',5]].forEach(([a,b,c,d,k,w])=>s+='<path d="M'+a+' '+b+'L'+c+' '+d+'" stroke="'+k+'" stroke-width="'+w+'" stroke-linecap="round" opacity=".55"/><circle cx="'+c+'" cy="'+d+'" r="'+(w+.500)+'" fill="'+k+'"/><circle cx="'+(c-1.500)+'" cy="'+(d-2)+'" r="1.800" fill="#fff"/>');
    /* a jar: glass, the paint in it, a face, a lid, gloves and kicks */
    const jar=(x,y,k,f,c,hi,lv,lid,gun)=>{const t=-98+(1-lv)*76;return '<g transform="translate('+x+' '+y+') scale('+n1(k*f*100)/100+' '+k+')"><path d="M-15-14-19-3M15-14 17-3" stroke="'+I+'" stroke-width="8" stroke-linecap="round"/><path d="M-31 2Q-31-8-20-8H-9V2ZM6 2V-8H18Q29-8 29 2Z" fill="#f6f0e4" '+O+'/>'
      +'<path d="M-24-12Q-37-12-37-28V-86Q-37-101-23-106L-20-114H20L23-106Q37-101 37-86V-28Q37-12 24-12Z" fill="#26346f"/><path d="M-24-12Q-37-12-37-28V'+t+'Q-18 '+(t-7)+' 0 '+t+'T37 '+t+'V-28Q37-12 24-12Z" fill="'+c+'"/><path d="M-37 '+t+'Q-18 '+(t-7)+' 0 '+t+'T37 '+t+'" fill="none" stroke="'+hi+'" stroke-width="4"/>'
      +'<circle cx="-19" cy="-27" r="3.500" fill="'+hi+'"/><circle cx="-25" cy="-40" r="2.200" fill="'+hi+'"/><circle cx="24" cy="-24" r="2.600" fill="'+hi+'"/><path d="M-29-86V-52" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>'
      +'<path d="M-24-12Q-37-12-37-28V-86Q-37-101-23-106L-20-114H20L23-106Q37-101 37-86V-28Q37-12 24-12Z" fill="none" '+O+'/><rect x="-26" y="-126" width="52" height="15" rx="4" fill="'+lid+'" '+O+'/><path d="M-15-125V-112M-4-125V-112M7-125V-112M18-125V-112" stroke="'+I+'" stroke-width="2" opacity=".6"/>'
      +'<ellipse cx="-1" cy="-66" rx="9" ry="11.500" fill="#fff" '+O+'/><ellipse cx="20" cy="-66" rx="8.500" ry="11.500" fill="#fff" '+O+'/><circle cx="4" cy="-65" r="4.600" fill="'+I+'"/><circle cx="24" cy="-65" r="4.600" fill="'+I+'"/><path d="M-12-82 6-76M30-83 15-77" '+O+' fill="none"/><path d="M1-46Q11-39 22-47" fill="none" '+O+'/>'
      +(gun?'<g transform="translate(30 -36)"><path d="M-6-9H34V7H-6Z" fill="'+gun+'" '+O+'/><path d="M34-5H58V3H34Z" fill="#c3c9ce" '+O+'/><path d="M56-8H64V6H56Z" fill="'+I+'"/><path d="M2 7H13L10 22H0ZM22 7H31V17H23Z" fill="#23201d" '+O+'/><path d="M-1-3H26" stroke="#fff" stroke-width="2.500" opacity=".6"/><circle cx="6" cy="10" r="8" fill="#f6f0e4" '+O+'/><circle cx="29" cy="11" r="7.500" fill="#f6f0e4" '+O+'/></g>':'<circle cx="40" cy="-52" r="8" fill="#f6f0e4" '+O+'/><circle cx="-41" cy="-48" r="8" fill="#f6f0e4" '+O+'/>')+'</g>'};
    s+=jar(238,170,.36,1,'#ff5aa8','#ffc4e0',.8,'#ffcc2b','')+jar(56,170,1.02,1,'#ff6a1f','#ffd08a',.92,'#c3c9ce','#ffcc2b')+jar(424,170,1.02,-1,'#2fd8a4','#c6ffe9',.66,'#d8321a','#1f66d1');
    return s}},
  /* Rattlecan: spray cans jumping roof to roof on their own paint, racing to tag the wall */
  'CV-021':{ink:'#ffffff',mid:'#8be4f2',low:'#1f86a6',edge:'#1d2016',dust:'#f06a9e',draw(r){
    const I='#1d2016',O='stroke="'+I+'" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
    let s='<rect width="480" height="176" fill="#e8925a"/><path d="M0 34Q240 20 480 34V176H0Z" fill="#efb070"/><path d="M0 74Q240 60 480 74V176H0Z" fill="#f7d596"/><circle cx="246" cy="42" r="30" fill="#fff0c4"/>';
    /* the skyline, two rows of it */
    const row=(c,lo,hi,seed)=>{let x=-8,o='';while(x<488){const w=24+r()*34,h=lo+r()*(hi-lo);o+='<rect x="'+n1(x)+'" y="'+n1(176-h)+'" width="'+n1(w+1)+'" height="'+n1(h)+'" fill="'+c+'"/>';x+=w}return o};
    const tower=(x,y,k,c)=>'<g transform="translate('+x+' '+y+') scale('+k+')" fill="'+c+'"><path d="M-17 0-13-28H13L17 0H12L10-18H-10L-12 0ZM-18-28V-58H18V-28ZM-22-58 0-76 22-58Z"/></g>';
    s+=row('#d08a58',84,122)+tower(134,62,.9,'#d08a58')+tower(352,58,.8,'#d08a58')+row('#a8623f',52,86)+tower(206,98,.7,'#a8623f');
    /* the roofs you land on */
    const roof=(x,y,w)=>'<path d="M'+x+' '+y+'h'+w+'V190h-'+w+'Z" fill="#7a4c36" '+O+'/>'+Array.from({length:Math.floor(w/22)},(_,i)=>'<rect x="'+n1(x+9+i*22)+'" y="'+(y+18)+'" width="11" height="13" fill="'+(r()<.45?'#ffcf4a':'#4e2d22')+'"/>').join('')+'<path d="M'+(x-5)+' '+(y-2)+'h'+(w+10)+'v11h-'+(w+10)+'Z" fill="#f4ecd8" '+O+'/>';
    s+=roof(-20,158,70)+roof(120,166,150)+roof(376,154,130);
    /* the billboard over the last roof, already getting tagged */
    s+='<path d="M356 40V160M450 40V160" stroke="'+I+'" stroke-width="7"/><rect x="334" y="-14" width="140" height="58" fill="#e9dfc6" '+O+'/><path d="M352 6 372 32 388 2 406 32" fill="none" stroke="#f06a9e" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M372 32V44M406 32V41" stroke="#f06a9e" stroke-width="4" stroke-linecap="round"/>';
    /* paint coming out the back */
    const jet=(d,c,w)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" opacity=".5"/><path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+n1(w*.55)+'" stroke-linecap="round"/>';
    const spat=(x,y,c)=>[[0,0,5],[-13,5,3.4],[-8,-10,2.8],[9,9,2.6],[-21,-4,2]].map(([a,b,q])=>'<circle cx="'+(x+a)+'" cy="'+(y+b)+'" r="'+q+'" fill="'+c+'"/>').join('');
    s+=jet('M176 150Q142 168 104 156','#3fb8d4',15)+spat(92,160,'#3fb8d4')+jet('M398 124Q366 150 322 146','#f06a9e',17)+spat(306,150,'#f06a9e');
    s+='<path d="M6 157h40v8q-3 9-8 0h-7q-2 13-8 0h-6q-4 7-8 0Z" fill="#ff7a3d"/><path d="M136 165h34v6q-4 9-8 0h-9q-3 6-8 0Z" fill="#3fb8d4"/>';
    /* a can: feet, hands, dome, cap, body, face */
    const can=(x,y,k,a,c,d,f,hand,extra)=>'<g transform="translate('+x+' '+y+') rotate('+a+') scale('+k+')"><path d="M-8-6-12 3M8-6 13 1" '+O+' fill="none"/><path d="M-20 0h15v7h-15ZM6-2h15v7H6Z" fill="'+I+'"/><path d="M-17-32Q-30-32-28 '+hand[0]+'M17-32Q30-32 28 '+hand[1]+'" fill="none" '+O+'/><circle cx="-28" cy="'+hand[0]+'" r="5.500" fill="'+c+'" '+O+'/><circle cx="28" cy="'+hand[1]+'" r="5.500" fill="'+c+'" '+O+'/>'
      +'<path d="M-15-53Q-12-66 0-66T15-53Z" fill="#d9d2be" '+O+'/><rect x="-7" y="-78" width="14" height="13" rx="3" fill="'+d+'" '+O+'/><rect x="-19" y="-55" width="38" height="50" rx="7" fill="'+c+'"/><path d="M9-55h3q7 0 7 7v36q0 7-7 7H9Z" fill="'+d+'"/><path d="M-13-50V-22" stroke="#fff" stroke-width="4.500" opacity=".5"/><path d="M-19-17H19V-9H-19Z" fill="'+I+'"/><path d="M-17-15H8V-11H-17Z" fill="#f4ecd8"/><rect x="-19" y="-55" width="38" height="50" rx="7" fill="none" '+O+'/>'
      +[-7.5,7.5].map(m=>'<ellipse cx="'+(m+f*4)+'" cy="-37" rx="7" ry="8.500" fill="#fff" stroke="'+I+'" stroke-width="2.600"/><circle cx="'+(m+f*6.5)+'" cy="-37" r="3.700" fill="'+I+'"/>').join('')+'<path d="M'+(f*4-5)+'-26a5 5 0 0 0 10 0Z" fill="#5a1f22" stroke="'+I+'" stroke-width="2.600" stroke-linejoin="round"/>'+(extra||'')+'</g>';
    s+=can(192,158,.76,24,'#3fb8d4','#1f7f9c',1,[-16,-54],'<path d="M-22-46A22 22 0 0 1 22-46" fill="none" stroke="'+I+'" stroke-width="5"/><rect x="-27" y="-48" width="10" height="17" rx="4" fill="#ffcf4a" stroke="'+I+'" stroke-width="3"/><rect x="17" y="-48" width="10" height="17" rx="4" fill="#ffcf4a" stroke="'+I+'" stroke-width="3"/>')
      +can(36,154,1.42,-5,'#ff7a3d','#c44d1c',1,[-14,-30],'<path d="M-20-54H20V-46H-20Z" fill="#f4ecd8" stroke="'+I+'" stroke-width="3"/><path d="M-19-50-36-58-33-44Z" fill="#f4ecd8" stroke="'+I+'" stroke-width="3" stroke-linejoin="round"/>')
      +can(436,140,1.42,13,'#f06a9e','#b53a6d',-1,[-58,-18],'');
    return s}},
  /* The Lagoon: wave after wave closing in on one lantern buoy */
  'CV-002':{sky:['#0b2a3a','#17606a','#e9b15a'],ink:'#f7efd9',mid:'#f2b43c',low:'#c4472c',edge:'#071a26',draw(r){
    let s='<rect width="480" height="176" fill="#123f4e"/><path d="M0 0H480V70L400 58 330 74 240 60 150 76 70 58 0 72Z" fill="#0b2a3a"/><circle cx="240" cy="72" r="60" fill="#f2b43c"/><circle cx="240" cy="72" r="60" fill="none" stroke="#f7dc9a" stroke-width="5"/><path d="M184 92h112M196 108h88M214 122h52" stroke="#123f4e" stroke-width="6"/>';
    const row=(y,h,c,f,step,off,dir)=>{let d='M'+(-60)+' 190';const cr=[];for(let x=-60+off;x<560;x+=step){const mid=Math.abs(x+step/2-240)/240,H=h*(.35+.85*Math.min(1,mid)),w=step;const L=x+step/2<240?1:-1;
        d+=L>0?' L'+n1(x)+' '+n1(y)+' C'+n1(x+w*.2)+' '+n1(y-H*.5)+' '+n1(x+w*.42)+' '+n1(y-H)+' '+n1(x+w*.74)+' '+n1(y-H)+' C'+n1(x+w*1.02)+' '+n1(y-H)+' '+n1(x+w*1.1)+' '+n1(y-H*.6)+' '+n1(x+w*.92)+' '+n1(y-H*.44)+' C'+n1(x+w*.8)+' '+n1(y-H*.6)+' '+n1(x+w*.62)+' '+n1(y-H*.4)+' '+n1(x+w)+' '+n1(y)
          :' L'+n1(x)+' '+n1(y)+' C'+n1(x+w*.38)+' '+n1(y-H*.4)+' '+n1(x+w*.2)+' '+n1(y-H*.6)+' '+n1(x+w*.08)+' '+n1(y-H*.44)+' C'+n1(x-w*.1)+' '+n1(y-H*.6)+' '+n1(x-w*.02)+' '+n1(y-H)+' '+n1(x+w*.26)+' '+n1(y-H)+' C'+n1(x+w*.58)+' '+n1(y-H)+' '+n1(x+w*.8)+' '+n1(y-H*.5)+' '+n1(x+w)+' '+n1(y);
        cr.push([x,H,L])}
      return '<path d="'+d+' L560 190Z" fill="'+c+'"/>'+cr.map(([x,H,L])=>{const w=step;return L>0?'<path d="M'+n1(x+w*.3)+' '+n1(y-H*.62)+'C'+n1(x+w*.45)+' '+n1(y-H*.98)+' '+n1(x+w*.95)+' '+n1(y-H*1.06)+' '+n1(x+w*.95)+' '+n1(y-H*.5)+'" fill="none" stroke="'+f+'" stroke-width="5" stroke-linecap="round"/>':'<path d="M'+n1(x+w*.7)+' '+n1(y-H*.62)+'C'+n1(x+w*.55)+' '+n1(y-H*.98)+' '+n1(x+w*.05)+' '+n1(y-H*1.06)+' '+n1(x+w*.05)+' '+n1(y-H*.5)+'" fill="none" stroke="'+f+'" stroke-width="5" stroke-linecap="round"/>'}).join('')};
    s+=row(122,104,'#17606a','#8fd0c2',104,0)+row(150,92,'#1f8580','#c9ece0',92,28)+row(182,84,'#0f4a58','#e9f7ee',112,-30);
    /* what's in the waves */
    [[52,64],[106,96],[24,120],[428,60],[372,98],[456,122],[150,134],[330,134]].forEach(([x,y],i)=>{const k=i<2||i===3?1.25:.95;s+='<g class="ts-eye" style="--d:'+n1(r()*5)+'s" transform="translate('+x+' '+y+') scale('+k+')"><path d="M-13-2Q-7-9 0-1Q-7 4-13-2ZM13-2Q7-9 0-1Q7 4 13-2Z" transform="translate(0 0)" fill="#ffd65c" stroke="#071a26" stroke-width="2"/><circle cx="-7" cy="-2" r="1.7" fill="#071a26"/><circle cx="7" cy="-2" r="1.7" fill="#071a26"/></g>'});
    return s}},
  /* First Light: canyon country a minute after sunrise, all flat angles */
  'CV-003':{ink:'#fff3d6',mid:'#f08a34',low:'#7a2f52',edge:'#25142f',dust:'#8c3558',draw(){
    return '<rect width="480" height="176" fill="#3a2250"/><path d="M0 26 120 10 260 30 400 8 480 22V176H0Z" fill="#7a2f52"/><path d="M0 58 90 44 220 62 360 40 480 56V176H0Z" fill="#c4473c"/><path d="M0 86 140 72 250 88 380 70 480 84V176H0Z" fill="#f08a34"/><path d="M0 108 120 98 300 110 480 98V176H0Z" fill="#ffcb63"/>'
      +'<g class="ts-sun"><path d="M240 40 268 48 290 68 298 96 290 124 268 144 240 152 212 144 190 124 182 96 190 68 212 48Z" fill="#fff0b8"/><path d="M240 56 262 62 276 78 282 96 276 114 262 130 240 136 218 130 204 114 198 96 204 78 218 62Z" fill="#ffffff" opacity=".7"/></g>'
      +'<path d="M0 118 22 116 30 78 86 74 96 112 128 116 138 132 176 134 480 134V176H0Z" fill="#a8364a"/><path d="M30 78 58 76 62 116 22 116Z" fill="#cf5148"/><path d="M330 134 344 92 352 90 356 62 398 58 404 88 414 92 430 134Z" fill="#a8364a"/><path d="M356 62 378 60 376 134H338L344 92 352 90Z" fill="#cf5148"/>'
      +'<path d="M440 134 446 104 480 100V134Z" fill="#a8364a"/><path d="M0 142 70 130 150 146 240 132 330 146 420 130 480 140V176H0Z" fill="#5b2350"/><path d="M70 130 150 146 110 176H40Z" fill="#743062"/><path d="M240 132 330 146 290 176H214Z" fill="#743062"/><path d="M420 130 480 140V176H396Z" fill="#743062"/>'
      +[[20,70],[48,52],[150,48],[312,50],[446,66],[470,48],[128,34]].map(([x,h])=>'<path d="M'+x+' '+(172-h)+'l'+n1(h*.24)+' '+n1(h*.42)+'h-'+n1(h*.1)+'l'+n1(h*.2)+' '+n1(h*.36)+'h-'+n1(h*.68)+'l'+n1(h*.2)+'-'+n1(h*.36)+'h-'+n1(h*.1)+'Z" fill="#25142f"/>').join('')
      +'<path d="M0 162 120 154 260 164 400 154 480 162V176H0Z" fill="#25142f"/><path d="M206 162 234 130 262 162Z" fill="#ffcb63"/><path d="M234 130 262 162H242Z" fill="#f08a34"/><path d="M228 162 234 142 240 162Z" fill="#7a2f52"/>'}},
  /* Something Lives in the Woods: one torch, and whatever the torch isn't on */
  'CV-004':{ink:'#eef6da',mid:'#8fbf5a',low:'#23614a',edge:'#06110f',draw(r){
    let s='<rect width="480" height="176" fill="#0e2b2a"/><path d="M0 0H480V92Q360 70 240 92T0 84Z" fill="#17453f"/><circle cx="396" cy="34" r="19" fill="#e8efc2"/><circle cx="404" cy="29" r="17" fill="#17453f"/>';
    const eyes=(x,y,k,c)=>'<g class="ts-eye" style="--d:'+n1(r()*6)+'s" transform="translate('+x+' '+y+') scale('+k+')"><path d="M-15-5Q-8-7-3 2-10 7-15-5ZM15-5Q8-7 3 2 10 7 15-5Z" fill="'+c+'"/><circle cx="-8.500" cy="-.5" r="1.900" fill="#06110f"/><circle cx="8.500" cy="-.5" r="1.900" fill="#06110f"/></g>';
    const trunk=(x,w,c,k)=>'<path d="M'+x+' -4H'+(x+w)+'L'+n1(x+w*.92)+' 80 '+n1(x+w*1.35)+' 180H'+n1(x-w*.35)+'L'+n1(x+w*.08)+' 80Z" fill="'+c+'"/>'+(k?'<path d="M'+n1(x+w*.8)+' 48l'+n1(w*1.5)+'-34 4 7-'+n1(w*1.4)+' 42ZM'+n1(x+w*.2)+' 72l-'+n1(w*1.6)+'-26-3 7 '+n1(w*1.6)+' 32Z" fill="'+c+'"/>':'');
    [[30,13],[84,10],[138,14],[206,11],[262,13],[322,10],[362,14],[430,12]].forEach(([x,w])=>s+=trunk(x,w,'#1d5a4d'));
    s+='<path d="M0 128Q80 108 170 126T330 122 480 130V176H0Z" fill="#1a4d42"/>'+eyes(66,104,1,'#ffd65c')+eyes(104,134,.8,'#f4f0d2')+eyes(196,136,.9,'#ffd65c')+eyes(292,138,.75,'#f4f0d2')+eyes(150,20,.75,'#ffd65c');
    [[4,26,1],[166,22,1],[338,28,1],[452,26,0]].forEach(([x,w,k])=>s+=trunk(x,w,'#0a201e',k));
    s+=eyes(404,122,2.1,'#ff8f3a');
    s+='<path class="ts-torch" d="M52 158 480 60V176H70Z" fill="#f3e08a" opacity=".3"/><path d="M52 158 300 116 330 176H70Z" fill="#f3e08a" opacity=".22"/>';
    s+='<path d="M0 150Q60 138 130 152T290 148 420 156 480 148V176H0Z" fill="#071614"/><g fill="#071614">'+[10,96,142,230,284,372,440].map(x=>'<path d="M'+x+' 156q4-20 14-26-3 14 0 20 8-16 18-18-8 12-8 24Z"/>').join('')+'</g>'
      +'<g transform="translate(38 152)"><circle cx="0" cy="-22" r="6.5" fill="#071614"/><path d="M-7-14h14l3 26H-10Z" fill="#071614"/><path d="M4-10 18-2" stroke="#071614" stroke-width="5" stroke-linecap="round"/><circle cx="20" cy="-1" r="4" fill="#fff6c9"/></g>'
      +[[206,160],[218,164],[356,162]].map(([x,y])=>'<path d="M'+(x-7)+' '+y+'q7-12 14 0Z" fill="#ff8f3a"/><path d="M'+(x-2)+' '+y+'h4v9h-4Z" fill="#eef6da"/>').join('');
    return s}}
};
/* one car, 480 x 232 with its wheels */
function soonCar(g,i){
  const r=seeded('car'+g.code),a=SOON_ART[g.code]||{ink:'#fff3d6',mid:'#e2832f',low:'#7a3a22',edge:'#17120e'},id='ts'+i,two=!!a.two||g.title.split(/\s+/).length>3,win=[[26,64],[190,42],[248,42],[390,64]],door=[118,308];
  const scene=a.draw?a.draw(r):cover(g,true).replace('<svg ','<svg x="0" y="-152" width="480" height="480" ').replace('<img ','<image x="0" y="-152" width="480" height="480" ').replace(' src=',' href=');
  const glass=(x,y,w,h)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="5" fill="#0b0f12" opacity=".42"/><rect class="ts-lit" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="5" fill="#ffd98a"/><path d="M'+(x+w*.55)+' '+(y+3)+'h'+n1(w*.2)+'L'+n1(x+w*.3)+' '+(y+h-3)+'h-'+n1(w*.2)+'Z" fill="#fff" opacity=".16"/><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="5" fill="none" stroke="#c9ccc6" stroke-width="3.5"/>';
  let over='';for(let k=0;k<34;k++)over+='<circle cx="'+n1(8+r()*464)+'" cy="'+n1(30+r()*168)+'" r="'+n1(.7+r()*2.4)+'" fill="'+(r()<.5?a.ink:a.mid)+'" opacity="'+n1(.35+r()*.5)+'"/>';
  return '<svg class="ts-svg" viewBox="0 0 480 236" aria-hidden="true" focusable="false"><defs><clipPath id="'+id+'b"><rect x="5" y="30" width="470" height="170" rx="6"/></clipPath><linearGradient id="'+id+'s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6d8d2"/><stop offset=".5" stop-color="#a9aca6"/><stop offset="1" stop-color="#7c7f79"/></linearGradient></defs>'
    +'<rect x="-6" y="150" width="12" height="34" fill="#0d0c0a"/><rect x="474" y="150" width="12" height="34" fill="#0d0c0a"/><path d="M20 200H460V212H20Z" fill="#191714"/>'+[[44,30],[196,88],[406,30]].map(([x,w])=>'<rect x="'+x+'" y="206" width="'+w+'" height="14" rx="3" fill="#26231e"/>').join('')
    +[70,112,368,410].map(x=>'<circle cx="'+x+'" cy="217" r="14" fill="#0d0c0a"/><circle cx="'+x+'" cy="217" r="9.5" fill="#5d5f59"/><circle cx="'+x+'" cy="217" r="3.4" fill="#17140f"/>').join('')
    +'<path d="M14 14Q16 5 28 5H452Q464 5 466 14Z" fill="#6d706a"/><rect x="2" y="12" width="476" height="192" rx="9" fill="url(#'+id+'s)"/><path d="M4 18H476M4 23.500H476" stroke="#7f827c" stroke-width="1.6"/>'
    +'<g clip-path="url(#'+id+'b)"><g transform="translate(0 28)">'+scene+'</g>'+over+'</g>'
    +win.map(([x,w])=>glass(x,58,w,54)).join('')+door.map(x=>'<rect x="'+x+'" y="40" width="54" height="160" fill="none" stroke="#c9ccc6" stroke-width="3.5"/><path d="M'+(x+27)+' 40V200" stroke="#17140f" stroke-width="2.6"/>'+glass(x+6,56,16,58)+glass(x+32,56,16,58)).join('')
    +'<rect x="5" y="30" width="470" height="170" rx="6" fill="none" stroke="#5d605a" stroke-width="2"/><rect x="200" y="14" width="80" height="17" rx="3" fill="#0c0a08"/><text class="ts-roll" x="240" y="27" text-anchor="middle">'+esc(g.code)+'</text></svg>'
    +'<span class="ts-tag'+(two?' two':'')+'" style="'+(a.up?'margin-top:-'+a.up*.45+'%;':'')+'--pr:'+a.ink+';--pl:'+a.edge+';--pe:'+a.edge+';--ps:'+(a.dust||a.mid)+';--pf0:'+a.ink+';--pf1:'+a.mid+';--pf2:'+a.low+'" aria-hidden="true">'+piece(g.title,!two,id)+'</span>';
}

/* the platform: the sign, the train, and a notice for each car. Wanting a game is a like on its code, so the count is real */
const wantN=c=>GST&&GST.likes&&GST.likes[c]||0,wantOn=c=>GST?(GST.mine||[]).includes(c):PR.gotm.includes('want:'+c);
const wantB=g=>{const on=wantOn(g.code),n=wantN(g.code);return ACCT.user?'<button class="btn sm" type="button" data-want="'+esc(g.code)+'" aria-pressed="'+on+'">'+(on?'You want this':'I want this')+'</button>'+(n?'<small>'+num(n)+(n===1?' player wants':' players want')+' it</small>':''):'<button class="btn sm" type="button" data-gate>Sign in to say you want it</button>'};
function soonPaint(){
  const el=$('#soon');if(!el)return;const L=soonGames();el.hidden=!L.length;if(!L.length)return;
  const k=L.map(g=>g.code).join();
  if(el.dataset.k!==k){el.dataset.k=k;
    el.innerHTML='<div class="ts-in"><div class="ts-band" aria-hidden="true"><i></i><b>C0VE</b><i></i><b>C0VE</b><i></i></div><div class="ts-sign"><h2 id="soonH">Coming soon</h2><p>'+(L.length===1?'1 game on the way':L.length+' games on the way')+'</p></div><div class="ts-view" style="--n:'+L.length+'" tabindex="0" role="group" aria-label="Games on the way"><ul class="ts-train">'
      +L.map((g,i)=>'<li id="g-'+esc(g.code)+'"><div class="ts-car">'+soonCar(g,i)+'</div><div class="ts-note"><h3>'+esc(g.title)+'</h3>'+(g.opens?'<p><b>Opens '+esc(dropDay(g.opens))+'</b></p>':'')+'<p>'+esc(g.text)+'</p>'+(g.trailer?'<button class="btn sm ts-tr" type="button" data-trailer="'+esc(g.code)+'">Watch the trailer</button>':'')+'<div class="ts-w" data-tsw="'+esc(g.code)+'"></div></div></li>').join('')+'</ul></div></div>';
    if(calm()||!('IntersectionObserver' in window))el.classList.add('in');
    else new IntersectionObserver((e,o)=>{if(e.some(x=>x.isIntersecting)){o.disconnect();if(!el.classList.contains('in')){el.classList.add('in');AU.noise(1.5,.1,180)}}},{threshold:.28}).observe(el);
    /* the eyes only blink while the train is on screen */
    if('IntersectionObserver' in window)new IntersectionObserver(e=>el.classList.toggle('on',e[e.length-1].isIntersecting)).observe(el)}
  $$('#soon [data-tsw]').forEach(d=>{const h=wantB(GAMES.find(g=>g.code===d.dataset.tsw));if(d.dataset.h!==h){d.dataset.h=h;d.innerHTML=h}});
}
/* the titles are spaced by measuring letters, so paint the cars again once the real font is here (unless they're already on screen) */
if(document.fonts&&document.fonts.load)document.fonts.load('100px "Sedgwick Ave Display"').then(f=>{const el=$('#soon');if(f.length&&el&&!el.classList.contains('in')){el.dataset.k='';soonPaint()}},()=>{});
document.addEventListener('click',e=>{const b=e.target.closest('[data-want]');if(!b||!ACCT.user)return;const c=b.dataset.want,on=!wantOn(c),k='want:'+c;
  if(GST){GST.mine=on?(GST.mine||[]).concat([c]):(GST.mine||[]).filter(x=>x!==c);GST.likes[c]=Math.max(0,(GST.likes[c]||0)+(on?1:-1))}
  PR.gotm=PR.gotm.filter(x=>x!==k);if(on)PR.gotm.push(k);saveP();if(COVE_ACCT.games)COVE_ACCT.games.like(c,on).catch(()=>{});MEMO.delete('gst');on?AU.ping():AU.tick();soonPaint();
  const n=$('#soon [data-want="'+c+'"]');if(n)n.focus();if(on)toast({a:'Got it',b:'C0VE tells you the day '+gTitle(c)+' is out'})});
/* a game someone wanted has come out: tell them once */
/* players who signed the fence before V1.2.0 hear about it once. The server's list of signatures counts too, in case the note on their own account didn't save */
function fenceCheck(){const f='CV-102',w='want:'+f,m=!!(GST&&(GST.mine||[]).includes(f));if(!m&&!PR.gotm.includes(w))return;
  PR.gotm=PR.gotm.filter(x=>x!==w);saveP();if(GST)GST.mine=(GST.mine||[]).filter(x=>x!==f);MEMO.delete('gst');if(COVE_ACCT.games)COVE_ACCT.games.like(f,false).catch(()=>{});toast({a:'V1.2.0 is out',b:'You signed the fence for this one'})}
function wantCheck(){const out=PR.gotm.filter(x=>/^want:/.test(x)).map(x=>GAMES.find(g=>g.code===x.slice(5))).filter(g=>g&&(g.src||g.url));if(!out.length)return;PR.gotm=PR.gotm.filter(x=>!out.some(g=>x==='want:'+g.code));saveP();out.forEach(g=>toast({a:g.title+' is out',b:'You said you wanted it. It\'s on the wall now'}))}
addEventListener('cove:auth',()=>setTimeout(()=>{wantCheck();soonPaint();setTimeout(fenceCheck,3000)},3600));
soonPaint();
/* a trailer, big, with sound: jsDelivr first (it streams), then the whole file from GitHub */
function playTrailer(g,from){
  const d=document.createElement('div'),t=g.trailer,gh='EbEleet/cove';d.className='trl';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label',g.title+' trailer');
  d.innerHTML='<div><video controls autoplay playsinline></video><p role="status"></p><button class="btn" type="button">Close</button></div>';
  const v=d.querySelector('video'),m=d.querySelector('p'),b=d.querySelector('button');let tried=0;
  const shut=()=>{v.pause();v.removeAttribute('src');d.remove();removeEventListener('keydown',key,true);if(from&&from.isConnected)from.focus()},key=e=>{if(e.key==='Escape'){e.stopPropagation();shut()}else if(e.key==='Tab'){const f=[v,b],i=f.indexOf(document.activeElement);e.preventDefault();f[(i+1)%2].focus()}};
  v.addEventListener('error',()=>{if(tried++){m.textContent="The trailer didn't load. Check the Wi-Fi and try again.";return}
    m.textContent='Loading the trailer';fetch('https://raw.githubusercontent.com/'+gh+'/main/'+t.file).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(x=>{m.textContent='';v.src=URL.createObjectURL(new Blob([x],{type:'video/mp4'}));v.play().catch(()=>{})}).catch(()=>{m.textContent="The trailer didn't load. Check the Wi-Fi and try again."})});
  b.onclick=shut;d.onclick=e=>{if(e.target===d)shut()};addEventListener('keydown',key,true);document.body.append(d);v.src='https://cdn.jsdelivr.net/gh/'+gh+'@'+t.at+'/'+t.file;v.play().catch(()=>{});b.focus()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-trailer]');if(!b)return;const g=GAMES.find(x=>x.code===b.dataset.trailer);if(g&&g.trailer){AU.tick();playTrailer(g,b)}});

/* "New in V...": a poster that goes up once for everyone, the first time they get to C0VE after a release (after signing in or
   picking guest). There's one for V1.2.0 (until February), and every drop makes its own for two weeks. Remembered on this device
   (cove-v120, cove-drop) and on the account (v120 and drop:<codes> in PR.gotm) */
let v2Shown=false,v2Wait=false;
const v2Due=()=>Date.now()<Date.UTC(2027,1,1,5)&&store.get('cove-v120')!=='1'&&!PR.gotm.includes('v120');
const dropKey=v=>'drop:'+relCodes(v[3]).join('+');
function dropDue(){const v=VERS.find(v=>relCodes(v[3]).some(c=>GAMES.some(g=>g.code===c&&g.src)));return v&&realNow()-v[1]<14*864e5&&store.get('cove-drop')!==dropKey(v)&&!PR.gotm.includes(dropKey(v))?v:null}
function newPoster(then){
  if(v2Wait||$('#v2Dlg'))return true;if(v2Shown||(!v2Due()&&!dropDue()))return false;v2Wait=true;
  /* waits for the account to load, and never lands on top of a game, a match or another box */
  const up=()=>{const mg=$('#mgate');if(INTRO.on||!player.hidden||!gate.hidden||(mg&&!mg.hidden)||!$('#newsDlg').hidden||document.hidden){setTimeout(up,900);return}
    v2Wait=false;if(!v2Due()&&!dropDue()){v2Shown=true;then();return}v2Open(then)};
  setTimeout(up,ACCT.user?1100:400);return true;
}
function v2Open(then){
  /* someone who missed V1.2.0 and a drop after it gets one poster with all of it */
  const big=v2Due(),drop=dropDue(),keys=[big&&'v120',drop&&dropKey(drop)].filter(Boolean);
  v2Shown=true;if(big)store.set('cove-v120','1');if(drop)store.set('cove-drop',dropKey(drop));
  const L=big?GAMES.filter(g=>g.src&&g.added>='2027-01-04'):GAMES.filter(g=>g.src&&relCodes(drop[3]).includes(g.code)),was=document.activeElement,el=document.createElement('div');
  const more=[['social','Chat','Talk to everyone, one friend, or your pod.'],['compete','Cups and tourneys','A new cup every day, plus tourneys other players host.'],['shop','Fitting room','Try anything on before you buy it.']];
  el.id='v2Dlg';el.className='v2'+(big?'':' v2-dr');el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','v2T');
  el.innerHTML='<div class="v2-p"><header class="v2-h"><h2 id="v2T">New in V'+esc(big&&!drop?'1.2.0':drop[0])+'</h2><button type="button" class="v2-x" aria-label="Close">×</button></header><div class="v2-b"><ul class="v2-l" style="--n:'+L.length+'">'
    +L.map((g,i)=>'<li style="--i:'+i+'"><button type="button" data-v2g="'+g.code+'"><i class="v2-d"></i><span class="v2-c">'+cover(g,true,false)+'</span><span class="v2-n"><b>'+esc(g.title)+'</b><small>'+esc(g.genre)+'</small></span></button></li>').join('')+'</ul>'
    +(big?'<ul class="v2-m">'+more.map(m=>'<li><button type="button" data-v2t="'+m[0]+'"><b>'+m[1]+'</b><small>'+m[2]+'</small></button></li>').join('')+'</ul><button type="button" class="btn v2-go">Look around</button>'
      :'<p class="v2-t">'+esc(L.length===1&&drop[2].startsWith(L[0].title+' is out: ')?drop[2].slice(L[0].title.length+9).replace(/^./,c=>c.toUpperCase()):drop[2])+'</p><div class="v2-a">'+(L.length===1?'<button type="button" class="btn v2-go" data-v2g="'+L[0].code+'">Play '+esc(L[0].title)+'</button><button type="button" class="btn ghost" data-v2no>Not now</button>':'<button type="button" class="btn v2-go">Look around</button>')+'</div>')+'</div></div>';
  const shut=f=>{document.removeEventListener('keydown',key,true);const nk=keys.filter(k=>!PR.gotm.includes(k));if(nk.length){PR.gotm.push(...nk);saveP()}root.style.overflow='';fxDrop(el.querySelector('.v2-p'));el.remove();$('#rew').style.visibility='';setTimeout(flushT,500);if(f)f();else{if(was&&was.isConnected&&was.focus)was.focus();then()}};
  const key=e=>{if($('#intro'))return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();AU.tick();shut()}
    else if(e.key==='Tab'){const F=$$('#v2Dlg button'),a=F[0],z=F[F.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}else if(!el.contains(document.activeElement)){e.preventDefault();a.focus()}}};
  el.addEventListener('click',e=>{const g=e.target.closest('[data-v2g]'),t=e.target.closest('[data-v2t]');
    if(g){AU.chime();shut(()=>openGame(g.dataset.v2g,null))}else if(t){AU.tick();shut(()=>nav(t.dataset.v2t))}else if(e.target===el||e.target.closest('.v2-x,.v2-go,[data-v2no]')){AU.tick();shut()}});
  document.addEventListener('keydown',key,true);root.style.overflow='hidden';document.body.append(el);$('#rew').style.visibility='hidden';AU.noise(.12,.2,900);setTimeout(()=>{const b=el.querySelector('.v2-go');b.focus({preventScroll:true})},60);
}

/* the exact version (VERS in index.html counts it from the calendar). Shown in the footer and in Settings; a click lists what changed */
$$('[data-ver]').forEach(b=>{b.textContent=VERS.length?'V'+VERS[0][0]:'';b.setAttribute('aria-label','Version '+(VERS.length?VERS[0][0]:'')+', see what changed');b.title='See what changed'});
document.addEventListener('click',e=>{const b=e.target.closest('[data-ver]');if(!b||$('#verDlg')||!VERS.length)return;AU.tick();
  const el=document.createElement('div');el.id='verDlg';el.className='v2 vd';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','vdT');
  el.innerHTML='<div class="v2-p"><header class="v2-h"><h2 id="vdT">V'+esc(VERS[0][0])+'</h2><button type="button" class="v2-x" aria-label="Close">×</button></header><ol class="vd-l" tabindex="0" aria-label="What changed in each version">'+VERS.map((v,i)=>'<li><b>'+esc(v[0])+(i?'':' <i>You have this one</i>')+'</b><time datetime="'+nyDay(v[1])+'">'+new Date(nyDay(v[1])+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})+'</time><p>'+esc(v[2])+'</p></li>').join('')+'</ol></div>';
  const shut=()=>{document.removeEventListener('keydown',key,true);root.style.overflow='';fxDrop(el.querySelector('.v2-p'));el.remove();b.focus({preventScroll:true});AU.tick()},key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();shut()}else if(e.key==='Tab'){const F=[el.querySelector('.v2-x'),el.querySelector('.vd-l')];e.preventDefault();F[document.activeElement===F[0]?1:0].focus()}};
  el.addEventListener('click',e=>{if(e.target===el||e.target.closest('.v2-x'))shut()});document.addEventListener('keydown',key,true);root.style.overflow='hidden';document.body.append(el);el.querySelector('.v2-x').focus({preventScroll:true})});

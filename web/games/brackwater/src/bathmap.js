/* ---------- under the plug. y runs north: you fall in at the bottom, the tap hall is in the middle, the drain is past that, and past the drain is whoever has been running the bath */
Object.assign(DUNGEONS,{bath:(()=>{const W=56,d=digOut('Under the Plug',W,102,[[21,3,14,11],[26,14,4,5],[9,19,38,16],[11,35,4,4],[3,39,15,14],[41,35,4,4],[38,39,15,14],[26,35,4,6],[20,41,16,3],[20,44,16,14],[20,58,16,3],[26,61,4,7],[4,68,48,32]],{look:'bath',
  lamps:[[21,3],[34,3],[21,13],[34,13],[9,19],[46,19],[9,34],[46,34],[20,19],[35,19],[3,39],[17,39],[3,52],[17,52],[38,39],[52,39],[38,52],[52,52],[25,38],[30,38],[20,44],[35,44],[20,57],[35,57],[25,64],[30,64],[4,68],[51,68],[15,68],[40,68]]}),J=(x,y)=>y*W+x;
 d.box=(x0,y0,x1,y1,v=1)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)d.SO[J(x,y)]=v};
 for(const [x,y] of d.lamps)d.SO[J(x,y)]=1;
 /* the boiler, the big tap, the lost property desk */
 d.box(12,30,16,33);d.box(39,30,43,33);d.box(26,28,29,31);d.box(11,22,14,23);
 /* the tub */
 d.box(9,78,46,99);d.box(26,45,29,45,0);
 d.gate1=[26,39,29,39];d.gate2=[26,62,29,62];return d})()});

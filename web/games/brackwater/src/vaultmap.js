/* ---------- under the Royal Bank. In by the drain at the bottom, out by the coal chute at the top. Shelves, pillars, nine locks, Gerald */
Object.assign(DUNGEONS,{vault:(()=>{const W=42,d=digOut('Under the Royal Bank',W,64,[[17,2,8,5],[19,7,4,4],[4,11,34,13],[7,24,3,4],[32,24,3,4],[4,28,34,12],[19,40,4,4],[10,44,22,14],[19,58,4,4]],{look:'vault',
  props:[['stairup',21,3.1,Math.PI],['barrel',18.2,5.6],['crates',23.8,5.4],['rug',21,51]],
  lamps:[[17,3],[24,3],[18,10],[23,10],[4,11],[37,11],[4,23],[37,23],[20,23],[13,17],[29,17],[6,27],[35,27],[4,28],[37,28],[4,39],[37,39],[16,39],[25,39],[12,33],[29,33],[18,43],[23,43],[10,44],[31,44],[10,57],[31,57],[10,50],[31,50],[18,59],[23,59]]}),J=(x,y)=>y*W+x,box=(x0,y0,x1,y1)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)d.SO[J(x,y)]=1};
 /* rows of ledgers, tall enough to hide behind */
 d.shelves=[[8,13,9,17],[14,13,15,16],[14,19,15,21],[20,15,21,20],[26,13,27,16],[26,19,27,21],[32,13,33,17]];for(const q of d.shelves)box(...q);
 d.pillars=[[9,31],[9,36],[15,33],[20,30],[21,30],[20,36],[21,36],[26,33],[32,31],[32,36]];for(const [x,y] of d.pillars)box(x,y,x,y);
 d.gate=[19,41,22,41];box(...d.gate);
 d.heaps=[[13,47],[13,51],[13,55],[17,56],[25,56],[29,55],[29,51],[29,47]];for(const [x,y] of d.heaps)box(x,y,x,y);
 return d})()});

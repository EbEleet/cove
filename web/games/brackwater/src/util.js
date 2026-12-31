/* ---------- small maths shared by the map, the rules and the 3D */
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
let seed=11;const rnd=()=>{seed=seed*1664525+1013904223>>>0;return seed/4294967296},rr=(a,b)=>a+rnd()*(b-a),ri=(a,b)=>a+Math.floor(rnd()*(b-a+1)),pick=a=>a[rnd()*a.length|0];
const hash=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const vn=(x,y)=>{const a=Math.floor(x),b=Math.floor(y),u=smooth(0,1,x-a),v=smooth(0,1,y-b);return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v)};

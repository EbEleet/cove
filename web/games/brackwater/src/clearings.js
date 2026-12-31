/* ---------- room for the new places: a few trees less */
for(const [x,y,r] of [[15.5,222.5,12.5],[15.5,212,5],[187.5,226.5,8],[206.5,110,6],[201.5,130.5,6],[220.5,62.5,7],[21.5,147.5,8]])for(let i=LAYOUT.trees.length-1;i>=0;i--){const [a,b]=LAYOUT.trees[i];if(Math.hypot(a+.5-x,b+.5-y)<r){LAYOUT.SO[b*256+a]=0;LAYOUT.reach[b*256+a]=1;LAYOUT.trees.splice(i,1)}}

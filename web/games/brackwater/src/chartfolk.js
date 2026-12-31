/* ---------- Perpetua Fairlead, who drew all the maps and has never been to any of it */
Object.assign(LOOKS,{mapper:{skin:SKINS[3],coat:DYE,trim:GOLD,shirt:'#efe6d2',sash:'#a3251d',pants:'#4a4038',boot:'#2a1b13',hair:'#d8d2c4',skirt:'#2f5563',hat:'goggles',apron:'#c9b48c'}});
NAMED.perpetua=person2('mapper',{id:'perpetua',name:'Perpetua Fairlead, cartographer',coat:'#2f6377',x:ZONES.chart.ox+7,y:18,a:0,s:1.1,kind:'named',still:1});{const p=NAMED.perpetua;p.ph=rnd()*6;p.mv=0;p.path=[];if(typeof p.c==='string')p.c=col(p.c);crowd(person(LOOKS.mapper),byLook.mapper,{max:1})}

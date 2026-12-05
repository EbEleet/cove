"use strict";
/* Storage */
const SK="krillion.v2",ST={dives:0,best:0,krill:0,streak:0,maxStreak:0,last:"",pts:0,tiers:{},daily:null,recent:[],free:null,mode:"daily"};
try{Object.assign(ST,JSON.parse(localStorage.getItem(SK)||"{}"))}catch(e){}
if(ST.daily&&!Array.isArray(ST.daily.h))ST.daily=null;
if(!Array.isArray(ST.recent))ST.recent=[];
if(ST.free&&(!Array.isArray(ST.free.h)||!Array.isArray(ST.free.qs)))ST.free=null;
if(ST.mode!=="free")ST.mode="daily";
const save=()=>{try{localStorage.setItem(SK,JSON.stringify(ST))}catch(e){}};
const liveStreak=()=>{const y=new Date();y.setDate(y.getDate()-1);return ST.last===dayKey()||ST.last===dk(y)?ST.streak:0};
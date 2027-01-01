"use strict";
const classroom = (()=>{
 const channels=["C1","C2","D"];
 const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
 const series=(data,room)=>Object.hasOwn(data,room)?data[room]:data.C;
 const read=(chapter,minute)=>{
   const i=clamp(Math.round(minute),0,chapter.samples.length-1);
   const [people,vent,...values]=chapter.samples[i];
   const base=chapter.samples[chapter.event].slice(2);
   const delta=values.map((v,k)=>v-base[k]);
   return {i,time:chapter.start+i,offset:i-chapter.event,people,vent,values,base,delta,
      range:Math.max(...values)-Math.min(...values)};
 };
 function time(t){return [Math.floor(t/60),t%60].map(v=>String(v).padStart(2,"0")).join(":")}
 function state(data,href){
   const p=new URL(href).searchParams;
   const room=Object.hasOwn(data,p.get("room"))?p.get("room"):"C";
   const chapter=series(data,room);
   const i=p.has("time")?chapter.samples.findIndex((r,j)=>time(j+chapter.start)===p.get("time")):-1;
   const sensor=channels.indexOf(p.get("sensor"));
   return {room,i:i<0?chapter.event+10:i,k:sensor<0?2:sensor,plan:p.get("view")==="plan"};
 }
 function link(href,data,room,i,k,plan,lang,dark) {
   const url=new URL(href);const p=url.searchParams;
   p.set("room",room);p.set("time",time(data[room].start+i));p.set("sensor",channels[k]);
   p.set("lang",lang);p.set("theme",dark?"dark":"light");
   if(plan)p.set("view","plan");else p.delete("view");
   return url.href;
 }
 const events=chapter=>{
   let wide=-1,which=0;
   chapter.samples.forEach((r,j)=>{
     const range=read(chapter,j).range;
     if(range>wide){wide=range;which=j}
   });
   return [chapter.event,chapter.event+10,which];
 };
 // Mean section dimensions from the study. The center is a display anchor.
 function center(zone) {
   return [((zone-1)%3-1)*3.15,zone<=3?1.875:-1.875];
 }
 function hit(x,y) {
   if(x< -4.725||x>=4.725||y< -3.75||y>=3.75)return null;
   return 1+Math.floor((x+4.725)/3.15)+(y<0?3:0);
 }
 return {channels,time,state,events,read,clamp,link,center,hit};
})();

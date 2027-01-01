"use strict";
function classDraw(){
 const $=id=>document.getElementById(id);
 const color=k=>getComputedStyle(document.documentElement).getPropertyValue("--"+k);
 const {center,clamp,hit,time}=classroom;
 function paint(canvas){
   const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio||1);
   const width=Math.round(w*d),height=Math.round(h*d);
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
   const c=canvas.getContext("2d");
   c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
   return {c,w,h};
 }
 const svg=tag=>document.createElementNS("http://www.w3.org/2000/svg",tag);
 const marks=[...$("tags").children].map(node=>{
   const line=svg("line"), dot=svg("circle");
   line.setAttribute("stroke-width","1.8");dot.setAttribute("r","4");
   dot.setAttribute("stroke","#fff");dot.setAttribute("stroke-width","1.5");
   $("lines").append(line,dot);
   return {node,line,dot};
 });
 function anchors(points,w,h){
   const taken=[];
   for(const {k,point:[x,y,depth],ideal} of points){
     const {node,line,dot}=marks[k],hue=node.style.getPropertyValue("--hue");
     const half=node.offsetWidth/2,height=node.offsetHeight/2;
     const visible=depth>.4&&x>=0&&x<=w&&y>=0&&y<=h;
     let best=null,score=Infinity;
     if(visible){
       const qx=clamp(ideal[0],half+6,w-half-6);
       const qy=clamp(Math.min(y-height-11,ideal[1]),height+5,h-height-6);
       const xs=[qx],ys=[qy,clamp(y+height+11,height+6,h-height-6)];
       for(const p of taken){
         xs.push(p.a-p.w-half-6,p.a+p.w+half+6);
         ys.push(p.b-p.h-height-5,p.b+p.h+height+5);
       }
       for(const a of xs)for(const b of ys){
         const d=(a-qx)**2+(b-qy)**2;
         if(d>=score||a-half<3||a+half>w-3||b-height<3||b+height>h-3)continue;
         if(taken.some(p=>Math.abs(p.a-a)<p.w+half+4&&Math.abs(p.b-b)<p.h+height+4))continue;
         best={a,b,w:half,h:height};score=d;
       }
     }
     for(const el of [node,line,dot])el.style.visibility=best?"visible":"hidden";
     if(!best)continue;
     taken.push(best);node.style.left=best.a+"px";node.style.top=best.b+"px";
     for(const [key,value] of Object.entries({x1:x,y1:y,x2:best.a,y2:best.b,stroke:hue}))line.setAttribute(key,value);
     dot.setAttribute("cx",x);dot.setAttribute("cy",y);dot.setAttribute("fill",hue);
   }
 }
 let toZone=()=>null;
 function plan(chapter,sel,l){
   const {c,w,h}=paint($("plan"));
   const unit=Math.min((w-28)/9.45,(h-54)/7.5);
   const a=w/2-4.725*unit,b=h/2-3.75*unit;
   const vw=unit*3.15,vh=unit*3.75;
   toZone=(x,y)=>hit((x-w/2)/unit,(h/2-y)/unit);
   c.lineWidth=1.2;
   for(let n=1;n<=6;n++){
     const x=a+(n-1)%3*vw,y=b+(n>3?vh:0),k=chapter.zones.indexOf(n);
     c.strokeStyle=color("tick");c.fillStyle=k>=0?color("card"):color("soft");
     c.fillRect(x,y,vw,vh);c.strokeRect(x,y,vw,vh);
     if(k===sel){c.strokeStyle=marks[k].node.style.getPropertyValue("--hue");c.lineWidth=2.4;c.strokeRect(x+2,y+2,vw-4,vh-4);c.lineWidth=1.2}
     if(k<0){
       c.font="600 12px system-ui";c.fillStyle=color("mid");c.textAlign="center";c.fillText(l.zone(n),x+vw/2,y+vh/2);
     }
   }
   c.fillStyle=color("text");c.textAlign="center";c.font="650 12px system-ui";
   c.fillText(l.windows,w/2,b-10);c.fillText(l.door,a+vw/2,b+2*vh+18);
   c.fillStyle=color("active");
   for(let j=0;j<3;j++)c.fillRect(a+(j+.21)*vw,b-2,vw*.58,4);
   c.fillRect(a+.27*vw,b+2*vh-2,vw*.46,4);
   anchors(chapter.zones.map((zone,k)=>{
     const [x,y]=center(zone),point=[w/2+x*unit,h/2-y*unit+15,1];
     return {k,point,ideal:[point[0],point[1]-28]};
   }),w,h);
 }
 function plot(chapter,r,sel,colors){
   const {c,w,h}=paint($("trend"));
   const left=44,end=w-19,top=7,bottom=h-19;
   const data=chapter.samples;
   const x=i=>left+(end-left)*i/(data.length-1);
   const from=x(chapter.event),to=x(r.i);
   c.fillStyle=color("tint");
   c.fillRect(Math.min(from,to),top,Math.abs(to-from),bottom-top);
   const limits=data.flatMap(v=>v.slice(2));
   const low=200*Math.floor(Math.min(...limits)/200);
   const high=200*Math.ceil(Math.max(...limits)/200);
   const y=v=>bottom-(v-low)/(high-low)*(bottom-top);
   c.fillStyle=color("mid");c.textAlign="right";c.font="500 11px system-ui";
   for(const v of [low,(low+high)/2,high]){
     c.fillText(v,36,y(v)+3);
     c.fillStyle=color("grid");c.fillRect(left,y(v),end-left,1);c.fillStyle=color("mid");
   }
   c.textAlign="center";
   for(const j of [0,chapter.event,data.length-1]){
     if(j===chapter.event&&Math.min(x(j)-left,end-x(j))<45)continue;
     c.fillText(time(chapter.start+j),x(j),h-2);
   }
   c.beginPath();c.moveTo(x(chapter.event),top);c.lineTo(x(chapter.event),bottom);
   c.setLineDash([3,3]);c.strokeStyle=color("mid");c.lineWidth=1.5;c.stroke();c.setLineDash([]);
   const series=[(sel+1)%3,(sel+2)%3,sel];
   for(const k of series){
     c.beginPath();c.strokeStyle=colors[k];c.lineWidth=k===sel?2.7:1.65;
     c.setLineDash(k===0?[]:k===1?[6,2]:[3,2]);
     data.forEach((v,j)=>c.lineTo(x(j),y(v[k+2])));
     c.stroke();c.setLineDash([]);
   }
   c.strokeStyle=color("text");c.lineWidth=1.6;c.beginPath();c.moveTo(x(r.i),1);c.lineTo(x(r.i),bottom+2);c.stroke();
   for(const k of series){
     const left=x(r.i),top=y(r.values[k]);
     c.beginPath();c.arc(left,top,k===sel?4.5:3,0,Math.PI*2);c.strokeStyle=color("card");c.lineWidth=1.5;c.fillStyle=colors[k];c.fill();c.stroke();
   }
 }
 return {anchors,plot,plan,pick:(x,y)=>toZone(x,y)};
}

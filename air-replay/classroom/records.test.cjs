"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const {db,api}=vm.runInNewContext(["classroom-data","records"].map(k=>fs.readFileSync(path.join(__dirname,k+".js"),"utf8")).join("\n")+
  "\n;({db:classroomData,api:classroom})",{URL});
const local=o=>JSON.parse(JSON.stringify(o));
test("three sessions have 199 distinct minutes and 597 observations",()=>{
 let count=0;const times=new Set();
 for(const [r,c] of Object.entries(db)){
  assert.equal(new Set(c.zones).size,3);
  assert.equal(c.samples.length,r==="A"?69:65);
  for(const [j,row] of c.samples.entries()){
    assert.equal(row.length,5);assert.ok([0,1,2,3].includes(row[1]));
    assert.ok(Number.isInteger(row[0])&&row[0]>=0);
    for(const n of row.slice(2)){assert.ok(Number.isInteger(n)&&n>300&&n<3000);count++}
    times.add(c.start+j);
  }
 }
 assert.equal(times.size,199);assert.equal(count,597);
 assert.equal(api.read(db.B,0).vent,0);assert.equal(api.read(db.C,0).vent,1);
});
test("six section labels match the two rows in the reference diagram",()=>{
 for(let n=1;n<=6;n++)assert.equal(api.hit(...api.center(n)),n);
 assert.equal(api.hit(-3,-2),4);assert.equal(api.hit(0,2),2);assert.equal(api.hit(5,0),null);
 assert.deepEqual(local(db.C.zones),[5,3,2]);
});
test("time, occupancy and concentration have the same reference",()=>{
 for(const [key,expected] of Object.entries({A:[30,40,53],B:[3,13,8],C:[38,48,50]}))assert.deepEqual(local(api.events(db[key])),expected);
 const x=api.read(db.C,38),y=api.read(db.C,48);
 assert.equal(api.time(x.time),"10:43");assert.equal(api.time(y.time),"10:53");
 assert.equal(x.people,20);assert.equal(y.people,20);
 assert.deepEqual(local(y.delta),[-29,-298,-597]);assert.equal(y.range,400);
 assert.equal(api.read(db.C,50).range,406);
});
test("every cursor and channel is addressable and unknown values reset",()=>{
 const root="https://example.org/demo/";
 for(const [room,data] of Object.entries(db))for(let i=0;i<data.samples.length;i++)for(let k=0;k<3;k++){
   const plan=Boolean(i%2),s=api.state(db,api.link(root,db,room,i,k,plan,"ja",true));
   assert.deepEqual(local(s),{room,i,k,plan});
 }
 assert.deepEqual(local(api.state(db,root+"?room=constructor&time=02:00&sensor=R")),{room:"C",i:48,k:2,plan:false});
});

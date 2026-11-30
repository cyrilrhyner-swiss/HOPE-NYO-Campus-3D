'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {patch}=require('./patch_evacuation_teachers_v123.cjs');
const original=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8'),html=patch(original);
assert.equal(patch(html),html,'presentation patch is idempotent');
const rendererStart=source=>source.indexOf('const hopeSimulationPeople=(()=>{'),rendererEnd=source=>source.indexOf('// Independent optional evacuation presentation',rendererStart(source));
assert.equal(original.slice(0,rendererStart(original)),html.slice(0,rendererStart(html)),'earlier scene code is unchanged');
assert.equal(original.slice(rendererEnd(original)),html.slice(rendererEnd(html)),'later scene code is unchanged');
const geometry=['addTri','addQuad','boxRaw'].map(name=>html.split('\n').find(line=>line.startsWith('function '+name+'('))).join('\n');
const context={Float32Array,Math,Map,gl:null,v8LastDrawKey:'',v8Wake(){},pushRuntimeMesh(id,cat,color,alpha,raw){return {id,cat,color,alpha,raw,n:0};}};
vm.createContext(context);vm.runInContext(geometry+'\n'+html.slice(rendererStart(html),rendererEnd(html))+'\nglobalThis.people=hopeSimulationPeople;',context);
function paint(agent,{living=false,history=new Map(),crowd=false}={}){
 const meshes=[],before=JSON.stringify(agent),agents=crowd?[agent,...Array.from({length:160},(_,i)=>({id:i+100,x:100+i,z:100,done:true,assembly:false}))]:[agent];
 context.people.paint(agents,meshes,history,'TEST-','testPeople',living);
 assert.equal(JSON.stringify(agent),before,'presentation does not mutate model state');
 const vertices=meshes.flatMap(m=>Array.from(m.raw).reduce((out,_,i,raw)=>{if(i%6===0)out.push({x:raw[i],y:raw[i+1],z:raw[i+2]});return out;},[]));
 return {meshes,vertices,history,height:Math.max(...vertices.map(v=>v.y)),radius:Math.max(...vertices.map(v=>Math.hypot(v.x-agent.x,v.z-agent.z)))};
}
let maxRadius=0;
for(const teacher of [false,true])for(let angle=0;angle<Math.PI*2;angle+=Math.PI/8)for(let phase=0;phase<5;phase++){
 const agent={id:7,x:0,z:0,teacher,path:[{x:1,z:1}],index:0},history=new Map([[7,{x:-Math.sin(angle)*.05,z:-Math.cos(angle)*.05,yaw:angle,distance:phase*.09}]]),draw=paint(agent,{history});
 assert(Math.abs(draw.height-(teacher?1.72:1.12))<1e-6,'teacher and child have distinct adult/child heights');
 assert(draw.radius<=(teacher?.106001:.102001),'walking silhouette fits its specified radius');
 maxRadius=Math.max(maxRadius,draw.radius);
 assert(draw.meshes[teacher?3:1].n>0,'teacher purple and pupil classroom color remain distinct');
}
assert(maxRadius*2<.2149,'two adult silhouettes fit the model separation through turns');
for(const teacher of [false,true]){
 const agent={id:7,x:0,z:0,teacher,done:true,assembly:true,assemblyYaw:Math.PI/2,path:[{x:-1,z:-1}],index:0};
 const history=new Map([[7,{x:-.01,z:0,yaw:-1,distance:2}]]),draw=paint(agent,{history});
 assert.equal(draw.history.get(7).yaw,Math.PI/2,'assembled person faces assigned class direction on arrival');
 const invalid=paint({...agent,assemblyYaw:NaN});assert(Number.isFinite(invalid.history.get(7).yaw),'invalid orientation retains normal fallback');
}
const seated=paint({id:7,x:0,z:0,seated:true,started:false,done:false,seatYaw:.35,assemblyYaw:1});assert.equal(seated.history.get(7).yaw,.35,'seated pupil still faces desk');
for(const [teacher,visitor,height]of [[false,false,1.12],[true,false,1.62],[false,true,1.62]]){
 const result=paint({id:7,x:0,z:0,teacher,visitor,done:true,assemblyYaw:2,path:[{x:0,z:1}],index:0},{living:true});
 assert(Math.abs(result.height-height)<1e-6,'living-school heights unchanged');assert.equal(result.history.get(7).yaw,0,'living-school orientation ignores evacuation assembly field');
}
const crowded=paint({id:7,x:0,z:0,teacher:true},{crowd:true});assert(Math.abs(crowded.height-1.72)<1e-6,'large-crowd silhouette keeps adult height');
console.log(JSON.stringify({pass:true,teacherHeight:1.72,childHeight:1.12,maxEvacuationRadius:maxRadius,assemblyFacing:true,livingUnchanged:true}));

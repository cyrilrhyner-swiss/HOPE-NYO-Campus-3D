// Validate real anonymous-figure geometry without starting the entire campus renderer.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8');
const geometry=['addTri','addQuad','boxRaw'].map(name=>html.split('\n').find(line=>line.startsWith('function '+name+'('))).join('\n');
const start=html.indexOf('const hopeSimulationPeople=(()=>{'),end=html.indexOf('// Independent optional evacuation presentation',start);
assert(start>0&&end>start);
const context={Float32Array,Math,Map,gl:null,v8LastDrawKey:'',v8Wake(){},pushRuntimeMesh(id,cat,color,alpha,raw){return {id,cat,color,alpha,raw,n:0};}};
vm.createContext(context);vm.runInContext(geometry+'\n'+html.slice(start,end)+'\nglobalThis.people=hopeSimulationPeople;',context);
const meshes=[],history=new Map();let maxRadius=0;
for(const teacher of [false,true])for(let angle=0;angle<Math.PI*2;angle+=Math.PI/8)for(let phase=0;phase<5;phase++){
 const agent={id:7,x:0,z:0,teacher,blocked:phase===4,path:[{x:1,z:1}],index:0},before=JSON.stringify(agent);
 history.set(agent.id,{x:-Math.sin(angle)*.05,z:-Math.cos(angle)*.05,yaw:angle,distance:phase*.09});
 context.people.paint([agent],meshes,history,'TEST-','hopeEvacuation',false);
 assert.equal(JSON.stringify(agent),before,'presentation never mutates routing state');
 assert.equal(meshes.length,9,'fixed bucket count independent of number of people');
 for(const mesh of meshes){assert(mesh.hopeEvacuation);for(let i=0;i<mesh.raw.length;i+=6){const r=Math.hypot(mesh.raw[i],mesh.raw[i+2]);assert(Number.isFinite(r));assert(r<=.102001,'turns, arms, stride and blocked cap stay inside collision envelope');maxRadius=Math.max(r,maxRadius);}}
 const heights=meshes.flatMap(m=>Array.from(m.raw).filter((_,i)=>i%6===1));
 assert(Math.abs(Math.max(...heights)-(teacher?1.35:.94)-(phase===4?.075:0))<1e-6);
 assert(meshes[teacher?3:1].n>0,'teacher and pupil shirt buckets remain distinct');
 assert(meshes[6].n>0&&meshes[7].n>0,'heads and two-leg geometry use their own materials');
}
const agents=Array.from({length:946},(_,id)=>({id,x:id%50,z:Math.floor(id/50),teacher:id%101===100,done:false})),before=JSON.stringify(agents);
const many=[],track=new Map(),now=performance.now();context.people.paint(agents,many,track,'MANY-','hopeEvacuation',false);const elapsed=performance.now()-now;
assert.equal(JSON.stringify(agents),before);assert.equal(many.length,9);assert(many.reduce((sum,m)=>sum+m.n,0)<145000,'large crowds use the lean silhouette detail level');
const living=[];context.people.paint([{id:1,x:0,z:0,teacher:false},{id:2,x:2,z:0,teacher:true},{id:3,x:4,z:0,visitor:true}],living,new Map(),'LIVING-','hopeLivingSchool',true);assert(living.every(m=>m.hopeLivingSchool));assert(living[3].n&&living[4].n);
console.log(JSON.stringify({pass:true,maxEvacuationRadius:maxRadius,maximumPopulation:946,buckets:many.length,vertices:many.reduce((sum,m)=>sum+m.n,0),paintMs:Math.round(elapsed)}));

// Real initialized closed meshes, rigid open transforms, navigation and photo exits.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
const marker='// V53: extend the same individual and all-door control';
const before="window.__kitchenClosedBefore=meshes.filter(o=>/^R28-V36-KITCHEN-DOOR-[LR]-(?:LOW|POST-|TOP|BAR-)/.test(o.id)&&!o.hidden).map(o=>({o,raw:o.raw,copy:new Float32Array(o.raw)}));\n";
harness=harness.replace("scripts[i].includes('function drawCpu()')?scripts[i].replace(","scripts[i].includes('function drawCpu()')?scripts[i].replace("+JSON.stringify(marker)+","+JSON.stringify(before+marker)+").replace(");
harness=harness.replace('window.__audit={meshes','window.__audit={buildWalkBarriers,meshes').replace('timeout:30000','timeout:90000');
const checks=String.raw`
const assert=require('node:assert/strict'),crypto=require('node:crypto'),a=context.__audit,doors=context.hopeDoorControls,plain=x=>JSON.parse(JSON.stringify(x));
const load=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context,{filename:file});
for(const file of ['hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js','hope-photo-door-evidence.js'])load(file);
const before=context.__kitchenClosedBefore;assert.equal(before.length,14);
const all=a.meshes.map(o=>({o,raw:o.raw,copy:new Float32Array(o.raw)}));
const closed=side=>a.meshes.filter(o=>o.hopeDoorKey==='kitchen-double-'+side&&o.v11DoorLeafState==='closed'),opened=side=>a.meshes.filter(o=>o.hopeDoorKey==='kitchen-double-'+side&&o.v11DoorLeafState==='open');
const bounds=parts=>{const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(const o of parts)for(let i=0;i<o.raw.length;i+=6)for(let k=0;k<3;k++){b[k]=Math.min(b[k],o.raw[i+k]);b[k+3]=Math.max(b[k+3],o.raw[i+k]);}return b;};
const cs=Math.cos(-88*Math.PI/180),sn=Math.sin(-88*Math.PI/180),results={};
for(const side of ['L','R']){
 const c=closed(side),p=opened(side);assert.equal(c.length,7);assert.equal(p.length,7);const b=bounds(c),h=[side==='L'?b[0]:b[3],(b[2]+b[5])/2];
 for(let i=0;i<c.length;i++){
  const o=p[i];assert.equal(o.raw.length,c[i].raw.length);
  for(let j=0;j<o.raw.length;j+=6){const r=c[i].raw,x=r[j]-h[0],z=r[j+2]-h[1],nx=r[j+3],nz=r[j+5];for(const [k,v]of [[0,h[0]+cs*x-sn*z],[1,r[j+1]],[2,h[1]+sn*x+cs*z],[3,cs*nx-sn*nz],[4,r[j+4]],[5,sn*nx+cs*nz]])assert(Math.abs(o.raw[j+k]-v)<4e-6,'rigid '+side+' vertex/normal');assert(Math.abs(Math.hypot(o.raw[j+3],o.raw[j+4],o.raw[j+5])-1)<1e-5);}
  for(let j=0;j<o.raw.length;j+=18){const r=o.raw,u=[r[j+6]-r[j],r[j+7]-r[j+1],r[j+8]-r[j+2]],v=[r[j+12]-r[j],r[j+13]-r[j+1],r[j+14]-r[j+2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const dot=n.reduce((s,x,k)=>s+x*r[j+3+k],0),q=c[i].raw,cu=[q[j+6]-q[j],q[j+7]-q[j+1],q[j+8]-q[j+2]],cv=[q[j+12]-q[j],q[j+13]-q[j+1],q[j+14]-q[j+2]],cn=[cu[1]*cv[2]-cu[2]*cv[1],cu[2]*cv[0]-cu[0]*cv[2],cu[0]*cv[1]-cu[1]*cv[0]],priorDot=cn.reduce((s,x,k)=>s+x*q[j+3+k],0);assert(Math.abs(dot-priorDot)<1e-4,'rigid rotation preserves original winding/normal orientation');}
 }
 const ob=bounds(p);if(side==='L')assert(ob[2]<44.25&&ob[5]<45.15,'left swings outward from front plane');else assert(ob[2]>45.02&&ob[5]>45.95,'right swings inward from outer right jamb');results[side]={hinge:h,closedBounds:b,openBounds:ob};
}
for(const q of before){assert.equal(q.o.raw,q.raw);assert.deepEqual(Array.from(q.o.raw),Array.from(q.copy),'original closed buffers preserved exactly');}
const initial=plain(doors.getState()),saved=plain(a.v15Store.exportObject()).views;
a.state.photo=true;a.state.furniture=false;a.nav.eye=[-6,1.72,44];
doors.setStates({'kitchen-double-L':false,'kitchen-double-R':false});
assert(a.walkBlocked(-6.28,45.085),'closed left leaf blocks');assert(a.walkBlocked(-5.36,45.085),'closed right leaf blocks');
const oldBarriers=a.buildWalkBarriers();doors.setStates({'kitchen-double-L':true,'kitchen-double-R':true});
assert(a.walkBlocked(-6.70464,44.64527),'outward left leaf is physical');assert(a.walkBlocked(-4.93536,45.52473),'inward right leaf is physical');
assert(!a.walkBlocked(-5.82,45.18),'usable middle of open doorway remains clear');
const newBarriers=a.buildWalkBarriers();
const unrelated=rows=>rows.filter(b=>!/^kitchen-double-[LR]$/.test(b.o.hopeDoorKey||'')).map(b=>[b.o.id,b.x0,b.x1,b.z0,b.z1,b.y0,b.y1]);assert.deepEqual(unrelated(newBarriers),unrelated(oldBarriers),'unrelated architectural barriers unchanged');
for(const left of [false,true])for(const right of [false,true]){
 doors.setStates({...initial,'kitchen-double-L':left,'kitchen-double-R':right});const prior=plain(doors.getState());a.openCompare('wa27_0021');assert(doors.isOpen('kitchen-double-L'));assert(doors.isOpen('kitchen-double-R'));
 for(const [key,value]of Object.entries(prior))if(!/^kitchen-double-[LR]$/.test(key))assert.equal(doors.getState()[key],value);
 doors.setStates({'kitchen-double-L':false,'kitchen-double-R':false});a.openCompare('wa27_0021');assert(!doors.isOpen('kitchen-double-L'));assert(!doors.isOpen('kitchen-double-R'));
 a.openCompare('wa27_0023');assert.equal(doors.isOpen('kitchen-double-L'),left);assert.equal(doors.isOpen('kitchen-double-R'),right);a.closeCompare();assert.deepEqual(plain(doors.getState()),prior);
}
doors.setStates(initial);
for(const q of all){assert.equal(q.o.raw,q.raw);assert.deepEqual(Array.from(q.o.raw),Array.from(q.copy),'state context does not deform any triangles');}
assert.deepEqual(plain(a.v15Store.exportObject()).views,saved);
const rawRecords=JSON.parse(html.match(/<script id="hopePhotoCalibrationData" type="application\/json">([\s\S]*?)<\/script>/)[1]).views,source=rawRecords.find(p=>p.photoKey==='wa27_0021');const actual=crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,'../dist/assets/media/'+source.photoSha256+'.jpg'))).digest('hex');assert.equal(actual,source.photoSha256);
const report={pass:true,closedBuffersExact:true,apertureUnchanged:true,estimatedOpenAngleDeg:-88,leaves:results,rigidNormalsAndWindingPreserved:true,closedAndOpenCollision:true,openCentreClear:true,unrelatedBarriersUnchanged:true,photoExitAndManualChoice:true,savedCamerasAndPhotoPreserved:true};
fs.writeFileSync(path.join(__dirname,'pass10_kitchen_door_runtime_check.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
`;
new Function('require','__dirname',harness+checks)(require,__dirname);

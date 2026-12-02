// Verify the fitted entrance reconstruction against the initialized model.
const fs=require('node:fs'),path=require('node:path');
const harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0]
 .replace('window.__audit={meshes,','window.__audit={fenceEye:(p,q)=>{cam.t=p;cam.dist=0;renderQuality=q;},meshes,');
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,mesh=id=>a.meshes.find(m=>m.id===id);
const geometry=context.hopeBoundaryGeometry.get(),centres=geometry.piers.centers,entrance=geometry.entrance.center;
const halfOpening=geometry.entrance.clearWidth/2,connections=geometry.entrance.fenceConnections;
const axis=geometry.entrance.b.map((q,j)=>(q-entrance[j])/halfOpening);
const station=(x,z)=>(x-entrance[0])*axis[0]+(z-entrance[1])*axis[1];
const depth=(x,z)=>(x-entrance[0])*axis[1]-(z-entrance[1])*axis[0];
const firstPost=connections.classroomPost,nextPost=geometry.rt01Frontage.points[2];
const span=Math.hypot(nextPost[0]-firstPost[0],nextPost[1]-firstPost[1]);
const signAxis=nextPost.map((v,i)=>(v-firstPost[i])/span);
const signStation=(x,z)=>(x-firstPost[0])*signAxis[0]+(z-firstPost[1])*signAxis[1];
const signDepth=(x,z)=>(x-firstPost[0])*signAxis[1]-(z-firstPost[1])*signAxis[0];
const gates=a.meshes.filter(o=>o.v48EntranceGate).map(o=>[o,o.raw]);
const camera=JSON.stringify(a.v15Store.exportObject().views);
const load=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context,{filename:file});
load('hope-photo-entrance-fabric.js');
assert(context.hopeEntranceFabric);assert.equal(camera,JSON.stringify(a.v15Store.exportObject().views));
const count=a.meshes.length;load('hope-photo-entrance-fabric.js');assert.equal(count,a.meshes.length,'installer is idempotent');
const panels=a.meshes.filter(o=>o.hopeEntrancePrint?.key==='entryBanner');
const faces=panels.flatMap(o=>Array.from(o.raw).filter((_,i)=>i%6<3));
assert(panels.length>=6&&panels.length<=12);
let max=-Infinity,min=Infinity,top=-Infinity,bottom=Infinity,depthNear=Infinity,depthFar=-Infinity;
for(let i=0;i<faces.length;i+=3){
 const [x,y,z]=faces.slice(i,i+3),s=signStation(x,z),offset=signDepth(x,z);
 min=Math.min(min,s);max=Math.max(max,s);bottom=Math.min(bottom,y);top=Math.max(top,y);
 depthNear=Math.min(depthNear,offset);depthFar=Math.max(depthFar,offset);
}
assert(Math.abs(min-.07)<.02&&Math.abs(max-2.23)<.04);assert(top>1.5&&top<1.62&&bottom>.6&&bottom<.7);
assert(depthFar-depthNear>.045,'the fabric has physical relief');
const post=mesh('HOPE-BOUNDARY-FENCE-BOUNDARY-0b-POSTS');
assert(Array.from({length:post.raw.length/6},(_,i)=>[post.raw[6*i],post.raw[6*i+1],post.raw[6*i+2]]).some(([x,y,z])=>Math.hypot(x-firstPost[0],z-firstPost[1])<.05&&y>2.01));
// The posts come from the actual emitted mesh. The four shoes are the
// visible woodland sequence from the wide road view. The near pair is
// independently visible in WA0039, with no intermediate post or blue stay.
const woodland=mesh('HOPE-BOUNDARY-FENCE-BOUNDARY-0a-POSTS'),footVertices=[];
for(let i=0;i<woodland.raw.length;i+=6){
 const s=station(woodland.raw[i],woodland.raw[i+2]);
 if(woodland.raw[i+1]<-.23&&s>=-20.1)footVertices.push(s);
}
const feet=[];
for(const s of footVertices.sort((a,b)=>a-b)){
 if(!feet.length||s-feet.at(-1)[1]>.15)feet.push([s,s]);
 else feet.at(-1)[1]=s;
}
const shoes=feet.map(([low,high])=>(low+high)/2);
assert.equal(shoes.length,1,'The gate-side span has the observed upright beside the pier');
assert(Math.abs(shoes[0]+halfOpening+.64)<.03,'The near upright stays 0.64 m from the pier face');
const nearBays=a.meshes.filter(o=>o.hopeFenceBay&&o.id.includes('BOUNDARY-0a'))
 .map(o=>o.hopeFenceBay).sort((a,b)=>a.start[0]-b.start[0]);
assert.equal(nearBays.length,2);
assert.deepEqual(Array.from(nearBays[0].end),Array.from(nearBays[1].start),'wire joins at the end post');
const stays=mesh('HOPE-BOUNDARY-FENCE-ENTRANCE-STAYS');
for(let i=0;i<stays.raw.length;i+=6)assert(station(stays.raw[i],stays.raw[i+2])>2,'no diagonal intersects the woodland end span');
const rods=mesh('HOPE-BOUNDARY-FENCE-PIER-REBAR'),heights=new Set();
for(let i=0;i<rods.raw.length;i+=6)if(station(rods.raw[i],rods.raw[i+2])<0&&rods.raw[i+1]>2.05)
 heights.add(Number(rods.raw[i+1].toFixed(3)));
assert.deepEqual([...heights].sort(),[2.16,2.18,2.19,2.23],'woodland cap has the tall tip and three shorter visible ends');
assert(gates.length===4&&gates.every(([o,raw])=>o.raw===raw));
const door=context.hopeDoorControls;for(const open of [true,false]){door.setStates({entranceGate:open});assert.equal(door.isOpen('entranceGate'),open);}
const prints=a.meshes.filter(o=>o.hopeEntrancePrint);
for(const o of prints){assert(o.raw.every(Number.isFinite));assert(a.canRender(o));}
for(const [p,key] of ['entryPierWoodland','entryPierClassroom'].entries()){
 const sides=prints.filter(o=>o.hopeEntrancePrint.key===key),levels=[],rad=[];
 const c=centres[p],along=[],offsets=[];
 for(const o of sides)for(let i=0;i<o.raw.length;i+=6){levels.push(o.raw[i+1]);rad.push(Math.hypot(o.raw[i]-c[0],o.raw[i+2]-c[1]));along.push(station(o.raw[i],o.raw[i+2]));offsets.push(depth(o.raw[i],o.raw[i+2]));}
 assert.equal(sides.length,8);assert(Math.abs(Math.max(...levels)-2.04)<1e-5);assert.equal(Math.min(...levels),-.25);
 assert(Math.max(...rad)<=Math.hypot(.18,.16)+1e-5,'weathered pier feet fit within the concrete column footprint');
 assert(Math.abs(Math.max(...along)-Math.min(...along)-geometry.piers.width)<1e-5,'the visible pier preserves the full width');
 assert(Math.abs(Math.max(...offsets)-Math.min(...offsets)-geometry.piers.depth)<1e-5,'the visible pier preserves the full depth');
 const innerFace=p===0?Math.max(...along):Math.min(...along);
 assert(Math.abs(innerFace-(p===0?-halfOpening:halfOpening))<1e-5,'the visible pier inner face meets the gate pivot');
}
load('hope-photo-measured-materials.js');
for(const o of prints)assert.equal(o.hopeMeasuredSurface.tile.key,o.hopeEntrancePrint.key);
assert.equal(panels[0].hopeMeasuredSurface.tile.width,256);
assert.equal(new Set(prints.map(o=>o.hopeMeasuredSurface.tile)).size,3);
const pole=mesh('HOPE-BOUNDARY-ENTRANCE-TIMBER-POLE');
assert.equal(pole.hopeMeasuredSurface.tile.key,'entrancePole');
const poleCenter=geometry.entrance.landmarks.timberPole.center;
assert(Math.abs(depth(...poleCenter))<1e-6,'wooden pole is on the fence axis');
const straps=mesh('HOPE-BOUNDARY-FENCE-PIER-STRAPS');
const nearGateBays=[['woodland','end'],['classroom','start']];
function reachesConnection(mesh,at){
 for(let i=0;i<mesh.raw.length;i+=6){
  if(Math.hypot(mesh.raw[i]-at[0],mesh.raw[i+2]-at[1])<.042)return true;
 }
 return false;
}
load('hope-photo-fence-weave.js');
const bays=a.meshes.filter(o=>o.hopeFenceBay);
assert(bays.length>=5&&bays.length<=9);
for(const bay of bays){
 const cloth=mesh(bay.id+'-WOVEN'), desc=bay.hopeFenceBay;
 assert(cloth.raw.every(Number.isFinite));
 assert(desc.width>=.14&&desc.width<=.19&&desc.rows===10);
 for(const [side,edge] of nearGateBays){
  const at=connections[side],point=desc[edge];
  if(Math.hypot(point[0]-at[0],point[2]-at[1])<.01){
   assert([bay,cloth,straps].every(part=>reachesConnection(part,at)),'coarse and woven fence touch the pier strap');
   nearGateBays.splice(nearGateBays.findIndex(pair=>pair[0]===side),1);
   break;
  }
 }
 const eye=[bay.hopeFenceLod.x,1.7,bay.hopeFenceLod.z+1];
 for(const [mode,near,woven] of [['low',true,false],['balanced',true,false],['high',true,true],['high',false,false],['low',true,false]]){
  a.fenceEye(near?eye:[eye[0],eye[1],eye[2]+30],mode);
  assert.equal(a.canRender(cloth),woven);assert.equal(a.canRender(bay),!woven);
 }
}
assert.equal(nearGateBays.length,0,'Both outside faces join the fence in both render variants');
assert.equal(camera,JSON.stringify(a.v15Store.exportObject().views));
console.log('Entrance fabric passed: photograph-registered sign, relieved fabric, banner tied to the first post, exact pier dimensions, joined fence surfaces, both gate states, and preserved saved views.');
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);

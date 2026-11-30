// Execute the real model and proposal geometry. Four selected model trees are
// removed only in the proposal, with exact retained geometry and baseline restoration.
const fs=require('fs'),path=require('path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
new Function('require','__dirname','process',harness+String.raw`
const assert=require('node:assert/strict'),crypto=require('node:crypto'),a=context.__audit;
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-garden-context.js'),'utf8'),context);
const plain=x=>JSON.parse(JSON.stringify(x));
const hash=raw=>{const bytes=Float64Array.from(raw);return crypto.createHash('sha256').update(Buffer.from(bytes.buffer)).digest('hex');};
const original=a.meshes.map(o=>({o,raw:o.raw,hidden:o.hidden}));
const treeMeshes=original.filter(({o})=>o.cat==='trees'||o.v13Tree||/forest/i.test(o.id));
assert(treeMeshes.length>0,'model trees must be exercised');
const treeHashes=treeMeshes.map(({o})=>({o,hash:hash(o.raw),alpha:o.alpha,col:plain(o.col),n:o.n}));
const trunks=plain(context.hopeGeometryV33.getTreeInventory());
const polygon=plain(context.hopeR28Vegetation.getReport().forestPolygon);
assert(trunks.length>13&&polygon.length>=3);
const inventoryBefore=JSON.stringify(trunks);
vm.runInContext(fs.readFileSync(path.join(__dirname,'td-outdoor-vegetation.js'),'utf8'),context);
const vegetation=context.hopeTDVegetation;assert(vegetation);
const selectedIds=['FOREST-DENSITY-09','FOREST-DENSITY-28','FOREST-DENSITY-34','FOREST-DENSITY-36'];
assert.deepEqual(plain(vegetation.getReport().trees.map(t=>t.id)).sort(),selectedIds);
assert(vegetation.getReport().trees.every(t=>t.provenanceClass==='forest-representation'));
vm.runInContext(fs.readFileSync(path.join(__dirname,'td-outdoor-geometry.js'),'utf8'),context);
const g=context.TD_OUTDOOR_GEOMETRY;assert(g);
const field=plain(g.pitchCorners||g.pitch.corners||[[g.pitch.x0,g.pitch.z0],[g.pitch.x1,g.pitch.z0],[g.pitch.x1,g.pitch.z1],[g.pitch.x0,g.pitch.z1]]);
const width=Math.hypot(field[1][0]-field[0][0],field[1][1]-field[0][1]),length=Math.hypot(field[2][0]-field[1][0],field[2][1]-field[1][1]);
const fieldBounds={x0:Math.min(...field.map(p=>p[0])),x1:Math.max(...field.map(p=>p[0])),z0:Math.min(...field.map(p=>p[1])),z1:Math.max(...field.map(p=>p[1]))};
assert.deepEqual([width,length].sort((a,b)=>a-b),[20,40],'garden pitch is 40 by 20 metres');assert.equal(width*length,800);
assert.equal(g.visible,false);assert(g.objects.every(o=>o.hidden&&o.cat==='landscape'&&o.id.startsWith('TD-')));
let vertices=0;
for(const o of g.objects){assert(o.raw.length>0);for(const v of o.raw)assert(Number.isFinite(v));vertices+=o.raw.length/6;}
function preserved(phase){
 for(const {o,raw,hidden}of original){assert.equal(o.raw,raw,phase+': source mesh buffer retained');const pair=vegetation.getPairs().find(p=>p.source===o);assert.equal(o.hidden,vegetation.getReport().enabled&&pair?true:hidden,phase+': source visibility restored or selectively replaced');}
 for(const {o,hash:h,alpha,col,n}of treeHashes){assert.equal(hash(o.raw),h,phase+': tree vertices unchanged');assert.equal(o.alpha,alpha,phase+': tree alpha unchanged');assert.deepEqual(plain(o.col),col,phase+': tree colour unchanged');assert.equal(o.n,n,phase+': tree triangle count unchanged');}
 assert.equal(JSON.stringify(plain(context.hopeGeometryV33.getTreeInventory())),inventoryBefore,phase+': tree centres, sizes and identity unchanged');
 for(const p of vegetation.getPairs()){const expected=[];let cursor=0;for(const r of p.ranges){assert(selectedIds.includes(r.tree));assert.equal(r.start%18,0);assert.equal(r.end%18,0);for(let i=cursor;i<r.start;i++)expected.push(p.source.raw[i]);cursor=r.end;}for(let i=cursor;i<p.source.raw.length;i++)expected.push(p.source.raw[i]);assert.equal(hash(p.mesh.raw),hash(expected),'every retained triangle is exact; no spatial clipping');assert.equal(p.mesh.hidden,!vegetation.getReport().enabled,'retained-only batches appear only in proposal');}
}
preserved('initial');
g.setVisible(true);assert(vegetation.setVisible(true));assert.equal(vegetation.getReport().error,null);assert.equal(vegetation.getReport().proposedRemovalCount,4);assert(g.objects.every(o=>!o.hidden));preserved('visible');
const learningPart=('learning' in g.getParts())?'learning':'garden';g.setPart(learningPart,false);assert(g.objects.filter(o=>o.tdPart===learningPart).every(o=>o.hidden));assert(g.objects.filter(o=>o.tdPart==='pitch').every(o=>!o.hidden));preserved('learning disabled');g.setPart(learningPart,true);
vegetation.setVisible(false);g.setVisible(false);assert(g.objects.every(o=>o.hidden));preserved('closed');
const count=a.meshes.length;context.installTDOutdoorGeometry();assert.equal(a.meshes.length,count);
for(let i=0;i<3;i++){g.setVisible(true);vegetation.setVisible(true);vegetation.setVisible(false);g.setVisible(false);}assert.equal(a.meshes.length,count,'repeated toggles do not add meshes');
function pointInPoly(x,z,poly=polygon){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
// The corrected playing area belongs in the labelled rear garden, not the woodland.
let woodlandPoints=0;
for(let i=0;i<=20;i++)for(let j=0;j<=20;j++){const x=fieldBounds.x0+(fieldBounds.x1-fieldBounds.x0)*i/20,z=fieldBounds.z0+(fieldBounds.z1-fieldBounds.z0)*j/20;if(pointInPoly(x,z)&&pointInPoly(x,z,field))woodlandPoints++;}
assert.equal(woodlandPoints,0,'football must no longer occupy the woodland');assert.deepEqual(fieldBounds,{x0:3,x1:43,z0:63,z1:83},'field occupies the revised rear garden context');assert(fieldBounds.x1<45.6,'garden entrance/eastern toilet access remains clear');
// Check actual veranda/apron triangle footprints, not only classroom wall bounds.
function polygonsOverlap(tri,rect){
 const axes=[];
 for(const poly of [tri,rect])for(let i=0;i<poly.length;i++){const q=poly[(i+1)%poly.length],p=poly[i];axes.push([-(q[1]-p[1]),q[0]-p[0]]);}
 for(const axis of axes){if(Math.hypot(...axis)<1e-10)continue;const p=tri.map(v=>v[0]*axis[0]+v[1]*axis[1]),q=rect.map(v=>v[0]*axis[0]+v[1]*axis[1]);if(Math.max(...p)<=Math.min(...q)+1e-7||Math.max(...q)<=Math.min(...p)+1e-7)return false;}
 return true;
}
const accessMeshes=original.filter(({o})=>!o.hidden&&/^EX-B/.test(o.id)&&/veranda_floor|veranda_nosing|PORCH-FLOOR|ACCESS-APRONS|ACCESS-STEPS|ENTRY-STEPS|PORCH-STEPS/i.test(o.id));
assert(accessMeshes.length>0,'Block B veranda/access geometry must be checked');
for(const {o}of accessMeshes)for(let k=0;k<o.raw.length;k+=18){const tri=[0,6,12].map(d=>[o.raw[k+d],o.raw[k+d+2]]);const area=Math.abs((tri[1][0]-tri[0][0])*(tri[2][1]-tri[0][1])-(tri[1][1]-tri[0][1])*(tri[2][0]-tri[0][0]));if(area>1e-8)assert(!polygonsOverlap(tri,field),'pitch must not overlap existing veranda/steps/apron: '+o.id);}
function rectDistance(t,r){const dx=Math.max(r.x0-t.x,0,t.x-r.x1),dz=Math.max(r.z0-t.z,0,t.z-r.z1);return Math.hypot(dx,dz)-(t.trunkRadius||.10);}
function fieldDistance(t){let d=Infinity;for(let i=0;i<field.length;i++){const p=field[i],q=field[(i+1)%field.length],dx=q[0]-p[0],dz=q[1]-p[1],u=Math.max(0,Math.min(1,((t.x-p[0])*dx+(t.z-p[1])*dz)/(dx*dx+dz*dz)));d=Math.min(d,Math.hypot(t.x-p[0]-u*dx,t.z-p[1]-u*dz));}return(pointInPoly(t.x,t.z,field)?-d:d)-(t.trunkRadius||.1);}
const trunkClearances=trunks.map(t=>({id:t.id,d:fieldDistance(t)}));
const nearest=trunkClearances.reduce((a,b)=>a.d<b.d?a:b);
const actualConflicts=trunkClearances.filter(t=>t.d<=0).map(t=>t.id).sort(),declaredConflicts=plain(g.treeConflicts||[]).map(t=>t.id).sort();
assert.equal(actualConflicts.length,0,'garden pitch avoids every modelled trunk');assert.deepEqual(declaredConflicts,actualConflicts,'no stale woodland tree conflicts remain');
for(const t of [...(g.treeConflicts||[]),...(g.nearTrunkChecks||[])]){const source=trunks.find(p=>p.id===t.id);assert(source,'declared tree exists');assert(Math.hypot(source.x-t.x,source.z-t.z)<.001,'tree marker matches actual model centre');}
for(const t of g.nearTrunkChecks||[]){const d=trunkClearances.find(p=>p.id===t.id).d;assert(d>0&&Math.abs(d-t.clearance)<.02,'near-touchline clearance is accurate');}
assert(!g.objects.some(o=>/tree-check-marker/.test(o.id)),'old woodland football conflict rings removed');
const retainedTrunks=trunks.filter(t=>!selectedIds.includes(t.id));
const stations=plain(g.learningStations||[]);assert(stations.length>=7,'forest has counting,leaf,soil andwormlearning stations');
const types=stations.map(s=>(s.type||s.id||'').toLowerCase()).join(' ');for(const pattern of [/count/,/lea/,/soil/,/worm/,/bird/,/crop|garden|herb/,/table|learn/])assert(pattern.test(types),'required forest learning activity: '+pattern);
let minimumStationTrunkClearance=Infinity;for(const station of stations){const r=station.bounds;assert(r,'learning station footprint supplied');assert(pointInPoly(station.x,station.z),'station uses existing forest setting');assert(!polygonsOverlap(field,[[r.x0,r.z0],[r.x1,r.z0],[r.x1,r.z1],[r.x0,r.z1]]),'forest learning is separate from football');for(const t of retainedTrunks){const d=rectDistance(t,r);minimumStationTrunkClearance=Math.min(minimumStationTrunkClearance,d);assert(d>0,'learning station '+station.id+' avoids trunk '+t.id);}}
const goals=g.objects.filter(o=>/goal-frame/.test(o.id));assert(goals.length>0,'goals remain modelled');
// Low-height goal-frame triangles are actual goal geometry, not a proxy for the field.
let nearestGoal=Infinity;
for(const o of goals)for(let k=0;k<o.raw.length;k+=18){
 const v=[0,6,12].map(d=>[o.raw[k+d],o.raw[k+d+1],o.raw[k+d+2]]);
 const r={x0:Math.min(...v.map(p=>p[0])),x1:Math.max(...v.map(p=>p[0])),z0:Math.min(...v.map(p=>p[2])),z1:Math.max(...v.map(p=>p[2]))};
 for(const t of trunks){const d=rectDistance(t,r);nearestGoal=Math.min(nearestGoal,d);assert(d>0,'goal frame must avoid modelled trunk '+t.id);}
}
for(const bench of g.benches){const r=bench.bounds;assert(r,'bench footprint supplied');assert(!polygonsOverlap(field,[[r.x0,r.z0],[r.x1,r.z0],[r.x1,r.z1],[r.x0,r.z1]]),'seating must remain outside playing area');for(const t of retainedTrunks)assert(rectDistance(t,r)>0,'bench avoids retained modelled trunk '+t.id);}
const buildings=[[15,8,21.85,36.5],[52.53,9,58.93,37.5],[-11.57,45.18,-1.47,54.08],[34.13,36.98,43.53,41.79],[49.69,71.47,55.39,75.47]];
for(const b of buildings)assert(!polygonsOverlap(field,[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]]),'pitch must not cover an existing building');
// Cross-engine leaf Float32 rounding is accepted, while real geometry changes
// still fail closed before any source batch is hidden or retained mesh created.
function validationTrial(delta){
 // This archived snapshot exercises the fallback used by earlier model files.
 // Current meshes above carry the exact spans from their own quality profile.
 const reference=JSON.parse(fs.readFileSync(path.join(__dirname,'td-outdoor-vegetation-ranges.json'),'utf8'));
 const sources=reference.batches.map(batch=>{
  const raw=new Float32Array(batch.length);
  for(const sample of batch.samples)raw.set(sample.values,sample.i);
  return {id:batch.id,hidden:false,raw};
 });
 const originalCount=sources.length;
 const target=sources.find(o=>o.id==='V14-TREES-leaf0');target.raw[3]+=delta;
 const sandbox={console:{warn(){}},Float32Array,Uint8Array,Math,hopeGeometryV33:{getTreeInventory:()=>plain(trunks)},hopePhotoCorrectionScene:{meshes:sources,pushRuntimeMesh(id,cat,col,alpha,raw){const o={id,cat,col,alpha,raw};sources.push(o);return o;},refresh(){}}};sandbox.window=sandbox;vm.createContext(sandbox);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'td-outdoor-vegetation.js'),'utf8'),sandbox);
 const okay=sandbox.hopeTDVegetation.setVisible(true);return {okay,report:sandbox.hopeTDVegetation.getReport(),sources,originalCount};
}
const rounded=validationTrial(2e-7);assert(rounded.okay,'sub-micrometre Float32 leaf rounding permits whole-tree preview');assert.equal(rounded.report.error,null);
const altered=validationTrial(.1);assert.equal(altered.okay,false,'changed source geometry fails closed');assert(altered.report.error.includes('geometry mismatch'));assert(altered.sources.every(o=>!o.hidden),'rejected geometry leaves every source visible');assert.equal(altered.sources.length,altered.originalCount,'rejected geometry creates no remnant');
console.log(JSON.stringify({pass:true,meshes:g.objects.length,vertices,triangles:vertices/3,pitch:g.pitch,width,length,forestTreeCount:trunks.filter(t=>t.provenanceClass==='forest-representation').length,checkedTreeMeshBatches:treeMeshes.length,checkedAccessMeshes:accessMeshes.length,woodlandPoints,declaredTreeConflicts:declaredConflicts,learningStations:stations,minimumStationTrunkClearance,nearTrunkChecks:plain(g.nearTrunkChecks||[]),minimumPlayingTrunkClearance:nearest,minimumGoalTrunkClearance:nearestGoal,fourProposedWholeTreeRemovals:vegetation.getReport(),retainedVegetationExact:true,originalGeometryPreserved:true}));
`)(require,__dirname,process);

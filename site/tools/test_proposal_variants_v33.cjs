const fs=require('fs'),vm=require('vm'),assert=require('assert');
const root=__dirname,inputs=JSON.parse(fs.readFileSync(root+'/proposal_test_inputs.json','utf8'));
const treesBefore=JSON.stringify(inputs.trees),sourceBefore=JSON.stringify(inputs.meshes),events=[];
const context={console,Float32Array,Math,JSON,Object,Array,Set,Error,CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail}},
 meshes:inputs.meshes.map(m=>({...m,raw:new Float32Array(m.raw)})),v13TreeInventory:inputs.trees,
 entities:{proposal:{name:'Legacy',pos:[36.25,5.4,4.4]}},views:{extension:{t:[36.25,1.6,4.4]}},pickFootprints:[['proposal',[23.85,48.65,.7,10.8]]],state:{existing:true,proposed:false,tanks:true,trees:true,furniture:true,roof:true},v8Only:false,walkBarrierCache:{},v8Info:{},
 document:{getElementById(){return null}},window:{dispatchEvent(e){events.push(e)}},
 syncCompare(){},redrawNow(){},v8Wake(){},v10RoofDepthBias(){return 0},
 canRender(o){return o.cat!=='proposed'||this?.state?.proposed!==false},
 pushRuntimeMesh(id,cat,color,alpha,raw,roof,photoOnly){const m={id,cat,alpha,raw:new Float32Array(raw),roof,photoOnly,col:[1,1,1],n:raw.length/6};context.meshes.push(m);return m;},
 addQuad(a,p,q,r,s,n){for(const v of [p,q,r,p,r,s])a.push(...v,...n)},
 boxRaw(x0,y0,z0,x1,y1,z1){const a=[x0,y0,z0],b=[x0,y1,z0],c=[x1,y1,z0],d=[x1,y0,z0],e=[x0,y0,z1],f=[x0,y1,z1],g=[x1,y1,z1],h=[x1,y0,z1],out=[];context.addQuad(out,a,b,c,d,[0,0,-1]);context.addQuad(out,e,h,g,f,[0,0,1]);context.addQuad(out,a,e,f,b,[-1,0,0]);context.addQuad(out,d,c,g,h,[1,0,0]);context.addQuad(out,b,f,g,c,[0,1,0]);context.addQuad(out,a,d,h,e,[0,-1,0]);return out;}
};
const runtimeSourceBefore=JSON.stringify(context.meshes.map(m=>({id:m.id,raw:Array.from(m.raw)})));
vm.createContext(context);vm.runInContext(fs.readFileSync(root+'/proposal_variants_v33.js','utf8'),context);
const api=context.window.hopePlanningOptions;
assert.equal(api.getState().selected,'existing');assert.equal(api.getState().built,false);
api.setOption('A');assert.equal(context.entities.proposal.name,'Option A · Three-classroom study');assert(Math.abs(context.pickFootprints[0][1][0]-24.4)<1e-8);assert(Math.abs(context.views.extension.t[2]-6.847528418709988)<1e-7);const count=context.meshes.length;api.build();assert.equal(context.meshes.length,count,'idempotent build');
const opts=api.getOptions();assert.equal(opts.length,2);const metrics=[];
function bounds(m){const out=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<m.raw.length;i+=6)for(let k=0;k<3;k++){out[k]=Math.min(out[k],m.raw[i+k]);out[k+3]=Math.max(out[k+3],m.raw[i+k]);}return out;}
const near=(a,b)=>Math.abs(a-b)<2e-5;
for(const opt of opts){
 const ms=context.meshes.filter(m=>m.v33PlanVariant===opt.key),roof=ms.find(m=>m.id.endsWith('main-roof')),canopy=ms.find(m=>m.id.endsWith('veranda-canopy'));
 const rb=bounds(roof),floor=bounds(ms.find(m=>m.id.endsWith('-floor')&&!m.id.includes('veranda'))),cb=bounds(canopy);
 assert(near(floor[0],opt.walls[0])&&near(floor[2],opt.walls[1])&&near(floor[3],opt.walls[2])&&near(floor[5],opt.walls[3]),'exact floor footprint');
 assert(near(rb[0],opt.roof[0])&&near(rb[2],opt.roof[1])&&near(rb[3],opt.roof[2])&&near(rb[5],opt.roof[3]),'exact main roof bounds');
 assert(near(cb[2],opt.walls[3])&&near(cb[5],opt.walls[3]+opt.verandaDepth),'exact veranda depth');
 assert(near(rb[4],5.12),'source roof ridge height retained');
 const cfg=vm.runInContext('v33PlanSource',context).find(x=>x.option===opt.key);let openings=0;
 for(const door of cfg.doors){
  const lo=door.opening[0],hi=door.opening[1],z=door.wall_y+(door.face==='rear'?.1:-.1),y=1.0;
  const wall=ms.filter(m=>m.id.includes('-wall-')).map(bounds);
  for(const x of [lo+.02,(lo+hi)/2,hi-.02])assert(!wall.some(b=>x>b[0]+1e-5&&x<b[3]-1e-5&&y>b[1]+1e-5&&y<b[4]-1e-5&&z>b[2]+1e-5&&z<b[5]-1e-5),'real gap through wall');
  const leaf=ms.find(m=>m.id.endsWith(door.face+'-door-'+door.room+'-open-leaf'));const lb=bounds(leaf);
  assert(near(lb[5]-lb[2],1.10),'outward leaf width');openings++;
 }
 assert.equal(openings,6);assert(opt.treeConflicts.length>0,'current HTML trees, not stale DXF tree positions');
 for(const m of ms){assert(m.raw.every(Number.isFinite),'finite geometry');assert(m.raw.length%18===0,'complete triangles');}
 metrics.push({option:opt.key,meshCount:ms.length,vertices:ms.reduce((n,m)=>n+m.n,0),wallBounds:opt.walls,mainRoofBounds:[rb[0],rb[2],rb[3],rb[5]],ridgeHeight:rb[4],doorOpenings:openings,treeConflicts:opt.treeConflicts});
}
api.setOption('A');assert(context.meshes.filter(m=>m.v33PlanVariant==='A').every(m=>context.canRender(m)),'selectedAvisible');assert(context.meshes.filter(m=>m.v33PlanVariant==='B').every(m=>!context.canRender(m)),'unselectedBhidden');
api.setOption('B');assert.equal(api.getState().selected,'B');assert.equal(context.entities.proposal.name,'Option B · Three-classroom study');assert(Math.abs(context.pickFootprints[0][1][0]-23.35)<1e-8);assert(Math.abs(context.views.extension.t[2]-9.15)<1e-7);delete context.entities;api.setOption('A');assert(Math.abs(context.pickFootprints[0][1][0]-24.4)<1e-8);assert(Math.abs(context.views.extension.t[2]-6.847528418709988)<1e-7);api.setOption('B');assert.equal(context.state.proposed,true);
api.setOption('existing');assert.equal(context.state.proposed,false);assert.equal(api.getState().selected,'existing');
assert.equal(JSON.stringify(context.meshes.slice(0,inputs.meshes.length).map(m=>({id:m.id,raw:Array.from(m.raw)}))),runtimeSourceBefore,'actual runtime source roof buffers unchanged');
assert.equal(JSON.stringify(inputs.trees),treesBefore,'existing trees unchanged');assert.equal(JSON.stringify(inputs.meshes),sourceBefore,'original supplied mesh arrays unchanged');
assert(!context.canRender(context.meshes[0]),'legacy proposal hidden');
const report={passed:true,checks:['default existing','idempotent lazy construction','exact R15 floor/roof/canopy footprints','source roof heights retained','six true two-sided wall door openings in both variants','outward nominal 1.10m leaves','finite complete triangles','current tree intersections reported','all trees/source input unchanged','legacy proposals hidden','only selected variant visible','actual source runtime roof buffers unchanged','proposal entity follows selection','pick footprint and extension view update even without entities metadata'],options:metrics,sourceExistingChanged:false};
fs.writeFileSync(root+'/proposal_variants_review.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:true,options:metrics.map(x=>({option:x.option,meshes:x.meshCount,doorOpenings:x.doorOpenings,treeConflicts:x.treeConflicts}))},null,2));

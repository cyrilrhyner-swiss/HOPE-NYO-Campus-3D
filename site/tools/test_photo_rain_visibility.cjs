// Runs the actual viewer scripts through the shared DOM mock. This checks
// layer/state isolation; browser QA is still needed for final appearance.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
harness=harness.replace('setNavigationMode,openCompare,closeCompare,','setNavigationMode,openCompare,closeCompare,setComparePhoto,');
const checks=String.raw`
const assert=require('node:assert/strict'),crypto=require('node:crypto'),a=context.__audit;
for(const f of ['hope-photo-building-details.js','hope-photo-teacher-repair.js','hope-photo-a-veranda-repair.js','hope-photo-storage-bands.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+f),'utf8'),context);
assert(context.hopePhotoAVerandaRepair&&context.hopePhotoStorageBands?.initialized,'combined canopy and paint corrections initialized');
context.dispatchEvent({type:'DOMContentLoaded'});
const rain=context.HopeRainModel,ui=context.HopeRainUI,api=context.__rainApi;
assert(rain&&ui&&api,'actual rain model and UI initialized');
const digest=raw=>raw?crypto.createHash('sha256').update(Buffer.from(raw.buffer,raw.byteOffset,raw.byteLength)).digest('hex'):null;
const source=a.meshes.map(o=>({o,raw:o.raw,hash:digest(o.raw),col:o.col&&JSON.stringify(o.col)}));
const saved=JSON.stringify(a.v15Store.exportObject().views),proposed=a.meshes.filter(o=>/^HOPE-RAIN-[AB]-/.test(o.id));
assert(proposed.length>50,'covers complete proposal drainage families');
for(const o of proposed)assert.equal(o.hopeRain?.proposed,true,'proposal membership includes '+o.id);
const existing=a.meshes.filter(o=>o.hopeRain?.physical||/^HOPE-RAIN-overflow-/.test(o.id));
assert(existing.length>5,'existing catchment, flow and tank overflow meshes present');
assert(!a.meshes.some(o=>o.id==='HOPE-RAIN-overflow-RT01'),'user-confirmed absent RT01 blue standpipe is not built');
for(const id of ['RT02','RT03'])assert(a.meshes.some(o=>o.id==='HOPE-RAIN-overflow-'+id),id+' geometry is retained');
for(const variant of ['A','B'])assert.equal(rain.getData().variants[variant].routes.find(r=>r.id==='overflow-RT01').drawingAbsent,true,'capacity bookkeeping retains the absent-outlet flag');
assert(a.meshes.some(o=>o.id==='R28-RT01-COLLECTOR-ESTIMATED'),'dark existing RT01 roof collector is retained');
for(const o of existing)assert(!o.hopeRain?.proposed,'existing drainage is not proposal-only '+o.id);
const kinds=new Set(proposed.map(o=>o.hopeRain.kind));
for(const kind of ['gutter','endPlate','bracket','arrow','conceptPipe','fitting','elbow','flow','indicative strainer'])assert(kinds.has(kind),'classifies '+kind);
const counts={};
for(const variant of ['A','B']){
 ui.setVisible(true);rain.setVariant(variant);rain.setAnimating(true);
 assert.equal(a.state.proposed,true,'enabling rain outside comparison activates proposal');
 const before=proposed.filter(o=>a.canRender(o));assert(before.length>30,'proposal variant has rendered drainage '+variant);
 assert(before.every(o=>o.hopeRain.variant===variant),'only selected variant renders');
 const retained=existing.filter(o=>a.canRender(o));assert(retained.some(o=>o.hopeRain.physical),'actual catchment flow visible');assert(retained.some(o=>o.hopeRain.kind==='overflow'),'tank overflow visible');
 a.openCompare('oct26_b_overview');assert.equal(a.state.proposed,false,'photo mode hides new block');
 assert(!proposed.some(o=>a.canRender(o)),'no proposed drainage in reported facade photo '+variant);
 for(const o of retained)assert(a.canRender(o),'existing drain retained during comparison '+o.id);
 a.setComparePhoto('oct26_a_overview',true);assert(!proposed.some(o=>a.canRender(o)),'photo switching does not leak proposal drainage');
 for(const key of ['oct26_a_corner','oct26_passage','oct26_storage_tank']){
  a.setComparePhoto(key,true);
  for(const route of context.hopePhotoAVerandaRepair.drainage){
   const pipe=a.meshes.find(o=>o.id===route.id);assert(a.canRender(pipe),'adjusted existing collector remains visible in '+key);
   assert(a.meshes.find(o=>o.id===route.source).hidden,'retired pipe never renders twice');
  }
  assert(!proposed.some(o=>a.canRender(o)),'no proposal pipes in '+key);
 }
 a.state.proposed=true;assert(!proposed.some(o=>a.canRender(o)),'comparison guard also blocks stale proposal=true');a.state.proposed=false;
 ui.setVisible(false);ui.setVisible(true);rain.setAnimating(true);
 assert.equal(a.state.proposed,false,'Pipes on in photo mode never activates 2027 building');
 assert(!proposed.some(o=>a.canRender(o)),'Pipes on in photo mode never activates 2027 pipes');
 for(const o of retained)assert(a.canRender(o),'existing drain remains usable with Pipes on '+o.id);
 a.closeCompare();assert.equal(a.state.proposed,true,'closing photo comparison restores prior proposal');
 assert.equal(rain.getAnimationState().visible,true,'enabled rain overlay remains enabled after comparison');
 assert(proposed.some(o=>a.canRender(o)),'proposal drainage returns outside comparison');
 counts[variant]=before.length;
}
// Entering and leaving photo comparison preserves an intentionally disabled overlay.
ui.setVisible(false);const prior=a.state.proposed;a.openCompare('oct26_b_overview');a.closeCompare();
assert.equal(a.state.proposed,prior,'prior proposal state restored with overlay off');
assert.equal(rain.getAnimationState().visible,false,'disabled rain overlay remains disabled');
assert(!proposed.some(o=>a.canRender(o)),'disabled proposal drainage stays hidden');
for(const m of source){assert.equal(m.o.raw,m.raw,'visibility does not replace source buffers');assert.equal(digest(m.o.raw),m.hash,'visibility does not alter geometry');assert.equal(m.o.col&&JSON.stringify(m.o.col),m.col,'visibility does not recolor materials');}
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved,'visibility never alters saved camera records');
console.log(JSON.stringify({pass:true,proposalMeshes:proposed.length,drainageKinds:[...kinds].sort(),visibleByVariant:counts,existingMeshCount:existing.length,photoSwitchAndRainToggleSafe:true,priorStateRestored:true,geometryAndSavedCamerasUnchanged:true}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);

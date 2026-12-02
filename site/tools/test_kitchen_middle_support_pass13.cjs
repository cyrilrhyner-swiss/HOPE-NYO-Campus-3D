'use strict';
// Runs the real current application twice, with the historical repair module
// versus the bounded middle-post trial. No browser/pixel correctness claim.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const baselineBlob='07f728a4f770cd4064eba71c5ddaa314afc70d3b';
const baseline=execFileSync('git',['show',baselineBlob],{cwd:path.join(__dirname,'..'),encoding:'utf8'});
const current=fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-kitchen-repair.js'),'utf8');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
harness=harness.replace('window.__audit={meshes','window.__audit={materialFor,photoMeta:v15PhotoMeta,photoDefaults:v17PhotoDefaults,treeInventory:v13TreeInventory,meshes').replace('timeout:30000','timeout:90000').replace('Math,Date,Map,Set','Math,Date:TestDate,Map,Set');
const snapshot=String.raw`
const crypto=require('node:crypto'),a=context.__audit;
for(const file of ['hope-photo-building-details.js','hope-photo-exterior-bands.js','hope-photo-roof-details.js','hope-photo-kitchen-repair.js','hope-photo-landscape.js','hope-photo-garden-context.js','hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js','hope-photo-door-evidence.js']){
 const src=file==='hope-photo-kitchen-repair.js'?repairSource:fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8');
 vm.runInContext(src,context,{filename:file,timeout:90000});
}
const plain=x=>JSON.parse(JSON.stringify(x));
const cameras={};for(const key of ['wa27_0020','wa27_0021','wa27_0026','wa27_0027']){a.openCompare(key);cameras[key]=plain(context.hopeCameraFitBridge.state().pose);}
const source=a.meshes.find(o=>o.id==='R28-KITCHEN-VERANDA-POST--6.6');
const replacement=a.meshes.find(o=>o.id==='HOPE-PHOTO-KITCHEN-VERANDA-MIDDLE-PIER');
// Resolve the actual renderer material in both environments, including defaults.
a.materialFor(source);if(replacement)a.materialFor(replacement);
// The archived repair predates the operable window registry. Its runtime
// links point back to live meshes; window behavior has its own integration
// test. Compare geometry and render metadata for this middle-post check.
const runtimeKeys=new Set(['buf','raw','hopeClosedWindow','hopeSwungWindow']);
const describe=o=>{
 const flags={};for(const key of Object.keys(o).sort())if(!runtimeKeys.has(key))flags[key]=o[key];
 return {flags:plain(flags),rawHash:o.raw?crypto.createHash('sha256').update(Buffer.from(o.raw.buffer,o.raw.byteOffset,o.raw.byteLength)).digest('hex'):null};
};
return {meshes:a.meshes.map(o=>({id:o.id,...describe(o)})),sourceRaw:Array.from(source.raw),replacementRaw:replacement?Array.from(replacement.raw):null,
 cameras,photoMeta:plain(a.photoMeta),photoDefaults:plain(a.photoDefaults),trees:plain(a.treeInventory),record:plain(context.hopePhotoKitchenRepair)};
`;
// The bridge timestamps a pose whenever a comparison opens. Freeze this clock
// so a full record comparison remains meaningful across the two app startups.
class TestDate extends Date{constructor(...args){super(...(args.length?args:['2026-11-17T00:00:00.000Z']));}static now(){return Date.parse('2026-11-17T00:00:00.000Z');}}
function run(repairSource){return new Function('require','__dirname','repairSource','TestDate',harness+snapshot)(require,__dirname,repairSource,TestDate);}
const before=run(baseline),after=run(current);
const sourceId='R28-KITCHEN-VERANDA-POST--6.6',replacementId='HOPE-PHOTO-KITCHEN-VERANDA-MIDDLE-PIER';
const b=new Map(before.meshes.map(o=>[o.id,o])),a=new Map(after.meshes.map(o=>[o.id,o]));
assert.equal(a.size,b.size+1,'one new retained-source replacement only');
for(const [id,old]of b){
 assert(a.has(id),'all original mesh IDs retained: '+id);
 if(id===sourceId){const next=structuredClone(a.get(id));assert.equal(next.flags.hidden,true);delete next.flags.hidden;assert.deepEqual(next,old,'source raw and all source properties retained except hidden');}
 else assert.deepEqual(a.get(id),old,'unrelated mesh unchanged: '+id);
}
assert.deepEqual([...a.keys()].filter(id=>!b.has(id)),[replacementId]);
assert.equal(before.sourceRaw.length,after.replacementRaw.length);
let maxTranslationError=0;
for(let i=0;i<before.sourceRaw.length;i++){
 const expected=before.sourceRaw[i]+(i%6===0?-1.08:0);
 maxTranslationError=Math.max(maxTranslationError,Math.abs(after.replacementRaw[i]-expected));
 if(i%6!==0)assert.equal(after.replacementRaw[i],before.sourceRaw[i],'Y/Z/normals unchanged at '+i);
}
assert(maxTranslationError<1e-6,'X-only translation within Float32 rounding');
for(const key of ['cat','roof','photoOnly','alpha','col','kind','v8Material'])assert.deepEqual(a.get(replacementId).flags[key],b.get(sourceId).flags[key],'source render property preserved: '+key);
for(const key of Object.keys(a.get(replacementId).flags))assert(!/^(?:buf|buffer|bounds|bbox|center|centre|vertices|vbo)$/i.test(key),'no copied GPU/spatial cache: '+key);
assert.deepEqual(after.cameras,before.cameras,'all four kitchen cameras unchanged');
assert.deepEqual(after.photoMeta,before.photoMeta,'all original photo records unchanged');
assert.deepEqual(after.photoDefaults,before.photoDefaults,'all photo defaults unchanged');
assert.deepEqual(after.trees,before.trees,'complete planting inventory unchanged');
assert.deepEqual(after.record.cornerPosts,before.record.cornerPosts,'outer corner supports unchanged');
assert.deepEqual(after.record.openings,before.record.openings,'side opening definitions unchanged');
assert.deepEqual(after.record.created.filter(id=>id!==replacementId),before.record.created,'no bracket/strip or other added repair geometry');
assert.equal(after.record.middlePost.sourceX,-6.6);assert.equal(after.record.middlePost.trialX,-7.68);
const report={pass:13,passResult:true,baselineBlob,meshCountBefore:before.meshes.length,meshCountAfter:after.meshes.length,
 replacementId,sourceId,unchangedOtherMeshCount:before.meshes.length-1,maxTranslationError,
 invariants:['Every unrelated mesh raw hash and render metadata unchanged','Original middle source retained hidden with exact raw',
 'Replacement changes X only; Y/Z/normals/radius retained','Source category/material/alpha/roof/photoOnly retained',
 'No copied GPU handle or spatial cache','No new bracket or mint strip','All photo records/defaults and four kitchen cameras unchanged',
 'Complete planting inventory and outer support/opening definitions unchanged'],
 nativeReview:'Required separately; kitchen21 remains needs_work.'};
fs.writeFileSync(path.join(__dirname,'pass13_kitchen_middle_support_check.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));

'use strict';
// Exercise the published ledger UI against actual photo selection. No CSS-layout claim.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
harness=harness.replace('timeout:30000','timeout:90000');
const checks=String.raw`
const assert=require('node:assert/strict'),plain=x=>JSON.parse(JSON.stringify(x)),a=context.__audit;
const source=fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-position-review.js'),'utf8');
const ledger=JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/qa/photo-positioning-audit-81.json'),'utf8'));
const saved=plain(a.v15Store.exportObject());
const imported=ledger.savedCameraImport;
assert.equal(imported.snapshots.length,7);
assert.equal(new Set(imported.snapshots.map(file=>file.sha256)).size,7);
assert(imported.snapshots.every(file=>file.views===85&&file.deletions===0));
assert.equal(imported.editedOnImportDate,11);
assert.equal(Object.keys(imported.records).length,imported.newerSavedRecords);
const changedKeys=Object.keys(imported.records).filter(key=>imported.records[key].effect==='changed_view');
assert.equal(changedKeys.length,imported.effectiveActiveChanges);
assert.equal(imported.records.oct26_a_oblique.effect,'same_view');
vm.runInContext(source,context);const review=context.hopePhotoPositionReview;
assert(review);assert.deepEqual(plain(review.data.counts),ledger.counts);assert.equal(review.data.total,ledger.denominator);assert.equal(review.data.percent,ledger.confirmedGoodPercent);
assert.equal(Object.keys(review.data.photos).length,ledger.denominator);
for(const row of ledger.photos){const item=plain(review.statusFor(row.key));if(row.active!==false){assert(item.active);assert.equal(item.status,row.status);assert.equal(item.previousVisualReview===true,changedKeys.includes(row.key));}else{assert.equal(item.active,false);assert.equal(item.status,'reference');}}
assert.equal(ids.get('hopePositionCount').textContent,ledger.counts.good+'/'+ledger.denominator+' photos');
assert.equal(ids.get('hopePositionPercent').textContent,Number(ledger.confirmedGoodPercent.toFixed(2))+'% good');
const cameraBasis=imported.effectiveActiveChanges+' saved camera angles were updated. The totals reflect the last visual checks.';
assert.equal(ids.get('hopePositionCameraBasis').textContent,cameraBasis);
assert(ids.get('hopePositionReview').title.includes('local adjustments are separate'));
for(const [key,text,status,prefix]of [
 ['p_0518_0066','Position checked','good','Published: '],
 ['oct26_a_oblique','Position checked','good','Published: '],
 ['oct26_storage_tank','Position checked','good','Previous visual review · '],
 ['wa27_0025','Needs adjustment','needs_work','Previous visual review · '],
 ['wa27_0021','Position checked','good','Previous visual review · '],
 ['p_0515_0046','Not yet verified','unverified','Published: ']
]){
 a.openCompare(key);assert.equal(ids.get('hopePositionStatus').textContent,prefix+text);assert.equal(ids.get('hopePositionReview').dataset.quality,status);assert.equal(ids.get('hopePositionReview').hidden,false);
 // A camera save/tick does not make an unverified photo good.
 assert.equal(review.statusFor(key).status,status);
}
const checklist=fs.readFileSync(path.join(__dirname,'../dist/photo-abgleich.html'),'utf8');
assert(checklist.includes(cameraBasis),'the checklist labels the basis of the review totals');
const cards=[...checklist.matchAll(/<article id="([^"]+)" class="card">([\s\S]*?)<\/article>/g)];
assert.equal(cards.length,13,'no field check was removed by a saved view update');
assert.deepEqual(cards.filter(card=>card[2].includes('Saved camera updated. The field check remains open.')).map(card=>card[1]).sort(),[
 'oct26_office_tank','oct26_video_rt02_trees','wa27_0015','wa27_0025'
]);
for(const key of ['oct26_kitchen_cooking','oct26_kitchen_flues']){
 assert.equal(imported.records[key].effect,'archived');
 assert.equal(review.statusFor(key).active,false);
 assert(!checklist.includes('align='+key),'archived source remains excluded from the checklist');
}
assert.equal(review.statusFor('measurement_reference').active,false);assert.equal(review.statusFor('tank').label,'Reference only · not counted');
a.closeCompare();assert.equal(ids.get('hopePositionReview').hidden,true);
const after=plain(a.v15Store.exportObject());assert.deepEqual(after.views,saved.views,'review UI and photo browsing never change saved source cameras');assert.deepEqual(after.deleted,saved.deleted,'no source camera is deleted');
assert(Object.isFrozen(review.data));assert(Object.isFrozen(review.data.photos));assert(Object.isFrozen(review.data.counts));
assert.equal([...html.matchAll(/data-hope-src="assets\/hope-photo-position-review.js(?:\?[^\"]*)?"/g)].length,1,'one lazy authored script, included by portable exporter');
console.log('PASS: published positioning totals and per-photo status match the checked ledger; actual photo selection, archive exclusion and saved-camera separation work.');
`;
new Function('require','__dirname',harness+checks)(require,__dirname);

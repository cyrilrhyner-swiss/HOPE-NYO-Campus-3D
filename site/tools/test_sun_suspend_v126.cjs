// Exercise actual solar animation ownership without the expensive scene initialization.
const fs=require('node:fs');
const harness=fs.readFileSync(__dirname+'/test_sun_simulation_v62.cjs','utf8').split('const api = root.hopeSunSimulation;')[0];
const tests=String.raw`
const api=root.hopeSunSimulation;api.set({date:'2027-02-15',minutes:600,northOffset:74,shadows:true,speed:30});api.play();assert.equal(frames.size,1);
const before=api.get();api.suspend();const after=api.get();assert.equal(after.enabled,false);assert.equal(after.playing,false);assert.equal(frames.size,0);
for(const key of ['date','minutes','northOffset','shadows','speed'])assert.equal(after[key],before[key]);
const n=invalidations;assert.equal(api.suspend(),after);assert.equal(invalidations,n,'repeated suspension is a no-op');
api.set({enabled:true});assert.equal(api.get().minutes,600);assert.equal(api.get().date,'2027-02-15');assert.equal(frames.size,0,'re-enabling does not restart playback');
api.play();assert.equal(frames.size,1);api.destroy();assert.equal(frames.size,0);assert.equal(api.suspend().enabled,false);
console.log('PASS: solar suspension releases playback, preserves all selections and is idempotent.');
`;
new Function('require','__dirname',harness+tests)(require,__dirname);

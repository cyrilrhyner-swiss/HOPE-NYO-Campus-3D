// A delayed old photo must never appear beside the next camera and caption.
const fs=require('fs'),path=require('path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,img=ids.get('compareImage');
a.openCompare('oct26_a_baby');const oldLoad=img.onload,oldError=img.onerror,oldSource=img.src;
assert.equal(img.style.visibility,'hidden');assert.equal(img.dataset.loading,'true');
a.openCompare('oct26_a_middle');const nextLoad=img.onload,nextSource=img.src;
assert.notEqual(nextSource,oldSource);oldLoad();oldError();assert.equal(img.style.visibility,'hidden','late handlers from old selection cannot reveal a mismatched photo');
img.currentSrc=oldSource;nextLoad();assert.equal(img.style.visibility,'hidden','old decoded bitmap remains hidden');
img.currentSrc=nextSource;nextLoad();assert.equal(img.style.visibility,'visible','current decoded photo is shown');assert.equal(img.dataset.loading,'false','loading indicator clears with the current image');
img.complete=true;img.naturalWidth=1600;a.openCompare('oct26_a_middle');assert.equal(img.style.visibility,'visible','already loaded same photo appears immediately');
a.openCompare('oct26_kitchen');assert.equal(img.style.visibility,'hidden');img.onerror();assert.equal(img.style.visibility,'visible','current failed source can show its descriptive alt text');
console.log(JSON.stringify({pass:true,staleLoadBlocked:true,staleErrorBlocked:true,currentDecodeRevealed:true,cachedImage:true}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);

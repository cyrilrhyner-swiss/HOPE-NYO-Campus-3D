// Registered high-resolution review reference; source bytes/camera identity stay intact.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'dist/index.html'),'utf8');
const upgrade=JSON.parse(fs.readFileSync(path.join(__dirname,'pass10_b_reference_upgrade.json'),'utf8'));
const bytes=fs.readFileSync(path.join(root,'dist',upgrade.reviewSrc)),svg=bytes.toString('utf8'),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(hash(bytes),upgrade.svgSha256);assert(svg.includes('width="2348" height="1112" viewBox="0 0 587 278"'));
const embedded=[...svg.matchAll(/href="data:image\/jpeg;base64,([A-Za-z0-9+/=]+)"/g)].map(m=>Buffer.from(m[1],'base64'));
assert.equal(embedded.length,2);assert.equal(hash(embedded[0]),upgrade.sourceOriginalSha256);assert.equal(hash(embedded[1]),upgrade.higherResolutionSourceSha256);
assert.deepEqual(embedded[0],fs.readFileSync(path.join(root,'dist',upgrade.sourceOriginal)));assert.deepEqual(embedded[1],fs.readFileSync(path.join(root,'dist',upgrade.higherResolutionSource)));
assert(svg.includes('x="0" y="6" width="586" height="271"'),'verified duplicate content stays within the legacy pixel rectangle');
const exportConfig=JSON.parse(html.match(/<script id="hopeHostedAssets" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const inventory=JSON.parse(fs.readFileSync(path.join(root,'dist',exportConfig.src),'utf8'));
const entry=inventory.assets.find(a=>a.url===upgrade.reviewSrc);assert(entry);assert.equal(entry.mime,'image/svg+xml');assert.equal(entry.sha256,hash(bytes));assert.equal(entry.bytes,bytes.length);assert(!entry.displayOnly,'portable exporter embeds the registered wrapper');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
harness=harness.replace('window.__audit={meshes',"window.__audit={photoSource:hopePhotoSource,referenceInfo:()=>({photos:REFERENCE_PHOTOS,meta:v15PhotoMeta,defaults:v17PhotoDefaults,catalog:v17PhotoCatalog,active:[...v32AllReviewKeys],archive:[...v29ArchivedPhotoKeys]}),meshes").replace('timeout:30000','timeout:90000');
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,plain=x=>JSON.parse(JSON.stringify(x)),info=plain(a.referenceInfo());
const original='assets/media/16119c4ebc196998f3812db165649132c162dfa28659bb9e0d552b98aa8b4ccf.jpg',registered='assets/media/b-reference-registered-hires.svg';
const photo=info.photos.find(p=>p.key==='b');assert.equal(photo.src,original);assert.equal(photo.reviewSrc,registered);assert.equal(a.photoSource(photo),registered);
assert.equal(info.meta.b.sha256,'16119c4ebc196998f3812db165649132c162dfa28659bb9e0d552b98aa8b4ccf');assert.equal(info.meta.b.width,587);assert.equal(info.meta.b.height,278);assert.equal(info.meta.b.aspect,587/278);
assert.equal(info.active.length,78);assert.equal(info.archive.length,38);assert(!info.active.includes('p_0518_0067'));assert(!info.archive.includes('p_0518_0067'),'merged source duplicate stays out of both gallery lists');
const saved=plain(a.v15Store.exportObject()).views;a.openCompare('b');assert.equal(ids.get('compareImage').src,registered,'real comparison selects the registered high-resolution reference');context.v19PhotoInspectorAPI.open('b');
assert.equal(ids.get('v19InspectImage').src,info.photos.find(p=>p.key==='p_0518_0067').src,'enlargement opens the full camera original behind the registered frame');
context.v19PhotoInspectorAPI.close();
a.closeCompare();assert.deepEqual(plain(a.v15Store.exportObject()).views,saved,'review source selection never mutates original cameras');
const raw=JSON.parse(html.match(/<script id="hopePhotoCalibrationData" type="application\/json">([\s\S]*?)<\/script>/)[1]).views;
assert(raw.some(p=>p.photoKey==='p_0518_0067'),'merged duplicate original calibration remains embedded');
for(const key of ['p_0518_0040','p_0518_0042']){assert(info.meta[key].title.startsWith('Former kitchen / storage'));assert.equal(info.defaults[key].entity,'kitchen');assert.equal(info.defaults[key].view,'v17Kitchen');assert(!raw.find(p=>p.photoKey===key).photoTitle.startsWith('Former kitchen / storage'),'raw historical calibration title is retained');const p=info.photos.find(p=>p.key===key);assert.equal(a.photoSource(p),p.src,'other references still use their original source');}
console.log('PASS: registered high-resolution b display preserves original photos, camera identity/aspect, archive counts and historical kitchen source metadata.');
`;
new Function('require','__dirname',harness+checks)(require,__dirname);

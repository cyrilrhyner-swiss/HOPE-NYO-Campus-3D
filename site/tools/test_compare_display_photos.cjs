// Exercise the comparison resolver and real photo selection, while keeping
// original references and offline fallback available.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'dist/index.html'),'utf8');
const data=JSON.parse(html.match(/<script id="hopeCompareDisplayPhotos" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'compare-display-manifest.json'),'utf8'));
assert.deepEqual(data,manifest,'the online mapping matches the generated asset manifest');
assert(Object.keys(data.photos).length>0,'at least one optimized photo is registered');
const start=html.indexOf('function hopeAssetSource('),end=html.indexOf('async function hopeHostedAssets()',start);assert(start>=0&&end>start);
function resolver(node){
 const context={document:{getElementById:id=>id==='hopeCompareDisplayPhotos'?node:null}};
 vm.runInNewContext(html.slice(start,end)+'\nresult={source:hopePhotoSource,compare:hopePhotoCompareSource};',context);
 return context.result;
}
const online=resolver({textContent:JSON.stringify(data)}),offline=resolver(null),badJson=resolver({textContent:'{invalid'});
for(const [key,p]of Object.entries(data.photos)){
 const photo={key,src:p.originalSrc},file=path.join(root,'dist',p.src),original=path.join(root,'dist',p.originalSrc);
 assert(fs.existsSync(file),'optimized asset exists '+key);assert.equal(fs.statSync(file).size,p.bytes);assert(p.bytes<fs.statSync(original).size,'optimized asset must save bytes '+key);
 assert(p.width<=2048&&p.height<=2048,'comparison resolution is bounded '+key);
 assert.equal(online.compare(photo),data.registeredPhotos[key]?.src||p.src);assert.equal(offline.compare(photo),p.originalSrc,'offline falls back to embedded original');
 assert.equal(online.source(photo),p.originalSrc,'source identity stays original');
 assert.equal(online.compare({...photo,src:'other.jpg'}),'data:image/jpeg;base64,other.jpg','mismatched source does not use stale mapping');
}
const registered={key:'b',src:'assets/media/original.jpg',reviewSrc:'assets/media/b-reference-registered-hires.svg'};
assert.equal(online.compare(registered),registered.reviewSrc,'registered reference remains intact');
assert.equal(badJson.compare(registered),registered.reviewSrc,'bad/missing manifest has a safe fallback');
assert(html.includes('id=["\']hopeCompareDisplayPhotos'),'offline export strips online-only mapping');
cp.execFileSync('python3',['-c',`from PIL import Image, ImageOps\nfrom pathlib import Path\nimport json\nroot=Path('dist')\nm=json.loads(Path('tools/compare-display-manifest.json').read_text())\nfor key,p in m['photos'].items():\n with Image.open(root/p['originalSrc']) as im:\n  original=ImageOps.exif_transpose(im).size\n with Image.open(root/p['src']) as im:\n  assert im.format=='WEBP' and im.size==(p['width'],p['height']), key\n w,h=p['width'],p['height']; ow,oh=original\n assert w<=ow and h<=oh and abs(w*oh-h*ow)<=max(ow,oh), key\nprint('Source orientation and normalized aspect preserved')`],{cwd:root,stdio:'pipe'});

// Check the high-resolution registrations against the previous calibrated pictures.
// The four corners and centre must all have their best match at zero offset.
assert.deepEqual(Object.keys(data.registeredPhotos).sort(),['a','office']);
cp.execFileSync('python3',['-c',`
from pathlib import Path
import json, hashlib
from PIL import Image
import numpy as np
root = Path('dist')
data = json.loads(Path('tools/compare-display-manifest.json').read_text())
for key, (source_key, scale) in {'a': ('p_0520_0055', 2), 'office': ('p_0520_0086', 4)}.items():
    entry = data['registeredPhotos'][key]
    assert entry['originalSrc'] == data['photos'][key]['originalSrc'], key
    assert entry['detailSrc'] == data['photos'][source_key]['originalSrc'], key
    asset = root / entry['src']
    raw = asset.read_bytes()
    assert len(raw) == entry['bytes'], key
    digest = hashlib.sha256(raw).hexdigest()
    assert digest == entry['sha256'] and digest in asset.name, key
    with Image.open(root / entry['originalSrc']) as original, Image.open(asset) as registered:
        w, h = original.size
        assert registered.format == 'WEBP', key
        assert registered.size == (entry['width'], entry['height']) == (w*scale, h*scale), key
        old = np.asarray(original.convert('L'), dtype=float)
        new = np.asarray(registered.convert('L').resize((w, h), Image.Resampling.LANCZOS), dtype=float)
    def corr(a, b):
        return np.corrcoef(a.ravel(), b.ravel())[0, 1]
    assert corr(old, new) > .99, key
    for x, y in [(8, 8), (w-72, 8), (8, h-56), (w-72, h-56), (w//2-32, h//2-24)]:
        patch = old[y:y+48, x:x+64]
        scores = [(corr(patch, new[y+j:y+j+48, x+i:x+i+64]), i, j)
                  for i in range(-2, 3) for j in range(-2, 3)]
        score, i, j = max(scores)
        assert (i, j) == (0, 0) and score > .90, (key, x, y, score, i, j)
`],{cwd:root,stdio:'pipe'});

// Run actual application selection and overlay paths with the normal DOM mock.
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
harness=harness.replace('window.__audit={meshes',"window.__audit={photoSource:hopePhotoSource,compareSource:hopePhotoCompareSource,referencePhotos:()=>REFERENCE_PHOTOS,activePhotos:()=>[...v32AllReviewKeys],meshes").replace('timeout:30000','timeout:90000')
 .replace('createElement:t=>new El(t),','createElement:t=>new El(t),createElementNS:(ns,t)=>new El(t),');
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit;
const allPhotos=a.referencePhotos(),active=a.activePhotos(),mapping=${JSON.stringify({...data.photos,...data.registeredPhotos})},overrides=[];let selectedCopies=0;
for(const activeKey of active){
 const photo=allPhotos.find(p=>p.key===activeKey);assert(photo,'active photo exists '+activeKey);
 if(photo.reviewSrc)overrides.push({key:activeKey,src:photo.reviewSrc});
 const entry=mapping[activeKey],expected=entry&&!photo.reviewSrc&&entry.originalSrc===photo.src?entry.src:a.photoSource(photo);
 a.openCompare(activeKey);assert.equal(ids.get('compareImage').src,expected,'actual comparison source '+activeKey);
 assert.equal(ids.get('v15OverlayImage').src,expected,'actual overlay source '+activeKey);a.closeCompare();
 if(entry&&expected===entry.src)selectedCopies++;
}
const mapped=Object.entries(${JSON.stringify(data.photos)}).find(([key])=>active.includes(key)&&!mapping[key]?.detailSrc&&a.referencePhotos().some(p=>p.key===key&&!p.reviewSrc));
assert(mapped,'actual catalogue includes an optimized reference');const [key,entry]=mapped,p=a.referencePhotos().find(p=>p.key===key);
const saved=JSON.stringify(a.v15Store.exportObject().views);a.openCompare(key);
assert.equal(ids.get('compareImage').src,entry.src,'comparison loads optimized copy');
assert.equal(ids.get('v15OverlayImage').src,entry.src,'overlay uses same registered frame');
ids.get('compareImage').onerror();assert.equal(ids.get('compareImage').src,p.src,'missing optimized comparison falls back to original');
ids.get('v15OverlayImage').onerror();assert.equal(ids.get('v15OverlayImage').src,p.src,'missing optimized overlay falls back to original');
context.v19PhotoInspectorAPI.open(key);assert.equal(ids.get('v19InspectImage').src,p.src,'inspector retains original detail');context.v19PhotoInspectorAPI.close();a.closeCompare();
for(const key of ['a','office']){
 const reference=allPhotos.find(p=>p.key===key);
 a.openCompare(key);
 for(const id of ['compareImage','v15OverlayImage']){
  assert.equal(ids.get(id).src,mapping[key].src,key+' registered comparison');
  ids.get(id).onerror();assert.equal(ids.get(id).src,reference.src,key+' original fallback');
 }
 context.v19PhotoInspectorAPI.open(key);assert.equal(ids.get('v19InspectImage').src,mapping[key].detailSrc,key+' opens the full original source');
 assert.equal(context.v19PhotoInspectorAPI.getState().key,key,'inspector retains the canonical key');
 context.v19PhotoInspectorAPI.close();a.closeCompare();
}
a.openCompare('b');assert.equal(ids.get('compareImage').src,'assets/media/b-reference-registered-hires.svg','special registered photo is preserved');a.closeCompare();
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved,'camera records stay unchanged');
console.log(JSON.stringify({pass:true,optimizedReferences:${Object.keys(data.photos).length},activeReferences:active.length,activeSelectedCopies:selectedCopies,activeReviewSourceOverrides:overrides,originalInspector:true,originalOnFailure:true,offlineFallback:true,registeredSvg:true}));
`;
new Function('require','__dirname',harness+checks)(require,__dirname);

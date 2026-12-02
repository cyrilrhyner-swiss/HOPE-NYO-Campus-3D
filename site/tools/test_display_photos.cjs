'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=path.join(__dirname,'..'),mapping=JSON.parse(fs.readFileSync(path.join(__dirname,'display-photo-manifest.json'),'utf8')),originalHtml=fs.readFileSync(path.join(root,'dist/index.html'),'utf8');
const exportConfig=JSON.parse(originalHtml.match(/<script id="hopeHostedAssets" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const inventoryPath=path.join(root,'dist',exportConfig.src),inventory=JSON.parse(fs.readFileSync(inventoryPath,'utf8'));
const originalAssets=new Map(inventory.assets.filter(a=>!a.displayOnly).map(a=>[a.url,a]));
for(const photo of Object.values(mapping.photos)){
 const source=fs.readFileSync(path.join(root,'dist',photo.originalSrc));const hash=crypto.createHash('sha256').update(source).digest('hex');assert.equal(hash,photo.originalSha256);assert.equal(hash,originalAssets.get(photo.originalSrc)?.sha256,'source evidence hash remains original inventory identity');
 for(const [bound,v]of Object.entries(photo.variants)){assert(v.width<=Number(bound)&&v.height<=Number(bound));assert(v.width<=photo.originalSize[0]&&v.height<=photo.originalSize[1]);assert(Math.abs(v.width/v.height-photo.originalSize[0]/photo.originalSize[1])<2/v.height);assert(v.bytes<photo.originalBytes*.9,'skip display copies without material transfer saving');}
}
for(const a of mapping.assets){const data=fs.readFileSync(path.join(root,'dist',a.url));assert.equal(data.length,a.bytes);assert.equal(crypto.createHash('sha256').update(data).digest('hex'),a.sha256);assert(a.displayOnly);}
cp.execFileSync('python3',['-c',`from PIL import Image\nimport json\nfrom pathlib import Path\nm=json.loads(Path('tools/display-photo-manifest.json').read_text())\nfor p in m['photos'].values():\n for b,v in p['variants'].items():\n  with Image.open(Path('dist')/v['src']) as im:\n   assert im.format=='WEBP' and list(im.size)==[v['width'],v['height']]\nprint('Decoded WebP dimensions pass')`],{cwd:root,stdio:'pipe'});
const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'hope-display-test-')),tempHtml=path.join(temporary,'index.html');
try{
 const tempInventory=path.join(temporary,exportConfig.src);
 fs.mkdirSync(path.dirname(tempInventory),{recursive:true});fs.copyFileSync(inventoryPath,tempInventory);
 fs.writeFileSync(tempHtml,originalHtml);cp.execFileSync(process.execPath,[path.join(__dirname,'install-display-photos.cjs'),tempHtml],{cwd:root});const patched=fs.readFileSync(tempHtml,'utf8'),patchedInventory=fs.readFileSync(tempInventory,'utf8');cp.execFileSync(process.execPath,[path.join(__dirname,'install-display-photos.cjs'),tempHtml],{cwd:root});assert.equal(fs.readFileSync(tempHtml,'utf8'),patched,'installation is idempotent');assert.equal(fs.readFileSync(tempInventory,'utf8'),patchedInventory,'inventory patch is idempotent');
 assert.equal(patched,originalHtml,'the hosted viewer ships the installed display sources');
 assert.equal(patchedInventory,fs.readFileSync(inventoryPath,'utf8'),'the hosted inventory includes the shipped display sources');
 assert.equal(JSON.parse(patched.match(/<script id="hopeHostedAssets" type="application\/json">([\s\S]*?)<\/script>/)[1]).assetCount,JSON.parse(patchedInventory).assets.length);
 assert(patched.includes('(await hopeHostedAssets()).filter(asset=>!asset.displayOnly)'));assert(patched.includes("id=[\"']hopeDisplayPhotos"),'portable export removes online display lookup');
 const data=JSON.parse(patched.match(/<script id="hopeDisplayPhotos" type="application\/json">([\s\S]*?)<\/script>/)[1]);const key='oct26_storage_wide',photo=mapping.photos[key];
 assert(photo?.variants['1024']&&photo.variants['2048'],'the Baby Class mural has Fast and Balanced display sources');
 const start=patched.indexOf('// Budget only GPU display copies;'),end=patched.indexOf('function v9SolveLinear(',start);assert(start>0&&end>start);
 function loader(quality,failDerivative=false,defer=false){let uploaded,requested=[],responses=[],deleted=[];const gl={MAX_TEXTURE_SIZE:1,TEXTURE1:2,TEXTURE0:3,TEXTURE_2D:4,RGBA:5,UNSIGNED_BYTE:6,getParameter:()=>4096,getError:()=>0,createTexture:()=>({}),activeTexture(){},bindTexture(){},pixelStorei(){},texParameteri(){},deleteTexture(t){deleted.push(t);},texImage2D(...a){uploaded=a.at(-1);}};
 const allVariants=Object.values(photo.variants);const FakeImage=class{set src(src){requested.push(src);const variant=allVariants.find(v=>v.src===src);if(variant&&failDerivative){this.onerror();return;}this.naturalWidth=variant?.width||photo.originalSize[0];this.naturalHeight=variant?.height||photo.originalSize[1];if(defer)responses.push(this.onload);else this.onload();}};
 const sandbox={window:{},console,gl,Image:FakeImage,REFERENCE_PHOTOS:[{key,src:photo.originalSrc}],renderQuality:quality,renderStats:{},hopePhotoSource:p=>p.src,redrawNow(){},v8Wake(){},document:{getElementById:id=>id==='hopeDisplayPhotos'?{textContent:JSON.stringify(data)}:null,createElement(){return {width:0,height:0,getContext:()=>({drawImage(){}})};}}};vm.createContext(sandbox);vm.runInContext(patched.slice(start,end)+'\nresult=v9LoadPhotoTexture("'+key+'");',sandbox);return {requested,uploaded,result:sandbox.result,metrics:sandbox.window.hopeTexturePerformance.snapshot(),responses,deleted,select:q=>vm.runInContext('v9LoadPhotoTexture("'+key+'",'+JSON.stringify(q)+')',sandbox)};}
 for(const quality of ['low','balanced','high']){const l=loader(quality),v=quality==='high'?null:photo.variants[quality==='low'?'1024':'2048'];assert.equal(l.requested[0],v?.src||photo.originalSrc);assert.deepEqual(Array.from(l.result.size),photo.originalSize,'model UV coordinates retain original registration dimensions');assert(l.result.ready);assert.equal(l.result.image,null);assert.equal(l.metrics.textures[0].originalWidth,photo.originalSize[0]);}
 const fallback=loader('low',true);assert.deepEqual(fallback.requested,[photo.variants['1024'].src,photo.originalSrc]);assert(fallback.result.ready,'missing optimized copy falls back to original');
 const swap=loader('low',false,true);
 swap.responses.shift()();const initial=swap.result.texture;
 swap.select('high');const stale=swap.responses.shift();
 assert.equal(swap.result.texture,initial,'keep the previous texture while reloading');
 swap.select('low');stale();assert.equal(swap.result.texture,initial,'late high response cannot replace requested Fast texture');
 swap.responses.shift()();assert.equal(swap.deleted[0],initial);
 swap.select('high');swap.responses.shift()();assert.equal(swap.result.requestedQuality,'high');
 assert.equal(swap.requested.at(-1),photo.originalSrc,'a full-resolution upload is available after entering Fast');
 assert.deepEqual(Array.from(swap.result.size),photo.originalSize);
 const outside=new vm.Script(patched.slice(start,end));assert(outside);
}finally{fs.rmSync(temporary,{recursive:true,force:true});}
const originals=Object.values(mapping.photos).reduce((n,p)=>n+p.originalBytes,0),selected=b=>Object.values(mapping.photos).reduce((n,p)=>n+(p.variants[b]?.bytes||p.originalBytes),0);console.log(JSON.stringify({pass:true,photos:Object.keys(mapping.photos).length,originalBytes:originals,lowBytes:selected('1024'),balancedBytes:selected('2048'),sourcePhotosUnchanged:true,originalRegistration:true,offlineFallsBackToEmbeddedOriginals:true}));

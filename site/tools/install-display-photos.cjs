'use strict';
// Apply after inline feature edits. No source photograph is rewritten.
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),file=process.argv[2]||path.join(root,'dist/index.html'),mapping=JSON.parse(fs.readFileSync(path.join(__dirname,'display-photo-manifest.json'),'utf8'));
let html=fs.readFileSync(file,'utf8');
function replaceOnce(before,after){if(html.split(before).length!==2)throw Error('Display-photo patch anchor missing or ambiguous: '+before.slice(0,80));html=html.replace(before,after);}
const manifestMatch=html.match(/<script id="hopeHostedAssets" type="application\/json">([\s\S]*?)<\/script>/);if(!manifestMatch)throw Error('Hosted source inventory missing');
const exportConfig=JSON.parse(manifestMatch[1]),manifestPath=exportConfig.src&&path.resolve(path.dirname(file),exportConfig.src);
const hosted=manifestPath?JSON.parse(fs.readFileSync(manifestPath,'utf8')):exportConfig;
const retained=hosted.assets.filter(x=>!/^assets\/media\/display-[a-f0-9]{64}-(?:1024|2048)\.webp$/.test(x.url));
for(const entry of mapping.assets){const bytes=fs.readFileSync(path.join(root,'dist',entry.url));if(bytes.length!==entry.bytes)throw Error('Display asset incomplete: '+entry.url);}
hosted.assets=[...retained,...mapping.assets];if(manifestPath)exportConfig.assetCount=hosted.assets.length;
html=html.replace(manifestMatch[0],'<script id="hopeHostedAssets" type="application/json">'+JSON.stringify(exportConfig)+'</script>');
const payload={format:mapping.format,schemaVersion:mapping.schemaVersion,photos:mapping.photos};
const dataTag='<script id="hopeDisplayPhotos" type="application/json">'+JSON.stringify(payload)+'</script>';
if(html.includes('id="hopeDisplayPhotos"'))html=html.replace(/<script id="hopeDisplayPhotos" type="application\/json">[\s\S]*?<\/script>/,dataTag);
else replaceOnce('<script id="rainwater-model">',dataTag+'\n<script id="rainwater-model">');
if(!html.includes('// Optimized model photo sources; original registration and Photos remain intact.')){
 replaceOnce('const v9PhotoTextures=new Map();',`// Optimized model photo sources; original registration and Photos remain intact.
const v9DisplayPhotoData=(()=>{try{return JSON.parse(document.getElementById?.('hopeDisplayPhotos')?.textContent||'{}').photos||{};}catch(error){return {};}})();
function v9DisplayPhoto(key,quality){
 const record=v9DisplayPhotoData[key],bound=quality==='low'?'1024':'2048',variant=record?.variants?.[bound];
 return variant&&Array.isArray(record.originalSize)&&record.originalSize.length===2?{...variant,bound:Number(bound),originalSize:[...record.originalSize]}:null;
}
const v9PhotoTextures=new Map();`);
 replaceOnce(" const photo=REFERENCE_PHOTOS.find(p=>p.key===key);\n const asset={key,ready:false,failed:false,texture:null,size:v9PhotoSizes[key]||[1,1]};", " const photo=REFERENCE_PHOTOS.find(p=>p.key===key),display=v9DisplayPhoto(key,renderQuality);let activeDisplay=!!display;\n const asset={key,ready:false,failed:false,texture:null,size:display?.originalSize||v9PhotoSizes[key]||[1,1]};");
 replaceOnce('  v9TextureMetrics.set(key,{key,quality:renderQuality,...uploadPlan});\n  asset.size=[width,height];', '  v9TextureMetrics.set(key,{key,quality:renderQuality,...uploadPlan,originalWidth:display?.originalSize[0]||width,originalHeight:display?.originalSize[1]||height,displayVariant:activeDisplay?display.bound:\'original\'});\n  asset.size=display?.originalSize||[width,height];');
 replaceOnce(' image.onerror=()=>{asset.failed=true;asset.ready=false;};\n image.src=hopePhotoSource(photo);', ' image.onerror=()=>{if(activeDisplay){activeDisplay=false;image.src=hopePhotoSource(photo);return;}asset.failed=true;asset.ready=false;asset.image=null;image.onload=null;image.onerror=null;};\n image.src=display?.src||hopePhotoSource(photo);');
}
if(!html.includes('.filter(asset=>!asset.displayOnly)'))replaceOnce(' const assets=hopeHostedAssets(),copies=new Map()', ' const assets=hopeHostedAssets().filter(asset=>!asset.displayOnly),copies=new Map()');
if(!html.includes(String.raw`html=html.replace(/<script\b[^>]*id=["']hopeDisplayPhotos["']`))replaceOnce(' html=html.replace(/assets\\/media\\/[a-zA-Z0-9_.-]+', '// Display copies are online-only; offline retains the embedded original photo sources.\n html=html.replace(/<script\\b[^>]*id=["\']hopeDisplayPhotos["\'][^>]*>[\\s\\S]*?<\\/script>/i,\'\');\n html=html.replace(/assets\\/media\\/[a-zA-Z0-9_.-]+');
if(manifestPath)fs.writeFileSync(manifestPath,JSON.stringify(hosted,null,2)+'\n');
else if(path.resolve(file)===path.join(root,'dist/index.html')){const inventoryPath=path.join(root,'dist/assets/manifest.json'),inventory=JSON.parse(fs.readFileSync(inventoryPath,'utf8'));inventory.assets=hosted.assets;fs.writeFileSync(inventoryPath,JSON.stringify(inventory,null,2)+'\n');}
fs.writeFileSync(file,html);console.log(JSON.stringify({file,optimizedModelPhotos:Object.keys(mapping.photos).length,displayAssets:mapping.assets.length,originalAssetsRetained:retained.length,offlineInventoryIncluded:true}));

const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
harness=harness.replace('window.__audit={meshes','window.__audit={photoMeta:v15PhotoMeta,photoCatalog:v17PhotoCatalog,photoDefaults:v17PhotoDefaults,referencePhotos:REFERENCE_PHOTOS,views,meshes').replace('timeout:30000','timeout:90000');
const checks=String.raw`
const a=context.__audit,load=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context,{filename:file});
for(const file of ['hope-photo-building-details.js','hope-photo-exterior-bands.js','hope-photo-roof-details.js','hope-photo-kitchen-repair.js','hope-photo-landscape.js','hope-photo-garden-context.js','hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js','hope-photo-door-evidence.js'])load(file);
const bounds=o=>{const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let j=0;j<o.raw.length;j+=6)for(let k=0;k<3;k++){b[k]=Math.min(b[k],o.raw[j+k]);b[k+3]=Math.max(b[k+3],o.raw[j+k]);}return b;};
a.v15Store.reset('t01');a.v15Drafts.delete('t01');a.openCompare('t01');
const originalRecord=JSON.parse(html.match(/<script id="hopePhotoCalibrationData" type="application\/json">([\s\S]*?)<\/script>/)[1]).views.find(p=>p.photoKey==='t01');
const meshes=a.meshes.filter(o=>o.raw?.length&&/T01|T-01|TOILET/.test(o.id)).map(o=>({id:o.id,cat:o.cat,hidden:o.hidden||false,renderable:a.canRender(o),roof:o.roof||false,hopeDoorKey:o.hopeDoorKey,v11DoorLeafState:o.v11DoorLeafState,bounds:bounds(o),raw:/T01/.test(o.id)?Array.from(o.raw):undefined}));
const result={originalRecord,camera:context.hopeCameraFitBridge.state().pose,catalog:a.photoCatalog.find(p=>p.key==='t01'),meshes};fs.writeFileSync(path.join(__dirname,'pass12_t01_runtime.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({camera:result.camera,meshes:meshes.map(o=>({id:o.id,hidden:o.hidden,renderable:o.renderable,bounds:o.bounds}))}));
`;
new Function('require','__dirname',harness+checks)(require,__dirname);

const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
harness=harness.replace('window.__audit={meshes','window.__audit={photoMeta:v15PhotoMeta,photoCatalog:v17PhotoCatalog,photoDefaults:v17PhotoDefaults,referencePhotos:REFERENCE_PHOTOS,treeInventory:v13TreeInventory,views,meshes').replace('timeout:30000','timeout:90000');
const checks=String.raw`
const a=context.__audit,load=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context,{filename:file});
for(const file of ['hope-photo-building-details.js','hope-photo-exterior-bands.js','hope-photo-roof-details.js','hope-photo-kitchen-repair.js','hope-photo-landscape.js','hope-photo-garden-context.js','hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js','hope-photo-door-evidence.js'])load(file);
const bounds=o=>{const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let j=0;j<o.raw.length;j+=6)for(let k=0;k<3;k++){b[k]=Math.min(b[k],o.raw[j+k]);b[k+3]=Math.max(b[k+3],o.raw[j+k]);}return b;};
const cameras={};for(const key of ['wa27_0020','wa27_0021','wa27_0023','wa27_0024','wa27_0026','wa27_0027','p_0518_0040','p_0518_0042']){a.openCompare(key);cameras[key]={pose:context.hopeCameraFitBridge.state().pose,catalog:a.photoCatalog.find(p=>p.key===key),defaults:a.photoDefaults[key],meta:a.photoMeta[key],reference:a.referencePhotos.find(p=>p.key===key)};}
const meshes=a.meshes.filter(o=>!o.hidden&&o.raw?.length&&/KITCHEN|kitchen/.test(o.id)).map(o=>({id:o.id,cat:o.cat,bounds:bounds(o),raw:/ROOF|VERANDA-POST|VERANDA-CORNER|FRONT.*WINDOW|BAND-FRONT/.test(o.id)?Array.from(o.raw):undefined}));
const result={cameras,trees:a.treeInventory.filter(t=>/KITCHEN|banana/i.test(t.id)),meshes};fs.writeFileSync(path.join(__dirname,'pass11_kitchen_front_runtime.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({cameras:Object.fromEntries(Object.entries(cameras).map(([k,v])=>[k,{pose:v.pose,entity:v.catalog?.entity,view:v.defaults?.view}])),trees:result.trees.map(t=>({id:t.id,x:t.x,z:t.z,height:t.height})),meshes:meshes.map(o=>({id:o.id,bounds:o.bounds}))}));
`;
new Function('require','__dirname',harness+checks)(require,__dirname);

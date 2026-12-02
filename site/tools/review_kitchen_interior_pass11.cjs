// Read-only current-geometry inventory for the two unresolved kitchen interiors.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
harness=harness.replace('window.__audit={meshes','window.__audit={photoMeta:v15PhotoMeta,photoDefaults:v17PhotoDefaults,photoCatalog:v17PhotoCatalog,referencePhotos:REFERENCE_PHOTOS,meshes').replace('timeout:30000','timeout:90000');
const inspect=String.raw`
const a=context.__audit,load=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context,{filename:file});
for(const file of ['hope-photo-building-details.js','hope-photo-exterior-bands.js','hope-photo-roof-details.js','hope-photo-kitchen-repair.js','hope-photo-landscape.js','hope-photo-garden-context.js','hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js','hope-photo-door-evidence.js'])load(file);
const bounds=o=>{const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let j=0;j<o.raw.length;j+=6)for(let k=0;k<3;k++){b[k]=Math.min(b[k],o.raw[j+k]);b[k+3]=Math.max(b[k+3],o.raw[j+k]);}return b;};
const all=a.meshes.filter(o=>!o.hidden&&!o.r28Retired&&o.raw?.length&&/KITCHEN|kitchen/.test(o.id));
const authoredDucts=all.filter(o=>/FLUE|DUCT|EXHAUST|CHIMNEY/i.test(o.id));
const doors=all.filter(o=>/DOOR/.test(o.id)).map(o=>({id:o.id,bounds:bounds(o),doorKey:o.hopeDoorKey,leafState:o.v11DoorLeafState,renderable:a.canRender(o)}));
const pots=all.filter(o=>/COOKING-VESSEL/.test(o.id)).map(o=>({id:o.id,bounds:bounds(o)}));
const floors=all.filter(o=>/FLOOR|DRAIN/.test(o.id)).map(o=>({id:o.id,bounds:bounds(o)}));
const out={date:'2026-11-17',pass:11,geometryFrame:'V33',appWrites:false,authoredDuctMeshes:authoredDucts.map(o=>o.id),doors,pots,floors,photoCurrentViews:{},userWindowRepair:context.hopePhotoKitchenRepair};
for(const key of ['wa27_0022','oct26_kitchen_flues','oct26_kitchen_cooking']){a.openCompare(key);out.photoCurrentViews[key]={pose:context.hopeCameraFitBridge.state().pose,catalog:a.photoCatalog.find(p=>p.key===key),defaults:a.photoDefaults[key],meta:a.photoMeta[key]};}a.closeCompare();
fs.writeFileSync(path.join(__dirname,'pass11_kitchen_interior_runtime.json'),JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({ducts:out.authoredDuctMeshes,doors:doors.map(o=>({id:o.id,bounds:o.bounds})),pots,poses:Object.fromEntries(Object.entries(out.photoCurrentViews).map(([k,v])=>[k,v.pose]))}));
`;
new Function('require','__dirname',harness+inspect)(require,__dirname);

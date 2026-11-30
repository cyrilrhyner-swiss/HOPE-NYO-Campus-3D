// Read-only current fully initialized scene audit for the source-confirmed kitchen49 view.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
harness=harness.replace('timeout:30000','timeout:90000');
const checks=String.raw`
const a=context.__audit,crypto=require('node:crypto');
for(const file of ['hope-photo-building-details.js','hope-photo-exterior-bands.js','hope-photo-teacher-repair.js','hope-photo-a-veranda-repair.js','hope-photo-storage-bands.js','hope-photo-passage-ground.js','hope-photo-roof-details.js','hope-photo-kitchen-repair.js','hope-photo-primary-cabinets.js','hope-photo-room-cables.js','hope-photo-garden-lettuce.js','hope-photo-landscape.js','hope-photo-garden-context.js','hope-photo-garden-path.js','hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js','hope-photo-teacher-furniture.js','hope-photo-middle-class.js','hope-photo-door-evidence.js','hope-photo-door-angles.js','hope-photo-primary3-reveal.js','hope-photo-teacher-b-reveal.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context,{filename:file});
a.openCompare('p_0515_0049');
const bounds=raw=>{const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let j=0;j<raw.length;j+=6)for(let k=0;k<3;k++){b[k]=Math.min(b[k],raw[j+k]);b[k+3]=Math.max(b[k+3],raw[j+k]);}return b;};
const idsWanted=['HOPE-PHOTO-KITCHEN-VERANDA-CORNER-WEST','V57-KITCHEN-FRONT-ROOF-COLLECTOR','R28-KITCHEN-VERANDA-ROOF','EX-Bveranda_roof'];
const meshes=a.meshes.filter(o=>idsWanted.includes(o.id)&&!o.hidden&&o.raw?.length).map(o=>({id:o.id,bounds:bounds(o.raw),canRender:a.canRender(o),cat:o.cat,roof:o.roof}));
const rawRecords=JSON.parse(html.match(/<script id="hopePhotoCalibrationData" type="application\/json">([\s\S]*?)<\/script>/)[1]).views,manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'display-photo-manifest.json'),'utf8'));
const sources={};for(const key of ['p_0515_0025','p_0515_0029','p_0515_0046','p_0515_0047','p_0515_0049','p_0515_0075']){const m=manifest.photos[key],sha=crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,'../dist',m.originalSrc))).digest('hex');if(sha!==m.originalSha256)throw Error('Original source changed');sources[key]={originalRecord:rawRecords.find(p=>p.photoKey===key),sourceOriginal:m.originalSrc,sourceActualSha256:sha,sourceSize:m.originalSize};}
const result={meshes,collector:context.hopeV52KitchenCollector,sources,photoPose:context.hopeCameraFitBridge.state().pose};fs.writeFileSync(path.join(__dirname,'pass12_woodland_runtime.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({meshes,collector:result.collector,sourceHashesVerified:Object.keys(sources)}));
`;
new Function('require','__dirname',harness+checks)(require,__dirname);

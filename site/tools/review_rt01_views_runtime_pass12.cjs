const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
harness=harness.replace('window.__audit={meshes', 'window.__audit={treeInventory:v13TreeInventory,meshes');
harness=harness.replace('timeout:30000','timeout:90000');
const checks=String.raw`
const a=context.__audit,crypto=require('node:crypto');
const load=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context,{filename:file});
for(const file of ['hope-photo-building-details.js','hope-photo-exterior-bands.js','hope-photo-teacher-repair.js','hope-photo-a-veranda-repair.js','hope-photo-storage-bands.js','hope-photo-passage-ground.js','hope-photo-roof-details.js','hope-photo-kitchen-repair.js','hope-photo-primary-cabinets.js','hope-photo-room-cables.js','hope-photo-garden-lettuce.js','hope-photo-landscape.js','hope-photo-garden-context.js','hope-photo-garden-path.js','hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js','hope-photo-teacher-furniture.js','hope-photo-middle-class.js','hope-photo-door-evidence.js','hope-photo-door-angles.js','hope-photo-primary3-reveal.js','hope-photo-teacher-b-reveal.js'])load(file);
const bounds=raw=>{const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let j=0;j<raw.length;j+=6)for(let k=0;k<3;k++){b[k]=Math.min(b[k],raw[j+k]);b[k+3]=Math.max(b[k+3],raw[j+k]);}return b;};
const keep=raw=>{const arr=[];for(let i=0;i+17<raw.length;i+=18){const tri=Array.from(raw.slice(i,i+18));if([0,6,12].every(j=>tri[j]>=14&&tri[j]<=24&&tri[j+2]>=0&&tri[j+2]<7.5))arr.push(...tri);}return arr;};
a.openCompare('p_0518_0057');
const meshes=[];
for(const o of a.meshes){if(o.hidden||!o.raw?.length||!a.canRender(o))continue;let raw;
 if(/^(?:EX-B|HOPE-PHOTO-B-|V9-B-THIN-VERANDA-POST)/.test(o.id))raw=Array.from(o.raw);
 else if(/tank|RT01|RIBBED-TANK|TANK-LID|TANK-BASE/i.test(o.id))raw=keep(o.raw);
 if(raw?.length)meshes.push({id:o.id,bounds:bounds(raw),raw,cat:o.cat,roof:o.roof,col:o.col});
}
const rawRecords=JSON.parse(html.match(/<script id="hopePhotoCalibrationData" type="application\/json">([\s\S]*?)<\/script>/)[1]).views;
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'display-photo-manifest.json'),'utf8'));
const photos={};for(const key of ['b','p_0518_0053','p_0518_0057']){a.openCompare(key);const m=manifest.photos[key],sha=crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,'../dist',m.originalSrc))).digest('hex');if(sha!==m.originalSha256)throw Error('Source changed');photos[key]={originalRecord:rawRecords.find(p=>p.photoKey===key),source:m.originalSrc,sourceSha256:sha,sourceSize:m.originalSize,currentCamera:context.hopeCameraFitBridge.state().pose};}
const obstructions=a.meshes.filter(o=>!o.hidden&&o.raw?.length&&a.canRender(o)&&/tree|trunk|fence|gate/i.test(o.id||'')).map(o=>({id:o.id,cat:o.cat,bounds:bounds(o.raw)}));fs.writeFileSync('./rt01-views-runtime-pass12.json',JSON.stringify({photos,meshes,obstructions,treeInventory:a.treeInventory}));console.log(JSON.stringify({meshes:meshes.map(o=>({id:o.id,bounds:o.bounds})),photos},null,2));
`;
new Function('require','__dirname',harness+checks)(require,__dirname);

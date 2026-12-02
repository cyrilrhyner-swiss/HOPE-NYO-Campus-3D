const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
harness=harness.replace('timeout:30000','timeout:90000');
const checks=String.raw`
const a=context.__audit;
const load=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context,{filename:file});
for(const file of ["hope-photo-building-details.js", "hope-photo-exterior-bands.js", "hope-photo-teacher-repair.js", "hope-photo-a-veranda-repair.js", "hope-photo-storage-bands.js", "hope-photo-passage-ground.js", "hope-photo-roof-details.js", "hope-photo-kitchen-repair.js", "hope-photo-primary-cabinets.js", "hope-photo-room-cables.js", "hope-photo-garden-lettuce.js", "hope-photo-landscape.js", "hope-photo-garden-context.js", "hope-photo-garden-path.js", "hope-photo-camera-fit.js", "hope-photo-fit-pilots.js", "hope-photo-camera-reviewed.js", "hope-photo-teacher-furniture.js", "hope-photo-middle-class.js", "hope-photo-door-evidence.js", "hope-photo-door-angles.js", "hope-photo-primary3-reveal.js", "hope-photo-teacher-b-reveal.js"])load(file);
const b=o=>{const v=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let j=0;j<o.raw.length;j+=6)for(let k=0;k<3;k++){v[k]=Math.min(v[k],o.raw[j+k]);v[k+3]=Math.max(v[k+3],o.raw[j+k]);}return v;};
const rawRecords=JSON.parse(html.match(/<script id="hopePhotoCalibrationData" type="application\/json">([\s\S]*?)<\/script>/)[1]).views;const keys=['p_0515_0039','p_0515_0043','p_0515_0071','p_0515_0058'];const photos={};
for(const key of keys){a.openCompare(key);photos[key]={camera:context.hopeCameraFitBridge.state().pose,view:a.view(),originalRecord:rawRecords.find(v=>v.photoKey===key)};}
const gateBefore=context.hopeDoorControls.getState();context.hopeDoorControls.setStates({entranceGate:true});
const selection=a.meshes.filter(o=>!o.hidden&&o.raw?.length&&(/V48-ENTRY-GATE|ENTRANCE-CONCRETE-PIERS|EX-Bwall|EX-B-PULT-MAIN|EX-Bveranda_roof|V9-B-THIN-VERANDA-POST/.test(o.id))).map(o=>({id:o.id,visible:a.canRender(o),bounds:b(o),raw:/V48-ENTRY-GATE|ENTRANCE-CONCRETE-PIERS|EX-B-PULT-MAIN|EX-Bveranda_roof/.test(o.id)?Array.from(o.raw):undefined}));
fs.writeFileSync(path.join(__dirname,'pass13_gate_runtime.json'),JSON.stringify({photos,gateBefore,gateOpen:context.hopeDoorControls.getState(),meshes:selection}));
console.log(JSON.stringify({meshes:selection.map(o=>({id:o.id,visible:o.visible,bounds:o.bounds})),photoKeys:Object.keys(photos)}));
`;
new Function('require','__dirname',harness+checks)(require,__dirname);

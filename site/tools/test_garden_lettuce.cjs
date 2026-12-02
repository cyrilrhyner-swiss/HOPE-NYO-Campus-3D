const fs=require('fs'),path=require('path');
let harness=fs.readFileSync(path.join(__dirname,'test_photo_camera_reviewed.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,original=a.meshes.map(o=>({o,raw:o.raw,hidden:o.hidden})),saved=JSON.stringify(a.v15Store.exportObject().views);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-garden-lettuce.js'),'utf8'),context);
const report=context.hopeGardenLettuce;assert.equal(report.beds.length,6);assert.equal(report.centres.length,96);
const b=report.gardenBounds;let vertices=0;
for(const id of report.meshIds){const o=a.meshes.find(o=>o.id===id);assert(o&&!o.hidden&&!o.photoOnly);assert.equal(o.cat,'landscape');for(let k=0;k<o.raw.length;k+=6){const x=o.raw[k],y=o.raw[k+1],z=o.raw[k+2];assert(x>b[0]&&x<b[3]&&z>b[2]&&z<b[5],'all planting stays inside the existing garden');assert(y>=b[4]&&y<b[4]+.30,'soil and leaves remain low');assert(Number.isFinite(o.raw[k+3]+o.raw[k+4]+o.raw[k+5]));vertices++;}}
for(const {o,raw,hidden}of original){assert.equal(o.raw,raw,'existing geometry unchanged');assert.equal(o.hidden,hidden,'existing visibility unchanged');}
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved,'saved views unchanged');
const count=a.meshes.length;context.HopeGardenLettuce.init(context.hopePhotoCorrectionScene);assert.equal(a.meshes.length,count,'initialization is idempotent');
console.log(JSON.stringify({pass:true,lettuceHeads:96,beds:6,vertices,gardenBoundsPreserved:true,savedViewsPreserved:true}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);

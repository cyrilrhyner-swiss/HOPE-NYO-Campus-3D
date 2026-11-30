const fs=require('node:fs'),path=require('node:path');
let h=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0].replace('timeout:30000','timeout:90000');
const run=String.raw`
const a=context.__audit,load=f=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+f),'utf8'),context,{filename:f});
for(const f of ['hope-photo-building-details.js','hope-photo-exterior-bands.js','hope-photo-teacher-repair.js','hope-photo-a-veranda-repair.js','hope-photo-storage-bands.js','hope-photo-passage-ground.js','hope-photo-roof-details.js','hope-photo-kitchen-repair.js','hope-photo-landscape.js','hope-photo-garden-context.js','hope-photo-garden-path.js','hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js','hope-photo-teacher-furniture.js','hope-photo-door-evidence.js','hope-photo-door-angles.js'])load(f);
function bounds(o){const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=6)for(let j=0;j<3;j++){b[j]=Math.min(b[j],o.raw[i+j]);b[j+3]=Math.max(b[j+3],o.raw[i+j]);}return b;}
const out={};for(const key of ['oct26_office_tank','office','wa27_0025']){a.openCompare(key);const parts=a.meshes.filter(o=>a.canRender(o)&&o.raw?.length&&(/OFFICE|TEACHER|RT03|RT-03|^tanks-|PHOTO-TANK|PHOTO-RIBBED|EX-A.*(?:wall|ROOF|GUTTER|COLUMN|PIER|END)|EX-A-V1[12]/i.test(o.id)));out[key]={pose:a.view(),parts:parts.map(o=>({id:o.id,b:bounds(o),alpha:o.alpha,raw:Array.from(o.raw)}))};}
fs.writeFileSync('./pass13_office_facade_runtime.json',JSON.stringify(out));console.log(JSON.stringify({file:'./pass13_office_facade_runtime.json',parts:Object.fromEntries(Object.entries(out).map(([k,v])=>[k,v.parts.length]))}));
`;
new Function('require','__dirname',h+run)(require,__dirname);

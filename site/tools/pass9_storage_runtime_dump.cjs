const fs=require('node:fs'),path=require('node:path');
let h=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0].replace('timeout:30000','timeout:90000');
const run=String.raw`
const a=context.__audit,load=f=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+f),'utf8'),context,{filename:f});
for(const f of ['hope-photo-building-details.js','hope-photo-exterior-bands.js','hope-photo-storage-bands.js','hope-photo-passage-ground.js','hope-photo-roof-details.js','hope-photo-kitchen-repair.js','hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js'])load(f);
a.openCompare('oct26_storage_tank');
function b(o){const x=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=6)for(let j=0;j<3;j++){x[j]=Math.min(x[j],o.raw[i+j]);x[j+3]=Math.max(x[j+3],o.raw[i+j]);}return x;}
const parts=a.meshes.filter(o=>a.canRender(o)&&(/STOR|STORE|RT02|RT-02|TANK|SUPPORT/i.test(o.id)));
const out=parts.map(o=>({id:o.id,b:b(o),alpha:o.alpha,raw:Array.from(o.raw)}));
fs.writeFileSync('./pass9-storage-runtime.json',JSON.stringify(out));
console.log(JSON.stringify(out.map(o=>({id:o.id,b:o.b,alpha:o.alpha}))));
`;
new Function('require','__dirname',h+run)(require,__dirname);

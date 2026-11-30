const fs=require('node:fs'),path=require('node:path');
let h=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0].replace('timeout:30000','timeout:90000');
const run=String.raw`
const a=context.__audit,load=f=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+f),'utf8'),context,{filename:f});
for(const f of ['hope-photo-building-details.js','hope-photo-exterior-bands.js','hope-photo-storage-bands.js','hope-photo-passage-ground.js','hope-photo-roof-details.js','hope-photo-kitchen-repair.js','hope-photo-landscape.js','hope-photo-garden-context.js','hope-photo-garden-path.js','hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js'])load(f);
a.openCompare('p_0518_0066');
function bounds(o){const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=6)for(let j=0;j<3;j++){b[j]=Math.min(b[j],o.raw[i+j]);b[j+3]=Math.max(b[j+3],o.raw[i+j]);}return b;}
const parts=a.meshes.filter(o=>a.canRender(o)&&(/EX-A|RT03|RT-03|TANK-3|RAIN.*3|^tanks-/.test(o.id)||/A-/.test(o.id)&&/ROOF|GUTTER|OFFICE|COLUMN|PIER/.test(o.id)||(()=>{const q=bounds(o);return q[0]>54&&q[3]<57.5&&q[2]>38.5&&q[5]<42.5&&q[4]<3.5})()));
const out={parts:parts.map(o=>({id:o.id,b:bounds(o),alpha:o.alpha,raw:Array.from(o.raw)})),pilots:Object.fromEntries(['p_0518_0066','p_0518_0069'].map(k=>[k,context.hopePhotoFitPilots[k]])),pose:a.view()};
fs.writeFileSync('./pass10-a-runtime.json',JSON.stringify(out));console.log(JSON.stringify(out.parts.map(o=>({id:o.id,b:o.b,alpha:o.alpha}))));
`;
new Function('require','__dirname',h+run)(require,__dirname);

// Read-only model/ground diagnostic for the garden path. No application mutation.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0].replace('timeout:30000','timeout:90000');
const checks=String.raw`
const a=context.__audit;
for(const file of ['hope-photo-passage-ground.js','hope-photo-garden-lettuce.js','hope-photo-landscape.js','hope-photo-garden-context.js','hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context,{filename:file});
a.openCompare('wa27_0031');
const bounds=o=>{let b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=6)for(let k=0;k<3;k++){b[k]=Math.min(b[k],o.raw[i+k]);b[k+3]=Math.max(b[k+3],o.raw[i+k]);}return b;};
const nearGround=[],selected=new Set(["HOPE-PHOTO-LOW-GROUND-COVER-0", "HOPE-PHOTO-LOW-GROUND-COVER-1", "HOPE-PHOTO-LOW-GROUND-COVER-2", "V49-RT03-PHOTO-GRASS", "site-P_CAMPUS", "site-P_GARDEN", "site-P_PATH"]);
for(const o of a.meshes){if(!selected.has(o.id)||!a.canRender(o)||!o.raw?.length)continue;const b=bounds(o);if(b[3]<45||b[0]>65||b[5]<37||b[2]>78||b[1]>.06)continue;const triangles=[];for(let i=0;i+17<o.raw.length;i+=18){const ps=[0,6,12].map(j=>Array.from(o.raw.slice(i+j,i+j+3)));if(ps.some(p=>p[0]>=43&&p[0]<=66&&p[2]>=36&&p[2]<=79)&&ps.every(p=>p[1]<.06))triangles.push(ps);}if(triangles.length)nearGround.push({id:o.id,cat:o.cat,bounds:b,col:o.col,material:o.v8Material,triangles});}
const report={nearGround,poses:Object.fromEntries(['oct26_garden','wa27_0028','wa27_0029','wa27_0031'].map(k=>[k,context.hopePhotoFitPilots[k]?.candidatePose])),v47:context.hopeV47GardenLayout,v49:context.hopeV49GardenEvidence};
fs.writeFileSync(path.join(__dirname,'pass9_garden_runtime_ground.json'),JSON.stringify(report,null,2)+'\n');console.log(nearGround.map(o=>({id:o.id,cat:o.cat,bounds:o.bounds,triangles:o.triangles.length})));`;
new Function('require','__dirname',harness+checks)(require,__dirname);

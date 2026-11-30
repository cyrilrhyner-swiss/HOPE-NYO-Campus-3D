const fs=require('node:fs'),path=require('node:path');
let h=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0].replace('timeout:30000','timeout:90000');
const setup=String.raw`window.__tankRegistrationStages=[];window.__takeTankStage=function(name){
 const selection=/^(?:tanks-(?:body|rim|base|circumference)|PHOTO-(?:RIBBED-TANK-SHELLS|TANK-LIDS)|V9-OTHER-TANK-BASES-SOURCE|V17-RT0[23]-|V46-RT02-COLLECTOR|V50-RT03|V52-RT03)/;
 const parts=[];for(const o of meshes){if(o.hidden||!selection.test(o.id)||!o.raw?.length)continue;for(const [tank,z0,z1]of [['RT02',-2,10],['RT03',35,45]]){
 const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];let count=0;for(let j=0;j<o.raw.length;j+=6){const x=o.raw[j],z=o.raw[j+2];if(x<40||x>65||z<z0||z>z1)continue;count++;for(let k=0;k<3;k++){b[k]=Math.min(b[k],o.raw[j+k]);b[k+3]=Math.max(b[k+3],o.raw[j+k]);}}if(count)parts.push({id:o.id,tank,vertices:count,bounds:b,centreXZ:[(b[0]+b[3])/2,(b[2]+b[5])/2]});}}
 window.__tankRegistrationStages.push({name,parts,entities:{rt02:entities.rt02?.pos?.slice(),rt03:entities.rt03?.pos?.slice()},v45:window.hopeRT02Adjustment?.getReport?.()});};
window.__takeTankStage('beforeV33');
`;
const hooks=[['// V33 geometry registration.',setup],['// R28 existing-site alignment.',"window.__takeTankStage('afterV33_beforeR28');\n"],['// R28 2D-based indicative furnishings',"window.__takeTankStage('afterR28');\n"],['// V45: the user adjusted RT-02',"window.__takeTankStage('beforeV45');\n"],['// V49: paired hanging lamps',"window.__takeTankStage('afterV45');\n"]];
let transforms='';for(const [marker,code]of hooks)transforms+='scripts[i]=scripts[i].replace('+JSON.stringify(marker)+','+JSON.stringify(code+marker)+');';
h=h.replace('for(let i=0;i<scripts.length;i++){try{','for(let i=0;i<scripts.length;i++){'+transforms+'try{');
const run=String.raw`
context.__takeTankStage('finalInline');const load=f=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+f),'utf8'),context,{filename:f});
for(const f of ['hope-photo-building-details.js','hope-photo-exterior-bands.js','hope-photo-storage-bands.js','hope-photo-passage-ground.js','hope-photo-roof-details.js'])load(f);context.__takeTankStage('afterLateAdapters');
fs.writeFileSync(path.join(__dirname,'pass10_tank_registration_runtime.json'),JSON.stringify(context.__tankRegistrationStages,null,2)+'\n');
for(const stage of context.__tankRegistrationStages)console.log(JSON.stringify({name:stage.name,parts:stage.parts.filter(p=>['tanks-body','V9-OTHER-TANK-BASES-SOURCE','PHOTO-TANK-LIDS'].includes(p.id)),entities:stage.entities,v45:stage.v45&&{before:stage.v45.before,after:stage.v45.after,deltaX:stage.v45.deltaX,deltaZ:stage.v45.deltaZ}}));
`;
new Function('require','__dirname',h+run)(require,__dirname);

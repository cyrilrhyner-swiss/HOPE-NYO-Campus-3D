// Check the actual scene before and after Full's lazy materials are installed.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit;
const load=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets',file),'utf8'),context);
for(const file of ['hope-photo-exterior-bands.js','hope-photo-a-veranda-repair.js',
 'hope-photo-a-veranda-landing.js','hope-photo-b-veranda.js','hope-photo-roof-details.js',
 'hope-photo-building-details.js','hope-photo-teacher-repair.js','hope-photo-final-block-a.js',
 'hope-photo-final-block-b.js','hope-photo-primary3-reveal.js','hope-photo-teacher-b-reveal.js'])load(file);
const find=id=>a.meshes.find(o=>o.id===id&&!o.hidden);
const plain=x=>JSON.parse(JSON.stringify(x));
const before=a.meshes.map(o=>({o,raw:o.raw,alpha:o.alpha,hidden:o.hidden,col:plain(o.col||[])}));
const views=JSON.stringify(a.v15Store.exportObject().views);
const doorStates=JSON.stringify(context.hopeDoorControls.getState());
load('hope-photo-classroom-palette.js');
const report=context.hopeClassroomPalette;
assert(report&&report.enamel.length>100&&report.glass.length>25&&report.mint.length>8);
assert(!context.HopeMeasuredMaterials&&!context.HopeWindowOptics,'Fast can install the palette without photo texture modules');
for(const {o,raw,alpha,hidden,col} of before){
 assert.equal(o.raw,raw,'the shared palette cannot modify the source geometry');
 assert.equal(o.hidden,hidden);
 if(!o.hopeClassroomGlass)assert.equal(o.alpha,alpha);
 if(!Object.values(report).some(ids=>ids.includes(o.id)))assert.deepEqual(plain(o.col||[]),col,'unrelated objects keep their colours');
}
const aBrick=find('EX-Awall'),bBrick=find('EX-Bwall'),bEnd=find('EX-B-HIGH-WALL-TRAPEZOIDS');
assert.deepEqual(plain(aBrick.col),[191,170,139].map(v=>v/255));
for(const o of [bBrick,bEnd])assert.deepEqual(plain(o.col),[191,164,135].map(v=>v/255));
for(const [ids,rgb] of [
 [['EX-A-ROOF-EDGES','HOPE-PHOTO-A-VERANDA-FASCIA'],[21,94,172]],
 [['EX-B-ROOF-EDGES','EX-B-PHOTO-VERANDA-FASCIA-BLUE'],[19,93,166]]
])for(const id of ids)assert.deepEqual(plain(find(id).col),rgb.map(v=>v/255));
const glass=[find('EX-A-V12-REAR-WALL-WINDOW-1-BATCH-GLAZING'),find('EX-B-V12-REAR-WALL-WINDOW-1-BATCH-GLAZING')];
assert(glass.every(o=>o.hopeClassroomGlass&&o.alpha>0&&o.alpha<.35));
const baseColors=a.meshes.filter(o=>Object.keys(report).some(key=>key!=='sources'&&report[key].includes(o.id))).map(o=>[o,o.col.slice()]);
load('hope-photo-classroom-palette.js');
assert.equal(context.hopeClassroomPalette,report,'repeated installation is idempotent');
for(const [id,kind] of [['EX-A-ROOF-SOFFIT',6],['EX-B-ROOF-SOFFIT',5],['EX-B-PHOTO-VERANDA-SHEET-UNDERSIDE',7]]){
 const roof=find(id);
 assert.equal(roof.hopeClassroomSheet,kind);
 assert(context.HopeClassroomRoofSheets.pitch(kind)>0);
}

load('hope-photo-classroom-finishes.js');
load('hope-photo-measured-materials.js');
assert.equal(bBrick.hopeMeasuredSurface.tile,bEnd.hopeMeasuredSurface.tile,'Block B upper masonry uses the same photo sample as its main wall');
assert.deepEqual(plain(bBrick.hopeMeasuredSurface.rect),plain(bEnd.hopeMeasuredSurface.rect),'one repeat crosses the Block B joint');
assert.equal(aBrick.hopeExteriorFinish,1);

// A uniform bright atlas isolates the reflection calculation from camera
// registration, and lets the CPU shader be compared with the old gain.
const originalImage=context.Image,originalOptions=context.document.createElement;
const pixels=new Uint8ClampedArray(1024*1024*4).fill(222);
pixels.fill(4,512*1024*4);
context.Image=class{naturalWidth=1024;naturalHeight=1024;set src(_){this.onload?.();}};
context.document.createElement=(tag)=>tag==='canvas'?{getContext:()=>({drawImage(){},getImageData:()=>({data:pixels})})}:originalOptions(tag);
load('hope-window-optics.js');
context.Image=originalImage;context.document.createElement=originalOptions;
for(const o of glass){
 assert.equal(o.hopeWindowOptics.reflectedGain,.58);
 assert.equal(o.hopeWindowOptics.grazingGain,.62);
}
const face=[1,0,0,80,0,0,80,glass[0],1,0,0,1,1,5,0,5,5,5];
const opts={inverseVP:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],eye:[0,0,0],daylight:1};
function reflected(reflectedGain,grazingGain,testFace=face){
 const o=face[7],pane=o.hopeWindowOptics;
 o.hopeWindowOptics={...pane,reflectedGain,grazingGain};
 const rgba=Uint8ClampedArray.from([38,43,52,255]);
 context.HopeWindowOptics.cpuSurface(testFace,opts,80,80)(rgba,0,40,40,.2,0,0,0);
 o.hopeWindowOptics=pane;
 return [...rgba];
}
const muted=reflected(.58,.62),original=reflected(1,.958);
assert(muted[0]<original[0]&&muted[1]<original[1]&&muted[2]<original[2],'bright highlights are reduced while the pane stays transparent over the scene');
assert(muted[0]<reflected(.58,.958)[0],'the grazing-angle response reduces the bright veil independently of reflection radiance');
const perpendicular=face.slice();perpendicular[8]=0;perpendicular[10]=1;
assert.deepEqual(reflected(.58,.62,perpendicular),reflected(.58,.958,perpendicular),'near-normal Fresnel response stays intact');
for(const [o,col] of baseColors)assert.deepEqual(plain(o.col),plain(col),'Full does not recolour the shared base palette');
assert.equal(JSON.stringify(a.v15Store.exportObject().views),views);
assert.equal(JSON.stringify(context.hopeDoorControls.getState()),doorStates);
console.log('Fast/Full palette, Block B masonry continuity, three roof profiles, window highlight response and original camera/door state passed.');
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);

// Compare actual mesh bounds to the two wall openings and the registered photo.
// The same saved pose and doorway/window hardware must survive the update.
const fs=require('node:fs'),path=require('node:path');
const harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8').split("const assert=require('node:assert/strict')")[0];
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit;
const load=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
for(const file of ['hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js','hope-photo-middle-class.js','hope-photo-final-interiors.js'])load(file);
const records=JSON.stringify(a.v15Store.exportObject().views);
const all=a.meshes.map(o=>[o,o.raw,!!o.hidden]);
load('hope-photo-nursery-displays.js');
const report=context.hopeMiddleClassDisplays,panels=a.meshes.filter(o=>o.hopeTeachingPrint);
assert.equal(Object.keys(report.sizes).length,5);
assert.equal(new Set(panels.map(o=>o.hopeTeachingPrint.key)).size,5);
assert.equal(records,JSON.stringify(a.v15Store.exportObject().views));
for(const [old,vertices,hidden] of all){
 assert.equal(old.raw,vertices);
 const retired=/HOPE-PHOTO-FINAL-NURSERY-A2-(FOLDED-MARKERS|CENTRAL-CARD)/.test(old.id);
 assert.equal(!!old.hidden,retired||hidden);
}
const canvas=ids.get('view');canvas.clientWidth=780;canvas.clientHeight=585;
context.hopePhotoReview.select('oct26_a_middle');a.openCompare('oct26_a_middle');a.drawCpu();
const scan=(list,screen=false)=>{
 const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
 for(const o of list)for(let i=0;i<o.raw.length;i+=6){
  let p=Array.from(o.raw.slice(i,i+3));
  if(screen){const q=a.screenPoint(p);assert(q);p=[1600*q.x/780,1200*q.y/585,q.z];}
  p.forEach((v,j)=>{lo[j]=Math.min(lo[j],v);hi[j]=Math.max(hi[j],v)});
 }
 return [lo,hi];
};
const panel=key=>panels.filter(o=>o.hopeTeachingPrint.key===key);
const [countLo,countHi]=scan(panel('middleCounting')),[figLo,figHi]=scan(panel('middleFigure'));
assert(countLo[2]>21.36&&countHi[2]<22.18,'chart stays between the existing rear windows');
assert(figLo[2]>18.69&&figHi[2]<19.26,'figure stays between the existing door and window');
const [p,q]=scan(panel('middleCounting'),true);
assert(Math.abs(p[0]-543)<15&&Math.abs(q[0]-608)<15&&Math.abs(p[1]-614)<16&&Math.abs(q[1]-710)<18,'coloured chart lies inside the close reference pixels with the fixed camera');
const board=a.meshes.find(o=>o.id==='HOPE-PHOTO-A2-MIDDLE-BLACKBOARD'),[boardLo,boardHi]=scan([board]);
for(const key of ['middleBoardLeft','middleBoardCentre','middleBoardRight']){
 const [lo,hi]=scan(panel(key));assert(lo[1]>boardHi[1]&&lo[0]>boardLo[0]&&hi[0]<boardHi[0]&&lo[2]<boardLo[2]+.014,'cards mount on the partition, above the board');
}
load('hope-photo-measured-materials.js');
for(const o of panels){assert(o.raw.every(Number.isFinite));assert.equal(o.v14Room,'A2');assert.equal(o.hopeTeachingPrint.key,o.hopeMeasuredSurface.tile.key);}
assert.equal(panel('middleCounting')[0].hopeMeasuredSurface.mode,6);
assert.equal(panel('middleBoardRight')[0].hopeMeasuredSurface.mode,5);
const count=a.meshes.length;load('hope-photo-nursery-displays.js');assert.equal(a.meshes.length,count);
console.log('Middle Class wall displays passed: two retained opening gaps, three board cards, existing Baby sheets and cameras, source crop registration, CPU/GPU mapping, idempotent geometry.');
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);

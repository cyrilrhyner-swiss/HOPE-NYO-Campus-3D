const fs=require('fs'),path=require('path');
let harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit;
const original=a.meshes.map(o=>({o,raw:o.raw,hidden:o.hidden,col:JSON.stringify(o.col)})),saved=JSON.stringify(a.v15Store.exportObject().views);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-exterior-bands.js'),'utf8'),context);
const report=context.hopePhotoExteriorBands;assert(report?.initialized);assert(report.removedArea>.1);
const source=a.meshes.find(o=>o.id===report.retired[0]),fixed=a.meshes.find(o=>o.id===report.created[0]),end=a.meshes.find(o=>o.id===report.created[1]);
function hit(o,p,axis){const axes=[0,1,2].filter(a=>a!==axis);for(let i=0;i+17<o.raw.length;i+=18){const v=[0,6,12].map(j=>Array.from(o.raw.slice(i+j,i+j+3)));if(v.some(q=>Math.abs(q[axis]-p[axis])>.003))continue;const [u,w]=axes,[aa,b,c]=v,d=(b[w]-c[w])*(aa[u]-c[u])+(c[u]-b[u])*(aa[w]-c[w]);if(Math.abs(d)<1e-10)continue;const x=((b[w]-c[w])*(p[u]-c[u])+(c[u]-b[u])*(p[w]-c[w]))/d,y=((c[w]-aa[w])*(p[u]-c[u])+(aa[u]-c[u])*(p[w]-c[w]))/d;if(x>=-1e-6&&y>=-1e-6&&x+y<=1+1e-6)return true;}return false;}
let removed=0,preserved=0;
for(const x of [14.955,21.911])for(const z of [13,15,17,22,25,30,33]){
 if(hit(source,[x,3.16,z],0)){assert(!hit(fixed,[x,3.16,z],0),'extra upper stripe removed');removed++;}
 for(const y of [1.5,2.7])if(hit(source,[x,y,z],0)){assert(hit(fixed,[x,y,z],0),'retained lower beam/opening paint unchanged');preserved++;}
}
assert(removed>=6,'meaningful stripe probes');assert(preserved>=6,'meaningful retained paint probes');
for(const x of [14.955,21.911])for(const z of report.retainedPierAxes)if(hit(source,[x,3.16,z],0))assert(hit(fixed,[x,3.16,z],0),'vertical pier stays continuous');
assert(hit(end,[18,2.7,7.975],2),'entry beam at common height');assert(!hit(end,[18,1.95,7.975],2),'wrong lower entry stripe absent');
const endFrame=a.meshes.find(o=>o.id==='V16-B-END-WALL-MINT-CROSS-FRAMES');
const foot=a.meshes.find(o=>o.id==='HOPE-PHOTO-B-ENTRY-END-PIER-FOOT');
const skirt=.27,beamBottom=report.entryBeam[0],beamTop=report.entryBeam[1];
const fraction=(beamTop-beamBottom)/(beamTop-skirt);
assert(fraction>.11&&fraction<.125,'end band has the relative thickness observed on both sides of RT01');
for(const y of [2.53,2.70]){
 assert(hit(end,[21.635,y,7.975],2),'beam reaches across the former gap');
 assert(hit(endFrame,[21.72,y,7.987],2),'the edge pier carries the band to the corner');
 assert(hit(end,[21.89,y,7.987],2)&&hit(end,[21.93,y,8.025],0),'end face wraps onto the long wall');
 assert(hit(fixed,[21.911,y,9.5],0),'adjoining courtyard band remains connected at its revised depth');
}
assert(!hit(fixed,[21.911,2.48,15],0),'widening the beam leaves the glazed opening clear');
assert(hit(foot,[21.89,.17,7.987],2)&&hit(foot,[21.93,.17,8.025],0),'dark skirting continues around the foot');
assert(hit(end,[21.93,3.50,8.025],0)&&!hit(end,[21.93,3.55,8.025],0),'the upper corner meets the sloping roof head');
for(const o of original){assert.equal(o.o.raw,o.raw,'source geometry retained');assert.equal(JSON.stringify(o.o.col),o.col);assert.equal(o.o.hidden,report.retired.includes(o.o.id)?true:o.hidden,'only the two source paint groups are retired');}
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved,'saved views unchanged');
console.log(JSON.stringify({pass:true,removedStripeProbes:removed,preservedPaintProbes:preserved,sourceBuffersRetained:true,savedViewsUnchanged:true}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);

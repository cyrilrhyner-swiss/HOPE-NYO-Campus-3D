// Teacher-room green finish must match the actual upper wall outline while
// keeping the exterior, openings and saved photo views unchanged.
const fs=require('fs'),path=require('path');
let harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,api=context.hopePhotoCorrectionScene;
assert.equal(typeof api.clipPolygon,'function');
const upperSourceIds=['EX-A-V9-OFFICE-CORRECTED-UPPER-WALL','EX-B-HIGH-WALL-TRAPEZOIDS'];
const originals=a.meshes.filter(o=>upperSourceIds.includes(o.id)).map(o=>({o,raw:Array.from(o.raw),col:Array.from(o.col),hidden:o.hidden,material:o.v8Material}));
const views=JSON.stringify(a.v15Store.exportObject().views);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-building-details.js'),'utf8'),context);
const report=context.hopePhotoTeacherUpperRepair;assert.equal(report.panels.length,2,'rear upper walls of each teacher room are painted');
function clips(poly,axis,value,greater){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=(a[axis]-value)*(greater?1:-1),db=(b[axis]-value)*(greater?1:-1),ia=da>=0,ib=db>=0;if(ia)out.push(a);if(ia!==ib){const t=da/(da-db);out.push(a.map((v,j)=>v+(b[j]-v)*t));}}return out;}
function areaOf(o,x,z0,z1){let area=0;for(let k=0;k+17<o.raw.length;k+=18){if(![0,6,12].every(j=>Math.abs(o.raw[k+j]-x)<.003))continue;let p=[0,6,12].map(j=>[o.raw[k+j+1],o.raw[k+j+2]]);for(const [axis,value,greater]of [[0,3.18,true],[1,z0,true],[1,z1,false]]){p=clips(p,axis,value,greater);if(p.length<3)break;}for(let i=1;i+1<p.length;i++)area+=Math.abs((p[i][0]-p[0][0])*(p[i+1][1]-p[0][1])-(p[i][1]-p[0][1])*(p[i+1][0]-p[0][0]))/2;}return area;}
function pointHit(o,x,y,z){for(let i=0;i+17<o.raw.length;i+=18){if(![0,6,12].every(j=>Math.abs(o.raw[i+j]-x)<.003))continue;const r=o.raw,ay=r[i+1],az=r[i+2],by=r[i+7],bz=r[i+8],cy=r[i+13],cz=r[i+14],d=(bz-cz)*(ay-cy)+(cy-by)*(az-cz);if(Math.abs(d)<1e-10)continue;const u=((bz-cz)*(y-cy)+(cy-by)*(z-cz))/d,v=((cz-az)*(y-cy)+(ay-cy)*(z-cz))/d;if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7)return true;}return false;}
let checks=0,totalArea=0;
for(const p of report.panels){const source=a.meshes.find(o=>o.id===p.source),panel=a.meshes.find(o=>o.id===p.id);assert(panel);assert(!panel.hidden&&!panel.photoOnly&&!panel.roof,'architectural paint remains with photo details hidden');assert.equal(panel.v8Material,2);assert.deepEqual(Array.from(panel.col),[138/255,181/255,142/255]);
 const expected=areaOf(source,p.outer,p.z0,p.z1),actual=areaOf(panel,p.inner,p.z0,p.z1);assert(expected>.1,'source wall extends above base finish');assert(Math.abs(actual-expected)<1e-4,'exact source silhouette area retained');totalArea+=actual;
 for(let i=0;i<panel.raw.length;i+=6){assert(Math.abs(panel.raw[i]-p.inner)<.001);assert.equal(panel.raw[i+3],p.normal);assert.equal(panel.raw[i+4],0);assert.equal(panel.raw[i+5],0);assert(panel.raw[i+1]>=3.18-.00001);assert(panel.raw[i+2]>=p.z0-.00001&&panel.raw[i+2]<=p.z1+.00001);}
 for(let i=0;i<47;i++){const z=p.z0+.013+(p.z1-p.z0-.026)*(i+.17)/47;for(const y of [3.193,3.247,3.41,3.62,3.85,4.08,4.29]){assert.equal(pointHit(panel,p.inner,y,z),pointHit(source,p.outer,y,z),'actual wall silhouette and openings match');checks++;}}
}
for(const s of originals){assert.deepEqual(Array.from(s.o.raw),s.raw,'exterior geometry unchanged');assert.deepEqual(Array.from(s.o.col),s.col);assert.equal(s.o.hidden,s.hidden);assert.equal(s.o.v8Material,s.material);}
assert.equal(JSON.stringify(a.v15Store.exportObject().views),views,'saved views untouched');
console.log(JSON.stringify({pass:true,teacherUpperPanels:report.panels.length,silhouetteChecks:checks,area_m2:totalArea,exteriorUnchanged:true,savedViewsUnchanged:true}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);

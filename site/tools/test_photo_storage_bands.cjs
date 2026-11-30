const fs=require('fs'),path=require('path');
let harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
const checks=String.raw`
const assert=require('node:assert/strict'),crypto=require('node:crypto'),a=context.__audit;
const hash=o=>crypto.createHash('sha256').update(Buffer.from(o.raw.buffer,o.raw.byteOffset,o.raw.byteLength)).digest('hex');
const originals=a.meshes.map(o=>({o,raw:o.raw,hash:hash(o),hidden:o.hidden,col:JSON.stringify(o.col)}));
const saved=JSON.stringify(a.v15Store.exportObject().views);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-storage-bands.js'),'utf8'),context);
const report=context.hopePhotoStorageBands;assert(report?.initialized);assert.equal(report.created.length,5);
const roof=a.meshes.find(o=>o.id==='R28-STORAGE-ROOF'),added=report.created.map(id=>a.meshes.find(o=>o.id===id));
const bounds=o=>{const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=6)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],o.raw[i+j]);hi[j]=Math.max(hi[j],o.raw[i+j]);}return {lo,hi};};
// Independent vertical intersection with actual underside triangles, rather
// than copying the correction's plane equation.
function underside(x,z){for(let i=0;i+17<roof.raw.length;i+=18){if(roof.raw[i+4]>-.8)continue;const [p,q,r]=[0,6,12].map(j=>Array.from(roof.raw.slice(i+j,i+j+3))),d=(q[2]-r[2])*(p[0]-r[0])+(r[0]-q[0])*(p[2]-r[2]);if(Math.abs(d)<1e-12)continue;const u=((q[2]-r[2])*(x-r[0])+(r[0]-q[0])*(z-r[2]))/d,v=((r[2]-p[2])*(x-r[0])+(p[0]-r[0])*(z-r[2]))/d;if(u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6)return p[1]*u+q[1]*v+r[1]*(1-u-v);}throw Error('No retained roof above '+x+','+z);}
function surfaceHit(o,p,axis){const axes=[0,1,2].filter(a=>a!==axis);for(let i=0;i+17<o.raw.length;i+=18){const v=[0,6,12].map(j=>Array.from(o.raw.slice(i+j,i+j+3)));if(v.some(q=>Math.abs(q[axis]-p[axis])>.0002))continue;const [u,w]=axes,[aa,b,c]=v,d=(b[w]-c[w])*(aa[u]-c[u])+(c[u]-b[u])*(aa[w]-c[w]);if(Math.abs(d)<1e-10)continue;const x=((b[w]-c[w])*(p[u]-c[u])+(c[u]-b[u])*(p[w]-c[w]))/d,y=((c[w]-aa[w])*(p[u]-c[u])+(aa[u]-c[u])*(p[w]-c[w]))/d;if(x>=-1e-6&&y>=-1e-6&&x+y<=1+1e-6)return true;}return false;}
let cornerProbes=0,roofProbes=0;
for(let n=0;n<4;n++){
 const old=a.meshes.find(o=>o.id===report.retained[n]),b=bounds(old),paint=added[n],f=bounds(paint);
 assert(Math.abs(f.lo[0]-b.lo[0])<1e-6&&Math.abs(f.hi[0]-b.hi[0])<1e-6&&Math.abs(f.lo[2]-b.lo[2])<1e-6&&Math.abs(f.hi[2]-b.hi[2])<1e-6,'corner cross-section retained');
 for(const x of [b.lo[0],b.hi[0]]){const z=(b.lo[2]+b.hi[2])/2,y=underside(x,z)-.004;assert(surfaceHit(paint,[x,y,z],0),'green continues to retained roof');assert(surfaceHit(paint,[x,b.hi[1]-.002,z],0),'green joins original without a gap');cornerProbes+=2;}
}
for(const paint of added)for(let i=0;i<paint.raw.length;i+=6){const [x,y,z,nx,ny]=paint.raw.slice(i,i+6);assert(y<=underside(x,z)+1e-5,'paint never penetrates roof');if(ny>.8){assert(Math.abs(underside(x,z)-y-.002)<1e-5,'paint top follows roof within 2mm');roofProbes++;}}
const pier=added[4],p=bounds(pier),z=(p.lo[2]+p.hi[2])/2;
assert(p.hi[0]-p.lo[0]<.01,'thin painted strip, not a new structural wall');assert(Math.abs(p.lo[1]-.13)<1e-6,'black plinth retained');
for(const y of [.14,.8,1.8,2.4,underside(p.lo[0],z)-.005])assert(surfaceHit(pier,[p.lo[0],y,z],0),'tank-side green strip continuous');
assert(p.lo[2]>1.8&&p.hi[2]<6.7,'strip stays on solid side wall away from end openings');
for(const key of report.sources){a.openCompare(key);for(const paint of added)assert(a.canRender(paint),'storage paint available in comparison '+key);a.closeCompare();}
const span=report.overheadSpan;
assert(span&&span.paths.length===2&&span.gap>2&&span.gap<2.2,'one main span with the finer parallel line');
const [main,lower]=span.paths;
for(const path of span.paths){
 const cable=a.meshes.find(o=>o.id===path.id);
 assert(cable.hopePhotoStorageCable&&cable.raw.length<3600&&cable.raw.every(Number.isFinite));
 assert.deepEqual(Array.from(path.points[0]),Array.from(span.classroomEnd));
 assert(Math.hypot(...path.points.at(-1).map((v,i)=>v-span.workshopEnd[i]))<1e-7);
 assert(path.points.every((p,i)=>i===0||p[2]<path.points[i-1][2]),'cable follows one uninterrupted span');
 assert(path.points.every(p=>p[1]>2.77),'cable remains above the walking approach');
}
const centre=main.points[main.points.length>>1],lowerCentre=lower.points[lower.points.length>>1];
assert(centre[1]<span.workshopEnd[1]&&lowerCentre[1]<centre[1]-.05,'main cable sags above the finer line');
assert(Math.abs(underside(span.workshopEnd[0],span.workshopEnd[2])-span.workshopEnd[1]-.06)<1e-5,'the storage end is below a real soffit triangle');
a.openCompare('oct26_storage_tank');
let eye=Array.from(context.hopeCameraFitBridge.state().pose.eye);
const sub=(x,y)=>x.map((n,i)=>n-y[i]),dot=(x,y)=>x.reduce((s,n,i)=>s+n*y[i],0),cross=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
function nearest(target){const dir=sub(target,eye);let best=Infinity,id=null;for(const o of a.meshes){if(!a.canRender(o)||a.surfaceAlpha(o,true)<.999)continue;for(let i=0;i+17<o.raw.length;i+=18){const tri=[0,6,12].map(j=>Array.from(o.raw.slice(i+j,i+j+3))),e1=sub(tri[1],tri[0]),e2=sub(tri[2],tri[0]),h=cross(dir,e2),det=dot(e1,h);if(Math.abs(det)<1e-10)continue;const t=sub(eye,tri[0]),u=dot(t,h)/det;if(u<0||u>1)continue;const q=cross(t,e1),v=dot(dir,q)/det;if(v<0||u+v>1)continue;const d=dot(e2,q)/det;if(d>1e-5&&d<best){best=d;id=o.id;}}}return id;}
let visiblePierProbes=0;for(const y of [.5,1.5,2.7])if(nearest([p.lo[0],y,z])===pier.id)visiblePierProbes++;
assert(visiblePierProbes>=2,'photographed strip is visible beside RT02, not completely hidden by the tank');
assert(nearest(centre)===main.id,'overhead span is visible in original storage tank comparison');a.closeCompare();
a.openCompare('oct26_passage');eye=Array.from(context.hopeCameraFitBridge.state().pose.eye);
assert(nearest(centre)===main.id,'overhead span is visible from the registered passage view');a.closeCompare();
for(const v of originals){assert.equal(v.o.raw,v.raw);assert.equal(hash(v.o),v.hash,'all original geometry unchanged');assert.equal(v.o.hidden,v.hidden,'no original meshes retired');assert.equal(JSON.stringify(v.o.col),v.col,'original material unchanged');}
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved,'saved cameras unchanged');
const count=a.meshes.length;assert.equal(context.HopePhotoStorageBands.init(context.hopePhotoCorrectionScene),report);assert.equal(a.meshes.length,count,'initialization is idempotent');
console.log(JSON.stringify({pass:true,cornerContinuityProbes:cornerProbes,independentRoofIntersections:roofProbes,visibleTankWallPierProbes:visiblePierProbes,cableVisibleInTwoOriginalViews:true,allOriginalGeometryAndVisibilityUnchanged:true,savedViewsUnchanged:true}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);

// Real scene geometry: joined canopy/post/steel and drainage continuity.
const fs=require('fs'),path=require('path');
let harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,api=context.hopePhotoCorrectionScene;
for(const file of ['hope-photo-building-details.js','hope-photo-exterior-bands.js','hope-photo-teacher-repair.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
const saved=JSON.stringify(a.v15Store.exportObject().views),originals=a.meshes.map(o=>({o,raw:o.raw,values:Array.from(o.raw||[]),col:Array.from(o.col||[]),hidden:o.hidden})),bounds=o=>{const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=6)for(let j=0;j<3;j++){b[j]=Math.min(b[j],o.raw[i+j]);b[j+3]=Math.max(b[j+3],o.raw[i+j]);}return b;};
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-a-veranda-repair.js'),'utf8'),context);
const report=context.hopePhotoAVerandaRepair;assert(report&&report.frames.length===7);
assert(Math.abs(report.canopy.postX-report.canopy.outer-.28)<1e-10);assert(report.canopy.oldOuter<report.canopy.outer-.8,'oversized inherited overhang reduced');
const src=id=>a.meshes.find(o=>o.id===id),at=x=>{const p=report.canopy.soffit;return p.y0+(p.y1-p.y0)*(x-p.x0)/(p.x1-p.x0);};
const near=(a,b)=>Math.abs(a-b)<1e-5;
const soffit=src('HOPE-PHOTO-A-VERANDA-SOFFIT'),sheet=src('HOPE-PHOTO-A-VERANDA-SHEET');
const profile=report.canopy.soffit,floor=bounds(src('EX-Averanda_floor'));
const undersideBounds=bounds(soffit),sheetBounds=bounds(sheet);
assert(near(report.canopy.slabTop,floor[4]),'post feet use the visible concrete top');
for(const i of [0,2,3,5])assert(near(undersideBounds[i],sheetBounds[i]),'folded soffit fits the existing canopy');
assert(profile.pitch>.10&&profile.pitch<.11&&near(profile.ribHeight,.012));
assert.equal(soffit.raw.length/18,8*profile.count);
let pan=0,crest=0;
for(let i=0;i<soffit.raw.length;i+=18){
 const [x,y,z,nx,ny,nz]=soffit.raw.slice(i,i+6);
 const offset=y-at(x);
 assert(offset>=-1e-6&&offset<=profile.ribHeight+1e-6,'the profile stays inside the existing sheet envelope');
 const p=[soffit.raw[i+6]-x,soffit.raw[i+7]-y,soffit.raw[i+8]-z];
 const q=[soffit.raw[i+12]-x,soffit.raw[i+13]-y,soffit.raw[i+14]-z];
 const cross=[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
 assert(ny<0&&cross[1]<0&&cross[0]*nx+cross[1]*ny+cross[2]*nz>0,'the profile actually faces the veranda');
 if(near(offset,0))pan++;
 if(near(offset,profile.ribHeight))crest++;
}
assert.equal(pan,4*profile.count);
assert.equal(crest,4*profile.count);
assert(a.canRender(soffit));
a.state.roof=false;
assert(!a.canRender(soffit),'the folded underside follows the roof visibility toggle');
a.state.roof=true;
for(const [i,f]of report.frames.entries()){
 const old=bounds(src(f.sourcePost)),next=bounds(src('HOPE-PHOTO-A-VERANDA-POST-'+i));
 for(const j of [0,3])assert(Math.abs(next[j]-old[j])<1e-6,'post line and section retained');
 assert(near(f.foot,floor[4]-.001)&&near(next[1],f.foot),'post is seated in the original concrete level');
 assert(Math.abs((next[5]-next[2])-(old[5]-old[2]))<1e-5,'round stock keeps its diameter along Z');
 assert(Math.abs(next[4]-f.top)<1e-6);assert(Math.abs((next[0]+next[3])/2-f.x)<1e-6);assert(Math.abs((next[2]+next[5])/2-f.z)<3e-6);
 const slope=(f.upper[1][1]-f.upper[0][1])/(f.upper[1][0]-f.upper[0][0]),cos=1/Math.sqrt(1+slope*slope),center=at(f.x)-.101;
 assert(f.top>center-.033*cos&&f.top<center,'post terminates inside the rafter');
 for(const rail of report.rails){const top=at(rail.a[0])-.101+.033*cos,bottom=rail.a[1]-.034;assert(top>=bottom&&top-bottom<.004,'rafters physically meet longitudinal rails');assert(Math.abs(rail.a[1]+.034-at(rail.a[0])+.002)<1e-8,'rails support roof underside');}
 assert(f.upper[0][0]<f.x&&f.upper[1][0]>52.533,'rafter covers post and reaches the wall');
 assert(Math.abs(f.lower[0][1]-(center-.018))<1e-8,'lower chord joins the post/rafter node');
}
const inherited=originals.filter(s=>/^V9-A-THIN-VERANDA-POST-/.test(s.o.id)).map(s=>s.o);
assert.equal(inherited.length,6);assert(inherited.every(post=>post.hidden),'inherited supports are retired');
const midZ=o=>{const b=bounds(o);return (b[2]+b[5])/2;};
const oldStations=inherited.map(midZ).sort((a,b)=>a-b),stations=Array.from(report.frames,f=>f.z);
for(const [i,j] of [[0,0],[1,1],[6,5]])assert(Math.abs(stations[i]-oldStations[j])<1e-6,'corroborated stations retained');
for(const [i,photoZ] of [9.4,14,17.4,21.5,25.3,29.25,33.16].entries())assert(Math.abs(stations[i]-photoZ)<.25,'position fits the two photo readings');
const r=report.drainage,dist=(p,q)=>Math.hypot(...p.map((x,i)=>x-q[i]));
const mainSource=src('V17-RT02-MAIN-ROOF-COLLECTOR'),oldStart=[0,0,0];for(let j=0;j<14;j++)for(let k=0;k<3;k++)oldStart[k]+=mainSource.raw[j*36+k]/14;assert(dist(r[0].points[0],oldStart)<1e-12,'original main-roof outlet retained');
assert(dist(r[0].points.at(-1),r[1].points[0])<1e-12);assert(dist(r[2].points.at(-1),r[1].points[0])<1e-12,'elbow and both collector sections share the exact junction');
assert(dist(r[1].points[1],context.hopeV52RT02Collector.support)<1e-12);assert(dist(r[1].points.at(-1),context.hopeV52RT02Collector.bridge)<1e-12);
assert(Math.abs(r[2].points[0][0]-(report.canopy.outer-.06))<.001,'elbow stays at the moved gutter');
for(const id of report.made){const o=src(id);assert(!o.photoOnly,'physical geometry survives ordinary view');if(/-POST-/.test(id))assert(!o.roof);else if(!id.includes('RT02-'))assert(o.roof,'canopy/steel obey roof toggle');for(const v of o.raw)assert(Number.isFinite(v));}
for(const s of originals){assert.equal(s.o.raw,s.raw);assert.deepEqual(Array.from(s.o.raw||[]),s.values,'original source vertices retained');assert.deepEqual(Array.from(s.o.col||[]),s.col,'source finishes retained');if(!report.retired.includes(s.o.id))assert.equal(s.o.hidden,s.hidden,'unrelated visibility retained');}
for(const id of ['V49-RT02-PASSAGE-PIPE-SUPPORT','V49-RT02-SUPPORT-FOOT','V17-RT02-MAIN-TANK-INLET','EX-A-PULT-MAIN','EX-A-ROOF-SOFFIT','HOPE-PHOTO-A-TEACHER-PORCH-EDGE-STEEL'])assert(!src(id).hidden,'main roof, teacher porch and tank support remain active');
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved);
const count=a.meshes.length;context.HopePhotoAVerandaRepair.init(api);assert.equal(a.meshes.length,count,'idempotent');
// Run the rest of the deferred photo installers in document order. Door
// landmarks and barriers below belong to the final, normally visible scene.
const modules=[...html.matchAll(/<script defer src="assets\/(hope-photo-[^"?]+\.js)(?:\?[^"]*)?"/g)].map(m=>m[1]);
for(const name of modules.slice(modules.indexOf('hope-photo-a-veranda-repair.js')+1))vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets',name),'utf8'),context);
assert.deepEqual(Array.from(context.hopePhotoFinalBlockA.courtyardApproaches.approaches,r=>r.doors.length),[2,1]);
a.state.existing=true;a.nav.eye=[report.canopy.postX,1.72,stations[0]];a.nav.mode='walk';
for(const [i,f] of report.frames.entries()){
 const post=src('HOPE-PHOTO-A-VERANDA-POST-'+i);
 assert(a.canRender(post)&&a.walkBlocked(f.x,f.z),'visible post blocks walking');
 post.hidden=true;
 assert(!a.walkBlocked(f.x,f.z),'only the live post supplies this barrier');
 post.hidden=false;
}
for(const z of oldStations.slice(2,-1))assert(!a.walkBlocked(report.canopy.postX,z),'retired position is walkable');
for(const i of [0,1,2]){
 const reveal=src('EX-A-V21-FRONT-DOOR-'+i+'-MINT-REVEALS');
 const z=midZ(reveal);
 for(const x of [report.canopy.postX-.28,report.canopy.postX,report.canopy.postX+.28])assert(!a.walkBlocked(x,z),'clear line to each of the three door centres');
}
console.log(JSON.stringify({pass:true,seatedPosts:7,profiledSheetRibs:profile.count,joinedPostRafterNodes:7,railRafterContacts:21,walkableDoorCentres:3,exactPipeJunctions:2,overhang:report.canopy.overhang,sourceBuffersAndSavedCamerasRetained:true,tankSupportAndInletUnchanged:true}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);

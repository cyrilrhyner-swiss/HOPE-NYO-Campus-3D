// Real initialized scene: local margin, exact distant path and source preservation.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0].replace('timeout:30000','timeout:90000');
const checks=String.raw`
const assert=require('node:assert/strict'),crypto=require('node:crypto'),a=context.__audit,plain=x=>JSON.parse(JSON.stringify(x));
const load=f=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+f),'utf8'),context,{filename:f});
for(const f of ['hope-photo-building-details.js','hope-photo-exterior-bands.js','hope-photo-teacher-repair.js','hope-photo-a-veranda-repair.js','hope-photo-storage-bands.js','hope-photo-passage-ground.js','hope-photo-roof-details.js','hope-photo-kitchen-repair.js','hope-photo-primary-cabinets.js','hope-photo-room-cables.js','hope-photo-garden-lettuce.js','hope-photo-landscape.js','hope-photo-garden-context.js','hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js','hope-photo-door-evidence.js','hope-photo-door-angles.js'])load(f);
const hash=raw=>crypto.createHash('sha256').update(Buffer.from(raw.buffer,raw.byteOffset,raw.byteLength)).digest('hex');
const all=a.meshes.map(o=>({o,raw:o.raw,hash:hash(o.raw),hidden:o.hidden,col:JSON.stringify(o.col)})),camera=plain(a.v15Store.exportObject()).views,sourcePath=a.meshes.find(o=>o.id==='site-P_PATH'&&!o.hidden),rawPath=Array.from(sourcePath.raw),beforeCount=a.meshes.length;
load('hope-photo-garden-path.js');const report=context.hopePhotoGardenPath;assert(report?.initialized);
assert.equal(context.HopePhotoGardenPath.init(context.hopePhotoCorrectionScene),report,'idempotent initialization returns existing report');assert.equal(a.meshes.length,beforeCount+report.created.length,'no duplicates on second initialization');
const retired=new Set(report.retired),created=a.meshes.filter(o=>o.hopePhotoGardenPath),find=id=>created.find(o=>o.id===id);
for(const s of all){assert.equal(s.o.raw,s.raw,'original buffer identity '+s.o.id);assert.equal(hash(s.raw),s.hash,'original vertices/normals unchanged '+s.o.id);assert.equal(JSON.stringify(s.o.col),s.col,'original colour '+s.o.id);assert.equal(s.o.hidden,retired.has(s.o.id)?true:s.hidden,'visibility limited to retired sources '+s.o.id);}
assert.deepEqual(plain(a.v15Store.exportObject()).views,camera,'no camera/source record edits');
const far=find('HOPE-PHOTO-GARDEN-PATH-DISTANT-RETAINED'),near=find('HOPE-PHOTO-GARDEN-PATH-NEAR-CURVE'),grass=find('HOPE-PHOTO-GARDEN-CURVED-GRASS-MARGIN');assert(far&&near&&grass);
const originalDistant=[];for(let i=0;i<rawPath.length;i+=18)if([0,6,12].every(j=>rawPath[i+j+2]>=45.81))originalDistant.push(...rawPath.slice(i,i+18));
const newDistant=[];for(let i=0;i<far.raw.length;i+=18)if([0,6,12].every(j=>far.raw[i+j+2]>=45.81))newDistant.push(...far.raw.slice(i,i+18));assert.deepEqual(newDistant,originalDistant,'all far-path triangles retain exact positions/normals/order');
for(const o of [near,grass])for(let i=0;i<o.raw.length;i+=6){assert(Number.isFinite(o.raw[i]+o.raw[i+1]+o.raw[i+2]));assert(o.raw[i+2]>=38.0999&&o.raw[i+2]<=45.8001,'near repair remains bounded inZ');assert(o.raw[i]>=46.7999&&o.raw[i]<=62.9001,'near repair remains bounded inX');assert(Math.abs(o.raw[i+4]-1)<1e-8,'upward unit normals');}
for(const o of [near,grass])for(let i=0;i<o.raw.length;i+=18){const p=[0,6,12].map(j=>[o.raw[i+j],o.raw[i+j+1],o.raw[i+j+2]]),u=p[1].map((x,k)=>x-p[0][k]),v=p[2].map((x,k)=>x-p[0][k]),up=u[2]*v[0]-u[0]*v[2];assert(up>1e-8,'consistent nondegenerate upward triangles');}
const cross=o=>{const pts=[];for(let i=0;i<o.raw.length;i+=6)if(Math.abs(o.raw[i+2]-45.8)<.00001)pts.push([o.raw[i],o.raw[i+1]]);return {min:Math.min(...pts.map(p=>p[0])),max:Math.max(...pts.map(p=>p[0])),y:pts[0][1]};};
const n=cross(near),f=cross(far);assert(Math.abs(n.min-f.min)<1e-6&&Math.abs(n.max-f.max)<1e-6&&Math.abs(n.y-f.y)<1e-6,'near corridor joins actual retained path without gap/step');
const inPolygon=(x,z,p)=>{let yes=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;};
for(const o of created.filter(o=>o.id.includes('LOW-GROUND-COVER')))for(let i=0;i<o.raw.length;i+=18){const points=[0,6,12].map(j=>[o.raw[i+j],o.raw[i+j+2]]);if(points.every(p=>p[0]>=48.3999&&p[0]<=62.9001&&p[1]>=38.0999&&p[1]<=42.6801))assert(points.every(p=>inPolygon(...p,report.grassPolygon)),'retained low cover stays on new garden grass');}
// Fixed camera and fence/T02 inventory are retained while moving between photo contexts.
for(const key of ['wa27_0031','oct26_garden','wa27_0028','wa27_0029']){a.openCompare(key);a.closeCompare();}
assert.deepEqual(plain(a.v15Store.exportObject()).views,camera);
console.log(JSON.stringify({pass:true,created:report.created,retired:report.retired,nearZ:[38.1,45.8],distantPathExact:true,sourceBuffersPreserved:true,camerasPreserved:true,join:n,coverChanges:report.coverChanges}));
fs.writeFileSync(path.join(__dirname,'pass9_garden_path_runtime_check.json'),JSON.stringify({pass:true,report,originalBuffersPreserved:all.length,camerasPreserved:true,exactDistantTriangles:originalDistant.length/18,join:n},null,2)+'\n');
`;
new Function('require','__dirname',harness+checks)(require,__dirname);

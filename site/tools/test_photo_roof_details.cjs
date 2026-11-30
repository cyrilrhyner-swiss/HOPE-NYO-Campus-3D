// Check physical sheet/purlin/chord joins against source triangles, not only
// the correction's reported coordinates. No GPU or surveyed-size claim.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
const checks=String.raw`
const assert=require('node:assert/strict'),crypto=require('node:crypto'),a=context.__audit;
const digest=o=>crypto.createHash('sha256').update(Buffer.from(o.raw.buffer,o.raw.byteOffset,o.raw.byteLength)).digest('hex');
const originals=a.meshes.map(o=>({o,raw:o.raw,hash:digest(o),hidden:o.hidden,col:JSON.stringify(o.col)})),saved=JSON.stringify(a.v15Store.exportObject().views);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-roof-details.js'),'utf8'),context);
const report=context.hopePhotoRoofDetails;assert(report?.initialized);assert.equal(report.rooms.length,6);assert.equal(report.contacts.length,72);assert.equal(report.retired.length,3);
const mesh=id=>a.meshes.find(o=>o.id===id),near=(x,y,msg)=>assert(Math.abs(x-y)<5e-6,msg+': '+x+' vs '+y);
const sub=(p,q)=>p.map((v,i)=>v-q[i]),cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],dot=(p,q)=>p.reduce((n,v,i)=>n+v*q[i],0);
function vertical(raw,x,z){const hits=[];for(let i=0;i+17<raw.length;i+=18){const [p,q,r]=[0,6,12].map(j=>Array.from(raw.slice(i+j,i+j+3))),d=(q[2]-r[2])*(p[0]-r[0])+(r[0]-q[0])*(p[2]-r[2]);if(Math.abs(d)<1e-12)continue;const u=((q[2]-r[2])*(x-r[0])+(r[0]-q[0])*(z-r[2]))/d,v=((r[2]-p[2])*(x-r[0])+(p[0]-r[0])*(z-r[2]))/d;if(u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6)hits.push(u*p[1]+v*q[1]+(1-u-v)*r[1]);}return hits;}
const roofRaw=block=>a.meshes.filter(o=>!o.hidden&&(o.id==='EX-'+block+'-ROOF-SOFFIT'||(block==='A'&&o.id.startsWith('EX-A-V36-ROOF-DAYLIGHT-UNDERSIDE')))).flatMap(o=>Array.from(o.raw));
const roofs={A:roofRaw('A'),B:roofRaw('B')},oldSheetGaps=[],oldBearingGaps=[];
const partitions={A:mesh('EX-A-UPPER-PARTITION-INFILL'),B:mesh('EX-B-V65-UPPER-PARTITION-INFILL')};
const partitionStations={};
for(const [block,wall] of Object.entries(partitions)){
 const raw=wall.raw;
 const cap=Array.from(raw).filter((_,i)=>i%6===4&&raw[i]>.9);
 assert.equal(cap.length,18,'three upper wall caps have sloped normals');
 const [x0,x1]=[Math.min(...raw.filter((_,i)=>i%6===0)),Math.max(...raw.filter((_,i)=>i%6===0))];
 const stations=partitionStations[block]=[...new Set(raw.filter((_,i)=>i%6===2))].sort((a,b)=>a-b);
 const outside=mesh('EX-'+block+'-PULT-MAIN').raw;
 for(let i=0;i<stations.length;i+=2)for(let j=1;j<17;j++){
  const x=x0+(x1-x0)*j/17,z=(stations[i]+stations[i+1])/2;
  const hits=vertical(raw,x,z),soffit=vertical(roofs[block],x,z),sheets=vertical(outside,x,z);
  assert(hits.length&&soffit.length&&sheets.length,'physical roof and wall cap share the same footprint');
  const top=Math.max(...hits);
  near(top-Math.min(...soffit),.002,'green partition closes to the underside');
  assert(top<Math.min(...sheets)-.08,'partition top stays below the exterior roof');
 }
}
let roofContacts=0,bearingContacts=0,sourceBottomChecks=0,dividerBearings=0;
for(const room of report.rooms){
 const next=mesh('HOPE-PHOTO-'+room.source+'-JOINED'),base=(room.index-1)*44*216;
 const part=i=>next.raw.slice(base+i*216,base+(i+1)*216);
 for(const [i,truss] of room.trusses.entries()){
  const old=room.sourceMembers[i*19];
  assert.deepEqual(truss.bottom.a,old.a);assert.deepEqual(truss.bottom.b,old.b);sourceBottomChecks++;
 }
 for(const [i,m] of room.purlins.entries()){
  const old=room.sourceMembers[38+i],raw=part(38+i),z=raw.filter((_,j)=>j%6===2);
  const stations=partitionStations[room.block];
  near(m.a[0],old.a[0],'purlin lateral station retained');near(m.b[0],old.b[0],'purlin lateral station retained');
  near(m.r,old.r,'purlin section retained');
  for(const [tip,original,direction] of [[Math.min(...z),old.a,-1],[Math.max(...z),old.b,1]]){
   const toward=stations.filter((wall,j)=>j%2===(direction<0?1:0)&&(wall-original[2])*direction>=0&&(wall-original[2])*direction<.25);
   if(!toward.length){near(tip,original[2],'external end still joins the existing roof verge extension');continue;}
   assert.equal(toward.length,1);
   near((tip-toward[0])*direction,.006,'built purlin ends inside the adjoining partition');dividerBearings++;
  }
 }
 // Probe the two end caps of every diagonal in the generated geometry.
 for(const start of [0,19])for(let i=start+11;i<start+19;i++){
  const member=part(i),old=room.sourceMembers[i];
  const capX=offset=>[0,6,12,30].reduce((sum,j)=>sum+member[offset+j]/4,0);
  const reversed=room.block==='B'&&room.index<=2;
  near(capX(0),reversed?old.b[0]:old.a[0],'photographed lower diagonal node');
  near(capX(36),reversed?old.a[0]:old.b[0],'photographed upper diagonal node');
 }
 for(const [ti,truss]of room.trusses.entries())for(let pi=0;pi<6;pi++){
  const purlin=room.purlins[pi],x=purlin.a[0],z=truss.upper.a[2],pHits=vertical(part(38+pi),x,z),tHits=vertical(part(ti*19+1),x,z),rHits=vertical(roofs[room.block],x,z);
  assert(pHits.length>=2&&tHits.length>=2&&rHits.length,'independent vertical probe intersects sheet, purlin and chord');
  const gap=Math.min(...rHits)-Math.max(...pHits),overlap=Math.max(...tHits)-Math.min(...pHits);
  const old=mesh(room.source),oldBase=(room.index-1)*44*144,oldPart=i=>old.raw.slice(oldBase+i*144,oldBase+(i+1)*144),oldP=vertical(oldPart(38+pi),x,z),oldT=vertical(oldPart(ti*19+1),x,z);
  assert(oldP.length&&oldT.length);oldSheetGaps.push(Math.min(...rHits)-Math.max(...oldP));oldBearingGaps.push(Math.min(...oldP)-Math.max(...oldT));
  assert(gap>.0019&&gap<.0023,'purlin supports the sheet with only 2mm deliberate clearance: '+gap);roofContacts++;
  assert(overlap>.0008&&overlap<.0013,'truss top chord bears in the purlin lower face: '+overlap);bearingContacts++;
 }
 for(let i=0;i<next.raw.length;i+=18){const p=[0,6,12].map(j=>Array.from(next.raw.slice(i+j,i+j+3))),n=Array.from(next.raw.slice(i+3,i+6));assert(Number.isFinite(Math.hypot(...n)));assert(dot(cross(sub(p[1],p[0]),sub(p[2],p[0])),n)>0,'new normals follow actual triangle winding');}
 const old=mesh(room.source);for(const key of ['cat','alpha','roof','photoOnly','v8Material','v14Building','v14Room'])assert.equal(next[key],old[key],'member display/material tag retained '+key);
}
for(const s of originals){assert.equal(s.o.raw,s.raw);assert.equal(digest(s.o),s.hash,'source vertices retained');assert.equal(JSON.stringify(s.o.col),s.col);if(!report.retired.includes(s.o.id))assert.equal(s.o.hidden,s.hidden,'unrelated roof, rooflight, drainage and room geometry retained');else assert(s.o.hidden,'old schematic steel is hidden');}
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved,'saved cameras retained');const n=a.meshes.length;context.HopePhotoRoofDetails.init(context.hopePhotoCorrectionScene);assert.equal(a.meshes.length,n,'idempotent');
assert.equal(dividerBearings,60);
console.log(JSON.stringify({pass:true,classrooms:6,partitionCaps:6,dividerBearings,independentSheetContacts:roofContacts,independentChordBearings:bearingContacts,sourceBottomChords:sourceBottomChecks,previousSheetGap_m:[Math.min(...oldSheetGaps),Math.max(...oldSheetGaps)],previousBearingGap_m:[Math.min(...oldBearingGaps),Math.max(...oldBearingGaps)],sourceBuffersMaterialsAndSavedCamerasRetained:true}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);

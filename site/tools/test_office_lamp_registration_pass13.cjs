// Actual initialized-model regression: exact omitted V33 room transform only.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),asset=path.join(root,'dist/index.html');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0].replace('timeout:30000','timeout:90000');
harness=harness.replace("const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../dist/index.html'),'utf8');","const html=inputHtml;");
harness=harness.replace('window.__audit={meshes,','window.__officeAudit=()=>({rooms:hopeLightRooms,sources:hopeLightRooms.map((r,i)=>hopeSourcePositions(i,true)),registration:window.hopeOfficeALightV33Registration||null,fixture:window.hopeOfficeAWallLamp,preview:window.hopeWindowLightPreview,shader:hopeShaderRoomLighting()});window.__audit={meshes,');
const tail=String.raw`
for(const file of ['hope-photo-building-details.js','hope-photo-exterior-bands.js','hope-photo-teacher-repair.js','hope-photo-a-veranda-repair.js','hope-photo-storage-bands.js','hope-photo-passage-ground.js','hope-photo-roof-details.js','hope-photo-kitchen-repair.js','hope-photo-landscape.js','hope-photo-garden-context.js','hope-photo-garden-path.js','hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js','hope-photo-teacher-furniture.js','hope-photo-door-evidence.js','hope-photo-door-angles.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
const vals=context.__officeAudit();
return {vals:JSON.parse(JSON.stringify(vals)),meshes:context.__audit.meshes.map((o,i)=>({i,id:o.id,hidden:!!o.hidden,col:Array.from(o.col||[]),alpha:o.alpha,n:o.raw?.length||0,hash:o.raw?hash(o.raw):null,b:o.raw?.length?bounds(o.raw):null,fixtureRoom:o.hopeFixtureRoom,lightIdx:o.hopeWindowLightIdx})),photoStore:JSON.parse(JSON.stringify(context.__audit.v15Store.getAll()))};
`;
function bounds(raw){const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<raw.length;i+=6)for(let j=0;j<3;j++){b[j]=Math.min(b[j],raw[i+j]);b[j+3]=Math.max(b[j+3],raw[i+j]);}return b;}
function hash(raw){return crypto.createHash('sha256').update(Buffer.from(new Float32Array(raw).buffer)).digest('hex');}
const snapshot=new Function('require','__dirname','inputHtml','hash','bounds',harness+tail);
const before=snapshot(require,__dirname,cp.execFileSync('git',['show','93fc6b53bbf95f9cad38139240a72d4c91e6a372:dist/index.html'],{cwd:root,encoding:'utf8',maxBuffer:30e6}),hash,bounds);
const after=snapshot(require,__dirname,fs.readFileSync(asset,'utf8'),hash,bounds);
const delta=2.68370903264467,close=(a,b,e=1e-5)=>assert(Math.abs(a-b)<e,`${a} != ${b}`);
assert.equal(after.vals.registration.deltaX,delta);assert.deepEqual(after.vals.registration.originalRecord,before.vals.rooms[10]);
assert.equal(after.vals.rooms[10].id,'teacherA');
for(let i=0;i<before.vals.rooms.length;i++)if(i!==10){assert.deepEqual(after.vals.rooms[i],before.vals.rooms[i]);assert.deepEqual(after.vals.sources[i],before.vals.sources[i]);}
for(let i=0;i<4;i++)close(after.vals.rooms[10].b[i],before.vals.rooms[10].b[i]+(i===0||i===2?delta:0),1e-12);
for(let i=0;i<3;i++)close(after.vals.sources[10][0][i],before.vals.sources[10][0][i]+(i===0?delta:0),1e-12);
const wall=after.meshes.find(o=>o.id==='EX-A-V11-TEACHERROOM-WALL'&&!o.hidden);assert(wall);
close(wall.b[0]-after.vals.sources[10][0][0],.003);
const fixtures=['V57-A-OFFICE-WALL-LAMP','V57-A-OFFICE-LAMP-CENTRE','V57-A-OFFICE-WALL-WIRING'];
const changed=[],removed=[];
function group(meshes){const m=new Map();for(const o of meshes){if(!m.has(o.id))m.set(o.id,[]);m.get(o.id).push(o);}return m;}
const oldGroups=group(before.meshes),newGroups=group(after.meshes);
for(const [id,old]of oldGroups){
 const fresh=newGroups.get(id);
 if(!fresh){removed.push(id);assert(/^HOPE-APERTURE-LIGHT-10:/.test(id),'unexpected removed mesh: '+id);assert(old.every(o=>o.lightIdx===10));continue;}
 assert.equal(fresh.length,old.length);
 old.forEach((b,i)=>{const a=fresh[i];assert.equal(a.hidden,b.hidden);assert.deepEqual(a.col,b.col);assert.equal(a.alpha,b.alpha);assert.equal(a.n,b.n);
 if(a.hash!==b.hash){changed.push(id);assert(fixtures.includes(id),'unexpected mesh change: '+id);for(let j=0;j<6;j++)close(a.b[j],b.b[j]+(j===0||j===3?delta:0));}});
}
for(const id of newGroups.keys())assert(oldGroups.has(id),'unexpected added mesh: '+id);
assert.equal(removed.length,2,'two wrong-side office aperture projections disappear');assert.deepEqual(changed.sort(),fixtures.sort());assert.deepEqual(after.photoStore,before.photoStore);
assert.equal(after.vals.fixture.position[0],after.vals.sources[10][0][0]);
assert(after.vals.shader.includes(after.vals.rooms[10].b[0].toFixed(6)),'shader uses registered office bound');
const officeApertures=after.vals.preview.windows.filter(q=>q.room===10);
for(const q of officeApertures){assert.equal(q.axis,'x');assert(q.aperture.plane>55.8&&q.aperture.plane<56.2);}
const result={pass:true,date:'2026-11-17',exactDeltaX:delta,sourceRecordPreserved:true,registeredRoom:after.vals.rooms[10],sourcePosition:after.vals.sources[10][0],wallFaceX:wall.b[0],lampOutwardGap_m:wall.b[0]-after.vals.sources[10][0][0],changedMeshIds:changed,removedDerivedOfficeSpillMeshes:removed,allOtherMeshBuffersColorsVisibilityPreserved:true,meshCount:after.meshes.length,allOtherRoomsAndSourcesPreserved:true,sourceCamerasPreserved:true,shaderRoomBoundsRegistered:true,officeApertureQueries:officeApertures,apertureRule:'The flush outside wall lamp is not an interior transmitted-window source; existing D threshold keeps those spill queries rejected.',originalFixtureDimensionsPreserved:true};
fs.writeFileSync(path.join(__dirname,'pass13_office_lamp_registration_check.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));

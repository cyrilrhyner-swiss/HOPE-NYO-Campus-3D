// V33 geometry registration. Source MODEL arrays and raw user photo saves remain archival.
{
const v33DX=2.6837090326446678,v33M=-0.067886367294,v33C=1.474352519323;
const v33FenceZ=x=>v33M*x+v33C;
const v33Clone=x=>JSON.parse(JSON.stringify(x));
const v33AEntities=new Set(['blockA','officeA','nursery','kitchen','store','rt02','rt03']);
const v33TreeBefore=JSON.stringify(v13TreeInventory);
const v33Review={version:'V33',coordinateSystem:'CAD X/Y → scene X/Z; scene Y is height',sourceGeometry:'V32 / R10 photo-refined geometry',aRegistration:{deltaX:v33DX,reason:'Working M5 30.7 m interpreted as nearest A/B wall corners, with inherited 1 m offset in Z',tankPolicy:'RT02 and RT03 remain registered to their inherited A-side context; this is a coordinate correction, not an approved physical relocation'},walkways:{A:{oldWidth:3.10,width:2.46,sourceOuterX:46.75,registeredOuterX:47.39+v33DX,status:'Reported width; interpreted as courtyard-facing veranda'},B:{width:.67,status:'Reported width; courtyard-side strip extent and level inherited/estimated',forestVerandaWidth:3.10,forestVerandaChanged:false}},frontFence:{slope:v33M,intercept:v33C,status:'Estimated diagonal following user-described 1–2 m near RT01 and approximately 4 m beside former storage; endpoints await survey',rearGardenBoundaryChanged:false},changedMeshes:[],changedLines:[],viewKeys:[],aPhotoKeys:[],preserved:{originalSourceArrays:true,rawSavedCameraJSON:true,treeInventoryRecords:v13TreeInventory.length,treePositions:true,BandRT01:true,legacyProposal:true,legacyCADOverlay:true},uncertain:['M1 1.73 m: tank edge and wall endpoints unresolved','M3 5.6 m: fence segment and endpoints unresolved','M4 30.8 m: precise building endpoints unresolved','M7 12 m: Block A corner and fence point unresolved','M8 5 m: storage wall and fence point unresolved','M9 2.8 m: tank near/far edge unresolved','The unchanged photo-refined A canopy projects 0.30 m farther than the R15 CAD canopy; do not copy CAD canopy clearances into this scene','Trees remain photo-registered estimates; proposals require rechecking against the current 70-record scene inventory']};
function v33Commit(o,raw,reason,units){
 o.raw=new Float32Array(raw);o.n=o.raw.length/(o.kind==='line'?3:6);
 delete o.faces;delete o.v8Bounds;delete o.pickBounds;
 if(gl&&o.buf){gl.bindBuffer(gl.ARRAY_BUFFER,o.buf);gl.bufferData(gl.ARRAY_BUFFER,o.raw,gl.STATIC_DRAW);}
 o.v33GeometryRegistered=true;
 (o.kind==='line'?v33Review.changedLines:v33Review.changedMeshes).push({id:o.id,reason,units,hidden:!!o.hidden});
}
function v33Near(x,y){return Math.abs(x-y)<.004;}
function v33ABounds(points){return points.every(p=>p[0]>=44.45&&p[0]<=59&&p[2]>=-.6&&p[2]<=43);}
function v33AEligible(o){
 if(o.cat==='proposed'||o.cat==='furniture'||o.cat==='trees'||o.cat==='landscape'||o.v13Tree||o.v14Tree||o.v18Boundary||o.v9Planting||o.v25Courtyard)return false;
 if(/TREE|BANANA|LAWN|HEDGE|PLANT|SHRUB|BOUNDARY|fence|CAD-plan/i.test(o.id))return false;
 return o.cat==='existing'||o.cat==='tanks'||o.id.startsWith('site-P_SLAB')||o.v14Building==='A'||o.v17FurnitureBuilding==='A'||/^(?:EX-A|V[0-9]+-A|V16-INTERIOR-A|V31-TEACHER-A|EX-kitchen|RT02|RT03)/i.test(o.id)||/RT[-_]?0[23]|KITCHEN|STORAGE/i.test(o.id)&&o.cat==='details';
}
function v33LocalX(o,x,points){
 if(o.id==='EX-Averanda_floor'&&v33Near(x,46.75))return x+.64;
 if(o.id==='EX-Averanda_nosing'||o.id==='EX-Averandapost'||/^V9-A-THIN-VERANDA-POST-/.test(o.id))return x+.64;
 if(o.id.startsWith('site-P_SLAB')&&points.every(p=>p[0]>=46&&p[2]>=8.8&&p[2]<=37.6)){
  if(v33Near(x,47.10))return 47.39;
  if(v33Near(x,47.35))return 47.39;
 }
 if(o.id==='EX-A-V25-VERANDA-ACCESS-APRONS'&&points.every(p=>p[0]<47.05))return x+.64;
 if(/EX-A-V(?:23-CANOPY-TRANSVERSE-FRAMING|25-CANOPY-DIAGONAL-BRACKETS)/.test(o.id))return x+.64*Math.max(0,Math.min(1,(49.795-x)/(49.795-46.955)));
 return x;
}
// Recompute normals only for locally reshaped supports/slab faces; translations preserve smooth normals.
function v33Normal(raw,start){
 const a=[raw[start],raw[start+1],raw[start+2]],b=[raw[start+6],raw[start+7],raw[start+8]],c=[raw[start+12],raw[start+13],raw[start+14]];
 const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n);if(len<1e-12)return;
 n=n.map(x=>x/len);if(n[0]*raw[start+3]+n[1]*raw[start+4]+n[2]*raw[start+5]<0)n=n.map(x=>-x);
 for(let k=0;k<18;k+=6){raw[start+k+3]=n[0];raw[start+k+4]=n[1];raw[start+k+5]=n[2];}
}
for(const o of [...meshes,...lines]){
 if(!v33AEligible(o))continue;
 const stride=o.kind==='line'?3:6,step=stride*(o.kind==='line'?2:3),raw=new Float32Array(o.raw);let changed=0;
 for(let i=0;i+step<=raw.length;i+=step){const points=[];for(let k=0;k<step;k+=stride)points.push([raw[i+k],raw[i+k+1],raw[i+k+2]]);if(!v33ABounds(points))continue;
  let local=false;
  for(let k=0;k<step;k+=stride){const old=raw[i+k],x=v33LocalX(o,old,points);if(Math.abs(x-old)>1e-6)local=true;raw[i+k]=x+v33DX;}
  if(local&&stride===6)v33Normal(raw,i);changed++;
 }
 if(changed){
  v33Commit(o,raw,'A-side measurement registration'+(/veranda|POST|CANOPY|site-P_SLAB/.test(o.id)?'; local paving/support width reconciled where applicable':''),changed);
  if(o.v9Photo?.worldCorners){o.v33SourcePhotoWorldCorners=v33Clone(o.v9Photo.worldCorners);o.v9Photo.worldCorners=o.v9Photo.worldCorners.map(p=>[p[0]+v33DX,p[1],p[2]]);}
 }
}
// Add only the measured-width B court strip; keep the wide forest-side veranda.
{
 const strip=pushRuntimeMesh('V33-B-COURTYARD-WALKWAY','existing','#b0ab9c',1,boxRaw(21.85,-.07,8,22.52,.035,36.5),false,false);
 strip.v8Material=21;strip.v33MeasuredWidth=.67;strip.v33ExtentEstimated=true;
 v33Review.changedMeshes.push({id:strip.id,reason:'Reported M2 width .67 m; facade-long extent and level are inherited/estimated',units:strip.n/3,added:true});
}
// Shear only the entrance-side boundary members. Garden-side members keep Z45.
for(const o of [...meshes,...lines]){
 if(!(o.v18Boundary||/^fence-(?:posts|lines)$/.test(o.id)))continue;
 const stride=o.kind==='line'?3:6,step=stride*(o.kind==='line'?2:3),raw=new Float32Array(o.raw);let changed=0;
 for(let i=0;i+step<=raw.length;i+=step){let front=true;for(let k=0;k<step;k+=stride)if(Math.abs(raw[i+k+2])>.5)front=false;if(!front)continue;
  for(let k=0;k<step;k+=stride){raw[i+k+2]+=v33FenceZ(raw[i+k]);if(stride===6){let nx=raw[i+k+3]-v33M*raw[i+k+5],ny=raw[i+k+4],nz=raw[i+k+5],len=Math.hypot(nx,ny,nz)||1;raw[i+k+3]=nx/len;raw[i+k+4]=ny/len;raw[i+k+5]=nz/len;}}changed++;
 }
 if(changed)v33Commit(o,raw,'Estimated diagonal entrance boundary; rear garden run unchanged',changed);
}
function v33GroundQuad(id,points){const o=meshes.find(o=>o.id===id);if(!o)return;const raw=[];for(const j of [0,2,1,0,3,2])raw.push(...points[j],0,1,0);v33Commit(o,raw,'Ground/road front edge follows estimated diagonal boundary',2);}
v33GroundQuad('site-P_CAMPUS',[[0,-.17,v33FenceZ(0)],[63.35,-.17,v33FenceZ(63.35)],[63.35,-.17,45],[0,-.17,45]]);
v33GroundQuad('site-P_ROAD',[[-1.5,-.1,v33FenceZ(-1.5)-5],[64.85,-.1,v33FenceZ(64.85)-5],[64.85,-.1,v33FenceZ(64.85)],[-1.5,-.1,v33FenceZ(-1.5)]]);
// Update runtime semantics used by picking, furniture collisions and later layer controls.
const v33Seen=new WeakSet();
function v33ShiftRecord(row,force=false){
 if(!row||typeof row!=='object'||v33Seen.has(row))return;
 if(!(force||row.building==='A'||/^A[123]$|^officeA$/.test(row.room||row.id||'')))return;
 v33Seen.add(row);
 for(const key of ['x','x0','x1','wallX','frontX','rearX'])if(typeof row[key]==='number')row[key]+=v33DX;
 for(const key of ['footprint','bounds','doorClear','preservedSewingTable'])if(row[key])v33ShiftRecord(row[key],true);
 for(const key of ['wallX','desk','chair','bookshelf'])if(Array.isArray(row[key])){row[key][0]+=v33DX;row[key][1]+=v33DX;}
}
for(const array of [v14FurnitureRooms,v14FurnitureInventory,v17FurnitureRooms,v17FurnitureInventory,v31ClassroomNurseryRooms,v31ClassroomNurseryInventory,v31ClassroomRoomUses,v31ClassroomActiveInventory,v31TeacherInventory,v31TeacherEvidence.layouts,v18OfficeFurnitureInventory])for(const row of array)v33ShiftRecord(row);
for(const spec of v11RearDoorData)if(spec.block==='A')v33ShiftRecord(spec,true);
v33ShiftRecord(v16RoofProfiles.A,true);
// Separate table footprint is read directly by the office collision closure.
v33ShiftRecord(v18FacadeEvidence.office.tableFootprint,true);
for(const key of v33AEntities)if(entities[key]?.pos)entities[key].pos[0]+=v33DX;
for(const [key,b]of pickFootprints)if(v33AEntities.has(key)){b[0]+=v33DX;b[1]+=v33DX;if(key==='blockA')b[0]+=.64;}
const v33ViewSeen=new WeakSet();
function v33ShiftView(key,view){if(!view||view.geometryFrame==='V33'||view.v33CoordinateFrame==='M5-A-registered'||v33ViewSeen.has(view)||!Array.isArray(view.t))return;view.t=[view.t[0]+v33DX,...view.t.slice(1)];view.v33CoordinateFrame='M5-A-registered';v33ViewSeen.add(view);v33Review.viewKeys.push(key);}
const v33CatalogAViews=new Set(v17PhotoCatalog.filter(p=>v33AEntities.has(p.entity)).map(p=>p.view));
for(const [key,view]of Object.entries(views))if(v33CatalogAViews.has(key)||v33AEntities.has(v11EntityFor[key])||['tank','photoA','photoOffice','existingFurnitureA','v17RT02','v17RT03','v17Kitchen','v17Store','v19RT03Rim'].includes(key)||/^v32_oct26_(?:a_|office_tank|passage|storage_)/.test(key))v33ShiftView(key,view);
// Photo anchor keys derive from catalog subject, not arbitrary camera position.
const v33APhotoKeys=new Set(v17PhotoCatalog.filter(p=>v33AEntities.has(p.entity)).map(p=>p.key));
for(const key of ['a','aRear','campus','office','nursery74','nursery76','nursery78'])v33APhotoKeys.add(key);
v33Review.aPhotoKeys=[...v33APhotoKeys].sort();
function v33ShiftAViewPose(key,pose){
 if(!pose)return pose;const out=v33Clone(pose);
 if(!v33APhotoKeys.has(key)||out.geometryFrame==='V33'||out.v33CoordinateFrame==='M5-A-registered')return out;
 const vectors=new WeakSet();for(const obj of [out,out.view,out.pose])if(obj&&typeof obj==='object')for(const field of ['eye','t','target','look'])if(Array.isArray(obj[field])&&!vectors.has(obj[field])){vectors.add(obj[field]);obj[field][0]+=v33DX;}
 out.v33CoordinateFrame='M5-A-registered';out.v33SourceCoordinateFrame='V32/R10';return out;
}
window.v33ShiftAViewPose=v33ShiftAViewPose;
// Current camera follows its explicitly A-anchored named view; raw saved source records are untouched.
if(v33Review.viewKeys.includes(activeCameraKey)){cam={...cam,t:[cam.t[0]+v33DX,...cam.t.slice(1)]};if(dest?.t)dest={...dest,t:[dest.t[0]+v33DX,...dest.t.slice(1)]};if(nav.mode!=='orbit')nav.eye[0]+=v33DX;}
for(const route of v12VisitRoute)if(route.stop===2||route.stop===3){route.eye[0]+=v33DX;route.look[0]+=v33DX;}
for(const key of ['boundaryEntrance','boundaryEntranceHigh','boundaryEntranceInside'])if(views[key])views[key].t[2]+=v33FenceZ(views[key].t[0]);
if(entities.boundary?.pos)entities.boundary.pos[2]+=v33FenceZ(entities.boundary.pos[0]);
if(navSpawns.entrance?.eye)navSpawns.entrance.eye[2]+=v33FenceZ(navSpawns.entrance.eye[0]);
// Replace only the legacy horizontal fence collision test; all building/tree/furniture tests remain.
const v33WalkBeforeBoundary=walkBlocked;
walkBlocked=function(x,z){
 const shown=v18BoundaryMeshes.some(canRender),hidden=v18BoundaryMeshes.map(o=>o.hidden);
 let blocked=false;
 try{for(const o of v18BoundaryMeshes)o.hidden=true;blocked=v33WalkBeforeBoundary(x,z);}finally{v18BoundaryMeshes.forEach((o,i)=>o.hidden=hidden[i]);}
 if(blocked||!shown)return blocked;
 const radius=.22;
 for(const run of v18BoundaryEvidence.runs){const front=Math.abs(run.z)<.5,distance=front?Math.abs(z-v33FenceZ(x))/Math.hypot(1,v33M):Math.abs(z-run.z);if(distance<radius+.025&&x>run.x0-radius&&x<run.x1+radius)return true;}
 for(const p of v18GatePiers){const z0=p.z0+Math.min(v33FenceZ(p.x0),v33FenceZ(p.x1)),z1=p.z1+Math.max(v33FenceZ(p.x0),v33FenceZ(p.x1));if(x>p.x0-radius&&x<p.x1+radius&&z>z0-radius&&z<z1+radius)return true;}
 return false;
};
// Original CAD manifest is historical; the explicit registration is an attached current-scene override.
CAD_MANIFEST.v33SceneRegistration=v33Clone({aRegistration:v33Review.aRegistration,walkways:v33Review.walkways,frontFence:v33Review.frontFence,sourceOverlay:'R10 reference; no proposal transformation'});
v33Review.preserved.treePositions=JSON.stringify(v13TreeInventory)===v33TreeBefore;
if(!v33Review.preserved.treePositions)throw Error('V33 must preserve all tree inventory coordinates');
v33Review.checks={AfrontWallX:49.85+v33DX,AbackWallX:56.25+v33DX,formerStorageWallX:49.85+v33DX,RT01:[20.35,3.2],RT02:[47.1+v33DX,1.7],RT03:[53.05+v33DX,40.5],M5:Math.hypot(49.85+v33DX-21.85,9-8),APathWidth:49.85-47.39,BPathWidth:22.52-21.85,frontFenceAtRT01:v33FenceZ(20.35),frontFenceAtStorage:v33FenceZ(53.05+v33DX),legacyProposalUnchanged:true};
window.hopeGeometryV33={getReport:()=>v33Clone(v33Review),getTreeInventory:()=>v33Clone(v13TreeInventory),getBounds:(id)=>{const o=meshes.find(o=>o.id===id)||lines.find(o=>o.id===id);if(!o)return null;const stride=o.kind==='line'?3:6,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=stride)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],o.raw[i+j]);hi[j]=Math.max(hi[j],o.raw[i+j]);}return{id:o.id,hidden:!!o.hidden,n:o.n,lo,hi};},getAViewKeys:()=>[...v33APhotoKeys],shiftAViewPose:v33ShiftAViewPose,walkBlocked:(x,z)=>walkBlocked(x,z)};
Object.assign(v8Info,{geometryRegistrationV33:v33Review});
walkBarrierCache=null;if(typeof shadowState!=='undefined')shadowState.key='';
redrawNow();v8Wake();
}

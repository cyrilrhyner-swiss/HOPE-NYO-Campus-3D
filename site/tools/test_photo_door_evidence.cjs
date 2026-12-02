// Check the real scene and photo navigation: evidence controls one temporary
// leaf state, with the visitor's existing choices restored on every exit path.
const fs=require('fs'),path=require('path');
let harness=fs.readFileSync(path.join(__dirname,'test_photo_camera_reviewed.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
harness=harness.replace("i===4?scripts[i]","scripts[i].includes('function drawCpu()')?scripts[i]");
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,doors=context.hopeDoorControls,bridge=context.hopeCameraFitBridge,plain=x=>JSON.parse(JSON.stringify(x));
const loadAsset=name=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+name),'utf8'),context);
// The production page installs the door listeners eagerly. The reviewed camera
// and original photo catalogue arrive asynchronously when Photos is entered.
for(const name of ['hope-photo-door-evidence.js','hope-photo-door-angles.js'])loadAsset(name);
a.openCompare('p_0518_0066');
const initialCasement='EX-A-V12-REAR-WALL-WINDOW-5-BATCH-GLAZING';
assert(context.hopeWindowSashes.getPickTargets().some(t=>t.key===initialCasement&&t.mesh.id.includes('-PHOTO-LEAF-')));
for(const name of ['hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-final-camera.js','hope-photo-camera-reviewed.js'])loadAsset(name);
assert(context.hopeWindowSashes.getPickTargets().some(t=>t.key===initialCasement&&t.mesh.id.includes('-PHOTO-LEAF-')));
a.closeCompare();
assert.equal(context.hopeWindowSashes.isOpen(initialCasement),false);
const initial=plain(doors.getState()),saved=plain(a.v15Store.exportObject()),raw=a.meshes.map(o=>o.raw);
assert.equal(initial['teacher-B'],false);
for(const [key,door] of [['office','teacher-A'],['wa27_0005','teacher-A'],['wa27_0006','teacher-B'],['wa27_0009','teacher-B']]){
 a.openCompare(key);assert.equal(doors.isOpen(door),true,key+' photographed door opens');
 const state=plain(doors.getState());for(const name of Object.keys(initial))if(name!==door)assert.equal(state[name],initial[name],name+' unchanged');
 a.openCompare('oct26_kitchen');assert.deepEqual(plain(doors.getState()),initial,'switching photo restores visitor state');
 a.openCompare(key);a.closeCompare();assert.deepEqual(plain(doors.getState()),initial,'closing comparison restores visitor state');
}
// An already-open door must remain open after the evidence photo, and other
// choices (including a kitchen door) remain independent.
doors.setStates({'teacher-B':true,'kitchen-west':true});const custom=plain(doors.getState());
a.openCompare('wa27_0006');a.openCompare('wa27_0009');assert.equal(doors.isOpen('teacher-B'),true);a.closeCompare();assert.deepEqual(plain(doors.getState()),custom);
doors.setStates({'teacher-B':false});a.openCompare('wa27_0009');doors.setStates({'teacher-B':false});assert.equal(doors.isOpen('teacher-B'),false,'manual change while viewing is respected');a.closeCompare();assert.equal(doors.isOpen('teacher-B'),false);
// These are selectable references. The May 20 archive images corroborate the
// veranda pattern, but are available only in the inspector, outside comparison.
const veranda=['B-front-0','B-front-1'],courtyard=['B-rear-0','B-rear-1','B-rear-2'];
for(const gardenDoorOpen of [false,true]){
 doors.setStates({'B-front-0':false,'B-front-1':false,'B-front-2':gardenDoorOpen,'B-rear-0':true,'B-rear-1':true,'B-rear-2':true});
 const prior=plain(doors.getState());
 for(const [photo,shown,open] of [['b',veranda,true],['bRear',courtyard,false],['p_0518_0057',veranda,true],['p_0518_0053',courtyard,false]]){
  a.openCompare(photo);
  assert.equal(bridge.state().photoKey,photo,'real photo navigation accepts '+photo);
  const expected={...prior};
  for(const door of shown){
   expected[door]=open;
   const visible=doors.getPickTargets().filter(hit=>hit.key===door&&!hit.aperture);
   assert(visible.length>0&&visible.every(hit=>!hit.mesh.hidden&&hit.mesh.v11DoorLeafState===(open?'open':'closed')),photo+' renders the photographed picking geometry for '+door);
  }
  assert.deepEqual(plain(doors.getState()),expected,photo+' preserves every unpictured door');
 }
 a.closeCompare();assert.deepEqual(plain(doors.getState()),prior,'exit restores all manually selected woodland and courtyard doors');
}
const sashes=context.hopeWindowSashes,win=initialCasement;
const source=a.meshes.find(o=>o.id===win&&!o.hidden),frame=a.meshes.find(o=>o.id===win.replace('GLAZING','BLUE-FRAME')&&!o.hidden);
const grille=a.meshes.find(o=>o.id===win.replace('GLAZING','GRILLE')&&!o.hidden),fixed=[frame.raw,grille.raw];
const targets=()=>sashes.getPickTargets().filter(t=>t.key===win),photoMeshes=()=>targets().filter(t=>t.mesh.id.includes('-PHOTO-LEAF-'));
const range=(m,axis)=>{const v=Array.from(m.raw).filter((_,i)=>i%6===axis);return [Math.min(...v),Math.max(...v)];};
const shownDoors={a:['A-front-0','A-front-1'],oct26_a_overview:['A-front-0','A-front-2'],aRear:['A-rear-0','A-rear-1'],p_0518_0061:['A-rear-2'],p_0518_0066:['A-rear-1','A-rear-2'],p_0518_0069:['A-rear-0','A-rear-1','A-rear-2']};
for(const wasOpen of [false,true]){
 sashes.setOpen(win,wasOpen);
 doors.setStates({'A-front-0':false,'A-front-1':false,'A-front-2':false,'A-rear-0':true,'A-rear-1':true,'A-rear-2':true});
 const prior=plain(doors.getState());
 for(const [photo,keys] of Object.entries(shownDoors)){
  a.openCompare(photo);assert.equal(bridge.state().photoKey,photo);
  const expected={...prior};
  for(const k of keys)expected[k]=k.includes('front');
  assert.deepEqual(plain(doors.getState()),expected,photo+' affects only clearly visible doors');
  if(!context.hopePhotoDoorEvidence.casementPhotos.includes(photo)){assert.equal(sashes.isOpen(win),wasOpen);continue;}
  assert(!a.canRender(source));assert(a.canRender(grille)&&a.canRender(frame));
  assert.equal(sashes.isOpen(win),true);assert(targets().some(t=>t.proxy&&t.mesh===source));
  const visible=photoMeshes();assert.equal(visible.length,2);
  for(const hit of visible){assert(a.canRender(hit.mesh));assert.equal(sashes.apertureForObject(hit.mesh),win);}
  const rim=visible.find(t=>t.mesh.id.endsWith('-FRAME')).mesh,glass=visible.find(t=>t.mesh.id.endsWith('-GLASS')).mesh;
  const [lo,hi]=range(source,2),span=(hi-lo)/3;
  assert(range(rim,0)[0]>range(frame,0)[1],'opened sash clears outside of fixed frame');
  assert(range(rim,2)[0]>hi-.10&&range(rim,2)[1]>hi+span*.84,'single sash folds out over brick at the garden-end jamb');
  assert(plain(range(glass,2))[0]===lo);
  const closedPart={raw:glass.raw.slice(0,36*6)};
  assert(Math.abs(range(closedPart,2)[1]-(lo+2*span))<.002,'the other two thirds of the glazing stay in their original plane');
  assert.deepEqual(range(closedPart,0),range(source,0));
  assert.equal(grille.raw,fixed[1]);assert.equal(frame.raw,fixed[0]);
  sashes.setOpen(win,false);assert(a.canRender(source)&&photoMeshes().length===0,'visitor can close the photographed leaf');
  sashes.setOpen(win,true);assert(!a.canRender(source)&&!photoMeshes().length,'visitor can open the complete casement group');
 }
 a.closeCompare();assert.equal(sashes.isOpen(win),wasOpen);assert.deepEqual(plain(doors.getState()),prior);
 assert(wasOpen?targets().some(t=>t.mesh.id.endsWith('-SWUNG-GLASS')):a.canRender(source));
}
// Opening Airflow releases photo evidence. Returning to the photo reapplies
// it, then closing comparison must still restore the visitor's original choices.
const flow=context.hopeAirflowScene;
doors.setStates({'A-rear-0':true,'A-rear-1':true,'A-rear-2':true});
sashes.setOpen(win,false);const beforeFlow=plain(doors.getState());
a.openCompare('p_0518_0066');assert.equal(photoMeshes().length,2);
flow.open();assert.deepEqual(plain(doors.getState()),beforeFlow);assert(!sashes.isOpen(win));
flow.selectRoom(5);flow.setOpeningIndicators({windows:[true,true,true,true],doors:[true,true]});
assert(sashes.isOpen(win)&&!photoMeshes().length);
flow.close();assert(bridge.state().open&&bridge.state().photoKey==='p_0518_0066');
assert(photoMeshes().length===2&&!doors.isOpen('A-rear-2'));
a.closeCompare();assert(!sashes.isOpen(win));assert.deepEqual(plain(doors.getState()),beforeFlow);
const after=plain(a.v15Store.exportObject());assert.deepEqual(after.views,saved.views,'door evidence never edits saved camera records');assert.deepEqual(after.deleted,saved.deleted,'door evidence never deletes saved cameras');raw.forEach((triangles,i)=>assert.equal(a.meshes[i].raw,triangles,'source triangles unchanged'));
console.log(JSON.stringify({pass:true,photos:context.hopePhotoDoorEvidence.photos,restoresVisitorState:true,manualDoorControls:true,savedViewsPreserved:saved.views.length}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);

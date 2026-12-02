// Exercise the real photo-door module across photo switches and comparison exit.
// The fixture models only its documented bridge/door interfaces, not rendering.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-door-evidence.js'),'utf8');
function fixture(initial){
 let selection={open:false,photoKey:null},state={...initial};const listeners=[];
 const root={hopeCameraFitBridge:{state:()=>({...selection}),subscribe:fn=>{listeners.push(fn);return()=>{};}},hopeDoorControls:{getState:()=>({...state}),setStates:changes=>{for(const [key,value]of Object.entries(changes))if(Object.hasOwn(state,key))state[key]=!!value;}}};
 vm.runInNewContext(source,{window:root});
 return {root,get:()=>({...state}),set:changes=>root.hopeDoorControls.setStates(changes),view:(photoKey,open=true)=>{selection={open,photoKey};for(const fn of listeners)fn();}};
}
for(const priorOpen of [false,true])for(const exit of ['other photo','close']){
 const initial={'kitchen-west':priorOpen,'teacher-A':false,'teacher-B':true,'B-0-front':true},f=fixture(initial);
 f.view('wa27_0023');assert.equal(f.get()['kitchen-west'],true,'photographed side entrance opens');
 for(const key of Object.keys(initial))if(key!=='kitchen-west')assert.equal(f.get()[key],initial[key],key+' stays independent');
 f.view(exit==='other photo'?'oct26_kitchen':'wa27_0023',exit!=='close');
 assert.deepEqual(f.get(),initial,exit+' restores the previous '+(priorOpen?'open':'closed')+' kitchen state');
}
const f=fixture({'kitchen-west':false,'teacher-A':false,'teacher-B':false,'B-0-front':true});
f.view('wa27_0023');f.view('wa27_0006');
assert.equal(f.get()['kitchen-west'],false,'switching evidence photos restores kitchen before opening teacher door');
assert.equal(f.get()['teacher-B'],true,'next photo opens only its photographed door');
f.view(null,false);assert.deepEqual(f.get(),{'kitchen-west':false,'teacher-A':false,'teacher-B':false,'B-0-front':true});
f.view('wa27_0023');f.set({'kitchen-west':false});f.view('wa27_0023');assert.equal(f.get()['kitchen-west'],false,'manual change is not repeatedly forced while viewing');
f.view(null,false);assert.equal(f.get()['kitchen-west'],false);
for(const priorOpen of [false,true]){
 const initial={'B-front-1':priorOpen,'teacher-B':false,'kitchen-west':false},g=fixture(initial);
 g.view('wa27_0015');assert.equal(g.get()['B-front-1'],true,'woodland exit opens in the wide classroom photo');
 g.view('wa27_0017');assert.equal(g.get()['B-front-1'],true,'photographed woodland exit opens in representative classroom');
 g.view('wa27_0023');assert.equal(g.get()['B-front-1'],priorOpen,'next photo restores prior classroom door state');
 assert.equal(g.get()['kitchen-west'],true,'next photo opens only its own kitchen entrance');
 g.view(null,false);assert.deepEqual(g.get(),initial,'closing preserves all prior door choices');
}
const buildingPhotos={nursery74:'A-front-2',nursery76:'A-front-2',nursery78:'A-front-2',oct26_a_baby:'A-front-2',oct26_b_p3:'B-rear-2',wa27_0025:'teacher-A'};
for(const [photo,door]of Object.entries(buildingPhotos))for(const priorOpen of [false,true])for(const exit of ['other photo','close']){
 const initial={'A-front-1':!priorOpen,'A-front-2':!priorOpen,'B-rear-2':!priorOpen,'teacher-A':true,'kitchen-west':false,[door]:priorOpen},g=fixture(initial);
 g.view(photo);assert.equal(g.get()[door],true,photo+' opens its photographed doorway');
 for(const key of Object.keys(initial))if(key!==door)assert.equal(g.get()[key],initial[key],photo+' leaves '+key+' independent');
 g.set({[door]:false});g.view(photo);assert.equal(g.get()[door],false,photo+' respects a manual change while the photo stays selected');
 g.view(exit==='other photo'?'treeEntry':photo,exit!=='close');
 assert.deepEqual(g.get(),initial,photo+' '+exit+' restores the initial '+(priorOpen?'open':'closed')+' state');
}
for(const priorNursery of [false,true])for(const priorPrimary of [false,true]){
 const initial={'A-front-1':true,'A-front-2':priorNursery,'B-rear-2':priorPrimary,'teacher-B':false,'kitchen-west':true},g=fixture(initial);
 g.view('nursery78');assert.equal(g.get()['A-front-2'],true);
 g.view('oct26_b_p3');assert.equal(g.get()['A-front-2'],priorNursery,'switching to Primary 3 restores nursery doorway');
 assert.equal(g.get()['B-rear-2'],true,'Primary 3 opens its own rear doorway');
 assert.equal(g.get()['A-front-1'],true,'unrelated A2 doorway remains independent during the switch');
 g.view('treeEntry');assert.deepEqual(g.get(),initial,'switching from nursery through Primary 3 to unrelated photo restores both prior states');
 g.view(null,false);assert.deepEqual(g.get(),initial,'subsequent close leaves restored choices intact');
}
for(const priorBaby of [false,true]){
 const initial={'A-front-2':priorBaby,'A-front-1':!priorBaby,'kitchen-west':false},g=fixture(initial);
 for(const photo of ['nursery74','nursery76','nursery78','oct26_a_baby','nursery74']){
  g.view(photo);assert.equal(g.get()['A-front-2'],true,photo+' uses the same source-matched A1 doorway');
  assert.equal(g.get()['A-front-1'],!priorBaby,'switching A1 source photos leaves the A2 doorway unchanged');
 }
 g.view(null,false);assert.deepEqual(g.get(),initial,'shared A1 photo transitions retain and restore the original visitor state');
}
for(const left of [false,true])for(const right of [false,true])for(const west of [false,true])for(const exit of ['other photo','close','kitchen side']){
 const initial={'kitchen-double-L':left,'kitchen-double-R':right,'kitchen-west':west,'teacher-A':true,'teacher-B':false},g=fixture(initial);
 g.view('wa27_0021');
 assert.equal(g.get()['kitchen-double-L'],true,'blue-door photo opens the photographed left leaf');
 assert.equal(g.get()['kitchen-double-R'],true,'blue-door photo opens the photographed recessed right leaf');
 for(const key of ['kitchen-west','teacher-A','teacher-B'])assert.equal(g.get()[key],initial[key],key+' stays independent of the blue-door context');
 g.set({'kitchen-double-L':false,'kitchen-double-R':false});g.view('wa27_0021');
 assert.equal(g.get()['kitchen-double-L'],false,'manual left-leaf change is respected while selected');
 assert.equal(g.get()['kitchen-double-R'],false,'manual right-leaf change is respected while selected');
 g.view(exit==='kitchen side'?'wa27_0023':exit==='other photo'?'treeEntry':'wa27_0021',exit!=='close');
 assert.equal(g.get()['kitchen-double-L'],left,'leaving restores the prior left-leaf state');
 assert.equal(g.get()['kitchen-double-R'],right,'leaving restores the prior right-leaf state');
 if(exit==='kitchen side'){
  assert.equal(g.get()['kitchen-west'],true,'side-photo switch opens the separate west entrance');
  g.view('wa27_0021');assert.equal(g.get()['kitchen-west'],west,'return to blue-door photo restores the prior west state');
  assert.equal(g.get()['kitchen-double-L'],true);assert.equal(g.get()['kitchen-double-R'],true);
  g.view(null,false);
 }
 assert.deepEqual(g.get(),initial,'exit restores both independent double leaves and all unrelated settings');
}
console.log('PASS: photographed entrances open independently; switching photos and closing restore prior open/closed states and preserve other door choices.');

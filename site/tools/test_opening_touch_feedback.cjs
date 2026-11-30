/* Exercise the actual picker with triangle geometry arranged in screen space. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const assets = path.join(__dirname, '../dist');
const html = fs.readFileSync(path.join(assets, 'index.html'), 'utf8');
const source = html.slice(html.indexOf('function rayHitsBox('), html.indexOf('let hopeCadOverlayPainted=false;'));
const controls = new Map(), parts = [], meshes = [], changes = [];
const box = {left:10,top:30,width:100,height:100};
const scene = {
  hopeOpeningSimulationMode: () => 'living',
  hopeWindowSashes: {
    getPickTargets: () => parts,
    isOpen: key => !!controls.get(key),
    setOpen: (key, value) => controls.set(key, value)
  },
  dispatchEvent: event => changes.push(event.detail)
};
class CustomEvent {
  constructor(type, init) {this.type=type;this.detail=init.detail;}
}
const context = vm.createContext({window:scene,CustomEvent,meshes,canvas:{clientWidth:100,clientHeight:100,getBoundingClientRect:()=>box},
  cadTool:{mode:null},comparePanel:{hidden:true},section:{enabled:false},
  hopeConstructionClipHeight:()=>null,canRender:mesh=>!mesh.hidden,v8Bounds:mesh=>mesh.bounds,
  rayAtScreen:({x,y})=>({origin:[x,y,0],dir:[0,0,1]}),screenPoint:pos=>({x:pos[0],y:pos[1]})
});
vm.runInContext(source, context);
function plane(x0,x1,y0,y1,z,key) {
  const raw=[];
  for (const [x,y] of [[x0,y0],[x1,y0],[x1,y1],[x0,y0],[x1,y1],[x0,y1]]) raw.push(x,y,z,0,0,1);
  const mesh={raw,bounds:{min:[x0,y0,z],max:[x1,y1,z]}};
  meshes.push(mesh);
  if(key) parts.push({key,mesh});
}
function reset() {meshes.length=0;parts.length=0;changes.length=0;controls.clear();}
const tap=(x,y,touch)=>scene.hopeSimulationOpenings.tap(x+box.left,y+box.top,touch);
plane(53,80,35,65,10,'main');
assert.equal(tap(50,50,false),false,'mouse misses the gap');
assert.equal(tap(50,50,true),true,'six-pixel touch neighborhood finds a visible edge');
assert.equal(controls.get('main'),true);
assert.equal(changes.length,1);
assert.equal(changes[0].label,'Window');assert.equal(changes[0].open,true);
assert(changes[0].clientX>=53+box.left,'marker is on the surface that changed');
assert.equal(tap(55,50,false),true);
assert.equal(changes.at(-1).open,false,'mouse exact hits confirm the actual closing state');
plane(48,52,45,55,9,'');
assert.equal(tap(50,50,true),false,'a nearer solid at the contact point blocks forgiveness');
assert.equal(changes.length,2);
reset();
plane(53,80,35,65,10,'right');plane(20,47,35,65,10,'left');
assert.equal(tap(50,50,true),false,'two different candidates cancel the near pick');
reset();
plane(55,57,49,51,10,'small');
assert.equal(tap(50,50,true),false,'a single peripheral ray is insufficient');
reset();
plane(53,80,35,65,10,'hidden');plane(52,81,34,66,5,'');
assert.equal(tap(50,50,true),false,'neighbor rays cannot pick through a wall either');
reset();
plane(48,75,40,60,10,'static');scene.hopeWindowSashes.setOpen=()=>false;
assert.equal(tap(50,50,true),true);assert.equal(changes.length,0,'unchanged state is never announced as changed');
console.log('PASS touch-only near edges, exact mouse clicks, ambiguous targets, center/neighbor occlusion, anchored status and confirmed open/closed state.');

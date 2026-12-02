// Real scene geometry and UI handler regression. DOM is mocked; browser visual QA remains separate.
const fs=require('node:fs');
const harness=fs.readFileSync(__dirname+'/test_simulation_integration_v70.cjs','utf8').split("const assert=require('node:assert/strict')")[0].replace('meshes,canRender,state,section','meshes,canRender,hopeWindowPower,hopeSurfaceAlpha,hopeLightRooms,state,section');
const tests=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,plain=x=>JSON.parse(JSON.stringify(x)),light=context.hopeVisualLight,doors=context.hopeDoorControls;
context.Event=class{constructor(type,init={}){this.type=type;Object.assign(this,init)}};
const baseQuery=El.prototype.querySelector;El.prototype.querySelector=function(q){if(this.id==='hopeLightQuickControls'&&['select','output'].includes(q))return this.children.find(e=>e.tagName===q.toUpperCase())||null;return baseQuery.call(this,q)};
const source=ids.get('hopeLightTarget');source.value='all';source.dispatchEvent=e=>{e.target=source;for(const f of source.listeners[e.type]||[])f(e);return true};
vm.runInContext(fs.readFileSync(__dirname+'/../dist/assets/hope-light-quick-controls.js','utf8'),context);
const ui=context.hopeLightQuickControls,panel=ids.get('hopeLightPanel'),group=ids.get('hopeLightQuickControls'),button=ids.get('hopeLightButton'),keep=ids.get('hopeLightKeepOnLeave');
const fire=(node,type,event={})=>{for(const f of node.listeners[type]||[])f({target:node,...event})};
function clickDoor(open){const b=els.find(e=>e.dataset.lightDoors===(open?'open':'close'));assert(b&&!b.disabled);b.hasAttribute=k=>Object.hasOwn(b.attrs,k);b.closest=q=>q==='button'?b:null;fire(group,'click',{target:b});fire(panel,'click',{target:b});}
const bounds=o=>{const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let k=0;k<o.raw.length;k+=6)for(let j=0;j<3;j++){b[j]=Math.min(b[j],o.raw[k+j]);b[j+3]=Math.max(b[j+3],o.raw[k+j]);}return b};
const cameraBefore=plain(a.view());
doors.setAll(false);light.set('dark');light.setPower(true,Array.from({length:15},(_,i)=>i));a.state.existing=true;a.state.proposed=true;
let operated=0;
for(const target of ['new','A','B','other']){
 ui.setTarget(target);const keys=ui.get().keys;clickDoor(true);
 for(const key of keys){const opened=a.meshes.filter(o=>o.hopeDoorKey===key&&o.v11DoorLeafState==='open'),closed=a.meshes.filter(o=>o.hopeDoorKey===key&&o.v11DoorLeafState==='closed');
  assert(opened.length&&closed.length,key+' has both authored leaf poses');assert(doors.isOpen(key));assert(opened.every(o=>!o.hidden),'button unhides actual swung leaves '+key);assert(closed.every(o=>o.hidden),'button hides closed leaves '+key);
  assert(opened.some(o=>a.canRender(o)),key+' swung leaf renders');assert(opened.some(o=>!closed.some(c=>JSON.stringify(bounds(c))===JSON.stringify(bounds(o)))),key+' swung geometry occupies different bounds');
  // Teacher-room lamps are exterior veranda fittings, not interior door emitters.
  if(!key.startsWith('teacher-'))assert(a.meshes.some(o=>o.hopeDoorOpenKey===key&&a.canRender(o)),key+' produces actual open-door light');operated++;
 }
 clickDoor(false);for(const key of keys){assert(!doors.isOpen(key));assert(a.meshes.filter(o=>o.hopeDoorKey===key&&o.v11DoorLeafState==='closed').every(o=>!o.hidden));assert(a.meshes.filter(o=>o.hopeDoorOpenKey===key).every(o=>!a.canRender(o)));}
}
assert.equal(operated,40);assert.deepEqual(plain(a.view()),cameraBefore,'door buttons preserve the user camera and layers');
const ventilation=context.hopeWindowLightPreview.ventilation;assert.equal(ventilation.length,22,'13 real T01 vent gaps and nine T02 transoms');
assert.equal(ventilation.filter(v=>v.room===13).length,13);assert.equal(ventilation.filter(v=>v.room===14).length,9);
for(const v of ventilation){const patches=a.meshes.filter(o=>o.hopeVentAperture&&o.hopeApertureIds.includes(v.id));assert.equal(patches.length,3);assert(patches.every(o=>a.canRender(o)),v.id+' glows at night with closed doors');assert(patches.every(o=>Array.from(o.raw).every(Number.isFinite)));const face=patches.find(o=>o.id.startsWith('HOPE-VENT-APERTURE-')),b=bounds(face),along=v.axis==='x'?2:0;assert(b[along]>=v.aperture.lo&&b[along+3]<=v.aperture.hi,'glow stays between real aperture edges');assert(b[1]>=v.aperture.bottom&&b[4]<=v.aperture.top,'glow stays between actual sill and header');}
for(const room of [11,12]){const actual=context.hopeWindowLightPreview.windows.filter(v=>v.room===room&&!v.door&&!v.closedDoorKey);assert(actual.length>0);for(const v of actual)assert(a.meshes.some(o=>o.hopeApertureIds?.includes(v.id)&&a.canRender(o)),v.id+' kitchen/storage window transmits light');}
doors.setAll(true);for(const v of ventilation.filter(v=>v.closedDoorKey))assert(a.meshes.filter(o=>o.hopeVentAperture&&o.hopeApertureIds.includes(v.id)).every(o=>!a.canRender(o)),'fixed transom glow disappears when its actual door swings');doors.setAll(false);
light.setSettings({dimmer:0});assert(a.meshes.filter(o=>o.hopeVentAperture).every(o=>!a.canRender(o)),'zero dimmer suppresses every vent glow');light.setSettings({dimmer:.5});const half=a.hopeSurfaceAlpha(a.meshes.find(o=>o.hopeVentAperture));light.setSettings({dimmer:1});assert(Math.abs(a.hopeSurfaceAlpha(a.meshes.find(o=>o.hopeVentAperture))-half*2)<1e-8);light.set('normal');assert(a.meshes.filter(o=>o.hopeVentAperture).every(o=>!a.canRender(o)),'daylight hides glow');
const all=Array.from({length:15},(_,i)=>i);
function night(){light.set('dark');light.setPower(true,all);light.setSettings({lumens:2100,dimmer:.65,boards:true,veranda:true});panel.hidden=false;}
function defaultExit(){const s=light.get();assert.equal(s.mode,'normal');assert(s.roomLights.every(v=>v===0));assert.equal(s.settings.boards,false);assert.equal(s.settings.veranda,false);assert.equal(s.settings.lumens,2100);assert.equal(s.settings.dimmer,.65);}
assert.equal(light.get().keepOnLeave,false);assert.equal(keep.checked,false);
night();context.hopeSimulationToolbar.close();defaultExit();assert(panel.hidden);
night();fire(button,'click');defaultExit();
night();const close=els.find(e=>e.className==='lightClose');close.closest=()=>close;close.classList.contains=k=>k==='lightClose';fire(panel,'click',{target:close});defaultExit();
night();for(const f of windowEvents.get('keydown')||[])f({key:'Escape',target:document.body,preventDefault(){},stopImmediatePropagation(){}});defaultExit();
keep.checked=true;fire(keep,'change');assert(light.get().keepOnLeave);night();const saved=plain(light.get());context.hopeSimulationToolbar.close();assert.deepEqual(plain(light.get()),saved,'opt-in preserves all lighting settings');ui.refresh();assert.equal(keep.checked,true);
keep.checked=false;fire(keep,'change');assert.equal(light.get().keepOnLeave,false);
night();context.hopeSimulationToolbar.close();light.beginRain();assert.equal(light.get().mode,'dim','rain captures normal daylight after a synchronous Lighting exit');assert(light.get().roomLights.every(Boolean));light.endRain();defaultExit();
night();ids.get('hopeRainPanel').hidden=true;fire(ids.get('hopeRainButton'),'click');assert(panel.hidden);defaultExit();light.beginRain();assert.equal(light.get().mode,'dim','actual Rain button exits Lighting before weather starts');light.endRain();context.HopeRainUI.setVisible(false);context.__rainApi.cancelFocus?.();ids.get('hopeRainPanel').hidden=true;defaultExit();
night();light.beginRain();const rain=plain(light.get());light.close();assert.equal(light.get().mode,rain.mode);assert.deepEqual(plain(light.get().roomLights),rain.roomLights,'leaving Lighting during rain does not switch off active rain lights');light.endRain();defaultExit();
keep.checked=true;fire(keep,'change');night();const retained=plain(light.get());light.beginRain();light.close();light.endRain();assert.deepEqual(plain(light.get()),retained,'keep option preserves the original lighting through rain');
for(const file of ['hope-geo-reference.js','hope-solar-math.js','hope-sun-simulation.js','hope-simulation-sessions.js','hope-support-school.js'])vm.runInContext(fs.readFileSync(__dirname+'/../dist/assets/'+file,'utf8'),context);
keep.checked=false;fire(keep,'change');night();context.hopeSupportSchool.open();assert(panel.hidden);context.hopeSupportSchool.close();defaultExit();assert.deepEqual(plain(context.hopeSimulationSessions.active()),[]);
keep.checked=true;fire(keep,'change');night();const beforeSwitch=plain(light.get());context.hopeSupportSchool.open();context.hopeSupportSchool.close();assert.deepEqual(plain(light.get()),beforeSwitch,'another simulation restores retained night after its own temporary scene');
console.log(JSON.stringify({pass:true,actualDoorButtonClicks:8,doorAssemblies:operated,realVentilationApertures:ventilation.length,glassRooms:['kitchen','storage'],exitPaths:['toolbar','toggle','close','Escape','other simulation'],keepCheckbox:true,rainRestore:true}));
`;
new Function('require','__dirname','process',harness+tests)(require,__dirname,process);

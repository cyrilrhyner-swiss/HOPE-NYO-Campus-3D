const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(process.argv[2]||'dist/index.html','utf8');
const src=html.match(/<script id="rainwater-model">([\s\S]*?)<\/script>/)?.[1];
assert(src,'rain model script found');
const meshes=[];
const tube=(pts,r,n)=>pts.flatMap(p=>[...p,0,1,0]);
const roofTri=(a,b,c)=>[a,b,c].flatMap(p=>[...p,0,1,0]);
const roof={id:'TEST-ROOF',roof:true,raw:[...roofTri([-20,5,-5],[80,5,-5],[-20,5,80]),...roofTri([80,5,-5],[80,5,80],[-20,5,80])]};
const ctx={window:{},Float32Array,Math,Number,Map,Error};vm.createContext(ctx);vm.runInContext(src,ctx);
const model=ctx.window.HopeRainModel;
// Isolate sky precipitation by giving this roof-only fixture no tank overflow.
model.configureStorage({capacities:{RT01:100000,RT02:100000,RT03:100000}});
model.init({pushRuntimeMesh:(id,cat,color,alpha,raw)=>{const o={id,cat,color,alpha,raw};meshes.push(o);return o},v17TubeRaw:tube,meshes:[roof],wake(){}});
assert.equal(model.getAnimationState().worldDrops,96);
assert(model.getAnimationState().roofSamples>0);
model.setVisible(true);model.setRainAmount(50);model.setProgress(.4);model.setAnimating(true);model.tick(2000);
const rain=meshes.find(m=>m.id==='HOPE-RAIN-WEATHER-RAIN');assert(!rain.hidden);assert(rain.raw.length>96*6);
// All sky rain hits the mocked roof; overflow samples (last few) are separate.
for(let i=1;i<rain.raw.length;i+=6)assert(rain.raw[i]>=5.024&&rain.raw[i]<=10.001,'rain stops at roof');
const first=Array.from(rain.raw);model.tick(2250);assert.notDeepEqual(Array.from(rain.raw),first,'rain moves');
model.setAnimating(false);assert(rain.hidden,'pausing hides moving rain');
model.setVariant('B');model.setAnimating(true);model.tick(2500);assert(model.getAnimationState().variant==='B');
assert(meshes.filter(m=>m.hopeRain?.variant==='A').every(m=>m.hidden),'inactive variant hidden');
assert(model.getData().variants.A.routes.every(r=>r.connected===false),'unverified connections retained');
const hooks=[];let captured;const queued=new Map();let token=0;
const context={dest:null,window:{HopeRainModel:model,HopeRainUI:{init:a=>captured=a,updateProgress:p=>{},refresh(){},setVisible(){}},hopeVisualLight:{beginRain:()=>hooks.push('begin'),endRain:()=>hooks.push('end')},hopePlanningOptions:{getState:()=>({selected:'B'}),setOption(){}} ,addEventListener(){}},pushRuntimeMesh(){},v17TubeRaw:tube,gl:null,meshes:[],comparePanel:{hidden:true},v8Wake(){},state:{tanks:true},document:{getElementById:()=>null},redrawNow(){},requestAnimationFrame:fn=>{queued.set(++token,fn);return token},cancelAnimationFrame:id=>queued.delete(id)};
vm.createContext(context);
const start=html.indexOf('(function(){\n let visible=false,rain=0,raf=0,last=0,progress=0,previous=0,lastUI=0,paused=false');
const end=html.indexOf('\n/* Compact lighting',start);
assert(start>0&&end>start);vm.runInContext(html.slice(start,end),context);
captured.setVisible(true);captured.setRain(20);assert.deepEqual(hooks,['begin']);
captured.setRain(50);assert.deepEqual(hooks,['begin'],'no double snapshot while starting another rain amount');
captured.setPaused(true);assert.deepEqual(hooks,['begin']);assert.equal(queued.size,0);assert(!rain.hidden,'paused storm remains inspectable');
captured.setPaused(false);assert.deepEqual(hooks,['begin']);
for(let time=250;time<=19000;time+=250){const list=[...queued.values()];queued.clear();for(const fn of list)fn(time);}
assert.equal(captured.getProgress(),1);assert.deepEqual(hooks,['begin','end'],'completion restores light');
captured.setRain(10);captured.setVisible(false);assert.deepEqual(hooks.slice(-2),['begin','end'],'hide restores light');
captured.setVisible(true);captured.setRain(0);assert.equal(captured.getProgress(),0);assert.equal(model.getAnimationState().animate,false);
console.log('PASS: roof-intersected rainfall, variant visibility, unverified routes, animation, pause/resume/replay/stop and exact weather transition hooks.');

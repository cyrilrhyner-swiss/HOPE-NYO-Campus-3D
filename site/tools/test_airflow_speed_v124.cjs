// Actual airflow module, exact CO2 balance and independent animation clock.
const fs=require('node:fs'),path=require('node:path');
const prelude=fs.readFileSync(path.join(__dirname,'test_airflow_scenarios.cjs'),'utf8').split('const scripts=')[0];
new Function('require','__dirname','process',prelude+String.raw`
const assert=require('node:assert/strict');
const hub=document.createElement('section');hub.id='hopeSunPanel';document.body.appendChild(hub);
const pending=new Map();let seq=0,wallMs=0,paintCalls=0,lastPaint=null;
context.requestAnimationFrame=fn=>{pending.set(++seq,fn);return seq};context.cancelAnimationFrame=id=>pending.delete(id);
context.hopeAirflowScene={data:()=>({rooms:[{id:'CL01',building:'new',area:56,meanHeight:3.8,volume:212.8}]}),get:()=>({gpu:true,cutaway:true,roomIndex:0,priorPhotoOpen:false}),open(){},close(){},selectRoom(){},setOpeningIndicators(){},setCutaway(){},paint(...args){paintCalls++;lastPaint=args}};
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-airflow-co2.js'),'utf8'),context);
const api=context.hopeAirflowCO2,M=context.HopeCO2Math,settings={version:1,room:0,occupants:47,activity:'class',generation:.00118,outdoor:420,initial:420,duration:45,ventMode:'openings',ach:.5,windows:[false,false,false,false],doors:[false,false],weather:'typical',wind:'across',direction:'forward',speed:60,particles:true,cutaway:true};
const fire=(id,event='click')=>{for(const fn of ids.get(id).listeners[event]||[])fn({type:event});};
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' != '+b);
function tick(ms=500){wallMs+=ms;const callbacks=[...pending.values()];pending.clear();callbacks.forEach(fn=>fn(wallMs));}
for(const speed of [30,60,120,300,600,1200]){
 assert(api.applySettings({...settings,speed}));const before=paintCalls;fire('hopeAirPlay');assert.equal(paintCalls,before+1,'Play paints the current flow immediately');tick();tick();
 const run=api.get();near(run.time,speed*.5);near(run.visualSeconds,.5);near(lastPaint[0],.5);near(run.currentPPM,M.concentration(run.params,run.time));assert.equal(run.playing,true);assert.equal(api.getSettings().speed,speed);
 // A live opening change at the fastest setting preserves concentration/history.
 fire('hopeAirWindow0');const changed=api.get();near(changed.time,run.time);near(changed.currentPPM,run.currentPPM);tick();near(api.get().currentPPM,M.concentration({...changed.params,initial:run.currentPPM},speed*.5));near(api.get().visualSeconds,1);
 api.pause();const state=JSON.stringify(api.get());tick();assert.equal(JSON.stringify(api.get()),state,'pause stops both clocks');
}
assert(api.applySettings({...settings,speed:1200}));fire('hopeAirPlay');tick();for(let i=0;i<8;i++)tick();const fast=api.get();near(fast.time,4800);near(fast.visualSeconds,4);assert(fast.horizonMinutes>80);assert.equal(fast.playing,true,'fast mode continues beyond the original chart span');near(fast.currentPPM,M.concentration(fast.params,4800));
const beforeSpeed=api.get();ids.get('hopeAirSpeed').value='300';fire('hopeAirSpeed','change');near(api.get().time,beforeSpeed.time);near(api.get().currentPPM,beforeSpeed.currentPPM);near(api.get().visualSeconds,beforeSpeed.visualSeconds);tick();tick();near(api.get().time,beforeSpeed.time+150);near(api.get().visualSeconds,beforeSpeed.visualSeconds+.5);
const valid=api.getSettings(),known=JSON.stringify(api.get());assert.equal(api.applySettings({...valid,speed:1201}),false);assert.equal(JSON.stringify(api.get()),known,'unsupported shared speed is atomic');api.close();assert.equal(pending.size,0);
console.log('PASS six playback speeds through 20 min/s, exact CO2 segments, live openings, independent readable flow clock, immediate Play paint, growing chart, pause and settings validation');
`)(require,__dirname,process);

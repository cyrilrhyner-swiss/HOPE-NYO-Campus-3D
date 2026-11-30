// Actual airflow module with a small scene/DOM fixture; no rendered/GPU claim.
const fs=require('node:fs'),path=require('node:path');
const prelude=fs.readFileSync(path.join(__dirname,'test_airflow_scenarios.cjs'),'utf8').split('const scripts=')[0];
new Function('require','__dirname','process',prelude+String.raw`
const assert=require('node:assert/strict'),plain=x=>JSON.parse(JSON.stringify(x));
const hub=document.createElement('section');hub.id='hopeSunPanel';document.body.appendChild(hub);
const pending=new Map();let nextFrame=0,clockMs=0,sceneOpen=false,paintCount=0;
context.requestAnimationFrame=fn=>{pending.set(++nextFrame,fn);return nextFrame};context.cancelAnimationFrame=id=>pending.delete(id);
context.hopeAirflowScene={data:()=>({rooms:[{id:'CL01',building:'new',area:56,meanHeight:3.8,volume:212.8}]}),get:()=>({gpu:true,cutaway:true,roomIndex:0,priorPhotoOpen:false}),open(){sceneOpen=true},close(){sceneOpen=false},selectRoom(){},setOpeningIndicators(){},setCutaway(){},paint(){paintCount++}};
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-airflow-co2.js'),'utf8'),context);
const api=context.hopeAirflowCO2,math=context.HopeCO2Math;
const settings={version:1,room:0,occupants:47,activity:'class',generation:.00118,outdoor:420,initial:420,duration:45,ventMode:'openings',ach:.5,windows:[false,false,false,false],doors:[false,false],weather:'typical',wind:'across',direction:'forward',speed:120,particles:true,cutaway:true};
const fire=(id,event='click')=>{for(const listener of ids.get(id).listeners[event]||[])listener({type:event});};
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' != '+b);
function frame(){clockMs+=500;const list=[...pending.values()];pending.clear();list.forEach(fn=>fn(clockMs));}
function runTo(minutes){for(let i=0;i<1000&&api.get().time<minutes*60;i++){assert(api.get().playing,'playback must stay active');frame();}near(api.get().time,minutes*60);}
assert(api.applySettings(settings));assert.equal(api.get().horizonMinutes,45);fire('hopeAirPlay');runTo(50);
assert.equal(api.get().playing,true,'does not stop after45min');assert.equal(api.get().horizonMinutes,90);near(api.get().currentPPM,math.concentration({...settings,volume:212.8},3000));assert.equal(api.getSettings().duration,45,'runtime horizon is separate from bounded saved input');
const before=api.get(),at15=before.curve.find(p=>p.minutes===15).ppm;fire('hopeAirOpenAll');const changed=api.get();assert.equal(changed.playing,true);near(changed.time,before.time);near(changed.currentPPM,before.currentPPM);near(changed.curve.find(p=>p.minutes===15).ppm,at15);
runTo(60);assert(api.get().currentPPM<before.currentPPM,'opening windows after50min shows recovery');near(api.get().currentPPM,math.concentration({...changed.params,initial:before.currentPPM},600));
fire('hopeAirPlay');const paused=api.get(),saved=plain(api.getSettings());assert.equal(paused.playing,false);assert.equal(pending.size,0);frame();near(api.get().time,paused.time);fire('hopeAirExtend');assert.equal(api.get().horizonMinutes,135);near(api.get().currentPPM,paused.currentPPM);near(api.get().time,paused.time);assert.equal(api.get().playing,false);
fire('hopeAirPlay');runTo(250);assert.equal(api.get().playing,true);assert(api.get().horizonMinutes>250,'chart continues beyond saved-span maximum');assert.equal(api.getSettings().duration,45);assert(api.get().curve.length===121,'chart memory stays bounded');
api.pause();assert(api.applySettings(saved));assert.equal(api.get().time,0,'shared settings intentionally restore a fresh paused setup');assert.equal(api.get().horizonMinutes,45);assert.equal(api.applySettings({...saved,duration:241}),false);assert.equal(api.getSettings().duration,45);
fire('hopeAirPlay');runTo(5);ids.get('hopeAirOccupants').value='20';fire('hopeAirOccupants','change');near(api.get().time,300);assert.equal(api.get().playing,true,'occupancy changes keep the live timeline');assert.equal(api.get().params.occupants,20);assert(ids.get('hopeAirPanel').innerHTML.includes('Editing these inputs starts a new timeline'));
const calibration=api.calibration,record={room:0,date:'2026-11-09',weather:'typical',wind:'across',windows:[false,false,false,false],doors:[false,false],start:1200,end:800,outdoor:420,minutes:20};record.ach=math.decayACH(record);
const blob={format:'hope-airflow-calibration',version:1,records:[{...record,privateExtra:'exclude'}]};const clean=calibration.validateObject(blob);assert(!JSON.stringify(clean).includes('privateExtra'));calibration.importJson(JSON.stringify(blob),{replace:true});assert.equal(calibration.getStatus().records,1);near(calibration.exportObject().records[0].ach,record.ach);const known=JSON.stringify(calibration.exportObject());for(const invalid of [{...blob,version:2},{...blob,records:[record,record]},{...blob,records:[{...record,end:1300}]}]){assert.throws(()=>calibration.importJson(JSON.stringify(invalid),{replace:true}));assert.equal(JSON.stringify(calibration.exportObject()),known,'invalid calibration imports are atomic');}
context.localStorage.setItem=()=>{throw Error('denied')};const empty={format:'hope-airflow-calibration',version:1,records:[]};const result=calibration.importJson(JSON.stringify(empty),{replace:true});assert.equal(result.records,0);assert.equal(result.storageAvailable,false);assert.equal(calibration.exportObject().records.length,0);
api.close();assert(!sceneOpen);assert.equal(pending.size,0);assert(paintCount>0);
console.log('PASS continuous45+min playback, post-class ventilation recovery, history, growing bounded chart, pause/resume, live occupancy, safe saved settings and calibration backup validation/rollback');
`)(require,__dirname,process);

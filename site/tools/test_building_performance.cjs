/* Conservation, analytic limits and shared-scenario validation for the new tools. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const math = require('../dist/assets/hope-building-performance.js');
const near = (actual, expected, tolerance = 1e-9) => assert(Math.abs(actual-expected) < tolerance, `${actual} differs from ${expected}`);
const solar = {kwp:2.16,sunHours:5,loss:20,batteryKwh:6.5,initialSOC:80,minSOC:20,chargeEfficiency:90,dischargeEfficiency:90,batteryKw:1,inverterKva:3,powerFactor:.9,dayLoad:.35,nightLoad:.05};
for (const change of [{},{sunHours:0},{batteryKwh:0},{dayLoad:10,nightLoad:5},{kwp:0},{batteryKw:0},{initialSOC:100,minSOC:100},{inverterKva:0},{loss:100},{chargeEfficiency:100,dischargeEfficiency:100},{batteryKwh:0,inverterKva:0,kwp:0}]) {
  const p={...solar,...change},result=math.solarDay(p);
  near(result.generated,p.kwp*p.sunHours*(1-p.loss/100));
  near(result.initial+result.generated,result.stored+result.demand-result.unmet+result.unused+result.losses);
  assert(result.unmet>=-1e-10 && result.unused>=-1e-10 && result.losses>=-1e-10);
  assert(result.stored>=p.batteryKwh*p.minSOC/100-1e-10 && result.stored<=p.batteryKwh+1e-10);
  for(const point of result.points){assert(point.pv<=p.inverterKva*p.powerFactor+1e-10);assert(point.charge>=-1e-10 && point.charge<=100+1e-10);}
}
assert.throws(()=>math.solarDay({...solar,initialSOC:10,minSOC:20}),RangeError);
const thermal = {volume:200,mass:2,density:1.1,ach:1,ua:200,gain:2.8,outdoor:28,initial:24,hours:6};
near(math.temperature({...thermal,gain:0,outdoor:24}).final,24);
near(math.temperature({...thermal,ach:0,ua:0,gain:2,hours:3}).final,27);
const cooling=math.temperature({...thermal,gain:0,initial:30,outdoor:20});
assert(cooling.final>20&&cooling.final<30);
assert(cooling.points.every((point,i)=>i===0||point.value<=cooling.points[i-1].value));
assert(math.temperature({...thermal,ach:6}).final<math.temperature(thermal).final);
near(math.acoustics({volume:1200,surfaces:880,alpha:348/880,treatment:0,treatedAlpha:.8,other:0}).timeBefore,.161*1200/348);
const sound=math.acoustics({volume:200,surfaces:220,alpha:.1,treatment:20,treatedAlpha:.8,other:5});
near(sound.before,27);near(sound.after,41);assert(sound.timeAfter<sound.timeBefore);
assert.equal(math.acoustics({volume:200,surfaces:220,alpha:0,treatment:0,treatedAlpha:.8,other:0}).timeBefore,null);
assert.throws(()=>math.acoustics({volume:200,surfaces:220,alpha:.1,treatment:221,treatedAlpha:.8,other:0}),RangeError);
const light=math.daylight({outside:10000,readings:[500,0,250,null,null,null,null,null,null]});
assert.equal(light.count,3);near(light.mean,250);near(light.factor,2.5);near(light.uniformity,0);assert.equal(light.factors[3],null);
assert.equal(math.daylight({outside:10000,readings:Array(9).fill(null)}).mean,null);
assert.throws(()=>math.daylight({outside:0,readings:Array(9).fill(10)}),RangeError);
const water=math.reserve({capacity:5000,fill:80,dailyUse:300,days:7});
near(water.initial,4000);near(water.stored,1900);near(water.daysLeft,4000/300);
near(math.reserve({capacity:5000,fill:80,dailyUse:300,days:30}).unmet,5000);
assert.equal(math.reserve({capacity:5000,fill:80,dailyUse:0,days:90}).daysLeft,null);
const air=math.ventilation({volume:200,ach:6,occupants:40});near(air.flow,1200);near(air.perPerson,1200/3.6/40);
assert.equal(math.ventilation({volume:200,ach:6,occupants:0}).perPerson,null);

// The import path returns only the allowlisted finite fields and never applies an invalid object.
const stored = new Map();
const window = {document:{querySelector:()=>null,getElementById:()=>null},hopeLanguage:{get:()=> 'en',subscribe:()=>{}},localStorage:{getItem:key=>stored.get(key)||null,setItem:(key,value)=>stored.set(key,value)}};
const context=vm.createContext({window,globalThis:window,console,Intl,Set,Map,Math,Number,JSON,RangeError,Object});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-building-performance-i18n.js'),'utf8'),context);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-building-performance.js'),'utf8'),context);
const api=window.hopeBuildingPerformance;
const baseline=JSON.parse(JSON.stringify(api.get().state));
assert(api.validateState(baseline));
for(const edit of [s=>s.solar.kwp=Infinity,s=>s.solar.initialSOC=1,s=>s.room=9,s=>s.daylight.readings[3]=-1,s=>s.ventilation.people=47.5,s=>s.thermal.mass=0,s=>s.acoustics.frequency=750,s=>s.topic='arbitrary']){
  const invalid=structuredClone(baseline);edit(invalid);assert.equal(api.applyState(invalid),false);assert.deepEqual(JSON.parse(JSON.stringify(api.get().state)),baseline);
}
const valid=structuredClone(baseline);valid.solar.kwp=4;valid.unrelated='discard';valid.solar.extra='discard';
assert(api.applyState(valid));assert.equal(api.get().state.solar.kwp,4);assert.equal(api.get().state.unrelated,undefined);assert.equal(api.get().state.solar.extra,undefined);
for(const language of ['en','de','fr','es'])for(const key of window.HopeBuildingPerformanceText.keys){const result=window.HopeBuildingPerformanceText.get(key,{},language);assert(result&&(result!==key||key==='days'),language+' '+key);}

window.btoa=text=>Buffer.from(text,'binary').toString('base64');
window.atob=text=>Buffer.from(text,'base64').toString('binary');
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-share-view-v198.js'),'utf8'),context);
const share=window.HopeShareViewMath;
const payload={version:1,view:{eye:[20,5,10],yaw:0,el:.5,dist:40,fovDeg:60,rollDeg:0,layers:{existing:true,proposed:true},notes:'private note'},simulation:{type:'performance',settings:{...valid,privateNote:'private note'}}};
const clean=share.decode(share.encode(payload));
assert.equal(clean.simulation.type,'performance');assert.equal(clean.simulation.settings.solar.kwp,4);
assert.equal(clean.view.notes,undefined);assert.equal(clean.simulation.settings.privateNote,undefined);assert.equal(clean.simulation.settings.solar.extra,undefined);
window.hopeAirflowScene={data:()=>({rooms:[{area:50,x0:0,x1:5,z0:0,z1:10,meanHeight:3}]})};
const overArea=structuredClone(baseline);overArea.acoustics.treatment=191;assert.equal(api.validateState(overArea),null);
const invalidPayload=structuredClone(payload);invalidPayload.simulation.settings.solar.kwp=-1;
assert.throws(()=>share.encode(invalidPayload));
const negativeMeasurement=structuredClone(payload);negativeMeasurement.simulation.settings.daylight.readings[0]=-20;
assert.throws(()=>share.encode(negativeMeasurement));
console.log('PASS energy conservation, battery and inverter limits, analytic heat balance, Sabine absorption, daylight measurements, water reserves, ventilation units and shared-scenario validation / codec roundtrip.');

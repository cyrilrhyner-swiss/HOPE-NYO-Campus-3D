// Reuse the real-scene DOM harness; this checks math/state, not GPU/layout.
const fs=require('fs'),path=require('path');
let harness=fs.readFileSync(path.join(__dirname,'test_airflow_scenarios.cjs'),'utf8').split('const math=context.HopeCO2Math,api=context.hopeAirflowCO2;')[0];
harness=harness.replace("const localStorage={getItem:()=>null,setItem(){},removeItem(){}};", "const stored=new Map();let denyStorage=false;const localStorage={getItem:k=>stored.get(k)||null,setItem(k,v){if(denyStorage)throw Error('denied');stored.set(k,v)},removeItem:k=>stored.delete(k)};");
const checks=String.raw`
const math=context.HopeCO2Math,api=context.hopeAirflowCO2;
const near=(a,b,t=1e-7)=>assert(Math.abs(a-b)<t,a+' != '+b);
for(const ach of [.5,3,8,20]){const p={volume:200,occupants:0,generation:0,ach,outdoor:420,initial:1600,duration:45},minutes=7.5;near(math.decayACH({start:p.initial,end:math.concentration(p,minutes*60),outdoor:p.outdoor,minutes}),ach);}
const reading={start:1200,end:800,outdoor:420,minutes:20};
for(const bad of [{...reading,minutes:0},{...reading,minutes:-1},{...reading,minutes:241},{...reading,start:800},{...reading,end:400},{...reading,start:Infinity},{...reading,start:'1200'},{...reading,end:NaN},{...reading,minutes:.01}])assert.throws(()=>math.decayACH(bad));
api.open();const fields={hopeAirDecayStart:1200,hopeAirDecayEnd:800,hopeAirDecayOutdoor:420,hopeAirDecayMinutes:20,hopeAirDecayDate:'2026-11-09'};for(const [id,v]of Object.entries(fields))ids.get(id).value=String(v);
ids.get('hopeAirDecayApply').listeners.click[0]();const expected=math.decayACH(reading);near(api.get().params.ach,Number(expected.toFixed(3)));assert.equal(api.get().ventMode,'manual');assert.equal(api.get().time,0);assert.match(ids.get('hopeAirSource').textContent,/User readings.*2026-11-09/);assert.match(ids.get('hopeAirDecayStatus').textContent,/saved on this device/);
const saved=JSON.parse(stored.get('hope.airflow.decay.v1'));assert.equal(saved.records.length,1);assert.equal(saved.records[0].date,'2026-11-09');near(saved.records[0].ach,expected);
const shared=plain(api.getSettings());for(const key of ['date','start','end','minutes','calibration','records'])assert(!Object.hasOwn(shared,key),'readings excluded from shared state');
ids.get('hopeAirProgress').value='10';ids.get('hopeAirProgress').listeners.input[0]();const ppm=ids.get('hopeAirPPM').textContent;ids.get('hopeAirWindow0').listeners.click[0]();assert.equal(api.get().time,600);assert.equal(ids.get('hopeAirPPM').textContent,ppm);near(api.get().params.ach,Number(expected.toFixed(3)));assert.match(ids.get('hopeAirSource').textContent,/no matching decay estimate/);
const before=plain(api.getSettings());ids.get('hopeAirDecayDate').value='2026-02-31';ids.get('hopeAirDecayApply').listeners.click[0]();assert.match(ids.get('hopeAirDecayStatus').textContent,/valid reading date/);assert.deepEqual(plain(api.getSettings()),before,'invalid date does not change calculation');
ids.get('hopeAirDecayDate').value='2026-11-09';ids.get('hopeAirDecayEnd').value='1300';ids.get('hopeAirDecayApply').listeners.click[0]();assert.match(ids.get('hopeAirDecayStatus').textContent,/Readings must fall/);assert.deepEqual(plain(api.getSettings()),before,'rising readings are atomic');
ids.get('hopeAirDecayEnd').value='800';denyStorage=true;ids.get('hopeAirDecayApply').listeners.click[0]();assert.match(ids.get('hopeAirDecayStatus').textContent,/storage unavailable/);assert.match(ids.get('hopeAirSource').textContent,/User readings/);
assert(api.applySettings(shared));assert.match(ids.get('hopeAirSource').textContent,/User-entered ACH/,'shared numerical state carries no reading provenance');
ids.get('hopeAirVentMode').value='openings';ids.get('hopeAirVentMode').listeners.change[0]();assert.match(ids.get('hopeAirSource').textContent,/Illustrative opening assumptions/);
api.close();console.log('PASS inverse decay balance, invalid inputs/dates, applied manual ACH, local provenance, continuous opening changes, unavailable storage and private reading exclusion');
`;
new Function('require','__dirname','process','console',harness+checks)(require,__dirname,process,console);

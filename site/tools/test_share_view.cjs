const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const pure={btoa:s=>Buffer.from(s,'binary').toString('base64'),atob:s=>Buffer.from(s,'base64').toString('binary')};vm.createContext(pure);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-share-view.js'),'utf8'),pure);const M=pure.HopeShareViewMath;
const payload={version:1,view:{eye:[30,12,40],yaw:-2.35,el:.86,dist:39,fovDeg:60,rollDeg:0,layers:{roof:true,trees:false},section:{enabled:false,axis:'y',value:1.4},plan:'B',notes:'secret',supporter:'private'},simulation:{type:'airflow',settings:{room:2,windows:[true,false,true,false],doors:[false,false],weather:'breezy',wind:'across',occupants:48,activity:'class',initial:420,outdoor:420,generation:.00118,notes:'secret'}}};
const encoded=M.encode(payload),decoded=M.decode('#hope='+encoded);assert.equal(JSON.stringify(decoded),JSON.stringify(M.sanitize(payload)));assert(!JSON.stringify(decoded).includes('secret'));assert(!JSON.stringify(decoded).includes('supporter'));assert.equal(decoded.simulation.settings.weather,'breezy');assert.throws(()=>M.decode('garbage'));assert.throws(()=>M.decode('a'.repeat(15000)));assert.throws(()=>M.encode({...payload,view:{...payload.view,eye:[Infinity,0,0]}}));assert.throws(()=>M.sanitize({...payload,version:2}));assert.equal(M.sanitize({...payload,simulation:{type:'__proto__',settings:{x:1}}}).simulation,undefined);
assert.equal(M.sanitize({...payload,view:{...payload.view,el:1.567,fovDeg:140}}).view.el,1.567);
assert.equal(M.sanitize({...payload,simulation:{type:'light',settings:{count:3}}}).simulation.settings.count,undefined);
assert.equal(M.sanitize({...payload,simulation:{type:'airflow',settings:{duration:240}}}).simulation.settings.duration,240);
// Lighting shares use a fixed public room-door inventory. Invalid values,
// gate/access controls and private annotations cannot enter this map.
const lightingPayload=settings=>({...payload,simulation:{type:'light',settings}});
const lightingInput={target:'B',doorStates:{'A-front-0':true,'B-rear-2':false,'proposal-5':true,'kitchen-west':false,'storage-rear-1':true,'t01-D86':false,'t02-REAR-3':true,entranceGate:true,'proposal-6':true,'A-front-3':true,'storage-rear-2':true,'t02-REAR-4':true,notes:'PRIVATE DOOR NOTE',owner:'PRIVATE OWNER'}};
const cleanLighting=M.decode(M.encode(lightingPayload(lightingInput))).simulation.settings;
assert.equal(cleanLighting.target,'B');assert.equal(JSON.stringify(cleanLighting.doorStates),JSON.stringify({'A-front-0':true,'B-rear-2':false,'proposal-5':true,'kitchen-west':false,'storage-rear-1':true,'t01-D86':false,'t02-REAR-3':true}));assert(!JSON.stringify(cleanLighting).includes('PRIVATE'));assert(!Object.hasOwn(cleanLighting.doorStates,'entranceGate'));
for(const target of ['all','new','A','B','other'])assert.equal(M.sanitize(lightingPayload({target})).simulation.settings.target,target);
for(const target of ['unknown','__proto__',0,null])assert(!Object.hasOwn(M.sanitize(lightingPayload({target})).simulation.settings,'target'));
for(const value of ['true','false',1,0,null,{},[]])assert.equal(JSON.stringify(M.sanitize(lightingPayload({doorStates:{'proposal-0':value,'proposal-1':true}})).simulation.settings.doorStates),JSON.stringify({'proposal-1':true}));
for(const doorStates of [[],null,'PRIVATE',42])assert(!Object.hasOwn(M.sanitize(lightingPayload({doorStates})).simulation.settings,'doorStates'));
assert.equal(lightingInput.doorStates['A-front-0'],true,'codec leaves source map unchanged');
// Rain links admit only bounded scenario values and known tank IDs. The nested
// new fields must not become a way to put private annotations into a URL.
const rainPayload=storage=>({...payload,simulation:{type:'rain',settings:{amount:25,split:70,variant:'A',storage}}});
const rainInput={runoff:.8,hours:168,dailyUse:150000,dailyByTank:{RT01:50000,RT02:0,RT03:123.1234567,RT99:1,owner:'PRIVATE TANK OWNER'},rainDays:[0,250,12.1234567,0,1,2,3],initial:{RT01:100,RT02:0,RT03:50,notes:'PRIVATE LEVEL NOTE'},capacities:{RT01:100,RT02:100000,RT03:5000,RT99:900},notes:'PRIVATE RAIN NOTE',supporter:'PRIVATE SPONSOR'};
const cleanRain=M.decode(M.encode(rainPayload(rainInput))),rainStorage=cleanRain.simulation.settings.storage;
assert.equal(rainStorage.dailyUse,150000);assert.equal(JSON.stringify(rainStorage.dailyByTank),JSON.stringify({RT01:50000,RT02:0,RT03:123.123457}));assert.equal(JSON.stringify(rainStorage.rainDays),JSON.stringify([0,250,12.123457,0,1,2,3]));
assert.equal(rainStorage.initial.RT01,100);assert.equal(rainStorage.capacities.RT02,100000);assert(!JSON.stringify(cleanRain).includes('PRIVATE'));assert(!JSON.stringify(cleanRain).includes('RT99'));assert.equal(rainInput.dailyByTank.RT03,123.1234567,'sanitizing does not modify source settings');
for(const dailyUse of [-1,150001,Infinity,NaN,'600',null])assert(!Object.hasOwn(M.sanitize(rainPayload({dailyUse})).simulation.settings.storage,'dailyUse'),'invalid campus demand omitted');
for(const invalid of [-1,50001,Infinity,NaN,'200',null]){const storage=M.sanitize(rainPayload({dailyByTank:{RT01:invalid,RT02:200}})).simulation.settings.storage;assert.equal(JSON.stringify(storage.dailyByTank),JSON.stringify({RT02:200}),'invalid tank demand omitted without losing valid tanks');}
for(const rainDays of [[],[0,0,0,0,0,0],[0,0,0,0,0,0,0,0],[0,0,0,0,0,0,-1],[0,0,0,0,0,0,251],[0,0,0,0,0,0,Infinity],[0,0,0,0,0,0,NaN],[0,0,0,0,0,0,'20'],[0,0,0,0,0,0,null]])assert(!Object.hasOwn(M.sanitize(rainPayload({rainDays})).simulation.settings.storage,'rainDays'),'only seven finite numeric rainfall days are shared');
console.log('PASS view-link codec, bounded validation, version checks and private-data exclusion');
const harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict')")[0];
new Function('require','__dirname','process',harness+String.raw`
const assert=require('node:assert/strict'),plain=x=>JSON.parse(JSON.stringify(x));
for(const file of ['hope-geo-reference.js','hope-solar-math.js','hope-sun-simulation.js','hope-simulation-sessions.js','hope-construction-timeline.js','hope-evacuation.js','hope-living-school.js','hope-airflow-co2.js','hope-project-data.js','hope-support-school.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
context.location.pathname='/';context.Event=class {constructor(type,init){this.type=type;Object.assign(this,init)}};
for(const [id,value]of Object.entries({hopeEvacExits:'both',hopeEvacScope:'proposal',hopeEvacCount:'48',hopeEvacSpeed:'1',hopeLivingActivity:'gathering',hopeLivingDensity:'reduced',hopeLivingZone:'courtyard',hopeLivingPupils:'20',hopeLivingSpeed:'1',hopeAirRoom:'0',hopeAirDirection:'forward'}))if(ids.has(id))ids.get(id).value=value;
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-share-view.js'),'utf8'),context);
const share=context.hopeShareView,bridge=context.hopeViewBridge;
// Deliver the real registered handlers for these controls; the base scene
// harness intentionally leaves dispatch/click as no-ops. No simulation API is stubbed.
function dispatchControl(node,event){event.target=node;event.preventDefault=()=>{};event.stopPropagation=()=>{};let stopped=false;event.stopImmediatePropagation=()=>{stopped=true;};for(const listener of node.listeners[event.type]||[]){listener.call(node,event);if(stopped)break;}return true;}
ids.get('hopeConstructionSpeed').dispatchEvent=function(event){return dispatchControl(this,event);};
ids.get('hopeLightTarget').value='all';ids.get('hopeLightTarget').dispatchEvent=function(event){return dispatchControl(this,event);};
for(const id of ['hopeRainButton','hopeLightButton'])ids.get(id).click=function(){return dispatchControl(this,new context.Event('click',{bubbles:true}));};

ids.get('v15Notes').value='PRIVATE ANNOTATION';const original=plain(bridge.capture());assert(!JSON.stringify(share.capture()).includes('PRIVATE'));
const pose={...original,eye:[31,14,41],yaw:-1.8,el:.7,dist:32,fovDeg:75,rollDeg:3,section:{enabled:true,axis:'y',value:2.1,reverse:false,includeSite:false},layers:{...original.layers,trees:false}};
share.apply({version:1,view:pose});let seen=plain(bridge.capture());for(const key of ['eye','yaw','el','dist','fovDeg','rollDeg','section','layers'])assert.deepEqual(seen[key],pose[key],key+' camera/context restored');assert.equal(ids.get('v15Notes').value,'PRIVATE ANNOTATION');
share.apply({version:1,view:pose,simulation:{type:'evacuation',settings:{scope:'proposal',count:1,exits:'rear',extras:false,speed:16,roomCounts:{}}}});assert(context.hopeEvacuation.get().open);assert.equal(context.hopeEvacuation.get().playing,false);assert.equal(context.hopeEvacuation.getSettings().exits,'rear');assert.equal(share.capture().simulation.type,'evacuation');
share.apply({version:1,view:pose,simulation:{type:'airflow',settings:{room:1,weather:'breezy',wind:'along',windows:[true,false,true,false],doors:[false,false]}}});assert(context.hopeAirflowCO2.get().open);assert.equal(context.hopeAirflowCO2.get().playing,false);assert.equal(context.hopeAirflowCO2.getSettings().weather,'breezy');assert(!context.hopeEvacuation.get().open);
const airLesson=context.hopeAirflowCO2;
assert(airLesson.startLesson({play:false}));
const guided=airLesson.getLesson();
guided.minute=34;
guided.events=[{minute:22,changes:{windows:[false,true,false,true]}}];
assert(airLesson.applyLesson(guided));
context.hopeSimulationView.setPreset('desk');
const room=context.hopeAirflowScene.data().rooms[guided.settings.room];
const eye=bridge.capture().eye;
assert(eye[0]>room.x0&&eye[0]<room.x1&&eye[2]>room.z0&&eye[2]<room.z1);
assert(Math.abs(eye[1]-room.floorY-1.27)<.001);
const replay=context.HopeShareViewMath.decode(context.HopeShareViewMath.encode(share.capture()));
share.apply(replay);
assert.equal(airLesson.get().playing,false);
assert.deepEqual(plain(airLesson.getLesson()),plain(guided));
assert.deepEqual(plain(airLesson.get().openings.windows),[false,true,false,true]);
assert.throws(()=>context.HopeShareViewMath.sanitize({...replay,simulation:{...replay.simulation,lesson:{...guided,minute:57}}}));
share.apply({version:1,view:pose,simulation:{type:'support',settings:{topic:'furniture',item:'desks',count:2,basis:'selection'}}});assert(context.hopeSupportSchool.get().open);assert.equal(context.hopeSupportSchool.getSettings().basis,'selection');assert.equal(context.hopeSupportSchool.getSettings().count,2);assert.equal(share.capture().simulation.settings.basis,'selection');
context.hopeSupportSchool.close();share.apply({version:1,view:pose,simulation:{type:'living',settings:{zone:'courtyard',density:'reduced',activity:'break',speed:2}}});assert(context.hopeLivingSchool.get().open);assert.equal(context.hopeLivingSchool.get().playing,false);assert.equal(context.hopeLivingSchool.getSettings().speed,2);context.hopeLivingSchool.close();
// Construction links restore actual engine phase, cutaway and the speed handler,
// replacing existing playback without retaining a running animation.
context.hopeConstructionControls.open();context.hopeConstructionControls.play(.5);assert(context.hopeConstructionControls.get().playing);
const constructionSettings={progress:62,cutaway:true,speed:2};
share.apply({version:1,view:pose,simulation:{type:'construction',settings:constructionSettings}});
let construction=context.hopeConstructionControls.get();assert.equal(construction.open,true);assert.equal(construction.playing,false);for(const key of ['progress','cutaway','speed'])assert.equal(construction[key],constructionSettings[key],key+' restored');assert.equal(share.capture().simulation.type,'construction');assert.deepEqual(plain(share.capture().simulation.settings),constructionSettings);
// Solar date/time modifies the real ephemeris calculation and remains paused.
const solarSettings={date:'2027-01-15',minutes:570,speed:30,enabled:true,shadows:false};
context.hopeSunSimulation.play(5);share.apply({version:1,view:pose,simulation:{type:'sun',settings:solarSettings}});
const solar=context.hopeSunSimulation.get();for(const key of Object.keys(solarSettings))assert.equal(solar[key],solarSettings[key]);assert.equal(solar.playing,false);assert.equal(ids.get('hopeSunPanel').hidden,false);assert(!context.hopeConstructionControls.get().open);
const expectedSolar=context.HopeSolarMath.position({date:solarSettings.date,minutes:solarSettings.minutes,latitude:solar.latitude,longitude:solar.longitude,timeZone:solar.timeZone});assert.equal(solar.altitude,expectedSolar.altitude);assert.equal(solar.azimuth,expectedSolar.azimuth);assert.deepEqual(plain(share.capture().simulation),{type:'sun',settings:solarSettings});
// Rain links restore variant, split, unequal per-tank use and seven rainfall days
// through the real UI/model. Legacy dailyUse links retain their equal-third use.
const rainSettings={amount:25,split:70,variant:'A',storage:{runoff:.75,hours:2,dailyUse:600,dailyByTank:{RT01:450,RT02:100,RT03:50},rainDays:[20,0,0,4,0,1,0],initial:{RT01:25,RT02:50,RT03:0},capacities:{RT01:5000,RT02:3000,RT03:3000}}};share.apply({version:1,view:pose,simulation:{type:'rain',settings:rainSettings}});
assert.equal(ids.get('hopeRainPanel').hidden,false);assert.equal(ids.get('hopeSunPanel').hidden,true);assert.deepEqual(plain(context.HopeRainUI.getSettings()),rainSettings);assert.equal(context.HopeRainModel.getData().blockAMainShare,70);assert.equal(context.__rainApi.getPaused(),true);assert.equal(context.__rainApi.getProgress(),0);assert.deepEqual(plain(share.capture().simulation),{type:'rain',settings:rainSettings});
const rt03=context.HopeRainModel.getData().variants.A.routes.find(r=>r.id==='existing-A-main-RT03');assert(Math.abs(rt03.area-182.4*.7)<1e-8,'restored split affects actual catchment');
const rainLink=context.HopeShareViewMath.decode(context.HopeShareViewMath.encode(share.capture()));assert.deepEqual(plain(rainLink.simulation),{type:'rain',settings:rainSettings});
const week=context.HopeRainModel.sequenceResult('A');assert.deepEqual(plain(week.days.map(d=>d.rain)),rainSettings.storage.rainDays);for(const tank of week.tanks)assert.equal(tank.dailyUse,rainSettings.storage.dailyByTank[tank.id],'restored per-tank demand affects actual seven-day model');
const legacyRainSettings={...rainSettings,storage:{runoff:.6,hours:3,dailyUse:900,initial:{RT01:10,RT02:20,RT03:30},capacities:{RT01:4500,RT02:2500,RT03:3500}}};share.apply({version:1,view:pose,simulation:{type:'rain',settings:legacyRainSettings}});
assert.deepEqual(plain(context.HopeRainModel.getStorage().dailyByTank),{RT01:300,RT02:300,RT03:300},'legacy campus use is still divided equally');assert.equal(context.HopeRainModel.getStorage().dailyUse,900);assert.equal(context.__rainApi.getPaused(),true);
share.apply(rainLink);assert.deepEqual(plain(context.HopeRainUI.getSettings()),rainSettings,'new rain fields survive capture, encode, decode and apply after an older link');assert.equal(context.__rainApi.getPaused(),true);assert.equal(context.__rainApi.getProgress(),0);
// Each room power and lamp setting survive capture/encode/decode/apply. Applying
// a later link replaces all 15 powers, not just rooms which happen to be on.
const doorControl=context.hopeDoorControls,doorKeys=Object.keys(doorControl.getState()).filter(key=>key!=='entranceGate');assert.equal(doorKeys.length,40,'public room door inventory is still complete');
const doorStates=Object.fromEntries(doorKeys.map((key,i)=>[key,i%3===0]));doorStates['proposal-0']=true;
const light=share.capture();light.simulation={type:'light',settings:{target:'B',layout:'design',boards:true,veranda:false,mode:'dark',lumens:1800,dimmer:.7,count:4,roomLights:Array.from({length:15},(_,i)=>i%2===0),doorStates}};
doorControl.setStates({entranceGate:true});share.apply(light);assert.equal(ids.get('hopeLightPanel').hidden,false);assert.equal(ids.get('hopeRainPanel').hidden,true);assert.equal(context.hopeVisualLight.get().mode,'dark');assert.equal(context.hopeVisualLight.get().brightness,.1);assert.deepEqual(plain(context.hopeVisualLight.get().roomLights.map(Boolean)),light.simulation.settings.roomLights);for(const key of ['layout','boards','veranda','lumens','dimmer','count'])assert.equal(context.hopeVisualLight.get().settings[key],light.simulation.settings[key]);
assert.equal(ids.get('hopeLightTarget').value,'B','initial hash can restore original target before quick controls load');assert.deepEqual(Object.fromEntries(doorKeys.map(key=>[key,doorControl.getState()[key]])),doorStates);assert.equal(doorControl.getState().entranceGate,true,'shared room state never changes gate');assert.deepEqual(plain(bridge.capture().eye),plain(light.view.eye),'shared camera restored after lighting and doors');
const lightLink=context.HopeShareViewMath.decode(context.HopeShareViewMath.encode(share.capture()));assert.deepEqual(plain(lightLink.simulation),plain(light.simulation));assert(!Object.hasOwn(lightLink.simulation.settings.doorStates,'entranceGate'));
// Prove the fallback dispatch changed the real closure target, not just select text.
context.hopeVisualLight.setPower(false,Array.from({length:15},(_,i)=>i));context.hopeVisualLight.setPower(true);assert.deepEqual(plain(context.hopeVisualLight.get().roomLights.map((v,i)=>v?i:null).filter(i=>i!==null)),[3,4,5,9],'original lighting target handler restored Block B');
context.hopeVisualLight.setSettings({lumens:400,dimmer:0,count:2});doorControl.setStates(Object.fromEntries(doorKeys.map(key=>[key,false])));share.apply(lightLink);assert.deepEqual(plain(context.hopeVisualLight.get().roomLights.map(Boolean)),light.simulation.settings.roomLights);for(const key of ['layout','boards','veranda','lumens','dimmer','count'])assert.equal(context.hopeVisualLight.get().settings[key],light.simulation.settings[key]);
assert.deepEqual(Object.fromEntries(doorKeys.map(key=>[key,doorControl.getState()[key]])),doorStates,'all real room doors restore from link');
for(const o of context.__audit.meshes.filter(o=>doorKeys.includes(o.hopeDoorKey)))assert.equal(o.hidden,o.v11DoorLeafState!==(doorStates[o.hopeDoorKey]?'open':'closed'),'actual leaf state follows shared room door '+o.hopeDoorKey);
const spill=context.__audit.meshes.find(o=>o.hopeDoorOpenKey==='proposal-0');assert(spill);context.__audit.state.proposed=true;assert.equal(context.__audit.canRender(spill),true,'restored open door exposes real light projection');doorControl.setStates({'proposal-0':false});assert.equal(context.__audit.canRender(spill),false);share.apply(lightLink);assert.equal(context.__audit.canRender(spill),true,'shared open state immediately restores aperture light');
// Load the real later quick-controls module and exercise its API path as well.
const baseQuery=El.prototype.querySelector;El.prototype.querySelector=function(q){if(this.id==='hopeLightQuickControls'&&['select','output'].includes(q))return this.children.find(e=>e.tagName===q.toUpperCase())||null;return baseQuery.call(this,q)};
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-light-quick-controls.js'),'utf8'),context);assert(context.hopeLightQuickControls);
context.hopeLightQuickControls.setTarget('A');context.hopeLightQuickControls.setDoors(false);share.apply(lightLink);assert.equal(context.hopeLightQuickControls.get().target,'B');assert.equal(ids.get('hopeLightQuickTarget').value,'B');assert.deepEqual(plain(share.capture().simulation),plain(lightLink.simulation),'later quick target/door API roundtrip');
const legacyLight={version:1,view:pose,simulation:{type:'light',settings:{mode:'normal',layout:'custom',lumens:1500,dimmer:1,count:2}}},priorDoors=plain(doorControl.getState());context.hopeLightQuickControls.setTarget('other');share.apply(legacyLight);assert.equal(context.hopeLightQuickControls.get().target,'other','legacy link without target preserves current selection');assert.deepEqual(plain(doorControl.getState()),priorDoors,'legacy link without room states preserves all doors');assert.deepEqual(plain(bridge.capture().eye),pose.eye);
console.log('PASS shared construction/solar/rain, room powers, 40 room-door states, target before/after quick-controls load, aperture lights, legacy links and gate exclusion');
// Photo selection and unsaved notes are not imported or overwritten by a view link.
context.__audit.openCompare();const photoPose=plain(bridge.capture()),saved=JSON.stringify(context.__audit.v15Store.exportObject().views);photoPose.eye=[35,4,32];photoPose.fovDeg=70;share.apply({version:1,view:photoPose});assert.equal(bridge.capture().photo,photoPose.photo);assert.deepEqual(plain(bridge.capture().eye),photoPose.eye);assert.equal(JSON.stringify(context.__audit.v15Store.exportObject().views),saved);context.__audit.closeCompare();
assert(share.link().startsWith('https://example.test/#hope='));
console.log('PASS real-scene share camera/layers/sections, paused simulations, exclusive handoff, photo view and saved-record preservation');
`)(require,__dirname,process);

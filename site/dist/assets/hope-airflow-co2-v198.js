/* Exact well-mixed single-zone CO2 balance for constant user assumptions. */
(function(root){'use strict';
const playbackSpeeds=[30,60,120,300,600,1200];
const limits={occupants:[0,47],generation:[0,.02],ach:[0,30],outdoor:[250,2000],initial:[250,20000],duration:[10,240]};
function normalize(input){const p={};for(const [key,[lo,hi]]of Object.entries(limits)){const v=Number(input[key]);if(!Number.isFinite(v))throw Error('Enter a finite '+key);p[key]=Math.max(lo,Math.min(hi,v));}p.occupants=Math.round(p.occupants);p.volume=Number(input.volume);if(!Number.isFinite(p.volume)||p.volume<=0)throw Error('Positive modelled volume required');return p;}
function evaluate(p,seconds){const t=Math.max(0,Number(seconds));if(!Number.isFinite(t))throw Error('Finite time required');const a=p.ach/3600,s=p.occupants*p.generation/1000/p.volume*1e6;if(a===0)return p.initial+s*t;const e=Math.exp(-a*t);return p.outdoor+(p.initial-p.outdoor)*e+s*(-Math.expm1(-a*t))/a;}
function concentration(input,seconds){return evaluate(normalize(input),seconds);}
function series(input){const p=normalize(input),n=120;return Array.from({length:n+1},(_,i)=>({minutes:p.duration*i/n,ppm:concentration(p,p.duration*60*i/n)}));}
// Illustrative effective ACH, not a prediction of window aerodynamics. Cross-flow
// boosts the assumed exchange only when both opposing sides are open.
const weatherFactors={calm:.65,typical:1,breezy:1.4};
const allWindows=[true,true,true,true], closedDoors=[false,false];
const scenarios=[
 {id:'closed',label:'Closed',color:'#a15b50',windows:[false,false,false,false]},
 {id:'one',label:'One window',color:'#a68020',windows:[true,false,false,false]},
 {id:'same',label:'Two windows, same side',color:'#3b83a6',windows:[true,true,false,false]},
 {id:'cross',label:'Two windows, opposite sides',color:'#26846a',windows:[true,false,true,false]},
 {id:'four',label:'Four windows',color:'#1d567c',windows:allWindows},
 {id:'door-one',label:'Four windows + one door',color:'#a44a85',windows:allWindows,doors:[true,false]},
 {id:'door-both',label:'Four windows + both doors',color:'#53367f',windows:allWindows,doors:[true,true]}
];
function openingACH(windows,doors,weather='typical',wind='across'){if(!Array.isArray(windows)||windows.length!==4||!Array.isArray(doors)||doors.length!==2)throw Error('Four windows and two doors required');const n=windows.filter(Boolean).length,d=doors.filter(Boolean).length,cross=((windows.slice(0,2).some(Boolean)||!!doors[0])&&(windows.slice(2).some(Boolean)||!!doors[1]));const factor=weatherFactors[weather]??weatherFactors.typical,angle=wind==='along'?.7:1;return Math.min(30,.5+(1.9*n+(cross?1.5:0)+2.3*d+(cross&&d?1:0))*factor*angle);}
function compare(input,weather='typical',wind='across'){const base=normalize({...input,duration:45});return scenarios.map(s=>{const p={...base,ach:openingACH(s.windows,s.doors??closedDoors,weather,wind)},points=series(p);return {id:s.id,label:s.label,color:s.color,ach:p.ach,ppm45:points.at(-1).ppm,curve:points};});}
// Inverse of the source-free, well-mixed balance. This is a two-point decay
// estimate, not an occupied-room fit or an independent ventilation measurement.
function decayACH({start,end,outdoor,minutes}){
 for(const [key,value]of Object.entries({start,end,outdoor,minutes}))if(typeof value!=='number'||!Number.isFinite(value))throw Error('Enter finite '+key+' readings');
 if(minutes<=0||minutes>240)throw Error('Use a decay interval greater than 0 and no more than 240 minutes');
 if(outdoor<250||outdoor>2000||start>20000||end>20000||end<=outdoor||start<=end)throw Error('Readings must fall from start to end and remain above outdoor CO₂');
 const ach=60/minutes*Math.log((start-outdoor)/(end-outdoor));
 if(!Number.isFinite(ach)||ach<=0||ach>30)throw Error('Decay estimate is outside the supported 0–30 ACH range');
 return ach;
}
const lessonDuration = 45;
const lessonFields = ['windows','doors','occupants','generation','activity','weather','wind'];
function validLessonChanges(changes) {
 if (!changes || typeof changes !== 'object' || Array.isArray(changes)) return false;
 const keys = Object.keys(changes);
 if (!keys.length || !keys.every(k => lessonFields.includes(k))) return false;
 for (const [key,length] of [['windows',4],['doors',2]]) {
  if (key in changes && (!Array.isArray(changes[key]) || changes[key].length !== length || !changes[key].every(v => typeof v === 'boolean'))) return false;
 }
 return (!('occupants' in changes) || (Number.isInteger(changes.occupants) && changes.occupants >= 0 && changes.occupants <= 47)) &&
        (!('generation' in changes) || (Number.isFinite(changes.generation) && changes.generation >= 0 && changes.generation <= .02)) &&
        (!('weather' in changes) || ['calm','typical','breezy'].includes(changes.weather)) &&
        (!('wind' in changes) || ['along','across'].includes(changes.wind)) &&
        (!('activity' in changes) || ['class','sport','custom'].includes(changes.activity));
}
function normalizeLesson(payload) {
 const s = payload?.settings, events = payload?.events, minute = payload?.minute;
 if (payload?.version !== 1 || s?.version !== 1 || s.ventMode !== 'openings' || s.duration !== lessonDuration || s.ach !== .5 ||
     !Number.isFinite(minute) || minute < 0 || minute > lessonDuration || !Array.isArray(events) || events.length > 120) return null;
 const inputs = {};
 for (const [key,[lo,hi]] of Object.entries(limits)) {
  if (!Number.isFinite(s[key]) || s[key] < lo || s[key] > hi) return null;
  inputs[key] = s[key];
 }
 if (!Number.isInteger(s.room) || s.room < 0 || s.room > 8 || !Number.isInteger(s.occupants) ||
     !['class','sport','custom'].includes(s.activity) || !['calm','typical','breezy'].includes(s.weather) ||
     !['across','along'].includes(s.wind) || !['forward','reverse'].includes(s.direction) ||
     !playbackSpeeds.includes(s.speed) || typeof s.particles !== 'boolean' || typeof s.cutaway !== 'boolean') return null;
 const isClosed = (arr,n) => Array.isArray(arr) && arr.length === n && arr.every(v => v === false);
 if (!isClosed(s.windows,4) || !isClosed(s.doors,2)) return null;
 const edits = [];
 for (const e of events) {
  if (!e || !Number.isFinite(e.minute) || e.minute < 0 || e.minute > lessonDuration ||
      (edits.length && e.minute <= edits.at(-1).minute) || !validLessonChanges(e.changes)) return null;
  const changes = {};
  for (const key of Object.keys(e.changes)) changes[key] = Array.isArray(e.changes[key]) ? [...e.changes[key]] : e.changes[key];
  edits.push({minute:e.minute,changes});
 }
 const settings = {version:1,...inputs,room:s.room,activity:s.activity,ventMode:s.ventMode,windows:[...s.windows],doors:[...s.doors],
  weather:s.weather,wind:s.wind,direction:s.direction,speed:s.speed,particles:s.particles,cutaway:s.cutaway};
 return {version:1,settings,events:edits,minute};
}

root.HopeCO2Math={normalizeLesson,normalize,concentration,series,openingACH,compare,scenarios,weatherFactors,decayACH,playbackSpeeds};
if(!root.document||!root.hopeAirflowScene)return;
const doc=root.document,scene=root.hopeAirflowScene,el=id=>doc.getElementById(id);let params=null,curve=[],timeline=[],time=0,horizonMinutes=120,playing=false,raf=0,last=null,accum=0,visualSeconds=0,speed=60,opened=false,lastOccupiedCount=47,acceptedActivity='class';const openingsByRoom=new Map();let comparison=[],activeCalibration=null;const calibrationRecords=new Map();let calibrationStorage=true;const calibrationKey='hope.airflow.decay.v1';const currentWeather=()=>el('hopeAirWeather').value||'typical',currentWind=()=>el('hopeAirWind').value||'across';
function openingsForRoom(key){
 if(!openingsByRoom.has(key))openingsByRoom.set(key,{windows:[false,false,false,false],doors:[false,false]});
 return openingsByRoom.get(key);
}
const currentOpenings=()=>openingsForRoom(el('hopeAirRoom').value);
const style=doc.createElement('style');style.textContent=`#hopeAirPanel header::before{content:"";position:absolute;left:-14px;right:-14px;top:-16px;bottom:0;background:#f9fcf8;z-index:-1}#hopeAirPanel header{position:sticky;top:0;z-index:2;background:#f9fcf8;padding:5px 0}#hopeAirPanel{position:fixed;z-index:127;right:14px;top:70px;width:min(355px,calc(100vw - 24px));max-height:calc(100dvh - 84px);overflow:auto;overscroll-behavior:contain;scroll-padding-top:70px;padding:14px;background:#f9fcf8;border:1px solid #acc8bc;border-radius:14px;color:#173a32;box-sizing:border-box;box-shadow:0 8px 35px #0004;font:12px/1.4 system-ui}#hopeAirPanel[hidden]{display:none!important}#hopeAirPanel h2{font-size:15px;margin:0}#hopeAirPanel header,#hopeAirPanel .airRow{display:flex;justify-content:space-between;align-items:center;gap:7px;margin:0 0 8px}#hopeAirPanel button,#hopeAirPanel select,#hopeAirPanel input[type=number]{min-height:36px;border:1px solid #a8beb1;border-radius:7px;background:white;color:#174c3d;font:12px system-ui;padding:5px;box-sizing:border-box}#hopeAirPanel input[type=number]{width:83px}#hopeAirPanel .airActivityQuick{display:block;margin:8px 0;padding:9px;background:#eaf4ef;border:1px solid #c8ded1;border-radius:10px}#hopeAirPanel .airActivityButtons{display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px}#hopeAirPanel .airActivityButtons button{min-height:44px}#hopeAirPanel .airActivityButtons button[aria-pressed=true]{background:#17614b;color:#fff;border-color:#17614b}#hopeAirPanel #hopeAirActivityStatus{margin:6px 0 0;font-size:11px;color:#47665a}#hopeAirPanel p{font-size:11px;margin:7px 0}#hopeAirPanel input[type=range]{width:100%;accent-color:#17614b}#hopeAirPanel canvas{width:100%;height:auto;background:white;border-radius:6px}#hopeAirPanel button:focus-visible,#hopeAirPanel input:focus-visible,#hopeAirPanel select:focus-visible{outline:3px solid #d2aa61}#hopeAirStart{width:100%;min-height:40px;font-size:12px;text-align:left}#hopeAirPanel output{font-weight:650;font-size:18px}#hopeAirError{color:#963c27}#hopeAirPanel #hopeAirClose{min-width:40px;flex-shrink:0;font-size:18px}#hopeAirPanel .openingGrid{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin:6px 0}#hopeAirPanel .openingGrid button[aria-pressed=true]{background:#17614b;color:white;border-color:#17614b}#hopeAirPanel .openingCaption{font-weight:600}#hopeAirPanel .airPresets{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin:10px 0}#hopeAirPanel .airPresets button[aria-pressed=true]{background:#e2efe8;border-color:#397b61;color:#205d45}#hopeAirPanel .airCalibration{border:1px solid #d5e4da;border-radius:10px;padding:9px;margin:9px 0;background:#fff}#hopeAirPanel .airCalibration summary{font-weight:600;cursor:pointer}#hopeAirPanel input[type=date]{min-height:36px;max-width:145px;border:1px solid #a8beb1;border-radius:7px;padding:5px;background:white;color:#174c3d}#hopeAirPanel #hopeAirSource{color:#47665a;font-size:11px;margin:5px 0 10px}#hopeAirPanel .airCompare{margin:12px 0;padding:10px;border:1px solid #d5e4da;border-radius:12px;background:#fff}#hopeAirPanel .airCompare h3{font-size:13px;margin:0 0 6px}#hopeAirPanel .airCompare table{width:100%;border-collapse:collapse;font-size:11px}#hopeAirPanel .airCompare th,#hopeAirPanel .airCompare td{padding:5px 2px;text-align:right;border-bottom:1px solid #edf1eb}#hopeAirPanel .airCompare th:first-child,#hopeAirPanel .airCompare td:first-child{text-align:left}#hopeAirPanel .airCompareDot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px}#hopeAirPanel .airFlowCard{margin:12px 0;padding:13px 14px;border:1px solid #cce4e2;border-radius:12px;background:linear-gradient(135deg,#eff8f7,#fbfbf7);box-shadow:0 3px 12px #174c3d05}#hopeAirPanel .airFlowHeading{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:5px}#hopeAirPanel .airFlowHeading strong{font-size:13px;color:#1c6873}#hopeAirPanel .airOpeningCount{flex-shrink:0;border:1px solid #cce3de;border-radius:999px;padding:3px 7px;background:#fff;color:#52776e;font-size:10px;font-weight:650}#hopeAirPanel #hopeAirPattern{margin:0;color:#4f6d68;font-size:11px;line-height:1.5}#hopeAirPanel .airFlowLegend{display:flex;flex-wrap:wrap;gap:7px 17px;border-top:1px solid #dce9e3;margin-top:10px;padding-top:9px;color:#4e6863;font-size:10px;font-weight:600}#hopeAirPanel .airFlowLegend span{display:inline-flex;align-items:center;gap:6px}#hopeAirPanel .airFlowLegend i{font-style:normal;font-size:19px;line-height:12px;font-weight:800}#hopeAirPanel .airFlowLegend .airIncoming{color:#32aabe}#hopeAirPanel .airFlowLegend .airOutgoing{color:#e7a35e}@media(max-width:700px){#hopeAirPanel button,#hopeAirPanel select,#hopeAirPanel input[type=number]{min-height:44px}#hopeAirPanel input[type=date]{min-height:44px}#hopeAirPanel #hopeAirClose{min-width:44px}#hopeAirPanel{top:auto;bottom:8px;max-height:70dvh}}`;style.textContent += `#hopeAirPanel #hopeAirLessonCard{display:block;background:linear-gradient(135deg,#edf8f4,#fcfdf8);border:1px solid #bfdcd2;border-radius:12px;padding:10px 12px;margin:8px 0;color:#214d45}
/* Both inset edges on the site-wide toolbar otherwise stretch it over the room. */
@media(min-width:901px){
 body:has(#hopeAirPanel:not([hidden])) #hopeSimSceneCaption{top:auto!important;bottom:84px!important;height:fit-content!important;min-height:0!important}
}
#hopeAirPanel.airLessonActive .simMetric{display:none!important}
body:has(#hopeAirPanel:not([hidden])) #label-layer{visibility:hidden}
#hopeAirLessonCard .airLessonTop,#hopeAirLessonCard .airLessonPhase{display:flex;justify-content:space-between;align-items:center;gap:8px}
#hopeAirLessonCard .airLessonViews{display:flex;gap:6px;margin:6px 0}#hopeAirLessonCard .airLessonViews button{flex:1;min-height:34px;padding:4px 6px}
#hopeAirLessonCard .airLessonTop strong{font-size:16px}
#hopeAirPanel #hopeAirLessonStart{background:#176852;color:white;padding:7px 12px;border:0;font-weight:650}
#hopeAirPanel #hopeAirLessonStart[hidden],#hopeAirPanel #hopeAirLessonRun[hidden],#hopeAirPanel #hopeAirLessonIntro[hidden]{display:none!important}
#hopeAirPanel .airLessonPhase{margin:6px 0;color:#396d60;font-size:12px}#hopeAirPanel #hopeAirLessonClock{font-variant-numeric:tabular-nums;white-space:nowrap}
#hopeAirPanel .airLessonMetrics{display:flex;flex-wrap:wrap;gap:4px 15px;font-variant-numeric:tabular-nums;margin:5px 0}
#hopeAirPanel .airLessonMetrics span{color:#126f71;font-size:12px}#hopeAirPanel .airLessonMetrics span+span{color:#986027}
#hopeAirPanel #hopeAirLessonDetails{margin:4px 0;border:0;padding:0;background:transparent}#hopeAirPanel #hopeAirLessonDetails summary{padding:4px 0;font-size:12px;cursor:pointer}#hopeAirPanel .airLessonMetrics b{font-size:17px}#hopeAirPanel #hopeAirLessonCard canvas{display:block;width:100%;height:auto;background:#fff}
#hopeAirPanel #hopeAirLessonSeek{min-height:26px;margin:0}#hopeAirPanel #hopeAirLessonLeave{background:transparent;padding:4px 8px}
#hopeAirPanel.airLessonActive .airCompare,#hopeAirPanel.airLessonActive #hopeAirPlaybackNote{display:none}
`;doc.head.appendChild(style);
const entry=doc.createElement('div');entry.className='constructionEntry';entry.innerHTML='<button id="hopeAirStart" aria-expanded="false">Airflow & CO₂ →</button>';el('hopeSunPanel').appendChild(entry);
const panel=doc.createElement('section');panel.id='hopeAirPanel';panel.hidden=true;panel.setAttribute('aria-label','Airflow and CO2');
const field=(id,label,value,min,max,step)=>`<label class="airRow">${label}<input id="${id}" type="number" value="${value}" min="${min}" max="${max}" step="${step}"></label>`;
panel.innerHTML=`<header><h2>Airflow & CO₂</h2><button id="hopeAirClose" aria-label="Close airflow simulation">×</button></header><section id="hopeAirLessonCard" class="simMobileQuick" aria-label="Guided ventilation lesson">
<div class="airLessonTop"><strong>45-minute lesson</strong><button type="button" id="hopeAirLessonStart">Start lesson</button></div>
<p id="hopeAirLessonIntro">See how opening windows changes classroom CO₂ during a lesson.</p>
<div id="hopeAirLessonRun" hidden><div class="airLessonPhase"><b id="hopeAirLessonPhase"></b><span id="hopeAirLessonClock"></span></div>
<div class="airLessonViews" role="group" aria-label="Classroom camera"><button type="button" id="hopeAirDeskView">Desk-height view</button><button type="button" id="hopeAirOverheadView">Overhead view</button></div>
<div class="airLessonMetrics"><span>Your lesson <b id="hopeAirLessonNow"></b> ppm</span><span>Closed room <b id="hopeAirLessonClosed"></b> ppm</span></div>
<details id="hopeAirLessonDetails" open><summary>CO₂ comparison chart</summary><canvas id="hopeAirLessonChart" width="640" height="224" aria-label="CO₂ in ppm over 45 minutes. Teal line shows the lesson. Dashed amber line shows all openings closed. Shading shows calm to breezy assumptions."></canvas><p id="hopeAirLessonWeather"></p></details>
<input id="hopeAirLessonSeek" type="range" min="0" max="45" step="0.1" value="0" aria-label="Lesson time in minutes">
<p id="hopeAirLessonCue"></p><button type="button" id="hopeAirLessonLeave">Free exploration</button></div></section><div class="airRow"><button id="hopeAirPlay">▶ Play</button><button id="hopeAirReset">Restart timeline</button><select id="hopeAirSpeed" aria-label="CO2 playback speed"><option value="30">0.5 min/s</option><option value="60" selected>1 min/s</option><option value="120">2 min/s</option><option value="300">5 min/s</option><option value="600">10 min/s</option><option value="1200">20 min/s</option></select></div><div class="simMobileQuick airActivityQuick" role="group" aria-label="Change people and activity now"><div class="airActivityButtons"><button type="button" id="hopeAirClass" aria-pressed="true">Class</button><button type="button" id="hopeAirEmpty" aria-pressed="false">Empty</button><button type="button" id="hopeAirSport" aria-pressed="false">Sport</button></div><p id="hopeAirActivityStatus" role="status" aria-live="polite">47 people · normal class</p></div><label class="airRow">Room<select id="hopeAirRoom"><option value="0">CL01</option><option value="1">CL02</option><option value="2">CL03</option></select></label><p id="hopeAirVolume"></p>${field('hopeAirOccupants','Occupants (incl. teacher)',47,0,47,1)}<label class="airRow">Activity<select id="hopeAirActivity"><option value="class">Normal class</option><option value="sport">Sport / active</option><option value="custom">Custom generation</option></select></label><p class="airInputResetNote">People, activity, windows, doors and weather change from the current moment, keeping CO₂ and history. Room, initial conditions and manual ACH edits restart the timeline.</p><label class="airRow">Weather<select id="hopeAirWeather"><option value="calm">Calm air</option><option value="typical" selected>Light breeze · baseline</option><option value="breezy">Breezy</option></select></label><label class="airRow">Wind path<select id="hopeAirWind"><option value="across" selected>Across the room</option><option value="along">Along the façades</option></select></label><div class="airPresets" role="group" aria-label="Opening scenarios">${scenarios.map(s=>`<button type="button" id="hopeAirPreset_${s.id}" aria-pressed="false">${s.label}</button>`).join('')}</div><div class="openingCaption">Rear windows</div><div class="openingGrid"><button type="button" id="hopeAirWindow0" aria-pressed="false">Window 1 · closed</button><button type="button" id="hopeAirWindow1" aria-pressed="false">Window 2 · closed</button></div><div class="openingCaption">Courtyard windows</div><div class="openingGrid"><button type="button" id="hopeAirWindow2" aria-pressed="false">Window 3 · closed</button><button type="button" id="hopeAirWindow3" aria-pressed="false">Window 4 · closed</button></div><div class="openingCaption">Doors</div><div class="openingGrid"><button type="button" id="hopeAirDoor0" aria-pressed="false">Rear · closed</button><button type="button" id="hopeAirDoor1" aria-pressed="false">Courtyard · closed</button><button type="button" id="hopeAirOpenAll">Open all windows</button><button type="button" id="hopeAirCloseAll">Close all windows</button></div><p>Tap a window or door in the 3D classroom, or use the controls above. Green outlines show open apertures. Faint traces show the permanent vents. Open windows and doors add stronger paths through the room. Sash swings and existing openings are approximate.</p><div class="airFlowCard"><div class="airFlowHeading"><strong id="hopeAirMode">Explore the airflow</strong><span class="airOpeningCount" id="hopeAirOpeningCount">0 open</span></div><p id="hopeAirPattern" role="status" aria-live="polite"></p><div class="airFlowLegend" aria-label="Airflow colour legend"><span><i class="airIncoming" aria-hidden="true">→</i> Incoming air</span><span><i class="airOutgoing" aria-hidden="true">→</i> Outgoing air</span></div></div><details><summary>Advanced settings</summary><label class="airRow">Ventilation<select id="hopeAirVentMode"><option value="openings">Illustrative openings</option><option value="manual">Manual ACH</option></select></label>${field('hopeAirACH','Air changes / hour',.5,0,30,.1)}<details class="airCalibration"><summary>Estimate ACH from CO₂ readings</summary><p>After everyone leaves, keep the same windows and doors open throughout. Record two falling CO₂ readings and the outdoor CO₂. Use a sensor in a representative, well-mixed room position. Do not add CO₂.</p>${field('hopeAirDecayStart','Start reading · ppm',1200,250,20000,1)}${field('hopeAirDecayEnd','End reading · ppm',800,250,20000,1)}${field('hopeAirDecayOutdoor','Outdoor reading · ppm',420,250,2000,1)}${field('hopeAirDecayMinutes','Time between readings · min',20,.1,240,.1)}<label class="airRow">Reading date<input id="hopeAirDecayDate" type="date" aria-label="CO₂ reading date"></label><button id="hopeAirDecayApply" type="button">Apply decay estimate</button><p id="hopeAirDecayStatus" role="status"></p><p>A two-point estimate assumes no people or other CO₂ sources, constant outdoor concentration and steady conditions. Sensor error, poor mixing and air from other rooms can distort it. It applies to this room and opening arrangement only. Applying it starts a new timeline. Readings stay on this device and are excluded from shared links. Shared views include the entered ACH only.</p></details>${field('hopeAirGeneration','CO₂ L/s/person · assumed',.00118,0,.02,.00001)}<details><summary>More inputs</summary>${field('hopeAirOutdoor','Outdoor CO₂ · ppm',420,250,2000,10)}${field('hopeAirInitial','Initial CO₂ · ppm',420,250,20000,10)}${field('hopeAirDuration','Initial chart span · minutes',120,10,240,10)}<p>Play continues until Pause and extends the chart automatically. Editing these inputs starts a new timeline. People, activity, windows and weather keep the current CO₂ and history.</p></details></details><section class="airCompare" aria-label="Compare ventilation scenarios"><h3>Compare openings over 45 minutes</h3><p>Uses the current room, people and activity throughout. All doors closed; each curve starts from the initial CO₂ setting. This comparison does not replay earlier changes.</p><canvas id="hopeAirCompareChart" width="640" height="245" aria-label="Calculated CO₂ curves over 45 minutes. Numerical results below."></canvas><table><thead><tr><th scope="col">Openings</th><th scope="col">ACH</th><th scope="col">ppm at 45 min</th></tr></thead><tbody id="hopeAirCompareRows"></tbody></table><p id="hopeAirCompareNote"></p></section><p id="hopeAirSource" role="status"></p><p id="hopeAirFlow"></p><div class="airRow"><output id="hopeAirPPM"></output><span id="hopeAirTime"></span></div><canvas id="hopeAirChart" width="640" height="245" aria-label="Calculated CO2 versus time in minutes"></canvas><p id="hopeAirPlaybackNote">Up to 20 min/s · continuous playback. Air traces move independently of playback speed.</p><button id="hopeAirExtend" type="button">Extend chart +45 min</button><label for="hopeAirProgress">Elapsed time (past values keep earlier people and openings)</label><input id="hopeAirProgress" type="range" min="0" max="120" step=".5" value="0"><label class="airRow">Schematic flow<select id="hopeAirDirection"><option value="forward">Rear → courtyard</option><option value="reverse">Courtyard → rear</option></select></label><label class="airRow">Particles<input id="hopeAirParticles" type="checkbox" checked></label><label class="airRow">Cutaway<input id="hopeAirCutaway" type="checkbox" checked></label><p id="hopeAirError" role="status" hidden></p><details><summary>Method & limits</summary><p>Each timeline segment assumes a well-mixed room with constant inputs. Gross model volume uses the modelled floor and roof; framing is not deducted. Existing room dimensions and roof profiles are approximate and not surveyed.</p><p>dC/dt = 10⁶ G/V + (Q/V)(Cout − C). G = people × L/s/person ÷ 1000; Q = ACH × V ÷ 3600, in m³/s. Exact exponential solution; linear rise at zero ACH.</p><p>ACH and generation are assumptions, not measurements. In openings mode the assumed ACH is 0.5 for combined background leakage and passive window and door ventilation blocks, plus 1.9 per window and 2.3 per door, with a 1.5 cross-flow allowance when an opening on each side is open and another 1.0 if a door is also open. Actual flow depends on wind, opening size and other conditions. Activity presets use 0.00118 L/s/person for normal class and 0.003 for sport; both are illustrative and may not represent the children. In manual mode enter ACH directly. Particles illustrate possible exchange through permanent vents and selected openings. The two-height interior strands show room-volume mixing schematically, not measured velocities. Same-side openings can produce local mixing or unsteady exchange; neither turbulence nor its direction is guaranteed. Opposite-side openings can create cross-flow, depending on wind and temperature. Weather multiplies the opening contribution by 0.65 (calm), 1.0 (light breeze) or 1.4 (breezy). Wind along the façades multiplies it by another 0.7. These illustrative sensitivity factors leave the 0.5 background exchange unchanged. Neither weather nor wind is live or measured. The rear/courtyard direction selector reverses the schematic stream; reversing wind alone does not change the assumed exchange rate. Comparison curves always use openings mode with both doors closed, including when the main calculation uses manual ACH. Changing people, activity, generation, an opening or weather keeps the elapsed time and CO₂ concentration; the revised inputs apply from that point forward. Empty removes the occupants, allowing CO₂ to decay towards outdoor levels when ventilation is above zero. Class and Sport restore the last occupied count. Editing from an earlier elapsed time replaces the later part of the timeline. Room, initial conditions, manual ACH and calibration changes restart the timeline. No rooflight is treated as open. Particle speed is illustrative and independent of the accelerated CO₂ clock and calculated flow. No CFD, comfort, health or compliance result.</p></details>`;doc.body.appendChild(panel);
function validCalibration(record){
 if(!record||typeof record!=='object'||!Number.isInteger(record.room)||record.room<0||record.room>8||!/^\d{4}-\d{2}-\d{2}$/.test(record.date))return false;
 const dateValue=new Date(record.date+'T00:00:00Z');if(!Number.isFinite(dateValue.getTime())||dateValue.toISOString().slice(0,10)!==record.date)return false;
 if(!['calm','typical','breezy'].includes(record.weather)||!['across','along'].includes(record.wind))return false;
 if(!Array.isArray(record.windows)||record.windows.length!==4||!Array.isArray(record.doors)||record.doors.length!==2||![...record.windows,...record.doors].every(v=>typeof v==='boolean'))return false;
 try{return Math.abs(decayACH(record)-record.ach)<1e-7;}catch{return false;}
}
try{const saved=JSON.parse(root.localStorage?.getItem(calibrationKey)||'null');if(saved?.version===1&&Array.isArray(saved.records))for(const r of saved.records.slice(0,9))if(validCalibration(r))calibrationRecords.set(r.room,r);}catch{calibrationStorage=false;}
function saveCalibration(){try{root.localStorage?.setItem(calibrationKey,JSON.stringify({version:1,records:[...calibrationRecords.values()]}));}catch{calibrationStorage=false;}}
function canonicalCalibration(record){if(!validCalibration(record))throw Error('Invalid airflow reading record');return {room:record.room,date:record.date,weather:record.weather,wind:record.wind,windows:[...record.windows],doors:[...record.doors],start:record.start,end:record.end,outdoor:record.outdoor,minutes:record.minutes,ach:record.ach};}
function validateCalibrationObject(value){if(!value||typeof value!=='object'||value.format!=='hope-airflow-calibration'||value.version!==1||!Array.isArray(value.records)||value.records.length>9)throw Error('Unsupported airflow readings backup');const seen=new Set(),records=value.records.map(record=>{const clean=canonicalCalibration(record);if(seen.has(clean.room))throw Error('Duplicate airflow room record');seen.add(clean.room);return clean;});return {format:'hope-airflow-calibration',version:1,records};}
function exportCalibrationObject(){return {format:'hope-airflow-calibration',version:1,records:[...calibrationRecords.values()].map(canonicalCalibration)};}
function importCalibrationJson(text,{replace=false}={}){if(typeof text!=='string'||text.length>30000)throw Error('Airflow readings backup is too large');const value=validateCalibrationObject(JSON.parse(text));if(replace)calibrationRecords.clear();for(const record of value.records)calibrationRecords.set(record.room,record);activeCalibration=null;saveCalibration();loadCalibrationFields();updateSource();return {records:calibrationRecords.size,storageAvailable:calibrationStorage};}

function loadCalibrationFields(){const r=calibrationRecords.get(Number(el('hopeAirRoom').value));if(r){for(const [key,id]of Object.entries({start:'hopeAirDecayStart',end:'hopeAirDecayEnd',outdoor:'hopeAirDecayOutdoor',minutes:'hopeAirDecayMinutes',date:'hopeAirDecayDate'}))el(id).value=String(r[key]);el('hopeAirDecayStatus').textContent='Saved readings for this room · '+r.date+' · '+r.ach.toFixed(2)+' ACH. Apply only if the current opening arrangement matches the test.';}else{el('hopeAirDecayDate').value=new Date().toISOString().slice(0,10);el('hopeAirDecayStatus').textContent='No readings applied for this room.';}}
function calibrationMatches(){const r=activeCalibration,o=currentOpenings();return r&&r.room===Number(el('hopeAirRoom').value)&&Math.abs(Number(el('hopeAirACH').value)-r.ach)<.0006&&Number(el('hopeAirOutdoor').value)===r.outdoor&&r.windows.every((v,i)=>v===o.windows[i])&&r.doors.every((v,i)=>v===o.doors[i])&&r.weather===currentWeather()&&r.wind===currentWind();}
function updateSource(){const manual=el('hopeAirVentMode').value==='manual';el('hopeAirSource').textContent=manual?(calibrationMatches()?'User readings · '+activeCalibration.date+' · two-point decay estimate; conditions may vary.':'User-entered ACH · no matching decay estimate applied to this setup.'):'Illustrative opening assumptions · no measured ventilation data applied.';}
function applyDecay(){try{const record={room:Number(el('hopeAirRoom').value),date:el('hopeAirDecayDate').value,weather:currentWeather(),wind:currentWind(),windows:[...currentOpenings().windows],doors:[...currentOpenings().doors]};for(const [key,id]of Object.entries({start:'hopeAirDecayStart',end:'hopeAirDecayEnd',outdoor:'hopeAirDecayOutdoor',minutes:'hopeAirDecayMinutes'})){if(el(id).value==='')throw Error('Complete all decay readings');record[key]=Number(el(id).value);}record.ach=decayACH(record);if(!validCalibration(record))throw Error('Enter a valid reading date');calibrationRecords.set(record.room,record);activeCalibration=record;saveCalibration();el('hopeAirVentMode').value='manual';el('hopeAirACH').value=String(record.ach.toFixed(3));el('hopeAirOutdoor').value=String(record.outdoor);updateOpenings();recalculate();el('hopeAirDecayStatus').textContent='Applied '+record.ach.toFixed(2)+' ACH · '+record.date+(calibrationStorage?' · saved on this device.':' · device storage unavailable; kept for this session.');}catch(e){el('hopeAirDecayStatus').textContent=e.message;}}
const mapping={occupants:'hopeAirOccupants',ach:'hopeAirACH',generation:'hopeAirGeneration',outdoor:'hopeAirOutdoor',initial:'hopeAirInitial',duration:'hopeAirDuration'};
let lesson = null;
let lessonSegments = [];
let displayedSegment = null;
let lessonPoints = [];
const copyOpenings = o => ({windows:[...o.windows],doors:[...o.doors]});
const closedOpenings = () => ({windows:[false,false,false,false],doors:[false,false]});
function segmentAt(segments, seconds) {
 let segment = segments[0];
 for (const next of segments) {
  if (next.start-seconds > 1e-8) break;
  segment = next;
 }
 return segment;
}
function getLessonReading(minute) {
 if (!lesson || !Number.isFinite(minute) || minute < 0 || minute > lessonDuration) return null;
 const t = minute * 60, segment = segmentAt(lessonSegments,t);
 const elapsed = t - segment.start;
 return Object.fromEntries(['ppm','closed','calm','breezy'].map(key => [key, evaluate(segment.models[key], elapsed)]));
}
// Each variant follows the same occupancy, emission history and initial value.
// A change is integrated at its exact simulation time, even at high playback speeds.
function rebuildLesson() {
 const settings = lesson.settings;
 let state = {...settings,...closedOpenings()}, manualOpenings = false;
 const boundaries = new Set([0,15,30,...lesson.events.map(event => event.minute)]);
 const volume = scene.data().rooms[settings.room].volume;
 const segments = [];
 for (const minute of [...boundaries].sort((a,b) => a-b)) {
  state = {...state};
  if (!manualOpenings && (minute === 15 || minute === 30)) state.windows = [true,false,minute === 30,false];
  const event = lesson.events.find(e => e.minute === minute);
  if (event) {
   Object.assign(state,event.changes);
   if ('windows' in event.changes || 'doors' in event.changes) manualOpenings = true;
  }
  const start = minute*60, prev = segments.at(-1), models = {};
  for (const key of ['ppm','closed','calm','breezy']) {
   const weather = key === 'calm' || key === 'breezy' ? key : state.weather;
   const ach = key === 'closed' ? openingACH([false,false,false,false],[false,false]) : openingACH(state.windows,state.doors,weather,state.wind);
   const initial = prev ? evaluate(prev.models[key],start-prev.start) : settings.initial;
   models[key] = {occupants:state.occupants,generation:state.generation,volume,ach,initial,outdoor:settings.outdoor,duration:lessonDuration};
  }
  segments.push({start,state,models,manualOpenings});
 }
 lessonSegments = segments;
 timeline = segments.map(s => ({start:s.start,params:s.models.ppm}));
 horizonMinutes = lessonDuration;
 updateCurve();
 lessonPoints = curve.map(({minutes}) => ({minutes,...getLessonReading(minutes)}));
 displayedSegment = null;
 syncLessonState();
}
function syncLessonState() {
 const segment = segmentAt(lessonSegments,time);
 if (segment === displayedSegment) return;
 displayedSegment = segment;
 const s = segment.state;
 params = segment.models.ppm;
 openingsByRoom.set(String(lesson.settings.room),copyOpenings(s));
 el('hopeAirWeather').value = s.weather;
 el('hopeAirWind').value = s.wind;
 el('hopeAirOccupants').value = String(s.occupants);
 el('hopeAirActivity').value = s.activity;
 acceptedActivity = s.activity;
 updateActivity();
 el('hopeAirGeneration').value = String(s.generation);
 updateOpenings();
 updateComparison();
}
function recordLessonChange(openingEdit) {
 try {
  const next = read(false), previous = displayedSegment.state;
  const changes = {}, openings = currentOpenings();
  if (openingEdit) Object.assign(changes,copyOpenings(openings));
  const values = {activity:el('hopeAirActivity').value,occupants:next.occupants,generation:next.generation,weather:currentWeather(),wind:currentWind()};
  for (const [key,value] of Object.entries(values)) if (value !== previous[key]) changes[key] = value;
  if (!Object.keys(changes).length) return true;
  const minute = time/60;
  const retained = lesson.events.filter(e => e.minute < minute);
  if (retained.length >= 120) throw Error('This lesson has reached 120 edits. Replay it or start a new lesson.');
  const old = lesson.events.find(e => e.minute === minute);
  retained.push({minute,changes:{...old?.changes,...changes}});
  lesson.events = retained;
  rebuildLesson();
  error();
  draw();
  return true;
 } catch (e) {
  displayedSegment = null;
  syncLessonState();
  error(e.message);
  return false;
 }
}
function setLessonVisibility(active) {
 panel.classList.toggle('airLessonActive',active);
 const card = el('hopeAirLessonCard'), playback = el('hopeAirPlay').parentElement;
 if (active) {
  card.before(playback);
  el('hopeAirLessonDetails').open = !root.matchMedia?.('(max-width:700px), (max-width:1000px) and (max-height:500px) and (pointer:coarse)')?.matches;
 } else if (playback.previousElementSibling !== card) playback.before(card);
 el('hopeAirLessonStart').hidden = active;
 el('hopeAirLessonRun').hidden = !active;
 el('hopeAirLessonIntro').hidden = active;
 el('hopeAirExtend').hidden = active;
}
function clearLesson() {
 lesson = null;
 lessonSegments = []; lessonPoints = []; displayedSegment = null;
 setLessonVisibility(false);
}
function beginLesson(settings,events,minute) {
 pause();
 activeCalibration = null;
 lesson = {version:1,settings,events};
 time = minute*60; visualSeconds = 0;
 setLessonVisibility(true);
 rebuildLesson();
 error(); draw();
 if (time >= lessonDuration*60) el('hopeAirPlay').textContent = 'Replay';
}
function startLesson({play=true,room,view}={}) {
 try {
  if (view !== undefined && view !== 'desk' && view !== 'classroom') return false;
  if (room !== undefined && (!Number.isInteger(room) || !scene.data().rooms[room])) return false;
  if (!opened) open();
  if (!opened || !params) return false;
  const settings = {...getSettings(),...closedOpenings(),ventMode:'openings',duration:lessonDuration,ach:.5};
  if (room !== undefined && room !== settings.room) {
   settings.room = room;
   el('hopeAirRoom').value = String(room);
   scene.selectRoom(room);
   loadCalibrationFields();
  }
  el('hopeAirVentMode').value = 'openings';
  beginLesson(settings,[],0);
  if (view) setLessonView(view);
  if (play) playTimeline();
  return true;
 } catch (e) {error(e.message);return false;}
}
function rewindLesson() {
 pause();
 time = 0; visualSeconds = 0;
 syncLessonState(); draw();
}
function getLesson() {
 if (!lesson) return null;
 const settings = {...lesson.settings,speed,particles:el('hopeAirParticles').checked,cutaway:el('hopeAirCutaway').checked,direction:el('hopeAirDirection').value||'forward'};
 return JSON.parse(JSON.stringify({...lesson,settings,minute:time/60}));
}
function applyLesson(payload) {
 const clean = normalizeLesson(payload);
 if (!clean || !applySettings(clean.settings)) return false;
 beginLesson(clean.settings,clean.events,clean.minute);
 return true;
}
function drawLesson() {
 const minute = time/60, reading = getLessonReading(minute);
 const finished = minute >= lessonDuration;
 const phase = displayedSegment.manualOpenings ? 'Your opening settings' : minute < 15 ? 'Permanent vents' : minute < 30 ? 'One rear window' : 'Opposite windows';
 el('hopeAirLessonPhase').textContent = finished ? 'Lesson complete' : phase;
 el('hopeAirLessonNow').textContent = Math.round(reading.ppm).toLocaleString('en');
 el('hopeAirLessonClosed').textContent = Math.round(reading.closed).toLocaleString('en');
 el('hopeAirLessonCue').textContent = displayedSegment.manualOpenings ? 'Manual openings from this point.' :
   minute < 15 ? 'Rear window opens at 15 min.' : minute < 30 ? 'Opposite window opens at 30 min.' : 'Air can pass between both façades.';
 el('hopeAirLessonSeek').value = String(minute);
 el('hopeAirLessonClock').textContent = minute.toFixed(1)+' / 45 min';
 const end = lessonPoints.at(-1);
 const low = Math.round(Math.min(end.calm,end.breezy)), high = Math.round(Math.max(end.calm,end.breezy));
 el('hopeAirLessonWeather').textContent = 'Calm to breezy at 45 min · '+low.toLocaleString('en')+'–'+high.toLocaleString('en')+' ppm (modelled).';
 if (!el('hopeAirLessonDetails').open) return;
 const ctx = el('hopeAirLessonChart').getContext('2d');
 if (!ctx) return;
 const width=640,height=224,left=55,right=20,top=16,bottom=35;
 const allValues = lessonPoints.flatMap(p => [p.closed,p.breezy,p.calm,p.ppm]);
 const min=Math.floor(Math.min(...allValues)/100)*100;
 const max=Math.max(min+200,Math.ceil(Math.max(...allValues)/100)*100);
 const x = m => left+(width-left-right)*m/lessonDuration, y = v => top+(height-top-bottom)*(max-v)/(max-min);
 ctx.clearRect(0,0,width,height);
 ctx.font='19px system-ui'; ctx.textAlign='right';ctx.lineWidth=1;ctx.setLineDash([]);
 for(let i=0;i<=2;i++){
  const v=min+(max-min)*i/2;
  ctx.fillStyle='#52706c';ctx.fillText(Math.round(v),left-7,y(v)+5);
  ctx.strokeStyle='#d5e4e1';ctx.beginPath();ctx.moveTo(left,y(v));ctx.lineTo(width-right,y(v));ctx.stroke();
 }
 ctx.textAlign='center';
 for(const m of [0,15,30,45]) {
  ctx.fillText(String(m),x(m),height-8);
  if(m===15||m===30){ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(x(m),top);ctx.lineTo(x(m),height-bottom);ctx.stroke();}
 }
 ctx.setLineDash([]); ctx.fillStyle='#42bca22f';ctx.beginPath();
 lessonPoints.forEach((p,i)=>i?ctx.lineTo(x(p.minutes),y(p.calm)):ctx.moveTo(x(p.minutes),y(p.calm)));
 for(let i=lessonPoints.length-1;i>=0;i--)ctx.lineTo(x(lessonPoints[i].minutes),y(lessonPoints[i].breezy));
 ctx.closePath();ctx.fill();
 for(const [key,color] of [['closed','#ad7135'],['ppm','#137b79']]) {
  ctx.strokeStyle=color;ctx.lineWidth=key==='closed'?3:4;ctx.setLineDash(key==='closed'?[8,7]:[]);
  ctx.beginPath();
  lessonPoints.forEach((p,i)=>i?ctx.lineTo(x(p.minutes),y(p[key])):ctx.moveTo(x(p.minutes),y(p[key])));
  ctx.stroke();
 }
 ctx.setLineDash([]);ctx.strokeStyle='#496b65';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x(minute),top);ctx.lineTo(x(minute),height-bottom);ctx.stroke();
 ctx.fillStyle='#137b79';ctx.beginPath();ctx.arc(x(minute),y(reading.ppm),5,0,Math.PI*2);ctx.fill();
}
function playTimeline() {
 if (!params) return;
 if (lesson && time >= lessonDuration*60) rewindLesson();
 ensureHorizon();
 playing = true; last = null;
 el('hopeAirPlay').textContent='Pause';
 draw();
 raf=root.requestAnimationFrame(frame);
}
function scrubTimeline(raw) {
 pause();
 if (!params) return;
 time=Math.max(0,Math.min(horizonMinutes*60,Number(raw)*60));
 if (lesson) syncLessonState();
 draw();
 if (lesson && time >= lessonDuration*60) el('hopeAirPlay').textContent = 'Replay';
}

function pause(){playing=false;if(raf)root.cancelAnimationFrame(raf);raf=0;last=null;accum=0;el('hopeAirPlay').textContent='▶ Play';}
function error(message=''){el('hopeAirError').textContent=message;el('hopeAirError').hidden=!message;}
function read(commit=true){if(!['class','sport','custom'].includes(el('hopeAirActivity').value||'class'))throw Error('Choose a valid activity');const input={volume:scene.data().rooms[Number(el('hopeAirRoom').value)||0].volume};for(const [key,id]of Object.entries(mapping)){if(el(id).value==='')throw Error('Complete all inputs');input[key]=Number(el(id).value);}const p=normalize(input);if(commit)for(const [key,id]of Object.entries(mapping))el(id).value=String(p[key]);return p;}
function valueAt(t){let segment=timeline[0];for(const item of timeline){if(item.start>t)break;segment=item;}return evaluate(segment.params,t-segment.start);}
function updateCurve(){curve=Array.from({length:121},(_,i)=>{const minutes=horizonMinutes*i/120;return {minutes,ppm:valueAt(minutes*60)};});}
function ensureHorizon(){if(lesson)return;if(time/60>=horizonMinutes){horizonMinutes+=45*(Math.floor((time/60-horizonMinutes)/45)+1);updateCurve();}}
function updateComparison(){
 if(!params)return;comparison=compare({...params,initial:Number(el('hopeAirInitial').value)},currentWeather(),currentWind());
 el('hopeAirCompareRows').innerHTML=comparison.map(s=>`<tr><th scope="row"><span class="airCompareDot" style="background:${s.color}"></span>${s.label}</th><td>${s.ach.toFixed(1)}</td><td>${Math.round(s.ppm45).toLocaleString('en')}</td></tr>`).join('');
 el('hopeAirCompareNote').textContent='Each row holds its openings steady for 45 minutes with the same starting CO₂, occupancy, activity and weather. '+(el('hopeAirVentMode').value==='manual'?'Manual ACH applies only to the main timeline. ':'')+'Actual CO₂ requires measurement.';
 const ctx=el('hopeAirCompareChart').getContext('2d');if(!ctx)return;const W=640,H=245,L=64,R=22,T=25,B=40,lo=Math.floor(Math.min(params.outdoor,...comparison.flatMap(s=>s.curve.map(p=>p.ppm)))/100)*100,hi=Math.max(lo+200,Math.ceil(Math.max(...comparison.flatMap(s=>s.curve.map(p=>p.ppm)))/100)*100),x=t=>L+(W-L-R)*t/45,y=v=>H-B-(H-B-T)*(v-lo)/(hi-lo);
 ctx.clearRect(0,0,W,H);ctx.font='17px system-ui';ctx.fillStyle='#768b7f';ctx.strokeStyle='#e4ece5';ctx.lineWidth=1;ctx.textAlign='left';ctx.setLineDash([]);
 for(let k=0;k<=4;k++){const value=lo+(hi-lo)*k/4,yy=y(value);ctx.beginPath();ctx.moveTo(L,yy);ctx.lineTo(W-R,yy);ctx.stroke();ctx.fillText(Math.round(value),3,yy+6);}
 ctx.textAlign='center';for(const t of [0,15,30,45])ctx.fillText(t,x(t),H-13);ctx.textAlign='left';ctx.font='14px system-ui';ctx.fillText('ppm',4,15);ctx.fillText('min',W-32,H-2);
 for(const s of comparison){ctx.strokeStyle=s.color;ctx.lineWidth=3;ctx.beginPath();s.curve.forEach((p,i)=>{if(i)ctx.lineTo(x(p.minutes),y(p.ppm));else ctx.moveTo(x(p.minutes),y(p.ppm));});ctx.stroke();}
}
function draw(){if(!params)return;if(lesson)drawLesson();updateSource();updateActivityControls();const c=valueAt(time),r=scene.data().rooms[Number(el('hopeAirRoom').value)||0];el('hopeAirVolume').textContent=`Gross model volume ${r.volume.toFixed(1)} m³ · ${r.area.toFixed(1)} m² × ${r.meanHeight.toFixed(2)} m mean height`;el('hopeAirFlow').textContent=`${el('hopeAirVentMode').value==='manual'?'Flow from entered ACH':'Assumed flow'} ${(params.ach*params.volume).toFixed(0)} m³/h · ${params.occupants?(params.ach*params.volume/3.6/params.occupants).toFixed(1)+' L/s/person':'no occupants'}`;el('hopeAirPPM').textContent=Math.round(c).toLocaleString('en')+' ppm';el('hopeAirTime').textContent=(time/60).toFixed(1)+' min';el('hopeAirProgress').max=horizonMinutes;el('hopeAirProgress').value=time/60;
 const ctx=el('hopeAirChart').getContext('2d');if(ctx){
  const W=640,H=245,L=64,R=22,T=30,B=42,lo=Math.floor(Math.min(params.outdoor,c,...curve.map(p=>p.ppm))/100)*100,hi=Math.max(lo+200,Math.ceil(Math.max(c,...curve.map(p=>p.ppm))/100)*100),x=t=>L+(W-L-R)*t/horizonMinutes,y=v=>H-B-(H-B-T)*(v-lo)/(hi-lo);
  ctx.clearRect(0,0,W,H);ctx.font='17px system-ui';ctx.fillStyle='#85988e';ctx.strokeStyle='#e4ece5';ctx.lineWidth=1;ctx.textAlign='left';
  for(let k=0;k<=4;k++){const value=lo+(hi-lo)*k/4,yy=y(value);ctx.beginPath();ctx.moveTo(L,yy);ctx.lineTo(W-R,yy);ctx.stroke();ctx.fillText(Math.round(value),3,yy+6);}
  ctx.textAlign='center';for(let k=0;k<=4;k++)ctx.fillText(Math.round(horizonMinutes*k/4),x(horizonMinutes*k/4),H-16);ctx.textAlign='left';ctx.font='14px system-ui';ctx.fillText('ppm',4,15);ctx.fillText('min',W-36,H-4);
  const fill=ctx.createLinearGradient(0,T,0,H-B);fill.addColorStop(0,'#54aaa44d');fill.addColorStop(1,'#54aaa405');ctx.fillStyle=fill;
  ctx.beginPath();ctx.moveTo(x(0),H-B);curve.forEach(p=>ctx.lineTo(x(p.minutes),y(p.ppm)));ctx.lineTo(x(horizonMinutes),H-B);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#9bb6ac';ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(x(time/60),T);ctx.lineTo(x(time/60),H-B);ctx.stroke();ctx.setLineDash([]);
  ctx.strokeStyle='#2a8a8b';ctx.lineWidth=3.5;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();curve.forEach((p,i)=>{if(i)ctx.lineTo(x(p.minutes),y(p.ppm));else ctx.moveTo(x(p.minutes),y(p.ppm));});ctx.stroke();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x(time/60),y(c),8,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#2a8a8b';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#2a8a8b';ctx.beginPath();ctx.arc(x(time/60),y(c),3,0,Math.PI*2);ctx.fill();
 }
 scene.paint(visualSeconds,params.ach,el('hopeAirDirection').value==='reverse',el('hopeAirParticles').checked,currentWind());
}
function updateOpenings(){const o=currentOpenings();for(let i=0;i<4;i++){const b=el('hopeAirWindow'+i),on=o.windows[i];b.setAttribute('aria-pressed',String(on));b.textContent='Window '+(i+1)+' · '+(on?'open':'closed');}for(let i=0;i<2;i++){const b=el('hopeAirDoor'+i),on=o.doors[i];b.setAttribute('aria-pressed',String(on));b.textContent=(i?'Courtyard':'Rear')+' · '+(on?'open':'closed');}const manual=el('hopeAirVentMode').value==='manual';el('hopeAirACH').readOnly=!manual;if(!manual)el('hopeAirACH').value=String(openingACH(o.windows,o.doors,currentWeather(),currentWind()).toFixed(3));scene.setOpeningIndicators?.(o);for(const s of scenarios)el('hopeAirPreset_'+s.id).setAttribute('aria-pressed',String(!manual&&s.windows.every((v,i)=>v===o.windows[i])&&(s.doors??closedDoors).every((v,i)=>v===o.doors[i])));const rear=o.windows.slice(0,2).some(Boolean)||o.doors[0],front=o.windows.slice(2).some(Boolean)||o.doors[1],count=o.windows.filter(Boolean).length+o.doors.filter(Boolean).length;el('hopeAirMode').textContent=rear&&front?'Possible cross-flow':rear||front?'Connected local exchange':'Permanent ventilation';el('hopeAirOpeningCount').textContent=count+' open';el('hopeAirPattern').textContent=rear&&front?'Possible cross-flow between opposite sides; wind and temperature affect real flow.':rear||front?'Same-side openings connect through the room; a single opening shows a local exchange loop. Actual flow depends on wind.':'Subtle paths through the permanent vents above windows and doors remain visible with every window closed.';}
function updateActivity(){const activity=el('hopeAirActivity').value||'class';if(!['class','sport','custom'].includes(activity))throw Error('Choose a valid activity');el('hopeAirGeneration').readOnly=activity!=='custom';if(activity==='class')el('hopeAirGeneration').value='0.00118';else if(activity==='sport')el('hopeAirGeneration').value='0.003';}
function updateActivityControls(){if(!params)return;if(params.occupants>0)lastOccupiedCount=params.occupants;const activity=el('hopeAirActivity').value||'class';for(const [id,on]of [['hopeAirClass',params.occupants>0&&activity==='class'],['hopeAirEmpty',params.occupants===0],['hopeAirSport',params.occupants>0&&activity==='sport']])el(id).setAttribute('aria-pressed',String(on));el('hopeAirActivityStatus').textContent=params.occupants===0?'Empty room · no occupant CO₂ source':params.occupants+' people · '+(activity==='sport'?'sport / active':activity==='custom'?'custom activity':'normal class');}
function restoreActivity(){el('hopeAirActivity').value=acceptedActivity;if(params)el('hopeAirGeneration').value=String(params.generation);el('hopeAirGeneration').readOnly=acceptedActivity!=='custom';}
function activityChanged(event){try{updateActivity();if(!timelineChanged(event))restoreActivity();}catch(e){restoreActivity();error(e.message);}}
function setActivityNow(activity){el('hopeAirOccupants').value=String(activity==='empty'?0:lastOccupiedCount);if(activity!=='empty')el('hopeAirActivity').value=activity;activityChanged();}
function recalculate(event){clearLesson();pause();try{params=read(event?.type!=='input');acceptedActivity=el('hopeAirActivity').value||'class';time=0;visualSeconds=0;horizonMinutes=params.duration;timeline=[{start:0,params:{...params}}];updateCurve();updateComparison();error();draw();}catch(e){params=null;curve=[];comparison=[];timeline=[];time=0;el('hopeAirCompareRows').innerHTML='';el('hopeAirCompareNote').textContent='Complete the inputs to compare scenarios.';el('hopeAirCompareChart').getContext('2d')?.clearRect(0,0,640,245);el('hopeAirPPM').textContent='—';el('hopeAirFlow').textContent='Complete valid inputs';const ctx=el('hopeAirChart').getContext('2d');ctx?.clearRect(0,0,640,245);scene.paint(0,0,false,false);error(e.message);}}
function timelineChanged(event){if(lesson)return recordLessonChange(false);if(!params){recalculate(event);return !!params;}try{const next=read(event?.type!=='input');acceptedActivity=el('hopeAirActivity').value||'class';if(['volume','occupants','generation','ach','outdoor'].every(key=>next[key]===params[key])){error();draw();return true;}const current=valueAt(time);next.initial=current;timeline=timeline.filter(s=>s.start<time);timeline.push({start:time,params:{...next}});params=next;ensureHorizon();updateCurve();updateComparison();error();draw();return true;}catch(e){error(e.message);return false;}}
// Physical taps and panel controls share this transaction and timeline history.
function toggleOpening(kind,index){
 if(!opened || (kind!=='window' && kind!=='door') || !Number.isInteger(index))return false;
 const key=kind==='window'?'windows':'doors';
 const current=currentOpenings();
 if(index<0 || index>=current[key].length)return false;
 const before=current[key][index];
 current[key][index]=!before;
 updateOpenings();
 if(openingsChanged())return true;
 // A temporarily incomplete input must not leave 3D geometry ahead of the calculation.
 currentOpenings()[key][index]=before;
 updateOpenings();
 return false;
}
function toggleObject(kind,key){
 if(!opened || typeof key!=='string' || (kind!=='door' && kind!=='window'))return false;
 const target=scene.roomOpenings?.().find(o=>o.kind===kind && (kind==='window'?o.id:o.doorKey)===key);
 return !!target && toggleOpening(kind,target.index);
}
function toggleOtherObject(kind,key){
 if(!opened)return false;
 const target=scene.toggleOtherOpening?.(kind,key);
 if(!target)return false;
 if(target.room!==null){
  const settings=openingsForRoom(String(target.room));
  settings[kind==='door'?'doors':'windows'][target.index]=target.open;
 }
 return true;
}
function openingsChanged(openingEdit=true){if(lesson)return recordLessonChange(openingEdit);return timelineChanged();}
    function open(){root.hopeSimulationSessions?.activate('airflow');if(opened)return;root.hopeLivingSchool?.close();root.hopeEvacuation?.close();root.hopeConstructionControls?.close();root.hopeSunSimulation?.close();root.hopeSimulationToolbar?.close();try{scene.open();const select=el('hopeAirRoom'),rooms=scene.data().rooms;select.replaceChildren(...rooms.map((r,i)=>{const option=doc.createElement('option');option.value=String(i);option.textContent=(r.building==='new'?'2027 · ':'Block '+r.building+' · ')+r.id;return option;}));opened=true;panel.hidden=false;el('hopeAirStart').setAttribute('aria-expanded','true');el('hopeAirCutaway').checked=scene.get().cutaway;el('hopeAirRoom').value=String(scene.get().roomIndex);const roomKey=el('hopeAirRoom').value;if(!openingsByRoom.has(roomKey)&&root.matchMedia?.('(max-width:700px), (max-width:1000px) and (max-height:500px) and (pointer:coarse)')?.matches)openingsByRoom.set(roomKey,{windows:[true,false,false,false],doors:[false,false]});updateOpenings();updateActivity();loadCalibrationFields();recalculate();el('hopeAirClose')?.focus?.();}catch(e){scene.close();panel.hidden=false;error(e.message);}}
function close(focus=false){clearLesson();pause();scene.close();opened=false;panel.hidden=true;el('hopeAirStart').setAttribute('aria-expanded','false');if(focus)el('hopeSimulationsButton')?.focus?.();}
function frame(now){
 if(!playing || doc.hidden){pause();return;}
 if(last !== null) accum += Math.min(.5,Math.max(0,(now-last)/1000));
 last=now;
 if(accum >= (scene.get().gpu ? .1 : .4)){
  time += accum*speed; visualSeconds += accum; accum=0;
  if(lesson){time=Math.min(time,lessonDuration*60);syncLessonState();}
  ensureHorizon(); draw();
  if(lesson && time >= lessonDuration*60){pause();el('hopeAirPlay').textContent='Replay';return;}
 } else scene.animate?.(visualSeconds + accum);
 raf=root.requestAnimationFrame(frame);
}
el('hopeAirDecayApply').addEventListener('click',applyDecay);el('hopeAirStart').addEventListener('click',open);el('hopeAirClose').addEventListener('click',()=>close(true));for(const [key,id]of Object.entries(mapping))for(const type of ['input','change'])el(id).addEventListener(type,['occupants','generation'].includes(key)?timelineChanged:recalculate);el('hopeAirRoom').addEventListener('change',()=>{scene.selectRoom(Number(el('hopeAirRoom').value));activeCalibration=null;loadCalibrationFields();updateOpenings();recalculate();});el('hopeAirVentMode').addEventListener('change',()=>{updateOpenings();recalculate();});el('hopeAirActivity').addEventListener('change',activityChanged);for(const [id,activity]of [['hopeAirClass','class'],['hopeAirEmpty','empty'],['hopeAirSport','sport']])el(id).addEventListener('click',()=>setActivityNow(activity));for(let i=0;i<4;i++)el('hopeAirWindow'+i).addEventListener('click',()=>toggleOpening('window',i));for(let i=0;i<2;i++)el('hopeAirDoor'+i).addEventListener('click',()=>toggleOpening('door',i));for(const [id,value]of [['hopeAirOpenAll',true],['hopeAirCloseAll',false]])el(id).addEventListener('click',()=>{const o=currentOpenings();o.windows.fill(value);updateOpenings();openingsChanged();});el('hopeAirPlay').addEventListener('click',()=>{if(playing){pause();return;}playTimeline();});el('hopeAirReset').addEventListener('click',()=>lesson?rewindLesson():recalculate());el('hopeAirExtend').addEventListener('click',()=>{if(!params||lesson)return;horizonMinutes+=45;updateCurve();draw();});el('hopeAirProgress').addEventListener('input',()=>scrubTimeline(el('hopeAirProgress').value));el('hopeAirSpeed').addEventListener('change',()=>{const v=Number(el('hopeAirSpeed').value);if(playbackSpeeds.includes(v)){speed=v;accum=0;last=null;}});for(const id of ['hopeAirWeather','hopeAirWind'])el(id).addEventListener('change',()=>{updateOpenings();openingsChanged(false);});for(const s of scenarios)el('hopeAirPreset_'+s.id).addEventListener('click',()=>{const o=currentOpenings();o.windows=[...s.windows];o.doors=[...(s.doors??closedDoors)];el('hopeAirVentMode').value='openings';updateOpenings();openingsChanged();});for(const id of ['hopeAirDirection','hopeAirParticles'])el(id).addEventListener('change',draw);el('hopeAirCutaway').addEventListener('change',()=>scene.setCutaway(el('hopeAirCutaway').checked));
el('hopeAirLessonDetails').addEventListener('toggle',()=>{if(lesson && el('hopeAirLessonDetails').open)drawLesson();});
el('hopeAirLessonStart').addEventListener('click',()=>startLesson());
el('hopeAirLessonLeave').addEventListener('click',()=>recalculate());
function setLessonView(preset) {
 const cutaway = preset === 'classroom';
 el('hopeAirCutaway').checked = cutaway;
 scene.setCutaway(cutaway);
 root.hopeSimulationView?.setPreset(preset);
}
el('hopeAirDeskView').addEventListener('click',()=>setLessonView('desk'));
el('hopeAirOverheadView').addEventListener('click',()=>setLessonView('classroom'));
el('hopeAirLessonSeek').addEventListener('input',()=>scrubTimeline(el('hopeAirLessonSeek').value));
for(const t of ['keydown','keyup'])panel.addEventListener(t,e=>e.stopPropagation());root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();e.stopImmediatePropagation();close(true);}},true);
function leave(e,photo){if(!opened)return;const priorPhoto=scene.get().priorPhotoOpen;close();if(priorPhoto){if(photo){e.preventDefault();e.stopImmediatePropagation();}else el('closeCompare')?.click();}}
for(const id of ['hopeSimulationsButton','hopeRainButton','hopeLightButton','learnPhotos','hopeConstructionStart','hopeEvacStart','hopeLivingStart'])el(id)?.addEventListener('click',e=>leave(e,false),true);for(const id of ['compareTool','v8Photos'])el(id)?.addEventListener('click',e=>leave(e,true),true);for(const b of doc.querySelectorAll('[data-workspace]'))b.addEventListener('click',e=>leave(e,b.dataset.workspace==='compare'),true);
doc.addEventListener('visibilitychange',()=>{if(doc.hidden)pause();});root.addEventListener('pagehide',pause);
function getSettings(){const p=read(false),o=currentOpenings();return {version:1,room:Number(el('hopeAirRoom').value)||0,occupants:p.occupants,activity:el('hopeAirActivity').value||'class',generation:p.generation,outdoor:p.outdoor,initial:p.initial,duration:p.duration,ventMode:el('hopeAirVentMode').value||'openings',ach:p.ach,windows:[...o.windows],doors:[...o.doors],weather:currentWeather(),wind:currentWind(),direction:el('hopeAirDirection').value||'forward',speed,particles:!!el('hopeAirParticles').checked,cutaway:!!el('hopeAirCutaway').checked};}
function applySettings(s){
 if(!s||typeof s!=='object'||s.version!==1)return false;
 const validEnum=(k,values)=>values.includes(s[k]);
 if(!Number.isInteger(s.room)||s.room<0||s.room>=scene.data().rooms.length||!validEnum('activity',['class','sport','custom'])||!validEnum('ventMode',['openings','manual'])||!validEnum('weather',['calm','typical','breezy'])||!validEnum('wind',['across','along'])||!validEnum('direction',['forward','reverse'])||!playbackSpeeds.includes(s.speed)||typeof s.particles!=='boolean'||typeof s.cutaway!=='boolean')return false;
 for(const [key,[lo,hi]]of Object.entries(limits))if(typeof s[key]!=='number'||!Number.isFinite(s[key])||s[key]<lo||s[key]>hi)return false;
 if(!Number.isInteger(s.occupants)||!Array.isArray(s.windows)||s.windows.length!==4||!Array.isArray(s.doors)||s.doors.length!==2||![...s.windows,...s.doors].every(v=>typeof v==='boolean'))return false;
 if(!opened)open();if(!opened)return false;pause();activeCalibration=null;el('hopeAirRoom').value=String(s.room);scene.selectRoom(s.room);openingsByRoom.set(String(s.room),{windows:[...s.windows],doors:[...s.doors]});for(const [key,id]of Object.entries(mapping))el(id).value=String(s[key]);
 for(const [key,id]of Object.entries({activity:'hopeAirActivity',ventMode:'hopeAirVentMode',weather:'hopeAirWeather',wind:'hopeAirWind',direction:'hopeAirDirection'}))el(id).value=s[key];
 speed=s.speed;el('hopeAirSpeed').value=String(speed);el('hopeAirParticles').checked=s.particles;el('hopeAirCutaway').checked=s.cutaway;scene.setCutaway(s.cutaway);loadCalibrationFields();updateActivity();updateOpenings();recalculate();return !!params;
}
root.hopeAirflowCO2={open,close,pause,toggleOpening,toggleObject,toggleOtherObject,startLesson,getLesson,applyLesson,getLessonReading,ppmAtMinute:minute=>params&&Number.isFinite(minute)&&minute>=0&&minute<=horizonMinutes?valueAt(minute*60):null,recalculate,getSettings,applySettings,calibration:{exportObject:exportCalibrationObject,validateObject:validateCalibrationObject,importJson:importCalibrationJson,getStatus:()=>({records:calibrationRecords.size,storageAvailable:calibrationStorage})},get:()=>({open:opened,playing,time,visualSeconds,horizonMinutes,currentPPM:params?valueAt(time):null,params:params&&{...params},curve:curve.map(p=>({...p})),timeline:timeline.map(s=>({start:s.start,params:{...s.params}})),openings:JSON.parse(JSON.stringify(currentOpenings())),ventMode:el('hopeAirVentMode').value,activity:el('hopeAirActivity').value,weather:currentWeather(),wind:currentWind(),comparison:comparison.map(s=>({id:s.id,label:s.label,ach:s.ach,ppm45:s.ppm45}))})};
root.hopeSimulationSessions?.register('airflow',{isOpen:()=>scene.get().open,close:()=>close(false)});
})(typeof window!=='undefined'?window:globalThis);

'use strict';
const fs=require('node:fs'),path=require('node:path'),file=process.argv[2]||'dist/index.html';let html=fs.readFileSync(file,'utf8');
function replace(from,to,label){if(!html.includes(from))throw Error('Rain-days integration anchor changed: '+label);html=html.replace(from,to);}
if(html.includes('/* RAIN-DAYS-V121 */')){console.log('Rain-day model already installed.');process.exit(0);}
const pure=fs.readFileSync(path.join(__dirname,'../dist/assets/hope-rain-days.js'),'utf8');
replace('<script id="rainwater-model">','<script id="rainwater-model">\n/* RAIN-DAYS-V121 */\n'+pure,'model module');
const start=html.indexOf('const storage={runoff:.8,hours:1,dailyUse:0,'),end=html.indexOf("const sinkNote=",start);if(start<0||end<start)throw Error('Rain storage block changed.');
const block=String.raw`const storage={runoff:.8,hours:1,dailyUse:0,dailyByTank:{RT01:0,RT02:0,RT03:0},rainDays:[0,0,0,0,0,0,0],initial:{RT01:0,RT02:0,RT03:0}};
const bounded=(v,lo,hi,fallback)=>Number.isFinite(Number(v))?Math.max(lo,Math.min(hi,Number(v))):fallback;
function configureStorage(s={}){
 for(const key of ['runoff','hours'])if(s[key]!==undefined){const ranges={runoff:[0,1],hours:[.1,168]};storage[key]=bounded(s[key],...ranges[key],storage[key]);}
 // Older view links supply one campus total; preserve their equal-thirds assumption.
 if(s.dailyUse!==undefined){const total=bounded(s.dailyUse,0,150000,storage.dailyUse);for(const id of Object.keys(tanks))storage.dailyByTank[id]=total/3;}
 for(const id of Object.keys(tanks)){if(s.capacities?.[id]!==undefined)tanks[id].capacity=bounded(s.capacities[id],100,100000,tanks[id].capacity);if(s.initial?.[id]!==undefined)storage.initial[id]=bounded(s.initial[id],0,100,storage.initial[id]);if(s.dailyByTank?.[id]!==undefined)storage.dailyByTank[id]=bounded(s.dailyByTank[id],0,50000,storage.dailyByTank[id]);}
 storage.dailyUse=Object.values(storage.dailyByTank).reduce((sum,n)=>sum+n,0);
 if(Array.isArray(s.rainDays)&&s.rainDays.length===7&&s.rainDays.every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=250))storage.rainDays=[...s.rainDays];
 return getStorage();
}
function getStorage(){return {...storage,initial:{...storage.initial},dailyByTank:{...storage.dailyByTank},rainDays:[...storage.rainDays],capacities:Object.fromEntries(Object.entries(tanks).map(([id,t])=>[id,t.capacity]))};}
function storageResult(id,mm,progress=1,choice=variant){
 if(!tanks[id])return {area:0,capacity:0,initial:0,inflow:0,stored:0,excess:0,used:0,unmet:0,potential:true};
 if(!model.variants[choice])choice=variant;
 const area=model.variants[choice].routes.filter(r=>(r.intendedTank||r.tank)===id&&r.area>0).reduce((n,r)=>n+r.area,0),p=bounded(progress,0,1,0),capacity=tanks[id].capacity,initial=capacity*storage.initial[id]/100,inflow=area*Math.max(0,mm)*storage.runoff*p,demand=storage.dailyByTank[id]*storage.hours/24*p,available=initial+inflow;
 return {area,capacity,initial,inflow,stored:Math.max(0,Math.min(capacity,available-demand)),excess:Math.max(0,available-demand-capacity),used:Math.min(available,demand),unmet:Math.max(0,demand-available),potential:true};
}
function sequenceResult(choice=variant){
 if(!model.variants[choice])choice=variant;
 const input={runoff:storage.runoff,rainDays:[...storage.rainDays],tanks:{}};
 for(const id of Object.keys(tanks)){const area=model.variants[choice].routes.filter(r=>(r.intendedTank||r.tank)===id&&r.area>0).reduce((n,r)=>n+r.area,0);input.tanks[id]={capacity:tanks[id].capacity,area,initialPercent:storage.initial[id],dailyUse:storage.dailyByTank[id]};}
 return window.HopeRainDays.calculate(input);
}
`;
html=html.slice(0,start)+block+html.slice(end);
replace('configureStorage,getStorage,storageResult,','configureStorage,getStorage,storageResult,sequenceResult,','model API');
replace('<label>Initially full (%)<input type="number" min="0" max="100" step="5" data-rain-initial="${id}" value="${storage.initial[id]}"></label></div>', '<label>Initially full (%)<input type="number" min="0" max="100" step="5" data-rain-initial="${id}" value="${storage.initial[id]}"></label><label>Use (l/day)<input type="number" min="0" max="50000" step="50" data-rain-demand="${id}" value="${storage.dailyByTank[id]}"></label></div>','tank demand controls');
replace('<label>Total use (l/day)<input type="number" min="0" max="50000" step="50" data-rain-storage="dailyUse" value="${storage.dailyUse}"></label>','<label>Total use (l/day)<input type="number" min="0" max="150000" step="50" data-rain-storage="dailyUse" value="${storage.dailyUse}"></label>','legacy total control');
replace('Constant rainfall and use during the event; use split equally across three tanks.', 'Storm preview: constant rainfall and the daily use assigned to each tank. Editing total use redistributes it equally; per-tank fields then allow a different split.','event assumptions');
const weekMarkup=`<h3>Rainy and dry days</h3><p class="rain-note">Separate seven-day scenario, starting from the selected initial tank levels. The storm preview above is not added again. Enter example rainfall, not measured weather.</p><div class="rain-row"><button type="button" data-rain-days-preset="rain-dry">20 mm rain, then 6 dry days</button><button type="button" data-rain-days-preset="dry">7 dry days</button></div><div class="rain-day-grid">\${storage.rainDays.map((mm,i)=>\`<label>Day \${i+1} (mm)<input type="number" min="0" max="250" step="1" data-rain-day="\${i}" value="\${mm}"></label>\`).join('')}</div><p class="rain-note">Daily order: capture rain up to capacity, lose excess, then supply that tank’s daily use. No transfer between tanks. Days left assumes no further rain and unchanged demand.</p><div data-rain-week-results></div>`;
replace('<button type="button" data-act="storage-defaults">Restore founder estimates</button></details>',weekMarkup+'<button type="button" data-act="storage-defaults">Restore founder estimates</button></details>','weekly editor');
replace('  <div class="rain-row simPlayback"><button data-act="pause"','  <p class="simMobileQuick rain-note" data-rain-week-summary></p>\n  <div class="rain-row simPlayback"><button data-act="pause"','compact weekly summary');
replace(" function render(){",String.raw` function refreshDays(){
  const result=window.HopeRainModel.sequenceResult(variant),n=value=>num(value,0),days=value=>value===null?'No use set':num(value,1),summary=panel.querySelector('[data-rain-week-summary]'),details=panel.querySelector('[data-rain-week-results]');
  if(summary)summary.textContent='7-day scenario: '+n(result.totals.stored)+' l stored'+(result.totals.unmet>0?' · '+n(result.totals.unmet)+' l shortfall':'')+(result.dryDaysLeft===null?' · set daily use for days left':' · all demands covered for '+num(result.dryDaysLeft,1)+' more dry days');
  if(details)details.innerHTML='<table><thead><tr><th>Tank</th><th>Day 7 (l)</th><th>Shortfall (l)</th><th>Dry days left</th></tr></thead><tbody>'+result.tanks.map(t=>'<tr><th>'+t.id+'</th><td>'+n(t.stored)+'</td><td>'+n(t.unmet)+'</td><td>'+days(t.dryDaysLeft)+'</td></tr>').join('')+'</tbody></table><p class="rain-note">Roof inflow '+n(result.totals.inflow)+' l · supplied '+n(result.totals.supplied)+' l · potential excess '+n(result.totals.excess)+' l. All areas, connections, weather and use remain scenario assumptions.</p>';
 }
 function render(){`,'weekly render function');
replace("  for(const id of openDetails){const details=panel.querySelector('#'+id);if(details)details.open=true;}","  for(const id of openDetails){const details=panel.querySelector('#'+id);if(details)details.open=true;}\n  refreshDays();",'weekly render call');
const branch="else if(t.dataset.rainInitial)window.HopeRainModel.configureStorage({initial:{[t.dataset.rainInitial]:t.value}});";
const nextBranch=branch+"else if(t.dataset.rainDemand)window.HopeRainModel.configureStorage({dailyByTank:{[t.dataset.rainDemand]:t.value}});else if(t.dataset.rainDay!==undefined){const days=window.HopeRainModel.getStorage().rainDays;days[Number(t.dataset.rainDay)]=Number(t.value);window.HopeRainModel.configureStorage({rainDays:days});}";
if(html.split(branch).length!==3)throw Error('Expected two delegated rain input branches.');html=html.replaceAll(branch,nextBranch);
replace("const el=e.target.closest('button');if(!el)return;if(el.dataset.act==='close')", "const el=e.target.closest('button');if(!el)return;if(el.dataset.rainDaysPreset){window.HopeRainModel.configureStorage({rainDays:el.dataset.rainDaysPreset==='rain-dry'?[20,0,0,0,0,0,0]:[0,0,0,0,0,0,0]});render();panel.querySelector('#hopeRainStorage').open=true;return;}if(el.dataset.act==='close')",'weekly preset action');
replace('runoff:.8,hours:1,dailyUse:0});render();','runoff:.8,hours:1,dailyUse:0,rainDays:[0,0,0,0,0,0,0]});render();','weekly reset');
replace("  for(const el of panel.querySelectorAll('[data-rain-scenario]')){", "  const currentStorage=window.HopeRainModel.getStorage(),totalUse=panel.querySelector('[data-rain-storage=\"dailyUse\"]');if(totalUse&&document.activeElement!==totalUse)totalUse.value=currentStorage.dailyUse;\n  for(const el of panel.querySelectorAll('[data-rain-demand]'))if(document.activeElement!==el)el.value=currentStorage.dailyByTank[el.dataset.rainDemand];\n  refreshDays();\n  for(const el of panel.querySelectorAll('[data-rain-scenario]')){",'live daily summary');
replace('#hopeRainPanel details{', '#hopeRainPanel .rain-day-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}#hopeRainPanel .rain-day-grid label{font-size:11px}#hopeRainPanel .rain-day-grid input{box-sizing:border-box;width:100%;min-height:44px;border:1px solid #a8beb1;border-radius:7px;padding:5px;font:14px system-ui}#hopeRainPanel h3{font-size:14px;margin:14px 0 6px}#hopeRainPanel details{','weekly styles');
fs.writeFileSync(file,html);console.log(JSON.stringify({file,perTankDemand:true,rainDays:7,preservesStormPreview:true}));

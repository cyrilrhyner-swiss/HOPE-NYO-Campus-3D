/* Transparent scenario calculations alongside the existing campus simulations. */
(function installBuildingMath(root) {
  'use strict';
  function number(value, min, max = Infinity) {
    if (!Number.isFinite(value) || value < min || value > max) throw new RangeError('Scenario value is outside its supported range');
    return value;
  }
  function ventilation({volume, ach, occupants}) {
    number(volume, .001); number(ach, 0, 60); number(occupants, 0, 1000);
    const flow = volume * ach;
    return {flow, perPerson:occupants ? flow / 3.6 / occupants : null};
  }
  function solarDay(p) {
    for (const key of ['kwp','sunHours','batteryKwh','batteryKw','inverterKva','dayLoad','nightLoad']) number(p[key], 0, 1000);
    for (const key of ['loss','initialSOC','minSOC']) number(p[key], 0, 100);
    for (const key of ['chargeEfficiency','dischargeEfficiency']) number(p[key], 1, 100);
    number(p.powerFactor, .1, 1);
    if (p.initialSOC < p.minSOC) throw new RangeError('Initial battery charge is below its reserve');
    const dt = .25, count = 96;
    const profile = Array.from({length:count}, (_, i) => Math.max(0, Math.sin(Math.PI * ((i + .5) * dt - 6) / 12)));
    // Midnight–06 and 18–24 are zero. Normalisation preserves the entered sun hours.
    for (let i = 0; i < count; i++) if (i * dt < 6 || i * dt >= 18) profile[i] = 0;
    const scale = p.sunHours / (profile.reduce((a,b) => a+b, 0) * dt);
    const etaCharge = p.chargeEfficiency / 100, etaDischarge = p.dischargeEfficiency / 100;
    const reserve = p.batteryKwh * p.minSOC / 100, initial = p.batteryKwh * p.initialSOC / 100;
    const inverterLimit = p.inverterKva * p.powerFactor;
    let stored = initial, generated = 0, demand = 0, unmet = 0, unused = 0, losses = 0;
    const points = [{hour:0, pv:0, load:p.nightLoad, charge:p.batteryKwh?p.initialSOC:0}];
    for (let i = 0; i < count; i++) {
      const hour = i * dt;
      const available = p.kwp * profile[i] * scale * (1 - p.loss / 100);
      const pv = Math.min(inverterLimit, available);
      const load = hour >= 8 && hour < 17 ? p.dayLoad : p.nightLoad;
      const direct = Math.min(pv, load);
      const toBattery = Math.min(pv - direct, p.batteryKw, Math.max(0, p.batteryKwh - stored) / etaCharge / dt);
      const fromBattery = Math.min(load - direct, p.batteryKw, Math.max(0, inverterLimit - direct), Math.max(0, stored - reserve) * etaDischarge / dt);
      stored += (toBattery * etaCharge - fromBattery / etaDischarge) * dt;
      generated += available * dt;
      demand += load * dt;
      unmet += (load - direct - fromBattery) * dt;
      unused += (available - direct - toBattery) * dt;
      losses += (toBattery * (1 - etaCharge) + fromBattery * (1 / etaDischarge - 1)) * dt;
      points.push({hour:(i + 1) * dt, pv, load, charge:p.batteryKwh ? 100 * stored / p.batteryKwh : 0});
    }
    return {generated,demand,unmet,unused,losses,initial,stored,points};
  }
  function temperature(p) {
    for (const key of ['volume','mass']) number(p[key], .001);
    for (const key of ['ach','ua','gain','hours']) number(p[key], 0);
    number(p.density, .5, 1.5); number(p.outdoor, -40, 60); number(p.initial, -40, 60);
    const transfer = p.ua + p.density * 1005 * p.volume * p.ach / 3600;
    const capacity = p.mass * 3600000, gain = p.gain * 1000;
    const at = hours => transfer > 0
      ? p.initial + (p.outdoor + gain / transfer - p.initial) * -Math.expm1(-transfer * hours * 3600 / capacity)
      : p.initial + gain * hours * 3600 / capacity;
    return {transfer, final:at(p.hours), points:Array.from({length:97}, (_,i) => ({hour:p.hours * i / 96, value:at(p.hours * i / 96)}))};
  }
  function reserve({capacity, fill, dailyUse, days}) {
    number(capacity, 0); number(fill, 0, 100); number(dailyUse, 0); number(days, 0);
    const initial = capacity * fill / 100, demand = days * dailyUse;
    return {initial, stored:Math.max(0, initial-demand), unmet:Math.max(0, demand-initial), daysLeft:dailyUse ? initial / dailyUse : null};
  }
  function daylight({outside, readings}) {
    number(outside, 1, 200000);
    if (!Array.isArray(readings) || readings.length !== 9) throw new RangeError('Nine sample positions required');
    const values = readings.filter(value => value !== null);
    for (const value of values) number(value, 0, 200000);
    const mean = values.length ? values.reduce((a,b) => a+b, 0) / values.length : null;
    return {count:values.length, mean, factor:mean === null ? null : mean / outside * 100,
      uniformity:mean > 0 ? Math.min(...values) / mean : null,
      factors:readings.map(value => value === null ? null : value / outside * 100)};
  }
  function acoustics({volume, surfaces, alpha, treatment, treatedAlpha, other}) {
    number(volume, .001); number(surfaces, .001); number(alpha, 0, 1); number(treatment, 0, surfaces); number(treatedAlpha, 0, 1); number(other, 0);
    const before = surfaces * alpha + other;
    const after = before + treatment * (treatedAlpha-alpha);
    return {before, after, timeBefore:before > 0 ? .161 * volume / before : null, timeAfter:after > 0 ? .161 * volume / after : null};
  }
  const math = Object.freeze({ventilation,solarDay,temperature,reserve,daylight,acoustics});
  root.HopeBuildingMath = math;
  if (typeof module === 'object' && module.exports) module.exports = math;
})(typeof window !== 'undefined' ? window : globalThis);

(function installBuildingPerformance(root) {
  'use strict';
  const doc = root.document;
  if (!doc || root.hopeBuildingPerformance) return;
  const math = root.HopeBuildingMath;
  const text = (key, values) => root.HopeBuildingPerformanceText?.get(key, values) || key;
  const topics = ['ventilation','solar','rain','evacuation','thermal','daylight','acoustics'];
  const roomTopics = new Set(['ventilation','thermal','acoustics']);
  const storageKey = 'hope.building.performance.v1';
  const defaults = {
    version:1,room:0,topic:'solar',
    ventilation:{people:47,generation:.0035,outdoorCO2:420,initialCO2:420,duration:45,ach:.5,compareAch:5.8},
    solar:{kwp:2.16,sunHours:5,loss:20,batteryKwh:6.5,initialSOC:80,minSOC:20,chargeEfficiency:90,dischargeEfficiency:90,batteryKw:1,inverterKva:3,powerFactor:.9,dayLoad:.35,nightLoad:.05},
    thermal:{outdoor:28,initial:24,gain:2.8,ua:200,mass:2,density:1.1,ach:1,compareAch:6,hours:6},
    rain:{days:7,fill_RT01:0,fill_RT02:0,fill_RT03:0,use_RT01:0,use_RT02:0,use_RT03:0},
    daylight:{outside:null,readings:Array(9).fill(null),example:false},
    acoustics:{frequency:1000,alpha:.1,treatment:0,treatedAlpha:.8,other:0}
  };
  const definitions = {
    ventilation:[['people','people','',0,47,1],['generation','generation','L/s',0,.02,.0001],['outdoorCO2','outdoorCO2','ppm',250,2000,1],['initialCO2','initialCO2','ppm',250,20000,1],['duration','duration','min',10,240,1],['ach','ach','h⁻¹',0,30,.1],['compareAch','compareAch','h⁻¹',0,30,.1]],
    solar:[['kwp','pvCapacity','kWp',0,20,.01],['sunHours','sunHours','h',0,10,.1],['loss','pvLoss','%',0,100,1],['batteryKwh','battery','kWh',0,100,.1],['initialSOC','initialSOC','%',0,100,1],['minSOC','minSOC','%',0,100,1],['chargeEfficiency','chargeEfficiency','%',1,100,1],['dischargeEfficiency','dischargeEfficiency','%',1,100,1],['batteryKw','batteryPower','kW',0,20,.1],['inverterKva','inverter','kVA',0,30,.1],['powerFactor','powerFactor','',.1,1,.01],['dayLoad','dayLoad','kW',0,30,.01],['nightLoad','nightLoad','kW',0,30,.01]],
    thermal:[['outdoor','outdoorTemp','°C',-10,50,.1],['initial','initialTemp','°C',0,50,.1],['gain','heatGain','kW',0,20,.1],['ua','envelope','W/K',0,5000,1],['mass','thermalMass','kWh/K',.01,100,.01],['density','airDensity','kg/m³',.5,1.5,.01],['ach','ach','h⁻¹',0,60,.1],['compareAch','compareAch','h⁻¹',0,60,.1],['hours','duration','h',.25,48,.25]],
    rain:[['days','dryDays','d',0,90,1],...['RT01','RT02','RT03'].flatMap(id=>[[`fill_${id}`,'initialFill','%',0,100,1,id],[`use_${id}`,'waterUse','L/d',0,50000,1,id]])],
    daylight:[['outside','outdoorLux','lx',1,200000,1]],
    acoustics:[['alpha','absorption','',0,1,.01],['treatment','treatmentArea','m²',0,1000,.1],['treatedAlpha','treatmentAbsorption','',0,1,.01],['other','otherAbsorption','m²',0,1000,.1]]
  };
  const methods = {
    ventilation:['airMethod',null],
    solar:['solarMethod','https://docs.nlr.gov/docs/fy14osti/62641.pdf'],
    thermal:['thermalMethod','https://energyplus.readthedocs.io/en/stable/guides/engineering-reference/2.1-basis-for-the-zone-and-air-system-integration.html'],
    rain:['rainMethod',null],evacuation:['evacMethod',null],
    daylight:['daylightMethod','https://assets.publishing.service.gov.uk/media/5a74b01b40f0b619c86599ff/code_for_sustainable_homes_techguide.pdf'],
    acoustics:['acousticMethod','https://nios.montana.edu/rmaher/eele217_fl19/lectures/lecture_12a.html']
  };
  const clone = value => JSON.parse(JSON.stringify(value));
  let state = clone(defaults), restored = false, persistent = true;
  let dialog, content, status, returnFocus, rooms = [], generation = 0, registered = false;
  const charts = [];
  const escape = value => String(value).replace(/[&<>"']/g, s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
  const format = (value, decimals = 1) => value === null || !Number.isFinite(value) ? '—' : new Intl.NumberFormat(root.hopeLanguage?.get?.() || 'en',{maximumFractionDigits:decimals}).format(value);
  function validatedState(input) {
    if (!input || input.version !== 1 || !topics.includes(input.topic) || !Number.isInteger(input.room) || input.room < 0 || input.room > 8) return null;
    const next = clone(defaults);
    next.room = input.room; next.topic = input.topic;
    for (const [topic, fields] of Object.entries(definitions)) {
      if (!input[topic]) return null;
      for (const [key,, ,min,max] of fields) {
        const value = input[topic][key];
        if (topic === 'daylight' && value === null) { next[topic][key] = null; continue; }
        if (!Number.isFinite(value) || value < min || value > max) return null;
        next[topic][key] = value;
      }
    }
    if (!Array.isArray(input.daylight.readings) || input.daylight.readings.length !== 9 || input.daylight.readings.some(v=>v!==null && (!Number.isFinite(v) || v<0 || v>200000))) return null;
    if (typeof input.daylight.example !== 'boolean' || ![500,1000,2000].includes(input.acoustics.frequency)) return null;
    if (next.solar.initialSOC < next.solar.minSOC || !Number.isInteger(next.ventilation.people)) return null;
    next.daylight.readings = [...input.daylight.readings]; next.daylight.example = input.daylight.example;
    next.acoustics.frequency = input.acoustics.frequency;
    const roomInfo = rooms[next.room] || root.hopeAirflowScene?.data?.().rooms?.[next.room];
    if (roomInfo && next.acoustics.treatment > surfaceArea(roomInfo)) return null;
    return next;
  }
  try {
    const saved = root.localStorage.getItem(storageKey);
    if (saved) { const valid=validatedState(JSON.parse(saved)); if(valid){state=valid;restored=true;} }
  } catch { persistent = false; }
  function save() {
    const clean = validatedState(state);
    if (!clean) {if(status)status.textContent=text('invalid');return;}
    try { root.localStorage.setItem(storageKey,JSON.stringify(clean)); persistent=true; }
    catch { persistent=false; }
    if(status) status.textContent=text(persistent?'saved':'temporary');
  }
  function room() { return rooms[state.room] || rooms[0]; }
  function surfaceArea(r) {return 2*r.area+2*(r.x1-r.x0+r.z1-r.z0)*r.meanHeight;}
  function roomName(r) { return `${r.building==='new'?text('planned'):'Block '+r.building} · ${r.id}`; }
  function readAir() {
    const air = root.hopeAirflowCO2.getSettings();
    state.room = air.room;
    state.ventilation = {people:air.occupants,generation:air.generation,outdoorCO2:air.outdoor,initialCO2:air.initial,duration:air.duration,
      ach:air.ventMode==='manual'?air.ach:root.HopeCO2Math.openingACH(air.windows,air.doors,air.weather,air.wind),
      compareAch:root.HopeCO2Math.openingACH([true,false,true,false],[false,false],air.weather,air.wind)};
  }
  function readRain() {
    const water = root.HopeRainModel.getStorage();
    for(const id of ['RT01','RT02','RT03']) {state.rain[`fill_${id}`]=water.initial[id];state.rain[`use_${id}`]=water.dailyByTank[id];}
  }
  function makeDialog() {
    if (dialog) return;
    dialog=doc.createElement('dialog');dialog.id='hopeBuildingPerformance';dialog.setAttribute('translate','no');dialog.setAttribute('aria-labelledby','hopePerformanceTitle');dialog.setAttribute('aria-modal','true');
    doc.body.append(dialog);
    dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
    for(const type of ['keydown','keyup'])dialog.addEventListener(type,event=>{event.stopPropagation();});
    dialog.addEventListener('click',event=>{
      const action=event.target.closest('[data-perf-action]')?.dataset.perfAction;
      if(action==='close')close();
      if(action==='share')shareStudy();
      if(action==='retry')open(state.topic);
      if(action==='read'){if(state.topic==='ventilation')readAir();if(state.topic==='rain')readRain();render();save();}
      if(action==='example'){state.daylight={outside:10000,readings:[500,300,220,400,240,180,300,160,100],example:true};render();save();}
      if(action==='clear'){state.daylight=clone(defaults.daylight);render();save();}
      if(action==='air')applyAir();
      if(action==='rain')applyRain();
      if(action==='evac'){close({restoreFocus:false});root.hopeEvacuation.open();}
      if(action==='sun'){close({restoreFocus:false});root.hopeProgressiveLoading.openSimulation('sun');}
    });
    dialog.addEventListener('input',event=>{
      const input=event.target;
      if(input.matches('[data-perf-field]')) state[state.topic][input.dataset.perfField]=input.value===''?null:Number(input.value);
      else if(input.matches('[data-perf-reading]')) state.daylight.readings[Number(input.dataset.perfReading)]=input.value===''?null:Number(input.value);
      else return;
      renderResults();save();
    });
    dialog.addEventListener('change',event=>{
      if(event.target.id==='hopePerformanceTopic'){state.topic=event.target.value;render();save();dialog.querySelector('#hopePerformanceTopic').focus();}
      if(event.target.id==='hopePerformanceRoom'){state.room=Number(event.target.value);state.acoustics.treatment=Math.min(state.acoustics.treatment,Math.floor(surfaceArea(room())*10)/10);render();save();dialog.querySelector('#hopePerformanceRoom').focus();}
      if(event.target.id==='hopePerformanceFrequency'){state.acoustics.frequency=Number(event.target.value);renderResults();save();}
    });
    root.addEventListener('resize',()=>{if(dialog.open)drawCharts();});
  }
  function button(action,label) {return `<button type="button" data-perf-action="${action}">${escape(text(label))}</button>`;}
  function fieldsHTML(topic) {
    return (definitions[topic]||[]).map(([key,label,unit,min,max,step,tank])=>{
      const title=(tank?tank+' · ':'')+text(label),value=state[topic][key];
      if(topic==='acoustics'&&key==='treatment')max=Math.floor(surfaceArea(room())*10)/10;
      return `<label class="perfField"><span>${escape(title)}${unit?` <small>${escape(unit)}</small>`:''}</span><input type="number" data-perf-field="${key}" value="${value??''}" min="${min}" max="${max}" step="${step}" ${topic==='daylight'?'':'required'} aria-description="${min} – ${max}${unit?' '+unit:''}"></label>`;
    }).join('');
  }
  function render() {
    if(!dialog || !rooms.length) return;
    const focus=doc.activeElement?.dataset?.perfField;
    const topic=state.topic,r=room(),[method,url]=methods[topic];
    dialog.innerHTML=`<header class="perfHeader"><div><h2 id="hopePerformanceTitle">${escape(text('title'))}</h2><p>${escape(text('intro'))}</p></div><div class="perfHeaderActions">${button('share','share')}${button('close','close')}</div></header>
      <div class="perfChooser"><label>${escape(text('title'))}<select id="hopePerformanceTopic">${topics.map(key=>`<option value="${key}" ${key===topic?'selected':''}>${escape(text(key))}</option>`).join('')}</select></label>${roomTopics.has(topic)?`<label>${escape(text('room'))}<select id="hopePerformanceRoom">${rooms.map((item,i)=>`<option value="${i}" ${state.room===i?'selected':''}>${escape(roomName(item))}</option>`).join('')}</select></label>`:''}</div>
      ${roomTopics.has(topic)?`<p class="perfGeometry">${escape(text('modelGeometry',{area:format(r.area),volume:format(r.volume)}))}</p>`:''}
      <div class="perfLayout"><section class="perfInputs"><h3>${escape(text('inputs'))}</h3>${['solar','thermal','acoustics'].includes(topic)?`<p>${escape(text('scenarioNote'))}</p>`:''}
        ${topic==='evacuation'?`<p>${escape(text('noRuns'))}</p>${button('evac','openEvac')}`:fieldsHTML(topic)}
        ${topic==='acoustics'?`<label class="perfField"><span>${escape(text('frequency'))}</span><select id="hopePerformanceFrequency">${[500,1000,2000].map(hz=>`<option value="${hz}" ${state.acoustics.frequency===hz?'selected':''}>${hz} Hz</option>`).join('')}</select></label>`:''}
        ${['ventilation','rain'].includes(topic)?button('read','refresh'):''}
        ${topic==='daylight'?`<div class="perfActions">${button('example','example')}${button('clear','clear')}</div>`:''}
      </section><section class="perfResults" aria-label="${escape(text('results'))}"><h3>${escape(text(topic))}</h3><div id="hopePerformanceResults"></div></section></div>
      <details class="perfMethod"><summary>${escape(text('assumptions'))}</summary><p>${escape(text(method))}</p>${topic==='solar'?`<p>${escape(text('solarBasis'))}</p>`:''}${roomTopics.has(topic)?`<p>${escape(text('geometryNote'))}</p>`:''}${url?`<a href="${url}" target="_blank" rel="noopener noreferrer">${escape(text('source'))}</a>`:''}</details><p class="perfStorage" id="hopePerformanceStorage"></p>`;
    content=dialog.querySelector('#hopePerformanceResults');status=dialog.querySelector('#hopePerformanceStorage');
    status.textContent=text(persistent?'saved':'temporary');renderResults();
    if(focus)dialog.querySelector(`[data-perf-field="${focus}"]`)?.focus();
  }
  function metric(label,value,unit='') {
    return `<div class="perfMetric"><span>${escape(text(label))}</span><strong>${escape(value)}${unit?` <small>${escape(unit)}</small>`:''}</strong></div>`;
  }
  function table(headers,rows) {
    return `<div class="perfTable"><table><thead><tr>${headers.map(h=>`<th scope="col">${escape(text(h))}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map((cell,i)=>`<${i?'td':'th scope="row"'}>${escape(cell)}</${i?'td':'th'}>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function addChart(points,lines,xKey,xLabel,unit) {
    const i=charts.length;charts.push({points,lines,xKey,xLabel,unit});
    return `<div class="perfLegend">${lines.map((line,j)=>`<span><i style="background:${j?'#a66323':'#186a5a'}"></i>${escape(text(line.label))}</span>`).join('')}</div><canvas class="perfChart" data-perf-chart="${i}" role="img" aria-label="${escape(text('chart')+' · '+unit)}"></canvas>`;
  }
  function renderVentilation() {
    const p=state.ventilation,r=room();
    const params={volume:r.volume,occupants:p.people,generation:p.generation,outdoor:p.outdoorCO2,initial:p.initialCO2,duration:p.duration};
    const a=root.HopeCO2Math.series({...params,ach:p.ach}),b=root.HopeCO2Math.series({...params,ach:p.compareAch});
    const scenarios=[['current',p.ach,a],['comparison',p.compareAch,b]];
    content.innerHTML=`<div class="perfMetrics">${metric('finalCO2',format(a.at(-1).ppm,0),'ppm')}${metric('comparison',format(b.at(-1).ppm,0),'ppm')}</div>`+
      addChart(a.map((point,i)=>({minute:point.minutes,a:point.ppm,b:b[i].ppm})),[{key:'a',label:'current'},{key:'b',label:'comparison'}],'minute','minutes','ppm')+
      table(['results','ach','airflow','perPerson'],scenarios.map(([label,ach])=>{const flow=math.ventilation({volume:r.volume,ach,occupants:p.people});return [text(label),format(ach,2)+' h⁻¹',format(flow.flow,0)+' m³/h',format(flow.perPerson,1)+' L/s'];}))+button('air','applyAir');
  }
  function renderSolar() {
    const result=math.solarDay(state.solar);
    content.innerHTML=`<div class="perfMetrics">${metric('generated',format(result.generated),'kWh')}${metric('demand',format(result.demand),'kWh')}${metric('unmet',format(result.unmet),'kWh')}${metric('finalCharge',format(result.stored),'kWh')}</div>`+
      addChart(result.points,[{key:'pv',label:'pvPower'},{key:'load',label:'load'}],'hour','time','kW')+
      addChart(result.points,[{key:'charge',label:'charge'}],'hour','time','%')+
      `<div class="perfMetrics perfSecondary">${metric('energyUnused',format(result.unused),'kWh')}${metric('batteryLoss',format(result.losses),'kWh')}</div>`;
  }
  function renderThermal() {
    const p={...state.thermal,volume:room().volume},a=math.temperature(p),b=math.temperature({...p,ach:p.compareAch});
    content.innerHTML=`<div class="perfMetrics">${metric('finalTemp',format(a.final),'°C')}${metric('comparison',format(b.final),'°C')}</div>`+
      addChart(a.points.map((point,i)=>({hour:point.hour,a:point.value,b:b.points[i].value})),[{key:'a',label:'current'},{key:'b',label:'comparison'}],'hour','hours','°C')+
      table(['results','ach','heatTransfer'],[['current',p.ach,a.transfer],['comparison',p.compareAch,b.transfer]].map(([label,ach,h])=>[text(label),format(ach,1)+' h⁻¹',format(h,0)+' W/K']));
  }
  function renderRain() {
    const capacities=root.HopeRainModel.getStorage().capacities;
    const results=['RT01','RT02','RT03'].map(id=>({id,...math.reserve({capacity:capacities[id],fill:state.rain[`fill_${id}`],dailyUse:state.rain[`use_${id}`],days:state.rain.days})}));
    content.innerHTML=`<div class="perfMetrics">${metric('stored',format(results.reduce((n,r)=>n+r.stored,0),0),'L')}${metric('shortage',format(results.reduce((n,r)=>n+r.unmet,0),0),'L')}</div>`+
      table(['tank','initialFill','stored','daysLeft'],results.map(r=>[r.id+' · '+format(capacities[r.id],0)+' L',format(r.initial,0)+' L',format(r.stored,0)+' L',r.daysLeft===null?text('setUse'):format(r.daysLeft,1)+' '+text('days')]))+button('rain','applyRain');
  }
  function renderEvacuation() {
    const runs=root.hopeEvacuation.getRuns().slice(-9);
    content.innerHTML=runs.length?table(['run','doors','people','clearance','assembled','waiting'],runs.map((r,i)=>[
      `${i+1} · ${text(r.matchesCurrent?'sameSettings':'otherSettings')}`,
      text(r.settings.exits),format(r.total,0),format(r.classroomsCleared,1)+' s',r.complete===false?text('incomplete'):format(r.lastArrival,1)+' s',format(r.peakDoorWaiting,0)
    ])):`<p>${escape(text('noRuns'))}</p>`;
    content.innerHTML+=button('evac','openEvac');
  }
  function renderDaylight() {
    const p=state.daylight;
    let result;
    const validReadings=p.readings.every(value=>value===null||(Number.isFinite(value)&&value>=0&&value<=200000));
    if(p.outside!==null&&validReadings)result=math.daylight(p);
    const maximum=Math.max(1,...p.readings.filter(Number.isFinite));
    const grid=p.readings.map((value,i)=>`<label class="perfReading" style="--reading-strength:${value===null?0:.1+.5*value/maximum}"><span>${escape(text('sample',{n:i+1}))}</span><input type="number" data-perf-reading="${i}" min="0" max="200000" step="1" value="${value??''}" aria-label="${escape(text('sample',{n:i+1})+' · lx')}"><small>lx${result?.factors[i]!==null&&result?.factors[i]!==undefined?' · '+format(result.factors[i],2)+'%':''}</small></label>`).join('');
    content.innerHTML=`${p.example?`<p class="perfExample">${escape(text('exampleActive'))}</p>`:''}<p>${escape(text('ninePoints'))}</p><div class="perfRoomFront">${escape(text('front'))}</div><div class="perfDaylightGrid">${grid}</div>`+
      (result?.count?`<div class="perfMetrics">${metric('averageLux',format(result.mean,0),'lx')}${metric('daylightFactor',format(result.factor,2),'%')}${metric('uniformity',format(result.uniformity,2))}</div>`:`<p>${escape(text(validReadings?'enterReadings':'invalid'))}</p>`)+button('sun','openSun');
  }
  function renderAcoustics() {
    const r=room(),surfaces=surfaceArea(r);
    const result=math.acoustics({...state.acoustics,volume:r.volume,surfaces});
    content.innerHTML=`<div class="perfMetrics">${metric('beforeTreatment',result.timeBefore===null?text('noAbsorption'):format(result.timeBefore,2),'s')}${metric('afterTreatment',result.timeAfter===null?text('noAbsorption'):format(result.timeAfter,2),'s')}</div>`+
      table(['results','effectiveAbsorption'],[['beforeTreatment',result.before],['afterTreatment',result.after]].map(([label,a])=>[text(label),format(a,1)+' m²']));
    if(result.timeBefore!==null&&result.timeAfter!==null){
      const maxTime=Math.max(result.timeBefore,result.timeAfter);
      content.innerHTML+=addChart(Array.from({length:61},(_,i)=>({second:maxTime*i/60,a:-60*maxTime*i/60/result.timeBefore,b:-60*maxTime*i/60/result.timeAfter})),[{key:'a',label:'beforeTreatment'},{key:'b',label:'afterTreatment'}],'second','duration','dB');
    }
  }
  function renderResults() {
    if(!content)return;
    charts.length=0;
    // Keep the active measurement field when repainting its surrounding grid.
    const reading=doc.activeElement?.dataset?.perfReading;
    const value=reading!==undefined?doc.activeElement.value:null;
    const selected=doc.activeElement;
    const renderers={ventilation:renderVentilation,solar:renderSolar,thermal:renderThermal,rain:renderRain,evacuation:renderEvacuation,daylight:renderDaylight,acoustics:renderAcoustics};
    const invalid=[...dialog.querySelectorAll('[data-perf-field]')].some(input=>!input.checkValidity());
    try {
      if(invalid)throw new RangeError('Invalid field');
      renderers[state.topic]();
      drawCharts();
      if(reading!==undefined){const input=content.querySelector(`[data-perf-reading="${reading}"]`);if(input){input.value=value;input.focus({preventScroll:true});}}
    } catch { content.innerHTML=`<p class="perfError" role="status">${escape(text('invalid'))}</p>`; if(selected?.isConnected)selected.focus({preventScroll:true}); }
  }
  function drawCharts() {
    if(!content)return;
    for(const canvas of content.querySelectorAll('[data-perf-chart]')) {
      const spec=charts[Number(canvas.dataset.perfChart)],ctx=canvas.getContext('2d');if(!spec||!ctx)continue;
      const width=Math.max(260,canvas.clientWidth||500),height=200,ratio=Math.min(2,root.devicePixelRatio||1);
      canvas.width=width*ratio;canvas.height=height*ratio;ctx.scale(ratio,ratio);
      const left=44,right=14,top=20,bottom=30,plotWidth=width-left-right,plotHeight=height-top-bottom;
      const values=spec.points.flatMap(point=>spec.lines.map(line=>point[line.key]));
      const minimum=spec.unit==='°C'?Math.min(...values)-1:Math.min(0,...values),maximum=Math.max(...values,minimum+1)+(spec.unit==='°C'?1:0),span=maximum-minimum;
      const end=spec.points.at(-1)[spec.xKey]||1;
      const x=value=>left+plotWidth*value/end,y=value=>top+plotHeight*(maximum-value)/span;
      ctx.font='12px system-ui';ctx.lineWidth=1;
      for(let i=0;i<=4;i++){const value=minimum+span*i/4;ctx.strokeStyle='#dce6e0';ctx.beginPath();ctx.moveTo(left,y(value));ctx.lineTo(width-right,y(value));ctx.stroke();ctx.fillStyle='#456157';ctx.textAlign='right';ctx.fillText(format(value,maximum<10?1:0),left-6,y(value)+4);}
      ctx.textAlign='left';ctx.fillStyle='#456157';ctx.fillText(spec.unit,left,12);
      for(let i=0;i<=4;i++){const value=end*i/4;ctx.textAlign=i===0?'left':i===4?'right':'center';ctx.fillText(format(value,1),x(value),height-10);}
      for(const [i,line] of spec.lines.entries()){ctx.strokeStyle=i?'#a66323':'#186a5a';ctx.lineWidth=2.5;ctx.setLineDash(i?[6,3]:[]);ctx.beginPath();spec.points.forEach((point,j)=>{if(j===0)ctx.moveTo(x(point[spec.xKey]),y(point[line.key]));else ctx.lineTo(x(point[spec.xKey]),y(point[line.key]));});ctx.stroke();}
      ctx.setLineDash([]);
      canvas.setAttribute('aria-label',text('chart')+' · '+text(spec.xLabel)+' · '+spec.unit);
    }
  }
  function applyAir() {
    const p=state.ventilation,settings={...root.hopeAirflowCO2.getSettings(),room:state.room,occupants:p.people,generation:p.generation,outdoor:p.outdoorCO2,initial:p.initialCO2,duration:p.duration,ventMode:'manual',ach:p.compareAch};
    close({restoreFocus:false});root.hopeAirflowCO2.applySettings(settings);
  }
  function applyRain() {
    const initial={},dailyByTank={};
    for(const id of ['RT01','RT02','RT03']){initial[id]=state.rain[`fill_${id}`];dailyByTank[id]=state.rain[`use_${id}`];}
    root.HopeRainModel.configureStorage({initial,dailyByTank});close({restoreFocus:false});
    root.hopeSunSimulation.close();doc.getElementById('hopeRainButton')?.click();
  }
  async function open(topic=state.topic) {
    const aliases={airflow:'ventilation',co2:'ventilation',water:'rain',temperature:'thermal'};
    state.topic=aliases[topic]||topic;if(!topics.includes(state.topic))state.topic='solar';
    makeDialog();const request=++generation;
    if(!dialog.open){returnFocus=doc.activeElement;dialog.showModal();}
    dialog.innerHTML=`<header class="perfHeader"><h2 id="hopePerformanceTitle">${escape(text('title'))}</h2>${button('close','close')}</header><p class="perfLoading" role="status">${escape(text('loading'))}</p>`;
    root.hopeConstructionIntro?.skip?.();root.hopeSchoolTour?.stop?.();
    try {
      await root.hopeProgressiveLoading.ensure(text('title'),'simulations');
      if(request!==generation||!dialog.open)return false;
      rooms=root.hopeAirflowScene.data().rooms;
      if(!rooms.length)throw new Error('Room model unavailable');
      if(!registered){root.hopeSimulationSessions.register('performance',{isOpen:()=>dialog.open,close:()=>close({restoreFocus:false})});registered=true;}
      root.hopeSimulationSessions.activate('performance');root.hopeSunSimulation.close();root.hopeSimulationToolbar?.close?.();
      if(!restored){readAir();readRain();restored=true;}
      render();save();dialog.querySelector('#hopePerformanceTopic').focus();return true;
    } catch {
      if(request===generation&&dialog.open)dialog.innerHTML=`<header class="perfHeader"><h2 id="hopePerformanceTitle">${escape(text('title'))}</h2>${button('close','close')}</header><p class="perfLoading" role="status">${escape(text('loadError'))}</p><div class="perfActions">${button('retry','retry')}</div>`;
      return false;
    }
  }
  async function shareStudy() {
    if(!validatedState(state)){status.textContent=text('invalid');return;}
    const request=++generation,button=dialog.querySelector('[data-perf-action="share"]');
    button.disabled=true;status.textContent=text('sharing');
    try {
      await root.hopeProgressiveLoading.ensure(text('sharing'),'tools');
      if(request!==generation||!dialog.open)return;
      const captured=root.hopeShareView.capture();
      close({restoreFocus:false});root.hopeShareView.open(captured);
    } catch {
      if(request===generation&&dialog.open)status.textContent=text('shareError');
    } finally {
      if(request===generation&&dialog.open)button.disabled=false;
    }
  }
  function close({restoreFocus=true}={}) {
    generation++;
    if(!dialog?.open)return;
    dialog.close();
    if(restoreFocus){
      const target=returnFocus?.isConnected&&returnFocus.getClientRects?.().length
        ?returnFocus:doc.querySelector('#hopeSimpleToolbar [data-panel="simulations"]');
      target?.focus({preventScroll:true});
    }
  }
  function mountHub() {
    const grid=doc.querySelector('#hopeSunPanel .simTileGrid');
    if(!grid||doc.getElementById('hopePerformanceTile'))return;
    const tile=doc.createElement('button');tile.id='hopePerformanceTile';tile.type='button';tile.className='simTile';tile.setAttribute('translate','no');
    tile.innerHTML=`<span class="simTileTitle">${escape(text('title'))}</span><span class="simTileDescription">${escape(text('intro'))}</span>`;
    tile.addEventListener('click',()=>open());grid.append(tile);
  }
  root.hopeLanguage?.subscribe?.(()=>{
    if(dialog?.open&&rooms.length)render();
    const tile=doc.getElementById('hopePerformanceTile');if(tile){tile.querySelector('.simTileTitle').textContent=text('title');tile.querySelector('.simTileDescription').textContent=text('intro');}
  });
  root.hopeBuildingPerformance=Object.freeze({open,close,mountHub,validateState:validatedState,get:()=>({open:!!dialog?.open,state:clone(state)}),
    applyState(input){const valid=validatedState(input);if(!valid)return false;state=valid;restored=true;save();if(dialog?.open&&rooms.length)render();return true;}});
  mountHub();
})(typeof window !== 'undefined' ? window : globalThis);

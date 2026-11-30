/* Optional construction playback controls. Final campus geometry stays in the scene adapter. */
(function installConstructionControls(root) {
  'use strict';
  const RECORD_KEY='hope.construction.milestones.v1', RECORD_STATES={unconfirmed:'Not recorded',started:'In progress',complete:'Completed · evidence recorded'};
  const text=(v,n=1000)=>typeof v==='string'?v.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n):'';
  const validDate=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
  function createMilestoneStore({phases=[],storage=null,now=()=>new Date().toISOString()}={}) {
    const keys=new Set(phases.map(p=>p.id)), clone=v=>JSON.parse(JSON.stringify(v));let data={schema:'hope-construction-milestones',version:1,records:{}},persistent=!!storage,error='';
    function clean(v){const status=Object.hasOwn(RECORD_STATES,v?.status)?v.status:'unconfirmed',date=validDate(v?.date)?v.date:'',evidence=text(v?.evidence);return {status:status==='complete'&&(!date||evidence.length<5)?'unconfirmed':status,date,evidence,updatedAt:typeof v?.updatedAt==='string'&&Number.isFinite(Date.parse(v.updatedAt))?new Date(v.updatedAt).toISOString():null};}
    function sanitize(v){if(v?.schema!==data.schema||v.version!==1)throw Error('Choose a compatible construction record.');const out={schema:data.schema,version:1,records:{}};for(const key of keys)if(Object.hasOwn(v.records||{},key))out.records[key]=clean(v.records[key]);return out;}
    try{const raw=storage?.getItem(RECORD_KEY);if(raw)data=sanitize(JSON.parse(raw));}catch(e){persistent=false;error='Previous milestone notes could not be read. Download new notes to keep them.';}
    const get=id=>{if(!keys.has(id))throw Error('Choose a construction phase.');return clone(data.records[id]||clean(null));};
    function save(){try{if(!storage)throw Error('No storage');storage.setItem(RECORD_KEY,JSON.stringify(data));persistent=true;error='';}catch(e){persistent=false;error='Device saving is unavailable. Download the construction record to keep your notes.';}}
    function update(id,patch){const old=get(id),next=clean({...old,...patch,updatedAt:now()});if(patch.status==='complete'&&next.status!=='complete')throw Error('Add the completion date and a photo, report or measurement reference before recording completion.');data.records[id]=next;save();return clone(next);}
    function importJson(raw){if(typeof raw!=='string'||raw.length>1000000)throw Error('Choose a construction JSON file smaller than 1 MB.');const incoming=sanitize(JSON.parse(raw));Object.assign(data.records,incoming.records);save();return Object.keys(incoming.records).length;}
    function validateObject(value){if(!value||value.schema!=='hope-construction-milestones'||value.version!==1||!value.records||typeof value.records!=='object'||Array.isArray(value.records))throw Error('Choose a compatible construction record.');for(const record of Object.values(value.records))if(!record||typeof record!=='object'||Array.isArray(record))throw Error('A construction milestone record is invalid.');const raw=JSON.stringify(value);if(typeof raw!=='string'||raw.length>1000000)throw Error('Choose a construction record smaller than 1 MB.');return clone(sanitize(JSON.parse(raw)));}
    function replaceObject(value){const incoming=validateObject(value);data=incoming;save();return clone(data);}
    return {get,update,importJson,validateObject,replaceObject,exportObject:()=>clone(data),summary:()=>({completed:[...keys].filter(k=>get(k).status==='complete').length,total:keys.size}),status:()=>({persistent,error})};
  }
  root.HopeConstructionMilestoneStore={createStore:createMilestoneStore,states:{...RECORD_STATES}};
  const doc = root.document, engine = root.hopeConstructionTimeline;
  if (!doc || !engine || root.hopeConstructionControls) return;
  const phaseRecords=(engine.get()?.phases||[]).map((p,i)=>({id:'phase-'+i+'-'+String(p.name).toLowerCase().replace(/[^a-z0-9]+/g,'-'),name:p.name}));
  let local=null;try{local=root.localStorage;}catch(e){}
  const milestoneStore=createMilestoneStore({phases:phaseRecords,storage:local});
  const listeners = [];
  let playing = false, speed = 1, raf = 0, lastAdvance = null, destroyed = false, latest = null, pauseAtPhase = false, phaseHoldUntil = 0;
  const listen = (node, type, handler, options) => { if (node) { node.addEventListener(type, handler, options); listeners.push([node, type, handler, options]); } };
  const el = id => doc.getElementById(id);
  const style = doc.createElement('style');
  style.textContent = `
  #hopeSunPanel .constructionEntry{border-bottom:1px solid #d7e1d4;padding:0 0 12px;margin:0 0 12px}#hopeSunPanel .constructionEntry button{width:100%;text-align:left;font-size:12px;background:#edf3e9}#hopeSunPanel .constructionEntry button[aria-expanded=true]{background:#17614b;color:#fff}
  #hopeConstructionPanel{position:fixed;z-index:124;right:14px;top:70px;width:min(338px,calc(100vw - 24px));max-height:calc(100dvh - 84px);overflow:auto;overscroll-behavior:contain;scroll-padding-top:50px;padding:0 14px 14px;border:1px solid #acc8bc;border-radius:14px;background:#f9fcf8;color:#173a32;box-shadow:0 8px 35px #0004;box-sizing:border-box;font:12px/1.4 system-ui}
  #hopeConstructionPanel[hidden],#hopeConstructionPanel [hidden]{display:none!important}#hopeConstructionPanel .constructionHeader{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:center;gap:7px;padding:11px 0 8px;background:#f9fcf8}#hopeConstructionPanel h2{font-size:15px;margin:0}#hopeConstructionPanel button,#hopeConstructionPanel select{border:1px solid #a8beb1;border-radius:8px;color:#174c3d;background:#fff;min-height:40px;padding:8px;font:600 12px system-ui;box-sizing:border-box}#hopeConstructionPanel button{cursor:pointer}#hopeConstructionPanel button:disabled{opacity:.45;cursor:default}#hopeConstructionPanel button[aria-pressed=true]{background:#17614b;color:white}#hopeConstructionPanel button:focus-visible,#hopeConstructionPanel select:focus-visible,#hopeConstructionPanel input:focus-visible{outline:3px solid #d2aa61;outline-offset:2px}#hopeConstructionPanel .constructionClose{font-size:18px;min-width:40px}#hopeConstructionPanel .constructionSmall{font-size:10px;color:#52695e;margin:4px 0 10px}#hopeConstructionPanel .constructionPhase{border-left:3px solid #17614b;background:#edf3e9;border-radius:6px;padding:9px;margin:10px 0}#hopeConstructionPanel .constructionPhase strong{display:block;font-size:13px}#hopeConstructionPanel .constructionPhase p{font-size:11px;margin:4px 0 0;color:#52695e}#hopeConstructionPanel .constructionRow{display:flex;gap:6px;margin-top:8px}#hopeConstructionPanel .constructionRow>*{flex:1;min-width:0}#hopeConstructionPanel .constructionLine{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:10px}#hopeConstructionPanel .constructionLine output{font-weight:650;font-size:17px;font-variant-numeric:tabular-nums;color:#17614b}#hopeConstructionPanel input[type=range]{width:100%;height:30px;accent-color:#17614b;touch-action:pan-y;box-sizing:border-box}#hopeConstructionPanel .constructionCheck{display:flex;align-items:center;gap:8px;margin:12px 0 0}#hopeConstructionPanel input[type=checkbox]{width:17px;height:17px;accent-color:#17614b;margin:0}#hopeConstructionPanel .constructionCameras{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin-top:11px}#hopeConstructionPanel .constructionCameras button{font-size:10px;padding:7px 3px}#hopeConstructionPanel #hopeConstructionMessage{font-size:11px;color:#953e25;margin:9px 0 0}
  #hopeConstructionPanel .constructionEvidence{margin:12px 0;padding:10px;background:#edf3e9;border:1px solid #bfd1c2;border-radius:9px}#hopeConstructionPanel .constructionEvidence summary{cursor:pointer;font-weight:650}#hopeConstructionPanel .constructionEvidence label{display:grid;gap:4px;margin:10px 0}#hopeConstructionPanel .constructionEvidence :is(select,input,textarea){width:100%;font:inherit;box-sizing:border-box;border:1px solid #a8beb1;border-radius:7px;background:white;color:#173a32;padding:8px;min-height:40px}#hopeConstructionPanel .constructionEvidence textarea{min-height:76px;resize:vertical}#hopeConstructionPanel .constructionEvidence p{font-size:11px;color:#52695e}#hopeConstructionPanel #hopeConstructionRecordSummary{font-size:11px;padding:8px;border-radius:7px;background:#edf3e9}#hopeConstructionPanel #hopeConstructionRecordNotice{min-height:1.4em}#hopeConstructionPanel .constructionStage[data-recorded=complete]{box-shadow:inset 0 -3px #17614b}
  #hopeConstructionPanel .constructionSupport input[type=text]{width:100%;box-sizing:border-box;border:1px solid #a8beb1;border-radius:8px;background:#fff;color:#173a32;min-height:38px;padding:7px;margin:4px 0;font:12px system-ui}
  @media(max-width:700px){#hopeConstructionPanel{top:auto;bottom:max(8px,env(safe-area-inset-bottom));right:max(8px,env(safe-area-inset-right));width:calc(100vw - 16px - env(safe-area-inset-left) - env(safe-area-inset-right));max-height:66dvh;padding:0 12px 12px}#hopeConstructionPanel button,#hopeConstructionPanel select{min-height:44px}#hopeConstructionPanel input[type=range]{height:34px}#hopeConstructionPanel .constructionHeader{padding-top:8px}}
  @media(max-height:480px){#hopeConstructionPanel{top:62px;bottom:auto;width:min(338px,45vw);max-height:calc(100dvh - 70px)}}
  `;
  doc.head.appendChild(style);
  const entry = doc.createElement('section'); entry.className = 'constructionEntry';
  entry.innerHTML = '<button type="button" id="hopeConstructionStart" aria-controls="hopeConstructionPanel" aria-expanded="false">Construction Timeline →</button>';
  const simulations = el('hopeSunPanel');
  if (simulations) { const first = simulations.querySelector('h3'); if (first) simulations.insertBefore(entry, first); else simulations.appendChild(entry); }
  else (el('hopeSimulationTools') || doc.body).appendChild(entry);
  const panel = doc.createElement('section'); panel.id = 'hopeConstructionPanel'; panel.hidden = true; panel.setAttribute('aria-label', 'Construction Timeline');
  panel.innerHTML = `<div class="constructionHeader"><h2>Construction Timeline</h2><button type="button" class="constructionClose" id="hopeConstructionClose" aria-label="Close construction timeline">×</button></div>
  <p class="constructionSmall">Animation only · planned target dates<br>21 Dec 2026 – 15 Feb 2027 · actual dates to be recorded</p>
  <div class="constructionPhase"><strong id="hopeConstructionPhase"></strong><p id="hopeConstructionDescription"></p></div>
  <div class="constructionJourney"><div id="hopeConstructionStageTrack" class="constructionStageTrack" role="img" aria-label="Construction phase progression"></div><details class="constructionRoadmap"><summary>Choose a construction phase <span id="hopeConstructionStageCount"></span></summary><div id="hopeConstructionStages" class="constructionStageGrid" aria-label="Construction phases"></div></details></div>
  <label class="constructionLine" for="hopeConstructionProgress"><span>Animation sequence</span><output id="hopeConstructionPercent">0 %</output></label><input id="hopeConstructionProgress" type="range" min="0" max="100" step="0.5" value="0" aria-label="Construction sequence progress">
  <div class="constructionRow"><button type="button" id="hopeConstructionPrevious">← Phase</button><button type="button" id="hopeConstructionNext">Phase →</button></div>
  <div class="constructionRow"><button type="button" id="hopeConstructionPlay" aria-pressed="false">Play</button><select id="hopeConstructionSpeed" aria-label="Construction playback speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></div>
  <label class="constructionCheck"><input type="checkbox" id="hopeConstructionPauseAtPhase">Pause at each phase</label>
  <div class="constructionRow"><button type="button" data-construction-end="0">Before</button><button type="button" data-construction-end="100">Finished model</button></div>
  <p id="hopeConstructionRecordSummary" aria-live="polite"></p>
  <details class="constructionEvidence"><summary>Record actual construction milestones</summary><p>Playback does not record work on site. Add dated evidence for each completed phase. Records stay on this device and are excluded from shared views.</p>
  <label>Phase<select id="hopeConstructionRecordPhase"></select></label><button type="button" id="hopeConstructionRecordShown">Use phase shown in model</button>
  <label>Status<select id="hopeConstructionRecordState"><option value="unconfirmed">Not recorded</option><option value="started">In progress</option><option value="complete">Completed · evidence recorded</option></select></label>
  <label>Observation / completion date<input type="date" id="hopeConstructionRecordDate"></label>
  <label>Photo, report or measurement reference<textarea id="hopeConstructionRecordEvidence" maxlength="1000" rows="3" placeholder="Example: site photo filename and date; measured quantity; signed site report."></textarea></label>
  <button type="button" id="hopeConstructionRecordSave">Save milestone</button><div class="constructionRow"><button type="button" id="hopeConstructionRecordDownload">Download record</button><button type="button" id="hopeConstructionRecordImport">Import record</button></div><input type="file" id="hopeConstructionRecordFile" accept=".json,application/json" hidden><p id="hopeConstructionRecordNotice" role="status"></p></details>
  <label class="constructionCheck"><input type="checkbox" id="hopeConstructionCutaway">Cutaway</label>
  <div class="constructionSupport"><label class="constructionCheck"><input type="checkbox" id="hopeConstructionSupportEnabled" checked>Show supporter thank-you at completion</label><input type="text" id="hopeConstructionSupportName" maxlength="60" placeholder="Your name" aria-label="Supporter name"><input type="text" id="hopeConstructionSupportCompany" maxlength="60" placeholder="Your company (optional)" aria-label="Supporter company"></div>
  <div class="constructionCameras" aria-label="Construction camera views"><button type="button" data-construction-camera="aerial">Aerial</button><button type="button" data-construction-camera="front">Front</button><button type="button" data-construction-camera="side">Side</button><button type="button" data-construction-camera="graffiti">Wall art</button><button type="button" data-construction-camera="interior">Inside</button></div><p id="hopeConstructionMessage" role="status" hidden></p>`;
  doc.body.appendChild(panel);
  const stageControls = [], stageSegments = [];let recordMessage='';
  for(const phase of phaseRecords){const option=doc.createElement('option');option.value=phase.id;option.textContent=phase.name;el('hopeConstructionRecordPhase').appendChild(option);}
  if(phaseRecords.length)el('hopeConstructionRecordPhase').value=phaseRecords[0].id;
  function recordNotice(value){if(value!==undefined)recordMessage=value;el('hopeConstructionRecordNotice').textContent=[recordMessage,milestoneStore.status().error].filter(Boolean).join(' ');}
  function renderRecord(loadFields=false){const count=milestoneStore.summary();el('hopeConstructionRecordSummary').textContent='Actual milestones: '+count.completed+' / '+count.total+' recorded complete · animation is separate.';for(let i=0;i<stageControls.length;i++)stageControls[i].setAttribute('data-recorded',milestoneStore.get(phaseRecords[i].id).status);if(loadFields&&phaseRecords.length){const record=milestoneStore.get(el('hopeConstructionRecordPhase').value);el('hopeConstructionRecordState').value=record.status;el('hopeConstructionRecordDate').value=record.date;el('hopeConstructionRecordEvidence').value=record.evidence;}recordNotice();}

  // The engine is the sole source of phase order, labels and progress positions.
  for (const [index, phase] of (engine.get()?.phases || []).entries()) {
    const segment = doc.createElement('span'); segment.setAttribute('aria-hidden', 'true');
    el('hopeConstructionStageTrack').appendChild(segment); stageSegments.push(segment);
    const button = doc.createElement('button'); button.type = 'button'; button.className = 'constructionStage';
    button.setAttribute('data-construction-phase', String(index));
    button.setAttribute('aria-label', 'Phase ' + (index + 1) + ': ' + phase.name);
    button.title = phase.description || phase.name;
    const number = doc.createElement('span'); number.className = 'constructionStageNumber'; number.textContent = String(index + 1).padStart(2, '0');
    const name = doc.createElement('span'); name.className = 'constructionStageName'; name.textContent = phase.name;
    button.appendChild(number); button.appendChild(name); el('hopeConstructionStages').appendChild(button);
    stageControls.push(button);
    listen(button, 'click', () => { pause(); perform('setProgress', Number(phase.start)); });
  }
  el('hopeConstructionStageCount').textContent = stageControls.length + ' stages';
  function positionSupportLabel() {
    const s = engine.get(), enabled = el('hopeConstructionSupportEnabled')?.checked;
    engine.setSupportInscription?.(el('hopeConstructionSupportName')?.value,el('hopeConstructionSupportCompany')?.value,!s?.open || (!!enabled && s.progress>=100));
  }

  function message(text = '') { const node = el('hopeConstructionMessage'); node.textContent = text; node.hidden = !text; }
  function stopFrames() { if (raf) root.cancelAnimationFrame(raf); raf = 0; lastAdvance = null; playing = false; }
  function sync(provided) {
    if (destroyed) return;
    const s = provided || engine.get(); if (!s) return; latest = s;
    if (!s.open) stopFrames();
    panel.hidden = !s.open; el('hopeConstructionStart').setAttribute('aria-expanded', String(!!s.open));
    el('hopeConstructionProgress').value = Number(s.progress) || 0; el('hopeConstructionPercent').textContent = Math.round(Number(s.progress) || 0) + ' %';
    el('hopeConstructionPhase').textContent = (Number(s.phaseIndex) + 1) + ' / ' + (s.phases?.length || 12) + ' · ' + (s.phaseName || 'Construction');
    el('hopeConstructionDescription').textContent = s.phaseDescription || '';
    el('hopeConstructionDescription').hidden = !s.phaseDescription;
    const currentPhase = Number(s.phaseIndex) || 0;
    el('hopeConstructionStageTrack').setAttribute('aria-label', 'Phase ' + (currentPhase + 1) + ' of ' + stageControls.length + ': ' + (s.phaseName || 'Construction'));
    for (let i = 0; i < stageControls.length; i++) {
      const status = i < currentPhase ? 'complete' : i === currentPhase ? 'current' : 'upcoming';
      stageSegments[i].setAttribute('data-stage-status', status);
      stageControls[i].setAttribute('data-stage-status', status);
      stageControls[i].setAttribute('aria-current', i === currentPhase ? 'step' : 'false');
    }
    el('hopeConstructionCutaway').checked = !!s.cutaway;
    el('hopeConstructionPrevious').disabled = Number(s.progress) <= 0; el('hopeConstructionNext').disabled = Number(s.progress) >= 100;
    el('hopeConstructionPlay').textContent = playing ? 'Pause' : Number(s.progress) >= 100 ? 'Replay' : Number(s.progress) > 0 ? 'Resume' : 'Play'; el('hopeConstructionPlay').setAttribute('aria-pressed', String(playing)); el('hopeConstructionSpeed').value = String(speed);
    el('hopeConstructionPauseAtPhase').checked = pauseAtPhase;
    panel.querySelectorAll('[data-construction-end]').forEach(b => b.setAttribute('aria-pressed', String(Math.abs(Number(b.dataset.constructionEnd) - Number(s.progress)) < .01)));
    panel.querySelectorAll('[data-construction-camera]').forEach(b => b.setAttribute('aria-pressed', String(s.camera === b.dataset.constructionCamera)));
    positionSupportLabel();renderRecord();
  }
  function perform(method, ...args) {
    if (destroyed || typeof engine[method] !== 'function') return;
    message();
    try { const result = engine[method](...args); sync(); return result; }
    catch (e) { stopFrames(); sync(); message(e?.message || 'This action could not be completed.'); }
  }
  function pause() { stopFrames(); sync(); return get(); }
  function open() {
    if (destroyed) return;
    root.hopeSimulationSessions?.activate('construction');
    stopFrames(); root.hopeSunSimulation?.close?.(); root.hopeSimulationToolbar?.close?.();
    perform('open'); if(engine.get().open)el('hopeConstructionClose')?.focus?.(); return get();
  }
  function close(focus = false) { if (destroyed) return; stopFrames(); perform('close'); if (focus) el('hopeSimulationsButton')?.focus?.(); return get(); }
  function frame(now) {
    if (destroyed || !playing || !engine.get().open || doc.hidden) { pause(); return; }
    raf = root.requestAnimationFrame(frame);
    if (lastAdvance === null) { lastAdvance = now; return; }
    if (now < phaseHoldUntil) { lastAdvance = now; return; }
    if (now - lastAdvance < 250) return;
    const dt = Math.min(.75, (now - lastAdvance) / 1000); lastAdvance = now;
    const state = engine.get(), nextPhase = (state.phases || []).map(p => Number(p.start)).find(v => Number.isFinite(v) && v > Number(state.progress) + .0001);
    // Always show the next phase, even when a slow frame spans several phases.
    const boundary = nextPhase === undefined ? 100 : nextPhase;
    const value = Math.min(100, boundary, Number(state.progress) + dt * 5 * speed);
    if (value >= 100 || (pauseAtPhase && value >= boundary)) stopFrames();
    else if (value >= boundary) phaseHoldUntil = now + 650;
    perform('setProgress', value);
  }
  function play(value) {
    if (destroyed || doc.hidden) return get();
    if (value !== undefined && [0.5, 1, 2].includes(Number(value))) speed = Number(value);
    if (!engine.get().open) open();
    if (!engine.get().open) return get();
    if (engine.get().progress >= 100) perform('setProgress', 0);
    stopFrames(); phaseHoldUntil = 0; playing = true; sync(); raf = root.requestAnimationFrame(frame); return get();
  }
  function stepPhase(direction) {
    pause(); const s = engine.get(), points = (s.phases || []).map(p => Number(p.start)).filter(Number.isFinite);
    const point = direction > 0 ? points.find(v => v > s.progress + .01) : points.slice().reverse().find(v => v < s.progress - .01);
    perform('setProgress', point === undefined ? direction > 0 ? 100 : 0 : point);
  }
  function get() { return Object.freeze({ ...(engine.get() || {}), playing, speed, pauseAtPhase }); }
  listen(el('hopeConstructionRecordPhase'),'change',()=>renderRecord(true));
  listen(el('hopeConstructionRecordShown'),'click',()=>{const i=Number(engine.get()?.phaseIndex)||0;if(phaseRecords[i])el('hopeConstructionRecordPhase').value=phaseRecords[i].id;renderRecord(true);});
  listen(el('hopeConstructionRecordSave'),'click',()=>{try{milestoneStore.update(el('hopeConstructionRecordPhase').value,{status:el('hopeConstructionRecordState').value,date:el('hopeConstructionRecordDate').value,evidence:el('hopeConstructionRecordEvidence').value});renderRecord(true);recordNotice('Milestone saved'+(milestoneStore.status().persistent?' on this device.':' for this session.'));}catch(e){recordNotice(e.message);}});
  listen(el('hopeConstructionRecordDownload'),'click',()=>{let url;try{url=root.URL.createObjectURL(new Blob([JSON.stringify(milestoneStore.exportObject(),null,2)],{type:'application/json'}));const a=doc.createElement('a');a.href=url;a.download='HOPE_NYO_Construction_Record_'+new Date().toISOString().slice(0,10)+'.json';doc.body.appendChild(a);a.click();a.remove();root.setTimeout(()=>root.URL.revokeObjectURL(url),1000);recordNotice('Construction record download prepared.');}catch(e){if(url)root.URL.revokeObjectURL(url);recordNotice('Could not prepare the download. Try again.');}});
  listen(el('hopeConstructionRecordImport'),'click',()=>el('hopeConstructionRecordFile').click());
  listen(el('hopeConstructionRecordFile'),'change',async()=>{const file=el('hopeConstructionRecordFile').files?.[0];if(!file)return;try{if(file.size>1000000)throw Error('Choose a construction JSON file smaller than 1 MB.');const count=milestoneStore.importJson(await file.text());renderRecord(true);recordNotice(count+' milestone records imported. Matching phases were updated.');}catch(e){recordNotice(e.message);}finally{el('hopeConstructionRecordFile').value='';}});
  listen(el('hopeConstructionStart'), 'click', open);
  listen(el('hopeConstructionClose'), 'click', () => close(true));
  listen(el('hopeConstructionProgress'), 'input', e => { const value = Number(e.target.value); pause(); perform('setProgress', value); });
  listen(el('hopeConstructionPrevious'), 'click', () => stepPhase(-1)); listen(el('hopeConstructionNext'), 'click', () => stepPhase(1));
  listen(el('hopeConstructionPlay'), 'click', () => playing ? pause() : play());
  listen(el('hopeConstructionPauseAtPhase'), 'change', e => { pauseAtPhase = !!e.target.checked; sync(); });
  listen(el('hopeConstructionSpeed'), 'change', e => { const value = Number(e.target.value); if ([.5, 1, 2].includes(value)) speed = value; sync(); });
  listen(el('hopeConstructionCutaway'), 'change', e => perform('setCutaway', e.target.checked));
  for (const id of ['hopeConstructionSupportEnabled','hopeConstructionSupportName','hopeConstructionSupportCompany']) listen(el(id), 'input', positionSupportLabel);
  listen(panel, 'click', e => { const target = e.target.closest?.('button'); if (!target) return; if (target.dataset.constructionEnd !== undefined) { pause(); perform('setProgress', Number(target.dataset.constructionEnd)); } if (target.dataset.constructionCamera) perform('setCamera', target.dataset.constructionCamera); });
  listen(panel, 'keydown', e => e.stopPropagation());
  listen(root, 'keydown', e => { if (e.key === 'Escape' && engine.get().open) { e.preventDefault(); e.stopImmediatePropagation(); close(true); } }, true);
  listen(doc, 'visibilitychange', () => { if (doc.hidden) pause(); }); listen(root, 'pagehide', pause);
  function leaveForPhoto(event) {
    const state = engine.get(); if (!state.open) return;
    close();
    // Restoring an already-open Photos panel is the requested destination;
    // its ordinary toggle must not immediately close it again.
    if (state.priorPhotoOpen) { event.preventDefault(); event.stopImmediatePropagation(); }
  }
  function leaveForPanel() {
    const state = engine.get(); if (!state.open) return;
    close();
    // A different panel was requested, so leave any restored Photos view
    // before its existing observer can dismiss that destination panel.
    if (state.priorPhotoOpen) el('closeCompare')?.click?.();
  }
  for (const id of ['hopeSimulationsButton', 'hopeRainButton', 'hopeLightButton', 'learnPhotos']) listen(el(id), 'click', leaveForPanel, true);
  for (const id of ['compareTool', 'v8Photos']) listen(el(id), 'click', leaveForPhoto, true);
  for (const button of doc.querySelectorAll('[data-workspace]')) if (button.dataset.workspace === 'compare') listen(button, 'click', leaveForPhoto, true);
  const unsubscribe = engine.subscribe?.(sync);
  root.hopeConstructionControls = Object.freeze({ get, open, close, play, pause, stepPhase, positionSupportLabel, milestones:{get:milestoneStore.get,summary:milestoneStore.summary,exportObject:milestoneStore.exportObject,validateObject:milestoneStore.validateObject,replaceObject(value){const result=milestoneStore.replaceObject(value);renderRecord(true);return result;},status:milestoneStore.status},
    destroy() { if (destroyed) return; close(); unsubscribe?.(); unregisterSession?.(); listeners.forEach(args => args[0].removeEventListener(args[1], args[2], args[3])); destroyed = true; entry.remove(); panel.remove(); style.remove(); }
  });
  const unregisterSession=root.hopeSimulationSessions?.register('construction',{isOpen:()=>engine.get().open,close:()=>close(false)});
  renderRecord(true);sync();
})(typeof window !== 'undefined' ? window : globalThis);

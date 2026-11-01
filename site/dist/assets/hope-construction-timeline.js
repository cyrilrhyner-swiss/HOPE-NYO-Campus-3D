/* Optional construction playback controls. Final campus geometry stays in the scene adapter. */
(function installConstructionControls(root) {
  'use strict';
  const doc = root.document, engine = root.hopeConstructionTimeline;
  if (!doc || !engine || root.hopeConstructionControls) return;
  const listeners = [];
  let playing = false, speed = 1, raf = 0, lastAdvance = null, destroyed = false, latest = null;
  const listen = (node, type, handler, options) => { if (node) { node.addEventListener(type, handler, options); listeners.push([node, type, handler, options]); } };
  const el = id => doc.getElementById(id);
  const style = doc.createElement('style');
  style.textContent = `
  #hopeSunPanel .constructionEntry{border-bottom:1px solid #d7e1d4;padding:0 0 12px;margin:0 0 12px}#hopeSunPanel .constructionEntry button{width:100%;text-align:left;font-size:12px;background:#edf3e9}#hopeSunPanel .constructionEntry button[aria-expanded=true]{background:#17614b;color:#fff}
  #hopeConstructionPanel{position:fixed;z-index:124;right:14px;top:70px;width:min(338px,calc(100vw - 24px));max-height:calc(100dvh - 84px);overflow:auto;overscroll-behavior:contain;scroll-padding-top:50px;padding:0 14px 14px;border:1px solid #acc8bc;border-radius:14px;background:#f9fcf8;color:#173a32;box-shadow:0 8px 35px #0004;box-sizing:border-box;font:12px/1.4 system-ui}
  #hopeConstructionPanel[hidden],#hopeConstructionPanel [hidden]{display:none!important}#hopeConstructionPanel .constructionHeader{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:center;gap:7px;padding:11px 0 8px;background:#f9fcf8}#hopeConstructionPanel h2{font-size:15px;margin:0}#hopeConstructionPanel button,#hopeConstructionPanel select{border:1px solid #a8beb1;border-radius:8px;color:#174c3d;background:#fff;min-height:40px;padding:8px;font:600 12px system-ui;box-sizing:border-box}#hopeConstructionPanel button{cursor:pointer}#hopeConstructionPanel button:disabled{opacity:.45;cursor:default}#hopeConstructionPanel button[aria-pressed=true]{background:#17614b;color:white}#hopeConstructionPanel button:focus-visible,#hopeConstructionPanel select:focus-visible,#hopeConstructionPanel input:focus-visible{outline:3px solid #d2aa61;outline-offset:2px}#hopeConstructionPanel .constructionClose{font-size:18px;min-width:40px}#hopeConstructionPanel .constructionSmall{font-size:10px;color:#52695e;margin:4px 0 10px}#hopeConstructionPanel .constructionPhase{border-left:3px solid #17614b;background:#edf3e9;border-radius:6px;padding:9px;margin:10px 0}#hopeConstructionPanel .constructionPhase strong{display:block;font-size:13px}#hopeConstructionPanel .constructionPhase p{font-size:11px;margin:4px 0 0;color:#52695e}#hopeConstructionPanel .constructionRow{display:flex;gap:6px;margin-top:8px}#hopeConstructionPanel .constructionRow>*{flex:1;min-width:0}#hopeConstructionPanel .constructionLine{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:10px}#hopeConstructionPanel .constructionLine output{font-weight:650;font-size:17px;font-variant-numeric:tabular-nums;color:#17614b}#hopeConstructionPanel input[type=range]{width:100%;height:30px;accent-color:#17614b;touch-action:pan-y;box-sizing:border-box}#hopeConstructionPanel .constructionCheck{display:flex;align-items:center;gap:8px;margin:12px 0 0}#hopeConstructionPanel input[type=checkbox]{width:17px;height:17px;accent-color:#17614b;margin:0}#hopeConstructionPanel .constructionCameras{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-top:11px}#hopeConstructionPanel .constructionCameras button{font-size:10px;padding:7px 3px}#hopeConstructionPanel #hopeConstructionMessage{font-size:11px;color:#953e25;margin:9px 0 0}
  #hopeConstructionPanel .constructionSupport input[type=text]{width:100%;box-sizing:border-box;border:1px solid #a8beb1;border-radius:8px;background:#fff;color:#173a32;min-height:38px;padding:7px;margin:4px 0;font:12px system-ui}
  #hopeConstructionSupportSign{position:absolute;z-index:8;max-width:190px;padding:8px 12px;background:#fff9e5e8;border:1px solid #bf9859;border-radius:7px;box-shadow:0 4px 14px #0003;color:#194b3a;font:600 11px/1.3 system-ui;text-align:center;transform:translate(-50%,-50%);pointer-events:none;white-space:normal}#hopeConstructionSupportSign strong{display:block;color:#905a21;margin-top:3px;overflow-wrap:anywhere}#hopeConstructionSupportSign[hidden]{display:none!important}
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
  <p class="constructionSmall">Illustrative sequence · target dates<br>21 Dec 2026 – 15 Feb 2027</p>
  <div class="constructionPhase"><strong id="hopeConstructionPhase"></strong><p id="hopeConstructionDescription"></p></div>
  <div class="constructionJourney"><div id="hopeConstructionStageTrack" class="constructionStageTrack" role="img" aria-label="Construction phase progression"></div><details class="constructionRoadmap"><summary>Choose a construction phase <span id="hopeConstructionStageCount"></span></summary><div id="hopeConstructionStages" class="constructionStageGrid" aria-label="Construction phases"></div></details></div>
  <label class="constructionLine" for="hopeConstructionProgress"><span>Sequence</span><output id="hopeConstructionPercent">0 %</output></label><input id="hopeConstructionProgress" type="range" min="0" max="100" step="0.5" value="0" aria-label="Construction sequence progress">
  <div class="constructionRow"><button type="button" id="hopeConstructionPrevious">← Phase</button><button type="button" id="hopeConstructionNext">Phase →</button></div>
  <div class="constructionRow"><button type="button" id="hopeConstructionPlay" aria-pressed="false">Play</button><select id="hopeConstructionSpeed" aria-label="Construction playback speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></div>
  <div class="constructionRow"><button type="button" data-construction-end="0">Before</button><button type="button" data-construction-end="100">Complete</button></div>
  <label class="constructionCheck"><input type="checkbox" id="hopeConstructionCutaway">Cutaway</label>
  <div class="constructionSupport"><label class="constructionCheck"><input type="checkbox" id="hopeConstructionSupportEnabled" checked>Show supporter thank-you at completion</label><input type="text" id="hopeConstructionSupportName" maxlength="60" placeholder="Your name" aria-label="Supporter name"><input type="text" id="hopeConstructionSupportCompany" maxlength="60" placeholder="Your company (optional)" aria-label="Supporter company"></div>
  <div class="constructionCameras" aria-label="Construction camera views"><button type="button" data-construction-camera="aerial">Aerial</button><button type="button" data-construction-camera="front">Front</button><button type="button" data-construction-camera="side">Side</button><button type="button" data-construction-camera="interior">Inside</button></div><p id="hopeConstructionMessage" role="status" hidden></p>`;
  doc.body.appendChild(panel);
  const stageControls = [], stageSegments = [];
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
  const supportSign = doc.createElement('div'); supportSign.id = 'hopeConstructionSupportSign'; supportSign.hidden = true;
  const supportTitle = doc.createElement('span'); supportTitle.textContent = 'Thank you for your support!';
  const supportName = doc.createElement('strong'); supportSign.appendChild(supportTitle); supportSign.appendChild(supportName);
  (el('label-layer') || doc.body).appendChild(supportSign);
  function positionSupportLabel() {
    const s = engine.get(), enabled = el('hopeConstructionSupportEnabled')?.checked;
    const p = enabled && s?.open && s.progress >= 100 ? engine.projectSupportAnchor?.() : null;
    supportSign.hidden = !p || !Number.isFinite(p.x) || !Number.isFinite(p.y) || (Number.isFinite(p.z) && p.z < .1);
    if (!supportSign.hidden) {supportSign.style.left=p.x+'px';supportSign.style.top=p.y+'px';}
    const person = String(el('hopeConstructionSupportName')?.value || '').trim().slice(0,60);
    const company = String(el('hopeConstructionSupportCompany')?.value || '').trim().slice(0,60);
    supportName.textContent = [person,company].filter(Boolean).join(' · ') || 'Your name / company';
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
    el('hopeConstructionPlay').textContent = playing ? 'Pause' : 'Play'; el('hopeConstructionPlay').setAttribute('aria-pressed', String(playing)); el('hopeConstructionSpeed').value = String(speed);
    panel.querySelectorAll('[data-construction-end]').forEach(b => b.setAttribute('aria-pressed', String(Math.abs(Number(b.dataset.constructionEnd) - Number(s.progress)) < .01)));
    panel.querySelectorAll('[data-construction-camera]').forEach(b => b.setAttribute('aria-pressed', String(s.camera === b.dataset.constructionCamera)));
    positionSupportLabel();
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
    if (now - lastAdvance < 250) return;
    const dt = Math.min(.75, (now - lastAdvance) / 1000); lastAdvance = now;
    const value = Math.min(100, engine.get().progress + dt * 5 * speed);
    if (value >= 100) stopFrames();
    perform('setProgress', value);
  }
  function play(value) {
    if (destroyed || doc.hidden) return get();
    if (value !== undefined && [0.5, 1, 2].includes(Number(value))) speed = Number(value);
    if (!engine.get().open) open();
    if (!engine.get().open) return get();
    if (engine.get().progress >= 100) perform('setProgress', 0);
    stopFrames(); playing = true; sync(); raf = root.requestAnimationFrame(frame); return get();
  }
  function stepPhase(direction) {
    pause(); const s = engine.get(), points = (s.phases || []).map(p => Number(p.start)).filter(Number.isFinite);
    const point = direction > 0 ? points.find(v => v > s.progress + .01) : points.slice().reverse().find(v => v < s.progress - .01);
    perform('setProgress', point === undefined ? direction > 0 ? 100 : 0 : point);
  }
  function get() { return Object.freeze({ ...(engine.get() || {}), playing, speed }); }
  listen(el('hopeConstructionStart'), 'click', open);
  listen(el('hopeConstructionClose'), 'click', () => close(true));
  listen(el('hopeConstructionProgress'), 'input', e => { const value = Number(e.target.value); pause(); perform('setProgress', value); });
  listen(el('hopeConstructionPrevious'), 'click', () => stepPhase(-1)); listen(el('hopeConstructionNext'), 'click', () => stepPhase(1));
  listen(el('hopeConstructionPlay'), 'click', () => playing ? pause() : play());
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
  root.hopeConstructionControls = Object.freeze({ get, open, close, play, pause, stepPhase, positionSupportLabel,
    destroy() { if (destroyed) return; close(); unsubscribe?.(); unregisterSession?.(); listeners.forEach(args => args[0].removeEventListener(args[1], args[2], args[3])); destroyed = true; entry.remove(); panel.remove(); supportSign.remove(); style.remove(); }
  });
  const unregisterSession=root.hopeSimulationSessions?.register('construction',{isOpen:()=>engine.get().open,close:()=>close(false)});
  sync();
})(typeof window !== 'undefined' ? window : globalThis);

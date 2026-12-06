/* HOPE Sun & Shadow: independent UI/state lifecycle. Solar math is in hope-solar-math.js. */
(function installHopeSunSimulation(root) {
  'use strict';
  if (root.hopeSunSimulation || !root.document) return;
  const doc = root.document;
  const projectReference = () => root.hopeGeoReference?.get?.() || { northOffset: 68, azimuthSign: -1, calibrated: true, uncertaintyDeg: 2 };
  const location = Object.freeze({ latitude: -1.54, longitude: 30.24, timeZone: 2, ...projectReference().location, label: 'Ngarama' });
  const defaults = { enabled: false, date: new Date(Date.now() + 2 * 3600000).toISOString().slice(0, 10), minutes: 720, northOffset: projectReference().northOffset, shadows: true, speed: 15 };
  // Project calibration replaces the legacy uncalibrated browser-only offset.
  let state = { ...defaults, playing: false };
  let snapshot, raf = 0, lastAdvance = 0, destroyed = false, referenceUnsubscribe = null;
  const subscribers = new Set(), listeners = [];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const timeText = minutes => { const n = Math.round(minutes); return String(Math.floor(n / 60) % 24).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); };
  const listen = (target, type, fn, options) => { target.addEventListener(type, fn, options); listeners.push([target, type, fn, options]); };
  function calculate(candidate) {
    if (!root.HopeSolarMath?.position) throw new Error('Solar calculation could not load.');
    return root.HopeSolarMath.position({ date: candidate.date, minutes: candidate.minutes, ...location });
  }
  function publish() {
    let solar, error = '';
    try { solar = calculate(state); } catch (e) { error = e.message; solar = { altitude: 0, azimuth: 0, sunrise: 360, sunset: 1080 }; state.enabled = false; }
    const reference = projectReference();
    snapshot = Object.freeze({ ...state, ...solar, ...location, northOffset: state.northOffset, azimuthSign: reference.azimuthSign, calibrated: reference.calibrated, uncertaintyDeg: reference.uncertaintyDeg, calibrationId: reference.calibrationId, error });
    sync();
    root.hopeSunRender?.invalidate?.();
    for (const fn of subscribers) { try { fn(snapshot); } catch (e) { root.console?.warn?.('Sun listener failed', e); } }
  }
  function stopAnimation() {
    if (raf) root.cancelAnimationFrame(raf);
    raf = 0; lastAdvance = 0; state.playing = false;
  }
  function pause() { if (destroyed) return snapshot; stopAnimation(); publish(); return snapshot; }
  // Lighting owns its Day/Evening/Night presets. Stop solar shading without losing its selected date, time or north.
  function suspend() {
    if (destroyed || (!state.enabled && !state.playing)) return snapshot;
    stopAnimation(); state.enabled = false; publish(); return snapshot;
  }
  function set(patch = {}) {
    if (destroyed) return snapshot;
    const candidate = { ...state };
    if (typeof patch.date === 'string') candidate.date = patch.date;
    for (const [key, min, max] of [['minutes', 0, 1440], ['northOffset', -180, 180], ['speed', 1, 60]]) {
      if (patch[key] !== undefined && Number.isFinite(Number(patch[key]))) candidate[key] = clamp(Number(patch[key]), min, max);
    }
    for (const key of ['enabled', 'shadows']) if (typeof patch[key] === 'boolean') candidate[key] = patch[key];
    let solar;
    try { solar = calculate(candidate); } catch (e) { showError(e.message); return snapshot; }
    if (candidate.date !== state.date && patch.minutes === undefined) candidate.minutes = clamp(candidate.minutes, solar.sunrise, solar.sunset);
    state = candidate;
    if (!state.enabled) stopAnimation();
    if (patch.northOffset !== undefined && root.hopeGeoReference?.setNorthOffset) {
      root.hopeGeoReference.setNorthOffset(state.northOffset);
      state.northOffset = projectReference().northOffset;
    }
    publish(); return snapshot;
  }
  function frame(now) {
    if (destroyed || !state.playing || !state.enabled || doc.hidden) { stopAnimation(); publish(); return; }
    raf = root.requestAnimationFrame(frame);
    if (!lastAdvance) { lastAdvance = now; return; }
    if (now - lastAdvance < 250) return;
    const elapsed = Math.min((now - lastAdvance) / 1000, 0.75); lastAdvance = now;
    const end = Number.isFinite(snapshot.sunset) ? snapshot.sunset : 1080;
    state.minutes = Math.min(end, state.minutes + elapsed * state.speed);
    if (state.minutes >= end) stopAnimation();
    publish();
  }
  function play(speed) {
    if (destroyed || doc.hidden) return snapshot;
    if (speed !== undefined) set({ speed });
    if (snapshot?.error) return snapshot;
    state.enabled = true;
    if (state.minutes >= snapshot.sunset - .01 || state.minutes < snapshot.sunrise) state.minutes = snapshot.sunrise;
    stopAnimation(); state.playing = true; publish(); raf = root.requestAnimationFrame(frame); return snapshot;
  }
  function reset() { stopAnimation(); state = { ...defaults, northOffset: root.hopeGeoReference ? projectReference().northOffset : state.northOffset, playing: false }; publish(); return snapshot; }
  function subscribe(fn) { if (typeof fn !== 'function') return () => {}; subscribers.add(fn); return () => subscribers.delete(fn); }

  const style = doc.createElement('style');
  style.textContent = `
  #hopeSimulationTools #hopeRainButton,#hopeSimulationTools #hopeLightButton{display:none!important} #hopeSimulationsButton{position:fixed;z-index:46;right:15px;top:175px;border:1px solid #a7c9bd;border-radius:12px;padding:13px 18px;background:#125a47;color:#fff;font:700 16px system-ui;min-height:50px;cursor:pointer;box-shadow:0 3px 12px #0003}
  #hopeSunPanel{position:fixed;z-index:123;right:14px;top:70px;width:min(352px,calc(100vw - 24px));max-height:calc(100dvh - 84px);overflow:auto;overscroll-behavior:contain;scroll-padding-top:50px;padding:16px;border:1px solid #acc8bc;border-radius:15px;background:#f9fcf8;color:#173a32;box-shadow:0 8px 35px #0004;box-sizing:border-box;font:13px/1.4 system-ui}
  #hopeSunPanel .sunMenuLinks{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 10px}#hopeSunPanel .sunMenuLinks button{background:#edf5ef;text-align:left;font-size:13px}#hopeSunPanel .solarControls{padding:12px;background:#f0f6f1;border:1px solid #d5e6db;border-radius:12px}#hopeSunPanel .solarControls>summary{font-size:13px;padding:2px}#hopeSunPanel .constructionEntry{margin:8px 0!important;padding:0!important;border:0!important}#hopeSunPanel .constructionEntry button{padding:12px!important;border-radius:10px!important;font-size:13px!important}#hopeSunPanel[hidden]{display:none}#hopeSunPanel h2{font-size:16px;margin:0 38px 14px 0}#hopeSunPanel h3{font-size:13px;margin:14px 0 9px}#hopeSunPanel button,#hopeSunPanel select,#hopeSunPanel input[type=date],#hopeSunPanel input[type=number]{border:1px solid #a8beb1;border-radius:8px;color:#174c3d;background:#fff;min-height:40px;padding:8px;font:600 12px system-ui;box-sizing:border-box}#hopeSunPanel button{cursor:pointer}#hopeSunPanel button:focus-visible,#hopeSunPanel input:focus-visible,#hopeSunPanel select:focus-visible{outline:3px solid #d2aa61;outline-offset:2px}#hopeSunPanel button[aria-pressed=true]{background:#17614b;color:#fff}
  #hopeSunPanel .sunClose{float:right;position:sticky;top:0;z-index:2;min-width:40px;font-size:19px;background:#f9fcf8}#hopeSunPanel label{display:block;margin:12px 0 0}#hopeSunPanel .sunToggle{display:flex;align-items:center;gap:9px;font-weight:600}#hopeSunPanel input[type=checkbox]{width:18px;height:18px;accent-color:#17614b;margin:0}#hopeSunPanel input[type=range]{width:100%;height:30px;accent-color:#17614b;touch-action:pan-y;box-sizing:border-box}#hopeSunPanel .sunLine{display:flex;align-items:center;justify-content:space-between;gap:10px}#hopeSunPanel .sunTime{font-size:20px;color:#17614b;font-weight:650;font-variant-numeric:tabular-nums;letter-spacing:.3px}#hopeSunPanel .sunSmall{font-size:11px;color:#52695e}#hopeSunPanel .sunActions{display:flex;gap:6px;margin-top:9px}#hopeSunPanel .sunActions>*{flex:1;min-width:0}#hopeSunPanel .sunMetrics{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0;background:#edf3e9;border-radius:9px;padding:10px}#hopeSunPanel .sunMetrics strong{display:block;font-size:15px;font-variant-numeric:tabular-nums;color:#17614b}#hopeSunPanel details{border-top:1px solid #d7e1d4;padding-top:10px;margin-top:13px}#hopeSunPanel summary{cursor:pointer;font-weight:600}#hopeSunPanel .sunNotice{font-size:11px;line-height:1.5;color:#52695e;margin:9px 0}#hopeSunPanel .sunCalibration{color:#855620;background:#fff5df;padding:8px;border-radius:7px}#hopeSunPanel .sunNoteLinks{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}#hopeSunPanel .sunNoteLinks button{flex:1;font-size:11px}#hopeSunPanel #hopeSunError{color:#9b3326}
  @media(max-width:700px){#hopeSimulationTools #hopeSimulationsButton{position:static!important;inset:auto!important;pointer-events:auto;margin:0;padding:8px 10px;font-size:14px;min-height:48px}#hopeSunPanel{top:auto;bottom:max(8px,env(safe-area-inset-bottom));right:max(8px,env(safe-area-inset-right));width:calc(100vw - 16px - env(safe-area-inset-left) - env(safe-area-inset-right));max-height:74dvh;padding:14px}#hopeSunPanel button,#hopeSunPanel select,#hopeSunPanel input[type=date],#hopeSunPanel input[type=number]{min-height:44px}}
  @media(prefers-reduced-motion:reduce){#hopeSunPanel *{scroll-behavior:auto}}
  `;
  style.textContent += `
  #hopeSunPanel .sunFieldStudy{margin:12px 0;padding:12px;border:1px solid #c2d6c9;border-radius:10px}
  #hopeSunPanel .sunFieldStudy h3{margin:0 0 6px;font-size:15px}
  #hopeSunPanel .sunGroundReading{display:flex;align-items:center;gap:12px}
  #hopeSunPanel .sunGroundReading p{margin:3px 0}
  #hopeSunPanel .sunCompass{position:relative;flex:0 0 54px;height:54px;border:1px solid #9bb9a9;border-radius:50%;background:#eef4ed;color:#234b38;text-align:center;font:600 10px/14px system-ui}
  #hopeSunPanel .sunCompass::before{content:"";position:absolute;left:calc(50% - 3px);top:calc(50% - 3px);width:6px;height:6px;border-radius:50%;background:#254e3a}
  #hopeSunPanel .sunCompass i{position:absolute;left:calc(50% - 2px);bottom:50%;width:4px;height:17px;background:#396c51;transform-origin:center bottom;border-radius:4px}
  #hopeSunPanel .sunCompass i::after{content:"";position:absolute;left:-3px;top:-2px;border-left:5px solid transparent;border-right:5px solid transparent;border-bottom:7px solid #396c51}
  #hopeSunPanel .sunFieldStudy button{margin-top:7px}
  `;
  doc.head.appendChild(style);
  const button = doc.createElement('button'); button.type = 'button'; button.id = 'hopeSimulationsButton'; button.textContent = '🧪 Simulations'; button.setAttribute('aria-controls', 'hopeSunPanel'); button.setAttribute('aria-expanded', 'false');
  const panel = doc.createElement('section'); panel.id = 'hopeSunPanel'; panel.hidden = true; panel.setAttribute('aria-label', 'Simulations');
  panel.innerHTML = `<button class="sunClose" type="button" aria-label="Close simulations">×</button><h2>🧪 Simulations</h2><h3 hidden>Simulations</h3><div class="sunMenuLinks"><button type="button" data-sun-open="hopeRainButton">💧 Rainwater</button><button type="button" data-sun-open="hopeLightButton">💡 Lighting</button></div><details class="solarControls"><summary>☀️ Sun &amp; Shadow</summary><label class="sunToggle"><input id="hopeSunEnabled" type="checkbox">Enable solar simulation</label><p class="sunNotice">Ngarama · UTC+2</p><p class="sunNotice"><strong>Existing solar PV · Block B</strong><br>8 panels are visible in the photos; installed rating and total capacity need confirmation. The January 2025 paid invoice lists 4 × 540 W (2.16 kWp). Roof position and dimensions are approximate. Sun &amp; Shadow shows sunlight and shadows; it does not calculate electricity generation.</p><label class="sunLine">Date<input id="hopeSunDate" aria-label="Solar simulation date" type="date" min="1900-01-01" max="2100-12-31"></label><label><span class="sunLine"><span>Time in Rwanda</span><output class="sunTime" id="hopeSunTime"></output></span><input id="hopeSunTimeSlider" type="range" step="1" aria-label="Time in Rwanda"><span class="sunLine sunSmall"><span id="hopeSunRise"></span><span id="hopeSunSet"></span></span></label><div class="sunActions" aria-label="Time presets"><button type="button" data-sun-time="480">08:00</button><button type="button" data-sun-time="720">12:00</button><button type="button" data-sun-time="900">15:00</button><button type="button" data-sun-time="1020">17:00</button></div><div class="sunActions"><button id="hopeSunPlay" type="button">Play day</button><select id="hopeSunSpeed" aria-label="Day playback speed"><option value="5">5 min / second</option><option value="15">15 min / second</option><option value="30">30 min / second</option></select></div><label class="sunToggle"><input id="hopeSunShadows" type="checkbox">Shadows</label><p id="hopeSunCapability" class="sunNotice"></p><div class="sunMetrics"><div><span class="sunSmall">Solar altitude</span><strong id="hopeSunAltitude"></strong></div><div><span class="sunSmall">Azimuth · from north</span><strong id="hopeSunAzimuth"></strong></div></div><section class="sunFieldStudy"><h3>Shadow of a 1 m post</h3><div class="sunGroundReading"><div class="sunCompass" aria-hidden="true">N<i id="hopeSunShadowPointer" hidden></i></div><div><p><strong id="hopeSunShadowLength"></strong> <span id="hopeSunShadowDirection"><span>· Bearing</span> <span id="hopeSunShadowBearing"></span></span></p><p>Vertical post on level ground under clear skies.</p></div></div><button id="hopeSunNoon" type="button"><span>Go to solar noon</span> · <span id="hopeSunNoonTime"></span></button></section><details><summary>North alignment</summary><p class="sunNotice sunCalibration">Satellite north ±2° · fine-tune if needed.</p><label class="sunLine">North offset<input id="hopeSunNorth" aria-label="North offset in degrees" type="number" min="-180" max="180" step="1" style="width:94px"></label><p class="sunNotice">Location approximate.</p><button type="button" id="hopeSunReset">Reset solar view</button></details><p id="hopeSunError" role="status" class="sunNotice" hidden></p></details>`;
  (doc.getElementById('hopeSimulationTools') || doc.body).appendChild(button); doc.body.appendChild(panel);
  const el = id => doc.getElementById(id);
  function showError(message) { const out = el('hopeSunError'); out.textContent = message; out.hidden = !message; }
  function sync() {
    if (!snapshot || destroyed) return;
    el('hopeSunEnabled').checked = snapshot.enabled; el('hopeSunDate').value = snapshot.date;
    const slider = el('hopeSunTimeSlider'); slider.min = Math.ceil(snapshot.sunrise); slider.max = Math.floor(snapshot.sunset); slider.value = snapshot.minutes;
    el('hopeSunTime').textContent = timeText(snapshot.minutes);
    el('hopeSunRise').textContent = 'Sunrise ' + timeText(snapshot.sunrise); el('hopeSunSet').textContent = 'Sunset ' + timeText(snapshot.sunset);
    el('hopeSunPlay').textContent = snapshot.playing ? 'Pause' : 'Play day'; el('hopeSunPlay').setAttribute('aria-pressed', String(snapshot.playing));
    el('hopeSunSpeed').value = snapshot.speed; el('hopeSunShadows').checked = snapshot.shadows; el('hopeSunNorth').value = snapshot.northOffset;
    el('hopeSunAltitude').textContent = snapshot.altitude.toFixed(1) + '°'; el('hopeSunAzimuth').textContent = snapshot.azimuth.toFixed(1) + '°';
    panel.querySelectorAll('[data-sun-time]').forEach(b => b.setAttribute('aria-pressed', String(Math.abs(Number(b.dataset.sunTime) - snapshot.minutes) < 1)));
    const shadow = !snapshot.error && root.HopeSolarMath?.referenceShadow?.(snapshot.altitude, snapshot.azimuth);
    const pointer = el('hopeSunShadowPointer');
    const bearing = shadow?.bearing;
    const language = root.hopeLanguage?.get?.() || doc.documentElement?.lang || 'en';
    const length = shadow?.length;
    const distance = snapshot.error ? '—' : length == null ? (root.hopeLanguage?.translate?.('Sun below horizon') || 'Sun below horizon') : length.toLocaleString(language, {
      minimumFractionDigits: length < 10 ? 2 : 0, maximumFractionDigits: length < 10 ? 2 : 0
    }) + ' m';
    el('hopeSunShadowLength').textContent = distance;
    el('hopeSunShadowDirection').hidden = bearing == null;
    el('hopeSunShadowBearing').textContent = bearing == null ? '' : (Math.round(bearing) % 360) + '°';
    pointer.hidden = bearing == null;
    if (bearing != null) pointer.style.transform = 'rotate(' + bearing + 'deg)';
    el('hopeSunNoon').disabled = !Number.isFinite(snapshot.solarNoon);
    el('hopeSunNoonTime').textContent = Number.isFinite(snapshot.solarNoon) ? timeText(snapshot.solarNoon) : '—';
    const renderer = root.hopeSunRender?.get?.();
    el('hopeSunCapability').textContent = renderer?.status || 'Shadows require WebGL';
    showError(snapshot.error);
  }
  function closePanel(focus = false) { panel.hidden = true; button.setAttribute('aria-expanded', 'false'); pause(); if (focus) button.focus(); }
  listen(button, 'click', () => {
    const open = panel.hidden;
    if (open) root.hopeSimulationToolbar?.close?.();
    panel.hidden = !open; button.setAttribute('aria-expanded', String(open));
    if (open) { sync(); panel.querySelector('.sunClose')?.focus?.(); } else pause();
  });
  listen(panel, 'click', event => {
    const target = event.target.closest('button'); if (!target) return;
    if (target.classList.contains('sunClose')) return closePanel(true);
    if (target.dataset.sunTime !== undefined) { stopAnimation(); set({ enabled: true, minutes: Number(target.dataset.sunTime) }); }
    if (target.id === 'hopeSunNoon') {
      stopAnimation();
      set({ enabled: true, minutes: snapshot.solarNoon });
    }
    if (target.id === 'hopeSunPlay') snapshot.playing ? pause() : play();
    if (target.id === 'hopeSunReset') reset();
    if (target.dataset.sunOpen) { const existing = doc.getElementById(target.dataset.sunOpen); closePanel(); existing?.click?.(); }
  });
  listen(el('hopeSunEnabled'), 'change', e => set({ enabled: e.target.checked }));
  listen(el('hopeSunDate'), 'change', e => { const date = e.target.value; pause(); set({ date }); });
  listen(el('hopeSunTimeSlider'), 'input', e => { stopAnimation(); set({ enabled: true, minutes: Number(e.target.value) }); });
  listen(el('hopeSunSpeed'), 'change', e => set({ speed: Number(e.target.value) }));
  listen(el('hopeSunShadows'), 'change', e => set({ shadows: e.target.checked }));
  listen(el('hopeSunNorth'), 'change', e => set({ northOffset: Number(e.target.value) }));
  listen(root, 'keydown', e => { if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); e.stopImmediatePropagation(); closePanel(true); } }, true);
  for (const type of ['keydown', 'keyup']) listen(panel, type, e => e.stopPropagation());
  listen(doc, 'visibilitychange', () => { if (doc.hidden && state.playing) pause(); });
  listen(root, 'pagehide', pause);
  for (const id of ['hopeRainButton', 'hopeLightButton']) {
    const existing = doc.getElementById(id);
    if (existing) listen(existing, 'click', () => { if (!panel.hidden) closePanel(); }, true);
  }
  const main = doc.getElementById('main');
  let reviewObserver = null;
  if (main && root.MutationObserver) {
    reviewObserver = new root.MutationObserver(() => {
      const comparing = main.classList.contains('comparing') || main.classList.contains('v15-photo-frame') || (main.dataset.panel === 'compare' && !main.classList.contains('panels-closed'));
      if (comparing && !panel.hidden) closePanel();
    });
    reviewObserver.observe(main, { attributes: true, attributeFilter: ['class', 'data-panel'] });
  }
  root.hopeSunSimulation = Object.freeze({ get: () => snapshot, set, play, pause, suspend, subscribe, reset,
    open() { panel.hidden = false; button.setAttribute('aria-expanded', 'true'); root.hopeSimulationToolbar?.close?.(); sync(); panel.querySelector('.sunClose')?.focus?.(); },
    close: closePanel,
    destroy() { stopAnimation(); state.enabled = false; referenceUnsubscribe?.(); publish(); destroyed = true; reviewObserver?.disconnect(); listeners.forEach(args => args[0].removeEventListener(args[1], args[2], args[3])); subscribers.clear(); panel.remove(); button.remove(); style.remove(); }
  });
  referenceUnsubscribe = root.hopeGeoReference?.subscribe?.(() => {
    if (!destroyed) { state.northOffset = projectReference().northOffset; publish(); }
  });
  publish();
})(typeof window !== 'undefined' ? window : globalThis);

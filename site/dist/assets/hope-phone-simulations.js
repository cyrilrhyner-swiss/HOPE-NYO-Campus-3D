/* One phone workspace around the simulation panels. The original modules own all model state. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  if (byId('hopePhoneHeader')) return;
  const body = document.body;
  const phone = matchMedia('(max-width:760px), (max-width:1000px) and (max-height:520px)');
  const landscape = matchMedia('(orientation:landscape) and (min-width:560px) and (max-height:520px)');
  const modules = [
    ['hopeEvacPanel', 'Evacuation', 'hopeEvacPlay'],
    ['hopeAirPanel', 'Airflow & CO₂', 'hopeAirPlay'],
    ['hopeConstructionPanel', 'Construction', 'hopeConstructionPlay'],
    ['hopeLivingPanel', 'Living school', 'hopeLivingPlay'],
    ['hopeRainPanel', 'Rainwater'],
    ['hopeLightPanel', 'Lighting'],
    ['hopeSupportPanel', 'Support our school'],
    ['hopeSunPanel', 'Sun & shadow', 'hopeSunPlay']
  ].map(([id, title, playId]) => ({ panel: byId(id), title, playId })).filter(item => item.panel);
  if (!modules.length) return;
  const solar = byId('hopeSolarControls');
  const glyphs = {
    back: '<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    camera: '<path d="M3 9a2 2 0 0 1 2-2h3l1.4-2h5.2L16 7h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.3"/>',
    quick: '<path d="m14 2-9 12h6l-1 8 9-13h-6z"/>',
    expanded: '<path d="M4 7h5m5 0h6M4 17h9m5 0h2"/><circle cx="11.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
    model: '<path d="m12 2 9 5v10l-9 5-9-5V7zm-9 5 9 5 9-5m-9 5v10"/>',
    play: '<path fill="currentColor" stroke="none" d="M6.5 4.2c0-.9 1-1.4 1.7-.9l13.1 7.9c.7.4.7 1.4 0 1.8L8.2 20.7c-.7.5-1.7 0-1.7-.9z"/>',
    pause: '<path fill="currentColor" stroke="none" d="M5.5 4h4.8v16H5.5zm8.2 0h4.8v16h-4.8z"/>',
    replay: '<path d="M3.5 7v5h5m-4.6-.8a8 8 0 1 1 1.4 6.1"/>'
  };
  const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' + glyphs[name] + '</svg>';
  const make = (tag, id, html) => {
    const node = document.createElement(tag);
    node.id = id;
    node.className = 'hopePhoneChrome';
    node.innerHTML = html;
    body.append(node);
    return node;
  };
  const header = make('header', 'hopePhoneHeader',
    '<button type="button" data-nav="back" aria-label="All simulations">' + icon('back') + '</button>' +
    '<div class="hopePhoneTitle"><span>NYO School · Ngarama</span><h2 tabindex="-1"></h2></div>' +
    '<button type="button" data-nav="camera" aria-label="Camera controls" aria-controls="hopePhoneCamera" aria-expanded="false">' + icon('camera') + '</button>' +
    '<button type="button" data-nav="close" aria-label="Close simulations">' + icon('close') + '</button>');
  const menu = make('section', 'hopePhoneCamera',
    '<h3>Camera controls</h3><div class="hopePhoneCameraRow"><button type="button" data-mode="orbit">Orbit</button><button type="button" data-mode="pan">Pan</button></div>' +
    '<p></p><div class="hopePhoneCameraRow"><button type="button" data-zoom="-1">− Zoom out</button><button type="button" data-zoom="1">+ Zoom in</button></div>' +
    '<label>Fit view<select data-preset><option value="">Choose a view</option><option value="campus">Campus</option><option value="classroom">Classroom</option><option value="assembly">Assembly area</option></select></label>' +
    '<label>Visual quality<select data-quality></select></label><button type="button" data-share>Share this view</button>');
  menu.setAttribute('aria-label', 'Camera controls');
  menu.hidden = true;
  const states = [['quick', 'Quick'], ['expanded', 'All controls'], ['model', '3D view']];
  const dock = make('nav', 'hopePhoneDock',
    states.map(([key, label]) => '<button type="button" data-sheet="' + key + '">' + icon(key) + '<span>' + label + '</span></button>').join('') +
    '<button type="button" data-nav="play"></button>');
  dock.setAttribute('aria-label', 'Simulation controls and view');
  const back = header.querySelector('[data-nav="back"]');
  const camera = header.querySelector('[data-nav="camera"]');
  window.hopeLanguage?.mount(header, camera);
  const close = header.querySelector('[data-nav="close"]');
  const title = header.querySelector('h2');
  const play = dock.querySelector('[data-nav="play"]');
  const stateButtons = [...dock.querySelectorAll('[data-sheet]')];
  const quality = menu.querySelector('[data-quality]');
  const nativeQuality = byId('hopeHeaderQuality');
  if (nativeQuality) quality.append(...Array.from(nativeQuality.options, option => option.cloneNode(true)));
  else quality.parentElement.hidden = true;
  const shareButton = menu.querySelector('[data-share]');
  shareButton.hidden = !byId('hopeSimpleShare');
  let sharePanel;
  function watchSharePanel() {
    const panel = byId('hopeSharePanel');
    if (!panel || panel === sharePanel) return;
    sharePanel = panel;
    new MutationObserver(() => {
      if (sharePanel.hidden && active && sheet !== 'hub') camera.focus({preventScroll:true});
    }).observe(panel, {attributes:true, attributeFilter:['hidden']});
  }
  // The share dialog can arrive after initial simulation assets.
  window.addEventListener('hope:optional-tools-ready', watchSharePanel);
  shareButton.addEventListener('click', () => {
    closeCamera();
    watchSharePanel();
    byId('hopeSimpleShare')?.click();
  });
  quality.addEventListener('change', () => {
    if (!nativeQuality) return;
    nativeQuality.value = quality.value;
    nativeQuality.dispatchEvent(new Event('change', {bubbles:true}));
  });

  let active, sheet = '', currentPlay, observedPlay, lastTile, restoreLauncher = false;
  let layoutFrame = 0;
  const stopObservingPlayback = new MutationObserver(syncPlay);
  const layoutObserver = new ResizeObserver(scheduleLayout);
  layoutObserver.observe(header);
  layoutObserver.observe(dock);

  // Feedback stays in the model viewport and lets the next gesture reach the canvas.
  const stage = byId('main');
  const openingStatus = document.createElement('div');
  openingStatus.id = 'hopeOpeningStatus';
  openingStatus.setAttribute('role', 'status');
  openingStatus.setAttribute('aria-atomic', 'true');
  const openingRing = document.createElement('span');
  openingRing.id = 'hopeOpeningRing';
  openingRing.setAttribute('aria-hidden', 'true');
  openingRing.hidden = true;
  stage.append(openingStatus, openingRing);
  let openingTimer, offeredOpeningHint = false;
  function clearOpeningFeedback() {
    if (!openingTimer) return;
    clearTimeout(openingTimer);
    openingTimer = 0;
    openingRing.hidden = true;
    openingStatus.textContent = '';
    openingStatus.removeAttribute('style');
  }
  function showOpeningHint() {
    if (offeredOpeningHint) return;
    offeredOpeningHint = true;
    openingStatus.textContent = 'Tap a door or window to open or close it.';
    openingTimer = setTimeout(clearOpeningFeedback, 6000);
  }
  window.addEventListener('hope:opening-changed', event => {
    clearOpeningFeedback();
    const {label, open, clientX, clientY} = event.detail;
    const bounds = stage.getBoundingClientRect();
    const x = clientX - bounds.left, y = clientY - bounds.top;
    openingRing.style.left = x + 'px';
    openingRing.style.top = y + 'px';
    openingRing.hidden = false;
    openingStatus.textContent = label + (open ? ' opened' : ' closed');
    const width = openingStatus.offsetWidth, height = openingStatus.offsetHeight;
    openingStatus.style.left = Math.max(4, Math.min(bounds.width-width-4, x-width/2)) + 'px';
    openingStatus.style.top = Math.max(4, Math.min(bounds.height-height-4, y > height+20 ? y-height-16 : y+16)) + 'px';
    openingStatus.style.bottom = 'auto';
    openingStatus.style.transform = 'none';
    openingTimer = setTimeout(clearOpeningFeedback, 2400);
  });
  document.addEventListener('pointerdown', clearOpeningFeedback, {capture:true, passive:true});
  stage.addEventListener('wheel', clearOpeningFeedback, {passive:true});
  window.addEventListener('resize', clearOpeningFeedback);

  function closeCamera(returnFocus = false) {
    menu.hidden = true;
    camera.setAttribute('aria-expanded', 'false');
    if (returnFocus) camera.focus({preventScroll:true});
  }
  function syncCamera() {
    if (nativeQuality) quality.value = nativeQuality.value;
    const mode = window.hopeSimulationView?.get?.().mode || 'orbit';
    for (const button of menu.querySelectorAll('[data-mode]'))
      button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    menu.querySelector('p').textContent = (mode === 'pan' ? 'Drag to pan.' : 'Drag to orbit.') +
      ' Pinch to zoom. Tap a door or window to open or close it.';
  }
  camera.addEventListener('click', () => {
    if (!menu.hidden) { closeCamera(); return; }
    syncCamera();
    menu.hidden = false;
    camera.setAttribute('aria-expanded', 'true');
    menu.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  });
  menu.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.mode) { window.hopeSimulationView?.setMode(button.dataset.mode); syncCamera(); }
    if (button.dataset.zoom) window.hopeSimulationView?.zoom(Number(button.dataset.zoom));
  });
  menu.querySelector('[data-preset]').addEventListener('change', event => {
    if (event.target.value) window.hopeSimulationView?.setPreset(event.target.value);
    event.target.value = '';
    closeCamera(true);
  });
  window.addEventListener('hope-simulation-view-change', () => { if (!menu.hidden) syncCamera(); });
  document.addEventListener('pointerdown', event => {
    if (!menu.hidden && !menu.contains(event.target) && !camera.contains(event.target)) closeCamera();
  }, true);
  window.addEventListener('hope:phone-escape', event => {
    if (!active) return;
    const share = byId('hopeSharePanel');
    if (share && !share.hidden) share.querySelector('button[data-share-close], div > button')?.click();
    else if (!menu.hidden) closeCamera(true);
    else close.click();
    event.preventDefault();
  });
  for (const element of [header, menu, dock]) {
    for (const type of ['keyup','keydown']) element.addEventListener(type, event => event.stopPropagation());
  }

  function setSheet(value) {
    if (!active || value === sheet) return;
    closeCamera();
    clearOpeningFeedback();
    if (value === 'quick') showOpeningHint();
    sheet = value;
    body.dataset.hopePhoneSheet = sheet;
    active.panel.scrollTop = 0;
    dock.hidden = sheet === 'hub';
    back.hidden = camera.hidden = sheet === 'hub';
    title.textContent = sheet === 'hub' ? 'Simulations' : active.title;
    for (const button of stateButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.sheet === sheet));
      button.setAttribute('aria-controls', active.panel.id);
    }
    syncPlay();
    scheduleLayout();
  }
  dock.addEventListener('click', event => {
    const button = event.target.closest('button[data-sheet]');
    if (button) setSheet(button.dataset.sheet);
  });
  back.addEventListener('click', () => {
    active?.panel.querySelector('.simSolarBack,.simBack')?.click();
  });
  close.addEventListener('click', () => {
    restoreLauncher = true;
    // Leaving solar closes the shared hub as well. Clear its selected tile for the next visit.
    if (active?.panel.id === 'hopeSunPanel' && solar?.open)
      active.panel.querySelector('.simSolarBack')?.click();
    active?.panel.querySelector('.simClose,.sunClose,[aria-label^="Close"],[aria-label*="schliessen" i]')?.click();
  });
  byId('hopeSunPanel')?.addEventListener('click', event => {
    const tile = event.target.closest('.simTile');
    if (tile) lastTile = tile;
  }, true);

  function syncPlay() {
    const panel = active?.panel;
    let source = active?.playId ? byId(active.playId) : null;
    let label, glyph;
    const rain = panel?.id === 'hopeRainPanel';
    const pauseRain = rain && panel.querySelector('[data-act="pause"]');
    if (rain) {
      const replay = panel.querySelector('[data-act="replay"]');
      source = pauseRain && !pauseRain.disabled ? pauseRain : replay && !replay.disabled ? replay : panel.querySelector('[data-rain="10"]');
    }
    currentPlay = source;
    // Rain finishes without rebuilding its markup. Watch its pause and replay availability as well.
    const watch = rain ? pauseRain : source;
    if (observedPlay !== watch) {
      observedPlay = watch;
      stopObservingPlayback.disconnect();
      for (const node of new Set([watch, rain && panel.querySelector('[data-act="replay"]')].filter(Boolean)))
        stopObservingPlayback.observe(node, {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['disabled','aria-pressed']});
    }
    play.hidden = !source || sheet === 'hub';
    if (play.hidden) return;
    const native = (window.hopeLanguage?.sourceText(source) ?? source.textContent).trim();
    if (rain && source.dataset.rain) { label = 'Start rain'; glyph = 'play'; }
    else if (/prepar|load/i.test(native)) { label = 'Preparing'; glyph = 'play'; }
    else if (/pause/i.test(native)) { label = 'Pause'; glyph = 'pause'; }
    else if (/replay/i.test(native)) { label = 'Replay'; glyph = 'replay'; }
    else if (/resume/i.test(native)) { label = 'Resume'; glyph = 'play'; }
    else { label = 'Play'; glyph = 'play'; }
    if (play.dataset.label !== label) {
      play.dataset.label = label;
      play.innerHTML = icon(glyph) + '<span>' + label + '</span>';
    }
    play.setAttribute('aria-label', label === 'Start rain' ? 'Start 10 mm rain event' : label + ' ' + active.title);
    play.disabled = source.disabled;
  }
  play.addEventListener('click', () => { if (currentPlay && !currentPlay.disabled) currentPlay.click(); syncPlay(); });

  function scheduleLayout() {
    if (layoutFrame || !active) return;
    layoutFrame = requestAnimationFrame(() => {
      layoutFrame = 0;
      if (!active) return;
      const viewport = window.visualViewport;
      const keyboard = viewport && viewport.scale === 1 ? Math.max(0, innerHeight - viewport.height - viewport.offsetTop) : 0;
      const set = (name, number) => {
        const value = Math.round(number) + 'px';
        if (body.style.getPropertyValue(name) !== value) body.style.setProperty(name, value);
      };
      set('--hope-phone-keyboard', keyboard);
      const top = header.getBoundingClientRect().bottom;
      const foot = dock.getBoundingClientRect();
      set('--hope-phone-dock', foot.height);
      const panel = active.panel.getBoundingClientRect();
      const side = landscape.matches && sheet !== 'model' && sheet !== 'hub';
      set('--hope-phone-top', top);
      set('--hope-phone-side-width', side ? innerWidth - panel.left : 0);
      set('--hope-phone-sheet-height', side || sheet === 'hub' ? 0 : innerHeight - (sheet === 'model' ? foot.top : panel.top));
      window.dispatchEvent(new Event('hope-phone-viewport'));
    });
  }
  for (const target of [window, window.visualViewport].filter(Boolean)) target.addEventListener('resize', scheduleLayout, {passive:true});
  window.visualViewport?.addEventListener('scroll', scheduleLayout, {passive:true});

  function sync() {
    const next = phone.matches ? modules.find(item => !item.panel.hidden) : undefined;
    const previous = active;
    const wasHub = sheet === 'hub';
    const isHub = next?.panel.id === 'hopeSunPanel' && !solar?.open;
    if (previous !== next) {
      if (previous) {
        layoutObserver.unobserve(previous.panel);
        delete previous.panel.dataset.hopePhoneActive;
      }
      active = next;
      sheet = '';
    }
    if (!active) {
      if (!previous) return;
      clearOpeningFeedback();
      closeCamera();
      body.classList.remove('hopePhoneSim');
      delete body.dataset.hopePhoneSheet;
      for (const variable of ['top','sheet-height','side-width','keyboard','dock']) body.style.removeProperty('--hope-phone-' + variable);
      syncPlay();
      window.dispatchEvent(new Event('hope-phone-viewport'));
      if (restoreLauncher) {
        document.querySelector('#hopeSimpleToolbar [data-panel="simulations"]')?.focus({preventScroll:true});
        restoreLauncher = false;
      }
      return;
    }
    body.classList.add('hopePhoneSim');
    active.panel.dataset.hopePhoneActive = '';
    active.panel.classList.remove('simMobileCollapsed','simMobileMinimized');
    body.classList.remove('simSheetMinimized');
    if (previous !== active || isHub !== wasHub) {
      setSheet(isHub ? 'hub' : 'quick');
      layoutObserver.observe(active.panel);
      if (isHub && previous && lastTile) {
        lastTile.focus({preventScroll:true});
        lastTile.scrollIntoView({block:'nearest'});
      } else title.focus({preventScroll:true});
    } else syncPlay();
  }
  const panelsObserver = new MutationObserver(sync);
  for (const item of modules)
    panelsObserver.observe(item.panel, {attributes:true, attributeFilter:['hidden'], childList:item.panel.id === 'hopeRainPanel'});
  solar?.addEventListener('toggle', sync);
  phone.addEventListener('change', sync);
  sync();
})();

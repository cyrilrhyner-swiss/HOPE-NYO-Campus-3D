(function (root) {
 'use strict';
 const doc = root.document;
 const stopIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 5h9M7 10h9M7 15h9M3 5h.1M3 10h.1M3 15h.1"/></svg>';
 const chevron = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m6 8 4 4 4-4"/></svg>';
 const closeIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m6 6 8 8m0-8-8 8"/></svg>';
 const photoIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="4" width="14" height="12" rx="2"/><path d="m4 14 4-4 3 3 2-2 3 3M13 8h.1"/></svg>';
 const guides = {
  move:{label:'Move', actions:[['orbit', 'Orbit'], ['walk', 'Walk'], ['fly', 'Fly']]},
  photos:{label:'Campus tools · Photos', actions:[['photos', 'Open Photos']]},
  simulations:{label:'Campus tools · Simulations', actions:[
   ['rain', 'Follow the rainwater'], ['airflow', 'Explore classroom airflow'], ['simulations', 'All simulations']
  ]}
 };

 function install() {
  const tour = root.hopeSchoolTour;
  const main = doc.getElementById('main');
  if (!tour || !main || doc.getElementById('hopeSchoolTourPanel')) return;
  const launch = doc.createElement('button');
  launch.id = 'hopeSchoolTourLaunch';
  launch.type = 'button';
  launch.textContent = 'Start tour';
  launch.setAttribute('aria-controls', 'hopeSchoolTourPanel');
  main.append(launch);

  const sceneLabel = doc.createElement('div');
  sceneLabel.id = 'hopeSchoolTourScene';
  sceneLabel.hidden = true;
  main.append(sceneLabel);

  const panel = doc.createElement('section');
  panel.id = 'hopeSchoolTourPanel';
  panel.hidden = true;
  panel.tabIndex = -1;
  panel.setAttribute('aria-label', 'School tour');
  panel.innerHTML = `
   <header class="hope-tour-header">
    <button type="button" id="hopeSchoolTourStops" aria-controls="hopeSchoolTourStopsPanel" aria-expanded="false">
     ${stopIcon}<span id="hopeSchoolTourProgress"></span>${chevron}
    </button>
    <div class="hope-tour-header-actions">
     <button type="button" id="hopeSchoolTourPhotoToggle" aria-controls="hopeSchoolTourPhoto" aria-expanded="false" aria-label="Original photo" title="Original photo" hidden>${photoIcon}</button>
     <button type="button" id="hopeSchoolTourExplore" aria-label="Explore this view" title="Keep this view and leave the tour">Explore</button>
     <button type="button" id="hopeSchoolTourClose" aria-label="Exit tour">${closeIcon}Exit</button>
    </div>
   </header>
   <progress id="hopeSchoolTourMeter" value="0" max="1" aria-label="Tour progress"></progress>
   <div id="hopeSchoolTourContent">
    <nav id="hopeSchoolTourStopsPanel" aria-label="Tour stops" hidden></nav>
    <div id="hopeSchoolTourChapter">
     <div id="hopeSchoolTourStory">
      <div id="hopeSchoolTourDescription" aria-live="polite" aria-atomic="true">
       <h2 id="hopeSchoolTourTitle"></h2>
       <p id="hopeSchoolTourText"></p>
      </div>
      <button type="button" id="hopeSchoolTourPhotoPreview" aria-controls="hopeSchoolTourPhoto" aria-label="Enlarge original photo" hidden>
       <img id="hopeSchoolTourPhotoThumbnail" alt="" decoding="async">
       <span>Original photo</span>
      </button>
     </div>
     <div id="hopeSchoolTourCompare" role="group" aria-label="Compare the campus" hidden>
      <button type="button" data-tour-state="before" aria-pressed="true">Existing campus</button>
      <button type="button" data-tour-state="after" aria-pressed="false">With the extension</button>
     </div>
     <div id="hopeSchoolTourGuide" role="group" hidden></div>
     <button type="button" id="hopeSchoolTourSupport" class="hope-tour-primary" hidden>Support the classrooms</button>
    </div>
    <figure id="hopeSchoolTourPhoto" hidden>
     <img alt="" decoding="async">
     <figcaption></figcaption>
    </figure>
   </div>
   <div class="hope-tour-controls">
    <button type="button" id="hopeSchoolTourBack">Back</button>
    <button type="button" id="hopeSchoolTourPlay">Pause</button>
    <button type="button" id="hopeSchoolTourNext" class="hope-tour-primary">Next stop</button>
   </div>`;
  doc.body.append(panel);

  const byId = id => doc.getElementById('hopeSchoolTour' + id);
  const content = byId('Content');
  const stopsPanel = byId('StopsPanel');
  const chapterPanel = byId('Chapter');
  const story = byId('Story');
  const guidePanel = byId('Guide');
  const photoToggle = byId('PhotoToggle');
  const photoPreview = byId('PhotoPreview');
  const previewImage = byId('PhotoThumbnail');
  const photoFigure = byId('Photo');
  const image = photoFigure.querySelector('img');
  const caption = photoFigure.querySelector('figcaption');
  const meter = byId('Meter');
  const reducedMotion = root.matchMedia('(prefers-reduced-motion: reduce)');
  let previousStop;
  let previousBeat;
  let wasActive = false;
  let returnFocus;
  let photo = null;
  let meterTimer = null;
  let guidePreview = null;

  const stopButtons = (tour.chapters ?? []).map((chapter, index) => {
   const button = doc.createElement('button');
   button.type = 'button';
   button.dataset.tourStop = chapter.id;
   button.textContent = (index + 1) + '. ' + (chapter.label || chapter.title);
   button.addEventListener('click', () => {
    showStops(false);
    tour.go(chapter.id);
    byId('Stops').focus({preventScroll:true});
   });
   stopsPanel.append(button);
   return button;
  });

  function paintMeter(state) {
   const value = state.finished ? 1 : (state.index + (state.progress || 0)) / state.total;
   meter.value = Math.max(0, Math.min(1, value));
   paintPhotoPreview(state);
  }

  function paintPhotoPreview(state) {
   const timing = state.chapter?.photoPreview;
   const elapsed = state.elapsed - (state.beat?.elapsed ?? 0);
   photoPreview.hidden = !(
    state.active && !state.freeCamera && photo && timing && previewImage.naturalWidth > 0 &&
    stopsPanel.hidden && photoFigure.hidden && elapsed >= timing.delay && elapsed < timing.delay + timing.duration
   );
  }
  previewImage.addEventListener('load', () => paintPhotoPreview(tour.get()));

  function setMeterRunning(running) {
   if (running && meterTimer === null) {
    meterTimer = root.setInterval(() => paintMeter(tour.get()), 120);
   } else if (!running && meterTimer !== null) {
    root.clearInterval(meterTimer);
    meterTimer = null;
   }
  }

  function showStops(open) {
   byId('Stops').setAttribute('aria-expanded', String(open));
   stopsPanel.hidden = !open;
   chapterPanel.hidden = open || !photoFigure.hidden;
   content.scrollTop = 0;
   paintPhotoPreview(tour.get());
  }

  function showPhoto(open) {
   photoToggle.setAttribute('aria-expanded', String(open));
   const label = open ? 'Close original photo' : 'Original photo';
   photoToggle.setAttribute('aria-label', label);
   photoToggle.title = label;
   photoFigure.hidden = !open;
   chapterPanel.hidden = open || !stopsPanel.hidden;
   content.scrollTop = 0;
   paintPhotoPreview(tour.get());
   if (!open) return;
   image.hidden = false;
   image.alt = photo.alt;
   caption.textContent = photo.caption;
   image.src = photo.src;
  }
  image.addEventListener('error', () => {
   image.hidden = true;
   caption.textContent = 'The original photo could not load.';
  });

  function openOriginalPhoto() {
   if (!photo) return;
   tour.pause();
   showStops(false);
   showPhoto(true);
   photoToggle.focus({preventScroll:true});
  }

  function viewerTool(to) {
   return doc.getElementById('hopeSimpleToolbar')?.querySelector('[data-panel="' + to + '"]');
  }

  function previewGuide(key) {
   if (guidePreview) {
    guidePreview.element.inert = guidePreview.inert;
    guidePreview = null;
   }
   delete doc.body.dataset.hopeTourGuide;
   if (!guides[key]) return;
   const element = doc.getElementById(key === 'move' ? 'hopeQuickControls' : 'hopeSimpleToolbar');
   if (!element) return;
   guidePreview = {element, inert:element.inert};
   element.inert = true;
   doc.body.dataset.hopeTourGuide = key;
  }

  function openViewerTool(guide, action, button) {
   if (guide === 'simulations' && action !== 'simulations') {
    tour.pause();
    root.hopeProgressiveLoading.openSimulation(action, () => {
     const view = tour.get();
     if (!view.active || view.playing || view.beat?.guide !== guide || !guidePanel.contains(button)) return false;
     tour.stop({restore:false});
     return true;
    });
    return;
   }
   if (guide === 'move') {
    const move = doc.getElementById('hopeNavigationMode');
    if (!move) return;
    tour.stop({restore:false});
    move.value = action;
    move.dispatchEvent(new Event('change', {bubbles:true}));
   } else {
    const tool = viewerTool(action);
    if (!tool) return;
    tour.stop({restore:false});
    tool.click();
   }
  }

  function showGuide(key) {
   const guide = guides[key];
   guidePanel.hidden = !guide;
   guidePanel.replaceChildren();
   previewGuide(key);
   if (!guide) return;
   guidePanel.setAttribute('aria-label', guide.label);
   for (const [action, label] of guide.actions) {
    const button = doc.createElement('button');
    const icon = viewerTool(action)?.querySelector('svg')?.cloneNode(true);
    button.type = 'button';
    button.dataset.tourGuideAction = action;
    if (key === 'move') button.title = 'Leave the tour and use ' + label;
    if (icon) button.append(icon);
    const text = doc.createElement('span');
    text.textContent = label;
    button.append(text);
    button.addEventListener('click', () => openViewerTool(key, action, button));
    guidePanel.append(button);
   }
  }

  function paint(state) {
   panel.hidden = !state.active;
   launch.setAttribute('aria-expanded', String(state.active));
   setMeterRunning(state.active && state.playing);
   if (!state.active) {
    sceneLabel.hidden = true;
    photoPreview.hidden = true;
    previewImage.removeAttribute('src');
    previewGuide();
    if (wasActive && (doc.activeElement === doc.body || panel.contains(doc.activeElement))) {
     const target = returnFocus !== doc.body && returnFocus?.getClientRects().length ? returnFocus : launch;
     target.focus({preventScroll:true});
    }
    wasActive = false;
    previousStop = undefined;
    previousBeat = undefined;
    return;
   }

   const chapter = state.chapter || tour.chapters?.[state.index];
   if (!chapter) return;
   const beat = state.beat?.id || state.id;
   const comparing = state.id === 'extension' && (state.comparisonReady ?? true);
   const supporting = state.id === 'support';
   if (previousStop !== state.id) {
    byId('Progress').textContent = 'Stop ' + (state.index + 1) + ' of ' + state.total;
    for (const button of stopButtons) {
     if (button.dataset.tourStop === state.id) button.setAttribute('aria-current', 'step');
     else button.removeAttribute('aria-current');
    }
    previousStop = state.id;
   }
   if (previousBeat !== beat) {
    byId('Title').textContent = chapter.title;
    byId('Text').textContent = chapter.text;
    showPhoto(false);
    image.removeAttribute('src');
    photo = chapter.photo && root.hopeSchoolTourPhoto?.(chapter.photo);
    photoToggle.hidden = !photo;
    photoPreview.hidden = true;
    if (photo && chapter.photoPreview) {
     story.dataset.photoPreview = '';
     previewImage.src = photo.src;
    } else {
     delete story.dataset.photoPreview;
     previewImage.removeAttribute('src');
    }
    showGuide(chapter.guide);
    content.scrollTop = 0;
    previousBeat = beat;
   }
   paintMeter(state);
   byId('Compare').hidden = !comparing;
   byId('Support').hidden = !supporting;
   byId('Back').disabled = state.index === 0 && !state.beatIndex;
   const moreInStop = state.beatIndex + 1 < state.beatTotal;
   byId('Next').textContent = state.finished ? 'Finish tour' : moreInStop ? 'Next step' : 'Next stop';
   byId('Play').textContent = state.playing ? 'Pause' : state.finished ? 'Replay' : 'Resume';
   byId('Play').setAttribute('aria-label', state.playing ? 'Pause tour' : state.finished ? 'Replay tour' : 'Resume tour');
   byId('Play').hidden = reducedMotion.matches;
   for (const button of byId('Compare').querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.tourState === state.comparison));
   }
   const guide = guides[chapter.guide];
   sceneLabel.hidden = !comparing && !state.freeCamera && (!guide || !!guidePreview);
   if (comparing) sceneLabel.textContent = state.comparison === 'after' ? 'Proposed 2027 extension' : 'Existing campus';
   else if (state.freeCamera) sceneLabel.textContent = state.playing ? 'Free camera' : 'Tour paused · Free camera';
   else if (guide) sceneLabel.textContent = guide.label;

   if (!wasActive) {
    returnFocus = doc.activeElement;
    showStops(false);
    panel.focus({preventScroll:true});
   }
   wasActive = true;
  }

  function moveStop(direction) {
   showStops(false);
   if (direction < 0) tour.previous();
   else if (tour.get().finished) tour.stop();
   else tour.next();
  }

  launch.addEventListener('click', () => tour.start());
  byId('Close').addEventListener('click', () => tour.stop());
  byId('Explore').addEventListener('click', () => tour.stop({restore:false}));
  guidePanel.addEventListener('focusin', () => tour.pause());
  byId('Back').addEventListener('click', () => moveStop(-1));
  byId('Next').addEventListener('click', () => moveStop(1));
  byId('Play').addEventListener('click', () => {
   if (tour.get().playing) tour.pause();
   else {
    showStops(false);
    showPhoto(false);
    tour.play();
   }
  });
  byId('Stops').addEventListener('click', () => {
   const open = stopsPanel.hidden;
   if (open) {
    tour.pause();
    showPhoto(false);
   }
   showStops(open);
   if (open) stopButtons[tour.get().index]?.focus();
  });
  photoToggle.addEventListener('click', () => {
   if (!photo) return;
   if (photoFigure.hidden) openOriginalPhoto();
   else showPhoto(false);
  });
  photoPreview.addEventListener('focus', () => tour.pause());
  photoPreview.addEventListener('click', openOriginalPhoto);
  byId('Compare').addEventListener('click', event => {
   const choice = event.target.closest('[data-tour-state]');
   if (!choice) return;
   tour.pause();
   tour.setComparison(choice.dataset.tourState);
  });
  byId('Support').addEventListener('click', () => {
   root.hopeProgressiveLoading.openExpansion(() => {
    const view = tour.get();
    if (!view.active || view.id !== 'support') return false;
    tour.stop();
    return true;
   });
  });

  root.addEventListener('keydown', event => {
   if (!tour.get().active || event.key !== 'Escape') return;
   const loader = doc.getElementById('hopeFeatureStatus');
   if (loader && !loader.hidden) doc.getElementById('hopeFeatureDismiss')?.click();
   event.preventDefault();
   event.stopImmediatePropagation();
   if (!stopsPanel.hidden) {
    showStops(false);
    byId('Stops').focus({preventScroll:true});
   } else if (!photoFigure.hidden) {
    showPhoto(false);
    photoToggle.focus({preventScroll:true});
   } else tour.stop();
  }, true);
  panel.addEventListener('keydown', event => {
   event.stopPropagation();
   if (!stopsPanel.hidden || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
   event.preventDefault();
   if (event.key === 'ArrowLeft') tour.previous();
   else if (!tour.get().finished) tour.next();
  });
  panel.addEventListener('keyup', event => event.stopPropagation());

  reducedMotion.addEventListener?.('change', () => {
   if (reducedMotion.matches && tour.get().playing) tour.pause();
   else paint(tour.get());
  });
  tour.subscribe(paint);
  if (new URLSearchParams(root.location.search).get('tour') === 'school' && !root.location.hash) tour.start();
 }
 if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', install, {once:true});
 else install();
})(window);

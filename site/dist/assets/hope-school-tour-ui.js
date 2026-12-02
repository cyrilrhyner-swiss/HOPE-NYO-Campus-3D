(function (root) {
 'use strict';
 const doc = root.document;
 const stopIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 5h9M7 10h9M7 15h9M3 5h.1M3 10h.1M3 15h.1"/></svg>';
 const chevron = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m6 8 4 4 4-4"/></svg>';
 const closeIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m6 6 8 8m0-8-8 8"/></svg>';
 const playIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m7 4 9 6-9 6z"/></svg>';
 const guides = {
  move:{label:'Move', actions:[['orbit', 'Orbit'], ['walk', 'Walk'], ['fly', 'Fly']]},
  photos:{label:'Explore · Original school photos'},
  simulations:{label:'More simulations'}
 };
 const simulationCards = [
  {id:'evacuation', title:'Classroom evacuation', detail:'Compare one exit with two.',
   tip:'Under Buildings, choose 2027 classrooms. Then select Compare all 3 door choices.',
   icon:'<path d="M3.5 17h7V3.5h-7zM8 10h.1m5.5-1 2.5 2.5-2.5 2.5m-1-2.5h4.5"/>'},
  {id:'construction', title:'Construction timeline', detail:'Build from foundations to roof.',
   tip:'Press Play or use the Phase buttons to step through the build.',
   icon:'<path d="M2.5 17.5h15m-13 0v-8l5.5-5 5.5 5v8M7 17.5v-4h6v4M2.5 11 10 4l7.5 7"/>'},
  {id:'lighting', title:'Classroom lighting', detail:'See the planned lights after dark.',
   tip:'Select Current design for the planned fittings, then choose Night.',
   icon:'<path d="M7 14a5 5 0 1 1 6 0v2H7zm1 4h4M10 1v1M2 8H1m18 0h-1"/>'}
 ];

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

  const sceneNext = doc.createElement('button');
  sceneNext.id = 'hopeSchoolTourSceneNext';
  sceneNext.type = 'button';
  sceneNext.hidden = true;
  sceneNext.setAttribute('aria-controls', 'hopeSchoolTourPanel');
  main.append(sceneNext);

  const photoStage = doc.createElement('section');
  photoStage.id = 'hopeSchoolTourPhotoStage';
  photoStage.hidden = true;
  photoStage.setAttribute('aria-label', 'Original photos and their matching 3D views');
  photoStage.innerHTML = `
   <div id="hopeSchoolTourPhotoPairs" class="hope-tour-photo-pairs"></div>
   <nav class="hope-tour-photo-pager" aria-label="Photo comparison pages">
    <button type="button" id="hopeSchoolTourPhotoPrevious">Previous view</button>
    <span id="hopeSchoolTourPhotoPage" aria-live="polite"></span>
    <button type="button" id="hopeSchoolTourPhotoNext">Next view</button>
   </nav>`;
  main.append(photoStage);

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
       <p id="hopeSchoolTourPlace" hidden>Ngarama, Rwanda</p>
       <h2 id="hopeSchoolTourTitle"></h2>
       <p id="hopeSchoolTourText"></p>
       <p id="hopeSchoolTourWelcomeHint" hidden>Drag the model to look around.</p>
      </div>
      <a id="hopeSchoolTourPlanDetail" data-hope-project-pdf="25" aria-labelledby="hopeSchoolTourPlanLabel" aria-describedby="hopeSchoolTourPlanNote" target="_blank" rel="noopener" hidden>
       <img id="hopeSchoolTourPlanImage" alt="" width="353" height="315" decoding="async">
       <span><span id="hopeSchoolTourPlanLabel"></span><span id="hopeSchoolTourPlanNote"></span></span>
      </a>
      <div id="hopeSchoolTourGallery" role="group" aria-labelledby="hopeSchoolTourPhotoLabel" hidden>
       <p id="hopeSchoolTourPhotoLabel"></p>
       <div id="hopeSchoolTourPhotos"></div>
      </div>
     </div>
     <div id="hopeSchoolTourCompare" role="group" aria-label="Compare the campus" hidden>
      <button type="button" data-tour-state="before" aria-pressed="true">Existing campus</button>
      <button type="button" data-tour-state="after" aria-pressed="false">With the extension</button>
     </div>
     <div id="hopeSchoolTourGuide" role="group" hidden></div>
     <button type="button" id="hopeSchoolTourSupport" class="hope-tour-primary" hidden>Support the classrooms</button>
    </div>
    <figure id="hopeSchoolTourPhoto" hidden>
     <div class="hope-tour-photo-actions">
      <button type="button" id="hopeSchoolTourPhotoClose">${closeIcon} Back to this stop</button>
      <button type="button" id="hopeSchoolTourPhotoCompare" hidden>Compare with 3D</button>
     </div>
     <img id="hopeSchoolTourImage" alt="" decoding="async">
     <figcaption id="hopeSchoolTourCaption"></figcaption>
    </figure>
   </div>
   <div class="hope-tour-controls">
    <button type="button" id="hopeSchoolTourBack">Back</button>
    <button type="button" id="hopeSchoolTourPlay">Pause</button>
    <button type="button" id="hopeSchoolTourNext" class="hope-tour-primary">Next stop</button>
   </div>`;
  doc.body.append(panel);
  const actions = panel.querySelector('.hope-tour-header-actions');
  root.hopeLanguage?.mount(actions, actions.firstChild);
  const simulationDock = doc.createElement('nav');
  simulationDock.id = 'hopeSchoolTourSimulationDock';
  simulationDock.hidden = true;
  simulationDock.setAttribute('aria-label', 'Continue school tour');
  simulationDock.innerHTML = `
   <p id="hopeSchoolTourSimulationTip"></p>
   <div class="hope-tour-simulation-navigation">
    <button type="button" id="hopeSchoolTourSimulationReturn">Back to tour</button>
    <button type="button" id="hopeSchoolTourSimulationNext">Next simulation</button>
    <button type="button" id="hopeSchoolTourSimulationExit" aria-label="Exit school tour">${closeIcon}</button>
   </div>`;
  doc.body.append(simulationDock);

  const photoDock = doc.createElement('nav');
  photoDock.id = 'hopeSchoolTourPhotoDock';
  photoDock.hidden = true;
  photoDock.setAttribute('aria-label', 'School tour');
  photoDock.innerHTML = `
   <button type="button" id="hopeSchoolTourPhotoReturn">Back to this stop</button>
   <select id="hopeSchoolTourPhotoChoice" aria-label="Tour photo comparison" hidden></select>
   <button type="button" id="hopeSchoolTourPhotoExit" aria-label="Leave the tour and stay in Photos"><span>Leave tour</span>${closeIcon}</button>`;
  main.append(photoDock);

  const byId = id => doc.getElementById('hopeSchoolTour' + id);
  const content = byId('Content');
  const stopsPanel = byId('StopsPanel');
  const chapterPanel = byId('Chapter');
  const stage = doc.getElementById('view');
  const planDetail = byId('PlanDetail');
  const planImage = byId('PlanImage');
  const story = byId('Story');
  const guidePanel = byId('Guide');
  const gallery = byId('Gallery');
  const photos = byId('Photos');
  const photoPairs = byId('PhotoPairs');
  const photoFigure = byId('Photo');
  const closePhoto = byId('PhotoClose');
  const comparePhoto = byId('PhotoCompare');
  const returnFromPhoto = byId('PhotoReturn');
  const photoChoice = byId('PhotoChoice');
  const reviewPanel = doc.getElementById('photoComparePanel');
  const closeReview = doc.getElementById('closeCompare');
  const image = byId('Image');
  const caption = byId('Caption');
  const meter = byId('Meter');
  const reducedMotion = root.matchMedia('(prefers-reduced-motion: reduce)');
  const widePhotoStage = root.matchMedia('(min-width: 1500px) and (min-height: 740px)');
  const pendingPairImages = new WeakMap();
  let previousBeat;
  let wasActive = false;
  let returnFocus;
  let photoTrigger = null;
  let photoOrigin = null;
  let photoReviewOrigin = null;
  let currentPair = 0;
  let previousPhotoSlot = null;
  let meterTimer = null;
  let guidePreview = null;

  const directStops = new Set(['designDetails','simRain','simSun','controlsPhotos','controlsSimulations']);
  const simulationCloseSelector = [
   '#hopeAirClose', '#hopeRainPanel .rain-close', '#hopeSunPanel .sunClose', '#hopeLivingClose',
   '#hopeEvacClose', '#hopeConstructionClose', '#hopeLightPanel .lightClose', '#hopePhoneHeader [data-nav="close"]'
  ].join(', ');
  const detailButtons = new Map();
  function stopButton(key, label, isDetail = false) {
   const button = doc.createElement('button');
   button.type = 'button';
   button.dataset.tourStop = key;
   button.textContent = label;
   if (isDetail) button.className = 'hope-tour-detail-stop';
   button.addEventListener('click', () => {
    showStops(false);
    const state = tour.go(key);
    if (!state.moveMode) byId('Stops').focus({preventScroll:true});
   });
   stopsPanel.append(button);
   return button;
  }
  const stopButtons = (tour.chapters ?? []).map((chapter, index) => {
   const button = stopButton(chapter.id, (index + 1) + '. ' + (chapter.label || chapter.title));
   for (const beat of chapter.beats) {
    if (directStops.has(beat.id)) detailButtons.set(beat.id, stopButton(beat.id, beat.menuLabel || beat.title, true));
   }
   return button;
  });

  function syncSceneNext(state = tour.get()) {
   const welcome = state.beat?.id === 'campus' && !state.freeCamera;
   sceneNext.hidden = !state.active || state.finished || welcome || state.beat?.guide === 'photos' || !stopsPanel.hidden || !photoFigure.hidden;
   const next = byId('Next');
   sceneNext.textContent = root.hopeLanguage?.sourceText(next) ?? next.textContent;
   if (sceneNext.hidden && state.active && doc.activeElement === sceneNext) byId('Next').focus({preventScroll:true});
  }

  function paintMeter(state) {
   const value = state.finished ? 1 : (state.index + (state.progress || 0)) / state.total;
   meter.value = Math.max(0, Math.min(1, value));
   if (state.beat?.guide !== 'photos' || !photoPairs.children.length) return;
   const count = photoPairs.children.length;
   const elapsed = state.elapsed - state.beat.elapsed;
   const slot = Math.min(count - 1, Math.floor(count * elapsed / state.beat.duration));
   // Advance from the visitor's selected pair. Pausing, paging or returning
   // from the interactive model must not jump back to the first photograph.
   if (state.playing && previousPhotoSlot !== null && slot > previousPhotoSlot) {
    selectPhotoPair(currentPair + slot - previousPhotoSlot);
   }
   previousPhotoSlot = slot;
  }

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
   syncSceneNext();
  }

  function hidePhoto(restoreFocus = false) {
   const trigger = photoTrigger;
   const scroll = photoOrigin?.scroll;
   photoTrigger = null;
   photoOrigin = null;
   photoFigure.hidden = true;
   chapterPanel.hidden = !stopsPanel.hidden;
   image.removeAttribute('src');
   content.scrollTop = restoreFocus ? scroll ?? 0 : 0;
   syncSceneNext();
   if (restoreFocus) trigger?.focus({preventScroll:true});
  }

  image.addEventListener('error', () => {
   if (photoFigure.hidden) return;
   image.hidden = true;
   caption.textContent = 'The original photo could not load.';
  });

  function reviewKeyFor(photo) {
   const key = photo?.reviewKey;
   return root.hopePhotoReview?.getKeys().includes(key) ? key : null;
  }

  function syncPhotoChoice(key) {
   if (!photoChoice.hidden) photoChoice.value = [...photoChoice.options].some(option => option.value === key) ? key : '';
  }

  function showPhotoChoices(keys, current) {
   photoChoice.replaceChildren();
   photoChoice.hidden = !keys.length;
   if (photoChoice.hidden) return;
   const prompt = doc.createElement('option');
   prompt.value = '';
   prompt.disabled = true;
   prompt.textContent = 'Choose a tour view';
   photoChoice.append(prompt);
   for (const key of keys) {
    const photo = root.hopeSchoolTourPhoto?.(key);
    const reviewKey = reviewKeyFor(photo);
    if (!reviewKey) continue;
    const option = doc.createElement('option');
    option.value = reviewKey;
    option.textContent = photo.label;
    photoChoice.append(option);
   }
   syncPhotoChoice(current);
  }

  function openOriginalPhoto(key, trigger) {
   const photo = root.hopeSchoolTourPhoto?.(key, {original:true});
   if (!photo) return;
   tour.pause();
   photoOrigin = {key, scroll:content.scrollTop};
   showStops(false);
   photoTrigger = trigger;
   comparePhoto.hidden = !reviewKeyFor(photo);
   image.hidden = false;
   image.alt = photo.alt;
   caption.textContent = photo.caption;
   image.src = photo.src;
   photoFigure.hidden = false;
   chapterPanel.hidden = true;
   content.scrollTop = 0;
   syncSceneNext();
   closePhoto.focus({preventScroll:true});
  }

  function openPhotoComparison(key, button) {
   const reviewKey = reviewKeyFor(root.hopeSchoolTourPhoto?.(key));
   const loading = root.hopeProgressiveLoading;
   if (!reviewKey || !loading?.openTourPhoto) return;
   const {beat} = tour.pause();
   const origin = photoOrigin;
   loading.openTourPhoto(reviewKey, close => {
    const view = tour.get();
    if (!view.active || view.playing || view.beat !== beat) return false;
    if (origin ? photoOrigin !== origin : !photoPairs.contains(button)) return false;
    photoReviewOrigin = origin || {key, scroll:content.scrollTop};
    showPhotoChoices(beat.guide === 'photos' ? beat.photos : [], reviewKey);
    return tour.enterPhotos(close);
   }, () => tour.returnToTour());
  }

  function selectPhotoPair(index) {
   const pairs = [...photoPairs.children];
   if (!pairs.length) return;
   currentPair = (index + pairs.length) % pairs.length;
   const wide = widePhotoStage.matches;
   photoStage.dataset.layout = wide ? 'grid' : 'single';
   pairs.forEach((pair, i) => {
    const current = i === currentPair;
    pair.dataset.current = String(current);
    if (!wide && !current) return;
    for (const [image, src] of pendingPairImages.get(pair) || []) image.src = src;
    pendingPairImages.delete(pair);
   });
   byId('PhotoPage').textContent = (currentPair + 1) + ' / ' + pairs.length;
  }

  function showPhotoStage(chapter, restoredKey) {
   previousPhotoSlot = null;
   photoPairs.replaceChildren();
   if (chapter.guide !== 'photos') return;
   for (const key of chapter.photos) {
    const photo = root.hopeSchoolTourPhoto?.(key);
    if (!photo?.modelSrc) continue;
    const pair = doc.createElement('article');
    pair.className = 'hope-tour-photo-pair';
    pair.dataset.tourPhoto = key;
    const heading = doc.createElement('div');
    heading.className = 'hope-tour-pair-heading';
    const title = doc.createElement('h3');
    title.textContent = photo.label;
    const open = doc.createElement('button');
    open.type = 'button';
    open.dataset.tourPhoto = key;
    open.textContent = 'Open in 3D';
    open.setAttribute('aria-label', 'Open interactive comparison of ' + photo.label);
    open.addEventListener('click', () => openPhotoComparison(key, open));
    heading.append(title, open);
    const frames = doc.createElement('div');
    frames.className = 'hope-tour-photo-frames';
    const pending = [];
    for (const [src, label, alt] of [[photo.comparisonSrc || photo.src, 'Original photo', photo.alt], [photo.modelSrc, '3D model', photo.label + ' in the 3D model']]) {
     const figure = doc.createElement('figure');
     const image = doc.createElement('img');
     image.decoding = 'async';
     image.alt = alt;
     pending.push([image, src]);
     const caption = doc.createElement('figcaption');
     caption.textContent = label;
     figure.append(image, caption);
     frames.append(figure);
    }
    pair.append(heading, frames);
    pendingPairImages.set(pair, pending);
    photoPairs.append(pair);
   }
   selectPhotoPair(Math.max(0, [...photoPairs.children].findIndex(pair => pair.dataset.tourPhoto === restoredKey)));
  }

  function showGallery(chapter) {
   photos.replaceChildren();
   gallery.hidden = true;
   if (chapter.guide === 'photos') {
    delete story.dataset.gallery;
    return;
   }
   for (const key of chapter.photos || [chapter.photo]) {
    const photo = root.hopeSchoolTourPhoto?.(key);
    if (!photo) continue;
    const button = doc.createElement('button');
    button.type = 'button';
    button.dataset.tourPhoto = key;
    button.setAttribute('aria-label', 'Enlarge photo of ' + photo.label);
    button.setAttribute('aria-controls', 'hopeSchoolTourPhoto');
    const thumbnail = doc.createElement('img');
    thumbnail.alt = '';
    thumbnail.decoding = 'async';
    thumbnail.addEventListener('error', () => { thumbnail.hidden = true; });
    thumbnail.src = photo.src;
    const name = doc.createElement('span');
    name.textContent = photo.label;
    button.append(thumbnail, name);
    button.addEventListener('click', () => openOriginalPhoto(key, button));
    photos.append(button);
   }
   const count = photos.children.length;
   gallery.hidden = count === 0;
   story.dataset.gallery = count > 1 ? 'group' : 'single';
   byId('PhotoLabel').textContent = chapter.reference ? 'Existing school · Reference photo' : count > 1 ? 'Original site photos' : 'Original site photo';
  }

  function viewerTool(to) {
   return doc.getElementById('hopeSimpleToolbar')?.querySelector('[data-panel="' + to + '"]');
  }

  function focusStage() {
   if (!stage) return;
   stage.tabIndex = -1;
   stage.focus({preventScroll:true});
  }

  function previewGuide(key) {
   if (guidePreview) {
    guidePreview.element.inert = guidePreview.inert;
    guidePreview = null;
   }
   delete doc.body.dataset.hopeTourGuide;
   if (!guides[key] || key === 'simulations') return;
   const element = doc.getElementById(key === 'move' ? 'hopeQuickControls' : 'hopeSimpleToolbar');
   if (!element) return;
   guidePreview = {element, inert:element.inert};
   element.inert = true;
   doc.body.dataset.hopeTourGuide = key;
  }

  function openViewerTool(guide, action, button, tip) {
   if (guide === 'demo' || guide === 'simulations') {
    tour.pause();
    root.hopeProgressiveLoading.openSimulation(action, close => {
     const view = tour.get();
     const sameGuide = guide === 'demo' ? view.beat?.simulation === action : view.beat?.guide === guide;
     if (!view.active || view.playing || !sameGuide || !guidePanel.contains(button)) return false;
     const sunlight = action === 'sun' && root.HopeIntroWeather?.getSunState?.();
     if (!tour.enterSimulation(action, close, tip)) return false;
     return sunlight ? {sunlight} : true;
    }, () => {
     if (tour.get().simulation === action) tour.returnToTour();
    });
    return;
   }
   if (guide === 'move') {
    tour.setMoveMode(action);
    focusStage();
   }
  }

  function showSimulationChoices() {
   for (const {id, title, detail, tip, icon} of simulationCards) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.dataset.tourGuideAction = id;
    button.className = 'hope-tour-simulation-card';
    button.innerHTML = `<span class="hope-tour-simulation-icon" aria-hidden="true"><svg viewBox="0 0 20 20">${icon}</svg></span>`;
    const copy = doc.createElement('span');
    copy.className = 'hope-tour-simulation-card-copy';
    const name = doc.createElement('strong');
    name.textContent = title;
    const description = doc.createElement('span');
    description.textContent = detail;
    copy.append(name, description);
    button.append(copy);
    button.addEventListener('click', () => openViewerTool('simulations', id, button, tip));
    guidePanel.append(button);
   }
  }

  function showGuide(chapter) {
   const key = chapter.simulation ? 'demo' : chapter.guide;
   const guide = chapter.simulation ? {label:'Interactive simulation',actions:[[chapter.simulation, chapter.action]]} : guides[key];
   guidePanel.hidden = !guide || key === 'photos';
   guidePanel.replaceChildren();
   if (key === 'simulations') guidePanel.dataset.tourSimulationChoices = '';
   else delete guidePanel.dataset.tourSimulationChoices;
   previewGuide(key);
   if (guidePanel.hidden) return;
   guidePanel.setAttribute('aria-label', guide.label);
   if (key === 'simulations') {
    showSimulationChoices();
    return;
   }
   for (const [action, label] of guide.actions) {
    const button = doc.createElement('button');
    const icon = viewerTool(action)?.querySelector('svg')?.cloneNode(true);
    button.type = 'button';
    button.dataset.tourGuideAction = action;
    if (key === 'move') button.title = 'Try ' + label + ' in this stop';
    if (key === 'demo') {
     button.className = 'hope-tour-simulation-action';
     button.innerHTML = playIcon;
    }
    if (icon) button.append(icon);
    const text = doc.createElement('span');
    text.textContent = label;
    button.append(text);
    button.addEventListener('click', () => openViewerTool(key, action, button));
    guidePanel.append(button);
   }
  }

  function paint(state) {
   const welcome = state.active && state.beat?.id === 'campus' && !state.freeCamera;
   const showingPairs = state.active && state.beat?.guide === 'photos';
   doc.body.classList.toggle('hope-tour-welcome', welcome);
   doc.body.classList.toggle('hope-tour-facilities', state.active && state.id === 'facilities');
   doc.body.classList.toggle('hope-tour-photo-gallery', showingPairs);
   photoStage.hidden = !showingPairs;
   doc.body.classList.toggle('hope-tour-simulation-gallery', state.active && state.beat?.guide === 'simulations');
   doc.body.classList.toggle('hope-tour-design-details', state.active && state.beat?.id === 'designDetails');
   doc.body.classList.toggle('hope-tour-photo-review', state.photoReview);
   byId('Place').hidden = !welcome;
   byId('WelcomeHint').hidden = !welcome;
   const wasInSimulation = !simulationDock.hidden;
   const returnedFrom = wasInSimulation && simulationDock.dataset.simulation;
   const wasInPhotoReview = !photoDock.hidden;
   simulationDock.hidden = !state.simulation;
   photoDock.hidden = !state.photoReview;
   if (wasInPhotoReview && !state.photoReview) showPhotoChoices([]);
   launch.hidden = !!(state.simulation || state.photoReview);
   if (state.simulation) {
    simulationDock.dataset.simulation = state.simulation;
    const morePreviews = !state.simulationFromGallery && state.beatIndex + 1 < state.beatTotal;
    byId('SimulationNext').textContent = morePreviews ? 'Next simulation' : 'Continue tour';
    byId('SimulationTip').textContent = state.simulationTip || state.beat.challenge || '';
   }
   panel.hidden = !state.active;
   launch.setAttribute('aria-expanded', String(state.active));
   setMeterRunning(state.active && state.playing);
   if (!state.active) {
    sceneLabel.hidden = true;
    sceneNext.hidden = true;
    if (wasActive) {
     hidePhoto();
     photos.replaceChildren();
    }
    previewGuide();
    if (state.photoReview && !wasInPhotoReview) returnFromPhoto.focus({preventScroll:true});
    if (!state.simulation && !state.photoReview && (wasActive || wasInSimulation) && (doc.activeElement === doc.body || doc.activeElement === sceneNext || doc.activeElement === stage || panel.contains(doc.activeElement) || photoStage.contains(doc.activeElement) || simulationDock.contains(doc.activeElement))) {
     const target = returnFocus !== doc.body && returnFocus?.getClientRects().length ? returnFocus : launch;
     target.focus({preventScroll:true});
    }
    if (wasInPhotoReview && !state.photoReview) photoReviewOrigin = null;
    wasActive = false;
    previousBeat = undefined;
    return;
   }

   const chapter = state.chapter || tour.chapters?.[state.index];
   if (!chapter) return;
   const beat = state.beat?.id || state.id;
   const enteringWalk = previousBeat !== beat && state.moveMode === 'walk';
   const comparing = state.id === 'extension' && (state.comparisonReady ?? true);
   const supporting = state.id === 'support';
   if (previousBeat !== beat) {
    const position = 'Stop ' + (state.index + 1) + ' of ' + state.total;
    const parts = state.beatTotal > 1;
    byId('Progress').textContent = parts ? position + ' · ' + (state.beatIndex + 1) + '/' + state.beatTotal : position;
    byId('Stops').setAttribute('aria-label', parts ? position + ', part ' + (state.beatIndex + 1) + ' of ' + state.beatTotal + '. Choose a stop' : position + '. Choose a stop');
    byId('Title').textContent = chapter.title;
    byId('Text').textContent = chapter.text;
    planDetail.hidden = !chapter.planDetail || root.location.protocol === 'file:';
    if (!planDetail.hidden) {
     const ramp = root.HOPEDocuments?.sections.find(section => section.id === 'ramp');
     planDetail.href = ramp?.href ?? chapter.planDetail.url;
     if (ramp) planDetail.hreflang = root.HOPEDocuments.language;
     planImage.src = chapter.planDetail.preview;
     byId('PlanLabel').textContent = chapter.planDetail.label;
     byId('PlanNote').textContent = chapter.planDetail.note;
    }
    const currentStop = detailButtons.get(beat) || stopButtons[state.index];
    for (const button of [...stopButtons, ...detailButtons.values()]) {
     if (button === currentStop) button.setAttribute('aria-current', 'step');
     else button.removeAttribute('aria-current');
    }
    hidePhoto();
    showGallery(chapter);
    showPhotoStage(chapter, wasInPhotoReview ? photoReviewOrigin?.key : undefined);
    showGuide(chapter);
    content.scrollTop = 0;
    previousBeat = beat;
   }
   paintMeter(state);
   byId('Compare').hidden = !comparing;
   byId('Support').hidden = !supporting;
   byId('Back').disabled = state.index === 0 && !state.beatIndex;
   const moreInStop = state.beatIndex + 1 < state.beatTotal;
   byId('Next').textContent = welcome ? 'Begin tour' : state.finished ? 'Finish tour' : state.id === 'simulations' && moreInStop ? 'Next simulation' : moreInStop ? 'Next step' : 'Next stop';
   syncSceneNext(state);
   byId('Play').textContent = state.playing ? 'Pause' : state.finished ? 'Replay' : 'Resume';
   byId('Play').setAttribute('aria-label', state.playing ? 'Pause tour' : state.finished ? 'Replay tour' : 'Resume tour');
   byId('Play').hidden = reducedMotion.matches || (welcome && !state.playing);
   if (chapter.guide === 'move') {
    for (const button of guidePanel.children) {
     button.setAttribute('aria-pressed', String(button.dataset.tourGuideAction === state.moveMode));
    }
   }
   for (const button of byId('Compare').querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.tourState === state.comparison));
   }
   const guide = chapter.guide === 'simulations' ? null : guides[chapter.guide];
   sceneLabel.hidden = !!state.moveMode || (!comparing && !state.freeCamera && (!guide || !!guidePreview));
   if (comparing) sceneLabel.textContent = state.comparison === 'after' ? 'Proposed 2027 extension' : 'Existing campus';
   else if (state.freeCamera) sceneLabel.textContent = state.playing ? 'Free camera' : 'Tour paused · Free camera';
   else if (guide) sceneLabel.textContent = guide.label;

   if (!wasActive) {
    if (!wasInSimulation && !wasInPhotoReview) returnFocus = doc.activeElement;
    showStops(false);
    if (wasInPhotoReview) {
     const origin = photoReviewOrigin;
     const choices = showingPairs ? photoPairs.querySelectorAll('button') : photos.children;
     const target = [...choices].find(button => button.dataset.tourPhoto === origin?.key);
     content.scrollTop = origin?.scroll ?? 0;
     (target || panel).focus({preventScroll:true});
     photoReviewOrigin = null;
    } else if (wasInSimulation && !enteringWalk) {
     const action = [...guidePanel.children].find(button => button.dataset.tourGuideAction === returnedFrom);
     (action || byId('Next')).focus({preventScroll:true});
    } else if (!enteringWalk) panel.focus({preventScroll:true});
   }
   if (enteringWalk) focusStage();
   wasActive = true;
  }

  function moveStop(direction) {
   showStops(false);
   const state = tour.get();
   if (direction < 0) tour.previous();
   else if (state.finished) tour.stop();
   else if (state.beat?.id === 'campus') tour.begin();
   else tour.next();
  }

  launch.addEventListener('click', () => tour.start({autoplay:false}));
  byId('Close').addEventListener('click', () => tour.stop());
  byId('Explore').addEventListener('click', () => tour.stop({restore:false}));
  byId('SimulationReturn').addEventListener('click', () => tour.returnToTour());
  byId('SimulationNext').addEventListener('click', () => tour.returnToTour(true));
  byId('SimulationExit').addEventListener('click', () => tour.stop());
  returnFromPhoto.addEventListener('click', () => tour.returnToTour());
  photoChoice.addEventListener('change', () => {
   if (tour.get().photoReview && photoChoice.value) root.hopePhotoReview.select(photoChoice.value);
  });
  root.hopeCameraFitBridge?.subscribe(() => {
   if (!photoChoice.hidden) syncPhotoChoice(root.hopeCameraFitBridge.state().photoKey);
  });
  byId('PhotoExit').addEventListener('click', () => {
   tour.stop({restore:false});
   closeReview?.focus({preventScroll:true});
  });
  closeReview?.addEventListener('click', event => {
   if (!tour.get().photoReview) return;
   event.preventDefault();
   event.stopImmediatePropagation();
   tour.returnToTour();
  }, true);
  if (reviewPanel && root.MutationObserver) new root.MutationObserver(() => {
   if (reviewPanel.hidden && tour.get().photoReview) tour.stop({restore:false});
  }).observe(reviewPanel, {attributes:true, attributeFilter:['hidden']});
  for (const dock of [simulationDock, photoDock]) {
   for (const type of ['keydown', 'keyup']) dock.addEventListener(type, event => event.stopPropagation());
  }
  guidePanel.addEventListener('focusin', () => tour.pause());
  gallery.addEventListener('focusin', () => tour.pause());
  photoStage.addEventListener('focusin', () => tour.pause());
  photoStage.addEventListener('wheel', event => {
   if (event.deltaY && photoStage.scrollHeight > photoStage.clientHeight) tour.pause();
  }, {passive:true});
  widePhotoStage.addEventListener?.('change', () => {
   if (photoStage.hidden) return;
   const focused = doc.activeElement;
   const pairs = [...photoPairs.children];
   const focusedPair = pairs.findIndex(pair => pair.contains(focused));
   selectPhotoPair(focusedPair < 0 ? currentPair : focusedPair);
   if (widePhotoStage.matches && (focused === byId('PhotoPrevious') || focused === byId('PhotoNext'))) {
    pairs[currentPair]?.querySelector('button')?.focus({preventScroll:true});
   }
  });
  for (const [id, direction] of [['PhotoPrevious', -1], ['PhotoNext', 1]]) {
   byId(id).addEventListener('click', () => {
    tour.pause();
    selectPhotoPair(currentPair + direction);
   });
  }
  planDetail.addEventListener('focus', () => tour.pause());
  content.addEventListener('wheel', event => {
   if (event.deltaY && content.scrollHeight > content.clientHeight) tour.pause();
  }, {passive:true});
  let touchStart;
  content.addEventListener('touchstart', event => {
   touchStart = event.touches.length === 1 && content.scrollHeight > content.clientHeight
    ? {x:event.touches[0].clientX, y:event.touches[0].clientY, scroll:content.scrollTop}
    : null;
  }, {passive:true});
  content.addEventListener('touchmove', event => {
   if (!touchStart || event.touches.length !== 1) return;
   const touch = event.touches[0];
   const delta = touchStart.y - touch.clientY;
   if (Math.abs(delta) < 8 || Math.abs(delta) <= Math.abs(touchStart.x - touch.clientX)) return;
   const scrolling = delta > 0 ? touchStart.scroll + content.clientHeight < content.scrollHeight : touchStart.scroll > 0;
   touchStart = null;
   if (scrolling) tour.pause();
  }, {passive:true});
  byId('Back').addEventListener('click', () => moveStop(-1));
  byId('Next').addEventListener('click', () => moveStop(1));
  sceneNext.addEventListener('click', () => moveStop(1));
  byId('Play').addEventListener('click', () => {
   if (tour.get().playing) tour.pause();
   else {
    showStops(false);
    hidePhoto();
    tour.play();
   }
  });
  byId('Stops').addEventListener('click', () => {
   const open = stopsPanel.hidden;
   if (open) {
    tour.pause();
    hidePhoto();
   }
   showStops(open);
   if (open) {
    const state = tour.get();
    (detailButtons.get(state.beat.id) || stopButtons[state.index])?.focus();
   }
  });
  closePhoto.addEventListener('click', () => hidePhoto(true));
  comparePhoto.addEventListener('click', () => {
   if (photoOrigin) openPhotoComparison(photoOrigin.key, comparePhoto);
  });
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

  root.addEventListener('click', event => {
   if (!tour.get().simulation || !event.target?.closest?.(simulationCloseSelector)) return;
   event.preventDefault();
   event.stopImmediatePropagation();
   tour.returnToTour();
  }, true);
  root.addEventListener('keydown', event => {
   const {active, photoReview, simulation} = tour.get();
   if ((!active && !photoReview && !simulation) || event.key !== 'Escape') return;
   if ((photoReview || simulation) && [...doc.querySelectorAll('[aria-modal="true"]:not([hidden])')].some(dialog => dialog.getClientRects().length)) return;
   // The phone workspace gives its camera and share sheets first use of Escape.
   if (simulation && doc.body.classList.contains('hopePhoneSim')) return;
   const loader = doc.getElementById('hopeFeatureStatus');
   if (loader && !loader.hidden) doc.getElementById('hopeFeatureDismiss')?.click();
   event.preventDefault();
   event.stopImmediatePropagation();
   if (photoReview || simulation) {
    tour.returnToTour();
   } else if (!stopsPanel.hidden) {
    showStops(false);
    byId('Stops').focus({preventScroll:true});
   } else if (!photoFigure.hidden) {
    hidePhoto(true);
   } else tour.stop();
  }, true);
  panel.addEventListener('keydown', event => {
   event.stopPropagation();
   if (!stopsPanel.hidden || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
   event.preventDefault();
   if (event.key === 'ArrowLeft') tour.previous();
   else if (!tour.get().finished) moveStop(1);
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

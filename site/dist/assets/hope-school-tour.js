// Follow a pupil through the existing school and the proposed extension.
(function installSchoolTour(root) {
 'use strict';
 if (root.hopeSchoolTour || !root.document) return;
 const doc = root.document;
 const canvas = doc.getElementById('view');
 const chapters = Object.freeze([
  {id:'campus', label:'Campus', beats:[
   {id:'campus', title:'Welcome to NYO School', text:'Follow a pupil from nursery to primary school, then step inside the three proposed classrooms.', photo:'campus', cut:true, duration:7000}
  ]},
  {id:'nursery', label:'Nursery · Block A', beats:[
   {id:'nursery1', title:'Nursery 1 · Baby Class', text:'The first nursery year starts here in Block A. Follow the gold outline as pupils move through the three rooms.', photo:'nursery', duration:6500},
   {id:'nursery2', title:'Nursery 2 · Middle Class', text:'In their second year, pupils move next door to Middle Class.', photo:'nurseryCourtyard', duration:5600},
   {id:'nursery3', title:'Nursery 3 · Top Class', text:'Pupils finish nursery here before crossing the courtyard to Block B for primary school.', photo:'campus', duration:5900}
  ]},
  {id:'primary', label:'Primary · Block B', beats:[
   {id:'primary1', title:'Primary 1 · Block B', text:'Primary school begins here, across the courtyard from the nursery.', photo:'primaryBlock', duration:6500},
   {id:'primary2', title:'Primary 2 · Block B', text:'The next classroom is just along the veranda.', photo:'classroom', duration:6500},
   {id:'primary3', title:'Primary 3 · Block B', text:'Primary 3 is the highest grade at the school today. The proposed extension would make room for Primary 4 to 6.', photo:'primaryThree', duration:6300}
  ]},
  {id:'facilities', label:'Gardens & school facilities', beats:[
   {id:'facilities', title:'Gardens & school facilities', text:'The path leads to the garden toilets. Find the main toilets at the courtyard and the former kitchen and store beside Block A.', photos:Object.freeze(['garden','gardenToilet','storage','toilets','kitchen']), duration:16500}
  ]},
  {id:'extension', label:'Solar, rainwater & expansion', beats:[
   {id:'infrastructure', title:'Solar power and rainwater', text:'Block B’s solar panels help power the school. Gutters and downpipes carry roof runoff to three rainwater tanks around the campus.', photos:Object.freeze(['tank','tankGarden']), cut:true, duration:6600},
   {id:'reveal', pose:'infrastructure', title:'Room to finish primary school', text:'Three new classrooms for Primary 4 to 6 would let pupils stay at NYO School after Primary 3.', photo:'campus', duration:5900}
  ]},
  {id:'newClassrooms', label:'Inside the proposed extension', beats:[
   {id:'newClassrooms', title:'A shared veranda, three classrooms', text:'The roof lifts to show Primary 4, 5 and 6 side by side. A 2.70 m covered veranda connects all three classrooms.', photo:'veranda', reference:true, duration:5600},
   {id:'designLearning', title:'Take a seat in Primary 5', text:'Each room has 23 double desks, up to 46 seats, and space between the rows. The blackboard and teacher’s desk are at the front.', photo:'classroom', reference:true, duration:6500},
   {id:'designOpenings', title:'Two doors, four windows', text:'Gold outlines the doors. Blue outlines the windows on both sides, which can let daylight and fresh air reach across the room.', photo:'primaryThree', reference:true, duration:6800},
   {id:'designServices', title:'Look up at the roof', text:'One rooflight per room brings daylight deeper inside. The extended roof provides shelter along the veranda and the gutter catches rain from the roof.', photo:'roof', reference:true, duration:6600},
   {id:'designDetails', title:'How the extension is built', menuLabel:'Construction details', text:'Steel trusses, translucent roof sheets and four pendant lights per room. The model shows proposed extinguisher positions by the veranda doors.', photo:'classroom', reference:true, planDetail:Object.freeze({url:'documents/source-omitted.html#page=25',label:'Illustrative ramp detail · A‑401',note:'Location and levels to be confirmed.',preview:'assets/media/privacy-photo-omitted.svg'}), duration:13500}
  ]},
  {id:'simulations', label:'See the simulations in action', beats:[
   {id:'simAirflow', pose:'newClassrooms', demo:'airflow', simulation:'airflow', action:'Open the airflow lesson', challenge:'Open a window on each side of the classroom and compare the CO₂ curves.', title:'See fresh air move', text:'Watch the flow change from one classroom to the next. Open the lesson to try cross-ventilation yourself.', photo:'classroom', reference:true, duration:9500},
   {id:'simRain', menuLabel:'Rainwater', demo:'rain', simulation:'rain', action:'Try the rainwater controls', challenge:'Increase the rainfall and see how much water the tanks can store.', title:'Follow rain from roof to tank', text:'Follow runoff from the proposed roof to the tank. Open Rainwater to explore how the system responds to a heavier storm.', photo:'roof', reference:true, duration:9000},
   {id:'simSun', menuLabel:'Sun & shadow', pose:'designServices', demo:'sun', simulation:'sun', action:'Adjust the time of day', challenge:'Move from morning to afternoon and compare the shade along the veranda.', title:'Watch the shadows move', text:'The sun moves from morning to afternoon. Look for the changing shade along the covered veranda.', photo:'veranda', reference:true, duration:8500},
   {id:'simLife', demo:'living', simulation:'living', action:'Open Living School', challenge:'Switch from Lessons to Break and follow where pupils go.', title:'See the courtyard come to life', text:'Watch pupils cross the courtyard in groups. Try a different activity to see how they use the campus.', photo:'courtyardShade', duration:8300}
  ]},
  {id:'controls', label:'How to explore', beats:[
   {id:'controlsMove', guide:'move', title:'Move around the model', text:'In Walk mode, use WASD or the arrow keys to move and drag to look around. On a phone, use the on-screen sticks.', photo:'courtyardShade', duration:12000},
   {id:'controlsPhotos', pose:'controlsOverview', guide:'photos', title:'Compare the model with photos', menuLabel:'Photo comparisons', text:'Compare original site photos with model views from matching viewpoints.', photos:Object.freeze(['nursery','classroom','storage','gardenPath']), duration:24000},
   {id:'controlsSimulations', pose:'controlsOverview', guide:'simulations', title:'Explore more simulations', text:'Choose an activity to try it yourself.', photo:'primaryBlock', duration:12500}
  ]},
  {id:'support', label:'Support', beats:[
   {id:'support', title:'Help build the three classrooms', text:'The extension would give pupils in Ngarama room to continue their primary education at NYO School.', photo:'campus', duration:0}
  ]}
 ].map(chapter => {
  let duration = 0;
  const beats = Object.freeze(chapter.beats.map(beat => {
   const elapsed = duration;
   duration += beat.duration;
   return Object.freeze({pose:beat.id, ...beat, elapsed});
  }));
  return Object.freeze({...chapter, beats, duration, title:beats[0].title});
 }));
 const listeners = new Set();
 const gallerySimulations = new Set(['evacuation','construction','lighting']);
 const stopAliases = new Map([
  ['classroom','primary1'], ['toilets','facilities'], ['garden','facilities'], ['gardenToilet','facilities'],
  ['kitchen','facilities'], ['storage','facilities'], ['gardenVisit','facilities'], ['storageVisit','facilities'],
  ['rainwater','infrastructure']
 ]);
 const buildDuration = 3500;
 let active = false, playing = false, finished = false, index = 0, beatIndex = 0, comparison = null;
 let timer = null, deadline = 0, remaining = 0, timerGeneration = 0, resizeFrame = 0, buildFrame = 0, buildMode = null, lastBuildDraw = -Infinity;
 let original = null, outdoor = null, outdoorView = null, sunlight = null, registered = false, freeCamera = false;
 let demo = null, demoFrame = 0, lastDemoDraw = null, handoff = null;
 const scene = () => root.hopeSchoolTourScene;
 const reduced = () => !!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const now = () => root.performance.now();
 const currentBeat = () => chapters[index].beats[beatIndex];
 function timeLeft() {
  return playing && timer !== null ? Math.max(0, deadline - now()) : remaining;
 }
 function get() {
  const group = chapters[index], beat = currentBeat();
  const {id, duration} = group;
  const chapter = {...beat, id, label:group.label, duration};
  const elapsed = active ? beat.elapsed + Math.max(0, beat.duration - timeLeft()) : 0;
  const moveMode = active && beat.guide === 'move' ? scene().moveMode() : null;
  return {active, playing, photoReview:handoff?.kind === 'photos',
   simulation:handoff?.kind === 'photos' ? null : handoff?.kind ?? null, simulationTip:handoff?.tip,
   simulationFromGallery:!!handoff?.fromGallery, index, total:chapters.length, id, chapter, beat, beatIndex, beatTotal:group.beats.length,
   comparison, comparisonReady:beat.id === 'reveal', building:buildMode === 'auto' && lastBuildDraw >= 0,
   finished, freeCamera, moveMode, elapsed, duration,
   progress:duration ? elapsed / duration : active ? 1 : 0, canPrevious:active && (index > 0 || beatIndex > 0)};
 }
 function notify() {
  const state = get();
  for (const fn of listeners) fn(state);
  return state;
 }
 function findStop(value) {
  if (Number.isInteger(value)) return chapters[value] ? [value, 0] : null;
  if (typeof value !== 'string') return null;
  const key = stopAliases.get(value) ?? value;
  const group = chapters.findIndex(chapter => chapter.id === key);
  if (group >= 0) return [group, 0];
  for (const [i, chapter] of chapters.entries()) {
   const j = chapter.beats.findIndex(beat => beat.id === key);
   if (j >= 0) return [i, j];
  }
  return null;
 }
 function cancelBuildFrame() {
  if (buildFrame) root.cancelAnimationFrame(buildFrame);
  buildFrame = 0;
 }
 function cancelTimer() {
  if (timer !== null) root.clearTimeout(timer);
  timer = null;
  timerGeneration++;
  cancelBuildFrame();
  if (demoFrame) root.cancelAnimationFrame(demoFrame);
  demoFrame = 0;
 }
 function clearDemo() {
  if (demo) demo.effect.restore();
  demo = null;
  lastDemoDraw = null;
 }
 function drawDemo() {
  demoFrame = 0;
  const elapsed = currentBeat().duration - timeLeft();
  if (lastDemoDraw === null || elapsed - lastDemoDraw >= 80 || !playing) {
   const progress = playing && !reduced() ? .86 * elapsed / currentBeat().duration : demo.progress ?? .57;
   demo.progress = progress;
   const delta = lastDemoDraw === null ? 0 : (elapsed - lastDemoDraw) / 1000;
   if (demo.kind === 'airflow') demo.effect.sample(progress, delta);
   else if (demo.kind === 'living') demo.effect.sample(progress);
   else if (demo.kind === 'rain') demo.effect.sample('rain', progress, {rainVariant:'A'});
   else demo.effect.sample(demo.kind, progress);
   lastDemoDraw = elapsed;
  }
  if (playing && !reduced()) demoFrame = root.requestAnimationFrame(drawDemo);
 }
 function beginDemo(kind, progress) {
  if (!kind) return;
  const effect = kind === 'airflow' ? root.HopeIntroAirflow : kind === 'living' ? root.HopeIntroLife : root.HopeIntroWeather;
  if (!effect?.begin()) return;
  demo = {kind, effect, progress};
  drawDemo();
 }
 function finishBuild(settleScene = true) {
  buildMode = 'after';
  comparison = 'after';
  if (settleScene) scene().proposal(true, true);
 }
 function drawBuild() {
  buildFrame = 0;
  if (!active || !playing || buildMode !== 'auto') return;
  const elapsed = currentBeat().duration - timeLeft();
  const progress = Math.min(1, elapsed / buildDuration);
  if (progress >= 1) {
   finishBuild(!scene().reveal(1));
   notify();
   return;
  }
  if (elapsed - lastBuildDraw >= 50) {
   scene().reveal(progress);
   lastBuildDraw = elapsed;
  }
  buildFrame = root.requestAnimationFrame(drawBuild);
 }
 function schedule(delay) {
  cancelTimer();
  remaining = delay;
  if (!playing || !active) return;
  deadline = now() + delay;
  const generation = timerGeneration;
  timer = root.setTimeout(() => {
   if (!active || !playing || generation !== timerGeneration) return;
   timer = null;
   step(1);
  }, delay);
  if (buildMode === 'auto') {
   if (reduced() || !scene().reveal) finishBuild();
   else drawBuild();
  }
  if (demo) drawDemo();
 }
 function usesProposal(group) {
  return ['newClassrooms', 'simulations', 'controls', 'support'].includes(group.id);
 }
 function visit(next, nextBeat, first) {
  const prior = !first && currentBeat();
  const wasProposed = !first && (comparison === 'after' || usesProposal(chapters[index]));
  const leavingReveal = prior?.id === 'reveal';
  cancelTimer();
  clearDemo();
  index = next;
  beatIndex = nextBeat;
  const group = chapters[index], beat = currentBeat();
  const samePose = prior?.pose === beat.pose && prior.demo === beat.demo;
  finished = group.id === 'support';
  if (finished) playing = false;
  freeCamera = samePose && freeCamera;
  comparison = group.id === 'extension' ? 'before' : null;
  buildMode = beat.id === 'reveal' ? 'auto' : null;
  lastBuildDraw = -Infinity;
  const proposed = usesProposal(group);
  if (first || proposed !== wasProposed || leavingReveal) scene().proposal(proposed);
  // The resource and reveal beats retain one camera, including its lens.
  if (!samePose || first) {
   lastWidth = canvas?.clientWidth;
   lastHeight = canvas?.clientHeight;
   const reducedMotion = reduced();
   const animate = playing && !reducedMotion;
   scene().show(beat.pose, {cut:first || reducedMotion || (!!beat.cut && !animate), animateRoof:animate && !beat.demo, demo:beat.demo});
  }
  scene().focus?.(beat.id);
  schedule(beat.duration);
  beginDemo(beat.demo);
  return notify();
 }
 function ensureSession() {
  if (!registered && root.hopeSimulationSessions) {
   root.hopeSimulationSessions.register('school-tour', {
    isOpen:() => active,
    close:() => stop({returnOutdoor:false})
   });
   registered = true;
  }
 }
 function start(options = {}) {
  const opts = typeof options === 'object' && options ? options : {index:options};
  const next = findStop(opts.index ?? 0);
  if (!next || !scene()) return get();
  if (active) return go(opts.index ?? 0);
  if (handoff) stop();
  root.hopeConstructionIntro?.skip?.();
  if (root.HOPEGuidedVisit?.get().active) root.HOPEGuidedVisit.stop();
  root.hopeCampusNavigation.stopLegacyTour();
  ensureSession();
  const td = root.hopeTDOutdoor;
  outdoor = td?.get().enabled ? {...td.get()} : null;
  outdoorView = outdoor ? scene().capture() : null;
  if (outdoor) td.close();
  if (registered) root.hopeSimulationSessions.activate('school-tour');
  sunlight = root.hopeSunSimulation?.get?.();
  root.hopeSunSimulation?.close?.();
  root.hopeSunSimulation?.suspend?.();
  root.hopeSimulationToolbar?.close?.();
  original = scene().capture();
  active = true;
  playing = opts.autoplay === undefined ? !reduced() : !!opts.autoplay;
  doc.body.classList.add('hope-school-touring');
  try {
   scene().begin();
   return visit(...next, true);
  } catch (error) {
   stop();
   throw error;
  }
 }
 function go(value) {
  const next = findStop(value);
  if (!next) return get();
  if (!active) return start({index:value});
  return visit(...next, false);
 }
 function begin() {
  if (!active || currentBeat().id !== 'campus') return get();
  playing = !reduced();
  return step(1);
 }
 function step(direction) {
  if (!active) return get();
  const nextBeat = beatIndex + direction;
  const group = chapters[index];
  if (group.beats[nextBeat]) return visit(index, nextBeat, false);
  const next = index + direction;
  if (!chapters[next]) return get();
  return visit(next, direction < 0 ? chapters[next].beats.length - 1 : 0, false);
 }
 function pause({interrupt = false} = {}) {
  if (!active || !playing) return get();
  remaining = timeLeft();
  cancelTimer();
  playing = false;
  scene().freeze({interrupt});
  return notify();
 }
 function play() {
  if (!active) return start({autoplay:true});
  if (playing) return get();
  playing = true;
  if (finished) return go(0);
  if (!freeCamera) scene().resume();
  const restartDemo = demo && remaining === currentBeat().duration;
  if (restartDemo) clearDemo();
  schedule(remaining);
  if (restartDemo) beginDemo(currentBeat().demo);
  return notify();
 }
 function setComparison(value) {
  if (!active || currentBeat().id !== 'reveal' || !['before','after'].includes(value)) return get();
  if (value === comparison && buildMode === value) return get();
  cancelBuildFrame();
  buildMode = value;
  comparison = value;
  scene().proposal(value === 'after', true);
  scene().focus?.('reveal');
  return notify();
 }
 function enterSimulation(kind, close, tip) {
  const beat = currentBeat();
  const fromGallery = beat.guide === 'simulations' && gallerySimulations.has(kind);
  if (!active || !kind || (!fromGallery && beat.simulation !== kind) || typeof close !== 'function') return false;
  remaining = timeLeft();
  const demoProgress = demo?.progress;
  cancelTimer();
  clearDemo();
  const snapshot = scene().capture({rememberTransition:true});
  scene().leave();
  active = false;
  playing = false;
  handoff = {kind, close, snapshot, demoProgress, tip:fromGallery ? tip : beat.challenge, fromGallery};
  doc.body.classList.remove('hope-school-touring');
  notify();
  return true;
 }
 function enterPhotos(close) {
  if (!active || typeof close !== 'function') return false;
  pause();
  clearDemo();
  const snapshot = scene().capture();
  scene().leave();
  handoff = {kind:'photos', close, snapshot};
  active = false;
  doc.body.classList.remove('hope-school-touring');
  notify();
  return true;
 }
 function closeSimulation() {
  const {close} = handoff;
  handoff = null;
  close();
  if (registered) root.hopeSimulationSessions.activate('school-tour');
  root.hopeSunSimulation?.close?.();
  root.hopeSunSimulation?.suspend?.();
  root.hopeSimulationToolbar?.close?.();
 }
 function returnToTour(advance = false) {
  if (!handoff) return get();
  const {kind, close, snapshot, demoProgress} = handoff;
  if (kind === 'photos') {
   handoff = null;
   close();
  } else closeSimulation();
  active = true;
  doc.body.classList.add('hope-school-touring');
  if (advance && kind !== 'photos') {
   scene().begin();
   const next = beatIndex + 1;
   return chapters[index].beats[next] ? visit(index, next, true) : visit(index + 1, 0, true);
  }
  const beat = currentBeat();
  scene().restore(snapshot);
  if (buildMode === 'auto' && lastBuildDraw >= 0) scene().reveal(lastBuildDraw / buildDuration);
  if (beat.demo) beginDemo(beat.demo, demoProgress);
  else scene().restoreFocus?.(beat.id);
  lastWidth = canvas?.clientWidth;
  lastHeight = canvas?.clientHeight;
  return notify();
 }
 function stop(options = {}) {
  if (!active && !handoff) return get();
  const leavingPhotos = handoff?.kind === 'photos';
  if (leavingPhotos) {
   const {close} = handoff;
   handoff = null;
   if (options.restore !== false) close();
  } else if (handoff) closeSimulation();
  const onBuildBeat = buildMode === 'auto' && currentBeat().id === 'reveal';
  cancelTimer();
  clearDemo();
  if (resizeFrame) root.cancelAnimationFrame(resizeFrame);
  resizeFrame = 0;
  active = false;
  playing = false;
  comparison = null;
  buildMode = null;
  finished = false;
  freeCamera = false;
  doc.body.classList.remove('hope-school-touring');
  try {
   if (options.restore !== false) {
    scene().restore(original);
    if (outdoor && options.returnOutdoor !== false) {
     root.hopeTDOutdoor.open(outdoor.mode);
     root.hopeTDOutdoor.clean(outdoor.clean);
     scene().restore(outdoorView);
    }
    if (sunlight?.enabled) {
     root.hopeSunSimulation.set({enabled:true, minutes:sunlight.minutes});
     if (sunlight.playing) root.hopeSunSimulation.play();
    }
   } else if (!leavingPhotos) {
    if (onBuildBeat) scene().proposal(lastBuildDraw > 0);
    scene().leave();
   }
  } finally {
   original = null; outdoor = null; outdoorView = null; sunlight = null;
  }
  return notify();
 }
 function userOrbit() {
  if (!active || (freeCamera && !playing)) return;
  freeCamera = true;
  if (playing) return pause({interrupt:true});
  scene().freeze({interrupt:true});
  return notify();
 }
 function setMoveMode(mode) {
  if (!active || currentBeat().guide !== 'move' || !['orbit','walk','fly'].includes(mode)) return get();
  if (mode !== scene().moveMode()) scene().setMoveMode(mode);
  return userOrbit() || notify();
 }
 function interactWithMovement() {
  if (active && currentBeat().guide === 'move') userOrbit();
 }
 doc.addEventListener('visibilitychange', () => { if (doc.hidden) pause(); });
 canvas?.addEventListener('pointerdown', () => {
  if (active && currentBeat().guide === 'move') {
   canvas.tabIndex = -1;
   canvas.focus({preventScroll:true});
  }
  userOrbit();
 }, true);
 canvas?.addEventListener('wheel', userOrbit, {capture:true, passive:true});
 doc.getElementById('mobileNavigation')?.addEventListener('pointerdown', interactWithMovement, true);
 doc.getElementById('navActions')?.addEventListener('change', interactWithMovement, true);
 doc.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.target?.closest?.('input,select,textarea,button,[contenteditable]')) return;
  if (/^(?:[wasdqexc+=_\- ]|arrow(?:up|down|left|right)|page(?:up|down))$/i.test(event.key)) interactWithMovement();
 }, true);
 root.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change', event => {
  if (!event.matches || !active) return;
  pause();
  if (buildMode === 'auto') finishBuild();
  if (demo) drawDemo();
  if (!freeCamera && currentBeat().guide !== 'move') scene().show(currentBeat().pose, {cut:true,demo:currentBeat().demo});
  scene().focus?.(currentBeat().id);
  notify();
 });
 let lastWidth, lastHeight;
 function refitViewport() {
  if (!active || freeCamera || currentBeat().guide === 'move' || !canvas || resizeFrame) return;
  if (canvas.clientWidth === lastWidth && canvas.clientHeight === lastHeight) return;
  resizeFrame = root.requestAnimationFrame(() => {
   resizeFrame = 0;
   if (active && !freeCamera && currentBeat().guide !== 'move') {
    lastWidth = canvas.clientWidth; lastHeight = canvas.clientHeight;
    scene().show(currentBeat().pose, {cut:true,demo:currentBeat().demo});
    scene().focus?.(currentBeat().id);
   }
  });
 }
 root.addEventListener('resize', refitViewport);
 if (root.ResizeObserver && canvas) new root.ResizeObserver(refitViewport).observe(canvas);
 const api = {chapters, start, begin, stop, go, pause, play, setComparison, setMoveMode, enterSimulation, enterPhotos, returnToTour, get,
  next:() => step(1),
  previous:() => step(-1),
  subscribe(fn) {
   if (typeof fn !== 'function') throw new TypeError('Expected a school tour listener');
   listeners.add(fn); fn(get());
   return () => listeners.delete(fn);
  }
 };
 root.hopeSchoolTour = Object.freeze(api);
 ensureSession();
})(window);

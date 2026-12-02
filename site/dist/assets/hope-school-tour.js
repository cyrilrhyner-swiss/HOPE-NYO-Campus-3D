// Follow a pupil through the existing school and the proposed extension.
(function installSchoolTour(root) {
 'use strict';
 if (root.hopeSchoolTour || !root.document) return;
 const doc = root.document;
 const canvas = doc.getElementById('view');
 const classroomPreview = Object.freeze({delay:2500, duration:2800});
 const chapters = Object.freeze([
  {id:'campus', label:'Campus', beats:[
   {id:'campus', title:'Start in the courtyard', text:'At NYO School in Ngarama, the nursery and primary blocks share a courtyard. Follow a pupil from Nursery 1 through the first three primary grades.', photo:'campus', duration:7000}
  ]},
  {id:'nursery', label:'Nursery · Block A', beats:[
   {id:'nursery1', title:'Nursery 1 · Baby Class', text:'The first nursery year starts here in Block A. Follow the gold outline as pupils move through the three rooms.', photo:'nursery', photoPreview:classroomPreview, duration:6500},
   {id:'nursery2', title:'Nursery 2 · Middle Class', text:'In their second year, pupils move next door to Middle Class.', duration:5600},
   {id:'nursery3', title:'Nursery 3 · Top Class', text:'Pupils finish nursery here before crossing the courtyard to Block B for primary school.', duration:5900}
  ]},
  {id:'primary', label:'Primary · Block B', beats:[
   {id:'primary1', title:'Primary 1 · Block B', text:'Primary school begins here, across the courtyard from the nursery.', duration:6500},
   {id:'primary2', title:'Primary 2 · Block B', text:'The next classroom is just along the veranda.', photo:'classroom', photoPreview:classroomPreview, duration:6500},
   {id:'primary3', title:'Primary 3 · Block B', text:'Primary 3 is the highest grade at the school today. The proposed extension would make room for Primary 4 to 6.', duration:6300}
  ]},
  {id:'facilities', label:'Toilets, garden & kitchen', beats:[
   {id:'facilities', title:'Toilets, garden and kitchen', text:'Paths lead from the classrooms to the toilets and vegetable garden. The kitchen prepares the school’s daily meals.', photo:'garden', photoPreview:{delay:1500, duration:2800}, duration:7200}
  ]},
  {id:'extension', label:'Solar, rainwater & expansion', beats:[
   {id:'infrastructure', title:'Solar power and rainwater', text:'Block B’s solar panels help power the school. Gutters and downpipes carry roof runoff to three rainwater tanks around the campus.', photo:'tank', cut:true, duration:6600},
   {id:'reveal', pose:'infrastructure', title:'Room to finish primary school', text:'Three new classrooms for Primary 4 to 6 would let pupils stay at NYO School after Primary 3.', duration:5900}
  ]},
  {id:'newClassrooms', label:'Inside the proposed extension', beats:[
   {id:'newClassrooms', title:'Three more classrooms', text:'With the roof hidden, you can see how the rooms for Primary 4, 5 and 6 fit side by side.', duration:4300},
   {id:'designOpenings', title:'Doors, daylight and fresh air', text:'Blue marks four windows for daylight and fresh air. Gold marks two doors. All three classrooms share this layout.', duration:4800}
  ]},
  {id:'controls', label:'How to explore', beats:[
   {id:'controlsMove', guide:'move', title:'Move around the model', text:'Orbit the campus, walk at ground level or fly overhead. Drag to turn and pinch to zoom.', duration:5200},
   {id:'controlsPhotos', pose:'controlsMove', guide:'photos', title:'Compare the model with photos', text:'Open Photos for original images and their matching 3D views.', duration:4300},
   {id:'controlsSimulations', pose:'controlsMove', guide:'simulations', title:'Try a simulation', text:'Try rainwater, airflow, sunlight and construction in Simulations.', duration:4300}
  ]},
  {id:'support', label:'Support', beats:[
   {id:'support', title:'Help build the three classrooms', text:'The extension would give pupils in Ngarama room to continue their primary education at NYO School.', duration:0}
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
 const stopAliases = new Map([
  ['classroom','primary1'], ['toilets','facilities'], ['garden','facilities'],
  ['kitchen','facilities'], ['rainwater','infrastructure']
 ]);
 const buildDuration = 3500;
 let active = false, playing = false, finished = false, index = 0, beatIndex = 0, comparison = null;
 let timer = null, deadline = 0, remaining = 0, timerGeneration = 0, resizeFrame = 0, buildFrame = 0, buildMode = null, lastBuildDraw = -Infinity;
 let original = null, outdoor = null, outdoorView = null, sunlight = null, registered = false, freeCamera = false;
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
  return {active, playing, index, total:chapters.length, id, chapter, beat, beatIndex, beatTotal:group.beats.length,
   comparison, comparisonReady:beat.id === 'reveal', building:buildMode === 'auto' && lastBuildDraw >= 0,
   finished, freeCamera, elapsed, duration,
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
 }
 function usesProposal(group) {
  return ['newClassrooms', 'controls', 'support'].includes(group.id);
 }
 function visit(next, nextBeat, first) {
  const prior = !first && currentBeat();
  const wasProposed = !first && (comparison === 'after' || usesProposal(chapters[index]));
  const leavingReveal = prior?.id === 'reveal';
  cancelTimer();
  index = next;
  beatIndex = nextBeat;
  const group = chapters[index], beat = currentBeat();
  const samePose = prior?.pose === beat.pose;
  finished = group.id === 'support';
  if (finished) playing = false;
  freeCamera = samePose && freeCamera;
  comparison = group.id === 'extension' ? 'before' : null;
  buildMode = beat.id === 'reveal' ? 'auto' : null;
  lastBuildDraw = -Infinity;
  const proposed = usesProposal(group);
  if (first || proposed !== wasProposed || leavingReveal) scene().proposal(proposed);
  // The resource and reveal beats retain one camera, including its lens.
  if (!samePose) {
   lastWidth = canvas?.clientWidth;
   lastHeight = canvas?.clientHeight;
   const reducedMotion = reduced();
   const animate = playing && !reducedMotion;
   scene().show(beat.pose, {cut:first || reducedMotion || (!!beat.cut && !animate), animateRoof:animate});
  }
  scene().focus?.(beat.id);
  schedule(beat.duration);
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
  schedule(remaining);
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
 function stop(options = {}) {
  if (!active) return get();
  const onBuildBeat = buildMode === 'auto' && currentBeat().id === 'reveal';
  cancelTimer();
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
   } else {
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
 doc.addEventListener('visibilitychange', () => { if (doc.hidden) pause(); });
 canvas?.addEventListener('pointerdown', userOrbit, true);
 canvas?.addEventListener('wheel', userOrbit, {capture:true, passive:true});
 root.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change', event => {
  if (!event.matches || !active) return;
  pause();
  if (buildMode === 'auto') finishBuild();
  if (!freeCamera) scene().show(currentBeat().pose, {cut:true});
  scene().focus?.(currentBeat().id);
  notify();
 });
 let lastWidth, lastHeight;
 function refitViewport() {
  if (!active || freeCamera || !canvas || resizeFrame) return;
  if (canvas.clientWidth === lastWidth && canvas.clientHeight === lastHeight) return;
  resizeFrame = root.requestAnimationFrame(() => {
   resizeFrame = 0;
   if (active && !freeCamera) {
    lastWidth = canvas.clientWidth; lastHeight = canvas.clientHeight;
    scene().show(currentBeat().pose, {cut:true});
    scene().focus?.(currentBeat().id);
   }
  });
 }
 root.addEventListener('resize', refitViewport);
 if (root.ResizeObserver && canvas) new root.ResizeObserver(refitViewport).observe(canvas);
 const api = {chapters, start, stop, go, pause, play, setComparison, get,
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

// Exercise the hosted landing clock deterministically and then boot the real model/viewer.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const dist = path.join(__dirname, '../dist');
const introFile = 'assets/hope-construction-intro.js';
const source = fs.readFileSync(path.join(dist, introFile), 'utf8');
const schoolTitleMs = 2500;
const buildTitleMs = 2300;
const holdMs = schoolTitleMs + buildTitleMs;
const buildMs = 8900;
const revealMs = 2800;
const postBuildMs = revealMs + 13500;
const builtAt = holdMs + buildMs;
const nightAt = builtAt + revealMs;

function eventBus() {
  const handlers = new Map();
  return {
    addEventListener(type, fn) {
      if (!handlers.has(type)) handlers.set(type, new Set());
      handlers.get(type).add(fn);
    },
    removeEventListener(type, fn) { handlers.get(type)?.delete(fn); },
    emit(type, event = {}) {
      for (const fn of handlers.get(type) || []) fn(event);
    }
  };
}

function clock() {
  let time = 0, next = 0;
  const frames = new Map();
  const step = ms => {
    time += ms;
    const ready = [...frames.values()];
    frames.clear();
    for (const fn of ready) fn(time);
  };
  return {
    requestAnimationFrame(fn) { frames.set(++next, fn); return next; },
    cancelAnimationFrame(id) { frames.delete(id); },
    get pending() { return frames.size; },
    step,
    advance(ms) {
      while (ms > 0) {
        const dt = Math.min(100, ms);
        step(dt); ms -= dt;
      }
    }
  };
}

function hitTarget(id, attributes = {}, parent = null) {
  return {
    id,
    closest(selectors) {
      for (const selector of selectors.split(',').map(s => s.trim())) {
        if (selector === '#' + id) return this;
        const parts = selector.split(/\s+/);
        if (parts.length === 2 && this.closest(parts[1]) === this && parent?.closest(parts[0])) return this;
        const data = /^\[([\w-]+)(?:=["']?([^"'\]]+)["']?)?\]$/.exec(selector);
        if (data && Object.hasOwn(attributes, data[1]) &&
            (data[2] === undefined || data[2] === attributes[data[1]])) return this;
      }
      return parent?.closest(selectors) || null;
    }
  };
}

function fixture({url = 'https://school.test/', portable = false, reduced = false, hidden = false, previews = true,
  waitForDraw = false, localStorage, sessionStorage} = {}) {
  const timer = clock(), log = [], effects = [], classes = new Set(), nodes = new Map();
  const doc = {
    ...eventBus(), hidden,
    body:{classList:{add:name=>classes.add(name), remove:(...names)=>names.forEach(name=>classes.delete(name))}},
    getElementById:id=>nodes.get(id) || null,
    createElement() {
      const element = {...eventBus(), attributes:{}, style:{}, children:[], contains:target=>target===element,
        setAttribute(k,v){this.attributes[k]=v;}, appendChild(child){this.children.push(child);},
        remove:()=>nodes.delete(element.id), focus:()=>{doc.activeElement=element;}};
      return element;
    }
  };
  const launch = {focus:()=>{ doc.activeElement = launch; }};
  nodes.set('main', {appendChild:el=>nodes.set(el.id, el)});
  nodes.set('hopeSchoolTourLaunch', launch);
  nodes.set('view', eventBus());
  if (portable) nodes.set('hopePortableMediaBank', {});
  const motion = {...eventBus(), matches:reduced};
  let lastProgress = null, sceneActive = false;
  const root = {
    ...eventBus(), document:doc, location:new URL(url), matchMedia:()=>motion,
    get localStorage() { return typeof localStorage === 'function' ? localStorage() : localStorage; },
    sessionStorage,
    requestAnimationFrame:timer.requestAnimationFrame, cancelAnimationFrame:timer.cancelAnimationFrame,
    hopeRenderStats:{frames:5},
    hopeCampusNavigation:{introProposalPoint:()=>({x:270,y:220}), frameIntro:({cut})=>{ if(cut)log.push('camera'); return true; }},
    hopeConstructionIntroScene:{
      get:()=>({active:sceneActive}),
      start:()=>{ sceneActive=true; log.push('start'); if(!waitForDraw)root.hopeRenderStats.frames++; return true; },
      progress:p=>{ lastProgress = p; return true; },
      finish:()=>{ if (!sceneActive) return false; sceneActive=false; log.push('finish'); return true; },
      abort:()=>{ if (!sceneActive) return false; sceneActive=false; log.push('abort'); return true; }
    }
  };
  const activeEffects = new Set();
  const preview = name => ({
    begin() {
      assert(!activeEffects.has(name), `${name} should only start once`);
      activeEffects.add(name);
      effects.push({type:'begin',name,showing:[...activeEffects]});
      return true;
    },
    sample(first, second) {
      assert(activeEffects.has(name), `${name} must begin before its first sample`);
      const phase = name === 'weather' ? first : name;
      const progress = name === 'weather' ? second : first;
      assert(Number.isFinite(progress) && progress >= 0 && progress <= 1, `${phase} normalized progress`);
      if (name !== 'weather') assert(Number.isFinite(second) && second >= 0, `${phase} elapsed seconds`);
      effects.push({type:'sample',name,phase,progress,showing:[...activeEffects]});
    },
    restore() {
      if (!activeEffects.delete(name)) return false;
      effects.push({type:'restore',name,showing:[...activeEffects]});
      return true;
    }
  });
  if (previews) {
    root.HopeIntroWeather = preview('weather');
    root.HopeIntroAirflow = preview('airflow');
    root.HopeIntroLife = preview('life');
  }
  vm.runInNewContext(source, {window:root, URLSearchParams});
  return {api:root.hopeConstructionIntro, root, doc, motion, log, effects, activeEffects, timer, classes, progress:()=>lastProgress};
}

for (const suffix of ['?tour=school', '?align=b', '?lesson=airflow', '?outdoor=td&view=forest',
  '?simulations=1', '#hope=shared', '?utm_source=invite&align=b', '?unrecognised=1', '#garden']) {
  const f = fixture({url:'https://school.test/'+suffix});
  assert.equal(f.api.start(), false, suffix);
  assert.equal(f.api.canReplay(), false, suffix);
  assert.equal(f.api.replay(), false, suffix);
  assert.equal(f.log.length, 0, 'routed pages keep ownership of their camera');
}
for (const options of [{url:'file:///campus.html'}, {portable:true}]) {
  const f = fixture(options);
  assert.equal(f.api.start(), false);
  assert.equal(f.api.replay(), false);
  assert.equal(f.log.length, 0);
}
const f = fixture({url:'https://school.test/?utm_source=mail&fbclid=abc'});
assert(f.api.start());
assert.deepEqual(f.log, ['camera','start']);
assert(f.classes.has('hope-construction-intro'));
const openingCaption = f.doc.getElementById('hopeConstructionIntroCaption');
const captionText = caption => caption.children.map(node=>node.textContent);
assert(openingCaption.hidden,'the opening caption waits for the campus draw');
assert.equal(openingCaption.attributes.role,'status');
f.timer.step(0);
assert(!openingCaption.hidden);
assert.deepEqual(captionText(openingCaption),['NYO School today','Ngarama, Rwanda']);
assert.equal(openingCaption.attributes['data-phase'],'existing');
assert(Number(openingCaption.style.scale)<.1 && Number(openingCaption.style.opacity)===0,'the first title starts tiny in the centre');
f.timer.advance(400);
assert(Number(openingCaption.style.scale)>.75 && Number(openingCaption.style.scale)<1,'the first title grows before settling');
f.timer.advance(500);
assert.equal(openingCaption.style.scale,'1');
assert.equal(openingCaption.style.opacity,'1');
f.timer.advance(schoolTitleMs-901);
assert.equal(f.progress(), null, 'the existing school stays in view throughout the first title');
assert.deepEqual(captionText(openingCaption),['NYO School today','Ngarama, Rwanda']);
assert(Number(openingCaption.style.opacity)<.01,'the first title has faded before the next one appears');
f.timer.step(1);
assert.equal(f.progress(), null);
assert(!openingCaption.hidden);
assert.deepEqual(captionText(openingCaption),['Let’s build three more classrooms','HOPE extension · Proposed for 2027']);
assert.equal(openingCaption.attributes['data-phase'],'build-title');
f.timer.advance(600);
assert.equal(openingCaption.style.opacity,'1');
assert.equal(f.progress(), null,'the second title gets its own beat before any construction');
f.doc.hidden = true;
f.doc.emit('visibilitychange');
f.timer.step(40000);
f.doc.hidden = false;
f.doc.emit('visibilitychange');
f.timer.step(0);
assert.equal(openingCaption.style.opacity,'1','the title clock pauses along with construction when leaving the tab');
f.timer.advance(buildTitleMs-601);
assert.equal(f.progress(), null);
assert(Number(openingCaption.style.opacity)<.01,'the second title fades out before the building appears');
f.timer.step(1);
assert.equal(f.progress(), 0);
assert(openingCaption.hidden);
assert.equal(openingCaption.attributes['data-phase'],'construction');
f.timer.advance(buildMs/2);
assert(Math.abs(f.progress()-50) < .5);
assert(openingCaption.hidden,'the brief build caption clears while construction is still going');
const middle = f.progress();
f.doc.hidden = true;
f.doc.emit('visibilitychange');
assert.equal(f.timer.pending, 0);
f.timer.step(180000);
f.doc.hidden = false;
f.doc.emit('visibilitychange');
f.timer.step(0);
assert.equal(f.progress(), middle, 'resumed page retains the last foreground phase');
f.timer.advance(buildMs/2+300);
assert.deepEqual(captionText(openingCaption),['Three planned classrooms','138 planned places · 2027']);
assert.equal(openingCaption.attributes['data-phase'],'reveal');
assert(!openingCaption.hidden && !f.effects.length,'the finished extension is captioned in daylight');
const marker=f.doc.getElementById('hopeIntroProposalMarker');
assert(!marker.hidden && marker.style.left==='270px' && marker.style.top==='220px');
f.timer.advance(revealMs-300);
assert(openingCaption.hidden && marker.hidden,'the caption and marker clear before the night preview');
f.timer.advance(postBuildMs-revealMs);
assert.deepEqual(f.log, ['camera','start','finish']);
assert(!f.api.get().active && !f.classes.size && !f.timer.pending);
assert.equal(f.doc.getElementById('hopeConstructionIntroSkip'), null);
assert.equal(f.doc.getElementById('hopeConstructionIntroCaption'), null);
assert.equal(f.doc.getElementById('hopeIntroProposalMarker'), null);
assert.equal(f.api.start(), false, 'ordinary use never restarts a completed landing');
const previewSamples = f.effects.filter(event=>event.type==='sample');
assert.deepEqual([...new Set(previewSamples.map(event=>event.phase))], ['night','rain','sun','airflow','life']);
assert(previewSamples.some(event=>event.phase==='sun'&&event.showing.includes('airflow')), 'sunlight keeps moving during the airflow cutaway');
assert(previewSamples.some(event=>event.phase==='life'&&event.showing.length===1), 'the last campus activity runs with normal weather and restored roofs');
assert.deepEqual(f.effects.filter(event=>event.type==='begin').map(event=>event.name),['weather','airflow','life']);
assert.deepEqual(f.effects.filter(event=>event.type==='restore').map(event=>event.name).sort(),['airflow','life','weather']);
assert.equal(f.activeEffects.size,0);
for (const phase of ['night','rain','sun','airflow','life']) {
  const samples = previewSamples.filter(sample=>sample.phase===phase).map(sample=>sample.progress);
  assert(samples.length>1 && samples.some(progress=>progress>0 && progress<1), `${phase} is shown between transitions`);
  assert(samples.every((value,index)=>!index||value>=samples[index-1]),`${phase} advances without resetting its clock`);
}
function memoryStorage() {
  const items = new Map();
  return {getItem:key=>items.get(key) ?? null, setItem:(key,value)=>items.set(key,value)};
}
const localStorage = memoryStorage();
const legacySeenKey = 'hope.campus.intro.seen.v1';
localStorage.setItem(legacySeenKey, '1');
const firstOpen = fixture({localStorage});
assert(firstOpen.api.start());
assert(!firstOpen.api.canReplay(), 'replay is unavailable while the intro is already playing');
firstOpen.api.skip();
const reopened = fixture({localStorage,url:'https://school.test/?utm_source=invite'});
assert(reopened.api.start(), 'the ordinary link autoplays on a new page even after skipping on a previous visit');
assert.deepEqual(reopened.log, ['camera','start']);
assert.equal(reopened.api.start(), false, 'start cannot run twice on one page');
reopened.timer.step(0);
assert.deepEqual(captionText(reopened.doc.getElementById('hopeConstructionIntroCaption')), ['NYO School today','Ngarama, Rwanda']);
reopened.timer.advance(holdMs+buildMs+postBuildMs);
assert.deepEqual(reopened.log, ['camera','start','finish']);
assert(fixture({localStorage}).api.start(), 'reopening after a completed intro also autoplays');
assert(reopened.api.canReplay());
assert(reopened.api.replay(), 'a completed intro can be replayed on the same page');
assert.equal(reopened.doc.activeElement, reopened.doc.getElementById('hopeConstructionIntroSkip'));
reopened.timer.step(0);
assert.equal(reopened.doc.getElementById('hopeConstructionIntroCaption').attributes['data-phase'], 'existing');
reopened.timer.advance(holdMs);
assert.equal(reopened.progress(), 0, 'replay resets the construction clock');
assert(reopened.api.skip());
assert.deepEqual(reopened.log, ['camera','start','finish','camera','start','finish']);

const unavailableStorage = () => { throw new Error('storage blocked'); };
const sessionStorage = memoryStorage();
sessionStorage.setItem(legacySeenKey, '1');
const availableTab = {localStorage:unavailableStorage, sessionStorage};
assert(fixture(availableTab).api.start(), 'blocked local storage still permits a first visit');
assert(fixture(availableTab).api.start(), 'a legacy session marker also permits autoplay after reload');
const blocked = fixture({localStorage:unavailableStorage, sessionStorage:{getItem:unavailableStorage,setItem:unavailableStorage}});
assert(blocked.api.start());
assert(blocked.api.skip());
assert.equal(blocked.api.start(), false, 'the in-document guard prevents a second autoplay');
assert(blocked.api.replay(), 'replay works when both kinds of storage are unavailable');
blocked.api.skip();

const stalled = fixture();
stalled.api.start(); stalled.timer.step(0); stalled.timer.step(holdMs+buildMs+postBuildMs);
assert.deepEqual(stalled.log,['camera','start','finish']);
assert(!stalled.api.get().active&&!stalled.timer.pending,'a stalled foreground frame does not make the opening run indefinitely');

const delayedDraw = fixture({waitForDraw:true});
delayedDraw.api.start();
delayedDraw.timer.advance(holdMs + buildMs);
const delayedCaption = delayedDraw.doc.getElementById('hopeConstructionIntroCaption');
assert(delayedCaption.hidden);
assert.equal(delayedDraw.progress(), null,'a frame drawn before the intro cannot start the hold');
delayedDraw.root.hopeRenderStats.frames++;
delayedDraw.timer.step(32);
assert(!delayedCaption.hidden);
delayedDraw.timer.advance(holdMs-1);
assert.equal(delayedDraw.progress(), null,'the first completed intro frame gets the full reading hold');
delayedDraw.timer.step(1);
assert.equal(delayedDraw.progress(), 0);
delayedDraw.api.skip();
assert.equal(delayedDraw.doc.getElementById('hopeConstructionIntroCaption'), null);

const exploring = fixture();
exploring.api.start(); exploring.timer.step(0);
const canvas = hitTarget('view');
exploring.doc.emit('pointerdown', {target:canvas,pointerId:1,pointerType:'touch'});
exploring.doc.emit('pointerdown', {target:canvas,pointerId:2,pointerType:'touch'});
exploring.timer.advance(holdMs+600);
const phaseBeforeMovement = exploring.progress();
for (const [type,event] of [
  ['pointermove',{target:canvas,pointerId:2}],
  ['wheel',{target:canvas,deltaY:-80}],
  ['click',{target:hitTarget('hopeSimpleReset')}],
  ['click',{target:hitTarget('',{'data-panel':'views'})}],
  ['click',{target:hitTarget('',{'data-action':'view:plan'})}],
  ['click',{target:hitTarget('hopeNavigationMode')}]
]) exploring.doc.emit(type, event);
for (const key of ['w','a','ArrowUp','ArrowLeft','+']) exploring.root.emit('keydown',{key,target:canvas});
exploring.root.emit('resize');
exploring.timer.advance(1200);
assert(exploring.progress()>phaseBeforeMovement && exploring.api.get().active, 'drag, pinch, wheel, navigation keys, view presets, and reset leave the clock running');
assert.deepEqual(exploring.log,['camera','start'],'the landing never recenters the visitor after movement or a resize');
exploring.timer.advance(buildMs);
assert.deepEqual(exploring.log,['camera','start','finish']);
assert(exploring.api.get().active,'finishing the build leaves the automatic campus tour playing');
exploring.timer.advance(postBuildMs);
assert(!exploring.api.get().active);

const highlights = [
  {phase:'night',time:nightAt+900,active:['weather']},
  {phase:'rain',time:nightAt+2800,active:['weather']},
  {phase:'sun',time:nightAt+4500,active:['weather']},
  {phase:'airflow',time:nightAt+6500,active:['weather','airflow']},
  {phase:'life',time:nightAt+10500,active:['life']}
];
for (const {phase,time,active} of highlights) {
  const x = fixture();
  x.api.start(); x.timer.step(0); x.timer.advance(time);
  assert(x.effects.some(event=>event.type==='sample'&&event.phase===phase));
  assert.deepEqual([...x.activeEffects].sort(),[...active].sort());
  x.doc.emit('wheel',{target:canvas,deltaY:60});
  x.root.emit('resize');
  x.timer.advance(200);
  assert(x.api.get().active,`${phase} continues after camera movement`);
  x.doc.emit('click',{target:hitTarget('',{'data-panel':'photos'})});
  assert.deepEqual(x.log,['camera','start','finish'],`${phase} never reopens or rolls back the finished build`);
  assert(!x.api.get().active && !x.timer.pending && !x.classes.size && !x.activeEffects.size,`${phase} is cleaned up before entering Photos`);
}

for (const exit of ['skip','hashchange','pagehide','reduced-motion']) {
  const x = fixture();
  x.api.start(); x.timer.step(0); x.timer.advance(nightAt+6500);
  assert.equal(x.activeEffects.size,2);
  if (exit==='skip') x.doc.getElementById('hopeConstructionIntroSkip').emit('click');
  else if (exit==='reduced-motion') x.motion.emit('change',{matches:true});
  else x.root.emit(exit);
  assert(!x.api.get().active && !x.timer.pending && !x.classes.size && !x.activeEffects.size,`${exit} releases both overlapping previews`);
  assert.deepEqual(x.log,['camera','start','finish']);
}

const withoutEffects = fixture({previews:false});
withoutEffects.api.start(); withoutEffects.timer.step(0); withoutEffects.timer.advance(holdMs+buildMs+postBuildMs);
assert.deepEqual(withoutEffects.log,['camera','start','finish']);
assert(!withoutEffects.api.get().active && !withoutEffects.timer.pending,'construction still finishes if an optional effect cannot load');

function cameraFixture() {
  const x = fixture(), frames = [];
  Object.assign(x.root.hopeCampusNavigation, {
    frameIntro({cut,building}) { frames.push(building?'construction glide':cut?'overview cut':'overview glide'); return true; },
    focusIntroExtension({includeTank=true}={}) { frames.push(includeTank?'rainwater glide':'extension glide'); return true; },
    focusIntroAirflow({inside}) { frames.push(inside?'airflow desk':'airflow overhead'); return true; },
    focusIntroCourtyard({cut}) { frames.push(cut?'courtyard cut':'courtyard glide'); return true; },
    interruptIntroCamera({cancel=false}={}) { if(cancel)frames.push('release camera'); }
  });
  x.api.start(); x.timer.step(0);
  return {...x,frames};
}
const idleCamera = cameraFixture();
idleCamera.timer.advance(schoolTitleMs-1);
assert.deepEqual(idleCamera.frames,['overview cut'],'the opening establishes the existing school');
idleCamera.timer.step(1);
assert.deepEqual(idleCamera.frames,['overview cut','extension glide'],'the second title moves to the planned site');
idleCamera.timer.advance(buildTitleMs);
assert.deepEqual(idleCamera.frames,['overview cut','extension glide'],'construction starts in the same view of the empty footprint');
idleCamera.timer.advance(buildMs+500);
assert.deepEqual(idleCamera.frames,['overview cut','extension glide'],'the completed classrooms stay in the same view as the empty plot');
idleCamera.timer.advance(revealMs-500+1800+2300+800);
assert.equal(idleCamera.frames.at(-1),'airflow overhead');
idleCamera.timer.advance(1000);
assert.equal(idleCamera.frames.at(-1),'airflow desk','descend once the roof fade has finished');
idleCamera.timer.advance(postBuildMs-revealMs-5900);
assert.deepEqual(idleCamera.frames,['overview cut','extension glide','rainwater glide','airflow overhead','airflow desk','courtyard cut','overview glide']);
const guidedThenMoved = cameraFixture();
guidedThenMoved.timer.advance(nightAt+6500);
guidedThenMoved.doc.getElementById('view').emit('pointerdown');
assert(guidedThenMoved.classes.has('hope-construction-intro-exploring'),'touching the scene makes navigation available');
guidedThenMoved.timer.advance(7000);
assert(!guidedThenMoved.classes.has('hope-construction-intro-exploring'));
assert.deepEqual(guidedThenMoved.frames,['overview cut','extension glide','rainwater glide','airflow overhead','airflow desk','release camera'],'a visitor who takes the camera during airflow keeps their viewpoint into the overview');
const rotated = cameraFixture();
rotated.root.emit('resize');
rotated.timer.advance(schoolTitleMs);
rotated.root.emit('resize');
assert.deepEqual(rotated.frames,['overview cut','overview cut','extension glide','extension glide'],'rotation refits the intended subject of each title');
rotated.doc.getElementById('view').emit('pointerdown');
rotated.root.emit('resize');
assert.equal(rotated.frames.at(-1),'release camera','rotation preserves a visitor-controlled view');
const guidedSkip = cameraFixture();
guidedSkip.timer.advance(nightAt+6500);
guidedSkip.api.skip();
assert.equal(guidedSkip.frames.at(-1),'overview cut','skip safely leaves the interior without passing through its roof');

const hiddenRain = fixture();
hiddenRain.api.start(); hiddenRain.timer.step(0); hiddenRain.timer.advance(nightAt+2900);
const rainSampleCount = hiddenRain.effects.length;
hiddenRain.doc.hidden=true; hiddenRain.doc.emit('visibilitychange'); hiddenRain.timer.advance(60000);
hiddenRain.doc.hidden=false; hiddenRain.doc.emit('visibilitychange'); hiddenRain.timer.step(0);
assert.equal(hiddenRain.effects.length,rainSampleCount,'returning to the tab resumes the same rain phase');
hiddenRain.timer.advance(100);
assert.equal(hiddenRain.effects.at(-1).phase,'rain');

for (const kind of ['hashchange','pagehide']) {
  const x = fixture();
  x.api.start(); x.timer.step(0); x.timer.advance(holdMs+4000);
  x.root.emit(kind);
  assert.deepEqual(x.log,['camera','start','abort'], kind+' yields to the requested route');
  assert(!x.api.get().active && !x.timer.pending && !x.classes.size);
}
for (const target of [
  hitTarget('',{'data-panel':'photos'}), hitTarget('',{'data-panel':'simulations'}),
  hitTarget('',{'data-project':'existing'},hitTarget('hopeSimpleHeader')), hitTarget('',{'data-action':'tour'}),
  hitTarget('tourPlay'), hitTarget('hopeSimpleShare'),
  hitTarget('',{'data-action':'support-expansion'}), hitTarget('',{'data-action':'extended-tour'})
]) {
  const x = fixture();
  x.api.start(); x.timer.step(0); x.timer.advance(holdMs+600);
  x.doc.emit('click', {target:hitTarget('icon',{},target)});
  assert(!x.api.get().active && !x.timer.pending && !x.classes.size,'another scene takes ownership before its action runs');
  assert.equal(x.log.length,3);
}
const background = fixture({hidden:true});
assert(background.api.start());
assert.equal(background.timer.pending, 0);
background.timer.advance(40000);
background.doc.hidden = false;
background.doc.emit('visibilitychange');
background.timer.step(0);
background.timer.advance(holdMs-1);
assert.equal(background.progress(), null, 'an initially hidden tab still gets its complete opening hold');
background.timer.step(1);
assert.equal(background.progress(), 0);

const relinquished = fixture();
relinquished.api.start();
relinquished.root.hopeConstructionIntroScene.abort();
relinquished.timer.step(10);
assert(!relinquished.api.get().active && !relinquished.timer.pending && !relinquished.classes.size,'a new scene can claim ownership even during the hold');

const keyboard = fixture();
keyboard.api.start();
const skipKey = keyboard.doc.getElementById('hopeConstructionIntroSkip');
for (const mode of ['walk','fly']) {
  keyboard.root.hopeCampusNavigation.get=()=>({navigation:mode});
  keyboard.root.emit('keydown',{key:'Escape',target:skipKey});
  assert(keyboard.api.get().active,'Escape stays available to exit '+mode);
}
keyboard.root.hopeCampusNavigation.get=()=>({navigation:'orbit'});
keyboard.doc.pointerLockElement=canvas;
keyboard.root.emit('keydown',{key:'Escape',target:canvas});
assert(keyboard.api.get().active,'Escape can leave pointer lock without ending construction');
keyboard.doc.pointerLockElement=null;
keyboard.root.emit('keydown', {key:'Tab',target:skipKey});
assert(keyboard.api.get().active, 'Tab can reach Skip without aborting the intro');
let prevented = false, stopped = false;
keyboard.root.emit('keydown',{key:'Escape',target:skipKey,
  preventDefault:()=>{prevented=true;},stopImmediatePropagation:()=>{stopped=true;}});
assert(prevented && stopped && !keyboard.api.get().active);
assert.deepEqual(keyboard.log, ['camera','start','finish']);

const skip = fixture();
skip.api.start();
const button = skip.doc.getElementById('hopeConstructionIntroSkip');
skip.doc.emit('pointerdown',{target:button});
button.emit('click');
assert.deepEqual(skip.log, ['camera','start','finish']);
assert.equal(skip.doc.activeElement, skip.doc.getElementById('hopeSchoolTourLaunch'));
const fullscreen = fixture();
const fullscreenCanvas = fullscreen.doc.getElementById('view');
Object.defineProperty(fullscreenCanvas, 'clientHeight', {get:()=>fullscreen.classes.has('hope-construction-intro') ? 844 : 620});
const lensHeights = [];
fullscreen.root.hopeCampusNavigation.frameIntro = () => {lensHeights.push(fullscreenCanvas.clientHeight);return true;};
assert(fullscreen.api.start());
fullscreen.api.skip();
assert.deepEqual(lensHeights, [844, 620], 'fit both the full intro and the restored viewer');
const accessible = fixture({reduced:true});
assert(accessible.api.start());
assert.deepEqual(accessible.log, ['camera']);
assert(!accessible.api.get().active && !accessible.timer.pending && !accessible.classes.size);
assert(!accessible.api.replay(), 'the replay respects reduced motion');
const changedPreference = fixture();
changedPreference.api.start(); changedPreference.motion.emit('change',{matches:true});
assert.deepEqual(changedPreference.log, ['camera','start','finish']);

// Load the actual landing scripts in their shipped order. The integration DOM
// runs all inline scene code; optional construction controls stay unloaded.
const fixturePath = path.join(__dirname, 'test_simulation_integration_v70.cjs');
const harness = fs.readFileSync(fixturePath, 'utf8')
  .split("const assert=require('node:assert/strict'),a=context.__audit")[0];
const integration = String.raw`
const assert=require('node:assert/strict'), model=context.__audit, timer=clock();
const introAssets=['assets/hope-intro-weather.js','assets/hope-intro-airflow.js','assets/hope-intro-life.js',
 'assets/hope-construction-intro.js','assets/hope-simple-viewer-v134.js'];
const dependencies=['assets/hope-geo-reference.js','assets/hope-solar-math.js'];
const scriptsToRun=[...html.matchAll(/<script\b[^>]*\ssrc="([^"?]+)(?:\?[^"]*)?"[^>]*>/g)].map(m=>m[1])
 .filter(file=>introAssets.includes(file)||dependencies.includes(file));
assert.deepEqual(scriptsToRun.filter(file=>introAssets.includes(file)).sort(),[...introAssets].sort());
assert.equal(scriptsToRun.at(-1),'assets/hope-simple-viewer-v134.js','preview scripts initialize before the viewer launches the intro');
// The legacy regex DOM mock parses tag-shaped strings inside inline scripts.
// That produces a phantom media bank from the portable-file exporter template.
ids.delete('hopePortableMediaBank');
context.Event=class{constructor(type){this.type=type;}};
context.requestAnimationFrame=timer.requestAnimationFrame;
context.cancelAnimationFrame=timer.cancelAnimationFrame;
if(openingChoice)context.hopeMobileOpeningState={selection:openingChoice,finish(){}};
for(const file of scriptsToRun)vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',file),'utf8'),context);
const scene=context.hopeConstructionIntroScene, intro=context.hopeConstructionIntro;
const view=()=>JSON.stringify(model.view().cam);
const copy=value=>JSON.parse(JSON.stringify(value));
const authored=id=>model.meshes.find(m=>m.id===id);
const roof=authored('V33-PLAN-B-R28-ROOF'), wall=authored('V33-PLAN-B-R28-WALL-0');
if(openingChoice){
 const nav=context.hopeCampusNavigation,opening=context.hopeMobileOpeningState;
 assert.equal(nav.get().project,'hope');
 assert(model.canRender(roof),'the loading preview selection opens its actual model');
 assert(!intro.get().active,'a manual comparison starts at the selected view');
 const before=view();
 opening.onChoose('existing');
 assert(!model.canRender(roof));
 assert.equal(view(),before,'another preview choice preserves its comparison camera');
 return;
}
const initialDoors=copy(context.hopeDoorControls.getState()), initialLight=copy(context.hopeVisualLight.get());
const baseRain=copy(context.HopeRainModel.getAnimationState());
const openings=[0,1,2].map(i=>context.hopeAirflowScene.roomOpenings(i));
const proposalWindows=()=>Object.fromEntries(openings.flat().filter(o=>o.kind==='window').map(o=>[o.id,context.hopeWindowSashes.isOpen(o.id)]));
assert(intro.get().active,'ordinary hosted startup launches the intro from the simple viewer');
assert(!model.state.proposed && !model.canRender(roof));
const camera=view();
assert.equal(context.HOPESimpleViewer.get().panel,null);
assert(ids.get('hopeSimplePanel').hidden);
assert.equal(context.hopeConstructionTimeline.get().open,false);
function actionTarget(action) {
 return {dataset:{action},closest(selector){return selector==='[data-action]'?this:null;}};
}
function choosePreset(action) {
 const target=actionTarget(action);
 for(const fn of ids.get('hopeSimplePanel').listeners.click||[])fn({target});
 assert(intro.get().active && scene.get().active,action+' selects a camera while construction continues');
 assert(model.view().dest,action+' selects its requested destination');
}
choosePreset('view:extension');
assert.equal(scene.get().progress,null,'visiting the future block during the hold preserves the empty site');
context.hopeRenderStats.frames++; // The geometry harness stubs renderer scheduling.
timer.step(0);timer.advance(holdMs+buildMs*.4);
assert(model.state.proposed && model.canRender(wall) && !model.canRender(roof));
assert(scene.get().progress>38 && scene.get().progress<41);
assert.equal(view(),camera);
choosePreset('view:nurseryInside');
assert(model.state.proposed && model.canRender(wall),'a classroom camera keeps the partly built extension visible');
const canvas=ids.get('view');
const interact=(type,props)=>{
 const event={target:canvas,type,button:0,buttons:1,pointerId:1,isPrimary:true,pointerType:'mouse',clientX:500,clientY:380,
  preventDefault(){},stopPropagation(){},stopImmediatePropagation(){},...props};
 for(const handler of canvas.listeners[type]||[])handler(event);
};
interact('pointerdown');interact('pointermove',{clientX:532,clientY:401});interact('pointerup',{buttons:0});
const orbited=view();assert.notEqual(orbited,camera,'real canvas drag orbits during masonry');
interact('pointerdown',{button:2,buttons:2});interact('pointermove',{buttons:2,clientX:480,clientY:365});interact('pointerup',{button:2,buttons:0});
const panned=view();assert.notEqual(panned,orbited,'real secondary drag pans during masonry');
interact('wheel',{deltaY:-60});
const zoomed=view();assert.notEqual(zoomed,panned,'real wheel zooms during masonry');
const touch=(type,id,x,y)=>interact(type,{pointerType:'touch',pointerId:id,isPrimary:id===1,clientX:x,clientY:y});
touch('pointerdown',1,420,360);touch('pointerdown',2,590,360);touch('pointermove',2,640,375);touch('pointerup',2,640,375);touch('pointerup',1,420,360);
const moved=view();assert.notEqual(moved,zoomed,'real two-finger pinch changes the camera');
context.dispatchEvent(new context.Event('resize'));
timer.advance(buildMs*.6);
assert(model.canRender(roof) && model.canRender(wall) && intro.get().active && !scene.get().active);
assert.equal(context.hopeConstructionTimeline.get().open,false);
assert.equal(context.HOPESimpleViewer.get().panel,null);
assert.equal(view(),moved,'finishing the reveal preserves the visitor’s camera');
const initialWindows=proposalWindows();
const roofAlpha=roof.alpha;
function assertMenusClosed() {
 for(const id of ['hopeSimplePanel','hopeLightPanel','hopeRainPanel'])assert(ids.get(id).hidden,id+' stays hidden');
 assert.equal(context.hopeConstructionTimeline.get().open,false);
 assert.equal(context.hopeAirflowScene.get().open,false,'the ordinary airflow session stays closed');
 assert.equal(context.hopeLivingSchoolScene.get().open,false,'the ordinary Living School session stays closed');
}
assertMenusClosed();
timer.advance(revealMs+900);
const night=context.hopeVisualLight.get();
assert.equal(night.mode,'dark');
assert(night.roomLights.slice(6,9).every(power=>power>0),'all three new classrooms illuminate');
assert(night.settings.veranda);
assertMenusClosed();
timer.advance(1800);
const rain=context.HopeRainModel.getAnimationState();
assert(rain.rainAmount>0 && rain.animate && rain.visible && rain.eventProgress>0);
assert(context.HopeIntroWeather.isRaining());
timer.advance(500);
assert(context.HopeRainModel.getAnimationState().eventProgress>rain.eventProgress,'rainwater progresses through the existing model');
timer.advance(1300);
const morning=context.HopeIntroWeather.getSunState();
assert(morning?.shadows && Number.isFinite(morning.minutes));
assert(!context.HopeIntroWeather.isRaining());
assert.equal(context.HopeRainModel.getAnimationState().animate,baseRain.animate);
assertMenusClosed();
timer.advance(2000);
const afternoon=context.HopeIntroWeather.getSunState();
assert(afternoon.minutes>morning.minutes && afternoon.azimuth!==morning.azimuth,'the sunlight and shadow direction change during airflow');
assert(!model.canRender(roof),'the proposed roof fades away during the classroom airflow');
assert(model.meshes.some(m=>m.id.startsWith('EX-A')&&m.roof&&model.canRender(m)),'the existing school retains its roofs');
for(const [i,room] of openings.entries()){
 assert(room.length>=6,'each new classroom has actual model openings');
 assert(model.meshes.some(m=>m.id.startsWith('HOPE-INTRO-AIRFLOW-'+i+'-')&&m.n>0&&model.canRender(m)), 'flow geometry appears in classroom '+(i+1));
}
const roomConfigurations=openings.map(room=>room.map(o=>o.kind==='window'?context.hopeWindowSashes.isOpen(o.id):context.hopeDoorControls.isOpen(o.doorKey)));
assert.equal(new Set(roomConfigurations.map(config=>JSON.stringify(config))).size,3,'all airflow classrooms use different opening combinations');
assertMenusClosed();
interact('pointerdown'); interact('pointermove',{clientX:536,clientY:410}); interact('pointerup',{buttons:0});
const movedDuringAirflow=view();
assert.notEqual(movedDuringAirflow,moved,'a second actual drag is possible during the roof cutaway');
timer.advance(3000);
assert(model.canRender(roof)&&roof.alpha===roofAlpha,'the new roof is restored for the people scene');
assert.equal(context.HopeIntroWeather.getSunState(),null);
assert(!model.meshes.some(m=>m.hopeIntroAirflow&&model.canRender(m)));
const people=model.meshes.filter(m=>m.hopeIntroChildren&&model.canRender(m)&&m.n>0);
assert(people.length>0,'the courtyard preview draws actual people geometry');
const firstPeople=Array.from(people[0].raw);
timer.advance(500);
assert.notDeepEqual(Array.from(people[0].raw),firstPeople,'children move during the preview');
assertMenusClosed();
timer.advance(postBuildMs-revealMs-10000);
assert(!intro.get().active);
assertMenusClosed();
assert(model.canRender(roof) && model.canRender(wall) && model.state.proposed,'return to the completed extension overview');
assert.deepEqual(copy(context.hopeDoorControls.getState()),initialDoors);
assert.deepEqual(proposalWindows(),initialWindows);
assert.deepEqual(copy(context.hopeVisualLight.get()),initialLight);
const rainSettings=({visible,animate,variant,rainAmount,eventProgress,simulationTimeMs})=>({visible,animate,variant,rainAmount,eventProgress,simulationTimeMs});
const initialRainSettings=rainSettings(baseRain),restoredRainSettings=rainSettings(context.HopeRainModel.getAnimationState());
assert.deepEqual(restoredRainSettings,initialRainSettings);
assert(!model.meshes.some(m=>m.hopeIntroChildren&&model.canRender(m)&&m.n>0));
assert.equal(view(),movedDuringAirflow,'the tour preserves a visitor’s chosen camera after restoring the scene');
context.HOPESimpleViewer.openPanel('views');
const replayButton=ids.get('hopeSimpleReplayIntro');
assert(replayButton && !replayButton.hidden,'the Views menu offers Replay intro');
for(const fn of ids.get('hopeSimplePanel').listeners.click||[])fn({target:actionTarget('replay-intro')});
assert(intro.get().active && scene.get().active && !model.state.proposed);
assert(ids.get('hopeSimplePanel').hidden && document.activeElement===ids.get('hopeConstructionIntroSkip'));
intro.skip();
assert(!intro.get().active && model.canRender(roof));
console.log('PASS hosted landing, repeat opening and replay, foreground-only build, camera controls, preview sequence, route and portable bypass, reduced motion, real construction visibility and clean menus.');
`;
const runIntegration = new Function('require','__dirname','clock','holdMs','buildMs','postBuildMs','revealMs','openingChoice',harness+integration);
runIntegration(require,__dirname,clock,holdMs,buildMs,postBuildMs,revealMs);
runIntegration(require,__dirname,clock,holdMs,buildMs,postBuildMs,revealMs,'hope');

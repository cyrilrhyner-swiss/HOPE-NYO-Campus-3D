/* Opening presentation for the ordinary hosted campus link. */
(function (root) {
 'use strict';

 const doc = root.document;
 const reducedMotion = root.matchMedia('(prefers-reduced-motion: reduce)');
 const existingHold = 2500;
 const buildTitleHold = 2300;
 const constructionAt = existingHold + buildTitleHold;
 const constructionDuration = 8900;
 const builtAt = constructionAt + constructionDuration;
 const revealHold = 2800;
 const nightAt = builtAt + revealHold;
 const rainAt = nightAt + 1800;
 const sunAt = rainAt + 2300;
 const airflowAt = sunAt + 800;
 const airflowInsideAt = airflowAt + 1000;
 const lifeAt = airflowAt + 4400;
 const overviewAt = lifeAt + 3300;
 const finishAt = overviewAt + 900;
 const captions = {
  existing:{title:'NYO School today', detail:'Ngarama, Rwanda', start:0, duration:existingHold, scale:.08, grow:800, fade:400},
  'build-title':{title:'Let’s build three more classrooms', detail:'HOPE extension · Proposed for 2027', start:existingHold, duration:buildTitleHold, scale:.86, grow:420, fade:340},
  reveal:{title:'Three planned classrooms', detail:'138 planned places · 2027', start:builtAt, duration:revealHold, scale:.96, grow:220, fade:330}
 };
 const tracking = /^(?:utm_[a-z0-9_]+|fbclid|gclid|igsh)$/i;
 const viewChanges = [
  '#hopeSimpleHeader [data-project]',
  '#hopeSimpleToolbar [data-panel]',
  '[data-panel="photos"]',
  '[data-panel="simulations"]',
  '[data-action="tour"]',
  '[data-action="extended-tour"]',
  '[data-action="support-expansion"]',
  '[data-action^="advanced:"]',
  '[data-action="doors"]',
  '#hopeQuickMeasure',
  '#hopeQuickSection',
  '#hopeSimpleShare',
  '#tourPlay'
 ].join(',');
 const cameraActions = '[data-action^="view:"], [data-camera], #hopeSimpleReset';
 const roofActions = '#hopeQuickRoofs, [data-action="roofs"]';
 const cameraKeys = /^(?:[1-4wasdqezx]|arrow(?:up|down|left|right)|page(?:up|down)|home|end)$/i;
 let started = false;
 let active = false;
 let skipButton;
 let caption, captionTitle, captionDetail, proposalMarker;
 let firstCampusFrame = false;
 let startupFrames;
 let frame = null;
 let previous = null;
 let elapsed = 0;
 let lastSample = -Infinity;
 let phase = 'existing';
 let built = false;
 let visitorCamera = false;
 let cameraShot = 'overview';
 const effects = new Set();

 function eligibleLanding() {
  const location = root.location;
  if (!/^https?:$/.test(location.protocol) || location.hash || doc.getElementById('hopePortableMediaBank')) return false;
  return [...new URLSearchParams(location.search).keys()].every(key => key === 'lang' || tracking.test(key));
 }

 function scene() {
  return root.hopeConstructionIntroScene;
 }

 function stopFrame() {
  if (frame !== null) root.cancelAnimationFrame(frame);
  frame = null;
  previous = null;
 }

 function activate(effect) {
  if (effects.has(effect)) return true;
  if (!effect?.begin()) return false;
  effects.add(effect);
  return true;
 }

 function restore(effect) {
  if (!effects.delete(effect)) return;
  try { effect.restore(); }
  catch (error) { root.console?.warn('Campus intro could not restore an effect.', error); }
 }

 function returnCamera(refit = false) {
  if (!visitorCamera && (refit || cameraShot !== 'overview')) {
   root.hopeCampusNavigation.frameIntro({cut:cameraShot === 'airflow-inside' || cameraShot === 'overview'});
  }
  cameraShot = 'overview';
 }

 function showCaption(next) {
  const copy = captions[next];
  if (copy) {
   captionTitle.textContent = copy.title;
   captionDetail.textContent = copy.detail;
  }
  caption.setAttribute('data-phase', next);
  caption.hidden = !copy;
  proposalMarker.hidden = true;
 }

 function paintCaption() {
  const copy = captions[phase];
  if (!copy) return;
  // Use the presentation clock so the title and the build both pause when
  // visitors switch tabs. Keep the scale origin at the centre of the card.
  const time = elapsed - copy.start;
  const growth = Math.min(1, time / copy.grow);
  caption.style.scale = String(1 - (1 - copy.scale) * (1 - growth) ** 3);
  const opacity = String(Math.min(1, time / (copy.grow * .6), (copy.duration - time) / copy.fade));
  caption.style.opacity = opacity;
  if (phase !== 'reveal') return;
  const point = root.hopeCampusNavigation.introProposalPoint?.();
  proposalMarker.hidden = !point;
  if (!point) return;
  proposalMarker.style.left = point.x + 'px';
  proposalMarker.style.top = point.y + 'px';
  proposalMarker.style.opacity = opacity;
 }

 function end(complete, focus = false) {
  if (!active) return false;
  active = false;
  stopFrame();
  const canvas = doc.getElementById('view');
  canvas?.removeEventListener('pointerdown', cameraTaken);
  canvas?.removeEventListener('wheel', cameraTaken);
  const restoreFocus = focus || doc.activeElement === skipButton;
  for (const effect of effects) restore(effect);
  if (!built) {
   if (complete) scene().finish();
   else scene().abort();
  }
  const introHeight = canvas?.clientHeight;
  doc.body.classList.remove('hope-construction-intro', 'hope-construction-intro-exploring');
  if (complete) returnCamera(introHeight !== canvas?.clientHeight);
  else root.hopeCampusNavigation.interruptIntroCamera?.({cancel:true});
  skipButton.remove();
  caption.remove();
  proposalMarker.remove();
  root.HOPESimpleViewer?.sync?.();
  if (restoreFocus) doc.getElementById('hopeSchoolTourLaunch')?.focus({preventScroll:true});
  return true;
 }

 function queue() {
  if (active && !doc.hidden && frame === null) frame = root.requestAnimationFrame(update);
 }

 function phaseAt(time) {
  if (time < existingHold) return 'existing';
  if (time < constructionAt) return 'build-title';
  if (time < builtAt) return 'construction';
  if (time < nightAt) return 'reveal';
  if (time < rainAt) return 'night';
  if (time < sunAt) return 'rain';
  if (time < airflowAt) return 'sun';
  if (time < airflowInsideAt) return 'airflow';
  if (time < lifeAt) return 'airflow-inside';
  if (time < overviewAt) return 'life';
  return 'overview';
 }

 function enter(next) {
  const weather = root.HopeIntroWeather, airflow = root.HopeIntroAirflow, life = root.HopeIntroLife;
  const navigation = root.hopeCampusNavigation;
  if (next === 'build-title' || next === 'construction') {
   // Settle on the empty site before the foundations appear, then hold the
   // same framing while the three classrooms rise. Slow frames may skip the title.
   if (!visitorCamera && cameraShot !== 'construction' && navigation.focusIntroExtension?.({includeTank:false})) cameraShot = 'construction';
  } else if (next === 'life' || next === 'overview') {
   restore(airflow);
   restore(weather);
   if (next === 'life') {
    const cut = cameraShot === 'airflow-inside';
    if (!visitorCamera && navigation.focusIntroCourtyard?.({cut})) cameraShot = 'courtyard';
    activate(life);
   } else {
    restore(life);
    returnCamera();
   }
  } else if (built && next !== 'reveal') {
   activate(weather);
   if (next.startsWith('airflow')) {
    const ready = activate(airflow);
    if (ready && !visitorCamera && navigation.focusIntroAirflow?.({inside:next === 'airflow-inside'})) cameraShot = next;
   } else if (next !== 'night' && !visitorCamera && cameraShot !== 'extension') {
    if (navigation.focusIntroExtension?.()) cameraShot = 'extension';
   }
  }
 }

 function sample(next, delta) {
  const weather = root.HopeIntroWeather;
  const airflow = next.startsWith('airflow');
  if (next === 'construction') return scene().progress(100 * (elapsed - constructionAt) / constructionDuration);
  if (next === 'night') weather?.sample(next, (elapsed - nightAt) / (rainAt - nightAt));
  if (next === 'rain') weather?.sample(next, (elapsed - rainAt) / (sunAt - rainAt));
  if (next === 'sun' || airflow) weather?.sample('sun', (elapsed - sunAt) / (lifeAt - sunAt));
  if (airflow) root.HopeIntroAirflow?.sample((elapsed - airflowAt) / (lifeAt - airflowAt), delta);
  if (next === 'life') root.HopeIntroLife?.sample((elapsed - lifeAt) / (overviewAt - lifeAt), delta);
  return true;
 }

 function update(now) {
  frame = null;
  if (!active || doc.hidden) return;
  if (!built && !scene().get().active) {
   end(false);
   return;
  }
  if (!firstCampusFrame) {
   // Start the hold after the intro's existing-campus camera and layers draw.
   // An earlier boot frame may have used the previous camera or proposal.
   if (Number.isFinite(startupFrames) && root.hopeRenderStats.frames <= startupFrames) {
    queue();
    return;
   }
   firstCampusFrame = true;
   showCaption('existing');
  }
  if (previous !== null) elapsed += Math.max(0, now - previous);
  previous = now;
  if (elapsed >= finishAt) {
   end(true);
   return;
  }
  try {
   if (!built && elapsed >= builtAt) {
    built = scene().finish();
    if (!built) { end(false); return; }
   }
   const next = phaseAt(elapsed);
   const changed = next !== phase;
   const descending = phase === 'airflow' && next === 'airflow-inside';
   if (changed) {
    phase = next;
    showCaption(phase);
    enter(phase);
   }
   paintCaption();
   // Camera gestures get the regular frame scheduler between updates. Advance
   // the show clock through slow frames so lag doesn't stretch the sequence.
   if (changed || elapsed - lastSample >= 50) {
    const delta = changed && !descending ? 0 : (elapsed - lastSample) / 1000;
    if (!sample(phase, delta)) { end(false); return; }
    lastSample = elapsed;
    if (changed && (next === 'construction' || next === 'reveal')) root.HOPESimpleViewer?.sync?.();
   }
  } catch (error) {
   root.console?.warn('Campus intro ended early.', error);
   end(true);
   return;
  }
  queue();
 }

 function play(focusSkip = false) {
  const main = doc.getElementById('main');
  const navigation = root.hopeCampusNavigation;
  if (!main || !scene() || !navigation) return false;
  if (reducedMotion.matches) {
   started = navigation.frameIntro({cut:true});
   return started;
  }
  doc.body.classList.add('hope-construction-intro');
  if (!navigation.frameIntro({cut:true})) {
   doc.body.classList.remove('hope-construction-intro');
   return false;
  }
  startupFrames = root.hopeRenderStats?.frames;
  if (!scene().start()) {
   doc.body.classList.remove('hope-construction-intro');
   return false;
  }
  firstCampusFrame = false;
  elapsed = 0;
  lastSample = -Infinity;
  phase = 'existing';
  built = false;
  visitorCamera = false;
  cameraShot = 'overview';
  const canvas = doc.getElementById('view');
  canvas?.addEventListener('pointerdown', cameraTaken, {passive:true});
  canvas?.addEventListener('wheel', cameraTaken, {passive:true});
  started = true;
  active = true;
  skipButton = doc.createElement('button');
  skipButton.id = 'hopeConstructionIntroSkip';
  skipButton.type = 'button';
  skipButton.textContent = 'Skip intro';
  skipButton.addEventListener('click', () => end(true, true));
  main.appendChild(skipButton);
  caption = doc.createElement('div');
  caption.id = 'hopeConstructionIntroCaption';
  caption.hidden = true;
  caption.setAttribute('role', 'status');
  caption.setAttribute('aria-atomic', 'true');
  captionTitle = doc.createElement('strong');
  captionDetail = doc.createElement('span');
  caption.appendChild(captionTitle);
  caption.appendChild(captionDetail);
  main.appendChild(caption);
  proposalMarker = doc.createElement('div');
  proposalMarker.id = 'hopeIntroProposalMarker';
  proposalMarker.hidden = true;
  proposalMarker.setAttribute('aria-hidden', 'true');
  main.appendChild(proposalMarker);
  root.HOPESimpleViewer?.sync?.();
  if (focusSkip) skipButton.focus({preventScroll:true});
  queue();
  return true;
 }

 function start() {
  return !started && eligibleLanding() && play();
 }

 function canReplay() {
  return !active && !reducedMotion.matches && eligibleLanding();
 }

 // Camera motion uses the normal viewer handlers. Only an action that
 // changes what the viewer is showing ends the landing presentation.
 function cameraTaken() {
  if (!active || visitorCamera) return;
  visitorCamera = true;
  doc.body.classList.add('hope-construction-intro-exploring');
  root.hopeCampusNavigation.interruptIntroCamera?.({cancel:true});
 }
 doc.addEventListener('click', event => {
  if (!active) return;
  if (event.target.closest?.(cameraActions)) cameraTaken();
  if (event.target.closest?.(viewChanges) || (effects.has(root.HopeIntroAirflow) && event.target.closest?.(roofActions))) end(false);
 }, true);
 doc.addEventListener('change', event => {
  if (event.target.id === 'hopeNavigationMode') cameraTaken();
 }, true);
 root.addEventListener('keydown', event => {
  if (cameraKeys.test(event.key) && !event.target?.closest?.('input,select,textarea,button')) cameraTaken();
  if (!active || event.key !== 'Escape' || doc.pointerLockElement) return;
  const mode = root.hopeCampusNavigation?.get?.().navigation;
  if (mode === 'walk' || mode === 'fly') return;
  event.preventDefault();
  event.stopImmediatePropagation();
  end(true);
 }, true);
 root.addEventListener('hashchange', () => end(false));
 root.addEventListener('pagehide', () => end(false));
 root.addEventListener('resize', () => {
  if (!active || visitorCamera) return;
  if (cameraShot === 'construction' || cameraShot === 'extension') root.hopeCampusNavigation.focusIntroExtension?.({includeTank:cameraShot === 'extension'});
  else if (phase === 'existing') root.hopeCampusNavigation.frameIntro({cut:true});
 });
 doc.addEventListener('visibilitychange', () => {
  if (doc.hidden) stopFrame();
  else if (active) {
   root.hopeCampusNavigation.interruptIntroCamera?.();
   queue();
  }
 });
 reducedMotion.addEventListener?.('change', event => {
  if (active && event.matches) end(true);
  else root.HOPESimpleViewer?.sync?.();
 });

 root.hopeConstructionIntro = Object.freeze({start, canReplay, replay:() => canReplay() && play(true), skip:() => end(true), get:() => ({active,started})});
})(window);

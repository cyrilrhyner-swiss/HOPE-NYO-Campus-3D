/* Opening presentation for the ordinary hosted campus link. */
(function (root) {
 'use strict';

 const doc = root.document;
 const existingHold = 1500;
 const constructionDuration = 8900;
 const builtAt = existingHold + constructionDuration;
 const rainAt = builtAt + 1800;
 const sunAt = rainAt + 2300;
 const airflowAt = sunAt + 800;
 const lifeAt = airflowAt + 4400;
 const overviewAt = lifeAt + 3300;
 const finishAt = overviewAt + 900;
 const tracking = /^(?:utm_[a-z0-9_]+|fbclid|gclid|igsh)$/i;
 const viewChanges = [
  '#hopeSimpleHeader [data-project]',
  '[data-panel="photos"]',
  '[data-panel="simulations"]',
  '[data-action="tour"]',
  '[data-action="extended-tour"]',
  '[data-action="support-expansion"]',
  '[data-action^="advanced:"]',
  '[data-action="doors"]',
  '#hopeSimpleShare',
  '#tourPlay'
 ].join(',');
 const cameraActions = '[data-action^="view:"], [data-camera], #hopeSimpleReset';
 const roofActions = '#hopeQuickRoofs, [data-action="roofs"]';
 const cameraKeys = /^(?:[1-4wasdqezx]|arrow(?:up|down|left|right)|page(?:up|down)|home|end)$/i;
 let started = false;
 let active = false;
 let skipButton;
 let frame = null;
 let previous = null;
 let elapsed = 0;
 let lastSample = -Infinity;
 let phase = 'existing';
 let built = false;
 let visitorCamera = false;
 let detailCamera = false;
 const effects = new Set();

 function eligibleLanding() {
  const location = root.location;
  if (!/^https?:$/.test(location.protocol) || location.hash || doc.getElementById('hopePortableMediaBank')) return false;
  return [...new URLSearchParams(location.search).keys()].every(key => tracking.test(key));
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
  if (!effect || effects.has(effect)) return;
  effects.add(effect);
  effect.begin();
 }

 function restore(effect) {
  if (!effects.delete(effect)) return;
  try { effect.restore(); }
  catch (error) { root.console?.warn('Campus intro could not restore an effect.', error); }
 }

 function returnCamera() {
  if (detailCamera && !visitorCamera) root.hopeCampusNavigation.frameIntro({cut:false});
  detailCamera = false;
 }

 function end(complete, focus = false) {
  if (!active) return false;
  active = false;
  stopFrame();
  const restoreFocus = focus || doc.activeElement === skipButton;
  for (const effect of effects) restore(effect);
  if (!built) {
   if (complete) scene().finish();
   else scene().abort();
  }
  if (complete) returnCamera();
  doc.body.classList.remove('hope-construction-intro');
  skipButton.remove();
  root.HOPESimpleViewer?.sync?.();
  if (restoreFocus) doc.getElementById('hopeSchoolTourLaunch')?.focus({preventScroll:true});
  return true;
 }

 function queue() {
  if (active && !doc.hidden && frame === null) frame = root.requestAnimationFrame(update);
 }

 function phaseAt(time) {
  if (time < existingHold) return 'existing';
  if (time < builtAt) return 'construction';
  if (time < rainAt) return 'night';
  if (time < sunAt) return 'rain';
  if (time < airflowAt) return 'sun';
  if (time < lifeAt) return 'airflow';
  if (time < overviewAt) return 'life';
  return 'overview';
 }

 function enter(next) {
  const weather = root.HopeIntroWeather, airflow = root.HopeIntroAirflow, life = root.HopeIntroLife;
  if (next === 'life' || next === 'overview') {
   restore(airflow);
   restore(weather);
   if (next === 'life') {
    if (!visitorCamera && root.hopeCampusNavigation.focusIntroCourtyard?.()) detailCamera = true;
    activate(life);
   } else {
    restore(life);
    returnCamera();
   }
  } else if (built) {
   activate(weather);
   if (next !== 'night' && !visitorCamera && !detailCamera) {
    detailCamera = !!root.hopeCampusNavigation.focusIntroExtension?.();
   }
   if (next === 'airflow') activate(airflow);
  }
 }

 function sample(next, delta) {
  const weather = root.HopeIntroWeather;
  if (next === 'construction') return scene().progress(100 * (elapsed - existingHold) / constructionDuration);
  if (next === 'night') weather?.sample(next, (elapsed - builtAt) / (rainAt - builtAt));
  if (next === 'rain') weather?.sample(next, (elapsed - rainAt) / (sunAt - rainAt));
  if (next === 'sun' || next === 'airflow') weather?.sample('sun', (elapsed - sunAt) / (lifeAt - sunAt));
  if (next === 'airflow') root.HopeIntroAirflow?.sample((elapsed - airflowAt) / (lifeAt - airflowAt), delta);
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
   if (changed) {
    phase = next;
    enter(phase);
   }
   // Camera gestures get the regular frame scheduler between updates. Advance
   // the show clock through slow frames so lag doesn't stretch the sequence.
   if (changed || elapsed - lastSample >= 50) {
    const delta = changed ? 0 : (elapsed - lastSample) / 1000;
    if (!sample(phase, delta)) { end(false); return; }
    lastSample = elapsed;
    if (changed && (next === 'construction' || next === 'night')) root.HOPESimpleViewer?.sync?.();
   }
  } catch (error) {
   root.console?.warn('Campus intro ended early.', error);
   end(true);
   return;
  }
  queue();
 }

 function start() {
  if (started || !eligibleLanding() || !scene() || !root.hopeCampusNavigation?.frameIntro({cut:true})) return false;
  started = true;
  if (root.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  const main = doc.getElementById('main');
  if (!main || !scene().start()) return true;
  const canvas = doc.getElementById('view');
  canvas?.addEventListener('pointerdown', cameraTaken, {passive:true});
  canvas?.addEventListener('wheel', cameraTaken, {passive:true});
  active = true;
  skipButton = doc.createElement('button');
  skipButton.id = 'hopeConstructionIntroSkip';
  skipButton.type = 'button';
  skipButton.textContent = 'Skip intro';
  skipButton.addEventListener('click', () => end(true, true));
  main.appendChild(skipButton);
  doc.body.classList.add('hope-construction-intro');
  root.HOPESimpleViewer?.sync?.();
  queue();
  return true;
 }

 // Camera motion uses the normal viewer handlers. Only an action that
 // changes what the viewer is showing ends the landing presentation.
 function cameraTaken() {
  if (active) visitorCamera = true;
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
 doc.addEventListener('visibilitychange', () => {
  if (doc.hidden) stopFrame();
  else queue();
 });
 root.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', event => {
  if (active && event.matches) end(true);
 });

 root.hopeConstructionIntro = Object.freeze({start, skip:() => end(true), get:() => ({active,started})});
})(window);

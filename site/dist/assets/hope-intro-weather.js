/* Quiet, time-controlled previews using the campus lighting and rain model. */
(function installIntroWeather(root) {
 'use strict';

 let running = false;
 let currentPhase = '';
 let lighting = null;
 let lampStage = -1;
 let rainfall = null;
 let rainFrame = -1;
 let sun = null;
 let sunTrack = null;

 const redraw = () => root.hopeSunRender?.invalidate?.();
 const software = () => root.hopeRenderStats?.backend === 'Canvas2D';

 function showNight(t) {
  const light = root.hopeVisualLight;
  if (!light) return;
  lighting ??= light.get();
  const stage = t < .16 ? 0 : t < .36 ? 1 : 2;
  if (stage === lampStage) return;
  lampStage = stage;
  light.set(stage === 0 ? 'dim' : 'dark');
  const rooms = lighting.roomLights.map((_, index) => index);
  light.setPower(stage === 2, rooms);
  light.setSettings(stage === 2
   ? {dimmer: 1, lumens: 1500, count: 4, layout: 'design', boards: true, veranda: true}
   : {boards: false, veranda: false});
 }

 function stopNight() {
  if (!lighting) return;
  const {mode, roomLights, settings} = lighting;
  const light = root.hopeVisualLight;
  const rooms = roomLights.map((_, index) => index);
  light.setPower(false, rooms);
  light.setPower(true, rooms.filter(index => roomLights[index] > 0));
  light.setSettings(settings);
  light.set(mode);
  lighting = null;
  lampStage = -1;
 }

 function showRain(t, variant) {
  const model = root.HopeRainModel;
  if (!model) return;
  if (!rainfall) {
   rainfall = {model: model.getAnimationState(), weatherActive: root.hopeRainWeatherActive,
    lightMode: root.hopeVisualLight?.get?.().mode};
   root.hopeRainWeatherActive = true;
   root.hopeVisualLight?.set('dim');
   if (variant) model.setVariant(variant);
   model.setFrozen(false);
   model.setVisible(true);
   model.setRainAmount(16);
   model.setAnimating(true);
  }
  // Compress the authored storm clock so the water reaches the gutters and tanks.
  const steps = software() ? 16 : 25;
  const frame = Math.round(t * steps);
  if (frame === rainFrame) return;
  rainFrame = frame;
  const progress = .12 + .84 * frame / steps;
  model.setProgress(progress);
  model.tick(18000 * progress);
  redraw();
 }

 function stopRain() {
  if (!rainfall) return;
  const saved = rainfall;
  rainfall = null;
  rainFrame = -1;
  root.hopeRainWeatherActive = saved.weatherActive;
  root.HopeRainModel.restoreAnimationState(saved.model);
  if (saved.lightMode) root.hopeVisualLight?.set(saved.lightMode);
  redraw();
 }

 function showSun(t) {
  const solver = root.HopeSolarMath;
  if (!solver?.position) return;
  if (!sunTrack) {
   const geo = root.hopeGeoReference?.get?.();
   const location = geo?.location || {latitude: -1.54, longitude: 30.24, timeZone: 2};
   const date = new Date(Date.now() + location.timeZone * 3600000).toISOString().slice(0, 10);
   const input = {date, ...location};
   const {sunrise, sunset} = solver.position({...input, minutes: 720});
   sunTrack = {input, morning: sunrise + 100, afternoon: sunset - 70,
    northOffset: geo?.northOffset ?? 68, azimuthSign: geo?.azimuthSign ?? -1};
  }
  // Reuse each shadow map between samples, including during airflow updates.
  const steps = software() ? 20 : 42;
  const {input, morning, afternoon, northOffset, azimuthSign} = sunTrack;
  const minutes = Math.round(morning + (afternoon - morning) * Math.round(t * steps) / steps);
  if (sun?.minutes === minutes) return;
  sun = {...solver.position({...input, minutes}), enabled: true, shadows: true, northOffset, azimuthSign};
  redraw();
 }

 function leavePhase() {
  if (currentPhase === 'night') stopNight();
  if (currentPhase === 'rain') stopRain();
  if (currentPhase === 'sun' && sun) {
   sun = null;
   sunTrack = null;
   redraw();
  }
 }

 function sample(phase, t, {rainVariant} = {}) {
  if (!running || !['night', 'rain', 'sun'].includes(phase) || !Number.isFinite(t)) return false;
  const progress = Math.max(0, Math.min(1, t));
  if (phase !== currentPhase) {
   leavePhase();
   currentPhase = phase;
  }
  if (phase === 'night') showNight(progress);
  if (phase === 'rain') showRain(progress, rainVariant);
  if (phase === 'sun') showSun(progress);
  return true;
 }

 root.HopeIntroWeather = Object.freeze({
  begin() {
   if (running) return false;
   running = true;
   return true;
  },
  sample,
  restore() {
   if (!running) return false;
   leavePhase();
   currentPhase = '';
   running = false;
   return true;
  },
  getSunState: () => sun,
  isRaining: () => rainfall !== null
 });
})(window);

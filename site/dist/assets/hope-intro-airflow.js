/* Menu-free ventilation scene for the timed campus opening. */
(function (root) {
 'use strict';

 const classrooms = [
  {windows:[false,false,true,true],doors:[false,false],wind:'across',rate:1.25},
  {windows:[true,false,true,false],doors:[false,true],wind:'along',rate:1.85},
  {windows:[true,true,true,true],doors:[true,true],wind:'across',rate:2.45}
 ];
 let active = null;
 let elapsed = 0;

 function ease(value) {
  const t = Math.min(1,Math.max(0,value));
  return t*t*(3-2*t);
 }

 function begin() {
  if (active) return true;
  const scene = root.hopeAirflowScene;
  if (!scene?.startIntro(classrooms)) return false;
  active = scene;
  elapsed = 0;
  return true;
 }

 function sample(progress,deltaSeconds=0) {
  if (!active || !Number.isFinite(progress)) return false;
  elapsed += Number.isFinite(deltaSeconds) ? Math.max(0,deltaSeconds) : 0;
  const roof = 1-ease(progress/.22)+ease((progress-.80)/.20);
  const airflow = ease((progress-.04)/.20)*(1-ease((progress-.78)/.19));
  // A handful of opacity steps avoids an extra full scene render for every
  // imperceptible alpha change during the fades.
  return active.drawIntro(elapsed,Math.round(roof*12)/12,Math.round(airflow*12)/12);
 }

 function restore() {
  if (!active) return false;
  const scene = active;
  active = null;
  return scene.stopIntro();
 }

 root.HopeIntroAirflow = Object.freeze({begin,sample,restore});
})(window);

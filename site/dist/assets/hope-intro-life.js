/* Short courtyard scene using the Living School avatars and campus obstacles. */
(function (root) {
 'use strict';

 // Separate courtyard lanes keep the running groups out of the classrooms,
 // garden and site roads. The scene checks each lane against current geometry.
 const groups = [
  { path: [[28,15.1],[32,15.7],[38,16.6],[43.6,17]], count: 4, run: 10.5 },
  { path: [[44.6,19.6],[39.5,20.1],[34,20],[28.4,20.7]], count: 3, run: 10 },
  { path: [[28.4,23.7],[33,24.1],[38.5,25],[43.7,25.2]], count: 4, run: 10.8 },
  { path: [[43.4,29],[41.1,29.35],[38.3,30.4],[35.5,30.6]], count: 3, run: 4.1, supervised: true }
 ];
 const spacing = 1.14;
 let scene = null;
 let runners = [];
 let last = -Infinity;

 function pointOnLane(lane, distance) {
  for (const {from, to, length} of lane) {
   if (distance <= length) {
    const part = distance / length;
    return {x: from[0] + part * (to[0] - from[0]), z: from[1] + part * (to[1] - from[1])};
   }
   distance -= length;
  }
  const {to} = lane.at(-1);
  return {x: to[0], z: to[1]};
 }

 function begin() {
  if (scene) return true;
  const candidate = root.hopeLivingSchoolScene;
  if (!candidate?.paintIntro || candidate.get().open) return false;
  candidate.refreshObstacles();
  for (const {path, count, run, supervised} of groups) {
   const lane = path.slice(1).map((to, i) => {
    const from = path[i];
    return {from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1])};
   });
   const total = lane.reduce((sum, section) => sum + section.length, 0);
   const probes = Math.ceil(total / .08);
   let clear = true;
   for (let i = 0; i <= probes; i++) {
    const {x, z} = pointOnLane(lane, total * i / probes);
    if (candidate.blocked(x, z)) { clear = false; break; }
   }
   if (!clear) continue;
   for (let i = 0; i < count; i++) {
    const offset = i * spacing + (i % 2) * .11;
    runners.push({lane, offset, travel: Math.min(run, total - offset), agent: {
     id: runners.length, teacher: !!supervised && i === count - 1, path: [pointOnLane(lane, total)]
    }});
   }
  }
  if (!runners.length) return false;
  scene = candidate;
  sample(0);
  return true;
 }

 function sample(progress) {
  if (!scene) return false;
  const t = Math.max(0, Math.min(1, progress));
  // Advance from the intro clock so camera interaction and dropped frames
  // cannot pause the people. Limit rebuilding the small mesh batches to 17 Hz.
  if (!Number.isFinite(t) || t - last < 1 / 56) return true;
  last = t;
  scene.paintIntro(runners.map(({lane, offset, travel, agent}) =>
   Object.assign(agent, pointOnLane(lane, offset + t * travel))));
  return true;
 }

 function restore() {
  if (!scene) return;
  scene.paintIntro([]);
  scene = null;
  runners = [];
  last = -Infinity;
 }

 root.HopeIntroLife = Object.freeze({begin, sample, restore});
})(window);

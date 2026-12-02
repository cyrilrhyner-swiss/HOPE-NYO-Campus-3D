/* Presentation only: no geometry, tree inventory, layer or simulation changes. */
(function (root) {
  'use strict';

  const BLOCKERS = '#hopeSimpleHeader,#hopeSimpleToolbar,#hopeSimplePanel,#hopeGuidedVisit,#hopeQuickControls,#hopeBuildingInfo,#hopeWalkMap';
  const priorities = { proposal: 80, blockA: 70, blockB: 70, entrance: 66, rt02: 65, kitchenForest: 51, kitchen: 50, rt03: 40, garden: 25 };
  const tintCache = new WeakMap();

  function intersects(a, b, gap) {
    return a.left < b.right + gap && a.right > b.left - gap &&
      a.top < b.bottom + gap && a.bottom > b.top - gap;
  }

  // Pure screen-space placement pass, also used by the regression test.
  function chooseLabels(candidates, blockers, options) {
    const selected = options.selected;
    const ordered = candidates.slice().sort((a, b) => {
      const priority = item => item.key === selected || item.focused ? 1000 : (priorities[item.key] || 10);
      return priority(b) - priority(a);
    });
    const kept = [];
    for (const item of ordered) {
      const box = item.box;
      if (!box || box.width <= 0 || box.height <= 0) continue;
      if (blockers.some(other => intersects(box, other, 10))) continue;
      if (kept.some(other => intersects(box, other.box, options.mobile ? 13 : 12))) continue;
      if (kept.length >= (options.mobile ? 3 : 6)) continue;
      kept.push(item);
    }
    return kept.map(item => item.key);
  }

  function layoutLabels(selected) {
    if (!root.document) return;
    const labels = Array.from(root.document.querySelectorAll('#label-layer .pin'));
    const blockers = Array.from(root.document.querySelectorAll(BLOCKERS)).filter(el => {
      if (el.hidden) return false;
      const style = root.getComputedStyle(el);
      return style.display !== 'none' && style.visibility !== 'hidden';
    }).map(el => el.getBoundingClientRect()).filter(box => box.width && box.height);
    const candidates = labels.filter(el => el.style.display !== 'none').map(el => ({
      key: el.dataset.key,
      box: el.getBoundingClientRect(),
      focused: el === root.document.activeElement
    }));
    const kept = new Set(chooseLabels(candidates, blockers, { selected, mobile: root.innerWidth <= 700 }));
    for (const label of labels) {
      label.setAttribute('aria-pressed', String(label.dataset.key === selected));
      if (!label.title) label.title = (root.hopeLanguage?.sourceText(label) ?? label.textContent).trim();
      if (!kept.has(label.dataset.key)) label.style.display = 'none';
    }
  }

  function isSelectedBuilding(mesh, selected) {
    if (!mesh || mesh.kind === 'line' || mesh.v9PhotoBuffer || mesh.hopeFixture || mesh.hopeLightSpill) return false;
    if (!['existing', 'proposed', 'details'].includes(mesh.cat)) return false;
    const id = String(mesh.id || '');
    if (selected === 'proposal') return mesh.cat === 'proposed' && !id.startsWith('TD-');
    if (selected === 'blockA') return /^EX-A/.test(id) || /^V\d+-A(?:[1-3-]|$)/.test(id);
    if (selected === 'blockB') return /^EX-B/.test(id) || /^V\d+-B(?:[1-3-]|$)/.test(id);
    return false;
  }

  function color(mesh, base, selected) {
    if (!isSelectedBuilding(mesh, selected)) return base;
    let entry = tintCache.get(mesh);
    if (!entry || entry.base !== base) {
      entry = { base, color: base.map((component, i) => component * .80 + [.98, .77, .30][i] * .20) };
      tintCache.set(mesh, entry);
    }
    return entry.color;
  }

  function smoothstep(low, high, value) {
    const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
    return t * t * (3 - 2 * t);
  }

  // The compatibility renderer uses the same leaves. At overview distances,
  // soften their alternating face brightness instead of hiding thin branches
  // or removing trees. Daylight, cast shadows and tree conflict colours remain.
  function cpuShade(mesh, shade, x, y, z, eye) {
    if (mesh.cat !== 'trees' || mesh.v13TreeRole !== 'foliage') return shade;
    const blend = .68 * smoothstep(24, 72, Math.hypot(eye[0] - x, eye[1] - y, eye[2] - z));
    return shade * (1 - blend) + .89 * blend;
  }

  // Preset views keep the existing easing, choosing the shortest turn.
  function nearestYaw(current, target) {
    return current + Math.atan2(Math.sin(target - current), Math.cos(target - current));
  }

  const api = { layoutLabels, chooseLabels, isSelectedBuilding, color, cpuShade, nearestYaw };
  root.hopeVisualClarity = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.document) {
    const refresh = () => root.hopePhotoCorrectionScene?.refresh();
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', refresh, { once: true });
    else refresh();
  }
})(typeof window === 'undefined' ? globalThis : window);

/* Lightweight campus orientation only: no camera, movement or model mutations. */
(function (root) {
  'use strict';
  const SIZE = 180, PAD = 13, PERIOD = 160;
  const names = { blockA: 'A', blockB: 'B', proposal: 'New' };
  const finitePoint = p => Array.isArray(p) && p.length >= 2 && p.slice(0, 2).every(Number.isFinite);

  function createProjection(layout) {
    const points = [];
    for (const row of layout.buildings || []) {
      const b = row.bounds;
      if (Array.isArray(b) && b.length === 4 && b.every(Number.isFinite)) points.push([b[0], b[2]], [b[1], b[3]]);
    }
    for (const p of [...(layout.forest || []), layout.garden, layout.entrance]) if (finitePoint(p)) points.push(p);
    if (!points.length) return null;
    const xs = points.map(p => p[0]), zs = points.map(p => p[1]);
    const x0 = Math.min(...xs) - 5, x1 = Math.max(...xs) + 5, z0 = Math.min(...zs) - 5, z1 = Math.max(...zs) + 5;
    const scale = (SIZE - PAD * 2) / Math.max(x1 - x0, z1 - z0, 1);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    return {
      point(x, z) { return [SIZE / 2 + (x - cx) * scale, SIZE / 2 - (z - cz) * scale]; },
      scale, bounds: { x0, x1, z0, z1 }
    };
  }

  function markerPose(projection, pose) {
    if (!projection || !pose || !Array.isArray(pose.eye) || pose.eye.length !== 3 || !pose.eye.every(Number.isFinite) || !Array.isArray(pose.forward) || pose.forward.length !== 3 || !pose.forward.every(Number.isFinite)) return null;
    const p = projection.point(pose.eye[0], pose.eye[2]);
    const x = Math.max(7, Math.min(SIZE - 7, p[0])), y = Math.max(7, Math.min(SIZE - 7, p[1]));
    // SVG's upward-pointing arrow uses positive clockwise rotation. World +Z
    // is map-up, so +X points right (90 degrees), and -Z points down (180).
    const angle = Math.atan2(pose.forward[0], pose.forward[2]) * 180 / Math.PI;
    return { x, y, angle, outside: x !== p[0] || y !== p[1] };
  }

  function isVisible(mode, flags) {
    return (mode === 'walk' || mode === 'fly') && !flags.simulation && !flags.photo && !flags.documentHidden;
  }

  const api = { createProjection, markerPose, isVisible };
  root.HOPEWalkMap = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (!root.document) return;

  function mount() {
    const document = root.document, host = document.getElementById('main'), navigation = root.hopeCampusNavigation;
    if (!host || !navigation?.pose || !navigation?.mapLayout || document.getElementById('hopeWalkMap')) return;
    const layout = navigation.mapLayout(), projection = createProjection(layout);
    if (!projection) return;
    let timer = null, collapsed = false, lastKey = '', redraws = 0;
    const element = document.createElement('aside'); element.id = 'hopeWalkMap'; element.hidden = true; element.setAttribute('aria-label', 'Campus orientation');
    const toggle = document.createElement('button'); toggle.id = 'hopeWalkMapToggle'; toggle.type = 'button'; toggle.setAttribute('aria-expanded', 'true'); toggle.setAttribute('aria-controls', 'hopeWalkMapContent');
    const title = document.createElement('span'); title.textContent = 'Campus map';
    const chevron = document.createElement('span'); chevron.className = 'hope-map-chevron'; chevron.textContent = '−'; chevron.setAttribute('aria-hidden', 'true');
    toggle.append(title, chevron);
    const content = document.createElement('div'); content.id = 'hopeWalkMapContent';
    const ns = 'http://www.w3.org/2000/svg';
    function svgNode(tag, attrs, parent, text) {
      const node = document.createElementNS(ns, tag);
      for (const [key, value] of Object.entries(attrs || {})) node.setAttribute(key, String(value));
      if (text !== undefined) node.textContent = text;
      if (parent) parent.appendChild(node);
      return node;
    }
    const svg = svgNode('svg', { viewBox: '0 0 180 180', role: 'img', 'aria-label': 'Campus map: A and B are classrooms. The blue arrow shows your position and viewing direction.' }, content);
    svgNode('rect', { width: SIZE, height: SIZE, rx: 8, fill: '#edf1e5' }, svg);
    const forest = (layout.forest || []).filter(finitePoint);
    if (forest.length > 2) {
      svgNode('polygon', { points: forest.map(p => projection.point(...p).map(n => n.toFixed(2)).join(',')).join(' '), fill: '#b8c9a0', stroke: '#89a471', 'stroke-width': .8 }, svg);
      const p = projection.point(forest.reduce((s, p) => s + p[0], 0) / forest.length, forest.reduce((s, p) => s + p[1], 0) / forest.length);
      svgNode('text', { x: p[0], y: p[1] + 4, class: 'hope-map-place' }, svg, 'Forest');
    }
    if (finitePoint(layout.garden)) {
      const p = projection.point(...layout.garden);
      svgNode('ellipse', { cx: p[0], cy: p[1] - 2, rx: 23, ry: 12, fill: '#d4dfb8' }, svg);
      svgNode('text', { x: p[0], y: p[1] + 3, class: 'hope-map-place' }, svg, 'Garden');
    }
    const proposal = svgNode('g', { 'data-map-proposal': '' }, svg);
    for (const item of layout.buildings || []) {
      const b = item.bounds;
      if (!Array.isArray(b) || b.length !== 4 || !b.every(Number.isFinite)) continue;
      const a = projection.point(b[0], b[3]), c = projection.point(b[1], b[2]), parent = item.key === 'proposal' ? proposal : svg;
      svgNode('rect', { x: a[0], y: a[1], width: c[0] - a[0], height: c[1] - a[1], rx: 1, fill: item.key === 'proposal' ? '#f2d6a0' : '#e2ddd0', stroke: item.key === 'proposal' ? '#a5762d' : '#718071', 'stroke-width': .9 }, parent);
      if (names[item.key]) svgNode('text', { x: (a[0] + c[0]) / 2, y: (a[1] + c[1]) / 2 + 4, class: 'hope-map-building' }, parent, names[item.key]);
    }
    if (finitePoint(layout.entrance)) {
      const p = projection.point(...layout.entrance);
      svgNode('circle', { cx: p[0], cy: p[1], r: 2.5, fill: '#8b7959' }, svg);
      svgNode('text', { x: p[0] - 1, y: Math.min(SIZE - 4, p[1] + 13), class: 'hope-map-entry' }, svg, 'Entrance');
    }
    const marker = svgNode('g', { id: 'hopeWalkMapMarker', 'aria-hidden': 'true' }, svg);
    svgNode('path', { d: 'M 0 -15 L -8 -3 Q 0 -7 8 -3 Z', fill: '#2473a3', 'fill-opacity': .28 }, marker);
    svgNode('path', { d: 'M 0 -9 L -5 5 L 0 2 L 5 5 Z', fill: '#126593', stroke: '#fff', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }, marker);
    const legend = document.createElement('div'); legend.className = 'hope-map-legend';
    const classrooms = document.createElement('span'); classrooms.textContent = 'A/B classrooms';
    const location = document.createElement('span'); location.className = 'hope-map-location'; location.textContent = '● You';
    legend.append(classrooms, location); content.appendChild(legend); element.append(toggle, content); host.appendChild(element);

    function flags() {
      return { simulation: document.body.classList.contains('simExperienceOpen'), photo: host.classList.contains('comparing') || host.classList.contains('v15-photo-frame'), documentHidden: document.hidden };
    }
    function stop() { if (timer !== null) { root.clearInterval(timer); timer = null; } }
    function update() {
      const pose = navigation.pose();
      const visible = isVisible(pose.mode, flags());
      element.hidden = !visible;
      if (!visible || collapsed) { stop(); return; }
      const next = markerPose(projection, pose);
      if (!next) return;
      const key = [next.x.toFixed(2), next.y.toFixed(2), next.angle.toFixed(1), next.outside, pose.proposed].join('|');
      if (key !== lastKey) {
        lastKey = key; redraws++;
        marker.setAttribute('transform', `translate(${next.x.toFixed(2)} ${next.y.toFixed(2)}) rotate(${next.angle.toFixed(1)})`);
        element.dataset.outside = String(next.outside);
        location.textContent = next.outside ? '↗ Off map' : '● You';
        location.title = next.outside ? 'Your position is beyond the mapped campus edge.' : 'Your position and viewing direction';
        proposal.setAttribute('visibility', pose.proposed ? 'visible' : 'hidden');
      }
      if (timer === null) timer = root.setInterval(update, PERIOD);
    }
    toggle.addEventListener('click', () => {
      collapsed = !collapsed; content.hidden = collapsed; toggle.setAttribute('aria-expanded', String(!collapsed)); chevron.textContent = collapsed ? '+' : '−'; element.classList.toggle('is-collapsed', collapsed); update();
    });
    // Stop keys intended for the small UI from leaking to the walking controls.
    element.addEventListener('keydown', event => { if (event.key !== 'Escape') event.stopPropagation(); });
    const observer = new root.MutationObserver(update);
    observer.observe(host, { attributes: true, attributeFilter: ['class'] });
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', update);
    root.addEventListener('hope:navigation-change', update);
    api.sync = update;
    api.get = () => ({ visible: !element.hidden, collapsed, running: timer !== null, redraws });
    update();
  }
  api.mount = mount;
  root.addEventListener('hope:scene-ready', mount);
  if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})(typeof window === 'undefined' ? globalThis : window);

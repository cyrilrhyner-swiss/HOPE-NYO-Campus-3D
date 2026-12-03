'use strict';
// Regression checks for the 2 December 2026 review branch.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dist = path.join(__dirname, '..', 'dist');
const read = file => fs.readFileSync(path.join(dist, file), 'utf8');
const html = read('index.html');

test('visitor-facing text does not refer to a development chat', () => {
  const files = ['index.html', 'project.html', 'photo-abgleich.html', 'photo-geometry.html',
    'assets/hope-de.js', 'assets/hope-fr.js', 'assets/hope-es.js'];
  for (const file of files) {
    if (!fs.existsSync(path.join(dist, file))) continue;
    assert.doesNotMatch(read(file), /in this chat|so I can use them/i, file);
  }
});

test('the replacement transfer hint is translated in every language', () => {
  const hint = 'Saved angles stay on this device. Download the JSON file and send it to the HOPE project team to share them.';
  assert.ok(html.includes(hint));
  const context = {window: {}};
  vm.createContext(context);
  for (const lang of ['de', 'fr', 'es']) vm.runInContext(read(`assets/hope-${lang}.js`), context);
  for (const name of ['hopeGermanLabels', 'hopeFrenchLabels', 'hopeSpanishLabels']) {
    const value = context.window[name][hint];
    assert.equal(typeof value, 'string', name);
    assert.ok(value.length > 20 && value !== hint, name);
  }
});

test('the WebGL context does not preserve its drawing buffer', () => {
  // Both PNG exports redraw synchronously before copying the canvas, so a
  // preserved buffer only costs memory and bandwidth on phones.
  const line = html.split('\n').find(l => l.includes("canvas.getContext('webgl'"));
  assert.ok(line, 'WebGL context creation not found');
  assert.match(line, /preserveDrawingBuffer:false/);
  for (const match of html.matchAll(/drawImage\(canvas,/g)) {
    const before = html.slice(Math.max(0, match.index - 900), match.index);
    assert.match(before, /if\(!gl\)drawCpu\(\);else draw\(\);/, 'export must redraw before copying');
  }
});

test('the page declares an icon so browsers do not request a missing favicon', () => {
  assert.match(html, /<link rel="icon" type="image\/svg\+xml" href="assets\/hope-icon\.svg">/);
  assert.ok(fs.existsSync(path.join(dist, 'assets', 'hope-icon.svg')));
});

test('a mild content security policy is present and cannot break the page', () => {
  const policy = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)?.[1];
  assert.ok(policy, 'policy meta tag missing');
  for (const rule of ["object-src 'none'", "base-uri 'self'", "form-action 'self'"]) assert.ok(policy.includes(rule), rule);
  // Deliberately no script-src/connect-src/default-src: the offline edition embeds scripts as
  // data: URLs and photos as blob: URLs, and the hosting platform may add its own scripts.
  assert.doesNotMatch(policy, /script-src|connect-src|default-src/);
  // The directives above only matter for these elements; the page must not use them.
  const head = html.split(/<\/head>/i)[0];
  assert.doesNotMatch(head, /<base\b/i);
  assert.doesNotMatch(html, /<(?:object|embed|iframe|form)\b/i);
});

test('the 3D view is a focusable application region with a translated keyboard hint', () => {
  const canvas = html.match(/<canvas id="view"[^>]*>/)?.[0];
  assert.ok(canvas, 'canvas not found');
  assert.match(canvas, /role="application"/);
  assert.match(canvas, /tabindex="0"/);
  assert.match(canvas, /aria-describedby="hopeCanvasHint"/);
  const hint = html.match(/<p id="hopeCanvasHint" class="hope-visually-hidden">([^<]+)<\/p>/)?.[1];
  assert.ok(hint, 'hint paragraph missing');
  assert.match(html, /\.hope-visually-hidden\{position:absolute;/);
  assert.match(html, /#view:focus-visible\{outline:/);
  const context = {window: {}};
  vm.createContext(context);
  for (const lang of ['de', 'fr', 'es']) vm.runInContext(read(`assets/hope-${lang}.js`), context);
  for (const name of ['hopeGermanLabels', 'hopeFrenchLabels', 'hopeSpanishLabels']) {
    const value = context.window[name][hint];
    assert.ok(typeof value === 'string' && value.length > 30 && value !== hint, name);
  }
});

test('the quality selector in the header is at least 24 px high', () => {
  const css = read('assets/hope-simple-viewer-v134.css');
  const rule = css.match(/\.hope-header-quality select\{[^}]*\}/)?.[0];
  assert.ok(rule, 'rule not found');
  assert.match(rule, /min-height:24px/);
});

test('every asset a page refers to exists in dist', () => {
  const pages = fs.readdirSync(dist).filter(name => name.endsWith('.html'));
  assert.ok(pages.includes('index.html'));
  for (const page of pages) {
    const text = read(page);
    const refs = [...text.matchAll(/(?:src|href|data-hope-src|data-hope-style-src)="(assets\/[^"?#]+)/g)].map(m => m[1]);
    for (const ref of new Set(refs)) assert.ok(fs.existsSync(path.join(dist, ref)), `${page} refers to missing ${ref}`);
  }
});

test('archived files are not loaded by any page', () => {
  const archive = path.join(__dirname, '..', 'archive', 'unused-assets');
  if (!fs.existsSync(archive)) return;
  const pages = fs.readdirSync(dist).filter(name => name.endsWith('.html')).map(read).join('\n');
  for (const name of fs.readdirSync(archive).filter(n => /\.(js|css)$/.test(n))) {
    assert.ok(!pages.includes(`assets/${name}`), `${name} is archived but still referenced`);
  }
});

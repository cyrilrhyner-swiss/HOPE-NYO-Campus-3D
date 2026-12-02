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

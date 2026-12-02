#!/usr/bin/env node
'use strict';
// Lists files in dist/assets that no page, script or stylesheet in dist/ refers to.
// Read-only: nothing is moved or deleted. Historical tools in tools/ may still
// load some of these files, so review each one before removing it.
const fs = require('node:fs');
const path = require('node:path');

const dist = path.join(__dirname, '..', 'dist');
const assets = path.join(dist, 'assets');
const sources = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(html|js|css)$/.test(entry.name)) sources.push([full, fs.readFileSync(full, 'utf8')]);
  }
})(dist);

const toolsDir = path.join(__dirname);
const toolText = fs.readdirSync(toolsDir)
  .filter(name => /\.(cjs|js|py)$/.test(name))
  .map(name => fs.readFileSync(path.join(toolsDir, name), 'utf8')).join('\n');

let count = 0, bytes = 0;
const rows = [];
for (const name of fs.readdirSync(assets).sort()) {
  const full = path.join(assets, name);
  const used = sources.some(([file, text]) => file !== full && text.includes(name));
  // Language catalogs are loaded by name pattern in hope-language.js.
  if (used || /^hope-(de|fr|es)\.js$/.test(name)) continue;
  const size = fs.statSync(full).size;
  count++; bytes += size;
  rows.push(`${String(size).padStart(8)}  ${name}${toolText.includes(name) ? '  (still used by tools/)' : ''}`);
}
console.log(rows.join('\n'));
console.log(`\n${count} unreferenced asset files, ${(bytes / 1024).toFixed(0)} KiB. Not loaded by the live page.`);

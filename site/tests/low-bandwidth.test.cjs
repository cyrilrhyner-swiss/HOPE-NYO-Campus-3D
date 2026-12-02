"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..", "dist");
const file = name => fs.readFileSync(path.join(root, name), "utf8");
const lite = file("lite.html");
const start = file("start.html");
const sw = file("lite-sw.js");
const project = file("project.html");
const viewer = file("assets/hope-simple-viewer-v134.js");
const quality = file("assets/hope-adaptive-quality.js");
const scriptOf = html => html.match(/<script>([\s\S]*?)<\/script>/)?.[1];

test("lightweight page is genuinely independent of large files", () => {
  assert.ok(Buffer.byteLength(lite) < 35_000, "low-data HTML exceeds 35 KB");
  assert.ok(Buffer.byteLength(start) < 6_000, "entry page exceeds 6 KB");
  assert.ok(Buffer.byteLength(sw) < 4_000, "offline worker exceeds 4 KB");
  for (const html of [lite, start]) {
    assert.doesNotMatch(html, /<(?:img|picture|video|audio|iframe|canvas|source)\b/i);
    assert.doesNotMatch(html, /<script\b[^>]*\bsrc\s*=/i);
    assert.doesNotMatch(html, /<link\b[^>]*\bhref\s*=/i);
    assert.doesNotMatch(html, /@import\s/i);
    assert.ok(scriptOf(html));
    assert.doesNotThrow(() => new vm.Script(scriptOf(html)));
    assert.match(html, /<meta name="viewport"/);
  }
  assert.ok(lite.includes("not a surveyed campus plan"));
  assert.ok(lite.includes("46 places per classroom"));
  assert.ok(lite.includes("138 additional places"));
  assert.ok(lite.includes("0% administration costs"));
  assert.ok(!lite.includes("privacy-photo-omitted.svg"));
});

test("all translated visible interface text has four translations", () => {
  const match = scriptOf(lite).match(/const i18n=(\{[\s\S]*?\});\nconst params/);
  assert.ok(match, "language catalog missing");
  const lang = JSON.parse(match[1]);
  assert.deepEqual(Object.keys(lang).sort(), ["de","en","es","fr"]);
  const keys = new Set(Array.from(lite.matchAll(/data-t="([^"]+)"/g), m => m[1]));
  for (const locale of Object.keys(lang)) {
    for (const key of keys) assert.equal(typeof lang[locale][key], "string", locale + ":" + key);
  }
  assert.match(lite, /<select id="language"/);
  assert.match(lite, /history.replaceState/);
  assert.match(lite, /data-page="\.\/\?view=extension"/);
});

test("launcher chooses low-data for 2G, 3G and Save-Data without forcing 3D", () => {
  const runner = new vm.Script(scriptOf(start));
  function run(connection, search="") {
    const changes=[];
    const location={search,replace:url=>changes.push(url)};
    const context={location, navigator:{connection},document:{addEventListener(){}},URLSearchParams};
    runner.runInNewContext(context);
    return changes;
  }
  assert.match(run({effectiveType:"2g"},"?lang=de")[0], /lite\.html\?lang=de/);
  assert.match(run({effectiveType:"3g"},"?lang=fr")[0], /lite\.html\?lang=fr/);
  assert.match(run({effectiveType:"4g",saveData:true})[0], /lite\.html\?lang=en/);
  assert.equal(run({effectiveType:"4g"}).length,0);
  assert.equal(run(undefined).length,0);
  assert.equal(run({effectiveType:"2g"},"?mode=3d").length,0);
});

test("service worker caches only light pages and falls back safely", () => {
  assert.doesNotThrow(() => new vm.Script(sw));
  assert.match(sw, /const PRECACHE=\['\.\/lite\.html','\.\/start\.html'\]/);
  assert.doesNotMatch(sw, /PRECACHE=\[[^\]]*(?:asset|index|model|photo|project\.html)/i);
  assert.match(sw, /url\.origin!==self\.location\.origin/);
  assert.match(sw, /req\.method!=='GET'/);
  assert.match(sw, /req\.mode==='navigate'/);
  assert.match(sw, /fetch\(req\)\.catch/);
  assert.match(sw, /cache\.match\(new URL\('\.\/lite\.html',self\.registration\.scope\)\.href\)/);
});

test("existing 3D is preserved while exposing optional lite mode", () => {
  assert.match(project, /href="lite\.html\?lang=en"/);
  assert.match(viewer, /Low-data \/ offline view/);
  assert.match(viewer, /data-hope-language-link/);
  assert.match(quality, /const lowDataConnection/);
  assert.match(quality, /let preference=lowDataConnection\?'low'/);
  assert.match(quality, /if\(modes\.includes\(stored\)\)preference=stored/);
  assert.doesNotThrow(() => new vm.Script(viewer));
  assert.doesNotThrow(() => new vm.Script(quality));
});

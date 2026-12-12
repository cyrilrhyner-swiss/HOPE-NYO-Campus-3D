"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const page = fs.readFileSync(path.resolve(__dirname, "../dist/field-measurements.html"),"utf8");
const photo = fs.readFileSync(path.resolve(__dirname, "../dist/photo-abgleich.html"),"utf8");
const progress = fs.readFileSync(path.resolve(__dirname, "../dist/arbeitsfortschritt.html"),"utf8");
const js = page.match(/<script>([\s\S]*?)<\/script>/)?.[1];

test("notebook contains standalone, syntactically valid JavaScript", () => {
 assert.ok(js);
 assert.doesNotThrow(() => new vm.Script(js));
 assert.match(page, /name="viewport"/);
 assert.match(page, /@media\(max-width:620px\)/);
 assert.match(page, /@media print/);
 assert.doesNotMatch(page, /<script[^>]+src=/i);
 assert.doesNotMatch(page, /https?:\/\//);
});

test("ten named measurements remain unfilled and language-ready", () => {
 const match = js.match(/const FIELDS = (\[[\s\S]*?\]);\nconst UI = (\{[\s\S]*?\});\nconst STORAGE_KEY/);
 assert.ok(match, "Field definitions and interface strings must be extractable");
 const fields=JSON.parse(match[1]);
 const langs=JSON.parse(match[2]);
 assert.equal(fields.length,10);
 assert.deepEqual(Object.keys(langs).sort(), ["de","en","es","fr"]);
 const ids=new Set(fields.map(f=>f.id));
 assert.equal(ids.size, fields.length);
 for(const f of fields){
   assert.ok(["a","b","tanks","gate"].includes(f.group));
   for(const lang of Object.keys(langs)){
      assert.ok(f.title[lang]?.length > 12, f.id + " missing " + lang + " title");
      assert.ok(f.detail[lang]?.length > 25, f.id + " missing " + lang + " endpoints");
   }
   assert.equal(f.value, undefined);
 }
 assert.ok(!page.includes('value="1.73"'));
});

test("numeric parser accepts decimal comma but rejects invalid/nonpositive inputs", () => {
 const fn=js.slice(js.indexOf("function positive("),js.indexOf("function persist("));
 const positive=vm.runInNewContext(fn+"; positive");
 assert.equal(positive("1,73"),1.73);
 assert.equal(positive(" 0.45 "),0.45);
 assert.equal(positive("0"),null);
 assert.equal(positive("-1"),null);
 assert.equal(positive("1e3"),null);
 assert.equal(positive("abc"),null);
 assert.equal(positive(""),null);
 assert.equal(positive("1000"),null);
});

test("export keeps provenance and guards spreadsheet formula strings", () => {
 assert.match(js,/value_m:positive\(v\.value\)/);
 assert.match(js,/validation:/);
 assert.match(js,/updated_at:/);
 assert.match(js,/measured_date:/);
 assert.match(js,/document\.getElementById\("json"\)/);
 assert.match(js,/document\.getElementById\("csv"\)/);
 assert.match(js,/const csvCell=.*\[=+@-\]/);
 assert.match(js,/localStorage\.setItem/);
 assert.match(js,/confirm\(UI\[language\]\.confirm\)/);
});

test("photo and progress navigation link to notebook", () => {
 assert.match(photo,/href="field-measurements\.html"/);
 assert.match(progress,/href="field-measurements\.html\?lang=de"/);
});

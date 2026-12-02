'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const crypto=require('node:crypto'),vm=require('node:vm'),source=require('./model-script-source.cjs');
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8');
const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)];
const model=scripts.filter(m=>m[1].includes('assets/hope-model-data.js'));
assert.equal(model.length,1);
assert(!/\b(?:async|defer|type)\b/.test(model[0][1]));
assert(scripts.indexOf(model[0])<scripts.findIndex(m=>m[2].includes('const v15PristineHtml=')));
const data=source(model[0]),hash=value=>crypto.createHash('sha256').update(value).digest('hex');
assert.equal(source(['',' src="assets/hope-evacuation.js"','']), '');
assert(!data.includes('assets/media/'));
const [meshes,lines,cad]=vm.runInNewContext(data+'\n;[MODEL_MESHES,MODEL_LINES,CAD_MANIFEST]',{atob,btoa});
// Hashes are from the original externalized CAD file. The compatibility object
// includes all identities, materials, base64 vertices, line data and CAD metadata.
assert.equal(hash(JSON.stringify([meshes,lines,cad])),'ef6516130d0c05292320f94cf48ce8ae008330f9de3edc510e49145e51a822a5');
const raw=crypto.createHash('sha256');
for(const o of [...meshes,...lines]){
 const vertices=o.readVertices();
 assert.equal(vertices.byteLength,o.n*(meshes.includes(o)?24:12));
 raw.update(Buffer.from(vertices.buffer));
}
assert.equal(raw.digest('hex'),'ebb8cbfaf2b70f000fb342ae843f2f2c6406f8467e6ee6e304cb24c5a52feb8d');
console.log('PASS all 156 mesh buffers, four line buffers and CAD metadata exactly match the original campus geometry.');

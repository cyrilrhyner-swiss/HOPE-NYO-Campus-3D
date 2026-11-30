'use strict';
// Local source inventory, not a claim about transferred bytes, FPS, or GPU memory.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const dir=path.resolve(process.argv[2]||path.join(__dirname,'../dist')),html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const extScripts=[...html.matchAll(/<script\b[^>]*src="([^"?]+)(?:\?[^"]*)?"[^>]*>/gi)].map(m=>m[1]).filter(s=>s.startsWith('assets/'));
const inline=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!m[1].includes('src=')&&!m[1].includes('application/json')).map(m=>Buffer.byteLength(m[2]));
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]),files=walk(dir),bytes=f=>fs.statSync(f).size;
const images=files.filter(f=>/\.(?:jpe?g|png|webp|avif)$/i.test(f));
console.log(JSON.stringify({htmlBytes:Buffer.byteLength(html),htmlGzipBytes:zlib.gzipSync(html).length,inlineExecutableBytes:inline.reduce((a,b)=>a+b,0),externalScriptCount:extScripts.length,externalScriptBytes:extScripts.reduce((s,f)=>s+bytes(path.join(dir,f)),0),imageCount:images.length,imageBytes:images.reduce((s,f)=>s+bytes(f),0),staticPackageBytes:files.reduce((s,f)=>s+bytes(f),0),largestImages:images.sort((a,b)=>bytes(b)-bytes(a)).slice(0,8).map(f=>({file:path.relative(dir,f),bytes:bytes(f)})),measurement:'Source inventory; does not measure network transfer, browser loading or frame rate.'},null,2));

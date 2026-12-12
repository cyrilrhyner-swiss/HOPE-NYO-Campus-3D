// Executes real model/data and all inline JS in Node with a lightweight DOM mock.
// No browser/GPU, pixel correctness, CSS layout or accessibility rendering claim.
const fs=require('fs'),vm=require('vm'),path=require('path');const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../dist/index.html'),'utf8');
const ctx2d=new Proxy({measureText:s=>({width:String(s).length*8}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})}, {get:(o,k)=>k in o?o[k]:(()=>{})});
const ids=new Map(),els=[];let document;
class El{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.style={getPropertyValue:()=>'',setProperty(){},removeProperty(){}};this.attrs={};this.dataset={};this.children=[];this.listeners={};this.hidden=false;this.value='';this.textContent='';this.checked=false;this.width=1200;this.height=800;this.clientWidth=1200;this.clientHeight=800;this.scrollTop=0;this.className='';this.classList={add(){},remove(){},toggle(){},contains:()=>false};els.push(this);}
 set id(v){this.attrs.id=v;ids.set(v,this)}get id(){return this.attrs.id||''}
 setAttribute(k,v){this.attrs[k]=String(v);if(k==='id')this.id=v;if(k==='value')this.value=v;if(k==='class')this.className=v;if(k==='hidden')this.hidden=true;if(k==='checked')this.checked=true;if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,x)=>x.toUpperCase())]=String(v)}
 getAttribute(k){return this.attrs[k]??null}removeAttribute(k){delete this.attrs[k]}
 set innerHTML(h){this._html=h;parse(h,this)}get innerHTML(){return this._html||''}
 get options(){return this.children.filter(e=>e.tagName==='OPTION')}get selectedOptions(){return this.options.filter(e=>e.value===this.value)}
 get lastChild(){return this.children.at(-1)}get firstChild(){return this.children[0]}
 get outerHTML(){return this._html||''}
 insertAdjacentHTML(where,h){parse(h,this)}
 appendChild(e){this.children.push(e);e.parentNode=this;e.parentElement=this;return e}append(...a){a.forEach(e=>typeof e==='object'&&this.appendChild(e))}prepend(e){return this.appendChild(e)}insertBefore(e){return this.appendChild(e)}replaceChildren(...a){this.children=[];this.append(...a)}
 querySelector(q){return query(q)[0]||new El('span')}querySelectorAll(q){return query(q)}
 addEventListener(t,f){(this.listeners[t]||=[]).push(f)}removeEventListener(){}dispatchEvent(){return true}
 before(){}after(){}insertAdjacentElement(where,e){return this.appendChild(e)}
 closest(){return this.parentElement||new El('label')}remove(){}focus(){}click(){}blur(){}scrollIntoView(){}setPointerCapture(){}releasePointerCapture(){}
 getBoundingClientRect(){return {left:0,top:0,right:1200,bottom:800,width:1200,height:800}}
 getContext(t){return t==='2d'?ctx2d:null}toDataURL(){return 'data:image/png;base64,'}
}
function parse(h,parent){for(const m of h.matchAll(/<([a-z0-9]+)\b([^>]*)>/gi)){let e=new El(m[1]);for(const a of m[2].matchAll(/([\w-]+)(?:="([^"]*)"|='([^']*)')?/g))e.setAttribute(a[1],a[2]||a[3]||'');if(parent)parent.appendChild(e)}for(const m of h.matchAll(/<script\b[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/script>/gi)){if(ids.has(m[1]))ids.get(m[1]).textContent=m[2]}}
function query(q){if(q.includes(' '))q=q.split(/\s+/).at(-1);if(q.startsWith('#'))return ids.has(q.slice(1))?[ids.get(q.slice(1))]:[];if(q.startsWith('[')){let m=q.match(/^\[([^=\]]+)(?:=["']?([^"'\]]+)["']?)?\]$/);if(m)return els.filter(e=>m[2]===undefined?Object.hasOwn(e.attrs,m[1]):e.attrs[m[1]]===m[2]);}if(q.startsWith('.'))return els.filter(e=>e.className.split(' ').includes(q.slice(1)));return []}
document={getElementById:id=>ids.get(id)||null,createElement:t=>new El(t),createTextNode:t=>Object.assign(new El('text'),{textContent:t}),querySelector:q=>query(q)[0]||null,querySelectorAll:query,addEventListener(){},removeEventListener(){},dispatchEvent(){},baseURI:'https://example.test/',body:new El('body'),head:new El('head'),documentElement:new El('html'),readyState:'complete',fullscreenElement:null};parse(html,document.body);document.documentElement._html=html.replace(/^<!doctype html>\s*/i,'');
const windowEvents=new Map();const localStorage={getItem:()=>null,setItem(){},removeItem(){}};let tasks=[];let context={console,document,localStorage,sessionStorage:localStorage,navigator:{userAgent:'Node test',maxTouchPoints:0},location:{href:'https://example.test/',origin:'https://example.test',protocol:'https:'},performance:{now:()=>1},atob:s=>Buffer.from(s,'base64').toString('binary'),btoa:s=>Buffer.from(s,'binary').toString('base64'),TextDecoder,TextEncoder,URL,URLSearchParams,Blob,Float32Array,Uint8Array,Uint32Array,Float64Array,ArrayBuffer,Math,Date,Map,Set,Number,requestAnimationFrame:f=>{tasks.push(f);return tasks.length},cancelAnimationFrame(){},setTimeout(){return 1},clearTimeout(){},setInterval(){return 1},clearInterval(){},Image:class{set src(v){this._src=v}addEventListener(){}},CustomEvent:class{constructor(type,init){this.type=type;Object.assign(this,init)}},ResizeObserver:class{observe(){}},MutationObserver:class{observe(){}},devicePixelRatio:1,innerWidth:1200,innerHeight:800,matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(t,f){if(!windowEvents.has(t))windowEvents.set(t,[]);windowEvents.get(t).push(f)},removeEventListener(){},dispatchEvent(e){for(const f of windowEvents.get(e.type)||[])f(e);return true},getComputedStyle:()=>({display:'block',getPropertyValue:()=>''}),confirm:()=>false,alert(){}};context.window=context;context.globalThis=context;vm.createContext(context);
const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!m[1].includes('application/json')).map(require('./model-script-source.cjs'));
for(let i=0;i<scripts.length;i++){try{vm.runInContext(scripts[i].includes('const v15PristineHtml=')?scripts[i].replace('window.HopeRainUI.init({','window.__rainInit=window.HopeRainUI.init;window.HopeRainUI.init=api=>{window.__rainApi=api;window.__rainInit(api)};window.HopeRainUI.init({').replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__cal=v15CalibrationAPI;window.__audit={meshes,canRender,state,section,nav,goView,walkBlocked,cutPolyWorld,hopeConstructionClipHeight,special:()=>JSON.stringify({v14FurnitureView,v17FurnitureReviewRoofs,v26ToiletReviewPrior,v26KitchenReviewState,v31TeacherReviewState}),setNavigationMode,openCompare,closeCompare,v15Store,v15Drafts,view:()=>({cam:JSON.parse(JSON.stringify(cam)),dest:JSON.parse(JSON.stringify(dest)),savedOrbit:JSON.parse(JSON.stringify(savedOrbit)),activeCameraKey,currentPhoto,fov:v15LensFov,roll:v15LensRoll,v8Only,compareOpen:!comparePanel.hidden,section:JSON.parse(JSON.stringify(section)),state:JSON.parse(JSON.stringify(state)),nav:{mode:nav.mode,eye:[...nav.eye],speed:nav.speed}})};})();'):scripts[i],context,{timeout:120000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}
console.log('All '+scripts.length+' complete scripts initialized with original mesh data.');



const assert=require('node:assert/strict'),crypto=require('crypto'),plain=x=>JSON.parse(JSON.stringify(x));
(async()=>{
// Match authored DOM URLs, including progressively loaded data-hope-src nodes
// and cache-busting query strings. Queries affect fetching, not the disk path.
const attribute=(attrs,name)=>attrs.match(new RegExp('(?:^|\\s)'+name+'=["\\\']([^"\\\']*)["\\\']','i'))?.[1]||null;
const authoredScript=/^(?:\.\/)?assets\/hope-[a-z0-9-]+\.js(?:\?[^#]*)?$/i;
const authoredStyle=/^(?:\.\/)?assets\/hope-[a-z0-9-]+\.css(?:\?[^#]*)?$/i;
const nodeFrom=attrs=>({getAttribute(name){if(name==='defer')return /(?:^|\s)defer(?:\s|$)/i.test(attrs)?'':null;return attribute(attrs,name)}});
function authoredNodes(text){
 return [...text.matchAll(/<script\b([^>]*)>[\s\S]*?<\/script>/gi)].map(m=>nodeFrom(m[1])).filter(n=>authoredScript.test(n.getAttribute('data-hope-file')||n.getAttribute('data-hope-src')||n.getAttribute('src')||''));
}
const scriptNodes=authoredNodes(html);
const files=[...new Set(scriptNodes.map(n=>n.getAttribute('data-hope-src')||n.getAttribute('src')))];
assert.equal(files.length,scriptNodes.length,'authored script URLs are unique');
assert(files.some(src=>src.includes('?')),'query-string script URLs are covered');
for(const file of ['assets/hope-photo-camera-fit.js','assets/hope-photo-fit-pilots.js','assets/hope-photo-camera-fit-ui.js','assets/hope-photo-camera-reviewed.js'])assert(files.some(src=>src.split('?')[0]===file),'camera-fit script is included in portable export');
const styleQuery='link[rel="stylesheet"],link[data-hope-style-src]';
const styleSource=node=>node.getAttribute('data-hope-style-src')||node.getAttribute('href');
const styleNodesIn=text=>[...text.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').matchAll(/<link\b([^>]*)>/gi)].map(m=>nodeFrom(m[1])).filter(node=>
 node.getAttribute('rel')==='stylesheet'||node.getAttribute('data-hope-style-src'));
const onlineStyles=styleNodesIn(html).filter(node=>authoredStyle.test(styleSource(node)||''));
const styleFiles=onlineStyles.map(styleSource);
assert(styleFiles.length>0);assert(files.some(src=>src.split('?')[0]==='assets/hope-model-data.js'),'externalized model remains in portable export');
const diskFile=src=>path.join(__dirname,'../dist',new URL(src,document.baseURI).pathname.replace(/^\//,''));
const onlineScriptNodes=scriptNodes;
const scriptNodesFor=(selector,nodes)=>selector==='script[src],script[data-hope-src]'?nodes:selector==='script[src]'?nodes.filter(node=>node.getAttribute('src')!==null):null;
const q=document.querySelectorAll.bind(document);
document.querySelectorAll=selector=>scriptNodesFor(selector,onlineScriptNodes)??(selector===styleQuery?onlineStyles:q(selector));
let calls=0;const fetchedUrls=[];
context.fetch=async url=>{calls++;fetchedUrls.push(new URL(url,document.baseURI).href);const b=fs.readFileSync(diskFile(url));return {ok:true,status:200,json:async()=>JSON.parse(b),arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}};
context.crypto=crypto.webcrypto;context.AbortController=AbortController;
context.FileReader=class{readAsDataURL(blob){blob.arrayBuffer().then(ab=>{this.result='data:'+blob.type+';base64,'+Buffer.from(ab).toString('base64');this.onload()}).catch(e=>this.onerror(e));}};
const geometry=context.__audit.meshes.map(o=>[o,o.raw]);const api=context.__cal;
if(!process.env.HOPE_PORTABLE_OUTPUT)vm.runInContext(`var exportTestBundle=window.__cal.exportObject();exportTestBundle.views[0].notes='Portable QA <tag> & safe text';exportTestBundle.views[0].updatedAt='2030-01-01T00:00:00.000Z';window.__cal.importJson(JSON.stringify(exportTestBundle));`,context);
const before=plain(api.exportObject());if(!process.env.HOPE_PORTABLE_OUTPUT)assert(before.views.some(v=>v.notes.includes('Portable QA')));
vm.runInContext(`var badTestBundle=window.__cal.exportObject();badTestBundle.views[0].photoSha256='0'.repeat(64);try{window.__cal.importJson(JSON.stringify(badTestBundle));throw Error('accepted bad identity')}catch(e){if(e.message==='accepted bad identity')throw e}`,context);assert.deepEqual(plain(api.exportObject()).views,before.views);
const bundled=await context.hopePortableExport.bundleScripts('<!doctype html><html><body>Snapshot before trailing scripts</body></html>');
const bundledNodes=authoredNodes(bundled),embedded=n=>n.getAttribute('data-hope-offline-src')||n.getAttribute('src');
assert.equal(bundledNodes.length,files.length);
bundledNodes.forEach((n,i)=>{
 const original=scriptNodes[i],uri=embedded(n);
 assert(uri.startsWith('data:text/javascript;charset=utf-8;base64,'));
 assert.equal(Buffer.from(uri.split(',')[1],'base64').toString(),fs.readFileSync(diskFile(files[i]),'utf8'),'script bytes/order exact: '+files[i]);
 for(const attribute of ['defer','data-hope-group','data-hope-quality','data-hope-src'])assert.equal(n.getAttribute(attribute),original.getAttribute(attribute));
});
for(const src of files)assert(fetchedUrls.includes(new URL(src,document.baseURI).href),'authored script URL including query is fetched: '+src);
const bundledStyles=styleNodesIn(bundled);
assert.equal(bundledStyles.length,styleFiles.length);
bundledStyles.forEach((node,i)=>{
 const src=styleSource(node);
 assert(src.startsWith('data:text/css;charset=utf-8;base64,'));
 assert.equal(Buffer.from(src.split(',')[1],'base64').toString(),fs.readFileSync(diskFile(styleFiles[i]),'utf8'),'stylesheet bytes/order exact');
 assert.equal(node.getAttribute('data-hope-style-group'),onlineStyles[i].getAttribute('data-hope-style-group'),'late stylesheet stays dormant offline');
});
const twice=await context.hopePortableExport.bundleScripts(bundled);assert.equal(twice,bundled,'no duplicate scripts or stylesheets');
// A preview server may inject at a literal closing-body marker; inline JS must escape it.
for(const script of scripts)assert(!/<\/body>/i.test(script),'no closing body tag inside inline JavaScript');
const queryOnline=document.querySelectorAll;
document.querySelectorAll=selector=>scriptNodesFor(selector,bundledNodes)??(selector===styleQuery?bundledStyles:q(selector));
const fetchOnline=context.fetch;context.fetch=async()=>{throw Error('offline re-export must not fetch scripts')};assert.equal(await context.hopePortableExport.bundleScripts(bundled),bundled);context.fetch=fetchOnline;document.querySelectorAll=queryOnline;
const oldFetch=context.fetch;context.fetch=async()=>({ok:false,status:503});await assert.rejects(context.hopePortableExport.bundleScripts('<body></body>'));context.fetch=oldFetch;
const edition=process.env.HOPE_PORTABLE_EDITION||'originals';
assert(['compact','originals'].includes(edition));
const config=JSON.parse(html.match(/<script[^>]*id="hopeHostedAssets"[^>]*>([\s\S]*?)<\/script>/)[1]);
const manifestUrl=new URL(config.src,document.baseURI).href,manifest=JSON.parse(fs.readFileSync(diskFile(manifestUrl)));
assert.equal(config.assetCount,manifest.assets.length,'the lightweight startup record matches the export inventory');
assert.equal(context.hopePortableExport.getState().assetCount,manifest.assets.length);
assert(!config.assets,'the full image inventory stays outside the initial HTML');
assert(!fetchedUrls.includes(manifestUrl),'the export inventory remains idle until an offline download');
const portable=await context.hopePortableExport.build(null,{edition});
const publishedScript=/<script[^>]*id="hopePhotoPublishedCalibrationData"[^>]*>([\s\S]*?)<\/script>/;
const publishedSource=html.match(publishedScript);
assert(publishedSource,'the hosted document carries the published camera angles');
assert.equal(portable.match(publishedScript)?.[0],publishedSource[0],'portable export preserves the published camera source bytes');
const published=JSON.parse(publishedSource[1]);
const publishedKitchen=published.views.find(record=>record.photoKey==='wa27_0020');
assert(publishedKitchen,'published kitchen angle is in the immutable source');
assert.equal(fetchedUrls.filter(url=>url===manifestUrl).length,1,'an offline download fetches the inventory once');
assert(!/<script\b[^>]*\ssrc="(?:\.\/)?assets\//.test(portable));
assert(!/assets\/media\/[a-zA-Z0-9_.-]+\.(?:png|jpg|webp|gif|svg|avif|bin)/.test(portable));
assert.equal(authoredNodes(portable).length,files.length);
assert(!/<link\b[^>]*(?:href|data-hope-style-src)="(?:\.\/)?assets\//.test(portable),'stylesheets work offline');
assert.equal(styleNodesIn(portable).length,styleFiles.length);
assert(!portable.includes('id="hopeDisplayPhotos"'),'standalone sources are self-contained');
assert(!portable.includes('id="hopeCompareDisplayPhotos"'),'online comparison sources are omitted from the standalone edition');
assert(!portable.includes('compare-registered-'),'registered Block A previews have no hosted dependency offline');
const saved=JSON.parse(portable.match(/<script[^>]*id="hopePhotoCalibrationData"[^>]*>([\s\S]*?)<\/script>/)[1]);assert.deepEqual(saved.views,before.views,'saved cameras round trip into portable source');
assert(!portable.includes('id="hopeHostedAssets"'),'offline re-export needs no hosted inventory');
const privacyExport=manifest.privacySafe===true;
if(privacyExport){
 assert.deepEqual(manifest.assets.map(a=>a.url).sort(),[
  'assets/media/privacy-material.svg','assets/media/privacy-photo-omitted.svg'
 ]);
 assert(manifest.assets.every(a=>a.mime==='image/svg+xml'&&!a.displayOnly));
 assert(files.some(src=>src.split('?')[0]==='assets/hope-a-court-planting.js'));
}else{
 assert.equal(manifest.retiredAssets.assets.length,26);assert.equal(manifest.photos.filter(p=>p.status==='removed-at-user-request').length,13);
}
const assets=manifest.assets.filter(a=>!a.displayOnly),derivatives=edition==='compact'?JSON.parse(fs.readFileSync(diskFile('assets/hope-portable-photos.json'))):{};
const packed=new Map([...portable.matchAll(/<script id="hopeMedia-(\d+)" type="application\/x-hope-media">([^<]+)<\/script>/g)].map(m=>[Number(m[1]),m[2]]));
assert.equal(packed.size,assets.length);
for(const [i,asset] of assets.entries()){
 const expected=derivatives[asset.url]||asset,uri=packed.get(i),bytes=Buffer.from(uri.split(',')[1],'base64');
 assert.equal(uri.slice(0,uri.indexOf(',')),'data:'+expected.mime+';base64');
 assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),expected.sha256,'embedded image identity: '+asset.url);
 assert.equal(bytes.length,expected.bytes);
 if(privacyExport){
  assert(bytes.equals(fs.readFileSync(diskFile(asset.url))));
  assert(!/<(?:image|script|foreignObject)\b|(?:href\s*=|data:|base64,)/i.test(bytes.toString()),'public placeholders must stay self-contained');
 }
}
assert(portable.includes("window.hopeCampusNavigation?.view('photoB')"),'Block B default preserved offline');
assert.equal(/<div id="hopePortableMediaBank" hidden data-edition="([^"]+)"/.exec(portable)[1],edition);
assert.equal([...portable.matchAll(/hope-media:(\d+)/g)].every(m=>packed.has(Number(m[1]))),true,'every media use resolves to an embedded resource');
if(!privacyExport){
// The registered high-resolution wrapper must survive offline, including both
// untouched originals within the SVG rather than an online image dependency.
const wrapperUrl='assets/media/b-reference-registered-hires.svg',wrapperAsset=manifest.assets.find(a=>a.url===wrapperUrl);
assert(wrapperAsset,'registered B review wrapper is in the active export inventory');assert.equal(wrapperAsset.mime,'image/svg+xml');
const wrapper=fs.readFileSync(diskFile(wrapperUrl));assert.equal(wrapper.length,wrapperAsset.bytes);assert.equal(crypto.createHash('sha256').update(wrapper).digest('hex'),wrapperAsset.sha256);
assert(portable.includes('data:image/svg+xml;base64,'+wrapper.toString('base64')),'registered SVG wrapper exact bytes embedded');
const imageAttrs=[...wrapper.toString().matchAll(/<image\b([^>]*)>/gi)].map(m=>m[1]);
const innerImages=imageAttrs.map(attrs=>attribute(attrs,'href')||attribute(attrs,'xlink:href'));
assert.equal(innerImages.length,2,'registered wrapper retains original background and high-resolution overlay');
const display=JSON.parse(fs.readFileSync(path.join(__dirname,'display-photo-manifest.json'),'utf8'));
for(const [i,key]of ['b','p_0518_0067'].entries()){
 const source=display.photos[key],encoded=innerImages[i];assert(encoded?.startsWith('data:image/jpeg;base64,'),'SVG image is self-contained: '+key);
 const decoded=Buffer.from(encoded.split(',')[1],'base64'),original=fs.readFileSync(diskFile(source.originalSrc));
 assert(decoded.equals(original),'registered wrapper preserves exact original bytes: '+key);
 assert.equal(crypto.createHash('sha256').update(decoded).digest('hex'),source.originalSha256,'registered wrapper preserves source identity: '+key);
}
}
for(const [o,raw]of geometry)assert.equal(o.raw,raw);assert.deepEqual(plain(api.exportObject()).views,before.views,'export never changes saved views');
// Reopen the actual portable resource DOM and exercise the production capture,
// media resolver, calibration serializer and re-export with the network cut.
const bankMatch=/<div id="hopePortableMediaBank"[^>]*>[\s\S]*?<\/div>/.exec(portable);
assert(bankMatch);let attached=true;
const bank={nextSibling:null,getAttribute:key=>key==='data-edition'?edition:null,outerHTML:bankMatch[0],
 parentNode:{removeChild(n){assert.equal(n,bank);attached=false},insertBefore(n){assert.equal(n,bank);attached=true}}};
const trimmed=portable.slice(0,bankMatch.index)+portable.slice(bankMatch.index+bankMatch[0].length);
const localStyles=styleNodesIn(portable);
const localScripts=authoredNodes(portable);
const localDocument={documentElement:{get outerHTML(){assert(!attached,'startup never copies packed media');return trimmed.replace(/^<!doctype html>\s*/i,'')}},
 getElementById(id){if(id==='hopePortableMediaBank')return bank;const m=/^hopeMedia-(\d+)$/.exec(id);if(m)return {textContent:packed.get(+m[1])};return null},
 querySelectorAll(q){return q==='script[src],script[data-hope-src]'?localScripts:q===styleQuery?localStyles:[]}};
const portableCore=html.slice(html.indexOf('const v15PristineHtml='),html.indexOf('let v15LensFov='));
const serializer=api.buildCalibratedHtml.toString();
const edited=plain(saved),personalKitchen=edited.views.find(record=>record.photoKey===publishedKitchen.photoKey);
personalKitchen.notes='Offline re-export check <validated>';
personalKitchen.eye[1]+=.15;
const local={document:localDocument,URL,Blob,Uint8Array,atob,addEventListener(){},v15Store:{exportObject:()=>edited},fetch:()=>{throw Error('offline export attempted a network request')}};
local.window=local;vm.runInNewContext(portableCore+'\n'+serializer+'\nwindow.resolvePhoto=hopeAssetSource;',local);
assert(attached,'the packed bank is restored before the first photo request');
for(const i of privacyExport?assets.keys():[0,31,84,assets.length-1]){
 const resolved=local.resolvePhoto('hope-media:'+i);
 assert(resolved.startsWith('blob:'));assert.equal(resolved,local.resolvePhoto('hope-media:'+i),'reuse decoded photo');
 const unpacked=await require('node:buffer').resolveObjectURL(resolved).arrayBuffer();
 assert(Buffer.from(unpacked).equals(Buffer.from(packed.get(i).split(',')[1],'base64')),'gallery/inspection source decodes accurately');
 URL.revokeObjectURL(resolved);
}
const exportedAgain=await local.hopePortableExport.build();
assert(exportedAgain.includes(bank.outerHTML),'portable export retains exactly the same photo data');
const roundTrip=JSON.parse(exportedAgain.match(/<script[^>]*id="hopePhotoCalibrationData"[^>]*>([\s\S]*?)<\/script>/)[1]);
assert.deepEqual(roundTrip.views,edited.views,'fresh edits and existing 85 angles survive network-free re-export');
assert.equal(exportedAgain.match(publishedScript)?.[0],publishedSource[0],'offline re-export keeps the published angle separate from the personal edit');
assert.equal(authoredNodes(exportedAgain).length,localScripts.length,'embedded optional scripts survive re-export');
fs.writeFileSync(process.env.HOPE_PORTABLE_OUTPUT||path.join(require('node:os').tmpdir(),'hope-portable-qa.html'),portable);
console.log(JSON.stringify({pass:true,edition,previews:Object.keys(derivatives).length,scripts:files.length,queryScriptUrls:files.filter(src=>src.includes('?')).length,stylesheets:styleFiles.length,images:assets.length,onlineDisplayImages:manifest.assets.filter(asset=>asset.displayOnly).length,portableBytes:Buffer.byteLength(portable),savedViews:saved.views.length,fetchCalls:calls,bytesAndOrderPreserved:true,publicPlaceholdersVerified:privacyExport,registeredSvgWrapperEmbedded:!privacyExport,wrapperOriginalImageBytesPreserved:!privacyExport}));
})().catch(e=>{console.error(e.stack);process.exitCode=1});

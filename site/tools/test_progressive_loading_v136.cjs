const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const source=fs.readFileSync('dist/assets/hope-progressive-loading-v136.js','utf8');
function fixture(hash='',search='',sources,paintAvailable=false,styles=[]){
 const nodes=new Map(),listeners={},requests=[],preloads=[],frames=[];let errors=0;
 const node=id=>({id,dataset:{},hidden:false,isConnected:true,attrs:{},setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this.attrs[k]},addEventListener(){},remove(){},click(){this.clicks=(this.clicks||0)+1;},set innerHTML(value){for(const [,id]of value.matchAll(/id="([^"]+)"/g))nodes.set(id,node(id));}});
 nodes.set('main',node('main'));nodes.set('hopeStartupStatus',node('hopeStartupStatus'));
 const entries=(sources||['one.js','two.js','three.js'].map(src=>({'data-hope-src':src}))).map(attrs=>({getAttribute:name=>attrs[name]||null}));
 const document={readyState:'loading',getElementById:id=>nodes.get(id),createElement:tag=>{const n=node('');n.tag=tag;return n},querySelectorAll:query=>query==='script[data-hope-src]'?entries:query==='link[data-hope-style-src]'?styles:[],addEventListener(type,fn){(listeners[type]??=[]).push(fn)},body:{appendChild(n){nodes.set(n.id,n)}},head:{appendChild(n){if(n.tag==='script')requests.push(n);else preloads.push(n);}}};
 const context={window:null,document,location:{hash,search},URLSearchParams,Event:class{constructor(type){this.type=type}},addEventListener(type,fn){(listeners[type]??=[]).push(fn)},dispatchEvent(){},console};if(paintAvailable)context.requestAnimationFrame=fn=>frames.push(fn);context.window=context;vm.runInNewContext(source,context);
 const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
 const click=n=>{listeners.click[0]({target:{closest:()=>n},preventDefault(){},stopImmediatePropagation(){}});};
 const complete=async()=>{let index=0;while(index<requests.length){requests[index++].onload();await flush();}await flush();};
 return {context,nodes,listeners,requests,preloads,flush,click,complete,node,paint:()=>frames.splice(0).forEach(fn=>fn())};
}
(async()=>{
 const f=fixture();assert.equal(f.requests.length,0,'no optional scripts load at startup');assert.equal(f.nodes.get('main').attrs['aria-busy'],'true');f.listeners.DOMContentLoaded[0]();assert.equal(f.nodes.get('hopeStartupStatus').hidden,true);assert.equal(f.requests.length,0,'ordinary opening stays school-only');
 const photos=f.node('photos');photos.dataset.panel='photos';f.click(photos);assert.equal(f.requests.length,1,'only first dependency executes');assert.equal(f.preloads.length,3,'remaining downloads are requested together');f.click(photos);assert.equal(f.requests.length,1,'repeat taps share one load');await f.complete();assert.equal(photos.clicks,1,'only latest pending intent replays');assert.equal(f.context.hopeProgressiveLoading.get().ready,true);assert.deepEqual(f.requests.map(n=>n.src),['one.js','two.js','three.js']);
 const c=fixture(),sim=c.node('sim');sim.dataset.panel='simulations';c.click(sim);c.nodes.get('hopeFeatureDismiss').onclick();await c.complete();assert.equal(sim.clicks,undefined,'cancel never opens a tool after download');
 const e=fixture(),retry=e.node('sim');e.click(retry);e.requests[0].onload();await e.flush();e.requests[1].onerror();await e.flush();assert.equal(e.nodes.get('hopeFeatureRetry').hidden,false);e.nodes.get('hopeFeatureRetry').onclick();await e.flush();assert.equal(e.requests[2].src,'two.js','retry resumes at failed dependency');e.requests[2].onload();await e.flush();e.requests[3].onload();await e.flush();assert.equal(retry.clicks,1,'successful retry opens intended tool once');assert.equal(e.requests.filter(n=>n.src==='one.js').length,1,'successful modules do not execute twice');
 const lesson=fixture('','?lesson=airflow'),calls=[];
 lesson.context.hopeAirflowCO2={open:()=>calls.push('open'),startLesson:({play})=>calls.push(play?'play':'pause')};
 lesson.listeners.DOMContentLoaded[0]();await lesson.complete();
 assert.deepEqual(calls,['open','pause'],'the short lesson URL opens a paused classroom session');
 const other=fixture('#garden');other.listeners.DOMContentLoaded[0]();assert.equal(other.requests.length,0,'unrelated hash does not load tools');
 const shared=fixture('#hope=valid-view');shared.listeners.DOMContentLoaded[0]();assert.equal(shared.requests.length,1,'shared view restores only after tools begin loading');await shared.complete();assert.equal(shared.context.hopeProgressiveLoading.get().ready,true);
 const gallery=fixture('','?photos=1&lang=de');
 let galleryOpens=0;
 gallery.context.hopePhotoReview={openGallery(){galleryOpens++;}};
 gallery.listeners.DOMContentLoaded[0]();await gallery.complete();
 assert.equal(galleryOpens,1,'the gallery link opens the place menu after its assets load');
 const direct=fixture('','?align=b'),actions=[];
 const hint=direct.node('hopeManualPhotoHint');direct.nodes.set(hint.id,hint);
 Object.assign(direct.context,{innerWidth:390,hopePhotoReview:{getKeys:()=>['b'],select(key){actions.push(key);return true;}},
  hopePhotoCompareLayout:{setOrientation(v){actions.push(v);},setEnabled(v){actions.push(v);}}});
 direct.listeners.DOMContentLoaded[0]();assert.equal(direct.requests.length,1);
 assert.deepEqual(actions,[],'direct photo waits for reviewed camera tools');
 direct.requests[0].onerror();await direct.flush();
 direct.nodes.get('hopeFeatureRetry').onclick();await direct.flush();
 let second=1;
 while(second<direct.requests.length){direct.requests[second++].onload();await direct.flush();}
 assert.deepEqual(actions,['b','auto',true]);assert.equal(hint.open,true);
 const alias=fixture('','?align=p_0520_0086'),canonicalSelections=[];
 alias.context.hopePhotoReview={getKeys:()=>['office'],resolveKey:key=>key==='p_0520_0086'?'office':key,select:key=>{canonicalSelections.push(key);return true;}};
 alias.listeners.DOMContentLoaded[0]();await alias.complete();
 assert.deepEqual(canonicalSelections,['office'],'a retired photo link opens its retained gallery view');
 const bad=fixture('','?align=measurement_reference');
 bad.context.hopePhotoReview={getKeys:()=>['b'],select:()=>assert.fail('bad keys cannot be selected')};
 bad.listeners.DOMContentLoaded[0]();assert.equal(bad.requests.length,0);
 const photoCancelled=fixture('','?align=b');
 photoCancelled.context.hopePhotoReview={getKeys:()=>['b'],select:()=>assert.fail('cancelled photo cannot open')};
 photoCancelled.listeners.DOMContentLoaded[0]();photoCancelled.nodes.get('hopeFeatureDismiss').onclick();await photoCancelled.complete();

 // Photo routes and rendering quality load independent script groups. The
 // optional logical URLs also identify embedded files when the network is absent.
 const sources=[
  {'data-hope-src':'photo.js','data-hope-group':'photos'},
  {'data-hope-src':'simulation.js'},
  ...['material','canopy','optics'].map(name=>({'data-hope-src':name+'.js','data-hope-quality':'full','data-hope-offline-src':'data:text/javascript,'+name}))
 ];
 const expansion=fixture('','',sources);
 let expansionOpens=0;
 expansion.context.hopeSupportSchool={openExpansion(){expansionOpens++;}};
 expansion.listeners.DOMContentLoaded[0]();
 expansion.context.hopeProgressiveLoading.openExpansion();
 expansion.nodes.get('hopeFeatureDismiss').onclick();
 await expansion.complete();
 assert.equal(expansionOpens,0,'Cancel prevents a delayed support handoff');
 expansion.context.hopeProgressiveLoading.openExpansion(()=>false);
 await expansion.flush();
 assert.equal(expansionOpens,0,'Leaving the support tour stop prevents a stale handoff');
 expansion.context.hopeProgressiveLoading.openExpansion(()=>true);
 await expansion.flush();
 assert.equal(expansionOpens,1);
 assert.deepEqual(expansion.requests.map(r=>r.src),['simulation.js']);
 const shortcuts=fixture('','',sources,true),handoffs=[];
 shortcuts.context.HopeRainUI={openTourExample(){
  handoffs.push('rain-example');
  return ()=>handoffs.push('restore-rain-example');
 }};
 shortcuts.context.hopeAirflowCO2={
  open:()=>handoffs.push('airflow'),
  startLesson(opts){handoffs.push(['lesson',JSON.stringify(opts)]);return true}
 };
 const openSimulation=shortcuts.context.hopeProgressiveLoading.openSimulation;
 openSimulation('rain',()=>handoffs.push('left-tour'));
 assert.deepEqual(handoffs,[],'the tour remains visible while simulation tools load');
 shortcuts.nodes.get('hopeFeatureDismiss').onclick();
 await shortcuts.complete();
 assert.deepEqual(handoffs,[],'Cancel keeps the tour and does not open Rainwater');
 openSimulation('airflow',()=>false);
 await shortcuts.flush();
 assert.deepEqual(handoffs,[],'a stale shortcut does not open the simulation');
 let closeRain;
 openSimulation('rain',close=>{closeRain=close;handoffs.push('left-tour');});
 await shortcuts.flush();
 assert.deepEqual(handoffs,['left-tour','rain-example']);
 closeRain();
 assert.equal(handoffs.at(-1),'restore-rain-example');
 openSimulation('airflow',()=>handoffs.push('left-tour'));
 await shortcuts.flush();
 assert.deepEqual(handoffs.slice(-3),['left-tour','airflow',['lesson','{"play":false,"room":2,"view":"desk"}']]);
 const sunPanel=shortcuts.node('hopeSunPanel');
 sunPanel.hidden=true;shortcuts.nodes.set(sunPanel.id,sunPanel);
 const sunlight={date:'2026-11-28',minutes:785};
 const prior={date:'2026-11-26',minutes:620};
 const solarCalls=[];
 shortcuts.context.hopeSunSimulation={
  get:()=>prior,open:()=>{sunPanel.hidden=false},close:()=>{sunPanel.hidden=true},
  set:opts=>solarCalls.push(JSON.parse(JSON.stringify(opts)))
 };
 shortcuts.context.hopeSimulationView={focusTarget:(target,opts)=>solarCalls.push([target,JSON.parse(JSON.stringify(opts))])};
 let closeSun;
 openSimulation('sun',close=>{closeSun=close;return {sunlight};});
 await shortcuts.flush();
 assert.deepEqual(solarCalls,[{enabled:true,...sunlight}]);
 shortcuts.paint();shortcuts.paint();
 assert.deepEqual(solarCalls.at(-1),['new',{panelId:'hopeSunPanel',sunVeranda:true,animate:true,transitionRate:2.2}]);
 closeSun();
 assert(sunPanel.hidden);
 assert.deepEqual(solarCalls.at(-1),{enabled:false,...prior});
 shortcuts.context.hopeAirflowCO2.startLesson=()=>false;
 let failed=0;
 openSimulation('airflow',()=>true,()=>{failed++});
 await shortcuts.flush();
 assert.equal(failed,1,'a failed walkthrough lesson signals the tour to resume');
 let returned=0,prevented=false;
 shortcuts.context.hopeSchoolTour={get:()=>({simulation:'rain'}),returnToTour(){returned++}};
 shortcuts.listeners.keydown[0]({key:'Escape',preventDefault(){prevented=true},stopImmediatePropagation(){}});
 assert(prevented&&returned===1,'Escape returns from the guided simulation before native handlers');
 const lightPanel=shortcuts.node('hopeLightPanel'),lightButton=shortcuts.node('hopeLightButton');
 lightPanel.hidden=true;
 lightPanel.querySelector=()=>({focus:()=>handoffs.push('light-focus')});
 lightButton.click=()=>{lightPanel.hidden=false;handoffs.push('lighting');};
 shortcuts.nodes.set(lightPanel.id,lightPanel);
 shortcuts.nodes.set(lightButton.id,lightButton);
 shortcuts.context.hopeSimulationToolbar={close:()=>{lightPanel.hidden=true;handoffs.push('close-lighting');}};
 shortcuts.context.hopeEvacuation={open:()=>handoffs.push('evacuation'),close:()=>handoffs.push('close-evacuation')};
 shortcuts.context.hopeConstructionControls={open:()=>handoffs.push('construction'),close:()=>handoffs.push('close-construction')};
 for(const kind of ['evacuation','construction','lighting']){
  handoffs.length=0;
  let close;
  openSimulation(kind,callback=>{close=callback;handoffs.push('left-tour');return true;});
  await shortcuts.flush();
  close();
  assert.deepEqual(handoffs,kind==='lighting' ? ['left-tour',kind,'light-focus','close-'+kind] : ['left-tour',kind,'close-'+kind]);
 }
 assert.equal(lightPanel.hidden,true,'the tour return closes the lighting controls');
 assert.deepEqual(shortcuts.requests.map(r=>r.src),['simulation.js']);
 const grouped=fixture('','',sources),quality=grouped.context.hopeLoadQualityAssets;
 grouped.context.hopeRenderStats={quality:'low'};grouped.listeners.DOMContentLoaded[0]();
 assert.equal(grouped.requests.length,0);
 const button=grouped.node('photos');button.dataset.panel='photos';grouped.click(button);
 assert.deepEqual(grouped.requests.map(r=>r.src),['photo.js']);await grouped.complete();
 assert.equal(button.clicks,1);assert.equal(grouped.context.hopeProgressiveLoading.get().ready,false);
 const loading=quality('high');await grouped.flush();assert.equal(grouped.requests[1].src,'data:text/javascript,material');
 await quality('low');grouped.requests[1].onload();await loading;assert.equal(grouped.requests.length,2,'Fast stops executing the remaining high-quality scripts');
 const resume=quality('high');await grouped.flush();assert.equal(grouped.requests[2].src,'data:text/javascript,canopy');
 grouped.requests[2].onerror();await assert.rejects(resume);
 const again=quality('high');await grouped.flush();grouped.requests[3].onload();await grouped.flush();
 assert.equal(grouped.requests[4].src,'data:text/javascript,optics');grouped.requests[4].onload();await again;
 await quality('low');await quality('high');assert.equal(grouped.requests.length,5,'successful high-quality modules run once');
 assert.equal(grouped.preloads.some(r=>r.href.startsWith('data:')),false,'embedded details never need network preloads');
 const simButton=grouped.node('sim');simButton.dataset.panel='simulations';grouped.click(simButton);
 await grouped.flush();assert.equal(grouped.requests[5].src,'simulation.js');grouped.requests[5].onload();await grouped.flush();
 assert.equal(simButton.clicks,1);assert.equal(grouped.context.hopeProgressiveLoading.get().ready,true);
 const phone=fixture('','?simulations=1',[...sources,{'data-hope-src':'share.js','data-hope-group':'extras'}]);
 let hubOpens=0;phone.context.hopeSunSimulation={open(){hubOpens++;}};
 phone.listeners.DOMContentLoaded[0]();await phone.complete();
 assert.deepEqual(phone.requests.map(r=>r.src),['simulation.js']);assert.equal(hubOpens,1);
 const share=phone.node('hopeSimpleShare');phone.click(share);await phone.complete();
 assert.deepEqual(phone.requests.map(r=>r.src),['simulation.js','photo.js','share.js']);assert.equal(share.clicks,1);
 const css={dataset:{hopeStyleSrc:'simulation.css',hopeStyleGroup:'simulations'}};
 const backupCss={dataset:{hopeStyleSrc:'backup.css',hopeStyleGroup:'tools'}};
 const styled=fixture('','',sources,false,[css,backupCss]);
 styled.listeners.DOMContentLoaded[0]();
 assert.equal(css.href,undefined,'the ordinary start does not request simulation styles');
 const styledButton=styled.node('sim');styledButton.dataset.panel='simulations';styled.click(styledButton);
 await styled.complete();
 assert.equal(css.href,'simulation.css');assert.equal(backupCss.href,undefined);
 assert.equal(styledButton.clicks,undefined,'the simulation waits until its styles are available');
 css.sheet={};css.onload();await styled.flush();assert.equal(styledButton.clicks,1);
 const remembered=fixture('','',sources);remembered.context.hopeRenderStats={quality:'high'};remembered.listeners.DOMContentLoaded[0]();await remembered.flush();
 assert.deepEqual(remembered.requests.map(r=>r.src),['data:text/javascript,material'],'remembered Full still runs when a paint callback is unavailable');

 const scenerySource={'data-hope-src':'sky.js','data-hope-group':'scenery'};
 const firstPaint=fixture('','',[...sources,scenerySource],true);
 firstPaint.context.hopeRenderStats={quality:'high'};
 firstPaint.listeners.DOMContentLoaded[0]();
 assert.equal(firstPaint.nodes.get('hopeStartupStatus').hidden,true,'the basic model is available immediately');
 firstPaint.paint();await firstPaint.flush();
 assert.equal(firstPaint.requests.length,0,'photo sky and high-quality detail stay off the first paint');
 firstPaint.paint();await firstPaint.flush();
 assert.deepEqual(firstPaint.requests.map(r=>r.src),['sky.js','data:text/javascript,material']);
 const fastStart=fixture('','',[...sources,scenerySource],true),idle=[];
 let savedQuality='high',refreshes=0;
 fastStart.context.hopeRenderStats={quality:'low',starting:true};
 fastStart.context.hopeAdaptiveQuality={get:()=>({quality:savedQuality})};
 fastStart.context.hopeCampusNavigation={refresh:()=>refreshes++};
 fastStart.context.requestIdleCallback=cb=>idle.push(cb);
 fastStart.listeners.DOMContentLoaded[0]();fastStart.paint();fastStart.paint();await fastStart.flush();
 assert.deepEqual(fastStart.requests.map(r=>r.src),['sky.js'],'saved Full leaves the first frame in Fast');
 assert.equal(fastStart.context.hopeRenderStats.starting,true);
 assert.equal(idle.length,1);
 idle[0]();await fastStart.flush();
 assert.equal(fastStart.context.hopeRenderStats.starting,false);
 assert.deepEqual(fastStart.requests.map(r=>r.src),['sky.js','data:text/javascript,material'],'remembered Full resumes after paint');
 assert.equal(refreshes,1,'startup requests the first visible model frame');
 const selectedFast=fixture('','',sources,true),selectedIdle=[];
 selectedFast.context.hopeRenderStats={quality:'low',starting:true};
 selectedFast.context.hopeAdaptiveQuality=fastStart.context.hopeAdaptiveQuality;
 selectedFast.context.hopeCampusNavigation=fastStart.context.hopeCampusNavigation;
 selectedFast.context.requestIdleCallback=cb=>selectedIdle.push(cb);
 selectedFast.listeners.DOMContentLoaded[0]();selectedFast.paint();selectedFast.paint();
 savedQuality='low';selectedIdle[0]();await selectedFast.flush();
 assert.equal(selectedFast.requests.length,0,'an explicit switch to Fast still wins during startup');
 assert.equal(refreshes,3,'Fast draws the opening and refreshes once its ground finish is ready');
 const photoDuringStartup=fixture('','',[...sources,scenerySource],true);
 const authoredPhoto=photoDuringStartup.node('photos');
 authoredPhoto.dataset.panel='photos';
 photoDuringStartup.listeners.DOMContentLoaded[0]();
 photoDuringStartup.click(authoredPhoto);await photoDuringStartup.complete();
 assert.deepEqual(photoDuringStartup.requests.map(r=>r.src),['photo.js'],'photos can open before background scenery is requested');

 const html=fs.readFileSync('dist/index.html','utf8');
 const attributes=tag=>Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([,key,value])=>[key,value]));
 const authoredLazy=[...html.matchAll(/<script type="application\/x-hope-lazy"[^>]*>/g)].map(([tag])=>attributes(tag));
 const lazy=authoredLazy.map(attrs=>attrs['data-hope-src']);
 const independentlyLoaded=attrs=>['immersive','scenery','language','language-es','language-fr'].includes(attrs['data-hope-group'])||attrs['data-hope-quality']==='full';
 const toolDependencies=authoredLazy.filter(attrs=>!independentlyLoaded(attrs));
 assert.equal(lazy.length,new Set(lazy).size);assert(!lazy.some(s=>s.includes('simulation-sessions')),'TC session coordinator remains eager');
 assert.match(toolDependencies.at(-1)['data-hope-src'],/^assets\/hope-share-view-v\d+\.js(?:\?.+)?$/,'share restores after all APIs in its dependency group');
 assert(html.includes("script[src],script[data-hope-src]"),'portable export includes lazy sources');assert(html.includes('data-hope-offline-src'),'portable exports retain embedded lazy source bytes');
 for(const src of lazy)assert(fs.existsSync('dist/'+src.split('?')[0]));
 // Exercise the actual index groups. Immersive scripts and styles stay dormant
 // during ordinary tools/simulations and load together only when requested.
 const authoredStyles=[...html.matchAll(/^[\t ]*<link\b[^>]*data-hope-style-src="[^"]+"[^>]*>/gm)].map(([tag])=>attributes(tag));
 assert(authoredLazy.some(attrs=>attrs['data-hope-group']==='immersive'),'the real page declares its immersive group');
 assert(authoredStyles.some(attrs=>attrs['data-hope-style-group']==='immersive'),'the immersive group includes its own styles');
 for(const scope of ['tools','simulations','immersive']){
  const links=authoredStyles.map(attrs=>({dataset:{hopeStyleSrc:attrs['data-hope-style-src'],hopeStyleGroup:attrs['data-hope-style-group']}}));
  const actual=fixture('','',authoredLazy,false,links);
  const loading=actual.context.hopeProgressiveLoading.ensure('Testing '+scope,scope);
  await actual.complete();
  const expectedScripts=(scope==='immersive'?authoredLazy.filter(attrs=>attrs['data-hope-group']==='immersive'):toolDependencies.filter(attrs=>scope==='tools'||!['photos','extras'].includes(attrs['data-hope-group']))).map(attrs=>attrs['data-hope-src']);
  assert.deepEqual(actual.requests.map(request=>request.src),expectedScripts,scope+' loads only its ordered script dependencies');
  const expectedStyles=authoredStyles.filter(attrs=>scope==='tools'?attrs['data-hope-style-group']!=='immersive':attrs['data-hope-style-group']===scope).map(attrs=>attrs['data-hope-style-src']);
  assert.deepEqual(links.filter(link=>link.href).map(link=>link.href),expectedStyles,scope+' activates only its stylesheet group');
  for(const link of links)if(link.href){link.sheet={};link.onload();}
  await loading;
 }
 // Execute the actual exporter, including query-versioned styles, lazy sources,
 // duplicate runtime tags, and assets absent from the original HTML snapshot.
 const exportSource=html.slice(html.indexOf('async function hopeBundlePortableScripts(html){'),html.indexOf('async function hopeBuildPortableHtml('));
 const scriptAssets=['assets/hope-base.js?rev=136','assets/hope-optional.js','assets/hope-share.js?rev=136'];
 const cssAssets=['assets/hope-viewer.css?rev=136','assets/hope-extra.css?rev=136'];
 const bodies=new Map([...scriptAssets.map((src,i)=>[src,'order.push('+i+');']),...cssAssets.map((src,i)=>[src,'.style'+i+'{color:green}'])]);
 const attr=attrs=>({getAttribute:name=>attrs[name]||null});
 const scriptNodes=[attr({src:scriptAssets[0]}),attr({'data-hope-src':scriptAssets[1],'data-hope-quality':'full'}),attr({src:scriptAssets[2]}),attr({src:scriptAssets[1]})];
 const styleNodes=cssAssets.map(href=>attr({href}));const fetched=[];
 const exportContext={URL,Uint8Array,Map,Set,btoa:text=>Buffer.from(text,'binary').toString('base64'),document:{baseURI:'https://campus.test/',querySelectorAll:selector=>selector==='script[src],script[data-hope-src]'?scriptNodes:selector==='link[rel="stylesheet"],link[data-hope-style-src]'?styleNodes:[]},fetch:async(url,options)=>{const key=url.pathname.slice(1)+url.search;assert.equal(options.credentials,'same-origin');assert(bodies.has(key),'only authored assets are fetched');fetched.push(key);const bytes=new TextEncoder().encode(bodies.get(key));return {ok:true,arrayBuffer:async()=>bytes.buffer};}};
 vm.runInNewContext(exportSource+'\nglobalThis.bundle=hopeBundlePortableScripts;',exportContext);
 const snapshot='<html><head><link rel="preload" as="script" href="'+scriptAssets[0]+'" data-hope-boot-preload="true"><link rel="stylesheet" href="'+cssAssets[0]+'"></head><body><script src="'+scriptAssets[0]+'"></script><script type="application/x-hope-lazy" data-hope-src="'+scriptAssets[1]+'"></script></body></html>';
 const portable=await exportContext.bundle(snapshot);
 assert(!/<script\b[^>]*\ssrc="assets\//.test(portable),'there are no hosted script requests');
 assert(!portable.includes('data-hope-boot-preload'),'portable files do not fetch the hosted startup script twice');
 const decode=encoded=>Buffer.from(encoded,'base64').toString();
 const execution={order:[]};
 for(const [,encoded]of portable.matchAll(/<script\b[^>]*\ssrc="data:text\/javascript;charset=utf-8;base64,([^"]+)"/g))vm.runInNewContext(decode(encoded),execution);
 assert.deepEqual(execution.order,[0,2],'optional scripts stay dormant on startup');
 const lazyTag=portable.match(/<script\b[^>]*\sdata-hope-offline-src="data:text\/javascript;charset=utf-8;base64,([^"]+)"[^>]*>/);
 assert(lazyTag[0].includes('data-hope-src="'+scriptAssets[1]+'"'));assert(lazyTag[0].includes('data-hope-quality="full"'));
 vm.runInNewContext(decode(lazyTag[1]),execution);assert.deepEqual(execution.order,[0,2,1],'Full uses its embedded bytes');
 const styles=[...portable.matchAll(/href="data:text\/css;charset=utf-8;base64,([^"]+)"/g)].map(m=>Buffer.from(m[1],'base64').toString());
 assert.deepEqual(styles,cssAssets.map(src=>bodies.get(src)),'query-versioned CSS is preserved, including a missing snapshot link');
 assert.deepEqual(fetched,[...scriptAssets,...cssAssets],'each authored script is fetched once despite its runtime duplicate');
 console.log('Progressive loading: startup, ordered dependencies, repeated taps, cancellation, retry, shared views, and executed offline bundler coverage passed.');
})().catch(e=>{console.error(e);process.exitCode=1});

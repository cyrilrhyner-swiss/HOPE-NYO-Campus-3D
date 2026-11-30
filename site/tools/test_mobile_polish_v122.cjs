// Extend the real-module fixture with the phone inspection lifecycle and Views menu.
const fs=require('node:fs'),path=require('node:path');
let test=fs.readFileSync(path.join(__dirname,'test_mobile_navigation_dom_v121.cjs'),'utf8');
const anchor="new Function('require','__dirname',fixture)(require,__dirname);";
if(!test.includes(anchor))throw Error('Mobile DOM fixture entry changed');
test=test.replace(anchor,`fixture=fixture.replace('const context={window,document,', 'fixtureState.viewListeners={};window.addEventListener=(type,fn)=>(fixtureState.viewListeners[type]||=[]).push(fn);window.dispatchEvent=event=>{for(const fn of fixtureState.viewListeners[event.type]||[])fn(event)};const context={window,document,');fixture+=\`
show('hopeEvacPanel');assert(document.body.classList.contains('simInspectActive'),'a real simulation enables the inspection stage');
const evacToggle=el('hopeEvacPanel').querySelector('.simMobileToggle');assert.equal(evacToggle.textContent,'Controls');assert.equal(evacToggle.getAttribute('aria-label'),'Show Evacuation controls');evacToggle.click();assert.equal(evacToggle.textContent,'Less');assert.equal(evacToggle.getAttribute('aria-label'),'Hide Evacuation controls');evacToggle.click();assert.equal(evacToggle.textContent,'Controls');
const dock=el('hopeSimSceneCaption'),views=dock.querySelector('select'),toolsOption=views.querySelector('[value="tools"]'),cameraCount=fixtureState.cameraCalls.length;
assert.equal(toolsOption.textContent,'Show model tools');
views.value='tools';views.dispatchEvent({type:'change',target:views,bubbles:true});flush();
assert(document.body.classList.contains('simModelToolsVisible'));assert.equal(toolsOption.textContent,'Hide model tools');assert.equal(views.value,'');assert.equal(fixtureState.cameraCalls.length,cameraCount,'opening Tools never moves the camera');
views.value='tools';views.dispatchEvent({type:'change',target:views,bubbles:true});flush();assert(!document.body.classList.contains('simModelToolsVisible'));assert.equal(toolsOption.textContent,'Show model tools');
for(const type of ['keydown','keyup']){let stopped=false;for(const fn of dock.listeners[type]||[])fn({type,key:'w',target:views,stopPropagation(){stopped=true}});assert(stopped,'camera controls keep '+type+' inside their native control');}
fixtureState.cameraMode='pan';window.dispatchEvent({type:'hope-simulation-view-change'});assert.equal(dock.querySelector('[data-sim-view-mode="pan"]').getAttribute('aria-pressed'),'true');fixtureState.cameraMode='orbit';window.dispatchEvent({type:'hope-simulation-view-change'});assert.equal(dock.querySelector('[data-sim-view-mode="orbit"]').getAttribute('aria-pressed'),'true');assert.equal(dock.querySelector('[data-sim-view-mode="pan"]').getAttribute('aria-pressed'),'false');assert.equal(fixtureState.cameraCalls.length,cameraCount,'a View selected event updates the dock without changing camera or simulation state');
el('hopeEvacPanel').querySelector('.simMobileMinimize').click();flush();assert(document.body.classList.contains('simInspectActive'));assert(document.body.classList.contains('simSheetMinimized'));el('hopeEvacPanel').querySelector('.simMinimizedReturn').click();flush();assert(!document.body.classList.contains('simSheetMinimized'));assert(document.body.classList.contains('simInspectActive'));
for(const p of document.body.querySelectorAll('.hopeSimPanel'))p.hidden=p.id!=='hopeSunPanel';flush();assert(!document.body.classList.contains('simInspectActive'),'the chooser restores its normal navigation and launcher');
el('hopeSolarControls').open=true;flush();assert(document.body.classList.contains('simInspectActive'),'Sun and shadow gets the same clean inspection stage');assert.equal(dock.querySelector('strong').textContent,'Sun & shadow');
const solarHeaderNav=el('hopeSunPanel').querySelector('.simSolarNavigation'),solarBack=el('hopeSunPanel').querySelector('.simSolarBack');assert(solarHeaderNav.contains(solarBack));assert(solarHeaderNav.contains(el('hopeSunPanel').querySelector('.simMobileToggle')));assert(solarHeaderNav.contains(el('hopeSunPanel').querySelector('.simMobileMinimize')),'Sun header controls share one navigation row');assert.equal(solarBack.dataset.compactLabel,'← Sims');assert.equal(solarBack.getAttribute('aria-label'),'All simulations');
el('hopeSunPanel').querySelector('.simSolarBack').click();flush();assert(!document.body.classList.contains('simInspectActive'),'return from Sun restores the chooser');
for(const p of document.body.querySelectorAll('.hopeSimPanel'))p.hidden=true;flush();assert(!document.body.classList.contains('simExperienceOpen'));assert(!document.body.classList.contains('simInspectActive'));assert(dock.hidden);
const polishCss=fs.readFileSync(path.join(__dirname,'../dist/assets/hope-simulation-experience-mobile-v118.css'),'utf8');
assert(polishCss.includes('body.simInspectActive #hopeSimulationTools{display:none!important}'));
assert(polishCss.includes('body.simInspectActive:not(.simModelToolsVisible) #main .v8-stage{display:none!important}'));
assert(polishCss.includes('#hopeSimSceneCaption .simViewControls small,#hopeSimSceneCaption .simModelToolsButton{display:none}'),'phone camera controls have one visual row');
assert(polishCss.includes('--hope-sim-sheet-width:clamp(280px,44vw,320px)'));
assert(polishCss.includes('calc(100vw - var(--hope-sim-sheet-width) - 32px)'),'short landscape reserves the sheet footprint');
assert(polishCss.includes('body.simInspectActive.simSheetMinimized #hopeSimSceneCaption'),'minimizing reclaims the full scene width');
assert(polishCss.includes('.hopeSimPanel .simNavigation{flex-wrap:nowrap!important;'),'phone header controls cannot wrap');assert(polishCss.includes('content:attr(data-compact-label)'),'compact back label preserves full desktop text and accessible name');
console.log('PASS: v122 real mobile Views/Tools forwarding, keyboard boundary, inspection/chooser/Sun/minimized lifecycle, retained camera and compact layout contracts. Browser pixel review remains separate.');
\`;`+anchor);
new Function('require','__dirname',test)(require,__dirname);

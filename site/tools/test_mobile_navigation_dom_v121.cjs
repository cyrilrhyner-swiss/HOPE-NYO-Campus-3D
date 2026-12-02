// Extend the existing real-module DOM fixture with the camera dock and sheet lifecycle.
const fs=require('node:fs'),path=require('node:path');
let fixture=fs.readFileSync(path.join(__dirname,'test_mobile_experience_dom_v119.cjs'),'utf8');
fixture=fixture.replace('const context={window,document,',`fixtureState.cameraCalls=[];fixtureState.cameraMode='orbit';
window.hopeSimulationView={get:()=>({mode:fixtureState.cameraMode}),setMode(mode){fixtureState.cameraMode=mode;fixtureState.cameraCalls.push(['mode',mode])},zoom(direction){fixtureState.cameraCalls.push(['zoom',direction])},setPreset(key){fixtureState.cameraMode='orbit';fixtureState.cameraCalls.push(['preset',key])}};
const context={window,document,`);
fixture+=`
show('hopeEvacPanel');const panel=el('hopeEvacPanel'),caption=el('hopeSimSceneCaption');
const initialProgress=panel.querySelector('.simAssemblyDetail').textContent;
panel.querySelector('.simMobileMinimize').click();flush();assert(panel.classList.contains('simMobileMinimized'));assert(document.body.classList.contains('simSheetMinimized'));
assert.equal(panel.querySelector('.simMinimizedReturn').textContent,'Show controls · Evacuation');
panel.querySelector('.simMinimizedReturn').click();flush();assert(!panel.classList.contains('simMobileMinimized'));assert(panel.classList.contains('simMobileCollapsed'),'restoring retains compact controls state');assert.equal(panel.querySelector('.simAssemblyDetail').textContent,initialProgress,'minimize does not reset progress');
panel.querySelector('.simMobileToggle').click();assert(!panel.classList.contains('simMobileCollapsed'));panel.querySelector('.simMobileMinimize').click();panel.querySelector('.simMinimizedReturn').click();assert(!panel.classList.contains('simMobileCollapsed'),'expanded state also survives minimize');
caption.querySelector('[data-sim-view-mode="pan"]').click();assert.equal(fixtureState.cameraMode,'pan');assert.equal(caption.querySelector('[data-sim-view-mode="pan"]').getAttribute('aria-pressed'),'true');assert.equal(caption.querySelector('[data-sim-view-mode="orbit"]').getAttribute('aria-pressed'),'false');
caption.querySelector('[data-sim-zoom="1"]').click();const fit=caption.querySelector('select');fit.value='assembly';fit.dispatchEvent({type:'change',target:fit,bubbles:true});assert.equal(fit.value,'');assert.deepEqual(fixtureState.cameraCalls,[['mode','pan'],['zoom',1],['preset','assembly']]);assert.equal(caption.querySelector('[data-sim-view-mode="orbit"]').getAttribute('aria-pressed'),'true');
panel.querySelector('.simMobileMinimize').click();show('hopeLivingPanel');assert(!panel.classList.contains('simMobileMinimized'),'switching simulation clears old minimized sheet');assert(!document.body.classList.contains('simSheetMinimized'));assert.equal(document.body.querySelectorAll('#hopeSimSceneCaption').length,1,'init remains idempotent');
console.log('PASS: real mobile module camera action forwarding, mode state/hints, minimize/return preserving expanded state and progress, simulation switching and settled observers. DOM fixture; no pixel/GPU claim.');
`;
new Function('require','__dirname',fixture)(require,__dirname);

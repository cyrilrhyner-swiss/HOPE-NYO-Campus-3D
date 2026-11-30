'use strict';
// Real mobile module + existing source-control/MutationObserver fixture.
// This verifies state forwarding and disabled behavior, not pixel layout.
const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const file=path.join(__dirname,'test_mobile_minimized_playback_v126.cjs');
let source=fs.readFileSync(file,'utf8');
const anchor="show('hopeAirPanel');const airQuick=";
if(source.split(anchor).length!==2)throw Error('Playback fixture insertion point changed');
source=source.replace(anchor,`
for(const [id,sourceId,key,title]of [
 ['hopeEvacPanel','hopeEvacPlay','evac','Evacuation'],
 ['hopeConstructionPanel','hopeConstructionPlay','construction','Construction'],
 ['hopeLivingPanel','hopeLivingPlay','living','Living school']
]){
 show(id);const panel=el(id),native=el(sourceId),button=panel.querySelector('.simMinimizedPlayback');
 panel.querySelector('.simMobileMinimize').click();flush();
 for(const label of ['Replay','Resume']){
  native.textContent=label;flush();assert.equal(button.textContent,label);assert.equal(button.getAttribute('aria-label'),label+' '+title);assert.equal(button.getAttribute('aria-pressed'),'false');assert(!button.disabled);
  const before=fixtureState.playbackClicks[key];button.click();flush();assert.equal(fixtureState.playbackClicks[key],before+1,'one native '+label+' action for '+title);assert.equal(button.textContent,'Pause');assert.equal(button.getAttribute('aria-pressed'),'true');
 }
 panel.querySelector('.simMinimizedReturn').click();flush();
}
{
 show('hopeEvacPanel');const panel=el('hopeEvacPanel'),native=el('hopeEvacPlay'),button=panel.querySelector('.simMinimizedPlayback');
 panel.querySelector('.simMobileMinimize').click();flush();
 native.textContent='Preparing…';native.disabled=true;native.setAttribute('disabled','');flush();
 assert.equal(button.textContent,'Preparing…');assert.equal(button.getAttribute('aria-label'),'Preparing… Evacuation');assert.equal(button.getAttribute('aria-pressed'),'false');assert(button.disabled,'preparation is disabled in the minimized control');
 const before=fixtureState.playbackClicks.evac;button.click();flush();assert.equal(fixtureState.playbackClicks.evac,before,'preparation cannot be bypassed through minimized playback');
 native.textContent='Play';native.disabled=false;native.removeAttribute('disabled');flush();assert.equal(button.textContent,'Play');assert(!button.disabled,'finished preparation re-enables minimized playback');
 button.click();flush();assert.equal(fixtureState.playbackClicks.evac,before+1,'ready playback forwards exactly once');assert.equal(button.textContent,'Pause');
 panel.querySelector('.simMinimizedReturn').click();flush();assert.equal(fixtureState.playbackClicks.evac,before+1,'restoring full controls does not alter playback');
}
show('hopeAirPanel');const airQuick=`);
new Function('require','__dirname',source)(createRequire(file),__dirname);
console.log('PASS v129: Living School/Evacuation/Construction Resume and Replay mirror and forward once; evacuation preparation stays disabled until ready.');

'use strict';
const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const file=path.join(__dirname,'test_mobile_minimized_playback_v126.cjs');
let source=fs.readFileSync(file,'utf8');
const anchor="show('hopeAirPanel');const airQuick=";
if(!source.includes(anchor))throw Error('Playback fixture changed');
source=source.replace(anchor,`
for(const [id,sourceId,key]of [['hopeEvacPanel','hopeEvacPlay','evac'],['hopeConstructionPanel','hopeConstructionPlay','construction']]){
 show(id);const panel=el(id),source=el(sourceId),button=panel.querySelector('.simMinimizedPlayback');
 panel.querySelector('.simMobileMinimize').click();
 for(const label of ['Replay','Resume']){source.textContent=label;flush();assert.equal(button.textContent,label);assert.equal(button.getAttribute('aria-label'),label+' '+(key==='evac'?'Evacuation':'Construction'));const before=fixtureState.playbackClicks[key];button.click();flush();assert.equal(fixtureState.playbackClicks[key],before+1);assert.equal(button.textContent,'Pause');}
}
show('hopeAirPanel');const airQuick=`);
new Function('require','__dirname',source)(createRequire(file),__dirname);
console.log('PASS v127: minimized Replay and Resume mirror the original controller and forward exactly once.');

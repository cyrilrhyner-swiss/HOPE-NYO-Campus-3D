'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process');
const harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict')")[0],work=fs.mkdtempSync(path.join(os.tmpdir(),'hope-rain-days-ui-')),target=path.join(work,'index.html');
try{
 fs.copyFileSync(process.argv[2]||path.join(__dirname,'../dist/index.html'),target);cp.execFileSync(process.execPath,[path.join(__dirname,'install-rain-days-v121.cjs'),target]);
 new Function('require','__dirname','process',harness+String.raw`
const assert=require('node:assert/strict'),panel=ids.get('hopeRainPanel'),model=context.HopeRainModel,ui=context.HopeRainUI,plain=x=>JSON.parse(JSON.stringify(x));
const input=(dataset,value)=>{for(const fn of panel.listeners.input||[])fn({target:{dataset,value:String(value)}});};
const click=dataset=>{const button={dataset};for(const fn of panel.listeners.click||[])fn({target:{closest:()=>button}});};
assert.equal((panel.innerHTML.match(/data-rain-demand=/g)||[]).length,3,'one daily demand control per tank');assert.equal((panel.innerHTML.match(/data-rain-day=/g)||[]).length,7,'one rainfall control per day');
input({rainDemand:'RT01'},120);input({rainDemand:'RT02'},40);assert.equal(ui.getSettings().storage.dailyUse,160);assert.equal(Number(query('[data-rain-storage="dailyUse"]')[0].value),160,'legacy total control immediately follows separate demands');assert.equal(ui.getSettings().storage.dailyByTank.RT03,0);
input({rainStorage:'dailyUse'},300);assert.deepEqual(plain(model.getStorage().dailyByTank),{RT01:100,RT02:100,RT03:100});for(const el of query('[data-rain-demand]').filter(e=>['RT01','RT02','RT03'].includes(e.dataset.rainDemand)))assert.equal(Number(el.value),100,'separate controls follow legacy total on input');
input({rainDay:'0'},35);assert.equal(model.getStorage().rainDays[0],35);assert.match(query('[data-rain-week-summary]')[0].textContent,/7-day scenario/);assert.match(query('[data-rain-week-results]')[0].innerHTML,/Shortfall/);
const amount=ui.getSettings().amount;click({rainDaysPreset:'rain-dry'});assert.deepEqual(plain(model.getStorage().rainDays),[20,0,0,0,0,0,0]);assert.equal(ui.getSettings().amount,amount,'forecast preset does not start or change physical storm');assert.equal(ids.get('hopeRainStorage').open,true);click({rainDaysPreset:'dry'});assert.deepEqual(plain(model.getStorage().rainDays),[0,0,0,0,0,0,0]);
const restored={dailyUse:777,dailyByTank:{RT01:17,RT02:23,RT03:31},rainDays:[1,2,3,4,5,6,7],initial:{RT01:12,RT02:34,RT03:56}};ui.applySettings({storage:restored});assert.equal(ui.getSettings().storage.dailyUse,71,'per-tank settings override redundant legacy total on restore');assert.deepEqual(plain(ui.getSettings().storage.rainDays),[1,2,3,4,5,6,7]);
click({act:'storage-defaults'});assert.deepEqual(plain(model.getStorage().dailyByTank),{RT01:0,RT02:0,RT03:0});assert.deepEqual(plain(model.getStorage().rainDays),[0,0,0,0,0,0,0]);
console.log('PASS actual rain UI tank-demand inputs, synchronized legacy total, weather controls/presets, forecast-only action, settings restore and defaults.');
`)(require,__dirname,{...process,argv:[process.execPath,__filename,target]});
}finally{fs.rmSync(work,{recursive:true,force:true});}

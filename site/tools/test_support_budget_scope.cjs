// Reuse the real-model support lifecycle harness, loading the new shared source.
const fs=require('fs'),path=require('path'),Module=require('module');
const file=path.join(__dirname,'test_support_school_v69.cjs');
const harness=fs.readFileSync(file,'utf8').replace('window.__audit={meshes,','window.__audit={screenPoint,cameraMatrix,meshes,').replace("'hope-support-school.js'])", "'hope-project-data.js','hope-support-school.js'])");
const checks=String.raw`
const project=context.HopeProjectData;
assert(project&&Object.isFrozen(project.items.desks),'shared public facts are immutable');
assert.equal(project.facts.boq.totalRWF,58412082);
assert.equal(project.facts.boq.originalTotalRWF-project.facts.boq.reductionsRWF,project.facts.boq.totalRWF);
assert(project.source.date==='2026-11-08' && project.facts.expansionGoal.includes('138'));
assert.equal(project.facts.boq.labourRWF,5752307);
assert.equal(project.facts.boq.loadingOffloadingRWF,300000);
assert.equal(project.selection('furniture','desks',3,'unit').price,'RWF 75,000');
assert.equal(project.selection('furniture','desks',3,'classroom').price,'RWF 1,725,000');
assert.equal(project.selection('furniture','desks',3,'selection').price,'RWF 5,175,000');
assert.equal(project.selection('furniture','teacher',3,'selection').price,'RWF 239,241');
assert.equal(project.selection('furniture','desks',0,'selection').quantity,0);
assert.equal(project.selection('classrooms','desks',1).price,'RWF 58,412,082','one highlighted room must not imply one-third of project price');
assert(project.selection('classrooms','desks',1).scopeText.includes('budget covers all three classrooms'));
for(const item of ['boards','shelves']){const value=project.selection('furniture',item,3,'selection');assert.equal(value.amount,null);assert.equal(value.price,'Price to confirm');}
assert.equal(project.selection('services','desks',3,'unit','gutters').price,'RWF 31,500');
assert.equal(project.selection('services','desks',3,'unit','electrical').price,'RWF 1,112,698');
assert.equal(project.selection('services','desks',3,'unit','handwash').price,'RWF 817,150','unallocated installation must not be silently added');
for(const entry of Object.keys(project.items)){const item=project.items[entry];assert(item.cell&&item.delivery&&item.installation,'each budget item traces source and inclusion uncertainty');}
const budgetUI=context.hopeSupportSchool;
budgetUI.open();budgetUI.applySettings({topic:'furniture',item:'desks',basis:'selection',count:2});
assert.equal(ids.get('hopeSupportPrice').textContent,'RWF 3,450,000');
assert.equal(ids.get('hopeSupportSelectionTitle').textContent,'46 pupil desks');
assert.equal(budgetUI.selection().installedConfirmed,false);
budgetUI.applySettings({topic:'services',service:'electrical'});
assert.equal(ids.get('hopeSupportPrice').textContent,'RWF 1,112,698');
assert.equal(ids.get('hopeSupportServiceRow').hidden,false);
assert.equal(ids.get('hopeSupportBasisRow').hidden,true);
budgetUI.applySettings({topic:'furniture',item:'shelves'});
assert.equal(ids.get('hopeSupportPrice').textContent,'Price to confirm');
const valid=plain(budgetUI.getSettings());budgetUI.applySettings({topic:'<img>',service:'invented',basis:'bogus',count:NaN});assert.deepEqual(plain(budgetUI.getSettings()),valid,'invalid shared settings cannot create new prices or scope');
const expansion=budgetUI.openExpansion();
assert.equal(expansion.open,true);assert.equal(expansion.topic,'classrooms');assert.equal(expansion.count,3);assert.equal(expansion.cutaway,true);
assert.equal(budgetUI.selection().amount,project.items.classrooms.amount,'three-room focus uses whole planning budget');
assert.equal(ids.get('hopeSupportRoomPlaces').textContent,46);assert.equal(ids.get('hopeSupportPlaces').textContent,138);
budgetUI.close();
// The support panel mounts before the phone shell measures its canvas.
const canvas=ids.get('view'),phonePanel=ids.get('hopeSupportPanel');
canvas.clientWidth=390;canvas.clientHeight=510;
canvas.getBoundingClientRect=()=>({left:0,top:0,width:390,height:510,right:390,bottom:510});
context.innerWidth=390;context.innerHeight=760;
context.matchMedia=()=>({matches:true,addEventListener(){}});
document.body.classList.contains=key=>key==='hopePhoneSim'&&Object.hasOwn(phonePanel.dataset,'hopePhoneActive');
budgetUI.openExpansion();phonePanel.dataset.hopePhoneActive='';
context.dispatchEvent({type:'hope-phone-viewport'});a.cameraMatrix();
const corners=context.hopeSupportScene.data().rooms.flatMap(([x0,z0,x1,z1])=>[x0,x1].flatMap(x=>[0,3.1].flatMap(y=>[z0,z1].map(z=>a.screenPoint([x,y,z])))));
const left=Math.min(...corners.map(p=>p.x)),right=Math.max(...corners.map(p=>p.x));
assert(left>=0&&right<=390&&right-left>390*.72,'support cutaway frames the three rooms across the phone screen');
assert(corners.every(p=>p.y>=0&&p.y<=510),'all rooms remain visible');
budgetUI.close();
assert.equal(project.facts.raised,null);assert.equal(project.facts.budgetTarget,null);assert.equal(project.facts.sponsors.length,0);
console.log('PASS: BOQ provenance, immutable shared rates, quantity arithmetic, no invented installed prices, no per-room budget allocation, safe settings and selected-item UI.');
`;
const test=new Module(file,module);test.filename=file;test.paths=module.paths;test._compile(harness+checks,file);

'use strict';
const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const file=path.join(__dirname,'test_mobile_experience_dom_v119.cjs');
const harness=fs.readFileSync(file,'utf8');
new Function('require','__dirname',harness+String.raw`
Element.prototype.getBoundingClientRect=function(){return this.box||{left:0,top:0,right:200,bottom:120,width:200,height:120};};
window.addEventListener=()=>{};window.matchMedia=()=>({matches:true});window.innerWidth=681;window.innerHeight=468;
const rect=(left,top,right,bottom)=>({left,top,right,bottom,width:right-left,height:bottom-top});
let points=[{x:150,y:310,z:4}];window.hopeSupportScene={projectPriceLabels:()=>points};window.hopeSupportSchool={selection:()=>({price:'RWF 75,000',label:'Pupil desk',quantityText:'One item'})};
support.box=rect(380,75,670,450);el('hopeSimSceneCaption').box=rect(12,75,350,145);
const details=document.createElement('details');details.id='hopeSupportInclusions';details.innerHTML='<summary>Delivery & installation</summary>';support.appendChild(details);let focused=0,scrolled=0;details.querySelector('summary').focus=()=>focused++;details.scrollIntoView=()=>scrolled++;
show('hopeSupportPanel');vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-model-price-labels.js'),'utf8'),context);window.hopeModelPriceLabels.update();flush();
const label=el('hopeModelPriceLabel');assert(!label.hidden);let left=Number.parseFloat(label.style.left)-100;assert(left>=12&&left+200<support.box.left,'landscape label fits beside actual side panel');
support.querySelector('.simMobileMinimize').click();flush();assert(support.classList.contains('simMobileMinimized'));
label.querySelector('button').click();flush();assert(!support.classList.contains('simMobileMinimized'));assert(!support.classList.contains('simMobileCollapsed'));assert(details.open);assert.equal(focused,1);assert.equal(scrolled,1);
points=[];window.hopeModelPriceLabels.update();assert(label.hidden,'no highlighted rooms means no floating budget label');
const phoneDock=document.createElement('nav');phoneDock.id='hopePhoneDock';const expand=document.createElement('button');expand.dataset.sheet='expanded';phoneDock.appendChild(expand);document.body.appendChild(phoneDock);
expand.addEventListener('click',()=>{document.body.dataset.hopePhoneSheet='expanded';});
const canvas=document.createElement('canvas');canvas.id='view';canvas.box=rect(9,57,383,640);document.body.appendChild(canvas);
window.innerWidth=390;window.innerHeight=740;support.box=rect(0,690,1,714);el('hopeSimSceneCaption').box=rect(0,0,0,0);points=[{x:145,y:350,z:4}];
document.body.classList.add('hopePhoneSim');document.body.dataset.hopePhoneSheet='quick';window.hopeModelPriceLabels.update();assert(label.hidden);
document.body.dataset.hopePhoneSheet='model';window.hopeModelPriceLabels.update();assert(!label.hidden);assert.equal(label.style.left,'154px');assert.equal(label.style.top,'393px');
window.hopeModelPriceLabels.showInclusions();assert.equal(document.body.dataset.hopePhoneSheet,'expanded');assert(details.open);assert.equal(focused,2);
console.log('PASS phone price label follows offset canvas in model view and opens All controls and scope from 3D.');
const free=window.HopeModelPriceLayout.freeArea;
let layouts=0;for(const [w,h]of [[390,844],[681,468],[1200,800]])for(const orientation of ['bottom','right'])for(const minimized of [false,true]){
 const panel=orientation==='bottom'?rect(8,h-(minimized?60:260),w-8,h-8):rect(w-300,70,w-8,minimized?130:h-8),dock=rect(12,72,Math.min(w-12,350),142),a=free({w,h},rect(0,58,w,h),panel,dock);if(!a)continue;
 assert(a.left>=12&&a.right<=w-12&&a.top>=82&&a.bottom<=h-12);for(const b of [panel,dock])assert(a.right<=b.left-12||a.left>=b.right+12||a.bottom<=b.top-12||a.top>=b.bottom+12,'label area avoids every panel');layouts++;
}
assert(layouts>=9);console.log(JSON.stringify({pass:true,layouts,detailsExpandedAndFocused:true,zeroSelectionHidden:true}));
`)(createRequire(file),__dirname);

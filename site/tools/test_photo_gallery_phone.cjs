// Boot the authored gallery and camera. Follow a normal phone toolbar/photo tap,
// then rotate while comparing and reopen from the same place.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const fixture = fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8');
const harness = fixture.split("const assert=require('node:assert/strict'),a=context.__audit")[0];
const checks = String.raw`
return (async()=>{
const assert = require('node:assert/strict');
const review = context.hopePhotoReview, model = context.__audit;
const main = ids.get('main'), panel = ids.get('photoComparePanel'), image = ids.get('compareImage');
// The shared DOM's flat markup parser needs this authored figure ancestry for
// the layout module to move and restore the original reference photograph.
const figure = new El('figure');
panel.appendChild(figure);
figure.append(image, ids.get('compareCaption'));
const props = new Map();
main.style.setProperty = (name,value) => props.set(name,value);
main.style.getPropertyValue = name => props.get(name) || '';
const size = (width,height) => {
 context.innerWidth = width;
 context.innerHeight = height;
 main.clientWidth = width;
 main.clientHeight = height - 114; // The separate header and footer occupy the rest.
};
size(390,750);
context.Event = class { constructor(type){this.type=type;} };
function interact(node,type='click'){
 assert(node,'control is present');
 const event={type,target:node,defaultPrevented:false,stopped:false,
   preventDefault(){this.defaultPrevented=true;},stopPropagation(){this.stopped=true;}};
 let handled=false;
 for(let el=node;el;el=el.parentElement){
   event.currentTarget=el;
   for(const listener of el.listeners[type]||[]){handled=true;listener(event);}
   if(event.stopped)break;
 }
 assert(handled,'control is wired to a production '+type+' handler');
}
function activate(node){interact(node);}
function descendants(node){
 return [node,...node.children.flatMap(descendants)];
}
const grid=ids.get('v28GalleryGrid');
grid.contains=node=>descendants(grid).includes(node);
const mediaQueries=context.matchMedia;
context.matchMedia=query=>query.includes('max-width:760px') ? {matches:context.innerWidth<=760} : mediaQueries(query);
let previewRequests=0;
context.fetch=async url=>{
 const pathname=new URL(url).pathname;
 assert.equal(pathname,'/assets/hope-portable-photos.json');
 previewRequests++;
 const file=path.join(__dirname,'../dist',pathname);
 return {ok:true,json:async()=>JSON.parse(fs.readFileSync(file,'utf8'))};
};
const cards=attribute=>descendants(grid).filter(el=>el.dataset[attribute]!==undefined);
const byValue=(attribute,value)=>cards(attribute).find(el=>el.dataset[attribute]===value);
function choosePlace(id){
 activate(byValue('placeId',id));
 assert.equal(context.HopePhotoPlaces.getState().place,id);
}
function goBack(){
 activate(cards('placesBack')[0]);
 assert.equal(cards('placeId').length,7);
}
function returnToPlaces(){
 if(!cards('placeId').length)goBack();
}
function changeFilter(id,optionLabel){
 const control=ids.get(id);
 assert(control,id+' exists');
 const option=Array.from(control.options).find(el=>optionLabel.test(el.textContent));
 assert(option,id+' offers '+optionLabel);
 control.value=option.value;
 interact(control,'change');
}
function checkFilters(){
 choosePlace('blockA');
 // Native <details> performs this open on a summary tap; the DOM fixture
 // has no browser default actions, so supply its toggle event.
 const filters=descendants(grid).find(el=>el.tagName==='DETAILS'&&el.className==='hope-place-filters');
 assert(filters && !filters.open);
 filters.isConnected=true;
 filters.open=true;
 interact(filters,'toggle');
 changeFilter('hopePlaceMonth',/october/i);
 let keys=Array.from(context.HopePhotoPlaces.getState().visibleKeys);
 assert(keys.includes('oct26_a_middle') && keys.includes('wa27_0028'));
 assert(!keys.includes('nursery76'),'selecting October excludes the May classroom');
 assert(descendants(grid).find(el=>el.className==='hope-place-filters').open,'filters stay open after changing month');
 changeFilter('hopePlaceSource',/whatsapp/i);
 keys=Array.from(context.HopePhotoPlaces.getState().visibleKeys);
 assert(keys.length>0 && keys.every(key=>key.startsWith('wa27_')),'source and month combine');
 changeFilter('hopePlaceTag',/RT03/);
 keys=Array.from(context.HopePhotoPlaces.getState().visibleKeys);
 assert.deepEqual(keys,['wa27_0028'],'the tank tag narrows these photos to one observation');
 changeFilter('hopePlaceTag',/all/i);
 const filtered=Array.from(context.HopePhotoPlaces.getState().visibleKeys);
 assert(filtered.length>1);
 activate(byValue('photoKey',filtered[0]));
 assert.equal(review.getState().key,filtered[0]);
 assert.deepEqual(Array.from(review.getVisibleKeys()),filtered,'the comparison preserves the search results');
 activate(ids.get('v27PhotoNext'));
 assert.equal(review.getState().key,filtered[1],'Next respects the active source and month');
 activate(ids.get('v28AllPhotos'));
 assert(review.getGalleryState().open);
 assert.equal(context.HopePhotoPlaces.getState().place,'blockA');
 assert.deepEqual(Array.from(context.HopePhotoPlaces.getState().visibleKeys),filtered,'the photo counter returns to the filtered place');
 changeFilter('hopePlaceSource',/all/i);
 changeFilter('hopePlaceMonth',/all/i);
 goBack();
}
const assets = [...html.matchAll(/<script\b[^>]*(?:\ssrc|\sdata-hope-src)="([^"?]+)(?:\?[^"]*)?"[^>]*>/g)].map(m=>m[1]);
for(const file of ['hope-photo-places-data.js','hope-photo-places.js','hope-photo-layout-v126.js','hope-simple-viewer-v134.js']){
 const source = assets.find(item=>item==='assets/'+file);
 assert(source,file+' is included by the published page');
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',source),'utf8'),context);
}

context.hopeProgressiveLoading = {requestAction(_label, action, scope) { assert.equal(scope,'photos'); action(); }};
function openGallery(){
 context.HOPESimpleViewer.openPhotos();
 assert(review.getGalleryState().open);
}
function chooseClassroom(){
 returnToPlaces();
 choosePlace('blockA');
 const tile=byValue('photoKey','oct26_a_middle');
 activate(tile);
 assert(!review.getGalleryState().open);
 assert.equal(review.getState().key,tile.dataset.photoKey);
 assert(review.getState().open && model.view().compareOpen);
 assert.equal(context.hopeCameraFitBridge.state().photoKey,tile.dataset.photoKey);
 return tile.dataset.photoKey;
}
function checkPhoneFrames(){
 assert(figure.parentElement===main,'opening the ordinary gallery lays out the photo beside the model');
 const info=review.getState(), frame=info.layout.model, value=k=>Number.parseFloat(props.get(k));
 const reference=Object.fromEntries(['x','y','w','h'].map(k=>[k,value('--hope-photo-reference-'+k)]));
 assert(Object.values(reference).every(Number.isFinite),'the original photograph has a live frame');
 assert(frame.width>0&&frame.height>0,'the matching model camera has a live frame');
 assert(Math.abs(frame.width/frame.height-info.layout.sourceAspect)<1e-7);
 assert(Math.abs(reference.w-frame.width)<1e-7 && Math.abs(reference.h-frame.height)<1e-7);
 assert(reference.x>=0&&reference.y>=0&&reference.x+reference.w<=main.clientWidth+.01&&reference.y+reference.h<=main.clientHeight+.01);
 assert(reference.y>=frame.y+frame.height || reference.x>=frame.x+frame.width,
   'photo and model frames do not overlap');
}
openGallery();
const placeIds=['courtyard','blockA','blockB','kitchen','storage','garden','entrance'];
assert.deepEqual(cards('placeId').map(el=>el.dataset.placeId),placeIds);
await new Promise(resolve=>setImmediate(resolve));
assert.equal(previewRequests,1,'seven cover photos share one local preview catalogue');
for(const card of cards('placeId')){
 const cover=descendants(card).find(el=>el.tagName==='IMG');
 assert.match(cover.src,/^assets\/portable-photos\/[^/]+\.webp$/,'each place shows its photographic cover on a phone');
}
const allKeys=review.getKeys();
assert.equal(allKeys.length,78);
const assigned=Array.from(context.HopePhotoPlacesData.places,place=>Array.from(place.keys)).flat();
assert.deepEqual(assigned.slice().sort(),Array.from(allKeys).sort(),'each active photo has one primary place');
checkFilters();
const lookalikes=[
 ['courtyard','p_0518_0047','p_0518_0049'],['storage','p_0518_0040','p_0518_0042'],
 ['blockA','nursery76','nursery78'],['blockB','p_0515_0054','p_0515_0060']
];
for(const [place,principal,alternate] of lookalikes){
 choosePlace(place);
 assert(byValue('photoKey',principal),'the principal view is visible immediately');
 assert(!byValue('photoKey',alternate),'the second angle is grouped initially');
 const toggle=byValue('pairToggle',principal);
 assert.equal(toggle.getAttribute('aria-expanded'),'false');
 activate(toggle);
 assert.equal(byValue('pairToggle',principal).getAttribute('aria-expanded'),'true');
 activate(byValue('photoKey',alternate));
 assert.equal(review.getState().key,alternate,'the alternate opens its own original');
 assert.equal(context.hopeCameraFitBridge.state().photoKey,alternate,'the alternate retains its matched camera');
 model.closeCompare();
 openGallery();
}
const selected=chooseClassroom(), pose=()=>{
 const {eye,yaw,el,dist,fovDeg,rollDeg}=context.hopeCameraFitBridge.state().pose;
 return JSON.stringify({eye,yaw,el,dist,fovDeg,rollDeg});
};
checkPhoneFrames();
const first=pose();
activate(ids.get('v27PhotoNext'));
assert.notEqual(review.getState().key,selected);
assert(context.HopePhotoPlacesData.places.find(p=>p.id==='blockA').keys.includes(review.getState().key),'Next stays in Block A');
checkPhoneFrames();
activate(ids.get('v27PhotoPrevious'));
assert.equal(review.getState().key,selected);
assert.equal(pose(),first,'returning to this reference restores its matched camera');
size(750,390);
context.dispatchEvent(new context.Event('resize'));
assert.equal(pose(),first,'rotation preserves the matched camera');
size(320,568);
context.dispatchEvent(new context.Event('resize'));
checkPhoneFrames();
assert.equal(pose(),first);
assert.equal(review.getState().draft,false,'reflow never edits the photo camera');
model.closeCompare();
assert(!review.getState().open);
assert(figure.parentElement===panel,'closing restores the normal photograph DOM');
openGallery();
chooseClassroom();
checkPhoneFrames();
model.closeCompare();
for(const [key,place] of [
 ['oct26_a_overview','blockA'],['oct26_b_overview','blockB'],['wa27_0021','kitchen'],
 ['oct26_storage_wide','storage'],['p_0515_0039','entrance'],['t01','garden'],['t02','garden']
]){
 assert(review.selectPlacePhoto(key),'building shortcut opens '+key);
 assert.equal(review.getState().key,key);
 assert.equal(review.getState().folder,place);
 assert.equal(context.hopeCameraFitBridge.state().photoKey,key);
 checkPhoneFrames();
 activate(ids.get('v28AllPhotos'));
 assert.equal(context.HopePhotoPlaces.getState().place,place,'the photo counter opens the matching place');
 review.closeGallery();
 model.closeCompare();
}
console.log('PASS normal phone Photos toolbar, place cards, grouped views, filters, matched camera, next/previous, rotation and reopening.');
})();
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process).catch(error=>{console.error(error);process.exitCode=1;});

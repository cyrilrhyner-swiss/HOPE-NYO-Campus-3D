'use strict';
const assert=require('node:assert/strict');require('../dist/assets/hope-photo-layout-v126.js');
const {geometry}=global.HopePhotoLayoutMath;
let count=0;
for(const [width,height]of [[1363,868],[1024,700],[900,600],[844,320],[681,468],[600,720],[390,720],[320,500],[500,280]])for(const aspect of [.5626,.75,1,4/3,16/9,3.05])for(const orientation of ['side-by-side','stacked']){
 const layout=geometry(width,height,aspect,orientation),{model:a,photo:b,panel:p}=layout;
 assert.equal(a.w,b.w);assert.equal(a.h,b.h);assert(Math.abs(a.w/a.h-aspect)<1e-9);
 for(const r of [a,b,p])assert(r.x>=0&&r.y>=0&&r.w>0&&r.h>0&&r.x+r.w<=width+.001&&r.y+r.h<=height+.001,'viewport containment');
 if(orientation==='stacked'){assert(a.y+a.h+24<b.y,'separate labels');assert.equal(a.x,b.x);}else assert(a.x+a.w<b.x,'separate columns');
 if(layout.sidebar)assert(b.x+b.w<p.x);else assert(b.y+b.h+24<p.y,'photo caption clear of bottom controls');
 count++;
}
const side=geometry(390,720,4/3),stack=geometry(390,720,4/3,'stacked');
assert(stack.model.w>side.model.w*1.4,'phone landscape photo gets materially more detail when stacked');
// These are available stage sizes after the phone's header and footer are laid out.
for(const [width,height] of [[320,382],[390,564],[390,658],[844,258]]){
 for(const aspect of [.5625,.75,1,4/3,16/9,3.05]){
  const automatic=geometry(width,height,aspect,'auto');
  const alternatives=['side-by-side','stacked'].map(value=>geometry(width,height,aspect,value));
  assert.equal(automatic.model.w,Math.max(...alternatives.map(layout=>layout.model.w)));
  assert(Math.abs(automatic.photo.w/automatic.photo.h-aspect)<1e-9);
  assert.deepEqual(automatic,alternatives.find(layout=>layout.orientation===automatic.orientation));
  const tour=geometry(width,height,aspect,'auto',55);
  assert(tour.model.y-26>=56&&tour.photo.y-26>=56,'tour controls stay clear of both frame labels');
  if(!tour.sidebar)assert(tour.photo.y+tour.photo.h+24<tour.panel.y,'tour controls leave room for comparison controls');
  count++;
 }
}
console.log('PASS '+count+' exact aspect-ratio layouts with nonoverlapping frames, labels and controls; stacked phone images >40% wider.');

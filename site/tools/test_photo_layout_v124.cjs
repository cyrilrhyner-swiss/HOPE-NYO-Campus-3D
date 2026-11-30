'use strict';const assert=require('node:assert/strict');require('../dist/assets/hope-photo-layout.js');const geometry=global.HopePhotoLayoutMath.geometry;
let cases=0;
for(const [w,h] of [[1363,868],[1024,700],[900,600],[844,320],[681,468],[600,720],[390,720],[320,500],[500,280]])for(const aspect of [.5626,.75,1,4/3,16/9,3.05]){
 const g=geometry(w,h,aspect),a=g.model,b=g.photo,p=g.panel;
 assert(Math.abs(a.w-b.w)<1e-9&&Math.abs(a.h-b.h)<1e-9,'photo and model have identical pixel dimensions');
 assert(Math.abs(a.w/a.h-aspect)<1e-9,'both preserve the original camera/photo aspect');
 for(const r of [a,b,p])assert(r.x>=0&&r.y>=0&&r.w>0&&r.h>0&&r.x+r.w<=w+.001&&r.y+r.h<=h+.001,'frames stay within viewport');
 assert(a.x+a.w<b.x,'model and original are side by side');
 assert(g.sidebar?b.x+b.w<p.x:a.y+a.h+24<p.y,'controls do not obscure either frame or its caption');cases++;
}
console.log('PASS '+cases+' equal-frame layouts across desktop, portrait phone and short landscape screens.');

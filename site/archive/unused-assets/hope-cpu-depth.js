// Canvas fallback: retain a per-pixel reciprocal-depth buffer for opaque faces.
// Translucent faces are composited back-to-front, depth-tested against opaque
// surfaces. This is a visual renderer; it does not change scene geometry.
(function(root){'use strict';
// Small, filtered material tiles reproduce the viewer's existing procedural
// masonry and metal finishes in Canvas mode. They are illustrative detail,
// anchored to world coordinates, rather than new geometry or photo edits.
let materialTiles;
function tiles(){
 if(materialTiles)return materialTiles;
 const brick={width:256,height:128,levels:[]},ribs={width:256,height:1,levels:[]};
 const clay=new Float32Array(256*128),metal=new Float32Array(256);
 const hash=(x,y)=>{let n=(Math.imul(x+17,374761393)+Math.imul(y+31,668265263))|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
 const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
 for(let y=0;y<128;y++)for(let x=0;x<256;x++){
  const v=(y+.5)*.36/128,u=(x+.5)*.92/256,course=Math.floor(v/.09),shift=(course%2)*.115,bx=u+shift,index=Math.floor(bx/.23),cellX=bx-index*.23,cellY=v-course*.09;
  const edge=Math.min(cellX,.23-cellX,cellY,.09-cellY),mortar=1-smooth(.003,.007,edge),grain=(hash(x,y)-.5)*.035,tone=.85+.29*hash(index%4,course);
  clay[y*256+x]=(tone+grain)*(1-mortar)+.57*mortar;
 }
 for(let x=0;x<256;x++)metal[x]=Math.cos((x+.5)/256*Math.PI*16);
 function mip(tile,first){tile.levels.push(first);let w=tile.width,h=tile.height;while(w>1||h>1){const nw=Math.max(1,w>>1),nh=Math.max(1,h>>1),last=tile.levels.at(-1),next=new Float32Array(nw*nh);for(let y=0;y<nh;y++)for(let x=0;x<nw;x++){const x0=x*2,y0=Math.min(h-1,y*2),x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1);next[y*nw+x]=(last[y0*w+x0]+last[y0*w+x1]+last[y1*w+x0]+last[y1*w+x1])*.25;}tile.levels.push(next);w=nw;h=nh;}}
 mip(brick,clay);mip(ribs,metal);return materialTiles={brick,ribs};
}
function surface(f,options,w,h,materials){
 if(!options?.inverseVP||!options.material)return null;
 const o=f[7];let m=materials.get(o);if(m===undefined){m=options.material(o);materials.set(o,m);}const brick=[1,11,17,20].includes(m)&&Math.abs(f[9])<.65,metal=[3,15].includes(m)||(m===2&&o.roof&&/soffit|underside/i.test(o.id));
 if(!brick&&!metal)return null;
 const inv=options.inverseVP,near=options.near||.12,far=options.far||360,A=(far+near)/(far-near),B=-2*far*near/(far-near);
 const axis=brick?(Math.abs(f[8])>Math.abs(f[10])?2:0):(Math.abs(f[10])>.08&&Math.abs(f[9])>.65?0:2);
 const coefficients=j=>[2*inv[j]/w,-2*inv[4+j]/h,-inv[j]+inv[4+j]+A*inv[8+j]+inv[12+j],B*inv[8+j]];
 const u=coefficients(axis),v=coefficients(1),all=tiles(),tile=brick?all.brick:all.ribs,periodU=brick?.92:.608,periodV=brick?.36:1;
 // Estimate the projected texel footprint at the nearest vertex; average
 // progressively smaller tiles as courses/ribs become too small to resolve.
 const distance=Math.min(f[15],f[16],f[17]),footprint=Math.max(Math.hypot(u[0],v[0]),Math.hypot(u[1],v[1]))*distance;
 const level=Math.max(0,Math.min(tile.levels.length-1,Math.floor(Math.log2(Math.max(1,footprint*Math.max(tile.width/periodU,brick?tile.height/periodV:0))))));
 const tw=Math.max(1,tile.width>>level),th=Math.max(1,tile.height>>level);
 return {u,v,periodU,periodV,tw,th,data:tile.levels[level],brick,strength:m===15?.009:metal?.035:1};
}

function render(ctx,w,h,sw,sh,faces,alpha,color,options){
 const image=ctx.getImageData(0,0,w,h),data=image.data,depth=new Float32Array(w*h),sx=w/sw,sy=h/sh,opaque=[],trans=[],opacity=new Map(),materials=new Map(),pixels=data.byteOffset%4===0?new Uint32Array(data.buffer,data.byteOffset,w*h):null,rgba=new Uint8ClampedArray(4),packed=new Uint32Array(rgba.buffer);rgba[3]=255;
 for(const f of faces){let a=opacity.get(f[7]);if(a===undefined){a=alpha(f[7],true);opacity.set(f[7],a);}if(!(a>0)||!Number.isFinite(f[15]+f[16]+f[17]))continue;(a>=.999?opaque:trans).push([f,a]);}
 const pattern=/[\d.]+/g;
 const shadow=options?.shadow?.screenSampler&&options?.inverseVP?options.shadow.screenSampler(options.inverseVP,w,h,options.near||.12,options.far||360):null;
 function triangle(entry,writeDepth){
  const f=entry[0],a=entry[1],x0=f[1]*sx,y0=f[2]*sy,x1=f[3]*sx,y1=f[4]*sy,x2=f[5]*sx,y2=f[6]*sy;
  const det=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);if(Math.abs(det)<.01)return;
  const left=Math.max(0,Math.floor(Math.min(x0,x1,x2))),right=Math.min(w-1,Math.ceil(Math.max(x0,x1,x2))),top=Math.max(0,Math.floor(Math.min(y0,y1,y2))),bottom=Math.min(h-1,Math.ceil(Math.max(y0,y1,y2)));if(left>right||top>bottom)return;
  let red,green,blue,shaded=false,solid=0;const finish=surface(f,options,w,h,materials);
  const d0=1/f[15],d1=1/f[16],d2=1/f[17],inv=1/det,du=(y1-y2)*inv,dv=(y2-y0)*inv;
  for(let y=top;y<=bottom;y++){
   let u=((y1-y2)*(left+.5-x2)+(x2-x1)*(y+.5-y2))*inv,v=((y2-y0)*(left+.5-x2)+(x0-x2)*(y+.5-y2))*inv;
   let di=y*w+left;
   for(let x=left;x<=right;x++,di++,u+=du,v+=dv){const q=1-u-v;if(u<-.000001||v<-.000001||q<-.000001)continue;const z=u*d0+v*d1+q*d2;if(z<depth[di]-1e-7)continue;if(!shaded){const c=color(f[7],f[8],f[9],f[10],f[11],f[12],f[13]).match(pattern);if(!c||c.length<3)return;red=+c[0];green=+c[1];blue=+c[2];rgba[0]=red;rgba[1]=green;rgba[2]=blue;solid=packed[0];shaded=true;}if(writeDepth&&!finish&&!shadow&&pixels){depth[di]=z;pixels[di]=solid;continue;}const px=di*4;let r=red,g=green,b=blue;if(finish){const c=finish,u=((c.u[0]*(x+.5)+c.u[1]*(y+.5)+c.u[2])/z+c.u[3])/c.periodU,v=((c.v[0]*(x+.5)+c.v[1]*(y+.5)+c.v[2])/z+c.v[3])/c.periodV,tx=((Math.floor(u*c.tw+1e-7)%c.tw)+c.tw)%c.tw,ty=c.brick?((Math.floor(v*c.th+1e-7)%c.th)+c.th)%c.th:0,tone=c.data[ty*c.tw+tx],factor=c.brick?tone:1+tone*c.strength;r*=factor;g*=factor;b*=factor;}if(shadow&&!f[7].hopeLightSpill&&!f[7].hopeFixture){const shade=shadow(x+.5,y+.5,z);r*=shade;g*=shade;b*=shade;}if(writeDepth){depth[di]=z;data[px]=r;data[px+1]=g;data[px+2]=b;data[px+3]=255;}else{const invA=1-a;data[px]=r*a+data[px]*invA;data[px+1]=g*a+data[px+1]*invA;data[px+2]=b*a+data[px+2]*invA;data[px+3]=255;}}
  }
 }
 // Near-first buckets make hidden fragments cheap while per-pixel depth
 // still determines the result for intersecting opaque triangles.
 const buckets=Array.from({length:64},()=>[]);for(const e of opaque){const f=e[0],near=Math.min(f[15],f[16],f[17]);buckets[Math.max(0,Math.min(63,Math.floor(near*2)))].push(e);}
 for(const bucket of buckets)for(const e of bucket)triangle(e,true);
 trans.sort((a,b)=>b[0][0]-a[0][0]);for(const f of trans)triangle(f,false);
 ctx.putImageData(image,0,0);return {depth,w,h,sx,sy};
}
// Mesh lines are depth-tested against the same opaque surface buffer.
function line(state,image,p,q,color,width){
 if(!p||!q||p.z<.16||q.z<.16)return;const {depth,w,h,sx,sy}=state,dat=image.data;
 const x0=p.x*sx,y0=p.y*sy,x1=q.x*sx,y1=q.y*sy,dx=x1-x0,dy=y1-y0;if(!Number.isFinite(dx+dy))return;
 // Clip projected lines to the viewport before stepping; interpolate inverse
 // depth in screen space so very distant endpoints do not hide a visible span.
 let lo=0,hi=1;for(const [a,b] of [[-dx,x0],[dx,w-1-x0],[-dy,y0],[dy,h-1-y0]]){if(Math.abs(a)<1e-12){if(b<0)return;continue;}const t=b/a;if(a<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(lo>hi)return;}
 const steps=Math.ceil(Math.max(Math.abs(dx*(hi-lo)),Math.abs(dy*(hi-lo)))),r=Math.max(0,Math.floor(width*Math.max(sx,sy)/2)),c=color.map(Math.round),z0=1/p.z,z1=1/q.z;
 for(let i=0;i<=steps;i++){const t=lo+(hi-lo)*(steps?i/steps:0),x=Math.round(x0+dx*t),y=Math.round(y0+dy*t),z=z0+(z1-z0)*t;for(let oy=-r;oy<=r;oy++)for(let ox=-r;ox<=r;ox++){const xx=x+ox,yy=y+oy;if(xx<0||yy<0||xx>=w||yy>=h)continue;const d=yy*w+xx;if(z<depth[d]-1e-5)continue;const j=d*4;dat[j]=c[0];dat[j+1]=c[1];dat[j+2]=c[2];dat[j+3]=255;}}
}
root.HopeCpuDepth={render,line};
// The parser loads this module after the core scene; redraw once so an idle
// viewer does not retain the first legacy-painter frame.
root.hopePhotoCorrectionScene?.refresh?.();
})(typeof window!=='undefined'?window:globalThis);

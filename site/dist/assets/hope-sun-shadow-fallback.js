/* Bounded, cached software shadow map for the Canvas renderer.
   Uses the same actual caster triangles and geographic light matrix as WebGL. */
(function(root){'use strict';
let cache=null;
function build({meshes,matrix,size=512,key='',clip}){
 size=Math.max(128,Math.min(512,Math.round(size)));const m=Array.from(matrix);
 if(cache&&cache.key===key&&cache.size===size&&cache.matrix.every((n,i)=>Math.abs(n-m[i])<1e-9)&&cache.sources.length===meshes.length&&cache.sources.every((p,i)=>p.mesh===meshes[i]&&p.raw===meshes[i].raw))return cache;
 const depth=new Float32Array(size*size).fill(Infinity);let triangles=0,fragments=0;
 const project=(x,y,z)=>[(m[0]*x+m[4]*y+m[8]*z+m[12])*.5*size+.5*size,(m[1]*x+m[5]*y+m[9]*z+m[13])*.5*size+.5*size,(m[2]*x+m[6]*y+m[10]*z+m[14])*.5+.5];
 function raster(a,b,c){
  const det=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(det)<1e-6)return;
  const left=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),right=Math.min(size-1,Math.ceil(Math.max(a[0],b[0],c[0]))),top=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),bottom=Math.min(size-1,Math.ceil(Math.max(a[1],b[1],c[1])));if(left>right||top>bottom)return;
  triangles++;const inv=1/det,du=(b[1]-c[1])*inv,dv=(c[1]-a[1])*inv;
  for(let y=top;y<=bottom;y++){
   let u=((b[1]-c[1])*(left+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))*inv,v=((c[1]-a[1])*(left+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))*inv,di=y*size+left;
   for(let x=left;x<=right;x++,di++,u+=du,v+=dv){const q=1-u-v;if(u<-.00001||v<-.00001||q<-.00001)continue;const z=u*a[2]+v*b[2]+q*c[2];if(z>=0&&z<=1&&z<depth[di]){depth[di]=z;fragments++;}}
  }
 }
 for(const mesh of meshes){const raw=mesh.raw;for(let k=0;k+17<raw.length;k+=18){
  if(clip){const poly=clip([[raw[k],raw[k+1],raw[k+2]],[raw[k+6],raw[k+7],raw[k+8]],[raw[k+12],raw[k+13],raw[k+14]]],mesh);for(let i=1;i+1<poly.length;i++)raster(project(...poly[0]),project(...poly[i]),project(...poly[i+1]));}
  else raster(project(raw[k],raw[k+1],raw[k+2]),project(raw[k+6],raw[k+7],raw[k+8]),project(raw[k+12],raw[k+13],raw[k+14]));
 }}
 function lightSample(x,y,z){
  const u=(m[0]*x+m[4]*y+m[8]*z+m[12])*.5+.5,v=(m[1]*x+m[5]*y+m[9]*z+m[13])*.5+.5,d=(m[2]*x+m[6]*y+m[10]*z+m[14])*.5+.5;
  return sampleMap(u,v,d);
 }
 function sampleMap(u,v,d){
  if(u<0||u>=1||v<0||v>=1||d<0||d>1)return 1;
  const x=Math.floor(u*size),y=Math.floor(v*size),bias=.0007;let blocked=0,samples=0;
  for(let yy=y;yy<=y+1&&yy<size;yy++)for(let xx=x;xx<=x+1&&xx<size;xx++){samples++;if(d>depth[yy*size+xx]+bias)blocked++;}
  return 1-.36*blocked/Math.max(1,samples);
 }
 // Compose inverse view-projection with the light transform once per frame;
 // reconstruct light-space coordinates directly from each pixel's depth.
 function screenSampler(inverseVP,w,h,near=.12,far=360){
  const c=new Float64Array(16);for(let col=0;col<4;col++)for(let row=0;row<4;row++)for(let k=0;k<4;k++)c[col*4+row]+=m[k*4+row]*inverseVP[col*4+k];
  const A=(far+near)/(far-near),B=-2*far*near/(far-near),coeff=Array.from({length:3},(_,i)=>[2*c[i]/w,-2*c[4+i]/h,-c[i]+c[4+i]+A*c[8+i]+c[12+i],B*c[8+i]]);
  const a=coeff[0],b=coeff[1],d=coeff[2];
  return (x,y,invDepth)=>{const z=1/invDepth,u=(a[0]*x+a[1]*y+a[2])*z+a[3],v=(b[0]*x+b[1]*y+b[2])*z+b[3],depth=(d[0]*x+d[1]*y+d[2])*z+d[3];return sampleMap(u*.5+.5,v*.5+.5,depth*.5+.5);};
 }
 cache={key,size,matrix:m,sources:meshes.map(mesh=>({mesh,raw:mesh.raw})),depth,triangles,fragments,sample:lightSample,screenSampler};return cache;
}
root.HopeSunShadowFallback={build,clear(){cache=null;}};
})(typeof window!=='undefined'?window:globalThis);

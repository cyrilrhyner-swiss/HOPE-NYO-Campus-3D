/* Bounded, cached software shadow map for the Canvas renderer.
   Uses the same actual caster triangles and geographic light matrix as WebGL. */
(function(root){'use strict';
let cache=null,stationaryCache=null;
function sameSources(sources,meshes){return sources.length===meshes.length&&sources.every((p,i)=>p.mesh===meshes[i]&&p.raw===meshes[i].raw);}
function build({meshes,matrix,size=512,key='',clip,clipForMesh,stationary,strength=.36}){
 size=Math.max(128,Math.min(512,Math.round(size)));const m=Array.from(matrix);
 if(cache&&cache.key===key&&cache.size===size&&cache.strength===strength&&cache.matrix.every((n,i)=>Math.abs(n-m[i])<1e-9)&&sameSources(cache.sources,meshes))return cache;
 const depth=new Float32Array(size*size).fill(Infinity);let triangles=0,fragments=0;
 const project=(x,y,z)=>[(m[0]*x+m[4]*y+m[8]*z+m[12])*.5*size+.5*size,(m[1]*x+m[5]*y+m[9]*z+m[13])*.5*size+.5*size,(m[2]*x+m[6]*y+m[10]*z+m[14])*.5+.5];
 function raster(a,b,c){
  const det=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(det)<1e-6)return;
  const left=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),right=Math.min(size-1,Math.ceil(Math.max(a[0],b[0],c[0]))),top=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),bottom=Math.min(size-1,Math.ceil(Math.max(a[1],b[1],c[1])));if(left>right||top>bottom)return;
  triangles++;const inv=1/det,du=(b[1]-c[1])*inv,dv=(c[1]-a[1])*inv;
  let foliage=null;
  if(a.length===5){
   const dx=(c[0]-b[0])*inv,dy=(a[0]-c[0])*inv;
   const fu=(a[3]-c[3])*1024,gu=(b[3]-c[3])*1024,fv=(a[4]-c[4])*1024,gv=(b[4]-c[4])*1024;
   const footprint=Math.max(Math.abs(fu*du+gu*dv)+Math.abs(fv*du+gv*dv),Math.abs(fu*dx+gu*dy)+Math.abs(fv*dx+gv*dy));
   const levels=root.HopeCampusCanopies.mips;
   foliage=levels[Math.min(levels.length-1,31-Math.clz32(Math.min(65535,Math.max(1,footprint))))];
  }
  for(let y=top;y<=bottom;y++){
   let u=((b[1]-c[1])*(left+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))*inv,v=((c[1]-a[1])*(left+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))*inv,di=y*size+left;
   for(let x=left;x<=right;x++,di++,u+=du,v+=dv){const q=1-u-v;if(u<-.00001||v<-.00001||q<-.00001)continue;const z=u*a[2]+v*b[2]+q*c[2];if(z>=0&&z<=1&&z<depth[di]){
    if(foliage){
     const x=Math.min(foliage.width-1,Math.max(0,Math.floor((u*a[3]+v*b[3]+q*c[3])*foliage.width)));
     const y=Math.min(foliage.height-1,Math.max(0,Math.floor((u*a[4]+v*b[4]+q*c[4])*foliage.height)));
     if(foliage.pixels[(y*foliage.width+x)*4+3]<82)continue;
    }
    depth[di]=z;fragments++;
   }}
  }
 }
 function drawCaster(mesh){const raw=mesh.raw,cut=clipForMesh?clipForMesh(mesh):clip;for(let k=0;k+17<raw.length;k+=18){
  if(mesh.hopeCanopy){
   const plane=mesh.hopeCanopy[Math.floor(k/36)];
   const tri=[0,6,12].map(i=>[raw[k+i],raw[k+i+1],raw[k+i+2]]);
   const pts=(cut?cut(tri,mesh):tri).map(p=>[...project(...p),...plane.axes.map((a,j)=>p[0]*a[0]+p[1]*a[1]+p[2]*a[2]+plane.origin[j])]);
   for(let i=1;i+1<pts.length;i++)raster(pts[0],pts[i],pts[i+1]);
  }else if(cut){const poly=cut([[raw[k],raw[k+1],raw[k+2]],[raw[k+6],raw[k+7],raw[k+8]],[raw[k+12],raw[k+13],raw[k+14]]],mesh);for(let i=1;i+1<poly.length;i++)raster(project(...poly[0]),project(...poly[i]),project(...poly[i+1]));}
  else raster(project(raw[k],raw[k+1],raw[k+2]),project(raw[k+6],raw[k+7],raw[k+8]),project(raw[k+12],raw[k+13],raw[k+14]));
 }}
 // During the wall rise, the existing school casts the same shadows.
 // Retain its exact depth samples and rasterize only the moving casters.
 if(stationary){
  const fixed=[],moving=[];for(const mesh of meshes)(stationary(mesh)?fixed:moving).push(mesh);
  if(stationaryCache&&stationaryCache.size===size&&stationaryCache.matrix.every((v,i)=>v===m[i])&&sameSources(stationaryCache.sources,fixed)){
   depth.set(stationaryCache.depth);triangles=stationaryCache.triangles;fragments=stationaryCache.fragments;
  }else{
   for(const mesh of fixed)drawCaster(mesh);
   stationaryCache={size,matrix:m,depth:depth.slice(),triangles,fragments,sources:fixed.map(mesh=>({mesh,raw:mesh.raw}))};
  }
  for(const mesh of moving)drawCaster(mesh);
 }else{stationaryCache=null;for(const mesh of meshes)drawCaster(mesh);}
 function lightSample(x,y,z){
  const u=(m[0]*x+m[4]*y+m[8]*z+m[12])*.5+.5,v=(m[1]*x+m[5]*y+m[9]*z+m[13])*.5+.5,d=(m[2]*x+m[6]*y+m[10]*z+m[14])*.5+.5;
  return sampleMap(u,v,d);
 }
 function sampleMap(u,v,d,slopeX=0,slopeY=0){
  if(u<0||u>=1||v<0||v>=1||d<0||d>1)return 1;
  const px=u*size-.5,py=v*size-.5,x=Math.floor(px),y=Math.floor(py);
  const fx=px-x,fy=py-y,bias=.00066;
  let blocked=0;
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){
   const xx=x+i,yy=y+j;
   if(xx<0||xx>=size||yy<0||yy>=size)continue;
   const receiver=d+slopeX*(i-fx)+slopeY*(j-fy);
   if(receiver>depth[yy*size+xx]+bias)blocked+=(i?fx:1-fx)*(j?fy:1-fy);
  }
  return 1-strength*blocked;
 }
 // Compose inverse view-projection with the light transform once per frame;
 // reconstruct light-space coordinates directly from each pixel's depth.
 function screenSampler(inverseVP,w,h,near=.12,far=360){
  const c=new Float64Array(16);for(let col=0;col<4;col++)for(let row=0;row<4;row++)for(let k=0;k<4;k++)c[col*4+row]+=m[k*4+row]*inverseVP[col*4+k];
  const A=(far+near)/(far-near),B=-2*far*near/(far-near),coeff=Array.from({length:3},(_,i)=>[2*c[i]/w,-2*c[4+i]/h,-c[i]+c[4+i]+A*c[8+i]+c[12+i],B*c[8+i]]);
  const a=coeff[0],b=coeff[1],d=coeff[2];
  let slopeX=0,slopeY=0;
  const sampler=(x,y,invDepth)=>{
   const z=1/invDepth,u=(a[0]*x+a[1]*y+a[2])*z+a[3],v=(b[0]*x+b[1]*y+b[2])*z+b[3],depth=(d[0]*x+d[1]*y+d[2])*z+d[3];
   return sampleMap(u*.5+.5,v*.5+.5,depth*.5+.5,slopeX,slopeY);
  };
  // Neighbouring samples of a sloping wall or porch lie at different depths.
  // Correct each tap in light space before filtering, including mirrored views.
  const axis=Array.from({length:3},(_,i)=>{
   const square=m[i]*m[i]+m[i+4]*m[i+4]+m[i+8]*m[i+8];
   return [m[i]/square,m[i+4]/square,m[i+8]/square];
  });
  const minimumDepthAxis=.10*Math.hypot(...axis[2]);
  sampler.setNormal=(x,y,z)=>{
   const dot=row=>row[0]*x+row[1]*y+row[2]*z;
   const denom=dot(axis[2]);
   const divisor=size*(denom<0?-1:1)*Math.max(Math.abs(denom),minimumDepthAxis);
   slopeX=-dot(axis[0])/divisor;slopeY=-dot(axis[1])/divisor;
  };
  return sampler;
 }
 cache={key,size,strength,matrix:m,sources:meshes.map(mesh=>({mesh,raw:mesh.raw})),depth,triangles,fragments,sample:lightSample,screenSampler};return cache;
}
root.HopeSunShadowFallback={build,clear(){cache=null;stationaryCache=null;}};
})(typeof window!=='undefined'?window:globalThis);

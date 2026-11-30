/* Conservative camera culling for Canvas and WebGL. Off-screen objects still cast shadows. */
(function(root){'use strict';
let boxes=new WeakMap(),treeChunks=new WeakMap();
const chunkLength=96*18; // 96 triangles with six floats per vertex.
function chunkBounds(raw){
 let cached=treeChunks.get(raw);if(cached)return cached;
 cached=[];
 for(let start=0;start<raw.length;start+=chunkLength){
  const end=Math.min(start+chunkLength,raw.length);
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
  for(let i=start;i<end;i+=6){
   const x=raw[i],y=raw[i+1],z=raw[i+2];
   x0=Math.min(x0,x);y0=Math.min(y0,y);z0=Math.min(z0,z);
   x1=Math.max(x1,x);y1=Math.max(y1,y);z1=Math.max(z1,z);
  }
  cached.push({x0,y0,z0,x1,y1,z1,start,end});
 }
 treeChunks.set(raw,cached);return cached;
}
function moving(mesh){
 return !!(mesh.hopeRain||mesh.hopeAirflow||mesh.hopeEvacuation||mesh.hopeLivingSchool||mesh.hopeConstructionInscription||mesh.hopeSupport);
}
function bounds(mesh){
 const raw=mesh?.raw,stride=mesh?.kind==='line'?3:6;if(!raw||typeof raw!=='object'||!raw.length)return null;
 const dynamic=moving(mesh);
 let box=dynamic?null:boxes.get(raw);if(box&&box.stride===stride&&box.length===raw.length)return box;
 let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
 for(let i=0;i+2<raw.length;i+=stride){const x=raw[i],y=raw[i+1],z=raw[i+2];if(!Number.isFinite(x+y+z))return null;x0=Math.min(x0,x);y0=Math.min(y0,y);z0=Math.min(z0,z);x1=Math.max(x1,x);y1=Math.max(y1,y);z1=Math.max(z1,z);}
 box={x0,y0,z0,x1,y1,z1,stride,length:raw.length};if(!dynamic)boxes.set(raw,box);return box;
}
function frame(matrix,width,height,renderer,region){
 const m=matrix;if(!m||m.length!==16||!Array.from(m).every(Number.isFinite)||!(width>0&&height>0))return null;
 // Keep four pixels of padding so geometry touching the edge always passes.
 const left=(region?.left||0)-4,right=(region?.right??width)+4,top=(region?.top||0)-4,bottom=(region?.bottom??height)+4,planes=[];
 for(const [row,scale,sign]of [[0,1-2*left/width,1],[0,2*right/width-1,-1],[1,2*bottom/height-1,1],[1,1-2*top/height,-1]])planes.push([scale*m[3]+sign*m[row],scale*m[7]+sign*m[4+row],scale*m[11]+sign*m[8+row],scale*m[15]+sign*m[12+row]]);
 const gpu=renderer==='webgl';
 // WebGL clips exactly at its projection near plane. Canvas also clips w below .15.
 if(!gpu)planes.push([m[3],m[7],m[11],m[15]-.15]);
 planes.push([m[2]+m[3],m[6]+m[7],m[10]+m[11],m[14]+m[15]]);
 function inside(b){
  if(!b)return true;
  for(const [x,y,z,d] of planes){
   const maximum=x*(x>=0?b.x1:b.x0)+y*(y>=0?b.y1:b.y0)+z*(z>=0?b.z1:b.z0)+d;
   if(maximum< -1e-7)return false;
  }
  return true;
 }
 // On GPU the main win is avoiding hundreds of material binds and draw calls.
 // Bound the initial CPU cost. A large unindexed batch or an animated mesh can
 // always be submitted normally; the GPU clips it exactly as before.
 let vertexBudget=24000;
 function intersects(mesh){
  if(!gpu)return inside(bounds(mesh));
  if(!mesh?.raw||moving(mesh))return true;
  let box=boxes.get(mesh.raw);
  if(!box){
   const known=mesh.v8Bounds;
   if(known){
    const {min,max}=known;
    if(!min||!max)return true;
    box={x0:min[0],y0:min[1],z0:min[2],x1:max[0],y1:max[1],z1:max[2]};
   }else{
    const vertices=mesh.raw.length/(mesh.kind==='line'?3:6);
    if(vertices>4096||vertices>vertexBudget)return true;
    vertexBudget-=vertices;
    box=bounds(mesh);
   }
  }
  return inside(box);
 }
 const projected=new Float64Array(9);
 function projectTriangles(mesh,ranges,faces,clipNear,minimumArea=.1){
  // Avoid allocating three input arrays and three projected points for every
  // triangle. Only visible faces and triangles crossing the near plane need
  // their own output objects. Keep exactly the same face order and metadata.
  const raw=mesh.raw;
  const x0=m[0],x1=m[4],x2=m[8],x3=m[12];
  const y0=m[1],y1=m[5],y2=m[9],y3=m[13];
  const w0=m[3],w1=m[7],w2=m[11],w3=m[15];
  const z0=m[2],z1=m[6],z2=m[10],z3=m[14];
  function push(k,px,py,pw,qx,qy,qw,rx,ry,rw){
   if(Math.max(px,qx,rx)<left||Math.min(px,qx,rx)>right||Math.max(py,qy,ry)<top||Math.min(py,qy,ry)>bottom)return;
   if(Math.abs((qx-px)*(ry-py)-(rx-px)*(qy-py))<minimumArea)return;
   faces.push([Math.max(pw,qw,rw),px,py,qx,qy,rx,ry,mesh,raw[k+3],raw[k+4],raw[k+5],
    (raw[k]+raw[k+6]+raw[k+12])/3,(raw[k+1]+raw[k+7]+raw[k+13])/3,
    (raw[k+2]+raw[k+8]+raw[k+14])/3,0,pw,qw,rw,k]);
  }
  for(let i=0;i<ranges.length;i+=2)for(let k=ranges[i],end=ranges[i+1];k<end;k+=18){
   for(let j=0;j<3;j++){
    const a=k+6*j,b=3*j;
    const x=raw[a],y=raw[a+1],z=raw[a+2];
    const w=w0*x+w1*y+w2*z+w3;
    projected[b+2]=w;
    if(w<.16)continue;
    const u=(x0*x+x1*y+x2*z+x3)/w,v=(y0*x+y1*y+y2*z+y3)/w;
    projected[b]=(u*.5+.5)*width;
    projected[b+1]=(1-(v*.5+.5))*height;
   }
   const pw=projected[2],qw=projected[5],rw=projected[8];
   if(pw<.16||qw<.16||rw<.16){
    if(pw<.15&&qw<.15&&rw<.15)continue;
    const clip=[];
    for(let j=0;j<3;j++){
     const a=k+6*j,x=raw[a],y=raw[a+1],z=raw[a+2];
     clip.push([x0*x+x1*y+x2*z+x3,y0*x+y1*y+y2*z+y3,z0*x+z1*y+z2*z+z3,projected[j*3+2]]);
    }
    const points=clipNear(clip);
    for(let j=1;j+1<points.length;j++){
     const p=points[0],q=points[j],r=points[j+1];
     push(k,p.x,p.y,p.z,q.x,q.y,q.z,r.x,r.y,r.z);
    }
   }else{
    push(k,projected[0],projected[1],pw,projected[3],projected[4],qw,projected[6],projected[7],rw);
   }
  }
 }
 return {
  intersects,
  projectTriangles,
  treeRanges(mesh){
   // Tree inventory geometry is static and stored by tree within each large material batch.
   // Preserve input order, including ties, and merge neighbouring visible ranges.
   if(!mesh.v14Tree||mesh.cat!=='trees'||mesh.raw.length<4*chunkLength)return null;
   const ranges=[];
   for(const b of chunkBounds(mesh.raw))if(inside(b)){
    if(ranges.length&&ranges[ranges.length-1]===b.start)ranges[ranges.length-1]=b.end;
    else ranges.push(b.start,b.end);
   }
   return ranges;
  }
 };
}
root.HopeCpuVisibility={frame,clear(){boxes=new WeakMap();treeChunks=new WeakMap();}};
})(typeof window!=='undefined'?window:globalThis);

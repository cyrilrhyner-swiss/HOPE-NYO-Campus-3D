/* Conservative Canvas broad phase. Reject only whole meshes outside one camera
   half-space. Solar casters are selected independently of this camera filter. */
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
function bounds(mesh){
 const raw=mesh?.raw,stride=mesh?.kind==='line'?3:6;if(!raw||typeof raw!=='object'||!raw.length)return null;
 const dynamic=!!(mesh.hopeRain||mesh.hopeAirflow||mesh.hopeEvacuation||mesh.hopeLivingSchool||mesh.hopeConstructionInscription||mesh.hopeSupport);
 let box=dynamic?null:boxes.get(raw);if(box&&box.stride===stride&&box.length===raw.length)return box;
 let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
 for(let i=0;i+2<raw.length;i+=stride){const x=raw[i],y=raw[i+1],z=raw[i+2];if(!Number.isFinite(x+y+z))return null;x0=Math.min(x0,x);y0=Math.min(y0,y);z0=Math.min(z0,z);x1=Math.max(x1,x);y1=Math.max(y1,y);z1=Math.max(z1,z);}
 box={x0,y0,z0,x1,y1,z1,stride,length:raw.length};if(!dynamic)boxes.set(raw,box);return box;
}
function frame(matrix,width,height){
 const m=matrix;if(!m||m.length!==16||!Array.from(m).every(Number.isFinite)||!(width>0&&height>0))return null;
 // Retain the renderer's four-pixel viewport padding. Deliberately no far
 // plane: the existing Canvas renderer does not discard distant triangles.
 const mx=1+8/width,my=1+8/height,planes=[];
 for(const [row,scale,sign]of [[0,mx,1],[0,mx,-1],[1,my,1],[1,my,-1]])planes.push([scale*m[3]+sign*m[row],scale*m[7]+sign*m[4+row],scale*m[11]+sign*m[8+row],scale*m[15]+sign*m[12+row]]);
 planes.push([m[3],m[7],m[11],m[15]-.15]);
 planes.push([m[2]+m[3],m[6]+m[7],m[10]+m[11],m[14]+m[15]]);
 function inside(b){
  if(!b)return true;
  for(const [x,y,z,d] of planes){
   const maximum=x*(x>=0?b.x1:b.x0)+y*(y>=0?b.y1:b.y0)+z*(z>=0?b.z1:b.z0)+d;
   if(maximum< -1e-7)return false;
  }
  return true;
 }
 return {
  intersects(mesh){return inside(bounds(mesh));},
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

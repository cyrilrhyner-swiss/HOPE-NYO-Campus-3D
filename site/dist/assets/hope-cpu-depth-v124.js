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
 const brick={width:256,height:128,levels:[]},ribs={width:256,height:1,levels:[]},chalk={width:128,height:128,levels:[]};
 const clay=new Float32Array(256*128),metal=new Float32Array(256),board=new Float32Array(128*128);
 const hash=(x,y)=>{let n=(Math.imul(x+17,374761393)+Math.imul(y+31,668265263))|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
 const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
 for(let y=0;y<128;y++)for(let x=0;x<256;x++){
  const v=(y+.5)*.36/128,u=(x+.5)*.92/256,course=Math.floor(v/.09),shift=(course%2)*.115,bx=u+shift,index=Math.floor(bx/.23),cellX=bx-index*.23,cellY=v-course*.09;
  const edge=Math.min(cellX,.23-cellX,cellY,.09-cellY),mortar=1-smooth(.003,.007,edge),grain=(hash(x,y)-.5)*.035,tone=.85+.29*hash(index%4,course);
  clay[y*256+x]=(tone+grain)*(1-mortar)+.57*mortar;
 }
 for(let x=0;x<256;x++)metal[x]=Math.cos((x+.5)/256*Math.PI*16);
 const noise=(x,y,nx,ny)=>{
  const xx=x*nx/128,yy=y*ny/128,a=Math.floor(xx),b=Math.floor(yy);
  const u=smooth(0,1,xx-a),v=smooth(0,1,yy-b);
  const at=(i,j)=>hash(i%nx+71,j%ny+97);
  return (1-v)*((1-u)*at(a,b)+u*at(a+1,b))+v*((1-u)*at(a,b+1)+u*at(a+1,b+1));
 };
 for(let y=0;y<128;y++)for(let x=0;x<128;x++)
  board[y*128+x]=.88+.17*noise(x,y,8,10)+.14*noise(x,y,4,31)+.03*(hash(x+27,y+13)-.5);

 function mip(tile,first){tile.levels.push(first);let w=tile.width,h=tile.height;while(w>1||h>1){const nw=Math.max(1,w>>1),nh=Math.max(1,h>>1),last=tile.levels.at(-1),next=new Float32Array(nw*nh);for(let y=0;y<nh;y++)for(let x=0;x<nw;x++){const x0=x*2,y0=Math.min(h-1,y*2),x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1);next[y*nw+x]=(last[y0*w+x0]+last[y0*w+x1]+last[y1*w+x0]+last[y1*w+x1])*.25;}tile.levels.push(next);w=nw;h=nh;}}
 mip(brick,clay);mip(ribs,metal);mip(chalk,board);return materialTiles={brick,ribs,chalk};
}
// Fast software mode uses 4-bit, area-filtered crops of the very same rectified
// A, B and store photographs used for Full. Each is the central half in each
// axis of its original tile, reduced to 64×32 and quantized to 16 RGB colors.
const fastClaySwatches=[{"period":[1.26,0.49],"palette":[243,225,191,238,218,185,236,213,177,229,211,179,228,206,172,227,197,158,216,196,165,207,187,156,197,173,140,178,160,131,166,144,115,153,135,109,144,125,98,131,112,87,117,99,76,103,84,63],"indices":"d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3dw=="},{"period":[1.56,0.875],"palette":[252,236,205,245,219,187,236,204,172,223,196,165,212,184,154,205,174,143,193,170,141,189,163,134,184,156,128,180,150,121,171,148,120,169,143,115,167,139,111,160,136,109,157,131,104,149,123,97],"indices":"d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3dw=="},{"period":[0.735,0.89],"palette":[250,229,189,242,209,169,238,194,151,222,190,152,222,178,137,217,168,128,201,170,135,195,159,125,192,152,117,186,141,107,174,142,112,169,133,103,166,125,94,156,122,93,151,113,84,137,100,71],"indices":"d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3d3dw=="}];
function fastClayLevels(swatch){
 if(swatch.levels)return swatch.levels;
 const bytes=atob(swatch.indices),palette=swatch.palette,w0=64,h0=32;
 const levels=[],base=new Float32Array(w0*h0*3),mean=[0,0,0];
 for(let i=0;i<w0*h0;i++){
  const b=bytes.charCodeAt(i>>1),p=3*((i&1)?b&15:b>>4);
  for(let k=0;k<3;k++){base[i*3+k]=palette[p+k];mean[k]+=palette[p+k];}
 }
 for(let i=0;i<base.length;i++)base[i]*=(w0*h0)/mean[i%3];
 let w=w0,h=h0,data=base;levels.push(data);
 while(h>2){
  const nw=w>>1,nh=h>>1,next=new Float32Array(nw*nh*3);
  for(let y=0;y<nh;y++)for(let x=0;x<nw;x++)for(let k=0;k<3;k++){
   const p=3*(2*y*w+2*x)+k;
   next[3*(y*nw+x)+k]=(data[p]+data[p+3]+data[p+3*w]+data[p+3*w+3])*.25;
  }
  w=nw;h=nh;data=next;levels.push(data);
 }
 swatch.levels=levels;return levels;
}
const fastClayTextures=new WeakMap();
function fastClayTexture(gl,swatch){
 let cache=fastClayTextures.get(gl);
 if(!cache){cache=new Map();fastClayTextures.set(gl,cache);}
 if(cache.has(swatch))return cache.get(swatch);
 const texture=gl.createTexture();
 if(!texture)return null;
 const levels=fastClayLevels(swatch),ratios=levels[0],pixels=new Uint8ClampedArray(64*32*4);
 for(let i=0;i<64*32;i++){
  for(let k=0;k<3;k++)pixels[4*i+k]=128*ratios[3*i+k];
  pixels[4*i+3]=255;
 }
 gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,64,32,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
 for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.MIRRORED_REPEAT);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.generateMipmap(gl.TEXTURE_2D);
 cache.set(swatch,texture);
 return texture;
}
const fastClayProfiles=[];
function registerFastClay(scene){
 if(!scene?.meshes)return;
 const primary=scene.meshes.find(o=>o.id==='EX-Bwall'&&!o.hidden),nursery=scene.meshes.find(o=>o.id==='EX-Awall'&&!o.hidden);
 const stores=scene.meshes.filter(o=>!o.hidden&&/^R28-STORAGE-WALL-(?:L|R|HIGH)$/.test(o.id));
 function profile(index,meshes){
  if(!meshes.length||meshes.some(o=>!o?.raw))return null;
  const bounds=[Infinity,Infinity,-Infinity,-Infinity];
  for(const o of meshes)for(let i=0;i<o.raw.length;i+=6){
   const x=o.raw[i],z=o.raw[i+2];bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],z);
   bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],z);
  }
  const style={bounds,swatch:fastClaySwatches[index],index:fastClayProfiles.length};
  fastClayProfiles.push(style);return style;
 }
 const A=profile(0,[nursery]),B=profile(1,[primary]),S=profile(2,stores);
 const front=/^V49-STORAGE-(?:FRONT-PIER-.+|WINDOW-[^ ]+-(?:UPPER|LOWER)|DOOR-LINTEL)$/;
 const frontWalls=scene.meshes.filter(o=>!o.hidden&&front.test(o.id));
 const storefront=profile(2,frontWalls);
 if(storefront)storefront.bounds=[Infinity,storefront.bounds[1],Infinity,Infinity];
 for(const o of scene.meshes){
  if(o.hidden)continue;
  if(/^(?:EX-Awall|EX-A-V21-REAR-CLASSROOM-WALL|EX-A-V9-OFFICE-CORRECTED-UPPER-WALL|V56-A-END-INFILL-(?:HIGH|LOW))$/.test(o.id))o.hopeFastClay=A;
  else if(/^(?:EX-Bwall|EX-B-HIGH-WALL-TRAPEZOIDS|V56-B-END-INFILL-(?:HIGH|LOW))$/.test(o.id))o.hopeFastClay=B;
  else if(/^R28-STORAGE-WALL-(?:L|R|HIGH)$/.test(o.id))o.hopeFastClay=S;
  else if(front.test(o.id))o.hopeFastClay=storefront;
 }
}
function prepareFastClay(options,w,h){
 if(!options?.fast||!options.inverseVP||!options.eye||options.materialTextures===false||!fastClayProfiles.length)return null;
 const eye=options.eye,planes=fastClayProfiles.map(({bounds:b})=>{
  const x=Number.isFinite(b[0])&&eye[0]<b[0]+.002?b[0]:Number.isFinite(b[2])&&eye[0]>b[2]-.002?b[2]:NaN;
  const z=Number.isFinite(b[1])&&eye[2]<b[1]+.002?b[1]:Number.isFinite(b[3])&&eye[2]>b[3]-.002?b[3]:NaN;
  return Number.isFinite(x)||Number.isFinite(z)?[x,z]:null;
 });
 const inv=options.inverseVP,near=options.near||.12,far=options.far||360,A=(far+near)/(far-near),B=-2*far*near/(far-near);
 const axes=[0,1,2].map(i=>[2*inv[i]/w,-2*inv[4+i]/h,-inv[i]+inv[4+i]+A*inv[8+i]+inv[12+i],B*inv[8+i]]);
 return {planes,axes};
}
function fastClay(f,frame,dx,dy){
 const style=f[7].hopeFastClay,planes=frame.planes[style.index];
 if(!planes||Math.abs(f[9])>.1)return null;
 const alongZ=Math.abs(f[8])>.96;
 if(!alongZ&&Math.abs(f[10])<.96)return null;
 const axis=alongZ?2:0;
 if(!(Math.abs(f[alongZ?11:13]-planes[alongZ?0:1])<.020))return null;
 const u=frame.axes[axis],v=frame.axes[1],s=style.swatch;
 const z=3/(1/f[15]+1/f[16]+1/f[17]),p=f[11+axis]-u[3],q=f[12]-v[3];
 const ux=64/s.period[0],vy=32/s.period[1];
 const footprint=z*Math.max(Math.hypot((u[0]-p*dx)*ux,(v[0]-q*dx)*vy),Math.hypot((u[1]-p*dy)*ux,(v[1]-q*dy)*vy));
 const level=Math.max(0,Math.floor(Math.log2(Math.max(1,footprint))+.45));
 if(level>3)return null;
 return {u,v,periodU:s.period[0],periodV:-s.period[1],tw:64>>level,th:32>>level,data:fastClayLevels(s)[level],grid:true,mirror:true,rgb:true};
}

function surface(f,options,w,h,materials,storageBrick=false){
 if(!storageBrick&&f[7].hopeMeasuredSurface){const measured=root.HopeMeasuredMaterials?.cpu(f,options,w,h);if(measured)return measured;}
 if(f[7].hopeCanopy)return root.HopeCampusCanopies?.cpuSurface(f,options,w,h)||null;
 if(f[7].hopeGroundFinish)return root.HopeGroundFinishes?.cpuSurface(f,options,w,h)||null;
 if(f[7].hopeRoomFinish && options?.materialTextures!==false)return root.HopeRoomSurfaces?.cpu(f,options,w,h)||null;
 if(!options?.inverseVP||!options.material)return null;
 const o=f[7];let m=materials.get(o);if(m===undefined){m=options.material(o);materials.set(o,m);}if(storageBrick)m=17;
 if(o.hopeExteriorFinish){const finish=root.HopeClassroomExteriorFinishes?.cpuSurface(f,options,w,h);if(finish)return finish;}
 const brick=[1,11,17,20].includes(m)&&Math.abs(f[9])<.65,metal=[3,15].includes(m)||(m===2&&o.roof&&/soffit|underside/i.test(o.id));
 const chalk=m===33&&Math.abs(f[10])>.95;
 if(!brick&&!metal&&!chalk)return null;
 const inv=options.inverseVP,near=options.near||.12,far=options.far||360,A=(far+near)/(far-near),B=-2*far*near/(far-near);
 const axis=chalk?0:brick?(Math.abs(f[8])>Math.abs(f[10])?2:0):(Math.abs(f[10])>.08&&Math.abs(f[9])>.65?0:2);
 const coefficients=j=>[2*inv[j]/w,-2*inv[4+j]/h,-inv[j]+inv[4+j]+A*inv[8+j]+inv[12+j],B*inv[8+j]];
 const u=coefficients(axis),v=coefficients(1),all=tiles(),tile=chalk?all.chalk:brick?all.brick:all.ribs;
 const grid=chalk||brick,periodU=chalk?2.45:brick?.92:.608,periodV=chalk?1.30:brick?.36:1;
 // Estimate the projected texel footprint at the nearest vertex; average
 // progressively smaller tiles as courses/ribs become too small to resolve.
 const distance=Math.min(f[15],f[16],f[17]),footprint=Math.max(Math.hypot(u[0],v[0]),Math.hypot(u[1],v[1]))*distance;
 const level=Math.max(0,Math.min(tile.levels.length-1,Math.floor(Math.log2(Math.max(1,footprint*Math.max(tile.width/periodU,grid?tile.height/periodV:0))))));
 const tw=Math.max(1,tile.width>>level),th=Math.max(1,tile.height>>level);
 return {u,v,periodU,periodV,tw,th,data:tile.levels[level],grid,strength:m===15?.009:metal?.035:1};
}

// Soften only the corners of single-sampled diagonal steps. The color and
// depth arrays are separate: transparent surfaces and fine lines still test
// against the original, unfiltered opaque geometry.
function softenDiagonalSteps(image,depth,w,h,pixels){
 if(!pixels||w<5||h<5)return;
 const data=image.data,stride=w*4,abs=Math.abs;
 const luminance=i=>data[i]+2*data[i+1]+data[i+2];
 const alike=(a,b)=>abs(data[a]-data[b])<=28&&abs(data[a+1]-data[b+1])<=28&&abs(data[a+2]-data[b+2])<=28;
 // Keep two rows pending while neighboring pixels still need their original colors.
 // Keep sparse corrections, instead of duplicating and filtering the image.
 const corrections=Array.from({length:3},()=>({indices:new Int32Array(w),colors:new Uint32Array(w),count:0}));
 const rgba=new Uint8ClampedArray(4),packed=new Uint32Array(rgba.buffer);
 rgba[3]=255;
 function apply(row){
  for(let i=0;i<row.count;i++)pixels[row.indices[i]]=row.colors[i];
  row.count=0;
 }
 for(let y=2;y<h-2;y++){
  const slot=y%3,row=corrections[slot];
  for(let index=y*w+2,end=(y+1)*w-2;index<end;index++){
   // Pixels in the same 5-bit-wide channel bins cannot clear the contrast threshold.
   if(!((pixels[index-1]^pixels[index+1])&0xe0e0e0)||!((pixels[index-w]^pixels[index+w])&0xe0e0e0))continue;
   if(!depth[index]&&!depth[index-1]&&!depth[index+1])continue;
   const c=index*4,l=c-4,r=c+4,n=c-stride,s=c+stride;
   const left=luminance(l),right=luminance(r);
   if(abs(left-right)<180)continue;
   const north=luminance(n),south=luminance(s);
   if(abs(north-south)<180)continue;
   const center=luminance(c);
   const dx=abs(left-center)<abs(right-center)?-4:4;
   const dy=abs(north-center)<abs(south-center)?-stride:stride;
   const edge=c-dx,other=c-dy;
   if(data[c+3]!==255||data[edge+3]!==255||data[other+3]!==255)continue;
   if(!alike(c,c+dx)||!alike(c,c+dy)||!alike(edge,other))continue;
   // A two-pixel diagonal stripe has no solid interior behind the corner.
   // A square corner has neither adjacent continuation along its diagonal.
   if(!alike(c,c+dx+dy)||!alike(edge,c-dx-dy))continue;
   if(!alike(edge,c-2*dx-dy)&&!alike(edge,c-dx-2*dy))continue;
   if(!alike(c,c+2*dx+dy)&&!alike(c,c+dx+2*dy))continue;
   const continuations=Number(alike(c,c-dx+dy))+Number(alike(c,c+dx-dy));
   if(!continuations)continue;
   const fraction=continuations===2?.20:.14;
   for(let ch=0;ch<3;ch++)
    rgba[ch]=data[c+ch]+((data[edge+ch]+data[other+ch])*.5-data[c+ch])*fraction;
   row.indices[row.count]=index;row.colors[row.count++]=packed[0];
  }
  apply(corrections[(slot+1)%3]);
 }
 for(const row of corrections)apply(row);
}
const depthByContext=new WeakMap();
function frameDepth(ctx,size,reuse){
 if(!reuse)return new Float32Array(size);
 let depth=depthByContext.get(ctx);
 if(depth?.length===size)depth.fill(0);
 else{depth=new Float32Array(size);depthByContext.set(ctx,depth);}
 return depth;
}
function render(ctx,w,h,sw,sh,faces,alpha,color,options){
 const image=ctx.getImageData(0,0,w,h),data=image.data,depth=frameDepth(ctx,w*h,options?.reuseDepth),sx=w/sw,sy=h/sh,trans=[],opacity=new Map(),materials=new Map(),pixels=data.byteOffset%4===0?new Uint32Array(data.buffer,data.byteOffset,w*h):null,rgba=new Uint8ClampedArray(4),packed=new Uint32Array(rgba.buffer);rgba[3]=255;
 const buckets=Array.from({length:64},()=>[]);
 for(const f of faces){
  let a=opacity.get(f[7]);if(a===undefined){a=alpha(f[7],true);opacity.set(f[7],a);}
  if(!(a>0)||!Number.isFinite(f[15]+f[16]+f[17]))continue;
  const entry=[f,a];
  if(a<.999){trans.push(entry);continue;}
  const near=Math.min(f[15],f[16],f[17]);
  buckets[Math.max(0,Math.min(63,Math.floor(near*2)))].push(entry);
 }
 const pattern=/[\d.]+/g,fast=prepareFastClay(options,w,h);
 const rainMask=options?.rainMask,wet=options?.rainWetness||0;
 const wetR=1-.34*wet,wetG=1-.29*wet,wetB=1-.27*wet;
 let exposedGround=null;
 if(rainMask&&wet&&options.inverseVP){
  const m=options.inverseVP,near=options.near||.12,far=options.far||360,A=(far+near)/(far-near),B=-2*far*near/(far-near);
  const axis=(j,origin)=>[2*m[j]/(w*rainMask.step),-2*m[4+j]/(h*rainMask.step),
   (-m[j]+m[4+j]+A*m[8+j]+m[12+j])/rainMask.step,(B*m[8+j]-origin)/rainMask.step];
  const u=axis(0,rainMask.x0),v=axis(2,rainMask.z0),size=rainMask.size;
  exposedGround=(x,y,z)=>{
   const ix=Math.floor((u[0]*x+u[1]*y+u[2])/z+u[3]),iz=Math.floor((v[0]*x+v[1]*y+v[2])/z+v[3]);
   return ix<0||iz<0||ix>=size||iz>=size||!rainMask.pixels[iz*size+ix];
  };
 }
 // One row per contrast level, shared by all soffit triangles of the same
 // colour in this frame. Packed colours avoid four float conversions per pixel.
 const roofPalettes=new Map();
 function roofPalette(sheet,r,g,b){
  const key=((r*256+g)*256+b)*8+sheet.periodU;
  let table=roofPalettes.get(key);if(table)return table;
  table=new Uint32Array(256*9);
  for(let phase=0;phase<256;phase++){
   const at=phase*sheet.tw/256-.5,lo=Math.floor(at),t=at-lo;
   const sample=sheet.data[lo&(sheet.tw-1)]*(1-t)+sheet.data[(lo+1)&(sheet.tw-1)]*t;
   for(let contrast=0;contrast<=8;contrast++){
    const factor=sheet.ridgeMean+(sample-sheet.ridgeMean)*contrast/8;
    rgba[0]=r*factor;rgba[1]=g*factor;rgba[2]=b*factor;
    table[contrast*256+phase]=packed[0];
   }
  }
  roofPalettes.set(key,table);return table;
 }

 // Compute horizontal barycentric coverage once per scanline.
 const span=[0,0],weights=[0,0,0];
 function coveredSpan(u,v,gradients,last){
  weights[0]=u;weights[1]=v;weights[2]=1-u-v;
  let first=0;
  for(let i=0;i<3;i++){
   const slope=gradients[i],distance=-.000001-weights[i];
   if(slope>0)first=Math.max(first,Math.ceil(distance/slope));
   else if(slope<0)last=Math.min(last,Math.floor(distance/slope));
   else if(distance>0)return false;
  }
  span[0]=first;span[1]=last;
  return first<=last;
 }
 function fastRoofTriangle(f,finish,left,right,top,bottom){
  // Intersect each scanline with the triangle once. Use the same reciprocal
  // depth and coverage tolerance as the general rasterizer. Perspective and
  // rib filtering are evaluated at short span boundaries, then interpolated.
  const x2=f[5]*sx,y2=f[6]*sy,y1=f[4]*sy,y0=f[2]*sy,x1=f[3]*sx,x0=f[1]*sx;
  const inv=1/((y1-y2)*(x0-x2)+(x2-x1)*(y0-y2));
  const du=(y1-y2)*inv,dv=(y2-y0)*inv,d0=1/f[15],d1=1/f[16],d2=1/f[17];
  const invDepthDx=(d0-d2)*du+(d1-d2)*dv;
  const invDepthDy=((d0-d2)*(x2-x1)+(d1-d2)*(x0-x2))*inv;
  const rgb=color(f[7],f[8],f[9],f[10],f[11],f[12],f[13]).match(pattern);
  if(!rgb||rgb.length<3)return;
  const table=roofPalette(finish,+rgb[0],+rgb[1],+rgb[2]),axis=finish.u;
  const stepU=axis[0]/finish.periodU,stepV=axis[1]/finish.periodU,offset=axis[3]/finish.periodU;
  const gradients=[du,dv,-du-dv];
  for(let y=top;y<=bottom;y++){
   const u=((y1-y2)*(left+.5-x2)+(x2-x1)*(y+.5-y2))*inv;
   const v=((y2-y0)*(left+.5-x2)+(x0-x2)*(y+.5-y2))*inv;
   if(!coveredSpan(u,v,gradients,right-left))continue;
   const [from,to]=span;
   let x=left+from,z=u*d0+v*d1+(1-u-v)*d2+from*invDepthDx;
   const last=left+to;
   let numerator=((x+.5)*axis[0]+(y+.5)*axis[1]+axis[2])/finish.periodU;
   while(x<=last){
    // Limit relative perspective change across a span near the camera.
    const length=Math.min(16,last-x+1,Math.max(1,Math.floor(.05*z/(Math.abs(invDepthDx)+1e-14))));
    const centre=numerator/z,dx=(stepU-centre*invDepthDx)/z,dy=(stepV-centre*invDepthDy)/z;
    const gain=Math.max(0,Math.min(1,(.5-Math.abs(dx)-Math.abs(dy))/.32)),row=Math.round(gain*8)*256;
    const nextZ=z+length*invDepthDx,nextNumerator=numerator+length*stepU;
    // Keep phase positive over the span for cheap integer indexing.
    const cycle=centre+offset;
    let phase=(cycle-Math.floor(cycle))*256+4096.5;
    const step=(nextNumerator/nextZ-centre)*256/length;
    for(let di=y*w+x,stop=di+length;di<stop;di++,z+=invDepthDx,phase+=step){
     if(z>=depth[di]-1e-7){depth[di]=z;pixels[di]=table[row+(phase&255)];}
    }
    z=nextZ;numerator=nextNumerator;x+=length;
   }
  }
 }
 // Walk only the covered span of large solid triangles. On phone-sized
 // buffers, a long roof or wall often spans tens of thousands of pixels.
 // Reciprocal depth and coverage use the same viewport tolerance as below.
 function fastSolidTriangle(f,left,right,top,bottom,du,dv,inv,invDepthDx,rainGround){
  const x0=f[1]*sx,y0=f[2]*sy,x1=f[3]*sx,y1=f[4]*sy,x2=f[5]*sx,y2=f[6]*sy;
  const d0=1/f[15],d1=1/f[16],d2=1/f[17],gradients=[du,dv,-du-dv];
  let solid,damp,shaded=false;
  for(let y=top;y<=bottom;y++){
   const u=((y1-y2)*(left+.5-x2)+(x2-x1)*(y+.5-y2))*inv;
   const v=((y2-y0)*(left+.5-x2)+(x0-x2)*(y+.5-y2))*inv;
   const q=1-u-v;
   if(!coveredSpan(u,v,gradients,right-left))continue;
   const [from,to]=span;
   let z=u*d0+v*d1+q*d2+from*invDepthDx;
   for(let i=y*w+left+from,last=y*w+left+to;i<=last;i++,z+=invDepthDx){
    if(z<depth[i]-1e-7)continue;
    if(!shaded){
     const rgb=color(f[7],f[8],f[9],f[10],f[11],f[12],f[13]).match(pattern);
     if(!rgb||rgb.length<3)return;
     rgba[0]=+rgb[0];rgba[1]=+rgb[1];rgba[2]=+rgb[2];solid=packed[0];shaded=true;
     if(rainGround){rgba[0]=+rgb[0]*wetR;rgba[1]=+rgb[1]*wetG;rgba[2]=+rgb[2]*wetB;damp=packed[0];}
    }
    depth[i]=z;pixels[i]=rainGround&&exposedGround(i-y*w+.5,y+.5,z)?damp:solid;
   }
  }
 }
 const shadow=options?.shadow?.screenSampler&&options?.inverseVP?options.shadow.screenSampler(options.inverseVP,w,h,options.near||.12,options.far||360):null;
 function triangle(entry,writeDepth){
  const f=entry[0],a=entry[1],x0=f[1]*sx,y0=f[2]*sy,x1=f[3]*sx,y1=f[4]*sy,x2=f[5]*sx,y2=f[6]*sy;
  const det=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);if(Math.abs(det)<.01)return;
  const left=Math.max(0,Math.floor(Math.min(x0,x1,x2))),right=Math.min(w-1,Math.ceil(Math.max(x0,x1,x2))),top=Math.max(0,Math.floor(Math.min(y0,y1,y2))),bottom=Math.min(h-1,Math.ceil(Math.max(y0,y1,y2)));if(left>right||top>bottom)return;
  let red,green,blue,shaded=false,solid=0;const detailedFinish=f[7].hopeClassroomSheet?root.HopeClassroomRoofSheets?.cpuSurface(f,options,w,h):options?.fast?null:surface(f,options,w,h,materials);
  const reflective=options?.fast?null:f[7].hopeWindowOptics?root.HopeWindowOptics?.cpuSurface(f,options,w,h):
   f[7].hopePolymer?root.HopeTankOptics?.sampler(f,options,w,h):null;
  const classroom=!options?.fast&&f[7].hopeClassroomDaylight?root.HopeClassroomDaylight?.sampler(f,options,w,h):null,indoorRGB=classroom?[0,0,0]:null;
  let skyShare=null;
  const d0=1/f[15],d1=1/f[16],d2=1/f[17],inv=1/det,du=(y1-y2)*inv,dv=(y2-y0)*inv;
  const invDepthDx=(d0-d2)*du+(d1-d2)*dv,invDepthDy=((d0-d2)*(x2-x1)+(d1-d2)*(x0-x2))*inv;
  const mesh=f[7],rainGround=exposedGround&&Math.abs(f[9])>.58&&(mesh.hopeGroundFinish||mesh.cat==='terrain'&&/^site-P_(?:CAMPUS|GRASS|FOREST)$/i.test(mesh.id));
  const storageBrick=options?.fast&&options.materialTextures!==false&&f[8]<-.9&&(mesh.id==='R28-STORAGE-WALL-L'||mesh.id==='V55-STORAGE-ROOF-WALL-INFILL-LEFT');
  const finish=storageBrick?surface(f,options,w,h,materials,true):fast&&f[7].hopeFastClay&&Math.abs(det)>1.5?fastClay(f,fast,invDepthDx,invDepthDy):detailedFinish;
  if(options?.fast&&!finish&&writeDepth&&pixels&&!shadow&&right-left>=24&&bottom-top>=8){
   fastSolidTriangle(f,left,right,top,bottom,du,dv,inv,invDepthDx,rainGround);
   return;
  }
  if(options?.fast&&finish?.ridges&&writeDepth&&pixels&&!shadow){
   fastRoofTriangle(f,finish,left,right,top,bottom);
   return;
  }
  for(let y=top;y<=bottom;y++){
   let u=((y1-y2)*(left+.5-x2)+(x2-x1)*(y+.5-y2))*inv,v=((y2-y0)*(left+.5-x2)+(x0-x2)*(y+.5-y2))*inv;
   let di=y*w+left;
   for(let x=left;x<=right;x++,di++,u+=du,v+=dv){const q=1-u-v;if(u<-.000001||v<-.000001||q<-.000001)continue;const z=u*d0+v*d1+q*d2;if(z<depth[di]-1e-7)continue;if(!shaded){shadow?.setNormal?.(f[8],f[9],f[10]);const c=color(f[7],f[8],f[9],f[10],f[11],f[12],f[13]).match(pattern);if(!c||c.length<3)return;red=+c[0];green=+c[1];blue=+c[2];
    if(classroom&&options.classroomLamps){
     const sky=color(f[7],f[8],f[9],f[10],f[11],f[12],f[13],true).match(pattern);
     skyShare=[Math.min(1,+sky[0]/Math.max(1,red)),Math.min(1,+sky[1]/Math.max(1,green)),Math.min(1,+sky[2]/Math.max(1,blue))];
    }
    rgba[0]=red;rgba[1]=green;rgba[2]=blue;solid=packed[0];shaded=true;}if(writeDepth&&!finish&&!reflective&&!shadow&&!classroom&&!rainGround&&pixels){depth[di]=z;pixels[di]=solid;continue;}const px=di*4;let r=red,g=green,b=blue;if(finish){const c=finish,u=((c.u[0]*(x+.5)+c.u[1]*(y+.5)+c.u[2])/z+c.u[3])/c.periodU,v=((c.v[0]*(x+.5)+c.v[1]*(y+.5)+c.v[2])/z+c.v[3])/c.periodV,tx=Math.floor(u*c.tw+1e-7),ty=c.grid?Math.floor(v*c.th+1e-7):0;
    let i=tx&(c.tw-1),j=ty&(c.th-1);
    if(c.mirror){if(tx&c.tw)i=c.tw-1-i;if(ty&c.th)j=c.th-1-j;}
    const index=j*c.tw+i;
    if(c.registered){
     // Bilinear sampling on filtered colour tiles; legitimate artwork clamps at its own edge.
     const fp=u*c.tw-.5,gp=v*c.th-.5,xp=Math.floor(fp),yp=Math.floor(gp),fx=fp-xp,fy=gp-yp;
     const address=(a,n)=>c.clampEdges?Math.max(0,Math.min(n-1,a)):(a&n)?n-1-(a&(n-1)):a&(n-1);
     const ax=address(xp,c.tw),bx=address(xp+1,c.tw),ay=address(yp,c.th)*c.tw,by=address(yp+1,c.th)*c.tw;
     const a0=4*(ax+ay),b0=4*(bx+ay),a1=4*(ax+by),b1=4*(bx+by),s=c.data;
     const ca=(1-fx)*(1-fy),cb=fx*(1-fy),cc=(1-fx)*fy,cd=fx*fy;
     r*=c.gain[0]*(s[a0]*ca+s[b0]*cb+s[a1]*cc+s[b1]*cd);
     g*=c.gain[1]*(s[a0+1]*ca+s[b0+1]*cb+s[a1+1]*cc+s[b1+1]*cd);
     b*=c.gain[2]*(s[a0+2]*ca+s[b0+2]*cb+s[a1+2]*cc+s[b1+2]*cd);
    }else if(c.canopyMips){
     const fx=c.tw*Math.abs(c.u[0]-(u-c.u[3])*invDepthDx)+c.th*Math.abs(c.v[0]-(v-c.v[3])*invDepthDx);
     const fy=c.tw*Math.abs(c.u[1]-(u-c.u[3])*invDepthDy)+c.th*Math.abs(c.v[1]-(v-c.v[3])*invDepthDy);
     const mip=c.canopyMips[Math.min(c.canopyMips.length-1,31-Math.clz32(Math.min(65535,Math.max(1,Math.max(fx,fy)/z))))];
     const ix=Math.max(0,Math.min(mip.width-1,Math.floor(u*mip.width))),iy=Math.max(0,Math.min(mip.height-1,Math.floor(v*mip.height))),j=(iy*mip.width+ix)*4;
     if(mip.pixels[j+3]<82)continue;
     r*=mip.pixels[j]/224;g*=mip.pixels[j+1]/224;b*=mip.pixels[j+2]/224;
    }else if(c.groundMips){
     // World-space texture footprint grows rapidly towards the horizon on a
     // single ground triangle. Choose its filtered level at this pixel.
     const centreU=u-c.u[3]/c.periodU,centreV=v-c.v[3]/c.periodV;
     const fx=Math.abs(c.u[0]/c.periodU-centreU*invDepthDx)+Math.abs(c.v[0]/c.periodV-centreV*invDepthDx);
     const fy=Math.abs(c.u[1]/c.periodU-centreU*invDepthDy)+Math.abs(c.v[1]/c.periodV-centreV*invDepthDy);
     const footprint=c.tw*Math.max(fx,fy)/z;
     const level=Math.min(c.groundMips.length-1,31-Math.clz32(Math.min(65535,Math.max(1,footprint*1.2))));
     const size=c.tw>>level,at=3*((Math.floor(v*size)&(size-1))*size+(Math.floor(u*size)&(size-1)));
     const mip=c.groundMips[level];
     r*=mip[at];g*=mip[at+1];b*=mip[at+2];
    }else if(c.ridges){
     // For a glancing canopy one screen pixel can cover several folds. Use the exact reciprocal-depth derivatives at this pixel.
     const centre=u-c.u[3]/c.periodU,dx=(c.u[0]/c.periodU-centre*invDepthDx)/z,dy=(c.u[1]/c.periodU-centre*invDepthDy)/z;
     const cyclesPerPixel=(c.cycles||8)*(Math.abs(dx)+Math.abs(dy)),gain=Math.max(0,Math.min(1,(.50-cyclesPerPixel)/.32));
     const xSample=u*c.tw-.5,left=Math.floor(xSample),frac=xSample-left;
     const rib=c.data[left&(c.tw-1)]*(1-frac)+c.data[(left+1)&(c.tw-1)]*frac;
     const factor=c.ridgeMean+gain*(rib-c.ridgeMean);r*=factor;g*=factor;b*=factor;
    }else if(c.linearWood){
     const tx=u*c.tw-.5,ty=v*c.th-.5,ix=Math.floor(tx),iy=Math.floor(ty),fx=tx-ix,fy=ty-iy;
     const left=ix&(c.tw-1),right=(ix+1)&(c.tw-1),above=(iy&(c.th-1))*c.tw,below=((iy+1)&(c.th-1))*c.tw;
     const top=c.data[above+left]*(1-fx)+c.data[above+right]*fx,bottom=c.data[below+left]*(1-fx)+c.data[below+right]*fx;
     const grain=top*(1-fy)+bottom*fy;r*=grain;g*=grain;b*=grain;
    }else if(c.rgb){r*=c.data[index*3];g*=c.data[index*3+1];b*=c.data[index*3+2];}
    else{const tone=c.data[index],factor=c.grid?tone:1+tone*c.strength;r*=factor;g*=factor;b*=factor;}
   }if(rainGround&&exposedGround(x+.5,y+.5,z)){r*=wetR;g*=wetG;b*=wetB;}
   if(classroom){indoorRGB[0]=r;indoorRGB[1]=g;indoorRGB[2]=b;classroom(x+.5,y+.5,z,indoorRGB,skyShare);r=indoorRGB[0];g=indoorRGB[1];b=indoorRGB[2];}if(shadow&&!f[7].hopeLightSpill&&!f[7].hopeFixture){const shade=shadow(x+.5,y+.5,z);r*=shade;g*=shade;b*=shade;}if(reflective){reflective(data,px,x+.5,y+.5,z,r,g,b,red);if(writeDepth)depth[di]=z;continue;}if(writeDepth){depth[di]=z;data[px]=r;data[px+1]=g;data[px+2]=b;data[px+3]=255;}else{const invA=1-a;data[px]=r*a+data[px]*invA;data[px+1]=g*a+data[px+1]*invA;data[px+2]=b*a+data[px+2]*invA;data[px+3]=255;}}
  }
 }
 // Near-first buckets make hidden fragments cheap while per-pixel depth
 // still determines the result for intersecting opaque triangles.
 // Sort within each bucket to preserve the painter's established tie order
 // for coplanar geometry. A single pass is enough to partition all the faces.
 const farFirst=(a,b)=>b[0][0]-a[0][0];
 for(const bucket of buckets){
  if(bucket.length>1)bucket.sort(farFirst);
  for(const e of bucket)triangle(e,true);
 }
 if(options?.fast)softenDiagonalSteps(image,depth,w,h,pixels);
 trans.sort(farFirst);for(const f of trans)triangle(f,false);
 if(!options?.deferImage)ctx.putImageData(image,0,0);
 return {depth,image,w,h,sx,sy};
}
// Integrate the line's width across adjacent pixels. Thin fence wires, CAD
// edges and door frames can cross a pixel gradually during camera movement.
function line(state,image,p,q,color,width){
 if(!p||!q||p.z<.16||q.z<.16||!(width>0))return;
 const {depth,w,h,sx,sy}=state,dat=image.data;
 const x0=p.x*sx,y0=p.y*sy,x1=q.x*sx,y1=q.y*sy,dx=x1-x0,dy=y1-y0;
 if(!Number.isFinite(dx+dy))return;
 const horizontal=Math.abs(dx)>=Math.abs(dy);
 const along0=horizontal?x0:y0,along1=horizontal?x1:y1,across0=horizontal?y0:x0,across1=horizontal?y1:x1;
 const from=Math.min(along0,along1),to=Math.max(along0,along1);
 const first=Math.max(0,Math.floor(from)),last=Math.min((horizontal?w:h)-1,Math.ceil(to));
 if(first>last)return;
 const dAlong=along1-along0,dAcross=across1-across0;
 const slope=dAlong?dAcross/dAlong:0,half=width*Math.max(sx,sy)*Math.sqrt(1+slope*slope)/2;
 const acrossLimit=(horizontal?h:w)-1;
 if(Math.max(across0,across1)+half<-.5||Math.min(across0,across1)-half>acrossLimit+.5)return;
 const near=1/p.z,depthStep=1/q.z-near;
 const red=Math.round(color[0]),green=Math.round(color[1]),blue=Math.round(color[2]);
 for(let along=first;along<=last;along++){
  const cap=Math.min(along+.5,to+.5)-Math.max(along-.5,from-.5);
  const t=dAlong?Math.max(0,Math.min(1,(along-along0)/dAlong)):0;
  const across=across0+t*dAcross,z=near+t*depthStep,low=across-half,high=across+half;
  const start=Math.max(0,Math.floor(low+.5)),end=Math.min(acrossLimit,Math.ceil(high-.5));
  for(let row=start;row<=end;row++){
   const index=horizontal?row*w+along:along*w+row;
   if(z<depth[index]-1e-5)continue;
   const cover=cap*(Math.min(high,row+.5)-Math.max(low,row-.5));
   if(cover<=0)continue;
   const j=index*4;
   if(cover>=1){dat[j]=red;dat[j+1]=green;dat[j+2]=blue;dat[j+3]=255;continue;}
   if(dat[j+3]===255){
    dat[j]+=(red-dat[j])*cover;dat[j+1]+=(green-dat[j+1])*cover;dat[j+2]+=(blue-dat[j+2])*cover;
    continue;
   }
   const oldAlpha=dat[j+3]/255*(1-cover),alpha=cover+oldAlpha;
   dat[j]=(red*cover+dat[j]*oldAlpha)/alpha;
   dat[j+1]=(green*cover+dat[j+1]*oldAlpha)/alpha;
   dat[j+2]=(blue*cover+dat[j+2]*oldAlpha)/alpha;
   dat[j+3]=255*alpha;
  }
 }
}
root.HopeCpuDepth={render,line};
root.HopeFastMasonry={texture:fastClayTexture};
registerFastClay(root.hopePhotoCorrectionScene);
// The parser loads this module after the core scene; redraw once so an idle
// viewer does not retain the first legacy-painter frame.
root.hopePhotoCorrectionScene?.refresh?.();
})(typeof window!=='undefined'?window:globalThis);

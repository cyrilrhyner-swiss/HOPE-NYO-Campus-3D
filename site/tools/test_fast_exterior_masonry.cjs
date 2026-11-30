// Actual low-mode raster path with controlled exterior/inside directions.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const w=160,h=120,make=id=>({id,raw:new Float32Array([-1,-1,-2,0,0,1,1,1,-1,0,0,1])});
const A=make('EX-Awall'),B=make('EX-Bwall'),store=make('R28-STORAGE-WALL-HIGH'),mint=make('V16-A-END-WALL-MINT-CROSS-FRAMES'),door=make('V49-STORAGE-DOOR-LOWER');
const context={atob,hopePhotoCorrectionScene:{meshes:[A,B,store,mint,door]}};vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-cpu-depth-v124.js'),'utf8'),context);
const near=.12,far=360,a=(far+near)/(far-near),b=-2*far*near/(far-near);
function draw(o,{eye=[0,0,0],plane=-1,normal=[0,0,1],materialTextures=true,distance=1}={}){
 const inv=[1,0,0,0,0,1,0,0,0,0,0,1/b,0,0,-1,-a/b];
 for(let col=0;col<4;col++)for(let k=0;k<3;k++)inv[4*col+k]+=eye[k]*inv[4*col+3];
 const f=p=>[distance,...p,o,...normal,0,0,plane,0,distance,distance,distance,0];
 const faces=[f([0,0,w,0,0,h]),f([w,0,w,h,0,h])],frame={data:new Uint8ClampedArray(4*w*h)};
 const result=context.HopeCpuDepth.render({getImageData(){return frame;},putImageData(){}},w,h,w,h,faces,()=>1,()=>'rgb(170,145,120)',{fast:true,inverseVP:inv,near,far,eye,materialTextures});
 return {data:frame.data,depth:result.depth};
}
const flat=draw(mint);for(const o of [A,B,store]){
 const result=draw(o);assert.notDeepEqual(result.data,flat.data);assert.deepEqual(result.depth,flat.depth);
 assert.deepEqual(draw(o,{eye:[0,0,-1.5]}).data,flat.data,'view from inside does not paint the back of the facade');
 assert.deepEqual(draw(o,{plane:-1.18}).data,flat.data,'inner wall face and reveals stay plain');
 assert.deepEqual(draw(o,{normal:[0,1,0]}).data,flat.data,'tops and sills stay plain');
 assert.deepEqual(draw(o,{materialTextures:false}).data,flat.data,'texture switch remains effective');
 assert.deepEqual(draw(o,{distance:100}).data,flat.data,'subpixel courses fade to the original color');
}
assert.notDeepEqual(draw(A).data,draw(B).data);assert.notDeepEqual(draw(B).data,draw(store).data);
assert.deepEqual(draw(door).data,flat.data);
// WebGL uploads the same normalized samples. Two 8 KiB RGBA8 tiles cover
// A and B, and fetching them again reuses the existing textures.
const uploaded=[],filters=[];
const gl={createTexture:()=>({}),bindTexture(){},pixelStorei(){},texImage2D(...args){uploaded.push(args);},
 texParameteri(...args){filters.push(args);},generateMipmap(){},
 TEXTURE_WRAP_S:'wrapS',TEXTURE_WRAP_T:'wrapT',MIRRORED_REPEAT:'mirror',LINEAR_MIPMAP_LINEAR:'mipmap'};
for(const [i,wall] of [A,B].entries()){
 const swatch=wall.hopeFastClay.swatch,tex=context.HopeFastMasonry.texture(gl,swatch);
 assert.equal(context.HopeFastMasonry.texture(gl,swatch),tex);
 assert.deepEqual(uploaded[i].slice(3,5),[64,32]);
 const pixels=uploaded[i][8];
 assert.equal(pixels.length,8192);
 for(let j=0;j<64*32;j++){
  for(let c=0;c<3;c++)assert(Math.abs(pixels[j*4+c]/128-swatch.levels[0][j*3+c])<=1/128);
  assert.equal(pixels[j*4+3],255);
 }
}
assert.equal(uploaded.length,2);
assert(filters.some(row=>row[1]==='wrapS'&&row[2]==='mirror'));
assert(filters.some(row=>row[2]==='mipmap'));
console.log('Fast masonry: matching Canvas/WebGL source tiles, stable depth, exterior-face scope, and filtered details.');

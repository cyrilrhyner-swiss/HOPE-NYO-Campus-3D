'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8');
const start=html.indexOf('function campusDrawSkyImage('),end=html.indexOf('function v25DrawCpuSky(',start);
assert(start>=0&&end>start);
const makeScene=new Function('document',html.slice(start,end)+`
 let campusSkyPreview,renderQuality='low',screenW=1,screenH=1,ridge=null,strength=0;
 const renderStats={interactive:false};
 const vp=new Float64Array(16),inverse4=m=>m;
 const navEyeFromOrbit=()=>[0,0,0],campusRidgeStrength=()=>strength,campusSkySource=()=>ridge;
 return {
  direction(yaw,elevation){
   vp.fill(0); vp[8]=Math.sin(yaw)*Math.cos(elevation);
   vp[9]=Math.sin(elevation);vp[10]=Math.cos(yaw)*Math.cos(elevation);vp[15]=1;
  },
  viewport(w,h,quality){screenW=w;screenH=h;renderQuality=quality;},
  moving(value){renderStats.interactive=value;},
  backdrop(image,weight){ridge=image;strength=weight;},
  draw:campusDrawSkyImage
 };
`);
let frames=0,result,buffer;
const layer={getContext:()=>({
 createImageData(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)};},
 putImageData(image){result=image;frames++;}
})};
const scene=makeScene({createElement:()=>layer});
const context={
 imageSmoothingEnabled:false,
 drawImage(node){assert.equal(node,layer);assert.equal(this.imageSmoothingEnabled,true);buffer=result;}
};
function texture(w,h,pixel){
 const data=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)data.set(pixel(x,y),(y*w+x)*4);
 return {width:w,height:h,pixels:data,ready:true};
}

const clouds=texture(4,2,x=>x===0?[255,0,0,255]:x===3?[0,0,255,255]:[20,50,120,255]);
function draw(image,overcast=false){assert.equal(scene.draw(context,image,1,overcast),true);assert.equal(context.imageSmoothingEnabled,false);return [...buffer.data.slice(0,3)];}
scene.direction(Math.PI,.3);const seam=draw(clouds);
assert(seam[0]>=127&&seam[0]<=128);assert.equal(seam[1],0);assert(Math.abs(seam[0]-seam[2])<=1);
scene.direction(Math.PI-.001,.3);const west=draw(clouds);
scene.direction(-Math.PI+.001,.3);const east=draw(clouds);
assert(west.every((n,i)=>Math.abs(n-east[i])<=2),'sky colours must be continuous when the camera crosses north/south panorama seam');

const plain=texture(4,3,()=>[40,70,160,255]);
const ridge=texture(2,16,x=>x===0?[230,220,60,255]:[255,0,0,0]);
scene.backdrop(ridge,1);scene.direction(Math.PI,.1);
assert.deepEqual(draw(plain),[135,145,110],'half-transparent ridge boundary must exclude RGB from transparent texels');
scene.direction(-Math.PI+.001,.1);const right=draw(plain);
scene.direction(Math.PI-.001,.1);const left=draw(plain);
assert(left.every((n,i)=>Math.abs(n-right[i])<=2),'ridge join must be continuous');
assert.notDeepEqual(draw(plain,true),left,'overcast tint must invalidate cached image');
scene.backdrop(null,0);
for(const [W,H,quality,cap] of [[412,900,'low',24000],[1500,680,'balanced',600000],[680,1500,'high',600000]]){
 scene.viewport(W,H,quality);scene.moving(true);draw(plain);
 if(quality!=='low')assert.equal(buffer.width,Math.floor(W*Math.min(1,560/W,Math.sqrt(cap/(W*H)))),'detailed sky profiles retain 560px across where the software framebuffer permits');
 assert(buffer.width*buffer.height<=cap,'bounded per-frame CPU sky sampling');
 const before=frames;const firstBuffer=buffer;scene.moving(false);draw(plain);
 assert.equal(frames,before,'stationary and moving renders at the same pose reuse the same image');
 assert.equal(buffer,firstBuffer);
}
console.log('PASS uniform moving/resting software sky, angular seam interpolation, alpha-correct ridge edges, weather changes and capped portrait/landscape pixel work');

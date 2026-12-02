// Compare Fast opaque triangle edges with independent 16 × 16 area coverage.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('dist/assets/hope-cpu-depth-v124.js','utf8');
const context={};vm.createContext(context);vm.runInContext(src,context);
const renderer=context.HopeCpuDepth,W=92,H=80;
const object={};
const face=(a,b,c)=>[2,...a,...b,...c,object,0,0,1,0,0,0,0,2,2,2];
const polygon=(a,b,c,d)=>[face(a,b,c),face(a,c,d)];
const output=(fast,faces)=>{
 const image={data:new Uint8ClampedArray(W*H*4)};
 const pix=new Uint32Array(image.data.buffer);pix.fill(0xffefdacb);
 return renderer.render({getImageData:()=>image,putImageData(){}},W,H,W,H,faces,()=>1,()=> 'rgb(36,72,128)',{fast});
};
let errRaw=0,errFiltered=0,delta=0,views=0,win=0;
for(const slope of [-3.1,-1.3,-.82,-.40,-.14,.15,.42,.75,1,1.4,2.8])for(const phase of [.14,.32,.54,.82]){
 const offset=H*.5-W*.5*slope+phase;
 const points=polygon([-1,offset-slope],[W+1,offset+(W+1)*slope],[W+1,H+500],[-1,H+500]);
 const a=output(false,points),b=output(true,points);
 assert(Buffer.from(a.depth.buffer).equals(Buffer.from(b.depth.buffer)));
 let localRaw=0,localFiltered=0;
 for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){
  if(Math.abs(y+.5-((x+.5)*slope+offset))>Math.abs(slope)+2)continue;
  const i=(y*W+x)*4;
  let inside=0;
  for(let sy=0;sy<16;sy++)for(let sx=0;sx<16;sx++)if(y+(sy+.5)/16 >= (x+(sx+.5)/16)*slope+offset)inside++;
  const reference=203+(36-203)*inside/256;
  localRaw+=(a.image.data[i]-reference)**2;localFiltered+=(b.image.data[i]-reference)**2;
  if(a.image.data[i]!==b.image.data[i])delta++;
 }
 errRaw+=localRaw;errFiltered+=localFiltered;win+=localFiltered<localRaw;views++;

}
for(const shape of [polygon([8,8],[78,8],[78,69],[8,69]),polygon([8,8],[78,8],[78,9],[8,9]),polygon([8,8],[48,48],[48,49],[8,9])]){
 const a=output(false,shape),b=output(true,shape);
 assert(Buffer.from(a.image.data).equals(Buffer.from(b.image.data)),'straight corners and narrow muntins retain their original pixels');
}
assert.equal(win,views,'filter reduces error at every sampled angle and subpixel placement');
assert(errFiltered<errRaw*.57,'stair smoothing reduces error against 256-sample area coverage');
console.log({views,changedPixels:delta,squaredErrorReductionPercent:+((1-errFiltered/errRaw)*100).toFixed(1)});

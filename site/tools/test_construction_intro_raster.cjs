// Compare the actual regional software render with a complete full-scene reference.
'use strict';
const fs = require('node:fs');
const fixture = fs.readFileSync(__dirname + '/test_a1_cpu_wall_depth.cjs', 'utf8');
const harness = fixture.split("const assert=require('node:assert/strict')")[0]
 .replace('window.__audit={drawCpu,', 'window.__audit={clearIntroImage:()=>{hopeIntroCpuFrame=null;},drawCpu,');
new Function('require','__dirname','process',harness+String.raw`
const assert=require('node:assert/strict'),a=context.__audit,canvas=ids.get('view');
const intro=context.hopeConstructionIntroScene;
canvas.clientWidth=400;canvas.clientHeight=480;
for(const file of ['hope-cpu-depth-v124.js','hope-cpu-visibility-v126.js'])
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
let output,faceCount,region;
ctx2d.getImageData=(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)});
ctx2d.putImageData=image=>{output=image.data;};
const depth=context.HopeCpuDepth,frustum=context.HopeCpuVisibility;
context.HopeCpuDepth={...depth,render(...args){faceCount=args[5].length;return depth.render(...args);}};
context.HopeCpuVisibility={...frustum,frame(...args){region=args[4];return frustum.frame(...args);}};
context.hopeCampusNavigation.frameIntro({cut:true});intro.start();
intro.progress(32);a.drawCpu();assert(!region,'first frame renders the whole campus');
for(const percent of [34,41,47]){
 intro.progress(percent);a.drawCpu();assert(region,'stationary masonry progress redraws only its projected area');
 const patch=Buffer.from(output),regionalFaces=faceCount;
 a.clearIntroImage();a.drawCpu();
 assert(regionalFaces<faceCount*.5,'regional pass submits fewer triangles');
 assert(patch.equals(Buffer.from(output)),'identical pixels including occlusion and antialiased edges at '+percent);
}
const pointer={pointerId:1,button:0,buttons:1,pointerType:'mouse',clientX:180,clientY:150,timeStamp:100};
canvas.setPointerCapture=()=>{};
for(const listener of canvas.listeners.pointerdown)listener(pointer);
for(const listener of canvas.listeners.pointermove)listener({...pointer,clientX:220,clientY:165,timeStamp:170});
intro.progress(48);a.drawCpu();assert(!region,'a camera drag repaints the whole viewport');
assert.equal(intro.get().progress,48,'geometry advances during camera movement');assert(intro.get().active);
const cameraImage=Buffer.from(output);a.clearIntroImage();a.drawCpu();
assert(cameraImage.equals(Buffer.from(output)),'camera movement leaves no stale stationary pixels');
intro.finish();
console.log('PASS moving camera, exact wall rise pixels, lower submitted face count, and full campus visibility.');
`)(require,__dirname,process);

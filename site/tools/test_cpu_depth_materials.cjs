// Independent projection checks for Canvas procedural finishes. These use an
// analytic camera/plane, rather than scene camera presets or texture internals.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context={};vm.createContext(context);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/assets/hope-cpu-depth.js'),'utf8'),context);
const renderer=context.HopeCpuDepth,W=640,H=640;
const near=.12,far=360,A=(far+near)/(far-near),B=-2*far*near/(far-near);
function inverse(eye=[0,0,0],flip=false){
 const inv=[flip?-1:1,0,0,0,0,1,0,0,0,0,0,1/B,0,0,-1,-A/B];
 // Inverse view translation applies to homogeneous world coordinates.
 for(let column=0;column<4;column++)for(let row=0;row<3;row++)inv[column*4+row]+=eye[row]*inv[column*4+3];
 return inv;
}
const object=(mat,id='wall',roof=false)=>({mat,id,roof,alpha:1,color:'rgb(160,130,100)'});
function face(o,p,d){return [Math.max(...d),...p.flat(),o,...(o.normal||[0,0,1]),0,0,-1,0,...d];}
function render(o,{eye=[0,0,0],flip=false,distance=1,finish=true,sloped=false,cover=null}={}){
 const image={data:new Uint8ClampedArray(W*H*4)},d=sloped?[2/(1+.5),2/(1-.5),2/(1+.5),2/(1-.5)]:[distance,distance,distance,distance];
 const faces=[face(o,[[0,0],[W,0],[0,H]],[d[0],d[1],d[2]]),face(o,[[W,0],[W,H],[0,H]],[d[1],d[3],d[2]])];
 if(cover)faces.push(face(cover,[[0,0],[W,0],[0,H]],[.5,.5,.5]),face(cover,[[W,0],[W,H],[0,H]],[.5,.5,.5]));
 const state=renderer.render({getImageData:()=>image,putImageData(){}},W,H,W,H,faces,o=>o.alpha,o=>o.color,finish?{inverseVP:inverse(eye,flip),material:o=>o.mat,near,far}:undefined);
 return {image,state,pixel:(x,y)=>image.data[(y*W+x)*4]};
}
const plain=render(object(21)),old=render(object(21),{finish:false});
assert(Buffer.from(plain.image.data).equals(Buffer.from(old.image.data)),'painted/plastered materials keep their previous pixels');
const masonry=render(object(20)),shifted=render(object(20),{eye:[.92,.36,0]}),mirrored=render(object(20),{flip:true});
assert(Buffer.from(masonry.image.data).equals(Buffer.from(shifted.image.data)),'masonry is locked to world units across whole tile translation');
for(let y=0;y<H;y+=13)for(let x=0;x<W;x+=11)assert.equal(masonry.pixel(x,y),mirrored.pixel(W-1-x,y),'matrix reflection mirrors the world pattern consistently');
function atWorld(view,x,y,z=1){return view.pixel(Math.round((x/z+1)*W/2-.5),Math.round((1-y/z)*H/2-.5));}
for(const [x,y] of [[0,.045],[.23,.045],[.46,.045],[.115,.09],[.115,.18]]){
 const joint=atWorld(masonry,x,y),brick=atWorld(masonry,x+.045,y+.021);
 assert(joint<brick*.82,'visible mortar follows .23m brick and .09m course coordinates '+[x,y]);
}
const slope=render(object(20),{sloped:true});
function projectSloped(x,y){const z=2+.5*x;return slope.pixel(Math.round((x/z+1)*W/2-.5),Math.round((1-y/z)*H/2-.5));}
for(const x of [-.46,0,.46])assert(projectSloped(x,.045)<projectSloped(x+.045,.065)*.84,'perspective-correct joints remain on the analytic sloped plane');
const opaque=object(21,'front');opaque.color='rgb(30,60,90)';const covered=render(object(20),{cover:opaque});
assert(covered.image.data.every((v,i)=>v===[30,60,90,255][i%4]),'brick finishes do not leak through an opaque foreground');
assert(Buffer.from(masonry.state.depth.buffer).equals(Buffer.from(plain.state.depth.buffer)),'material shading preserves the complete depth buffer');
const roof=object(2,'HOPE-PHOTO-KITCHEN-ROOF-UNDERSIDE',true);roof.normal=[0,.98,.2];const ribbed=render(roof),flat=render(object(2,'floor',false));
assert(new Set(Array.from(ribbed.image.data).filter((_,i)=>i%4===0)).size>3,'grey roof undersides resolve subtle sheet corrugation');
assert(new Set(Array.from(flat.image.data).filter((_,i)=>i%4===0)).size===1,'ordinary concrete/floor material remains flat');
const distant=render(object(20),{distance:120});
let lo=255,hi=0;for(let i=0;i<distant.image.data.length;i+=4){lo=Math.min(lo,distant.image.data[i]);hi=Math.max(hi,distant.image.data[i]);}
assert(hi-lo<8,'distant subpixel courses are filtered instead of aliasing');
console.log(JSON.stringify({pass:true,worldLocked:true,mirroredProjection:true,perspectiveJoints:true,occlusion:true,depthUnchanged:true,paintAndFloorsUnchanged:true,filteredDistance:true}));

// Nursery finishes use independent original-photo swatches on both renderers.
const nurseryIds=['EX-Afloor','V16-INTERIOR-A3-FLOOR','V36-A-ROOM-PAINT',
 'EX-A-UPPER-PARTITION-INFILL','V56-A-END-INTERIOR-HIGH','V16-INTERIOR-A3-MINT'];
const controlIds=['EX-Bfloor','V36-B-ROOM-PAINT','EX-Awall','EX-A-ROOF-SOFFIT'];
const meshes=[...nurseryIds,...controlIds].map(id=>({id,col:[.53,.71,.54],raw:new Float32Array(18)}));
const originalBuffers=meshes.map(o=>o.raw);
context.window=context;
context.atob=value=>Buffer.from(value,'base64').toString('binary');
context.hopePhotoCorrectionScene={meshes};
for(const file of ['hope-room-surface-swatches.js','hope-photo-room-materials.js']){
 vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/assets',file),'utf8'),context);
}
const [floor,topFloor,wall,...others]=meshes,surfaces=context.HopeRoomSurfaces;
assert.deepEqual(meshes.map(o=>o.hopeSurfaceSwatch),['nurseryCement','nurseryCement',
 'nurseryPaint','nurseryPaint','nurseryPaint','nurseryPaint',undefined,undefined,undefined,undefined]);
assert.deepEqual(meshes.map(o=>o.raw),originalBuffers,'material setup keeps every mesh buffer');
const uploads=[];
const gl={createTexture:()=>({}),bindTexture(){},texParameteri(){},generateMipmap(){},texImage2D(...args){uploads.push(args);}};
assert.equal(surfaces.texture(gl,floor),surfaces.texture(gl,topFloor),'both floor meshes share one texture');
const wallTexture=surfaces.texture(gl,wall);
assert.equal(wallTexture,surfaces.texture(gl,others[0]),'adjoining upper and lower painted faces share their swatch');
assert.notEqual(wallTexture,surfaces.texture(gl,meshes[7]),'primary plaster uses its normal sample');
for(const [i,mesh,normal,size,key,period] of [[0,floor,[0,1,0],128,'nurseryCement',[1.57,1.38]],
 [1,wall,[1,0,0],64,'nurseryPaint',[.55,.27]]]){
 assert.equal(surfaces.crops[key].source,'nursery76');
 assert.deepEqual(uploads[i].slice(3,5),[size,size]);
 const finish=surfaces.cpu(face({...mesh,normal},[[0,0],[W,0],[0,H]],[.2,.2,.2]),{inverseVP:inverse()},W,H);
 assert.deepEqual([finish.tw,finish.th,finish.periodU,finish.periodV],[size,size,...period]);
 const packed=uploads[i][8];
 assert(new Set(packed).size>28,'the sample retains local variation from the source');
 assert(packed.every((byte,j)=>finish.data[j]===byte/128),'Canvas and WebGL use the same normalized swatch');
}
console.log('PASS original nursery cement and plaster swatches in Canvas and WebGL');

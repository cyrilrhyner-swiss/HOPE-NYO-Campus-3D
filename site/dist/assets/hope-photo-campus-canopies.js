// Fixed foliage sprays from six isolated patches in the school photographs.
// Each stationary patch sits on a modelled branch. Both renderers use its
// photographed alpha for the visible silhouette and the light-space shadow.
(function(root){
 'use strict';
 const scene=root.hopePhotoCorrectionScene;
 if(!scene || root.HopeCampusCanopies)return;
 const source='assets/media/privacy-material.svg';
 const records=[], image=new Image();
 let levels=[],gpu=null;
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 function install(){
  if(levels.length)return;
  try{
   for(let w=1024,h=1024;w>=16;w>>=1,h>>=1){
    const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,w,h);
    levels.push({width:w,height:h,pixels:ctx.getImageData(0,0,w,h).data});
   }
   scene.refresh();
  }catch(err){levels=[];}
 }
 function texture(gl){
  if(!levels.length)return null;if(gpu)return gpu;
  gpu=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,gpu);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);return gpu;
 }
 function add(s,plants){
  const raw=[],uv=[],planes=[];
  for(const p of plants){
   const [center,angle,width,height,slope,slot,mirror]=p;
   const side=[Math.cos(angle),0,Math.sin(angle)],vertical=[-Math.sin(angle)*Math.sin(slope),Math.cos(slope),Math.cos(angle)*Math.sin(slope)];
   const n=[-Math.sin(angle)*Math.cos(slope),-Math.sin(slope),Math.cos(angle)*Math.cos(slope)];
   const origin=center.map((v,j)=>v-side[j]*width*.5+vertical[j]*height*.5);
   const corners=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>origin.map((n,j)=>n+u*side[j]*width-v*vertical[j]*height));
   const set=(slot>=6?3:slot%3)*256+3,top=(slot>=6?slot-6:Math.floor(slot/3))*256+3;
   const l=(set+(mirror?250:0))/1024,up=top/1024,du=(mirror?-250:250)/1024,dv=250/1024;
   const uAxis=side.map(v=>v*du/width),vAxis=vertical.map(v=>-v*dv/height);
   planes.push({axes:[uAxis,vAxis],origin:[l-dot(origin,uAxis),up-dot(origin,vAxis)]});
   for(const k of [0,1,2,0,2,3]){raw.push(...corners[k],...n);uv.push(l+(k===1||k===2?du:0),up+(k>=2?dv:0),1);}
  }
  const o=scene.pushRuntimeMesh('HOPE-CANOPY-'+s.id,'trees','#ffffff',1,raw,false,false);
  Object.assign(o,{hopeCanopy:planes,hopeRearPhotoCanopy:!!s.offsite,v13Tree:true,v14Tree:true,v13TreeRole:'foliage',v8Material:5,v51TreeNear:s.near,v50TreeConflictCandidate:s.conflict,v13TreeInventoryIds:s.offsite?[]:[s.id]});
  scene.canopyAttach(o,new Float32Array(uv));records.push(o);
 }
 // Reciprocal-depth interpolation reprojects the source planes even when a
 // section or the near clip plane has split one of their original triangles.
 function cpuSurface(f,options,w,h){
  const p=f[7].hopeCanopy[Math.floor(f[18]/36)];if(!p||!levels.length)return null;
  const m=options.inverseVP,near=options.near,far=options.far,A=(far+near)/(far-near),B=-2*far*near/(far-near);
  const coeff=p.axes.map((ax,i)=>{
   const n=j=>ax[0]*m[j]+ax[1]*m[j+1]+ax[2]*m[j+2];
   return [2*n(0)/w,-2*n(4)/h,-n(0)+n(4)+A*n(8)+n(12),B*n(8)+p.origin[i]];
  });
  return {u:coeff[0],v:coeff[1],tw:1024,th:1024,periodU:1,periodV:1,grid:true,canopyMips:levels};
 }

 // Backproject the isolated trees to a fixed plane beyond their photographed
 // fence. The fine grid preserves the photo projection under perspective.
 function addBoundary(r){
  const raw=[],uv=[],planes=[],N=14;
  function face(a,b,c,d,uvs){const A=b.map((v,j)=>v-a[j]),B=d.map((v,j)=>v-a[j]);
   const aa=dot(A,A),bb=dot(B,B),ab=dot(A,B),det=aa*bb-ab*ab;
   if(Math.abs(det)<1e-10)return;
   const uAxis=A.map((v,j)=>(bb*v-ab*B[j])*(uvs[1][0]-uvs[0][0])/det);
   const vAxis=B.map((v,j)=>(aa*v-ab*A[j])*(uvs[3][1]-uvs[0][1])/det);
   planes.push({axes:[uAxis,vAxis],origin:[uvs[0][0]-dot(a,uAxis),uvs[0][1]-dot(a,vAxis)]});
   const verts=[a,b,c,d];
   const normal=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]],len=Math.hypot(...normal);
   for(const j of [0,1,2,0,2,3]){raw.push(...verts[j],...normal.map(v=>v/len));uv.push(...uvs[j],1);}
  }
  function at(x,y){const weight=[(1-x)*(1-y),x*(1-y),x*y,(1-x)*y];
   const ray=[0,1,2].map(j=>r.rays.reduce((a,v,i)=>a+weight[i]*v[j],0));
   const depth=(r.offset-dot(r.eye,r.n))/dot(ray,r.n);return r.eye.map((v,j)=>v+ray[j]*depth);
  }
  function sample(x,y){return[(r.tile[0]+x*r.tile[2])/1024,(r.tile[1]+y*r.tile[3])/1024];}
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const grid=[[i/N,j/N],[(i+1)/N,j/N],[(i+1)/N,(j+1)/N],[i/N,(j+1)/N]];
   face(...grid.map(v=>at(...v)),grid.map(v=>sample(...v)));
  }
  // The short hedge is apparent in both tank views. Overlapping leaf clusters
  // run along the observed fence segment with their own depth and parallax.
  const store=r.photo==='oct26_storage_tank',n=store?18:32;
  const wood=[];
  const hash=(a,b)=>{const v=Math.sin(a*127.17+b*73.61)*43758.545;return v-Math.floor(v);};
  function spray(p,yaw,w,h,angle,slot,flip=false){
   const side=[Math.cos(yaw),0,Math.sin(yaw)],up=[-Math.sin(yaw)*Math.sin(angle),Math.cos(angle),Math.cos(yaw)*Math.sin(angle)];
   const corners=[[-.5,.5],[.5,.5],[.5,-.5],[-.5,-.5]].map(([x,y])=>p.map((v,i)=>v+side[i]*w*x+up[i]*h*y));
   const x=(slot%3*256+3)/1024,y=(Math.floor(slot/3)*256+3)/1024,size=250/1024;
   face(...corners,flip?[[x+size,y],[x,y],[x,y+size],[x+size,y+size]]:[[x,y],[x+size,y],[x+size,y+size],[x,y+size]]);
  }
  function conifer(x,z,height,radius,id,lean){
   const axis=t=>[x+lean[0]*t+Math.sin(t*2.8+id)*.07,height*t,z+lean[1]*t];
   const woodPart=(a,b,w)=>wood.push(...scene.v17TubeRaw([a,b],w,6));
   const levels=[0,.30,.57,.81,1];
   for(let i=0;i<4;i++)woodPart(axis(levels[i]),axis(levels[i+1]),radius*(.075-.018*i));
   // Horizontal tiers and upward branch tips are visible in the storage
   // originals. Each photographed spray sits on a connected woody branch.
   for(let j=0;j<9;j++)for(let k=0;k<5;k++){
    const seed=id*193+j*17+k*31,t=.27+j*.078+hash(seed,13)*.045,p=axis(t);
    const a=j*1.93+k*1.25663+(hash(seed,8)-.5)*.57,reach=radius*(.31+.68*Math.sin(Math.pow((t-.16)/.85,.85)*Math.PI))*(.73+.29*hash(seed,5));
    const tip=[p[0]+Math.cos(a)*reach,p[1]+(.12+.19*hash(seed,6))*reach,p[2]+Math.sin(a)*reach];
    const elbow=p.map((v,i)=>v+(tip[i]-v)*.57);elbow[1]-=.105*reach;
    woodPart(p,elbow,.018+reach*.009);woodPart(elbow,tip,.009+reach*.003);
    const sc=reach*(.77+hash(seed,17)*.22);
    for(let q=0;q<3;q++){
     const f=(q+.9)/3.4,at=p.map((v,i)=>v+(tip[i]-v)*f);
     at[1]+=.095*reach+(hash(seed,q+54)-.44)*.23;
     spray(at,a+q*.73,sc*(1.28+.15*q),sc*(.76+.12*q),-.35+.63*hash(seed,q+31),hash(seed,q+72)<.80?0:1,hash(seed,q+43)>.5);
    }
   }
  }
  if(store){
   conifer(55.36,-4.28,9.45,1.63,71,[1.12,.16]);
   conifer(47.43,-4.38,9.9,2.48,76,[.84,-.20]);
  }else{
   // Sparse upper sprays connect the portion of the boundary crown whose
   // outermost twigs run beyond the edge of the portrait.
   conifer(60.68,45.59,7.92,1.47,28,[.12,-.78]);
  }
  for(let j=0;j<n;j++){
   const t=j/(n-1),z=store?-3.39+.38*Math.sin(j*2.37):38.7+16.0*t;
   const x=store?43.9+9.9*t:60.17+.36*Math.sin(j*1.61),height=(store?1.34:1.35)*(.79+.21*Math.sin(j*2.11+.72));
   const view=store?0:Math.PI/2,a=view+Math.sin(j*2.18)*.26,w=(store?1.66:1.57)*(.87+.15*Math.sin(j*1.94));
   const dx=Math.cos(a)*w*.5,dz=Math.sin(a)*w*.5,top=height+.14,bottom=-1.75;
   const sy=store?4:260,l=772/1024,rr=(772+248)/1024,up=sy/1024,down=(sy+248)/1024;
   face([x-dx,top,z-dz],[x+dx,top,z+dz],[x+dx,bottom,z+dz],[x-dx,bottom,z-dz],j%2?[[rr,up],[l,up],[l,down],[rr,down]]:[[l,up],[rr,up],[rr,down],[l,down]]);
  }
  // Short areas at the ends of the observed hedge are open and irregular;
  // overlap small leaf groups down to grade between its two uneven faces.
  for(let j=0;j<n*2;j++){
   const t=(j+.35)/(n*2),x=store?43.95+9.8*t:60.1+.48*(hash(j,43)-.5),z=store?-3.46+.48*(hash(j,46)-.5):38.8+15.8*t;
   spray([x,.35+.18*hash(j,35),z],(store?0:Math.PI/2)+(hash(j,48)-.5)*.81,1.05+.60*hash(j,19),1.1+.78*hash(j,81),.21*(hash(j,5)-.5),4+(j%2),j%3===0);
  }
  if(store){
   // Both storage views show a dense hedge at the far end of the service
   // passage, separate from the conifer and lower shrubs past the tank.
   for(let j=0;j<11;j++){
    const z=6.8+j*.38,x=59.95+(hash(j,17)-.5)*.30;
    const w=.56+.29*hash(j,25),top=.86+.26*hash(j,59),bottom=-1.2;
    const u0=772/1024,u1=1020/1024,v0=4/1024,v1=252/1024;
    face([x,top,z-w],[x,top,z+w],[x,bottom,z+w],[x,bottom,z-w],j%2?[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]:[[u1,v0],[u0,v0],[u0,v1],[u1,v1]]);
    spray([x,.57,z],Math.PI/2+(hash(j,28)-.5)*.45,1.06,1.08,0,4,j%2===0);
   }
  }
  const o=scene.pushRuntimeMesh('HOPE-OFFSITE-FOLIAGE-'+r.photo,'trees','#ffffff',1,raw,false,false);
  const dir=[r.viewPoint[0]-r.eye[0],r.viewPoint[2]-r.eye[2]],len=Math.hypot(...dir);
  Object.assign(o,{hopeCanopy:planes,hopeBoundaryCrown:{anchor:r.viewPoint,dir:dir.map(v=>v/len)},v13Tree:true,v14Tree:true,v13TreeRole:'foliage',v8Material:5});
  scene.canopyAttach(o,new Float32Array(uv));records.push(o);
  const trunk=scene.pushRuntimeMesh('HOPE-OFFSITE-TRUNKS-'+r.photo,'trees','#645f4c',1,wood,false,false);
  Object.assign(trunk,{hopeBoundaryCrown:o.hopeBoundaryCrown,v13Tree:true,v14Tree:true,v13TreeRole:'wood',v8Material:6});
 }
 function visibleBoundary(o,eye,cut){
  if(cut||eye[1]>8)return false;
  const p=o.hopeBoundaryCrown,dx=p.anchor[0]-eye[0],dz=p.anchor[2]-eye[2],range=Math.hypot(dx,dz);
  return range>2&&range<35&&(dx*p.dir[0]+dz*p.dir[1])/range>.55;
 }
 const installedTrees=new Set();
 function sync(){
  // The detailed procedural trees may finish after the texture module loads.
  if(scene.canopyTreesReady&&!scene.canopyTreesReady())return;
  const rear=root.hopePhotoFinalBlockA?.rearContext;
  if(rear&&!installedTrees.has(rear.id)){add(rear,rear.sprays);installedTrees.add(rear.id);}
  const fringe=root.hopePhotoEntranceWoodland?.crown;
  if(fringe&&!installedTrees.has(fringe.id)){add(fringe,fringe.sprays);installedTrees.add(fringe.id);}
  for(const rec of scene.canopyAnchors.values())if(!installedTrees.has(rec.id)){
   add(rec,rec.sprays);installedTrees.add(rec.id);
  }
 }
 root.HopeCampusCanopies={texture,cpuSurface,visibleBoundary,sync,get mips(){return levels;},get ready(){return levels.length>0;},get entranceFringeReady(){return levels.length>0&&installedTrees.has('ENTRANCE-WOODLAND-FRINGE');},get rearContextReady(){return installedTrees.has('OFFSITE-A-REAR');},get count(){return records.length;}};
 sync();
 for(const screen of [{"photo":"oct26_storage_tank","eye":[48.8039035141,2.1223404559,7.0085607922],"rays":[[1.0212358,0.9193802,-0.7402111],[0.1438297,0.9984826,-1.9897797],[-0.182051,-0.3858715,-1.848592],[0.6953551,-0.464974,-0.5990233]],"n":[0,0,-1],"offset":3.5,"tile":[2,514,508,508],"viewPoint":[49.15,2.0,-2.3]},{"photo":"oct26_office_tank","eye":[50.277713,1.9493420000000001,37.696379],"rays":[[0.6707902,1.4058899,1.0235733],[0.7621073,1.4112569,0.1075365],[1.08861,-0.4645208,0.1290946],[0.9972929,-0.4698878,1.0451314]],"n":[1,0,0],"offset":60.2,"tile":[514,514,508,508],"viewPoint":[60.2,2.0,45.0]}])addBoundary(screen);
 image.onload=install;image.src=source;
})(window);

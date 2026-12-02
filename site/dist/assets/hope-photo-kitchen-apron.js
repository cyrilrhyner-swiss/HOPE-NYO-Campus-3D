/* The poured concrete wraps around the kitchen in WA0020, WA0023 and WA0024.
   Retain the slab levels and runs, with a weathered exterior concrete finish. */
(function(root){'use strict';
 function bounds(o){
  const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for(let i=0;i<o.raw.length;i+=6)for(let j=0;j<3;j++){
   b[j]=Math.min(b[j],o.raw[i+j]);
   b[j+3]=Math.max(b[j+3],o.raw[i+j]);
  }
  return b;
 }
 function init(api){
  if(root.hopePhotoKitchenApron)return root.hopePhotoKitchenApron;
  if(!api?.meshes||!api.pushRuntimeMesh||!api.addQuad||!api.boxRaw)return null;
  const veranda=api.meshes.find(o=>o.id==='R28-KITCHEN-VERANDA-FLOOR'&&!o.hidden&&o.raw?.length);
  const plinth=api.meshes.find(o=>o.id==='R28-V47-KITCHEN-EAST-PLINTH'&&!o.hidden&&o.raw?.length);
  if(!veranda||!plinth)return null;
  const [left,bottom,frontZ,oldEdge,top,cornerZ]=bounds(veranda);
  const [,,wallStart,wallEdge,,endZ]=bounds(plinth);
  const clearWidth=.60,outer=wallEdge+clearWidth;
  if(Math.abs(wallStart-cornerZ)>.001||wallEdge<=left||outer<oldEdge||endZ<=cornerZ)return null;
  const raw=[];
  for(const [x0,x1,z1] of [[left,wallEdge,cornerZ],[wallEdge,outer,endZ]]){
   api.addQuad(raw,[x0,top,frontZ],[x1,top,frontZ],[x1,top,z1],[x0,top,z1],[0,1,0]);
   api.addQuad(raw,[x0,bottom,z1],[x1,bottom,z1],[x1,bottom,frontZ],[x0,bottom,frontZ],[0,-1,0]);
  }
  const outline=[[left,frontZ],[outer,frontZ],[outer,endZ],[wallEdge,endZ],[wallEdge,cornerZ],[left,cornerZ]];
  for(let i=0;i<outline.length;i++){
   const [ax,az]=outline[i],[bx,bz]=outline[(i+1)%outline.length];
   const length=Math.hypot(bx-ax,bz-az);
   api.addQuad(raw,[ax,bottom,az],[bx,bottom,bz],[bx,top,bz],[ax,top,az],[(bz-az)/length,0,(ax-bx)/length]);
  }
  const color='#ae9a82';
  const apron=api.pushRuntimeMesh('HOPE-PHOTO-KITCHEN-VERANDA-APRON',veranda.cat,color,veranda.alpha,raw,false,false);
  apron.v8Material=veranda.v8Material??2;
  veranda.hidden=true;
  const finish={key:'kitchenApron',meshes:[]};
  const applyFinish=o=>{
   o.col=apron.col.slice();
   o.hopeSurfaceSwatch=finish.key;
   finish.meshes.push(o.id);
  };
  applyFinish(apron);
  const report={id:apron.id,clearWidth,top,frontZ,endZ,
   sources:['oct26_kitchen','wa27_0020','wa27_0023','wa27_0024'],finish};
  // WA0024 shows the same narrow walk along the fence-facing masonry.
  // Join the two side strips at their existing corner line.
  const northWall=api.meshes.find(o=>o.id==='R28-KITCHEN-WALL-NORTH'&&o.raw?.length);
  const westWalk=api.meshes.find(o=>o.id==='V58-KITCHEN-FENCE-SIDE-CONCRETE'&&!o.hidden&&o.raw?.length);
  if(westWalk)applyFinish(westWalk);
  if(northWall&&westWalk){
   const rearFace=bounds(northWall)[5],westEdge=bounds(westWalk)[0];
   const rear=api.pushRuntimeMesh('HOPE-PHOTO-KITCHEN-REAR-WALK',veranda.cat,color,veranda.alpha,
    api.boxRaw(westEdge,bottom,endZ,outer,top,rearFace+clearWidth),false,false);
   rear.v8Material=apron.v8Material;
   applyFinish(rear);
   report.rearWalk={id:rear.id,clearWidth,source:'wa27_0024'};
  }
  root.hopePhotoKitchenApron=report;
  api.refresh?.();
  return root.hopePhotoKitchenApron;
 }
 root.HopePhotoKitchenApron={init};
 if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(typeof window!=='undefined'?window:globalThis);

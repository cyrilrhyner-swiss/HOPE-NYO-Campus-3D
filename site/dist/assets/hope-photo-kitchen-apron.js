/* The poured concrete wraps around the kitchen in WA0020, WA0023 and WA0024.
   Keep the slab tops and widths, with the exposed edge seated on the soil. */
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
  // The retained datum under the kitchen is lower than the veranda mesh's
  // old underside. WA0020 and WA0023 show a solid face meeting packed earth.
  const ground=api.meshes.find(o=>o.id==='R28-WEST-GROUND'&&!o.hidden&&o.raw?.length);
  const grade=ground?bounds(ground)[4]:null;
  const footing=grade===null?bottom:Math.min(bottom,grade-.012);
  const westWalk=api.meshes.find(o=>o.id==='V58-KITCHEN-FENCE-SIDE-CONCRETE'&&!o.hidden&&o.raw?.length);
  const west=westWalk?bounds(westWalk):null;
  if(west&&grade!==null&&api.replaceMesh){
   // Keep the fence-side cuts through the existing strip and lower its underside.
   const westBottom=west[1],westTop=west[4];
   const raw=Array.from(westWalk.raw);
   const stretch=(westTop-footing)/(westTop-westBottom);
   for(let i=1;i<raw.length;i+=6)raw[i]=westTop+(raw[i]-westTop)*stretch;
   api.replaceMesh(westWalk,raw);
  }
  const raw=[];
  for(const [x0,x1,z1] of [[left,wallEdge,cornerZ],[wallEdge,outer,endZ]]){
   api.addQuad(raw,[x0,top,frontZ],[x1,top,frontZ],[x1,top,z1],[x0,top,z1],[0,1,0]);
   api.addQuad(raw,[x0,footing,z1],[x1,footing,z1],[x1,footing,frontZ],[x0,footing,frontZ],[0,-1,0]);
  }
  const outline=[[left,frontZ],[outer,frontZ],[outer,endZ],[wallEdge,endZ],[wallEdge,cornerZ],[left,cornerZ]];
  for(let i=0;i<outline.length;i++){
   const [ax,az]=outline[i],[bx,bz]=outline[(i+1)%outline.length];
   const length=Math.hypot(bx-ax,bz-az);
   api.addQuad(raw,[ax,footing,az],[bx,footing,bz],[bx,top,bz],[ax,top,az],[(bz-az)/length,0,(ax-bx)/length]);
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
  if(ground){
   // This worn shoulder follows the front edge around the garden corner.
   // Taper it beside the wall where roots and grass meet the concrete again.
   const soil=[];
   const y=grade+.004;
   function edge(run){
    for(let i=1;i<run.length;i++){
     const a=run[i-1],b=run[i];
     api.addQuad(soil,[a[0],y,a[1]],[b[0],y,b[1]],[b[2],y,b[3]],[a[2],y,a[3]],[0,1,0]);
    }
   }
   const gardenToe=outer+.71, cornerToe=frontZ-1.16;
   edge([
    [left,frontZ,left,frontZ-.51],
    [left+2.06,frontZ,left+1.98,frontZ-.99],
    [left+4.05,frontZ,left+4.12,frontZ-1.22],
    [left+6.24,frontZ,left+6.12,frontZ-1.02],
    [outer-2.52,frontZ,outer-2.60,frontZ-1.34],
    [outer,frontZ,gardenToe,cornerToe]
   ]);
   edge([
    [outer,frontZ,gardenToe,cornerToe],
    [outer,frontZ+1.52,outer+.74,frontZ+1.36],
    [outer,frontZ+3.34,outer+.58,frontZ+3.20],
    [outer,frontZ+5.31,outer+.66,frontZ+5.37],
    [outer,endZ-2.86,outer+.48,endZ-2.99],
    [outer,endZ-1.41,outer+.33,endZ-1.51],
    [outer,endZ-.43,outer+.13,endZ-.43]
   ]);
   if(west){
    const [wx,,wz]=west;
    // The shorter fenced side shows only a narrow shoulder beyond its walk.
    edge([
     [wx,endZ-.25,wx-.12,endZ-.25],
     [wx,endZ-1.72,wx-.28,endZ-1.80],
     [wx,wz+4.83,wx-.34,wz+4.69],
     [wx,wz+2.40,wx-.24,wz+2.33],
     [wx,wz,wx-.39,wz-.19]
    ]);
   }
   const soilMesh=api.pushRuntimeMesh('HOPE-PHOTO-KITCHEN-APRON-SOIL-TOE','terrain','#9e7a60',1,soil,false,false);
   soilMesh.v8Material=4;
   report.soilToe={mesh:soilMesh.id,datum:ground.id,grade,sources:['wa27_0020','wa27_0023','wa27_0027']};
  }
  // WA0024 shows the same narrow walk along the fence-facing masonry.
  // Join the two side strips at their existing corner line.
  const northWall=api.meshes.find(o=>o.id==='R28-KITCHEN-WALL-NORTH'&&o.raw?.length);
  if(westWalk)applyFinish(westWalk);
  if(northWall&&westWalk){
   const rearFace=bounds(northWall)[5],westEdge=bounds(westWalk)[0];
   const rear=api.pushRuntimeMesh('HOPE-PHOTO-KITCHEN-REAR-WALK',veranda.cat,color,veranda.alpha,
    api.boxRaw(westEdge,footing,endZ,outer,top,rearFace+clearWidth),false,false);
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

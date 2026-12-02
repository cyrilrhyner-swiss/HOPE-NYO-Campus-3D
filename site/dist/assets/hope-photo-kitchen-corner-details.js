// Low kitchen-corner planting and the joined cooking platform.
(function (root) {
 'use strict';

 const scene = root.hopePhotoCorrectionScene;
 if (!scene || root.hopePhotoKitchenCornerDetails) return;

 const meshes = scene.meshes;
 const active = id => meshes.find(mesh => mesh.id === id && !mesh.hidden && mesh.raw?.length);
 function bounds(mesh) {
  const min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity];
  for (let i = 0; i < mesh.raw.length; i += 6) {
   for (let axis = 0; axis < 3; axis++) {
    min[axis] = Math.min(min[axis],mesh.raw[i+axis]);
    max[axis] = Math.max(max[axis],mesh.raw[i+axis]);
   }
  }
  return {min,max};
 }
 function mesh(id,category,color,material,raw) {
  const item = scene.pushRuntimeMesh(id,category,color,1,raw,false,false);
  item.v8Material = material;
  return item;
 }
 function triangle(raw,a,b,c,normal) {
  raw.push(...a,...normal,...b,...normal,...c,...normal);
 }
 function makeCrown(raw,x,y,z,r,h,seed) {
  const n = 8, top = [x+.019,y+h,z-.016];
  const ring = Array.from({length:n},(_,i)=>{
   const a = i*Math.PI/4, offset = r*(.84+.16*Math.sin(seed*1.73+i*5.21));
   return [x+Math.cos(a)*offset,y+h*.50,z+Math.sin(a)*offset];
  });
  const foot = point=>[x+(point[0]-x)*.85,y,z+(point[2]-z)*.85];
  for (let i = 0; i < n; i++) {
   const a = ring[i], b = ring[(i+1)%n];
   const angle = (i+.5)*Math.PI/4;
   triangle(raw,top,b,a,[Math.cos(angle)*.61,.79,Math.sin(angle)*.61]);
   scene.addQuad(raw,a,b,foot(b),foot(a),[Math.cos(angle),0,Math.sin(angle)]);
  }
 }
 const report = {};

 // The same flowers appear below the banana crowns in WA0049 and WA0052.
 // Keep the far end of the veranda approach and the mapped fence clear.
 const groups = [[-14.25,39.18,.43,.51],[-13.40,39.02,.58,.77],[-12.63,38.92,.57,.75],
  [-11.76,39.23,.48,.48],[-10.99,38.98,.39,.49],[-10.28,38.85,.35,.37]];
 const leaves = [[],[],[]], blossoms = [];
 for (const [g,[x,z,r,h]] of groups.entries()) {
  for (let j = 0; j < 7; j++) {
   const angle = j*2.399963+g*.7, spread = r*(.28+(j%3)*.16);
   makeCrown(leaves[j%3],x+Math.cos(angle)*spread,-.151,z+Math.sin(angle)*spread,r*.49,h*(.34+(j%4)*.14),j+g);
  }
  for (let i = 0; i < 89; i++) {
   const a = i*2.399963+g*.65, radius = Math.sqrt((i%37+.5)/37)*r*.84;
   const yy = -.16+h*(.36+.64*(1-radius/r))*(.81+.19*Math.sin(i*7.11)**2);
   const px = x+radius*Math.cos(a), pz = z+radius*Math.sin(a);
   const dx = Math.cos(a+.61), dz = Math.sin(a+.61), length = .085+(i%6)*.011, width = length*.32;
   const base = [px,yy,pz], tip = [px+dx*length,yy+.034,pz+dz*length];
   const mid = [px+dx*length*.5,yy+.027,pz+dz*length*.5];
   const leaf=leaves[(i+g)%3];
   triangle(leaf,base,[mid[0]-dz*width,mid[1],mid[2]+dx*width],tip,[0,1,0]);
   triangle(leaf,base,tip,[mid[0]+dz*width,mid[1],mid[2]-dx*width],[0,1,0]);
   if (i%5===0) {
    const top=yy+.055, centre=[px,top-.007,pz], spread=.026+(i%4)*.004;
    for (let j=0;j<5;j++) {
     const p=a+j*Math.PI*2/5;
     const at=theta=>[px+Math.cos(theta)*spread,top,pz+Math.sin(theta)*spread];
     triangle(blossoms,centre,at(p+.43),at(p-.43),[0,1,0]);
    }
   }
  }
 }
 leaves.forEach((raw,i)=>mesh('HOPE-PHOTO-KITCHEN-CORNER-SHRUB-'+i,'trees',['#466533','#5b7533','#71863c'][i],5,raw));
 mesh('HOPE-PHOTO-KITCHEN-CORNER-BLOSSOMS','trees','#dcaa37',5,blossoms);
 report.kitchenGround={sources:['p_0515_0049','p_0515_0052'],groups};

 // Match the joined platform and high metal panel between the vessels in the
 // cooking close-up. Preserve both vessel centres, dimensions and lid heights.
 const connector = active('R28-V41-KITCHEN-PLINTH-CONNECTOR');
 const housing = active('R28-V41-KITCHEN-COMMON-HOUSING');
 const vessels = [1,2].map(i=>active('R28-V41-KITCHEN-COOKING-VESSEL-'+i));
 if (connector && housing && vessels.every(Boolean)) {
  const {min,max}=bounds(connector);
  const [x0,y0,z0]=min, [x1,y1,z1]=max, middle=(x0+x1)/2;
  const link=[];
  const near=x=>z0-.36+.10*(1-Math.abs(x-middle)/((x1-x0)/2));
  for(const [a,b] of [[x0,middle],[middle,x1]]) {
   scene.addQuad(link,[a,y1,z1],[b,y1,z1],[b,y1,near(b)],[a,y1,near(a)],[0,1,0]);
   scene.addQuad(link,[a,y1,near(a)],[b,y1,near(b)],[b,y0,near(b)],[a,y0,near(a)],[0,0,-1]);
  }
  scene.addQuad(link,[x1,y1,z1],[x0,y1,z1],[x0,y0,z1],[x1,y0,z1],[0,0,1]);
  const platform=mesh('HOPE-PHOTO-KITCHEN-COOKING-PLINTH-BRIDGE',connector.cat,'#4b4d49',connector.v8Material??21,link);
  const metal=mesh('HOPE-PHOTO-KITCHEN-COOKING-METAL-HOUSING',housing.cat,'#8b8174',9,
   scene.boxRaw(x0+.11,y1,z0+.24,x1-.11,.925,z1));
  platform.r28KitchenFurniture=connector.r28KitchenFurniture;
  metal.r28KitchenFurniture=housing.r28KitchenFurniture;
  connector.hidden=true;
  housing.hidden=true;
  report.cooking={source:'oct26_kitchen_cooking',vessels:vessels.map(vessel=>vessel.id),
   estimatedHousingTop:.925,originals:[connector.id,housing.id]};
 }
 root.hopePhotoKitchenCornerDetails=report;
 scene.refresh?.();
})(window);

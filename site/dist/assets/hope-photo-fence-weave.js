// Upper twists and the interlocking knuckles of the galvanized wire are visible
// against the sky in May 0089. Close bays at the entrance and RT01 use the
// dimensions of the light geometry, and are built only in a detail session.
(function(root){
 'use strict';
 const scene=root.hopePhotoCorrectionScene;
 if(!scene||root.hopePhotoFenceWeave)return;
 const source=scene.meshes.filter(mesh=>mesh.hopeFenceBay);
 for(const coarse of source){
  const {start,end,width,rise,rows,leans}=coarse.hopeFenceBay;
  const dx=end[0]-start[0],dz=end[2]-start[2],length=Math.hypot(dx,dz);
  const ux=dx/length,uz=dz/length,count=Math.round(length/width),raw=[];
  function station(s,y,depth){
   const t=s/length,lean=(leans[0]*(1-t)+leans[1]*t)*(y+.245)/2.275;
   return [start[0]+(s+lean)*ux-depth*uz,y,start[2]+(s+lean)*uz+depth*ux];
  }
  for(let column=0;column<=count;column++)for(const hand of [-1,1]){
   // Each adjacent pair interlocks at alternate half courses. Following the
   // wire as one continuous strand avoids exposed ends inside the cloth.
   if(column===0&&hand<0||column===count&&hand>0)continue;
   const x=column*width,points=[station(x,.08,hand*.0027)];
   for(let row=1;row<=rows*2;row++){
    const odd=row%2,turn=odd?hand:-hand;
    const s=x+(odd?hand*width*.5:0),y=.08+row*rise*.5;
    points.push(station(s-turn*.0035,y-.006,turn*.0035));
    points.push(station(s+turn*.002,y,turn*.0012));
    points.push(station(s-turn*.0035,y+.006,-turn*.0035));
   }
   // Short folds project beyond the upper horizontal tension wire in 0089.
   points.push(station(x+hand*.006,.08+rows*rise+.025,hand*.0025));
   raw.push(...scene.v17TubeRaw(points,.0017,3));
  }
  const mesh=scene.pushRuntimeMesh(coarse.id+'-WOVEN','landscape','#9da19d',1,raw,false,false);
  mesh.v8Material=9;mesh.hopeBoundaryFence=true;
  const lod={x:(start[0]+end[0])*.5,z:(start[2]+end[2])*.5};
  coarse.hopeFenceLod=lod;mesh.hopeFenceLod=lod;mesh.hopeWovenWire=true;
 }
 root.hopePhotoFenceWeave={bays:source.length,sources:['p_0515_0039','p_0515_0043','p_0520_0089']};
 scene.refresh();
})(window);

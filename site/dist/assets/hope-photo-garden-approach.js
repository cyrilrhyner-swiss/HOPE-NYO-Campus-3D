// Ground cover and fence finish along the October garden approaches.
(function(root){
 'use strict';
 const scene=root.hopePhotoCorrectionScene;
 if(!scene||root.hopePhotoGardenApproach)return;
 const active=id=>scene.meshes.find(mesh=>mesh.id===id&&!mesh.hidden&&mesh.raw?.length);
 const color=mesh=>'#'+mesh.col.map(value=>Math.round(value*255).toString(16).padStart(2,'0')).join('');
 const report={sources:['wa27_0028','wa27_0029','wa27_0031'],plots:[],bluePosts:[],meshes:[]};
 function mesh(id,category,col,raw,material){
  const result=scene.pushRuntimeMesh(id,category,col,1,raw,false,false);
  result.v8Material=material;
  report.meshes.push(id);
  return result;
 }
 function triangle(dst,a,b,c){
  const u=b.map((value,i)=>value-a[i]),v=c.map((value,i)=>value-a[i]);
  const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const length=Math.hypot(...normal);
  if(length<1e-8)return;
  const unit=normal.map(value=>value/length);
  if(unit[1]<0){[b,c]=[c,b];unit.forEach((value,i)=>unit[i]=-value);}
  dst.push(...a,...unit,...b,...unit,...c,...unit);
 }
 function limits(raw){
  const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<raw.length;i+=6)for(let j=0;j<3;j++){
   low[j]=Math.min(low[j],raw[i+j]);high[j]=Math.max(high[j],raw[i+j]);
  }
  return [...low,...high];
 }

 // The photographs show leaf masses on both sides of the path to T02.
 // Keep the original plot envelopes and replace only their rectangular tops.
 const beds=active('HOPE-PHOTO-GARDEN-PATH-CLEAR-BEDS')||active('HOPE-PHOTO-GARDEN-RETAINED-BED-MARKERS');
 const crops=active('HOPE-PHOTO-GARDEN-PATH-CLEAR-SHOOTS')||active('HOPE-PHOTO-GARDEN-RETAINED-CROP-MARKERS');
 const floatsPerMarker=30*18;
 if(beds&&crops&&beds.raw.length===crops.raw.length&&beds.raw.length%floatsPerMarker===0){
  const oldBeds=[],oldCrops=[],earth=[],leaf=[[],[],[]];
  for(let i=0;i<beds.raw.length;i+=floatsPerMarker){
   const bed=beds.raw.slice(i,i+floatsPerMarker),crop=crops.raw.slice(i,i+floatsPerMarker);
   const [x0,,z0,x1,y1,z1]=limits(bed),centerX=(x0+x1)/2,centerZ=(z0+z1)/2;
   if(centerX<43||centerZ<46){
    oldBeds.push(...bed);oldCrops.push(...crop);
    continue;
   }
   report.plots.push({x0,z0,x1,z1});
   earth.push(...bed);
   for(let clump=0;clump<6;clump++){
    const x=x0+(x1-x0)*(.23+.27*(clump%3));
    const z=z0+(z1-z0)*(.29+.42*Math.floor(clump/3));
    const reach=Math.min(x-x0,x1-x,z-z0,z1-z)*.88;
    for(let blade=0;blade<6;blade++){
     const angle=blade*2.39996+clump*.91+i*.0007;
     const dx=Math.cos(angle),dz=Math.sin(angle),height=.12+.105*(.5+.5*Math.sin(angle*3.5));
     const foot=[x,y1+.004,z],tip=[x+dx*reach,y1+height,z+dz*reach];
     const mid=[x+dx*reach*.52,y1+height*.78,z+dz*reach*.52];
     const shoulder=side=>[mid[0]-dz*reach*.30*side,mid[1]-.022,mid[2]+dx*reach*.30*side];
     const raw=leaf[(blade+clump)%3];
     triangle(raw,foot,shoulder(1),mid);
     triangle(raw,mid,shoulder(1),tip);
     triangle(raw,foot,mid,shoulder(-1));
     triangle(raw,mid,tip,shoulder(-1));
    }
   }
  }
  if(report.plots.length&&oldBeds.length){
   mesh('HOPE-PHOTO-GARDEN-OTHER-BED-MARKERS',beds.cat,color(beds),oldBeds,beds.v8Material);
   mesh('HOPE-PHOTO-GARDEN-OTHER-CROP-MARKERS',crops.cat,color(crops),oldCrops,crops.v8Material);
   mesh('HOPE-PHOTO-GARDEN-PATH-CROP-SOIL',beds.cat,'#70614a',earth,4);
   leaf.forEach((raw,i)=>mesh('HOPE-PHOTO-GARDEN-PATH-CROP-LEAVES-'+i,crops.cat,['#4a6f3c','#61854a','#769455'][i],raw,5));
   beds.hidden=true;
   crops.hidden=true;
  }
 }

 for(const id of ['R28-FENCE-POST-224-12','R28-FENCE-POST-224-13','R28-FENCE-POST-225-0','R28-FENCE-POST-225-1']){
  const post=active(id);
  if(!post)continue;
  post.col=[40/255,118/255,155/255];
  report.bluePosts.push(id);
 }

 // A narrow patch of bare soil is visible around the rendered concrete base.
 const tank=scene.entities?.rt03?.pos;
 if(tank&&root.hopePhotoGardenPath?.initialized){
  const [x,,z]=tank,centre=[x,.0078,z],raw=[],segments=36;
  function edge(i){
   const a=i*Math.PI*2/segments,r=1.51+.07*Math.sin(a*3+.57)+.04*Math.cos(a*7);
   return [x+r*Math.cos(a),centre[1],z+r*Math.sin(a)];
  }
  for(let i=0;i<segments;i++)triangle(raw,centre,edge(i+1),edge(i));
  mesh('HOPE-PHOTO-RT03-BARE-SOIL','terrain','#8e7757',raw,4);
 }
 root.hopePhotoGardenApproach=report;
 scene.refresh?.();
})(window);

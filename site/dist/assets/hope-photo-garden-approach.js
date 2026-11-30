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

 // WA0028 and the office view show grass reaching the garden-side plinth
 // and a wider, irregular strip of bare earth on the side toward the apron.
 const tank=scene.entities?.rt03?.pos;
 if(tank&&root.hopePhotoGardenPath?.initialized){
  const [x,,z]=tank,centre=[x,.0078,z],raw=[],segments=36;
  function edge(i){
   const a=i*Math.PI*2/segments;
   const wallSide=Math.max(0,-Math.sin(a));
   const irregularEdge=.034*Math.sin(a*7+.57)+.022*Math.cos(a*13);
   const r=Math.min(1.55,1.24+.28*wallSide*wallSide+irregularEdge);
   return [x+r*Math.cos(a),centre[1],z+r*Math.sin(a)];
  }
  const perimeter=Array.from({length:segments},(_,i)=>edge(i));
  for(let i=0;i<segments;i++)triangle(raw,centre,perimeter[(i+1)%segments],perimeter[i]);
  const bareSoil=mesh('HOPE-PHOTO-RT03-BARE-SOIL','terrain','#8e7757',raw,4);
  report.tankSoil={centre:[x,z],radii:perimeter.map(([px,,pz])=>Math.hypot(px-x,pz-z))};

  // Narrow tufts grow at the garden-facing toe in both the May and October
  // originals. Leave the stretches of exposed soil between them visible.
  const plinth=root.hopePhotoTankPlinths?.rt03;
  if(plinth){
   const clumps=[
    {bearing:158,spread:1.15,offset:.004,depth:.005,height:.116,leaves:6},
    {bearing:165,spread:1.45,offset:.009,depth:.011,height:.144,leaves:8},
    {bearing:198,spread:1.35,offset:.004,depth:.007,height:.126,leaves:7},
    {bearing:210,spread:1.80,offset:.012,depth:.014,height:.150,leaves:8}
   ];
   const roots=[],grass=[[],[],[]];
   for(const [j,clump] of clumps.entries()){
    const cluster=[];
    for(let i=0;i<clump.leaves;i++){
     const phase=i*2.39996+j*.86;
     const angle=(clump.bearing+clump.spread*Math.sin(phase))*Math.PI/180;
     const radius=plinth.baseRadius+clump.offset+clump.depth*(.5+.5*Math.cos(phase*1.27));
     const px=x+radius*Math.cos(angle),pz=z+radius*Math.sin(angle),y=centre[1];
     const heading=angle+.72*Math.sin(phase*1.63),dx=Math.cos(heading),dz=Math.sin(heading);
     const h=clump.height*(.52+.48*(.5+.5*Math.cos(phase*1.43)));
     const reach=.035+.076*(.5+.5*Math.sin(phase*.73));
     const w=.0045+.003*(.5+.5*Math.cos(phase*2.1));
     const foot=[px,y,pz],tip=[px+reach*dx,y+h,pz+reach*dz];
     const mid=[px+reach*.29*dx,y+h*.66,pz+reach*.29*dz];
     const left=[mid[0]-w*dz,mid[1]-.006,mid[2]+w*dx];
     const right=[mid[0]+w*dz,mid[1]-.006,mid[2]-w*dx];
     const blades=grass[(i+j)%grass.length];
     triangle(blades,foot,left,mid);
     triangle(blades,mid,left,tip);
     triangle(blades,foot,mid,right);
     triangle(blades,mid,tip,right);
     cluster.push(foot);
    }
    roots.push(cluster);
   }
   const palette=['#435733','#586d40','#6b7e47'];
   const meshes=grass.map((blades,i)=>mesh('HOPE-PHOTO-RT03-TOE-GRASS-'+i,'trees',palette[i],blades,5).id);
   report.toeGrass={soil:bareSoil.id,roots,meshes,sources:['p_0520_0049','p_0520_0070','wa27_0028','oct26_office_tank']};
  }

  // The October close views also show a separate line of exposed soil along
  // the concrete. Use the authored apron edge, where the raised lawn overlay
  // previously covered the outermost part of the retained concrete surface.
  const apron=active('site-P_SLAB-HOPE-PHOTO-RETAINED')||active('site-P_SLAB-V30-RETAINED');
  const lawn=active('HOPE-PHOTO-GARDEN-CURVED-GRASS-MARGIN');
  if(apron&&lawn&&scene.clipPolygon&&scene.replaceMesh){
   const corners=[];
   for(let i=0;i<apron.raw.length;i+=6){
    const point=apron.raw.slice(i,i+3);
    if(point[0]>x-6&&point[0]<x+2&&point[2]>z-2.42&&point[2]<z-1.35)corners.push(point);
   }
   const outside=Math.max(...corners.map(p=>p[2])),inside=Math.min(...corners.map(p=>p[2]));
   const edgeX=corners.filter(p=>Math.abs(p[2]-outside)<.001).map(p=>p[0]);
   const first=Math.min(...edgeX),last=Math.max(...edgeX);
   if(last-first>7&&last-first<8&&outside-inside>.74&&outside-inside<.90){
    const remaining=[],planes=[[0,first,true],[0,last,false],[2,inside,true],[2,outside,false]];
    for(let i=0;i<lawn.raw.length;i+=18){
     const face=[0,6,12].map(j=>Array.from(lawn.raw.slice(i+j,i+j+6)));
     for(const poly of scene.clipPolygon(face,planes).outside){
      for(let j=1;j+1<poly.length;j++)remaining.push(...poly[0],...poly[j],...poly[j+1]);
     }
    }
    scene.replaceMesh(lawn,remaining);
    // Follow the broken lawn edge in the ground-level WA0028 comparison.
    // Only the garden side of the margin varies; the concrete edge stays fixed.
    const widths=[.12,.16,.23,.25,.215,.235,.21,.235,.24,.20,.22,.17,.12];
    const strip=[],level=centre[1]+.0022;
    for(let i=1;i<widths.length;i++){
     const a=first+(last-first)*(i-1)/(widths.length-1),b=first+(last-first)*i/(widths.length-1);
     triangle(strip,[a,level,outside],[a,level,outside+widths[i-1]],[b,level,outside]);
     triangle(strip,[a,level,outside+widths[i-1]],[b,level,outside+widths[i]],[b,level,outside]);
    }
    const soil=mesh('HOPE-PHOTO-RT03-APRON-SOIL-MARGIN','terrain','#645245',strip,4);
    report.apronSoil={mesh:soil.id,apron:apron.id,lawn:lawn.id,edge:[first,last,outside],widths,level,
     sources:['wa27_0028','oct26_office_tank','p_0520_0070','p_0520_0049'],
     status:'Thin bare margin beside the retained concrete edge. Width and tone are visual estimates.'};
   }
  }
 }
 root.hopePhotoGardenApproach=report;
 scene.refresh?.();
})(window);

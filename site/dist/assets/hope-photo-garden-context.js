/* October photos 25/30–32 show uneven soil margins, mixed low crops and
   denser garden-side foliage. All plant set-out remains illustrative. */
(function(root){'use strict';
 let report=null;
 function init(api){
  if(report)return report;
  if(!api?.meshes||!api.pushRuntimeMesh||!api.addQuad||!root.hopeGardenLettuce)return null;
  const find=id=>api.meshes.find(o=>o.id===id&&!o.hidden&&o.raw?.length),lettuce=root.hopeGardenLettuce;
  const soil=find('HOPE-T01-GARDEN-LETTUCE-SOIL'),leafSources=[0,1,2].map(i=>find('HOPE-T01-GARDEN-LETTUCE-'+i));
  const beds=find('garden-beds'),shoots=find('garden-shoots'),field=find('site-P_GARDEN');
  if(!soil||leafSources.some(o=>!o)||!beds||!shoots||!field||lettuce.centres.length!==96||lettuce.beds.length!==6)return null;
  // The original indicative CAD batches contain 77 separate, 30-triangle
  // markers in the same order. Retain every marker outside the near field.
  if(beds.raw.length!==77*540||shoots.raw.length!==beds.raw.length)return null;
  const rand=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x);};
  const normal=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d);};
  function tri(raw,a,b,c){let u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];if(n[1]<0){[b,c]=[c,b];n=n.map(x=>-x);}n=normal(n);for(const p of [a,b,c])raw.push(...p,...n);}
  const inside=(x,z,p)=>{let yes=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;};
  const fieldPolygon=[[.22,45.6],[6.8,45.8],[8.5,47.1],[12.2,46.9],[17.0,48.1],[18.7,51.4],[16.8,54.7],[18.6,57.3],[16.5,59.5],[11.4,59.9],[7.2,59.0],[3.6,60.0],[.22,58.4]];
  const triangles=o=>{const t=[];for(let i=0;i+17<o.raw.length;i+=18)t.push([0,6,12].map(j=>[o.raw[i+j],o.raw[i+j+1],o.raw[i+j+2]]));return t;};
  const fieldTriangles=triangles(field),blocked=api.meshes.filter(o=>!o.hidden&&/^site-P_(PATH|SLAB)/.test(o.id)).flatMap(triangles);
  function inTri(x,z,t){const [a,b,c]=t,d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(d)<1e-10)return false;const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d;return u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7;}
  const clear=(x,z,r=0)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]].every(p=>inside(p[0],p[1],fieldPolygon)&&fieldTriangles.some(t=>inTri(...p,t))&&!blocked.some(t=>inTri(...p,t)));
  const floor=field.raw[1]+.008,prepared=[],retired=[],created=[],variations=[],outlines=[];
  const prepare=(id,raw,col,material,cat='landscape',flags={})=>prepared.push({id,raw,col,material,cat,flags});
  const sourceColor=o=>'#'+o.col.map(c=>Math.round(c*255).toString(16).padStart(2,'0')).join('');
  // Replace square-edged soil boxes with shallow, tapered irregular margins,
  // wholly inside each retained bed. All 96 lettuce centres are retained.
  const soilRaw=[],bedFloor=lettuce.gardenBounds[4]+.035;
  for(const [i,b] of lettuce.beds.entries()){
   const [x0,z0,x1,z1]=b,w=x1-x0,d=z1-z0;
   const outline=[[x0+.09,z0+.04],[x0+w*.38,z0+.015+rand(i,1)*.045],[x1-.12,z0+.035],[x1-.015,z0+d*.31],[x1-.035,z1-.10],[x0+w*.57,z1-.018],[x0+.11,z1-.035],[x0+.018,z0+d*.57]];
   const center=[(x0+x1)/2,bedFloor+.002,(z0+z1)/2],inner=outline.map(p=>[center[0]+(p[0]-center[0])*.975,bedFloor+.002,center[2]+(p[1]-center[2])*.975]);
   for(let k=0;k<outline.length;k++){const j=(k+1)%outline.length;tri(soilRaw,center,inner[k],inner[j]);const a=[outline[k][0],bedFloor-.025,outline[k][1]],c=[outline[j][0],bedFloor-.025,outline[j][1]];tri(soilRaw,a,inner[j],inner[k]);tri(soilRaw,a,c,inner[j]);}
   outlines.push(outline);
  }
  prepare('HOPE-PHOTO-T01-IRREGULAR-SOIL-MARGINS',soilRaw,'#796047',4);retired.push(soil);
  const refinedLeaves=[[],[],[]];
  for(let batch=0;batch<3;batch++){
   const src=leafSources[batch];let offset=0;
   for(let seed=0;seed<lettuce.centres.length;seed++){
    const c=lettuce.centres[seed],sx=.78+rand(seed,21)*.35,sy=.76+rand(seed,22)*.48,angle=(rand(seed,23)-.5)*.45,co=Math.cos(angle),si=Math.sin(angle),leanX=(rand(seed,24)-.5)*.07,leanZ=(rand(seed,25)-.5)*.07;
    const count=Array.from({length:14},(_,k)=>k).filter(k=>(k+seed)%3===batch).length*16*18,end=offset+count;
    if(end>src.raw.length)return null;
    for(let k=offset;k<end;k+=6){const px=(src.raw[k]-c.x)*sx,pz=(src.raw[k+2]-c.z)*sx,h=src.raw[k+1]-bedFloor;
     const n=normal([src.raw[k+3]/sx,src.raw[k+4]/sy,src.raw[k+5]/sx]),nx=n[0]*co-n[2]*si,nz=n[0]*si+n[2]*co;
     refinedLeaves[batch].push(c.x+px*co-pz*si+leanX*h,bedFloor+h*sy,c.z+px*si+pz*co+leanZ*h,nx,n[1],nz);
    }
    if(batch===0)variations.push({x:c.x,z:c.z,scaleXZ:sx,scaleY:sy});offset=end;
   }
   if(offset!==src.raw.length)return null;
   prepare('HOPE-PHOTO-T01-LETTUCE-VARIATION-'+batch,refinedLeaves[batch],sourceColor(src),src.v8Material,src.cat,{hopeLettuce:true});retired.push(src);
  }
  const selected=[],retainedBeds=[],retainedShoots=[];
  for(let i=0;i<77;i++){
   const b=[Infinity,Infinity,-Infinity,-Infinity];for(let k=i*540;k<(i+1)*540;k+=6){b[0]=Math.min(b[0],beds.raw[k]);b[1]=Math.min(b[1],beds.raw[k+2]);b[2]=Math.max(b[2],beds.raw[k]);b[3]=Math.max(b[3],beds.raw[k+2]);}
   const contained=[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]].every(p=>clear(...p));
   if(contained)selected.push(i);else{retainedBeds.push(...beds.raw.slice(i*540,(i+1)*540));retainedShoots.push(...shoots.raw.slice(i*540,(i+1)*540));}
  }
  if(selected.length<8)return null;
  prepare('HOPE-PHOTO-GARDEN-RETAINED-BED-MARKERS',retainedBeds,sourceColor(beds),beds.v8Material??4,beds.cat);
  prepare('HOPE-PHOTO-GARDEN-RETAINED-CROP-MARKERS',retainedShoots,sourceColor(shoots),shoots.v8Material??5,shoots.cat);retired.push(beds,shoots);
  const foliage=[[],[],[]],ground=[[],[],[]],grass=[],plants=[],grassCentres=[],shrubs=[];
  function leaf(raw,x,y,z,angle,length,width,rise){const dx=Math.cos(angle),dz=Math.sin(angle),a=[x,y,z],b=[x+dx*length*.53-dz*width,y+rise*.55,z+dz*length*.53+dx*width],c=[x+dx*length,y+rise,z+dz*length],d=[x+dx*length*.53+dz*width,y+rise*.55,z+dz*length*.53-dx*width],m=[x+dx*length*.50,y+rise*.64+.016,z+dz*length*.50];if(![a,b,c,d,m].every(p=>clear(p[0],p[2])))return;tri(raw,a,b,m);tri(raw,b,c,m);tri(raw,c,d,m);tri(raw,d,a,m);}
  // Mixed low crop forms are clustered inside the retained cultivated field,
  // leaving the kitchen perimeter and all existing path triangles untouched.
  for(let i=0;i<27;i++)for(let j=0;j<21;j++){
   const seed=i*31+j,x=.55+i*.67+(rand(seed,41)-.5)*.30,z=45.95+j*.66+(rand(seed,42)-.5)*.30;
   if(!clear(x,z,.36)||rand(seed,43)<.13)continue;
   const h=.15+rand(seed,44)*.26,angle=rand(seed,45)*Math.PI*2,r=.22+rand(seed,46)*.105;
   for(let k=0;k<6;k++)leaf(foliage[(seed+k)%3],x,floor+.012,z,angle+k*2.399,r*(.8+rand(seed,k+50)*.24),.055+rand(seed,k+60)*.045,h*(.63+rand(seed,k+70)*.37));
   plants.push({x,z,height:h,radius:r});
  }
  // Small irregular ground patches soften the soil/grass boundary instead of
  // adding a coplanar sheet over the entire original garden surface.
  for(let i=0;i<540;i++){
   const x=.3+rand(i,81)*18.3,z=45.65+rand(i,82)*14.2,r=.10+rand(i,83)*.23;
   if(!clear(x,z,r))continue;const bucket=i%3,pts=[];for(let k=0;k<7;k++){const a=k*Math.PI*2/7,rr=r*(.75+rand(i,k+90)*.25);pts.push([x+Math.cos(a)*rr,floor+.001+(i%3)*.0008,z+Math.sin(a)*rr]);}
   for(let k=0;k<7;k++)tri(ground[bucket],[x,floor+.002,z],pts[k],pts[(k+1)%7]);
  }
  for(let i=0;i<190;i++){
   const x=.35+rand(i,101)*18.2,z=45.7+rand(i,102)*14.1;if(!clear(x,z,.16))continue;
   const h=.15+rand(i,103)*.35,angle=rand(i,104)*Math.PI*2;
   for(let k=0;k<4;k++){const a=angle+k*2.1,dx=Math.cos(a),dz=Math.sin(a),w=.014+rand(i,k+110)*.01;tri(grass,[x-dz*w,floor,z+dx*w],[x+dz*w,floor,z-dx*w],[x+dx*h*.25,floor+h,z+dz*h*.25]);}grassCentres.push({x,z,height:h});
  }
  // Low leafy clumps near the kitchen-side field edge reflect the denser
  // foliage in photos25/32. These are foliage masses, not new tree trunks.
  const shrubRaw=[[],[]];
  for(let i=0;i<7;i++){
   const x=.82+rand(i,121)*1.0,z=46.7+i*1.13,r=.37+rand(i,122)*.16,h=.43+rand(i,123)*.35;if(!clear(x,z,r))continue;
   for(let j=0;j<22;j++){const a=j*2.399+rand(i,124),rr=r*Math.sqrt(rand(j,i+130)),px=x+Math.cos(a)*rr,pz=z+Math.sin(a)*rr,py=floor+h*(.32+.57*(1-rr/r));leaf(shrubRaw[j%2],px,py,pz,a,.22+rand(j,i+140)*.20,.055+rand(j,i+150)*.035,.025+rand(j,i+160)*.05);}shrubs.push({x,z,radius:r,height:h});
  }
  foliage.forEach((raw,i)=>prepare('HOPE-PHOTO-KITCHEN-MIXED-CROPS-'+i,raw,['#6b8e4c','#779a52','#587c43'][i],5));
  ground.forEach((raw,i)=>prepare('HOPE-PHOTO-KITCHEN-SOIL-GRASS-PATCHES-'+i,raw,['#677e49','#8b7758','#536f42'][i],4));
  prepare('HOPE-PHOTO-KITCHEN-GRASS-CLUMPS',grass,'#6b874c',5);
  shrubRaw.forEach((raw,i)=>prepare('HOPE-PHOTO-KITCHEN-LOW-FOLIAGE-'+i,raw,['#4b7041','#628248'][i],5,'trees',{v13Tree:true,v14Tree:true,v13TreeRole:'foliage',v51TreeNear:false,v50TreeConflictCandidate:false}));
  for(const p of prepared){if(!p.raw.length)continue;const o=api.pushRuntimeMesh(p.id,p.cat,p.col,1,p.raw,false,false);o.v8Material=p.material;Object.assign(o,p.flags);o.hopePhotoGardenContext=true;created.push(o.id);}
  for(const o of retired)o.hidden=true;
  report={sources:['wa27_0020','wa27_0025','wa27_0026','wa27_0027'],created,retired:retired.map(o=>o.id),fieldPolygon,selectedMarkerIndices:selected,lettuce:{centres:variations,bedOutlines:outlines,originalFootprint:lettuce.gardenBounds.slice(),heads:96},plants,grassCentres,shrubs,status:'Photographs support mixed low crops, irregular soil margins and denser garden-side foliage. Individual crop/clump positions, species, density and heights are illustrative. Buildings, fences, paths, original tree centres, T01 garden footprint and distant field markers are retained.'};
  root.hopePhotoGardenContext=report;lettuce.contextRefinement={heads:96,meshIds:created.filter(id=>id.startsWith('HOPE-PHOTO-T01-')),centresUnchanged:true};api.refresh?.();return report;
 }
 root.HopePhotoGardenContext={init};if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(typeof window!=='undefined'?window:globalThis);

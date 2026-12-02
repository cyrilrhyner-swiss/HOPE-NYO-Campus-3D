/* October kitchen and storage photographs constrain the visible apron,
   vent registers, soffit materials and the shape of the canopy framing. */
(function(root){
 'use strict';
 let report=null;
 const prefix='HOPE-PHOTO-FINAL-';
 function init(api){
  if(report)return report;
  if(!api?.meshes||!api.pushRuntimeMesh||!api.boxRaw)return null;
  const find=id=>api.meshes.find(o=>o.id===id&&!o.hidden&&!o.r28Retired&&o.raw?.length);
  function bounds(raw){
   const out=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
   for(let i=0;i<raw.length;i+=6)for(let axis=0;axis<3;axis++){
    out[axis]=Math.min(out[axis],raw[i+axis]);
    out[axis+3]=Math.max(out[axis+3],raw[i+axis]);
   }
   return out;
  }
  const color=o=>'#'+o.col.map(c=>Math.round(c*255).toString(16).padStart(2,'0')).join('');
  const created=[];
  function emit(name,raw,{cat='existing',col='#aba18a',material=21,roof=false,photoOnly=false,alpha=1}={}){
   const o=api.pushRuntimeMesh(prefix+name,cat,col,alpha,raw,roof,photoOnly);
   o.v8Material=material;
   o.hopePhotoFinalKitchen=true;
   created.push(o.id);
   return o;
  }
  const repairs={};

  // Red-brown rails and crosspieces under the blue canopy are visible from
  // the front and from the corner. Fit to the current three-post arrangement.
  const canopy=find('R28-KITCHEN-VERANDA-ROOF');
  const posts=['WEST','EAST'].map(side=>find('HOPE-PHOTO-KITCHEN-VERANDA-CORNER-'+side));
  posts.splice(1,0,find('HOPE-PHOTO-KITCHEN-VERANDA-MIDDLE-PIER'));
  if(canopy&&posts.every(Boolean)){
   const roof=bounds(canopy.raw),p=posts.map(o=>bounds(o.raw));
   const xs=p.map(b=>(b[0]+b[3])/2),z=p.reduce((v,b)=>v+((b[2]+b[5])/2),0)/p.length;
   const top=roof[1]-.003,underside=top-.055,wallZ=roof[5]-.09,lo=roof[0]+.06,hi=roof[3]-.06;
   if(xs[0]>lo&&xs[2]<hi&&z>roof[2]&&wallZ>z+.4&&p.every(b=>Math.abs(b[4]-roof[1])<.07)){
    const raw=[];
    for(const axisZ of [z,wallZ])raw.push(...api.boxRaw(lo,underside,axisZ-.025,hi,top,axisZ+.025));
    const rafters=[];
    for(let bay=0;bay<xs.length-1;bay++){
     const span=xs[bay+1]-xs[bay],spaces=Math.ceil(span/1.28);
     for(let j=1;j<spaces;j++){
      const x=xs[bay]+span*j/spaces;
      raw.push(...api.boxRaw(x-.021,top-.046,z-.025,x+.021,top,wallZ+.025));
      rafters.push(x);
     }
    }
    // The existing corner brackets are the end members. Add the common
    // crosspiece where the existing middle support meets the wall-side beam.
    const middle=xs[1];
    raw.push(...api.boxRaw(middle-.023,top-.052,z-.025,middle+.023,top,wallZ+.025));
    // WA0021 resolves an open triangular bracket above the middle green
    // post. Its top chord is the crosspiece above. Seat the wall plate
    // on the actual masonry between the shutter and the double doorway.
    const middleBay=find('R28-V36-KITCHEN-FRONT-WALL--8.38');
    let brace=null;
    if(middleBay){
     const [bayLeft,,faceZ,bayRight,bayTop]=bounds(middleBay.raw);
     if(middle>bayLeft+.05&&middle<bayRight-.05&&top<bayTop&&Math.abs(faceZ-wallZ)<.08){
      const tipZ=z+.038,backZ=faceZ-.010,tipY=top-.044,backY=top-.219;
      const slope=(backY-tipY)/(backZ-tipZ);
      const diagonal=api.boxRaw(middle-.023,-.020,tipZ,middle+.023,.020,backZ);
      for(let k=0;k<diagonal.length;k+=6){
       diagonal[k+1]+=tipY+slope*(diagonal[k+2]-tipZ);
       const nx=diagonal[k+3],ny=diagonal[k+4],nz=diagonal[k+5]-slope*ny;
       const length=Math.hypot(nx,ny,nz);
       diagonal[k+3]=nx/length;diagonal[k+4]=ny/length;diagonal[k+5]=nz/length;
      }
      raw.push(...diagonal,...api.boxRaw(middle-.043,backY-.039,faceZ-.022,middle+.043,top-.003,faceZ));
      brace={source:'wa27_0021',wall:middleBay.id,post:posts[1].id,dimensionsEstimated:true};
     }
    }
    const frame=emit('KITCHEN-CANOPY-STEEL',raw,{col:'#75463d',material:9,roof:true});
    // The gutter-side blue face in WA0021 and WA0020 ends in a narrow
    // folded lip. Seat it on the exposed edge without changing the collector.
    const [x0,y0,frontZ,x1]=roof;
    const hem=emit('KITCHEN-CANOPY-HEM',
     api.boxRaw(x0,y0-.002,frontZ-.014,x1,y0+.022,frontZ+.012),
     {cat:canopy.cat,col:'#236c91',material:9,roof:true});
    repairs.canopy={sources:['wa27_0020','wa27_0021','p_0515_0052'],outerAxis:z,wallAxis:wallZ,middlePost:middle,rafters,mesh:frame.id,brace,hem:hem.id};
    const soffit=find('HOPE-PHOTO-KITCHEN-VERANDA-UNDERSIDE');
    if(soffit&&api.addQuad&&api.replaceMesh){
     const [,y,near,,,far]=bounds(soffit.raw),raw=[],depth=.009;
     const count=Math.round((x1-x0)/.27),pitch=(x1-x0)/count;
     // WA0021 shows shallow folds running from the wall to the blue eave.
     // Shape the visible underside inside the existing roof footprint.
     const profile=[[0,0],[.10,depth],[.23,depth],[.33,0],[1,0]];
     for(let i=0;i<count;i++)for(let j=1;j<profile.length;j++){
      const [a,da]=profile[j-1],[b,db]=profile[j];
      const lo=x0+(i+a)*pitch,hi=x0+(i+b)*pitch;
      const slope=(da-db)/(hi-lo),length=Math.hypot(slope,1);
      api.addQuad(raw,[lo,y-da,near],[hi,y-db,near],[hi,y-db,far],[lo,y-da,far],
       [slope/length,-1/length,0]);
     }
     api.replaceMesh(soffit,raw);
     soffit.v8Material=9;
     repairs.canopy.profile={mesh:soffit.id,pitch,depth};
    }
    if(brace&&api.addQuad){
     const band=find('R28-KITCHEN-BAND-FRONT'),bay=find(brace.wall);
     if(band&&bay){
      const [,,faceZ,,bayTop]=bounds(bay.raw),bottom=bounds(band.raw)[4]-.001;
      const face=faceZ-.002,half=.09,paint=[];
      api.addQuad(paint,[middle-half,bottom,face],[middle-half,bayTop,face],
       [middle+half,bayTop,face],[middle+half,bottom,face],[0,0,-1]);
      const strip=emit('KITCHEN-CANOPY-WALL-PAINT',paint,{col:color(band),material:2});
      repairs.canopy.brace.paint=strip.id;
     }
    }
   }
  }

  // Copy only actual downward sheet triangles so the grey soffit follows
  // the retained roof pitch and the blue exterior eave remains visible.
  const roof=find('R28-STORAGE-ROOF');
  if(roof){
   const roofBounds=bounds(roof.raw);
   // The blue painted front edge in both May views has a narrow folded hem.
   // Attach the trim outside the existing sheet without changing its pitch.
   const [left,,front,right]=roofBounds;
   let low=Infinity,high=-Infinity;
   for(let i=0;i<roof.raw.length;i+=6){
    if(Math.abs(roof.raw[i+2]-front)>1e-5)continue;
    low=Math.min(low,roof.raw[i+1]);
    high=Math.max(high,roof.raw[i+1]);
   }
   let eave=null;
   if(high-low>.08 && right-left>1){
    const fascia=[],hem=[],bottom=low+.01,top=high-.004,fold=high-.033;
    const face=(raw,y0,z0,y1,z1,n)=>api.addQuad(raw,[left,y0,z0],[left,y1,z1],[right,y1,z1],[right,y0,z0],n);
    face(fascia,bottom,front,bottom,front-.008,[0,-1,0]);
    face(fascia,bottom,front-.008,fold,front-.008,[0,0,-1]);
    face(hem,fold,front-.008,fold,front-.021,[0,-1,0]);
    face(hem,fold,front-.021,top,front-.021,[0,0,-1]);
    face(hem,top,front-.021,top,front,[0,1,0]);
    const options={cat:roof.cat,material:9,roof:true,photoOnly:roof.photoOnly};
    const downstand=emit('STORAGE-FRONT-EAVE-FASCIA',fascia,{...options,col:'#195a9e'});
    const rim=emit('STORAGE-FRONT-EAVE-HEM',hem,{...options,col:'#259ed6'});
    // The street gutter overlaps the fascia from this approach. Continue the
    // photographed blue finish along its outer line without altering drainage.
    const gutter=find('V54-FORMER-KITCHEN-STREET-GUTTER');
    if(gutter)gutter.col=rim.col.slice();
    eave={sources:['p_0518_0040','p_0518_0042'],fascia:downstand.id,hem:rim.id,gutter:gutter?.id};
   }
   // The two May frontage views show daylight through one corrugated sheet
   // bounded by the blue eave and recessed front wall above the door.
   const door=find('V49-STORAGE-DOOR-LINTEL');
   let light=null;
   if(door && api.clipPolygon && api.replaceMesh){
    const doorBounds=bounds(door.raw);
    const width=.88, cx=(doorBounds[0]+doorBounds[3])/2+.43;
    const x0=cx-width/2, x1=cx+width/2, z0=roofBounds[2]+.058, z1=doorBounds[2]-.015;
    let underside;
    for(let i=0;i<roof.raw.length;i+=18)if(roof.raw[i+4]<-.9){underside=roof.raw.slice(i,i+6);break;}
    if(underside && z1-z0>.85 && x0>roofBounds[0] && x1<roofBounds[3]){
     const [px,py,pz,nx,ny,nz]=underside;
     const soffitAt=(x,z)=>py-(nx*(x-px)+nz*(z-pz))/ny;
     const kept=[], planes=[[0,x0,true],[0,x1,false],[2,z0,true],[2,z1,false]];
     for(let i=0;i<roof.raw.length;i+=18){
      const triangle=[0,6,12].map(j=>Array.from(roof.raw.slice(i+j,i+j+6)));
      if(Math.abs(triangle[0][4])<.9){kept.push(...roof.raw.slice(i,i+18));continue;}
      for(const polygon of api.clipPolygon(triangle,planes).outside){
       for(let j=1;j+1<polygon.length;j++)kept.push(...polygon[0],...polygon[j],...polygon[j+1]);
      }
     }
     api.replaceMesh(roof,kept);
     const ribs=10, sheet=[], corrugation=.004;
     // Use one translucent weathering surface; a second coplanar translucent
     // underside would needlessly compound its opacity in lightweight mode.
     function section(i,z){
      const x=x0+width*i/(2*ribs);
      return [x,soffitAt(x,z)+.007-(i%2)*corrugation,z];
     }
     for(let i=0;i<2*ribs;i++){
      const a=section(i,z0),b=section(i,z1),c=section(i+1,z1),d=section(i+1,z0);
      const dx=(d[1]-a[1])/(d[0]-a[0]),dz=(b[1]-a[1])/(b[2]-a[2]),len=Math.hypot(dx,1,dz);
      api.addQuad(sheet,a,b,c,d,[-dx/len,1/len,-dz/len]);
     }
     const panel=emit('STORAGE-PORCH-DAYLIGHT-SHEET',sheet,{cat:roof.cat,col:'#eee8d3',material:2,roof:true,alpha:.61,photoOnly:roof.photoOnly});
     // A dark transverse batten crosses the panel in both views. The existing
     // longitudinal beams are retained. Its section and station are estimated.
     const z=(z0+z1)/2, y=soffitAt(cx,z)-.002, batten=api.boxRaw(roofBounds[0]+.32,y-.042,z-.023,roofBounds[3]-.32,y,z+.023);
     emit('STORAGE-PORCH-CROSS-BATTEN',batten,{cat:roof.cat,col:'#654e3c',material:9,roof:true,photoOnly:roof.photoOnly});
     light={sources:['p_0518_0040','p_0518_0042'],panel:panel.id,bounds:[x0,z0,x1,z1],ribs};
    }
   }
   const raw=[];
   for(let i=0;i+17<roof.raw.length;i+=18){
    if(roof.raw[i+4]>-.8)continue;
    for(let k=0;k<18;k+=6){
     const [x,y,z,nx,ny,nz]=roof.raw.slice(i+k,i+k+6);
     raw.push(x,y-.002,z,nx,ny,nz);
    }
   }
   if(raw.length){
    emit('STORAGE-CORRUGATED-SOFFIT',raw,{cat:roof.cat,col:'#a3aaa2',material:3,roof:true,photoOnly:roof.photoOnly});
    repairs.storage={sources:['oct26_passage','oct26_storage_tank','oct26_storage_wide'],roof:roof.id,triangles:raw.length/18,porchDaylight:light,frontEave:eave};
   }
  }

  // May 0045 looks along the outside of the eastern store wall. Its first
  // jamb is exposed brick with a black foot and a mint band across its face.
  // A second mint strip is visible midway along this wall in 0040 and 0045.
  const eastWall=find('R28-STORAGE-WALL-R');
  if(eastWall && roof && api.addQuad){
   const b=bounds(eastWall.raw);
   const findCorner=id=>api.meshes.find(o=>!o.hidden && o.raw?.length && o.id.startsWith(id) &&
    Math.abs(bounds(o.raw)[3]-b[3])<.018 && Math.abs(bounds(o.raw)[2]-b[2])<.12);
   const pier=findCorner('R28-V36-STORE-CORNER-'),cap=findCorner('HOPE-PHOTO-STORAGE-CORNER-TOP-');
   const stripe=api.meshes.find(o=>!o.hidden && o.raw?.length && o.id.startsWith('R28-V36-STORE-BAND-X-') &&
    Math.abs(bounds(o.raw)[3]-b[3])<.018);
   const plinth=api.meshes.find(o=>!o.hidden && o.raw?.length && o.id.startsWith('R28-V36-STORE-PLINTH-X-') &&
    Math.abs(bounds(o.raw)[3]-b[3])<.025);
   if(pier && cap && stripe && plinth){
    const corner=bounds(pier.raw),band=bounds(stripe.raw),base=bounds(plinth.raw);
    const brick=emit('STORAGE-EAST-PORCH-BRICK-RETURN',[...pier.raw,...cap.raw],{cat:eastWall.cat,col:color(eastWall),material:17});
    brick.hopeFastClay=eastWall.hopeFastClay;
    pier.hidden=true;
    cap.hidden=true;
    // Model only the film of paint, letting the face retain its brick depth.
    const wrap=(tag,y0,y1,surface)=>{
     const [x0,,z0,x1,,z1]=corner,p=.0015,raw=[];
     api.addQuad(raw,[x0-p,y0,z0-p],[x0-p,y1,z0-p],[x1+p,y1,z0-p],[x1+p,y0,z0-p],[0,0,-1]);
     for(const [x,n] of [[x0-p,-1],[x1+p,1]]){
      const za=n<0?z1:z0-p,zb=n<0?z0-p:z1;
      api.addQuad(raw,[x,y0,za],[x,y1,za],[x,y1,zb],[x,y0,zb],[n,0,0]);
     }
     return emit(tag,raw,{cat:pier.cat,col:color(surface),material:2});
    };
    wrap('STORAGE-EAST-PORCH-PAINT-BAND',band[1],band[4],stripe);
    wrap('STORAGE-EAST-PORCH-PAINT-FOOT',base[1],base[4],plinth);
    const highBand=find('V55-STORAGE-ROOF-WALL-INFILL-RIGHT'),plane=roof.raw;
    let roofFace=0;
    while(roofFace<plane.length && plane[roofFace+4]>-.9)roofFace+=18;
    if(highBand && roofFace<plane.length){
     const x=Math.max(bounds(highBand.raw)[3],b[3])+.002,zMid=(b[2]+b[5])/2,w=.19;
     const za=zMid-w/2,zb=zMid+w/2;
     const top=z=>plane[roofFace+1]-(plane[roofFace+3]*(x-plane[roofFace])+plane[roofFace+5]*(z-plane[roofFace+2]))/plane[roofFace+4]-.003;
     const paint=[];
     api.addQuad(paint,[x,base[4],za],[x,top(za),za],[x,top(zb),zb],[x,base[4],zb],[1,0,0]);
     emit('STORAGE-EAST-SIDE-PAINTED-PIER',paint,{cat:pier.cat,col:color(stripe),material:2});
     repairs.storeEastWall={sources:['p_0518_0040','p_0518_0042','p_0518_0045'],brickReturn:brick.id,mintStrip:{z:zMid,width:w}};
    }
   }
  }

  // Both May frontage photographs show groups of crossed breeze blocks
  // immediately above the windows and door. Keep the retained lintels and
  // opening axes below this photographed level.
  const frontVentSpecs=[
   ['V49-STORAGE-WINDOW-L-UPPER',4],
   ['V49-STORAGE-DOOR-LINTEL',3],
   ['V49-STORAGE-WINDOW-R-UPPER',5]
  ];
  const frontVentParts=frontVentSpecs.map(([id,count])=>({source:find(id),count}));
  if(frontVentParts.every(o=>o.source)&&typeof api.addQuad==='function'){
   const bands=frontVentParts.map(o=>({...o,b:bounds(o.source.raw)}));
   const loY=2.265,hiY=2.48;
   if(bands.every(({b,count})=>b[3]-b[0]>count*.23&&b[1]<loY&&b[4]>hiY&&b[5]-b[2]>.15)){
    const lattice=[],details=[];
    for(const {source,count,b} of bands){
     const [x0,y0,z0,x1,y1,z1]=b;
     const cell=.245,width=cell*count,lo=(x0+x1-width)/2,hi=lo+width,masonry=[];
     const add=(a,lower,c,higher)=>masonry.push(...api.boxRaw(a,lower,z0,c,higher,z1));
     add(x0,y0,x1,loY);
     add(x0,hiY,x1,y1);
     add(x0,loY,lo,hiY);
     add(hi,loY,x1,hiY);
     emit('STORAGE-FRONT-VENTED-'+count,masonry,{col:color(source),material:source.v8Material??17}).v49Storage=true;
     source.hidden=true;
     const edge=.025,face=z0-.008,depth=.095,cy=(loY+hiY)/2;
     function crossbar(x0,y0,x1,y1){
      const len=Math.hypot(x1-x0,y1-y0),dx=(y0-y1)*.009/len,dy=(x1-x0)*.009/len;
      const poly=[[x0-dx,y0-dy],[x1-dx,y1-dy],[x1+dx,y1+dy],[x0+dx,y0+dy]];
      const front=poly.map(([x,y])=>[x,y,face]),back=poly.map(([x,y])=>[x,y,face+depth]);
      api.addQuad(lattice,...front.slice().reverse(),[0,0,-1]);
      api.addQuad(lattice,...back,[0,0,1]);
      for(let i=0;i<4;i++){
       const j=(i+1)%4,dx=front[j][0]-front[i][0],dy=front[j][1]-front[i][1],length=Math.hypot(dx,dy);
       api.addQuad(lattice,front[i],front[j],back[j],back[i],[dy/length,-dx/length,0]);
      }
     }
     lattice.push(...api.boxRaw(lo,loY,face,hi,loY+edge,face+depth));
     lattice.push(...api.boxRaw(lo,hiY-edge,face,hi,hiY,face+depth));
     for(let cellIndex=0;cellIndex<count;cellIndex++){
      const a=lo+cellIndex*cell,c=a+cell,cx=(a+c)/2;
      lattice.push(...api.boxRaw(a,loY+edge,face,a+edge,hiY-edge,face+depth));
      for(const [dx,dy] of [[-1,-1],[-1,1],[1,-1],[1,1]]){
       const px=cx+dx*(cell/2-edge),py=cy+dy*((hiY-loY)/2-edge);
       crossbar(px,py,cx+dx*.039,cy+dy*.035);
     }
      const ring=[[cx-.065,cy],[cx,cy-.061],[cx+.065,cy],[cx,cy+.061]];
      for(let j=0;j<ring.length;j++)crossbar(...ring[j],...ring[(j+1)%ring.length]);
     }
     lattice.push(...api.boxRaw(hi-edge,loY+edge,face,hi,hiY-edge,face+depth));
     details.push({source:source.id,cells:count,bounds:[lo,loY,face,hi,hiY,face+depth]});
    }
    emit('STORAGE-FRONT-BREEZE-BLOCKS',lattice,{col:'#90a887',material:2}).v49Storage=true;
    repairs.storageFront={sources:['p_0518_0040','p_0518_0042','p_0518_0045'],bands:details};
   }
  }

  // boxRaw has outward normals but clockwise face indices. Use outward
  // winding too so both sides of the new openings render consistently.
  function solidBox(...bounds){
   const raw=api.boxRaw(...bounds);
   for(let i=0;i<raw.length;i+=18){
    const second=raw.slice(i+6,i+12);
    raw.copyWithin(i+6,i+12,i+18);
    for(let j=0;j<6;j++)raw[i+12+j]=second[j];
   }
   return raw;
  }

  // WA0023 shows exposed brick above the continuous mint head and dark
  // painted jamb feet. Keep the original lintel and opening as authored.
  const lintel=find('R28-KITCHEN-WALL-LINTEL-W');
  const sideWalls=[45.18,53.55].map(z=>find('R28-V36-KITCHEN-SIDE-WALL-'+z));
  const jambs=[52.6,53.55].map(z=>find('R28-V36-KITCHEN-SIDE-DOOR-JAMB-'+z));
  const frontPlinth=find('R28-KITCHEN-PLINTH');
  if(lintel&&sideWalls.every(Boolean)&&jambs.every(Boolean)&&frontPlinth&&api.addQuad){
   lintel.col=sideWalls[0].col.slice();
   lintel.v8Material=sideWalls[0].v8Material;
   // The west band is about 11% of the adjacent door height in WA0023.
   const raw=[],offset=.0015,h=.23;
   function paintFace(x,z0,z1){
    api.addQuad(raw,[x,0,z0],[x,0,z1],[x,h,z1],[x,h,z0],[-1,0,0]);
   }
   function paintReturn(z,x0,x1,sign){
    const points=[[x0,0,z],[x1,0,z],[x1,h,z],[x0,h,z]];
    api.addQuad(raw,...(sign>0?points:points.reverse()),[0,0,sign]);
   }
   for(const [i,wall] of sideWalls.entries()){
    const [wx,,wz0,,,wz1]=bounds(wall.raw),[jx,,jz0,,,jz1]=bounds(jambs[i].raw);
    const wallFace=wx-offset,jambFace=jx-offset;
    paintFace(wallFace,i?jz1:wz0,i?wz1:jz0);
    paintFace(jambFace,jz0,jz1);
    paintReturn(i?jz1+offset:jz0-offset,jambFace,wallFace,i?1:-1);
    // Only the outside lip turns into the reveal. There is no coating
    // across the threshold or inside the clear doorway.
    paintReturn(i?jz0-offset:jz1+offset,jambFace,wx+.015,i?-1:1);
   }
   const plinth=emit('KITCHEN-WEST-PAINTED-PLINTH',raw,{cat:lintel.cat,col:color(frontPlinth),material:2});
   repairs.westEntrance={sources:['wa27_0023','wa27_0020','wa27_0021'],lintel:lintel.id,plinth:plinth.id,height:h};
  }

  // WA0020 shows seven staggered courses of open brickwork on the front,
  // just above the veranda and inboard of the garden-side corner pier.
  const upperFront=find('R28-V47-KITCHEN-TOP-END-0');
  const cornerBay=find('R28-V36-KITCHEN-FRONT-WALL--4.92');
  if(upperFront && cornerBay && canopy){
   const cap=bounds(upperFront.raw), bay=bounds(cornerBay.raw), veranda=bounds(canopy.raw);
   // WA0020 shows seven short courses just over the canopy. The higher
   // wall between the vent and the main roof is solid brick.
   const sill=veranda[4]+.015, head=Math.min(cap[4]-.065,bay[4]+.335);
   const right=bay[3]-.68, left=right-.72;
   if(bay[0]<left && cap[0]<bay[0] && Math.abs(cap[3]-bay[3])<.005 &&
      Math.abs(cap[1]-bay[4])<.005 && sill<bay[4] && head-sill>.25 && head<cap[4]){
    const raw=[], gaps=[];
    const add=(x0,y0,x1,y1)=>raw.push(...solidBox(x0,y0,bay[2],x1,y1,bay[5]));
    add(cap[0],cap[1],bay[0],cap[4]);
    add(bay[0],bay[1],bay[3],sill);
    add(bay[0],sill,left,head);
    add(right,sill,bay[3],head);
    add(bay[0],head,bay[3],cap[4]);
    const courses=7, pitch=(right-left)/3.5, clear=pitch*.46;
    for(let row=0;row<courses;row++){
     const y0=sill+(head-sill)*row/courses, y1=sill+(head-sill)*(row+1)/courses;
     const bedTop=y0+.008;
     add(left,y0,right,bedTop);
     let cursor=left;
     for(let j=0;j<3;j++){
      const center=left+pitch*(j+.5+(row%2)*.5);
      const x0=center-clear/2, x1=center+clear/2;
      add(cursor,bedTop,x0,y1);
      gaps.push([center,(bedTop+y1)/2]);
      cursor=x1;
     }
     add(cursor,bedTop,right,y1);
    }
    const wall=emit('KITCHEN-FRONT-HIGH-VENT',raw,{cat:cornerBay.cat,col:color(cornerBay),material:cornerBay.v8Material??17});
    cornerBay.hidden=true;
    upperFront.hidden=true;
    repairs.frontHighVent={sources:['wa27_0020'],mesh:wall.id,opening:[left,sill,right,head],
     depth:bay[5]-bay[2],courses,gaps};
    const side=find('R28-HOPE-PHOTO-KITCHEN-EAST-WALL-BAY-0');
    const band=find('R28-KITCHEN-BAND-FRONT');
    if(side&&band&&frontPlinth&&api.addQuad){
     // The mint corner in WA0020 turns onto the garden-facing wall, with
     // a dark foot. Follow the two active wall faces and clear the vents.
     const sideFace=bounds(side.raw),faceX=sideFace[3]+.002,faceZ=bay[2]-.002;
     const left=bay[3]-.19,far=sideFace[2]+.20,top=Math.min(sideFace[4],bay[4]);
     const plinthTop=.17;
     function wrap(y0,y1,raw){
      api.addQuad(raw,[left,y0,faceZ],[left,y1,faceZ],[faceX,y1,faceZ],[faceX,y0,faceZ],[0,0,-1]);
      api.addQuad(raw,[faceX,y0,faceZ],[faceX,y1,faceZ],[faceX,y1,far],[faceX,y0,far],[1,0,0]);
     }
     const paint=[],foot=[];
     wrap(plinthTop,top,paint);
     wrap(Math.max(0,sideFace[1]),plinthTop,foot);
     // Above the canopy only the narrow front strip is clearly visible.
     api.addQuad(paint,[left,top,faceZ],[left,cap[4],faceZ],
      [bay[3],cap[4],faceZ],[bay[3],top,faceZ],[0,0,-1]);
     const pier=emit('KITCHEN-GARDEN-CORNER-PAINT',paint,{col:color(band),material:2});
     const base=emit('KITCHEN-GARDEN-CORNER-FOOT',foot,{col:color(frontPlinth),material:2});
     repairs.gardenCorner={source:'wa27_0020',meshes:[pier.id,base.id],vent:wall.id};
    }
   }
  }

  // May 0040/0042 show a level doorstep at the blue door, a projecting
  // concrete ramp down to the soil, and one intermediate tread on the right.
  const oldRamp=find('V49-STORAGE-ENTRANCE-RAMP');
  const oldStep=find('V49-STORAGE-FRONT-STEP');
  const storeFloor=find('R28-STORAGE-FLOOR');
  if(oldRamp && oldStep && storeFloor){
   const r=bounds(oldRamp.raw), s=bounds(oldStep.raw), f=bounds(storeFloor.raw);
   // In both May frontage views the ramp reaches the earth beyond the
   // lower tread, and that tread stands proud of the upper porch on the right.
   // Plan offsets are estimates from the photo-registered views.
   const grade=-.17, toe=f[2]-2.25, landing=r[5]-.32;
   const lowerNosing=f[2]-1.02, upperNosing=f[2]-.62;
   const lowerRight=s[3]+.46, upperRight=s[3]+.04;
   if(r[0]>s[0] && r[3]<s[3] && r[4]>f[4] && landing>f[2] && s[2]<f[2] && toe<s[2]){
    // Use the existing door axis, doorstep and porch levels. The lower
    // riser sits halfway between the modeled soil and the existing porch.
    const mid=(grade+f[4])/2,base=grade-.015,deck=grade+.008;
    const raw=[],lo=r[0],hi=r[3],end=r[5],top=r[4];
    const slope=(top-deck)/(landing-toe), mag=Math.hypot(1,slope);
    const face=(a,b,c,d,n)=>api.addQuad(raw,a,b,c,d,n);
    face([lo,deck,toe],[lo,top,landing],[hi,top,landing],[hi,deck,toe],[0,1/mag,-slope/mag]);
    face([lo,top,landing],[lo,top,end],[hi,top,end],[hi,top,landing],[0,1,0]);
    for(const [z0,z1,h0,h1] of [[toe,landing,deck,top],[landing,end,top,top]]){
     face([lo,base,z0],[lo,base,z1],[lo,h1,z1],[lo,h0,z0],[-1,0,0]);
     face([hi,base,z1],[hi,base,z0],[hi,h0,z0],[hi,h1,z1],[1,0,0]);
    }
    face([lo,base,toe],[lo,deck,toe],[hi,deck,toe],[hi,base,toe],[0,0,-1]);
    face([lo,base,end],[hi,base,end],[hi,top,end],[lo,top,end],[0,0,1]);
    face([lo,base,toe],[hi,base,toe],[hi,base,end],[lo,base,end],[0,-1,0]);
    const ramp=emit('STORAGE-ENTRY-RAMP',raw,{cat:oldRamp.cat,col:color(oldRamp),material:oldRamp.v8Material??2});
    const tread=emit('STORAGE-RIGHT-ENTRY-STEP',solidBox(hi,base,lowerNosing,lowerRight,mid,upperNosing),
     {cat:oldStep.cat,col:color(oldStep),material:oldStep.v8Material??2});
    const porch=[];
    for(const [a,b] of [[f[0],lo],[hi,upperRight]]) porch.push(...solidBox(a,base,upperNosing,b,f[4],f[2]));
    const apronEdge=emit('STORAGE-FRONT-PORCH-EDGE',porch,{cat:storeFloor.cat,col:color(storeFloor),material:storeFloor.v8Material??2});
    oldRamp.hidden=true;
    oldStep.hidden=true;
    repairs.storeApproach={sources:['p_0518_0040','p_0518_0042','p_0518_0045'],
     meshes:[ramp.id,tread.id,apronEdge.id],grade,toe,landing,doorZ:end,rampWidth:hi-lo,threshold:top,stepLevel:mid,lowerNosing,upperNosing,lowerRight,upperRight};
   }
  }

  // WA0022 shows the folds of the pale sheet above the red trusses. Shape
  // the existing interior face without adding a second skin over the roof.
  const soffit=find('HOPE-PHOTO-KITCHEN-ROOF-UNDERSIDE');
  if(soffit&&api.addQuad&&api.replaceMesh){
   const [x0,,z0,x1,,z1]=bounds(soffit.raw);
   // The original sheet was pitched after its flat box normals were set.
   const endY=z=>{
    for(let i=0;i<soffit.raw.length;i+=6)if(Math.abs(soffit.raw[i+2]-z)<.001)return soffit.raw[i+1];
   };
   const y0=endY(z0),fall=(endY(z1)-y0)/(z1-z0);
   const count=Math.round((x1-x0)/.24),width=(x1-x0)/count;
   const depth=.018,profile=[[0,0],[.11,depth],[.24,depth],[.35,0],[1,0]],sheet=[],returns=[],eaves=[];
   const rearWall=find('HOPE-PHOTO-KITCHEN-REAR-VENTED-WALL');
   const west=sideWalls[0]?bounds(sideWalls[0].raw)[0]:x0;
   const rear=rearWall?bounds(rearWall.raw)[5]:z1;
   const corner=(x,z,offset)=>[x,y0+fall*(z-z0)-offset,z];
   for(let i=0;i<count;i++)for(let j=1;j<profile.length;j++){
    const [left,dl]=profile[j-1],[right,dr]=profile[j];
    const xa=x0+(i+left)*width,xb=x0+(i+right)*width;
    const slope=(dl-dr)/(xb-xa),len=Math.hypot(slope,1,fall);
    const normal=[slope/len,-1/len,fall/len],drop=x=>dl-slope*(x-xa);
    function fold(raw,a,b,near,far){
     if(b-a<1e-7||far-near<1e-7)return;
     api.addQuad(raw,corner(a,near,drop(a)),corner(a,far,drop(a)),corner(b,far,drop(b)),corner(b,near,drop(b)),normal);
    }
    const face=j===1||j===3?returns:sheet;
    // The two October exterior views show darker metal past the wall line.
    // Partition the same folds at the wall faces so the interior keeps its
    // finish and the visible roof edge keeps its pitch and profile.
    fold(eaves,xa,Math.min(xb,west),z0,z1);
    const a=Math.max(xa,west);
    fold(face,a,xb,z0,rear);
    fold(eaves,a,xb,rear,z1);
   }
   api.replaceMesh(soffit,sheet);
   // Physical folds supply the rib shading in both renderers.
   soffit.v8Material=9;
   // Less diffuse light reaches the sides of each return than the flats.
   const sides=emit('KITCHEN-ROOF-PROFILE-FLANKS',returns,{cat:soffit.cat,col:'#a8afa7',material:9,roof:true,photoOnly:soffit.photoOnly});
   const shade=eaves.length?emit('KITCHEN-WEST-REAR-EAVE-SOFFIT',eaves,{cat:soffit.cat,col:'#555e65',material:9,roof:true,photoOnly:soffit.photoOnly}):null;
   repairs.operatingKitchenRoof={flanks:sides.id,source:'wa27_0022',mesh:soffit.id,pitch:width,depth,triangles:(sheet.length+returns.length+eaves.length)/18,
    exterior:shade?{mesh:shade.id,west,rear,sources:['wa27_0023','wa27_0024']}:null};
  }

  // Both cooking views show a flat inset lid inside a wide folded lip, two
  // raised lid wires, and inclined sheet grips rising above the vessel sides.
  const lidNames=[1,2].map(i=>'R28-V41-KITCHEN-LID-'+i);
  const lids=lidNames.map(find);
  const pots=[1,2].map(i=>find('R28-V41-KITCHEN-COOKING-VESSEL-'+i));
  const lips=[1,2].map(i=>find('R28-V41-KITCHEN-VESSEL-RIM-'+i));
  const furniture=o=>{o.r28KitchenFurniture=true;return o;};
  if([...lids,...pots,...lips].every(Boolean)&&api.addQuad&&api.replaceMesh&&api.v17TubeRaw){
   const dims=lids.map(o=>bounds(o.raw));
   if(dims.every(b=>b[3]-b[0]>.95&&b[3]-b[0]<1.25&&Math.abs(b[4]-b[1])<.0001)){
    for(let i=0;i<2;i++){
     const b=dims[i],cx=(b[0]+b[3])/2,cz=(b[2]+b[5])/2,r=(b[3]-b[0])/2;
     const lip=bounds(lips[i].raw),outer=(lip[3]-lip[0])/2,top=lip[4],y=top-.012;
     const point=(angle,radius,h)=>[cx+radius*Math.cos(angle),h,cz+radius*Math.sin(angle)];
     // Revolve a section around the body's measured axis. A continuous
     // rim and recessed seat close the blue gap around the former lid.
     function band(raw,r0,h0,r1,h1){
      const dy=h1-h0,dr=r1-r0,len=Math.hypot(dy,dr);
      for(let k=0;k<32;k++){
       const a=k*Math.PI/16,c=(k+1)*Math.PI/16,angle=(a+c)/2;
       api.addQuad(raw,point(a,r0,h0),point(a,r1,h1),point(c,r1,h1),point(c,r0,h0),
        [dy*Math.cos(angle)/len,-dr/len,dy*Math.sin(angle)/len]);
      }
     }
     const lipRaw=[],edge=[],seat=[];
     band(lipRaw,outer-.009,lip[1],outer,top-.005);
     band(lipRaw,outer,top-.005,outer-.004,top);
     band(lipRaw,outer-.004,top,r+.011,top-.002);
     band(lipRaw,r+.011,top-.002,r+.011,y-.007);
     api.replaceMesh(lips[i],lipRaw);
     band(seat,r+.011,y-.007,r-.004,y-.007);
     band(edge,r,y-.008,r,y);
     furniture(emit('KITCHEN-LID-SEAT-'+(i+1),seat,{cat:'details',col:'#423b32',material:31}));
     furniture(emit('KITCHEN-LID-FOLDED-EDGE-'+(i+1),edge,{cat:'details',col:i?'#797162':'#6d685d',material:9}));
     const lowered=Array.from(lids[i].raw);
     for(let k=1;k<lowered.length;k+=6)lowered[k]=y;
     api.replaceMesh(lids[i],lowered);
     lids[i].col=i?[.45,.41,.35]:[.38,.36,.32];
     lids[i].v8Material=31;
     pots[i].col=i?[.64,.65,.63]:[.59,.62,.62];
     pots[i].v8Material=9;
     for(const o of [lids[i],pots[i],lips[i]])furniture(o);
     for(const sign of [-1,1]){
      const wire=find('R28-V41-KITCHEN-LID-HANDLE-'+(i+1)+'-'+(sign*.19));
      if(wire){
       const x=cx-sign*.20,z=cz+sign*.315,half=.076,rise=.048;
       const points=[[-half,0],[-half,rise-.010],[-half+.009,rise],[half-.009,rise],[half,rise-.010],[half,0]]
        .map(([dx,dy])=>[x+dx,y+dy,z]);
       api.replaceMesh(wire,api.v17TubeRaw(points,.0055,8));furniture(wire);
      }
      const grip=find('R28-V43-KITCHEN-SIDE-HANDLE-'+(i+1)+'-'+sign);
      if(grip){
       const raw=[],foot=outer-.009,tip=outer+.069,rise=.068,run=tip-foot;
       const thick=.007,norm=Math.hypot(run,rise),normal=[-sign*rise/norm,run/norm,0];
       const p=(t,d,h)=>[cx+sign*(foot+t*run)+normal[0]*h,top-.025+t*rise+normal[1]*h,cz+d];
       // Two narrow webs and a single crosspiece leave a finger opening.
       function strap(t0,t1,d0,d1){
        const a=p(t0,d0,0),b=p(t1,d0,0),c=p(t1,d1,0),d=p(t0,d1,0);
        const e=p(t0,d0,thick),f=p(t1,d0,thick),g=p(t1,d1,thick),h=p(t0,d1,thick);
        api.addQuad(raw,a,b,c,d,normal.map(v=>-v));api.addQuad(raw,e,h,g,f,normal);
        api.addQuad(raw,a,e,f,b,[0,0,-1]);api.addQuad(raw,d,c,g,h,[0,0,1]);
        const along=[sign*run/norm,rise/norm,0];
        api.addQuad(raw,a,d,h,e,along.map(v=>-v));api.addQuad(raw,b,f,g,c,along);
       }
       strap(0,.78,-.054,-.037);strap(0,.78,.037,.054);strap(.78,1,-.054,.054);
       api.replaceMesh(grip,raw);furniture(grip);
      }
     }
    }
    for(const o of api.meshes)if(!o.hidden&&/^R28-V41-KITCHEN-PLINTH-(?:LOBE|TOP|CONNECTOR)/.test(o.id))o.v8Material=21;
    repairs.cooking={sources:['oct26_kitchen_cooking','wa27_0022'],lids:lidNames,recess:.012,gripWidth:.108,wireRise:.048};
   }
  }

  // The far table in WA0022 has a dark timber top, apron, individual posts
  // and a low rail. Keep its dimensions and shift it slightly toward the
  // drain so the photographed gap to the cooking platform stays usable.
  const worktop=find('R28-V47-KITCHEN-FAR-WORKBENCH');
  const tableEnds=[50.81,52.46].map(z=>find('R28-V47-KITCHEN-FAR-WORKBENCH-LEG-'+z));
  if(worktop&&tableEnds.every(Boolean)&&api.replaceMesh){
   const [x0,,oldZ0,x1,,oldZ1]=bounds(worktop.raw),height=.79,under=height-.038;
   const z0=oldZ0-.17,z1=oldZ1-.17;
   const leg=.048,setback=.028,apron=[],box=(raw,...args)=>raw.push(...api.boxRaw(...args));
   api.replaceMesh(worktop,api.boxRaw(x0,under,z0,x1,height,z1));
   worktop.col=[.32,.235,.17];
   const xs=[x0+setback,x1-setback-leg],zs=[z0+setback,z1-setback-leg];
   for(let i=0;i<2;i++){
    const raw=[],z=zs[i],ground=bounds(tableEnds[i].raw)[1];
    for(const x of xs)box(raw,x,ground,z,x+leg,under,z+leg);
    api.replaceMesh(tableEnds[i],raw);tableEnds[i].col=worktop.col.slice();
    for(const y of [.17,under-.074])box(apron,xs[0]+leg,y,z+.01,xs[1],y+(y<.2?.036:.074),z+leg-.01);
   }
   for(const x of xs)box(apron,x+.01,under-.074,zs[0]+leg,x+leg-.01,under,zs[1]);
   box(apron,xs[1]+.01,.17,zs[0]+leg,xs[1]+leg-.01,.206,zs[1]);
   const frame=furniture(emit('KITCHEN-FAR-TABLE-RAILS',apron,{cat:worktop.cat,col:'#503c2e',material:worktop.v8Material??2}));
   const floor=.015;
   worktop.hopeWalkFootprint={bounds:[x0,floor,z0,x1,height,z1]};

   // WA0022 shows a shorter table against the adjacent wall. The end nearest
   // the pots is partly hidden, so its size and clearance are estimates.
   const end=[-2.69,53.71,-1.73,53.98], [left,front,right,back]=end;
   const endHeight=.755,endUnder=endHeight-.036;
   const endTop=furniture(emit('KITCHEN-SIDE-WORKTABLE-TOP',api.boxRaw(left,endUnder,front,right,endHeight,back),
    {cat:worktop.cat,col:'#8a6242',material:6}));
   endTop.hopeWalkFootprint={bounds:[left,floor,front,right,endHeight,back]};
   const endFrame=[];
   for(const x of [left+.023,right-.023-leg])for(const z of [front+.023,back-.023-leg]){
    box(endFrame,x,floor,z,x+leg,endUnder,z+leg);
   }
   for(const z of [front+.031,back-.031-leg]){
    box(endFrame,left+.067,endUnder-.071,z,right-.067,endUnder,z+.03);
   }
   box(endFrame,left+.067,.153,back-.041,right-.067,.187,back-.023);
   const endSupport=furniture(emit('KITCHEN-SIDE-WORKTABLE-FRAME',endFrame,{cat:worktop.cat,col:'#78583e',material:6}));
   repairs.worktable={source:'wa27_0022',top:worktop.id,frame:frame.id,height,leg,footprint:[x0,z0,x1,z1],
    side:{top:endTop.id,frame:endSupport.id,footprint:end}};
  }
  // WA0022 shows cool, worn concrete on both sides of the channel and
  // darker damp sediment at the bottom. Keep the photographed surface
  // palette at all quality levels, with the rectified grain in Full.
  const cookingFloor=[],drainEdges=[];
  const drainEdgePrefix='R28-V47-KITCHEN-DRAIN-EDGE-';
  for(const o of api.meshes){
   if(o.hidden||o.r28Retired)continue;
   if(/^R28-V47-KITCHEN-FLOOR-/.test(o.id))o.col=[.52,.553,.564];
   else if(o.id==='R28-V47-KITCHEN-RAISED-WORK-STRIP')o.col=[.55,.575,.578];
   else if(o.id.startsWith(drainEdgePrefix)){
    o.col=[.588,.596,.582];
    drainEdges.push(o);
   }
   else if(o.id==='R28-V47-KITCHEN-DRAIN-BOTTOM'){
    o.col=[.38,.373,.334];
    o.hopeKitchenConcrete='kitchenDrain';
    o.hopeRoomRepeat=[1.7,.32];
   }
   else continue;
   o.hopeKitchenConcrete??='kitchenCement';
   cookingFloor.push(o.id);
  }
  if(cookingFloor.length)repairs.cookingFloor={source:'wa27_0022',surfaces:cookingFloor};
  const drain=find('R28-V47-KITCHEN-DRAIN-BOTTOM');
  if(drain&&api.replaceMesh){
   // The pale coping in WA0022 catches light above darker, stained sides.
   // Reassign only the inward faces of the existing rims to keep the
   // coping, channel opening and slab heights as authored.
   const [,,near,,,far]=bounds(drain.raw),center=(near+far)/2;
   const lining=[];
   for(const edge of drainEdges){
    const [,,start,,,end]=bounds(edge.raw);
    const inward=(start+end)/2<center?1:-1;
    const coping=[],side=[];
    for(let i=0;i<edge.raw.length;i+=18){
     const face=edge.raw.slice(i,i+18);
     (face[5]*inward>.99?side:coping).push(...face);
    }
    if(side.length!==36)continue;
    api.replaceMesh(edge,coping);
    const face=emit('KITCHEN-DRAIN-INNER-'+edge.id.slice(drainEdgePrefix.length),side,
     {cat:edge.cat,col:'#827a6e',material:edge.v8Material??2});
    face.hopeKitchenConcrete='kitchenCement';
    lining.push(face.id);
   }
   if(lining.length)repairs.cookingFloor.lining=lining;
  }
  const lowerSlab=find('R28-V47-KITCHEN-FLOOR-49.49');
  if(lowerSlab&&api.addQuad){
   // Trace the irregular dark mark between the vessels and the channel,
   // and the narrower streak along the lower lip, from the uncropped photo.
   // Both tints sit inside the existing slab and leave the rim exposed.
   const [x0,,z0,x1,top,z1]=bounds(lowerSlab.raw),y=top+.0015;
   const traces=[
    [[-6.52,50.79,.025],[-6.26,50.67,.075],[-6.12,50.52,.094],[-5.96,50.41,.058],
     [-5.75,50.41,.073],[-5.62,50.31,.111],[-5.49,50.17,.064],[-5.31,50.07,.055],
     [-5.21,49.96,.048],[-5.04,49.87,.028],[-4.95,49.93,.014]],
    [[-8.83,49.55,.014],[-8.74,49.55,.035],[-8.64,49.568,.027],[-8.59,49.539,.021],
     [-8.47,49.541,.021],[-8.36,49.535,.017],[-8.29,49.533,.014],[-8.22,49.549,.026],
     [-8.13,49.552,.014],[-8.04,49.57,.01]]
   ];
   const core=[],edges=[],margin=.03;
   function point([x,z,width],scale){
    const halfWidth=Math.min(width,(z-z0-margin)/1.5,(z1-margin-z)/1.5);
    return [x,y,z+scale*halfWidth];
   }
   function strip(raw,a,b,lo,hi){api.addQuad(raw,point(a,hi),point(b,hi),point(b,lo),point(a,lo),[0,1,0]);}
   if(traces.every(trace=>trace.every(([x,z])=>x>x0+margin&&x<x1-margin&&z>z0+margin&&z<z1-margin))){
    for(const trace of traces)for(let i=1;i<trace.length;i++){
     const [a,b]=[trace[i-1],trace[i]];
     strip(core,a,b,-1,1);strip(edges,a,b,-1.5,-1);strip(edges,a,b,1,1.5);
    }
    const marks=[['CORE',core,.29],['EDGES',edges,.095]].map(([part,raw,alpha])=>
     emit('KITCHEN-FLOOR-DAMP-'+part,raw,{cat:lowerSlab.cat,col:'#403b33',material:lowerSlab.v8Material??2,alpha}).id);
    repairs.cookingFloor.damp={source:'wa27_0022',surface:lowerSlab.id,marks};
   }
  }
  report={status:'Photo-informed visual details. Apron widths, vent openings, steel sections and lid edges are estimates.',created,repairs};
  root.hopePhotoFinalKitchen=report;
  if(created.length||cookingFloor.length)api.refresh?.();
  return report;
 }
 root.HopePhotoFinalKitchen={init};
 if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(typeof window!=='undefined'?window:globalThis);

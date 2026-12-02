/* User-confirmed kitchen side windows and corner veranda supports.
   Opening sizes/set-out are photo estimates; original meshes stay recoverable. */
(function(root){'use strict';
 let initialized=false;
 function init(api){
  if(initialized)return root.hopePhotoKitchenRepair;
  if(!api?.meshes||!api.pushRuntimeMesh||!api.boxRaw)return null;
  const source=api.meshes.filter(o=>!o.hidden&&o.raw?.length&&/^R28-V60-KITCHEN-SIDE-WINDOW-WALL-/.test(o.id));
  if(source.length!==4)return null;
  const bounds=parts=>{const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(const o of parts)for(let i=0;i<o.raw.length;i+=6)for(let j=0;j<3;j++){b[j]=Math.min(b[j],o.raw[i+j]);b[j+3]=Math.max(b[j+3],o.raw[i+j]);}return b;};
  const b=bounds(source),[x0,y0,z0,x1,y1,z1]=b,x=(x0+x1)/2;
  const openings=[[48.60,49.85],[51.55,52.80]],sill=1.02,head=1.94;
  const retired=api.meshes.filter(o=>!o.hidden&&o.raw?.length&&(/^(?:R28-)?V60-KITCHEN-SIDE-WINDOW-/.test(o.id)));
  const color=o=>'#'+o.col.map(c=>Math.round(c*255).toString(16).padStart(2,'0')).join('');
  const made=[];
  function mesh(id,raw,col,mat=17,alpha=1){const o=api.pushRuntimeMesh(id,'existing',col,alpha,raw,false,false);o.v8Material=mat;o.hopePhotoKitchenRepair=true;made.push(o.id);return o;}
  const wallColor=color(source[0]);
  function wall(id,a,c,lo,hi){return mesh('R28-HOPE-PHOTO-KITCHEN-EAST-WALL-'+id,api.boxRaw(x0,lo,a,x1,hi,c),wallColor);}
  let cursor=z0;
  for(let i=0;i<openings.length;i++){
   const [a,c]=openings[i],tag='R28-HOPE-PHOTO-KITCHEN-EAST-WINDOW-'+(i+1);
   wall('BAY-'+i,cursor,a,y0,y1);wall('BELOW-'+i,a,c,y0,sill);wall('ABOVE-'+i,a,c,head,y1);cursor=c;
   const frame=(id,za,zb,ya,yb,col='#2672a0')=>mesh(tag+'-'+id,api.boxRaw(x-.11,ya,za,x+.11,yb,zb),col,id.startsWith('MINT')?2:9);
   frame('MINT-LEFT',a-.075,a,sill-.075,head+.075,'#96c8a8');frame('MINT-RIGHT',c,c+.075,sill-.075,head+.075,'#96c8a8');
   frame('MINT-SILL',a-.075,c+.075,sill-.075,sill,'#96c8a8');frame('MINT-HEAD',a-.075,c+.075,head,head+.075,'#96c8a8');
   const rim=frame('BLUE-LEFT',a,a+.04,sill,head);
   const fixed=[rim,frame('BLUE-RIGHT',c-.04,c,sill,head),
    frame('BLUE-SILL',a,c,sill,sill+.04),frame('BLUE-HEAD',a,c,head-.04,head)];
   for(let j=1;j<8;j++){const z=a+(c-a)*j/8;fixed.push(frame('BAR-'+j,z-.012,z+.012,sill+.04,head-.04));}
   const glass=mesh('HOPE-PHOTO-KITCHEN-EAST-WINDOW-'+(i+1)+'-GLASS',api.boxRaw(x-.004,sill+.04,a+.04,x+.004,head-.04,c-.04),'#2d4856',8,.22);
   glass.v12WindowGlazing=true;glass.v12WindowAssembly=tag;
   // An inward casement clears the seven stationary bars. Its handing is illustrative.
   root.hopeWindowSashes?.register({id:glass.id,axis:'x',side:1,
    aperture:{plane:x,lo:a+.04,hi:c-.04,bottom:sill+.04,top:head-.04}},
    {leafCount:1,swing:-1,hingePlane:x-.14,frame:rim,fixed});
  }
  wall('LAST',cursor,z1,y0,y1);
  for(const o of retired)o.hidden=true;
  const shutter=api.meshes.find(o=>o.id==='R28-KITCHEN-WINDOW-SHUTTER'&&!o.hidden);
  if(shutter){
   const [lo,bottom,minZ,hi,top,maxZ]=bounds([shutter]);
   root.hopeWindowSashes?.register({id:shutter.id,axis:'z',side:-1,
    aperture:{plane:(minZ+maxZ)/2,lo,hi,bottom,top}},
    {leafCount:1,swing:-1,hingePlane:minZ,opaque:true});
  }
  // The end posts sit on the projected building corners, beneath the veranda
  // eaves. Keep the photographed intermediate post and all original roof steel.
  const front=api.meshes.find(o=>o.id==='R28-KITCHEN-BAND-FRONT'&&!o.hidden),posts=[];
  if(front){const fb=bounds([front]);
   for(const [side,oldId,targetX]of [['WEST','R28-KITCHEN-VERANDA-POST--10.7',fb[0]],['EAST','R28-KITCHEN-VERANDA-POST--2.2',fb[3]]]){
    const old=api.meshes.find(o=>o.id===oldId&&!o.hidden&&o.raw?.length);if(!old)continue;
    const ob=bounds([old]),dx=targetX-(ob[0]+ob[3])/2,raw=Array.from(old.raw);for(let i=0;i<raw.length;i+=6)raw[i]+=dx;
    const replacement=mesh('HOPE-PHOTO-KITCHEN-VERANDA-CORNER-'+side,raw,color(old),old.v8Material??9,old.alpha);replacement.roof=old.roof;old.hidden=true;
    const postZ=(ob[2]+ob[5])/2,top=ob[4],wallZ=fb[2]+.02;
    // Both exterior kitchen photos show a small red triangular bracket at
    // the veranda corner. Its section and exact drop are visual estimates.
    if(api.v17TubeRaw)for(const [part,points]of [['TOP',[[targetX,top-.03,postZ],[targetX,top-.03,wallZ]]],['DIAGONAL',[[targetX,top-.03,postZ],[targetX,top-.35,wallZ]]],['WALL',[[targetX,top-.35,wallZ],[targetX,top-.03,wallZ]]]]){
     const bracket=mesh('HOPE-PHOTO-KITCHEN-VERANDA-BRACKET-'+side+'-'+part,api.v17TubeRaw(points,.019,8),'#843f38',9);bracket.roof=true;
    }
    posts.push({id:replacement.id,source:old.id,cornerX:targetX,z:postZ});
   }
  }
  // Pass13: photo21's middle support lines up with the visible mint pier
  // between shutter and doorway. This is a provisional photo-based set-out,
  // not a confirmed dimension. Retain the authored source for reversal.
  let middlePost=null;
  const middle=api.meshes.find(o=>o.id==='R28-KITCHEN-VERANDA-POST--6.6'&&!o.hidden&&o.raw?.length);
  if(middle){
   const sourceX=-6.6,trialX=-7.68,dx=trialX-sourceX,raw=Array.from(middle.raw);
   for(let i=0;i<raw.length;i+=6)raw[i]+=dx;
   const replacement=api.pushRuntimeMesh('HOPE-PHOTO-KITCHEN-VERANDA-MIDDLE-PIER',middle.cat,color(middle),middle.alpha,raw,middle.roof,middle.photoOnly);
   // Preserve material, category, alpha and visibility metadata; the new
   // mesh owns its buffer/raw data while the source stays recoverable.
   for(const key of ['v8Material','v14Building','v11Toilet','v22GardenToilet','v26Building','v33PlanVariant','hopeDoorOpenKey','hopeDoorClosedKey','v9Planting','v10UnverifiedPipe'])if(middle[key]!==undefined)replacement[key]=middle[key];
   // The original post's default materialFor classification is paint(2).
   // Pin it explicitly because the replacement ID does not contain "post".
   replacement.v8Material=middle.v8Material??2;
   replacement.col=[...middle.col];replacement.hopePhotoKitchenRepair=true;
   made.push(replacement.id);middle.hidden=true;
   middlePost={id:replacement.id,source:middle.id,sourceX,trialX,deltaX:dx,z:43.98,sources:['wa27_0021'],status:'Provisional photo-based set-out at the visible inter-opening pier; exact station unmeasured. Photo21 remains needs_work.'};
  }
  initialized=true;
  if(api.entities?.kitchenForest)api.entities.kitchenForest.desc=api.entities.kitchenForest.desc.replace(/one blue barred window/gi,'two blue barred windows').replace(/one barred window/gi,'two barred windows');
  root.hopePhotoKitchenRepair={sources:['wa27_0020','wa27_0021','wa27_0027','User correction: two windows on the garden/north side'],eastWallBounds:b,openings:openings.map(([a,c])=>({z0:a,z1:c,y0:sill,y1:head})),cornerPosts:posts,middlePost,retired:retired.map(o=>o.id),created:made,status:'Two side windows and corner supports confirmed; aperture dimensions and exact set-out remain photo estimates. The middle support station is a provisional photo21 pier alignment, not a confirmed dimension.'};
  api.refresh?.();return root.hopePhotoKitchenRepair;
 }
 root.HopePhotoKitchenRepair={init};if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(typeof window!=='undefined'?window:globalThis);

/* Photo 3 identifies Middle Class/A2. Its main board adjoins the low-Z rear
   door; the schematic CAD board was on the opposite partition. The existing
   rear openings and high-Z rooflight independently establish this view. */
(function(root){'use strict';
 const factoryOriginal={"geometryFrame":"V33","photoKey":"oct26_a_middle","photoSha256":"4d8949464c33a2853d42b147ec4a17345dc2022c90d30c1e737665a7ce6ca60a","photoTitle":"Block A \u00b7 Middle Class","eye":[53.074239389109145,1.062059187733413,23.732184213170278],"yaw":-0.6740644435175955,"el":-0.07630454311530242,"dist":8.301715827874311,"fovDeg":78,"rollDeg":0,"notes":"","createdAt":"2026-10-28T15:33:37.808Z","updatedAt":"2026-10-29T06:13:24.308Z","photoAspect":1.3333333333333333,"viewport":{"width":1393,"height":1045},"viewState":{"roof":true,"roofA":true,"roofB":true,"roofNew":true,"trees":true,"photo":true,"furniture":true,"tanks":true,"section":{"enabled":false,"axis":"y","value":2.4,"reverse":false,"includeSite":false}}};
 let report=null;
 function init(api){
  if(report)return report;
  if(!api?.meshes||!api.pushRuntimeMesh)return null;
  const source=api.meshes.find(o=>o.id==='R28-EXISTING-nursery_middle-blackboard'&&!o.hidden&&o.raw?.length);
  const room=root.hopeClassrooms?.getRoomUses?.().find(r=>r.room==='nursery_middle');
  if(!source||!room)return null;
  const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for(let i=0;i<source.raw.length;i+=6)for(let j=0;j<3;j++){b[j]=Math.min(b[j],source.raw[i+j]);b[j+3]=Math.max(b[j+3],source.raw[i+j]);}
  const innerWall=room.bounds[1],near=innerWall+.004,reflection=b[5]+near,raw=[];
  // Reflect only this solid board in Z. Reverse triangle winding and normals
  // together, so its teaching face points inward from the corrected wall.
  for(let i=0;i<source.raw.length;i+=18)for(const j of [0,12,6]){
   raw.push(source.raw[i+j],source.raw[i+j+1],reflection-source.raw[i+j+2],source.raw[i+j+3],source.raw[i+j+4],-source.raw[i+j+5]);
  }
  const board=api.pushRuntimeMesh('HOPE-PHOTO-A2-MIDDLE-BLACKBOARD',source.cat,'#ffffff',source.alpha,raw,false,false);
  board.col=Array.from(source.col);board.v8Material=source.v8Material;board.v28ExistingBoard=true;board.v28Room='nursery_middle';board.v14Building='A';board.v14Room='A2';board.hopeMiddleClassBoard=true;
  source.hidden=true;
  // Photo 3 and the paired doorway photo show a second grey board fragment
  // behind the cupboard at the near rear corner. Model only the exposed
  // fragment; the unseen width/edges are deliberately not extended.
  const fragmentRaw=[],fragmentZ=room.bounds[3]-.004,fragmentX1=room.bounds[2]-.04,fragmentX0=fragmentX1-.44;
  api.addQuad(fragmentRaw,[fragmentX0,.70,fragmentZ],[fragmentX1,.70,fragmentZ],[fragmentX1,2.20,fragmentZ],[fragmentX0,2.20,fragmentZ],[0,0,-1]);
  const fragment=api.pushRuntimeMesh('HOPE-PHOTO-A2-OPPOSITE-BOARD-FRAGMENT',source.cat,'#59665f',1,fragmentRaw,false,false);
  fragment.v8Material=0;fragment.v28ExistingBoard=true;fragment.v28Room='nursery_middle';fragment.v14Building='A';fragment.v14Room='A2';fragment.hopeMiddleClassBoard=true;
  const pose={eye:[52.9,1.062059187733413,23.5],yaw:-.886,el:-.2545,dist:8.301715827874311,fovDeg:95,rollDeg:0};
  const key='oct26_a_middle',hash='4d8949464c33a2853d42b147ec4a17345dc2022c90d30c1e737665a7ce6ca60a';
  // Shipped evidence must not come from the mutable portable-export payload.
  const sourceRecord=factoryOriginal;
  let cameraRegistered=false;
  if(sourceRecord?.photoSha256===hash&&root.hopeCameraFitBridge?.registerReviewed){
   const pilot={reviewed:true,photoSha256:hash,originalRecord:JSON.parse(JSON.stringify(sourceRecord)),candidatePose:pose,points:[],holdout:[],notes:'Middle Class remains in physical A2. The wooded rear windows, low-Z rear doorway and near high-Z rooflight establish this direction. The schematic board is corrected to the rear-door end. Camera widened and modestly reframed; original calibration and personal saved/draft views remain available. Dimensions and exact lens remain photo estimates.'};
   root.hopePhotoFitPilots??={};root.hopePhotoFitPilots[key]=pilot;
   cameraRegistered=root.hopeCameraFitBridge.registerReviewed({[key]:pilot})===1;
  }
  report={initialized:true,sourceBoard:source.id,board:board.id,oppositeFragment:{mesh:fragment.id,bounds:[fragmentX0,.70,fragmentZ,fragmentX1,2.20,fragmentZ],fullExtentUnknown:true},room:'nursery_middle',innerWallZ:innerWall,boardZ:[near,near+b[5]-b[2]],originalBoardZ:[b[2],b[5]],cameraRegistered,candidatePose:pose,
   sources:['oct26_a_middle','nursery76','nursery78','October rear-facade opening registration'],
   evidence:['Photo 3 is labelled Middle Class/A2 by the supplied catalogue and user.','Its two wooded rear windows lead to the narrow rear door beside the main board. A2 independently retains D-W-W from low to high Z.','The existing A2 daylight strip at Z23.19–24.59 is above the near image-left rear window, supporting the retained direction.','The opposite camera corner exposes the courtyard and Block B and puts the rooflight at the wrong end; it was rejected.'],
   status:'Only the indicative A2 board changes end; its dimensions and materials are retained. A1/A3, all walls/openings/rooflight geometry, global projection and source camera records stay unchanged. Exact camera and furniture set-out remain estimated.'};
  root.hopePhotoMiddleClass=report;api.refresh?.();return report;
 }
 root.HopePhotoMiddleClass={init};if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(typeof window!=='undefined'?window:globalThis);

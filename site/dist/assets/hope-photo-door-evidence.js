/* Apply the visible door and casement positions while a reference is selected. */
(function(root){'use strict';
 const bridge=root.hopeCameraFitBridge,doors=root.hopeDoorControls;
 if(!bridge?.subscribe||!doors?.getState||!doors?.setStates)return;
 // The May 18 oblique and the steps reference show the two blue leaves
 // nearest the teacher-room end projecting over the woodland-side veranda.
 // The full courtyard elevation and the RT-01 oblique show three shut leaves.
 const woodlandVeranda={'B-front-0':true,'B-front-1':true};
 const courtyardFacade={'B-rear-0':false,'B-rear-1':false,'B-rear-2':false};
 const gardenWindow='EX-A-V12-REAR-WALL-WINDOW-5-BATCH-GLAZING';
 const casementPhotos=new Set(['p_0518_0061','p_0518_0066','p_0518_0069']);
 // Each reference controls only leaves whose state can be resolved in that image.
 const evidence={
  // WA0025 appears to show the same open office entrance as the close view.
  wa27_0025:{'teacher-A':true},
  a:{'A-front-0':true,'A-front-1':true},oct26_a_overview:{'A-front-0':true,'A-front-2':true},
  aRear:{'A-rear-0':false,'A-rear-1':false},
  p_0518_0061:{'A-rear-2':false},p_0518_0066:{'A-rear-1':false,'A-rear-2':false},
  p_0518_0069:{'A-rear-0':false,'A-rear-1':false,'A-rear-2':false},
  b:woodlandVeranda,p_0518_0057:woodlandVeranda,bRear:courtyardFacade,p_0518_0053:courtyardFacade,
  t01:{'t01-wide':true},oct26_b_tank:{entranceGate:true},p_0515_0039:{entranceGate:true},p_0515_0043:{entranceGate:true},p_0515_0058:{entranceGate:true},p_0515_0071:{entranceGate:true},office:{'teacher-A':true},wa27_0005:{'teacher-A':true},wa27_0006:{'teacher-B':true},wa27_0009:{'teacher-B':true},wa27_0015:{'B-front-1':true},wa27_0017:{'B-front-1':true},wa27_0021:{'kitchen-double-L':true,'kitchen-double-R':true},wa27_0023:{'kitchen-west':true},nursery74:{'A-front-2':true},nursery76:{'A-front-2':true},nursery78:{'A-front-2':true},oct26_a_baby:{'A-front-2':true},oct26_b_p3:{'B-rear-2':true}};
 let selection=null,prior=null,windowPrior=null;
 function sync(){
  const current=bridge.state(),next=current.open?current.photoKey:null;
  if(next===selection)return;
  selection=next;
  if(prior){const restore=prior;prior=null;doors.setStates(restore);}
  const sashes=root.hopeWindowSashes;
  if(windowPrior!==null){sashes.setOpen(gardenWindow,windowPrior);windowPrior=null;}
  if(casementPhotos.has(next)&&sashes?.setPhotoLeaf){
   const wasOpen=sashes.isOpen(gardenWindow);
   if(sashes.setPhotoLeaf(gardenWindow))windowPrior=wasOpen;
  }
  const requested=evidence[next];if(!requested)return;
  const state=doors.getState();prior={};
  for(const key of Object.keys(requested))if(Object.hasOwn(state,key))prior[key]=state[key];
  doors.setStates(requested);
 }
 root.hopePhotoDoorEvidence={
  // The May street photographs and the October view past RT01 show the
  // clear passage. The illustrated blue leaves come from February 2024.
  get showingClearGatePassage(){return evidence[selection]?.entranceGate===true&&doors.isOpen('entranceGate');},
  photos:Object.keys(evidence),casementPhotos:[...casementPhotos],note:'Three May 18 views show one outward-folded casement beside the Block A garden-end rear door. The two neighboring panes and the security grille stay in place. The modeled fold-back angle is estimated. The Block A rear views and mural elevations also apply the clearly visible classroom door positions. Photographs show the teacher-room, May nursery / A1 Baby Class, Primary 3 rear, representative primary woodland-side and kitchen side entrances open. On the Block B steps view and May 18 WA0057, the two blue leaves nearest the teacher-room end open out onto the veranda. The opposite facade and WA0053 show all three courtyard-side leaves shut. The kitchen blue-door photograph shows both double leaves open, with the right leaf angled inside the opening; exact door angles and modeled swings remain estimated. The T01 entrance photograph supports a wider right-hand doorway and a slightly inward green leaf; the photo-specific angle remains estimated and the previous visitor angle is restored on exit. May road views WA0039 and WA0043, elevated view WA0058, and reverse view WA0071 show a clear passage between the piers. Those comparisons show the clear opening. The blue leaves and their pivots are based on a February 2024 street view. Their positions in May are unresolved. The representative primary woodland-side classroom number and door handing remain unconfirmed; previous visitor settings return when leaving each photo.'};
 bridge.subscribe(sync);sync();
})(typeof window!=='undefined'?window:globalThis);

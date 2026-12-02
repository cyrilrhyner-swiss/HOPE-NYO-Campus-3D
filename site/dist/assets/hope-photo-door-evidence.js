/* Match photographed open entrances only while reviewing their reference images.
   Leaving the photo restores the visitor's previous door setting. */
(function(root){'use strict';
 const bridge=root.hopeCameraFitBridge,doors=root.hopeDoorControls;
 if(!bridge?.subscribe||!doors?.getState||!doors?.setStates)return;
 const evidence={t01:{'t01-wide':true},p_0515_0039:{entranceGate:true},p_0515_0043:{entranceGate:true},office:{'teacher-A':true},wa27_0005:{'teacher-A':true},wa27_0006:{'teacher-B':true},wa27_0009:{'teacher-B':true},wa27_0017:{'B-front-1':true},wa27_0021:{'kitchen-double-L':true,'kitchen-double-R':true},wa27_0023:{'kitchen-west':true},nursery74:{'A-front-2':true},nursery76:{'A-front-2':true},nursery78:{'A-front-2':true},oct26_a_baby:{'A-front-2':true},oct26_b_p3:{'B-rear-2':true}};
 let selection=null,prior=null;
 function sync(){
  const current=bridge.state(),next=current.open?current.photoKey:null;
  if(next===selection)return;
  if(prior){const restore=prior;prior=null;doors.setStates(restore);}
  selection=next;
  const requested=evidence[next];if(!requested)return;
  const state=doors.getState();prior={};
  for(const key of Object.keys(requested))if(Object.hasOwn(state,key))prior[key]=state[key];
  doors.setStates(requested);
 }
 bridge.subscribe(sync);sync();
 root.hopePhotoDoorEvidence={photos:Object.keys(evidence),note:'Photographs show the teacher-room, May nursery / A1 Baby Class, Primary 3 rear, representative primary woodland-side and kitchen side entrances open. The kitchen blue-door photograph shows both double leaves open, with the right leaf angled inside the opening; exact door angles and modeled swings remain estimated. The T01 entrance photograph supports a wider right-hand doorway and a slightly inward green leaf; the photo-specific angle remains estimated and the previous visitor angle is restored on exit. May entrance photographs0039/0043 show a clear gateway, so the existing gate opens temporarily for those comparisons; whether its leaves were folded away or absent is unconfirmed. The representative primary woodland-side classroom number and door handing remain unconfirmed; previous visitor settings return when leaving each photo.'};
})(typeof window!=='undefined'?window:globalThis);

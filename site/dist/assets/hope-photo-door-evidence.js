/* Match the photographed open teacher-room entrance only while reviewing it.
   Leaving the photo restores the visitor's previous door setting. */
(function(root){'use strict';
 const bridge=root.hopeCameraFitBridge,doors=root.hopeDoorControls;
 if(!bridge?.subscribe||!doors?.getState||!doors?.setStates)return;
 const evidence={wa27_0005:{'teacher-A':true},wa27_0006:{'teacher-B':true},wa27_0009:{'teacher-B':true}};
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
 root.hopePhotoDoorEvidence={photos:Object.keys(evidence),note:'Photographs show the teacher-room entrance open. Door handing remains schematic; previous visitor settings return when leaving each photo.'};
})(typeof window!=='undefined'?window:globalThis);

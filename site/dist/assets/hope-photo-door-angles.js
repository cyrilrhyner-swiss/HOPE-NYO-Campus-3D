/* The May doorway photograph shows A1's leaf partly open. Its angle is a
   photo-informed estimate; the normal 88-degree open state returns on exit. */
(function(root){'use strict';
 const bridge=root.hopeCameraFitBridge,doors=root.hopeDoorControls;
 if(!bridge?.subscribe||!doors?.getAngle||!doors?.setAngle)return;
 const key='A-front-2',evidence={nursery78:40};
 let selection=null,prior=null,installed=null;
 function sync(){
  const state=bridge.state(),next=state.open?state.photoKey:null;
  if(next===selection)return;
  if(prior!==null){const restore=prior;prior=null;if(Math.abs(doors.getAngle(key)-installed)<1e-8)doors.setAngle(key,restore);installed=null;}
  selection=next;
  if(!Object.hasOwn(evidence,next))return;
  prior=doors.getAngle(key);installed=evidence[next];doors.setAngle(key,installed);
 }
 bridge.subscribe(sync);sync();
 root.hopePhotoDoorAngles={photos:Object.keys(evidence),angles:{...evidence},note:'A1 high-Z hinge is supported by the May interior and October Baby photographs. The May doorway leaf angle is estimated from its pane/free-stile and opposite reveal, and is restored when leaving the reference.'};
})(typeof window!=='undefined'?window:globalThis);

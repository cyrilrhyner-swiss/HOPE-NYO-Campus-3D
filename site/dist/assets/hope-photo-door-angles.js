/* Photo-informed leaf angles; the visitor's normal open angle returns on exit. */
(function(root){'use strict';
 const bridge=root.hopeCameraFitBridge,doors=root.hopeDoorControls;
 if(!bridge?.subscribe||!doors?.getAngle||!doors?.setAngle)return;
 const evidence={nursery78:{key:'A-front-2',angle:40},t01:{key:'t01-wide',angle:-15},wa27_0021:{key:'kitchen-double-L',angle:175}};
 let selection=null,prior=null;
 function sync(){
  const state=bridge.state(),next=state.open?state.photoKey:null;
  if(next===selection)return;
  if(prior){const restore=prior;prior=null;if(Math.abs(doors.getAngle(restore.key)-restore.installed)<1e-8)doors.setAngle(restore.key,restore.angle);}
  selection=next;
  if(!Object.hasOwn(evidence,next))return;
  const requested=evidence[next],angle=doors.getAngle(requested.key);if(!Number.isFinite(angle))return;
  prior={key:requested.key,angle,installed:requested.angle};doors.setAngle(requested.key,requested.angle);
 }
 bridge.subscribe(sync);sync();
 root.hopePhotoDoorAngles={photos:Object.keys(evidence),angles:Object.fromEntries(Object.entries(evidence).map(([photo,v])=>[photo,v.angle])),note:'A1 high-Z hinge is supported by the May interior and October Baby photographs; its May doorway leaf angle is estimated from pane/free-stile and opposite reveal. T01 has a photo-informed wider right-hand opening and a slightly inward green leaf, estimated at15 degrees. WA0021 shows the left latch near the adjacent shutter. Its outer jamb is fixed and its estimated swing places the leaf near the front wall. The previous visitor angle is restored on leaving each reference, while a deliberate same-photo angle choice is retained.'};
})(typeof window!=='undefined'?window:globalThis);

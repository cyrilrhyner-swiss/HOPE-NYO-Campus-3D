/* Install reviewed camera display defaults after evidence is loaded.
   Registration preserves the stored calibration records and draft priority. */
(function(root){'use strict';
 const bridge=root.hopeCameraFitBridge;
 if(!bridge||typeof bridge.registerReviewed!=='function')return;
 bridge.registerReviewed(root.hopePhotoFitPilots||{});
})(typeof globalThis!=='undefined'?globalThis:this);

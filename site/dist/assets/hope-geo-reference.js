/* Project geographic reference. No campus vertices or camera poses are changed.
 * North-up user satellite image: Block A towards former store = bearing 68 +/-2 deg.
 * Both storage (NE) and T01 (SSW) resolve the campus coordinate handedness.
 * World X/Z is mirrored relative to geographical east/north; retain that frame.
 */
(function(root,factory){
  const api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root){root.hopeGeoReference=api;root.hopeSunRender?.invalidate?.();}
})(typeof window!=='undefined'?window:globalThis,function(root){
  'use strict';
  const calibrationId='north-up-satellite-2026-10-31-v1',projectNorthOffset=68,azimuthSign=-1;
  const storageKey='hope.geo.northAdjustment.'+calibrationId;
  const location=Object.freeze({latitude:-1.54,longitude:30.24,timeZone:2,timeZoneName:'Africa/Kigali',approximate:true});
  const listeners=new Set(),rad=Math.PI/180;
  const wrap=v=>((v+180)%360+360)%360-180;
  let adjustment=0;
  try{
    const raw=root.localStorage?.getItem(storageKey);
    if(raw!==null&&raw!==undefined){const v=JSON.parse(raw);if(v.calibrationId===calibrationId&&typeof v.delta==='number'&&Number.isFinite(v.delta))adjustment=wrap(v.delta);}
  }catch(_){}
  function get(){
    const northOffset=wrap(projectNorthOffset+adjustment),a=northOffset*rad;
    return Object.freeze({calibrationId,projectNorthOffset,northOffset,adjustment,azimuthSign,
      northVector:Object.freeze([Math.sin(a),0,-Math.cos(a)]),eastVector:Object.freeze([-Math.cos(a),0,-Math.sin(a)]),
      calibrated:true,surveyed:false,method:'North-up satellite roof alignment',uncertaintyDeg:2,
      axisBearing:68,coordinateSystem:'hope-nyo-r10-m-v1',location,manual:Math.abs(adjustment)>1e-9});
  }
  function direction(azimuth,altitude=0){
    if(!Number.isFinite(azimuth)||!Number.isFinite(altitude)||altitude < -90||altitude>90)throw new RangeError('Finite solar angles required.');
    const theta=(get().northOffset+azimuthSign*azimuth)*rad,h=altitude*rad,c=Math.cos(h);
    return [c*Math.sin(theta),Math.sin(h),-c*Math.cos(theta)];
  }
  function bearing(vector){
    if(!Array.isArray(vector)||vector.length!==3||!vector.every(Number.isFinite)||Math.hypot(vector[0],vector[2])<1e-12)throw new RangeError('A horizontal direction is required.');
    const g=get(),dot=v=>v[0]*vector[0]+v[2]*vector[2];return (Math.atan2(dot(g.eastVector),dot(g.northVector))/rad+360)%360;
  }
  function notify(){const value=get();for(const fn of listeners){try{fn(value);}catch(e){root.console?.warn?.('North reference listener failed',e);}}root.hopeSunRender?.invalidate?.();return value;}
  function setNorthOffset(value){
    if(typeof value!=='number'||!Number.isFinite(value))throw new RangeError('North offset must be finite.');
    adjustment=wrap(value-projectNorthOffset);
    try{root.localStorage?.setItem(storageKey,JSON.stringify({calibrationId,delta:adjustment}));}catch(_){}
    return notify();
  }
  function resetNorth(){return setNorthOffset(projectNorthOffset);}
  return Object.freeze({get,direction,bearing,setNorthOffset,resetNorth,
    subscribe(fn){if(typeof fn!=='function')return()=>{};listeners.add(fn);return()=>listeners.delete(fn);}});
});

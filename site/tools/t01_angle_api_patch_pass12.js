// PASS12: T01 photo-specific inward leaf angle on the retained normal-open basis.
{
 const doors=window.hopeDoorControls,key='t01-wide',evidence=window.hopeT01ApertureReview;
 const priorSet=doors.setAngle,priorGet=doors.getAngle;
 const parts=meshes.filter(o=>o.hopeDoorKey===key&&o.v11DoorLeafState==='open').map(o=>({o,base:new Float32Array(o.raw)}));
 if(parts.length!==13||!evidence)throw Error('T01 angle basis unavailable');
 let current=60;const [hx,hz]=evidence.doorHinge;
 doors.getAngle=function(doorKey){return doorKey===key?current:priorGet(doorKey);};
 doors.setAngle=function(doorKey,angleDeg){
  if(doorKey!==key)return priorSet(doorKey,angleDeg);
  if(!Number.isFinite(angleDeg)||angleDeg< -88||angleDeg>110)return false;
  if(Math.abs(angleDeg-current)<1e-9)return true;
  const angle=(angleDeg-60)*Math.PI/180,c=Math.cos(angle),sn=Math.sin(angle);
  for(const {o,base}of parts){
   if(angleDeg===60)o.raw.set(base);
   else for(let i=0;i<base.length;i+=6){const x=base[i]-hx,z=base[i+2]-hz,nx=base[i+3],nz=base[i+5];o.raw[i]=hx+c*x-sn*z;o.raw[i+1]=base[i+1];o.raw[i+2]=hz+sn*x+c*z;o.raw[i+3]=c*nx-sn*nz;o.raw[i+4]=base[i+4];o.raw[i+5]=sn*nx+c*nz;}
   delete o.faces;delete o.v8Bounds;delete o.pickBounds;
   if(gl&&o.buf){gl.bindBuffer(gl.ARRAY_BUFFER,o.buf);gl.bufferData(gl.ARRAY_BUFFER,o.raw,gl.DYNAMIC_DRAW);}
  }
  current=angleDeg;window.HopeCpuVisibility?.clear();window.HopeSunShadowFallback?.clear();walkBarrierCache=null;if(typeof shadowState!=='undefined')shadowState.key='';redrawNow();v8Wake();return true;
 };
 window.hopeT01PhotoAngle={normalOpenAngleDeg:60,photoAngleDeg:-15,status:'The photographed leaf is estimated slightly inward. The previous visitor angle returns on exit; exact swing and angle are not surveyed.'};
}
// END PASS12 T01 ANGLE API

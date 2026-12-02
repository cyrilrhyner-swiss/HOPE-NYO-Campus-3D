// PASS12 T01 accessible-front opening: a bounded photo-informed set-out repair.
// The inherited 1.0 m CAD opening was schematic. Keep its left jamb and the
// complete outer bay; move only the right jamb 0.44 m toward the outer corner.
{
 const left=41.596094,oldRight=42.596094,shift=.44,right=oldRight+shift,z=36.98553,scale=1.44;
 const retired=[],created=[];
 function replacement(source,raw){
  const o=pushRuntimeMesh(source.id+'-PASS12',source.cat,'#ffffff',source.alpha,raw,source.roof,source.photoOnly);
  o.col=[...source.col];
  for(const key of ['v8Material','v14Building','v11Toilet','v26Building','v26Sanitary','v26EstimatedInterior','v33PlanVariant'])if(source[key]!==undefined)o[key]=source[key];
  o.hopeT01ApertureRepair=true;o.hopeT01SourceId=source.id;
  source.hidden=true;retired.push(source.id);created.push(o.id);return o;
 }
 function required(id){const o=meshes.find(m=>m.id===id&&!m.hidden&&m.raw?.length);if(!o)throw Error('T01 aperture source unavailable: '+id);return o;}
 function affine(id,sx=1,tx=0){
  const source=required(id),raw=Array.from(source.raw);
  for(let i=0;i<raw.length;i+=6){raw[i]=left+(raw[i]-left)*sx+tx;const nx=raw[i+3]/sx,ny=raw[i+4],nz=raw[i+5],length=Math.hypot(nx,ny,nz)||1;raw[i+3]=nx/length;raw[i+4]=ny/length;raw[i+5]=nz/length;}
  return replacement(source,raw);
 }
 const wall=required('R28-T01-WALL-D79'),raw=Array.from(wall.raw);let moved=0;
 for(let i=0;i<raw.length;i+=6)if(Math.abs(raw[i]-oldRight)<.0005){raw[i]=right;moved++;}
 if(!moved)throw Error('T01 right jamb does not match the retained schematic opening');replacement(wall,raw);
 for(const id of ['R28-T01-PHOTO-WIDE-LINTEL','R28-T01-PHOTO-WIDE-VENT-TOP'])affine(id,scale);
 // Preserve the section of the mint jamb and vent piers while updating stations.
 affine('R28-T01-PHOTO-WIDE-FRAME-42.60',1,shift);
 affine('R28-T01-PHOTO-WIDE-VENT-PIER-1',1,shift/2);
 affine('R28-T01-PHOTO-WIDE-VENT-PIER-2',1,shift);
 for(let i=0;i<2;i++)for(const side of ['A','B'])affine('R28-T01-V43-WIDE-VENT-X-'+i+'-'+side,scale);
 // Rebuild the visible leaf, seams and bolt at the wider opening.
 // Retain their 60-degree normal open basis; photo review supplies its own
// small inward angle after registration, and restores the visitor's angle.
 const angle=Math.PI/3,c=Math.cos(angle),sn=Math.sin(angle),oldHinge=[oldRight,z],newHinge=[right,z];
 const leaves=meshes.filter(o=>!o.hidden&&o.raw?.length&&/^R28-T01-ENTRY-(?:GREEN-|BOARD-SEAM-|LATCH$)/.test(o.id));
 if(leaves.length!==13)throw Error('T01 wide door source parts differ: '+leaves.length);
 for(const source of leaves){
  const a=Array.from(source.raw);
  for(let i=0;i<a.length;i+=6){
   const dx=a[i]-oldHinge[0],dz=a[i+2]-oldHinge[1],nx=a[i+3],nz=a[i+5];
   const closedX=oldHinge[0]+c*dx+sn*dz,closedZ=-sn*dx+c*dz;
   const scaledX=left+(closedX-left)*scale-newHinge[0];
   a[i]=newHinge[0]+c*scaledX-sn*closedZ;a[i+2]=newHinge[1]+sn*scaledX+c*closedZ;
   let cx=(c*nx+sn*nz)/scale,cz=-sn*nx+c*nz,cy=a[i+4],length=Math.hypot(cx,cy,cz)||1;cx/=length;cy/=length;cz/=length;
   a[i+3]=c*cx-sn*cz;a[i+4]=cy;a[i+5]=sn*cx+c*cz;
  }
  replacement(source,a);
 }
 const evidence={source:['IMG-20260520-WA0098.jpg','IMG-20260520-WA0022.jpg','IMG-20260520-WA0030.jpg'],originalOpening:[left,oldRight,z],opening:[left,right,z],nominalWidth:1.44,rightJambShift:shift,doorHinge:[right,z],basisAngleDeg:60,photoAngleDeg:-15,retired,created,status:'Photo-informed revised nominal set-out, not a measured opening or accessibility certification. Original CAD/source meshes are retained hidden; outer bay, roof, side walls, floor, child and rear doors are unchanged.'};
 window.hopeT01ApertureReview=evidence;
 walkBarrierCache=null;if(typeof shadowState!=='undefined')shadowState.key='';
}
// END PASS12 T01 APERTURE REPAIR

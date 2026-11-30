/* Directional reflections on the existing school openings. The 42 small
   panoramas are ray captures of the school's own surveyed-plan model and
   photographic sky, including the room, eaves and courtyard on either side
   of each pane. Their lower half stores 4/(4+hit distance in metres).
   Original photograph comparisons: aRear, p_0518_0024, wa27_0006, wa27_0016. */
(function(root){
 'use strict';
 const origins=[[21.885,1.575,12.79],[21.885,1.575,20.98],[21.885,1.575,29.16],[58.932,1.75,15.045],[58.932,1.75,23.23],[58.932,1.75,27.69],[21.848,1.75,14.7],[21.848,1.75,17.825],[21.848,1.75,22.88],[21.848,1.75,26.05],[21.848,1.75,31.05],[21.848,1.75,34.615],[15.002,1.695,13.55],[15.002,1.695,17.25],[15.002,1.695,22.1],[15.002,1.695,25.4],[15.002,1.695,30.2],[15.002,1.695,33.5],[55.928,1.705,36.285],[18.632,1.74,10.64],[52.509,1.68,32.006],[52.509,1.686,28.418],[58.969,1.68,10.02],[58.969,1.68,18.21],[58.969,1.68,32.88],[58.932,1.75,12.125],[58.932,1.75,20.31],[58.932,1.75,30.6],[52.509,1.698,22.424],[52.509,1.728,18.726],[52.509,1.775,14.62],[52.509,1.794,11.135],[54.555,1.465,2.585],[57.72,1.465,2.585],[52.489,1.691,26.116],[52.489,1.678,24.781],[52.489,1.71,16.447],[14.985,1.588,19.023],[14.985,1.588,27.21],[14.985,1.588,35.397],[-1.47,1.48,49.225],[-1.47,1.48,52.175]];
 const source='assets/media/privacy-material.svg';
 const textures=new WeakMap();
 const image=new Image();
 let pixels=null;
 const scene=root.hopePhotoCorrectionScene;
 const eligibleGlass=o=>o.cat==='existing'&&!o.roof&&!o.hopeLightSpill&&o.v8Material===8&&/glass|glazing/i.test(o.id)&&/window|door/i.test(o.id);
 const eligibleEnamel=o=>o.cat==='existing'&&o.v8Material===9&&o.col[2]>o.col[1]*1.22&&o.col[1]>o.col[0]*1.50&&/window|door/i.test(o.id)&&!/handle|brass/i.test(o.id);
 function nearest(o){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let k=0;k<o.raw.length;k+=6)for(let d=0;d<3;d++){const p=o.raw[k+d];lo[d]=Math.min(lo[d],p);hi[d]=Math.max(hi[d],p);}
  let best=0,min=Infinity;
  for(let i=0;i<origins.length;i++){
   const d=origins[i].reduce((sum,p,j)=>sum+(p-(lo[j]+hi[j])*.5)**2,0);
   if(d<min){min=d;best=i;}
  }
  return {origin:origins[best],index:best};
 }
 // The narrow flat/chamfer/flat highlights on the upright blue casements are
 // visible in p_0518_0024. Keep the opening, guard bars and frame outer size.
 // Only complete, axis-aligned fixed extrusions receive a formed edge.
 let edgeSections=0;
 function easeFrame(o){
  if(o.hidden||o.raw.length%216||!/window/i.test(o.id)||!/frame|sash|jamb/i.test(o.id)||!scene.replaceMesh)return;
  const out=[];let count=0;
  for(let b=0;b<o.raw.length;b+=216){
   const a=o.raw.subarray(b,b+216),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
   for(let k=0;k<a.length;k+=6)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],a[k+j]);hi[j]=Math.max(hi[j],a[k+j]);}
   const sizes=hi.map((v,i)=>v-lo[i]),l=sizes.indexOf(Math.max(...sizes)),u=(l+1)%3,v=(l+2)%3;
   let valid=sizes[l]>3*Math.max(sizes[u],sizes[v])&&Math.min(sizes[u],sizes[v])>=.025;
   for(let k=0;valid&&k<a.length;k+=6)for(let j=0;j<3;j++)if(Math.min(Math.abs(a[k+j]-lo[j]),Math.abs(a[k+j]-hi[j]))>.00002)valid=false;
   if(!valid){out.push(...a);continue;}
   // About two millimetres is a visual estimate from the painted folded edge.
   const r=.002,ul=lo[u],ur=hi[u],vb=lo[v],vt=hi[v];
   const ring=[[ul+r,vb],[ur-r,vb],[ur,vb+r],[ur,vt-r],[ur-r,vt],[ul+r,vt],[ul,vt-r],[ul,vb+r]];
   const point=(x,y,z)=>{const p=[];p[u]=x;p[v]=y;p[l]=z;return p;};
   const front=ring.map(q=>point(...q,lo[l])),back=ring.map(q=>point(...q,hi[l]));
   for(let j=0;j<8;j++){
    const k=(j+1)%8,dx=ring[k][0]-ring[j][0],dy=ring[k][1]-ring[j][1],len=Math.hypot(dx,dy);
    scene.addQuad(out,front[j],front[k],back[k],back[j],point(dy/len,-dx/len,0));
   }
   for(let j=1;j<7;j++)for(const [face,indices,sign] of [[front,[0,j+1,j],-1],[back,[0,j,j+1],1]])for(const k of indices)out.push(...face[k],...point(0,0,sign));
   count++;
  }
  if(count){scene.replaceMesh(o,out);edgeSections+=count;}
 }
 if(scene)for(const o of scene.meshes){
  const glass=eligibleGlass(o);
  if(!glass&&!eligibleEnamel(o))continue;
  if(!glass){
   // The baked v12 blue was markedly grey against the original rear door
   // (overcast) and the same facade in sun. Keep relative frame/bar shades.
   if(!o.hopeClassroomEnamel)o.col=[o.col[0]*.56,Math.min(.85,o.col[1]*1.15),Math.min(.97,o.col[2]*1.34)];
   easeFrame(o);
  }
  // WA0066 and WA0053 have strong grazing angles. Keep the near-normal
  // Fresnel term and soften the sky reflection as the facade recedes.
  const classroomPane=Boolean(o.hopeClassroomGlass);
  o.hopeWindowOptics={...nearest(o),glass,reflectedGain:classroomPane?.58:1,grazingGain:classroomPane?.62:.958};
  // Some early upper door panes were authored as fully opaque boxes. Put
  // them in the existing transparent draw pass, including their closed variant.
  if(glass&&(o.alpha??1)>.99)o.alpha=.22;
 }
 image.onload=()=>{
  const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
  const ctx=canvas.getContext('2d');if(typeof ctx?.drawImage!=='function')return;
  ctx.drawImage(image,0,0);pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;scene?.refresh();
 };
 image.src=source;
 function texture(gl){
  if(!pixels)return null;
  if(textures.has(gl))return textures.get(gl);
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);textures.set(gl,tex);return tex;
 }
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const linear=Float32Array.from({length:256},(_,v)=>(v/255)**2.2);
 const display=Uint8Array.from({length:4097},(_,v)=>Math.round(255*(v/4096)**(1/2.2)));
 function cpuSurface(f,opts,w,h){
  const pane=f[7].hopeWindowOptics;
  if(!pixels||!pane||!opts?.inverseVP||!opts.eye||opts.windowOptics===false||opts.materialTextures===false)return null;
  const eye=opts.eye,inv=opts.inverseVP,near=opts.near||.12,far=opts.far||360,A=(far+near)/(far-near),B=-2*far*near/(far-near);
  const coeff=j=>[2*inv[j]/w,-2*inv[4+j]/h,-inv[j]+inv[4+j]+A*inv[8+j]+inv[12+j],B*inv[8+j]];
  const cx=coeff(0),cy=coeff(1),cz=coeff(2),nx=f[8],ny=f[9],nz=f[10];
  const tx=(pane.index%8)*128,ty=(pane.index>>3)*64,ori=pane.origin;
  const daylight=Math.max(.012,opts.daylight??1),lamp=pane.glass?Math.min(1,opts.windowPower?.(f[7])||0):0;
  const px=pixels,sky=opts.openingSky;let u=0,v=0;
  const lookup=(rx,ry,rz)=>{
   u=clamp((Math.atan2(rx,rz)/(2*Math.PI)+.5)*128-.5,0,127);
   v=clamp((.5-Math.asin(clamp(ry,-1,1))/Math.PI)*64-.5,0,63);
  };
  return (data,p,x,y,iz,red,green,blue)=>{
   const wx=(cx[0]*x+cx[1]*y+cx[2])/iz+cx[3],wy=(cy[0]*x+cy[1]*y+cy[2])/iz+cy[3],wz=(cz[0]*x+cz[1]*y+cz[2])/iz+cz[3];
   let dx=wx-eye[0],dy=wy-eye[1],dz=wz-eye[2],len=Math.hypot(dx,dy,dz)||1;dx/=len;dy/=len;dz/=len;
   const dot=dx*nx+dy*ny+dz*nz;
   let rx=dx-2*dot*nx,ry=dy-2*dot*ny,rz=dz-2*dot*nz;
   lookup(rx,ry,rz);
   const depth=px[((ty+512+Math.round(v))*1024+tx+Math.round(u))*4]/255;
   // Parallax correct a reflection against its recorded hit distance. Far sky
   // is angular. It therefore does not slide when the visitor moves sideways.
   const skyMix=clamp((.030-depth)/.026,0,1)*clamp(ry/.045,0,1);
   let skyIndex=-1,overcastL=0;
   if(skyMix>0&&sky?.ready){
    const su=clamp(Math.floor((Math.atan2(rx,rz)/(2*Math.PI)+.5)*sky.width),0,sky.width-1);
    const sv=clamp(Math.floor((1-Math.asin(clamp(ry,0,1))/(Math.PI/2))*sky.height),0,sky.height-1);
    skyIndex=4*(sv*sky.width+su);
    if(opts.openingOvercast)overcastL=(sky.pixels[skyIndex]*.2126+sky.pixels[skyIndex+1]*.7152+sky.pixels[skyIndex+2]*.0722)/255;
   }
   const invD=depth/Math.max(.02,4*(1-depth));
   rx+=(wx-ori[0])*invD;ry+=(wy-ori[1])*invD;rz+=(wz-ori[2])*invD;
   len=Math.hypot(rx,ry,rz)||1;lookup(rx/len,ry/len,rz/len);
   const iu=Math.floor(u),iv=Math.floor(v),fu=u-iu,fv=v-iv;
   const i=((ty+iv)*1024+tx+iu)*4,j=i+(iu<127?4:0),k=i+(iv<63?4096:0),l=k+(iu<127?4:0);
   const grazing=Math.pow(1-Math.min(1,Math.abs(dot)),5);
   const fresnel=pane.glass?.042+(pane.grazingGain??.958)*grazing:.021+.19*grazing;
   const envGain=daylight*(1+.75*Math.max(0,1-depth*12))*(pane.reflectedGain??1);
   for(let c=0;c<3;c++){
    let env=(px[i+c]*(1-fu)+px[j+c]*fu)*(1-fv)+(px[k+c]*(1-fu)+px[l+c]*fu)*fv;
    if(skyIndex>=0){
     const sample=opts.openingOvercast?255*([.42,.47,.51][c]+overcastL*[.42,.38,.34][c]):sky.pixels[skyIndex+c];
     env+=(sample-env)*skyMix;
    }
    let reflected=linear[Math.round(env)]*envGain;
    let base;
    if(pane.glass){
     base=linear[data[p+c]]*(c===0?.984:c===1?.997:.993);
    }else{
     // Blue enamel retains its pigment underneath a broad clearcoat highlight.
     base=linear[clamp(Math.round(c===0?red:c===1?green:blue),0,255)];
     reflected=reflected*.55+daylight*(.095+.14*Math.max(0,ry/len));
    }
    let value=base*(1-fresnel)+reflected*fresnel;
    if(lamp>0)value+=lamp*(1-daylight)*[.033,.020,.007][c];
    data[p+c]=display[clamp(Math.round(value*4096),0,4096)];
   }
   data[p+3]=255;
  };
 }
 root.HopeWindowOptics={texture,cpuSurface,origins,edgeSections};
})(typeof window==='undefined'?globalThis:window);

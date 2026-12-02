/* Filtered campus radiance at the three rotomoulded tanks. These captures
   exclude the tank itself and use the existing model's walls, trees and ground
   plus its photographic sky. The bottom row encodes 4/(4+distance in metres).
   Original comparisons: oct26_storage_tank, p_0518_0057, oct26_office_tank. */
(function(root){
 'use strict';
 const captureOrigins=[[18.141396,1.60,3.677106],[50.783709,1.49,3.7],[55.733709,1.52,40.5]];
 const scene=root.hopePhotoCorrectionScene,textures=new WeakMap(),image=new Image();
 let pixels;
 const cap=(v,a,b)=>Math.max(a,Math.min(b,v));
 function register(o){
  const number=Number(o.id.match(/RT0([123])/)[1]),i=number-1,c=captureOrigins[i],profile=[];
  const centre=scene.entities['rt0'+number]?.pos??c;
  if(o.id.includes('SHELL')){
   const rows=new Map();
   for(let j=0;j<o.raw.length;j+=6){
    const y=o.raw[j+1];if(!rows.has(y))rows.set(y,[y,Math.hypot(o.raw[j+3],o.raw[j+5]),o.raw[j+4]]);
   }
   profile.push(...[...rows.values()].sort((a,b)=>a[0]-b[0]));
  }
  o.hopePolymer={i,c,centre,profile};
 }
 for(const o of scene?.meshes||[])if(o.hopeMouldedTank)register(o);
 image.onload=()=>{
  const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
  const ctx=canvas.getContext('2d');if(!ctx?.drawImage)return;
  ctx.drawImage(image,0,0);pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;scene?.refresh();
 };
 image.src='assets/media/privacy-material.svg';
 function texture(gl){
  if(!pixels)return null;
  if(textures.has(gl))return textures.get(gl);
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);textures.set(gl,tex);return tex;
 }
 const lin=Float32Array.from({length:256},(_,i)=>(i/255)**2.55);
 const display=Float32Array.from({length:8193},(_,i)=>255*(i/8192)**(1/2.2));
 function sampler(f,opts,w,h){
  const o=f[7],tank=o.hopePolymer;
  if(!pixels||!tank||!opts?.inverseVP||!opts.eye||opts.materialTextures===false||!opts.tankLayers)return null;
  const inv=opts.inverseVP,near=opts.near||.12,far=opts.far||360,A=(far+near)/(far-near),B=-2*far*near/(far-near);
  const coeff=j=>[2*inv[j]/w,-2*inv[4+j]/h,-inv[j]+inv[4+j]+A*inv[8+j]+inv[12+j],B*inv[8+j]];
  const cx=coeff(0),cy=coeff(1),cz=coeff(2),eye=opts.eye,L=opts.tankLight||[.42,.80,.52],c=tank.c,centre=tank.centre,tx=tank.i*128,pix=pixels;
  const day=Math.max(.002,opts.daylight??1)**.45,direct=opts.tankDirect??1,rain=opts.openingOvercast;
  const rows=tank.profile,idx=rows.findIndex(r=>r[0]>f[12]+.000001),lo=rows[idx-1],hi=rows[idx];
  let u=0,v=0;
  const uv=(rx,ry,rz)=>{u=cap((.5+Math.atan2(rx,rz)/(2*Math.PI))*128-.5,0,127);v=cap((.5-Math.asin(cap(ry,-1,1))/Math.PI)*64-.5,0,63);};
  return (data,p,x,y,iz,red,g,b,priorRed)=>{
   const wx=(cx[0]*x+cx[1]*y+cx[2])/iz+cx[3],wy=(cy[0]*x+cy[1]*y+cy[2])/iz+cy[3],wz=(cz[0]*x+cz[1]*y+cz[2])/iz+cz[3];
   const dx=eye[0]-wx,dy=eye[1]-wy,dz=eye[2]-wz,lv=Math.sqrt(dx*dx+dy*dy+dz*dz)||1,vx=dx/lv,vy=dy/lv,vz=dz/lv;
   let nx=f[8],ny=f[9],nz=f[10];
   // Preserve the authored normals on both slopes of every rib. Using the
   // triangle's first vertex for a whole face produces alternating solid bands.
   if(lo&&hi){
    const fy=cap((wy-lo[0])/(hi[0]-lo[0]),0,1),rad=lo[1]+(hi[1]-lo[1])*fy;
    ny=lo[2]+(hi[2]-lo[2])*fy;
    // Runtime tank position is independent of the precomputed light capture.
    const px=wx-centre[0],pz=wz-centre[2],len=Math.sqrt(px*px+pz*pz)||1;
    nx=rad*px/len;nz=rad*pz/len;
    const norm=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;nx/=norm;ny/=norm;nz/=norm;
   }
   const nd=nx*vx+ny*vy+nz*vz;
   let rx=2*nd*nx-vx,ry=2*nd*ny-vy,rz=2*nd*nz-vz;uv(rx,ry,rz);
   const hit=pix[((64+Math.round(v))*512+tx+Math.round(u))*4]/255,invD=hit/Math.max(.04,4*(1-hit));
   const sx=rx+(wx-c[0])*invD,sy=ry+(wy-c[1])*invD,sz=rz+(wz-c[2])*invD;
   uv(sx,sy/(Math.sqrt(sx*sx+sy*sy+sz*sz)||1),sz);
   const iu=Math.floor(u),iv=Math.floor(v),fu=u-iu,fv=v-iv;
   const a=(iv*512+tx+iu)*4,q=a+(iu<127?4:0),t=a+(iv<63?2048:0),s=t+(iu<127?4:0);
   // Integrate the upper part of the rough reflection lobe. On an upper
   // rib flank clear sky can be bright while the same flank facing a wall
   // reflects almost none. This keeps the ridge highlight from circling the tank.
   const elevation=.36+Math.max(0,ry)*.24;
   uv(rx,elevation/(Math.sqrt(rx*rx+elevation*elevation+rz*rz)||1),rz);
   const plate=(Math.round(v)*512+tx+Math.round(u))*4;
   const sky=cap(((pix[plate]*.2126+pix[plate+1]*.7152+pix[plate+2]*.0722)/255-.32)/.49,0,1);
   const slope=cap((ny+.15)/.61,0,1),spread=(.12+.88*slope*slope*(3-2*slope))*sky*sky;
   // High-pass sample of plain PE above the ribs in the storage photo.
   const mu=Math.floor((.5+Math.atan2(wz-centre[2],wx-centre[0])/(2*Math.PI))*8*128)&127,mv=Math.floor(wy*170)&63;
   const wear=pix[(mv*512+384+mu)*4]/255-.5;
   const rgb=[0,0,0];
   for(let k=0;k<3;k++)rgb[k]=(pix[a+k]*(1-fu)+pix[q+k]*fu)*(1-fv)+(pix[t+k]*(1-fu)+pix[s+k]*fu)*fv;
   const lum=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722,grazing=(1-cap(Math.abs(nd),0,1))**4;
   const shade=priorRed>0?cap(red/priorRed,0,1):1;
   const gloss=(.033+.115*grazing)*(1+wear*.52);
   const spec=.072*Math.max(0,rx*L[0]+ry*L[1]+rz*L[2])**52*direct*shade;
   for(let k=0;k<3;k++){
    const env=rain?lum*.82+27:(lum*.78+rgb[k]*.22);
    const radiance=[.00055,.00067,.00093][k]*(1+wear*.5)+spread*[.032,.040,.054][k]*(1+wear*.36)+gloss*lin[cap(Math.round(env),0,255)]+spec*[1,.93,.84][k];
    data[p+k]=display[cap(Math.round(radiance*8192),0,8192)]*day*(.87+.13*shade);
   }
   data[p+3]=255;
  };
 }
 root.HopeTankOptics={texture,sampler};
})(typeof window==='undefined'?globalThis:window);

// Canvas fallback: retain a per-pixel reciprocal-depth buffer for opaque faces.
// Translucent faces are composited back-to-front, depth-tested against opaque
// surfaces. This is a visual renderer; it does not change scene geometry.
(function(root){'use strict';
function render(ctx,w,h,sw,sh,faces,alpha,color){
 const image=ctx.getImageData(0,0,w,h),data=image.data,depth=new Float32Array(w*h),sx=w/sw,sy=h/sh,opaque=[],trans=[];
 for(const f of faces){const a=alpha(f[7],true);if(!(a>0)||!Number.isFinite(f[15]+f[16]+f[17]))continue;(a>=.999?opaque:trans).push([f,a]);}
 const pattern=/[\d.]+/g;
 function triangle(entry,writeDepth){
  const f=entry[0],a=entry[1],x0=f[1]*sx,y0=f[2]*sy,x1=f[3]*sx,y1=f[4]*sy,x2=f[5]*sx,y2=f[6]*sy;
  const det=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);if(Math.abs(det)<.01)return;
  const left=Math.max(0,Math.floor(Math.min(x0,x1,x2))),right=Math.min(w-1,Math.ceil(Math.max(x0,x1,x2))),top=Math.max(0,Math.floor(Math.min(y0,y1,y2))),bottom=Math.min(h-1,Math.ceil(Math.max(y0,y1,y2)));if(left>right||top>bottom)return;
  let red,green,blue,shaded=false;
  const d0=1/f[15],d1=1/f[16],d2=1/f[17],inv=1/det,du=(y1-y2)*inv,dv=(y2-y0)*inv;
  for(let y=top;y<=bottom;y++){
   let u=((y1-y2)*(left+.5-x2)+(x2-x1)*(y+.5-y2))*inv,v=((y2-y0)*(left+.5-x2)+(x0-x2)*(y+.5-y2))*inv;
   let di=y*w+left;
   for(let x=left;x<=right;x++,di++,u+=du,v+=dv){const q=1-u-v;if(u<-.000001||v<-.000001||q<-.000001)continue;const z=u*d0+v*d1+q*d2;if(z<depth[di]-1e-7)continue;if(!shaded){const c=color(f[7],f[8],f[9],f[10],f[11],f[12],f[13]).match(pattern);if(!c||c.length<3)return;red=+c[0];green=+c[1];blue=+c[2];shaded=true;}const px=di*4;if(writeDepth){depth[di]=z;data[px]=red;data[px+1]=green;data[px+2]=blue;data[px+3]=255;}else{const b=1-a;data[px]=red*a+data[px]*b;data[px+1]=green*a+data[px+1]*b;data[px+2]=blue*a+data[px+2]*b;data[px+3]=255;}}
  }
 }
 // Near-first buckets make hidden fragments cheap while per-pixel depth
 // still determines the result for intersecting opaque triangles.
 const buckets=Array.from({length:64},()=>[]);for(const e of opaque){const f=e[0],near=Math.min(f[15],f[16],f[17]);buckets[Math.max(0,Math.min(63,Math.floor(near*2)))].push(e);}
 for(const bucket of buckets)for(const e of bucket)triangle(e,true);
 trans.sort((a,b)=>b[0][0]-a[0][0]);for(const f of trans)triangle(f,false);
 ctx.putImageData(image,0,0);return {depth,w,h,sx,sy};
}
// Mesh lines are depth-tested against the same opaque surface buffer.
function line(state,image,p,q,color,width){
 if(!p||!q||p.z<.16||q.z<.16)return;const {depth,w,h,sx,sy}=state,dat=image.data;
 const x0=p.x*sx,y0=p.y*sy,x1=q.x*sx,y1=q.y*sy,dx=x1-x0,dy=y1-y0;if(!Number.isFinite(dx+dy))return;
 // Clip projected lines to the viewport before stepping; interpolate inverse
 // depth in screen space so very distant endpoints do not hide a visible span.
 let lo=0,hi=1;for(const [a,b] of [[-dx,x0],[dx,w-1-x0],[-dy,y0],[dy,h-1-y0]]){if(Math.abs(a)<1e-12){if(b<0)return;continue;}const t=b/a;if(a<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(lo>hi)return;}
 const steps=Math.ceil(Math.max(Math.abs(dx*(hi-lo)),Math.abs(dy*(hi-lo)))),r=Math.max(0,Math.floor(width*Math.max(sx,sy)/2)),c=color.map(Math.round),z0=1/p.z,z1=1/q.z;
 for(let i=0;i<=steps;i++){const t=lo+(hi-lo)*(steps?i/steps:0),x=Math.round(x0+dx*t),y=Math.round(y0+dy*t),z=z0+(z1-z0)*t;for(let oy=-r;oy<=r;oy++)for(let ox=-r;ox<=r;ox++){const xx=x+ox,yy=y+oy;if(xx<0||yy<0||xx>=w||yy>=h)continue;const d=yy*w+xx;if(z<depth[d]-1e-5)continue;const j=d*4;dat[j]=c[0];dat[j+1]=c[1];dat[j+2]=c[2];dat[j+3]=255;}}
}
root.HopeCpuDepth={render,line};
// The parser loads this module after the core scene; redraw once so an idle
// viewer does not retain the first legacy-painter frame.
root.hopePhotoCorrectionScene?.refresh?.();
})(typeof window!=='undefined'?window:globalThis);

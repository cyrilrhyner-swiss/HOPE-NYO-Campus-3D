/* Three rotomoulded water tanks, using the existing bases, outlets and
   incoming pipe positions. Profiles estimated from May and October views. */
(function(root){
 'use strict';
 const scene=root.hopePhotoCorrectionScene;if(!scene)return;
 const original=scene.meshes.filter(o=>['tanks-body','tanks-rim','PHOTO-RIBBED-TANK-SHELLS','PHOTO-TANK-LIDS'].includes(o.id)&&!o.hidden);
 if(original.length!==4)return;
 const full=Math.PI*2,segments=60;
 const unit=(x,y,z)=>{const d=Math.hypot(x,y,z)||1;return [x/d,y/d,z/d];};
 const vertex=(p,n)=>[...p,...n];
 const tri=(raw,a,b,c)=>raw.push(...a,...b,...c);
 function revolve(raw,c,profile){
  const rings=profile.map(([r,y],j)=>{
   const lo=profile[Math.max(0,j-1)],hi=profile[Math.min(profile.length-1,j+1)],dr=hi[0]-lo[0],dy=hi[1]-lo[1];
   return Array.from({length:segments},(_,i)=>{const a=full*i/segments,x=Math.cos(a),z=Math.sin(a);return vertex([c[0]+r*x,y,c[2]+r*z],unit(x*dy,-dr,z*dy));});
  });
  for(let j=0;j+1<rings.length;j++)for(let i=0;i<segments;i++){
   const k=(i+1)%segments,a=rings[j][i],b=rings[j+1][i],c=rings[j+1][k],d=rings[j][k];
   tri(raw,a,b,c);tri(raw,a,c,d);
  }
 }
 function appendHood(raw,c,angle,top,length,width,height){
  // Low rounded, radially tapered mouldings rise from the upper shoulder.
  const loop=20,rows=8,rings=[];
  for(let j=0;j<=rows;j++){
   const t=j/rows,along=.30+t*length,h=height*(.32+.88*t)*Math.pow(Math.sin(Math.PI*t),.24),w=width*(.60+.40*t)*Math.pow(Math.sin(Math.PI*t),.38);
   const pts=[];
   for(let k=0;k<=loop;k++){
    const q=Math.PI*k/loop,side=w*Math.cos(q),up=h*Math.sin(q);
    const x=Math.cos(angle)*along-Math.sin(angle)*side,z=Math.sin(angle)*along+Math.cos(angle)*side;
    pts.push([c[0]+x,top+.032-.035*t+up,c[2]+z]);
   }
   rings.push(pts);
  }
  for(let j=0;j<rows;j++)for(let k=0;k<loop;k++){
   const a=rings[j][k],b=rings[j+1][k],d=rings[j][k+1],p=rings[j+1][k+1];
   function topTri(p0,p1,p2){
    const u=p1.map((v,i)=>v-p0[i]),v=p2.map((n,i)=>n-p0[i]);let n=unit(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);
    if(n[1]<0){n=n.map(x=>-x);[p1,p2]=[p2,p1];}
    tri(raw,vertex(p0,n),vertex(p1,n),vertex(p2,n));
   }
   topTri(a,b,p);topTri(a,p,d);
  }
 }
 const relief=[
  {key:'rt01',seat:.45,top:2.496,first:.15,last:1.90,ribs:11,bulge:.022,width:.034,angles:[.32,2.44,4.56],height:.205},
  {key:'rt02',seat:.22,top:2.665,first:.22,last:2.16,ribs:24,bulge:.016,width:.032,angles:[.64,3.68],height:.31},
  {key:'rt03',seat:.29,top:2.735,first:.23,last:2.17,ribs:24,bulge:.016,width:.032,angles:[.68,3.72],height:.22}
 ];
 if(relief.some(t=>!scene.entities[t.key]?.pos))return;
 function emit(t,tag,raw,ink=false){
  const o=scene.pushRuntimeMesh('HOPE-PHOTO-'+t.key.toUpperCase()+'-'+tag,'tanks',ink?'#c6a255':'#171b21',1,raw,false,true);
  o.hopeTankDetail=true;o.v8Material=ink?0:68;if(!ink)o.hopeMouldedTank=true;
  return o;
 }
 for(const t of relief){
  const c=scene.entities[t.key].pos,raw=[],body=[[1.075,t.seat],[1.093,t.seat+.014],[1.098,t.seat+.045]];
  for(let i=0;i<t.ribs;i++){
   const y=t.seat+t.first+(t.last-t.first)*i/(t.ribs-1),r=1.099+.003*Math.sin(i*.331),w=t.width;
   body.push([r,y-w],[r+t.bulge*.46,y-w*.46],[r+t.bulge,y-w*.04],[r+t.bulge*.62,y+w*.39],[r,y+w*.77]);
  }
  body.push([1.100,t.top-.062],[1.104,t.top-.035],[1.098,t.top-.015],[1.081,t.top+.002],[1.035,t.top+.018],[.88,t.top+.032],[.38,t.top+.047],[.245,t.top+.049],[.244,t.top+.066],[.257,t.top+.069],[.254,t.top+.088],[.228,t.top+.099],[.04,t.top+.103],[0,t.top+.103]);
  revolve(raw,c,body);emit(t,'MOULDED-SHELL-AND-ACCESS-LID',raw);
  const raised=[];for(const a of t.angles)appendHood(raised,c,a,t.top,.76,.177,t.height);emit(t,'MOULDED-CROWN',raised);
  if(t.key==='rt03'){
   // The maker's worn yellow lettering is resolved in the October office
   // image. Follow the curvature of the rim with just the visible ink.
   const runs=[[], [], [15, 16], [], [24, 25], [16, 17, 31, 32], [16, 17, 22, 23, 24, 25, 31, 32, 49, 50], [16, 17, 22, 25, 31, 32, 46, 47, 49, 52], [7, 8, 16, 17, 22, 25, 31, 32, 49, 52, 53, 54, 56, 57], [16, 18, 22, 27, 31, 32, 49, 52, 53, 54, 56, 57], [16, 18, 22, 27, 31, 32, 49, 54], [16, 17, 22, 27, 31, 32, 49, 54, 56, 58], [4, 5, 6, 7, 16, 17, 22, 23, 24, 25, 31, 32, 36, 37, 49, 50, 51, 54, 56, 58], [4, 5, 6, 7, 22, 23, 24, 25, 42, 43, 47, 48, 49, 50, 52, 54, 55, 58], [4, 5, 6, 7, 11, 12, 13, 14, 24, 25, 46, 48, 52, 54, 56, 57], [6, 11, 13, 14, 24, 25, 46, 47, 50, 51, 52, 53], [6, 12, 13, 14, 43, 44, 46, 47, 52, 53], [11, 12, 43, 44], [], []],letters=[],near=-2.667,start=near+.18,span=.71,top=t.top-.043,bottom=t.top-.172;
   const mark=(col,row)=>{const a=start+span*col/60,h=top+(bottom-top)*row/20,r=1.108;return vertex([c[0]+r*Math.cos(a),h,c[2]+r*Math.sin(a)],[Math.cos(a),0,Math.sin(a)]);};
   runs.forEach((row,j)=>{for(let i=0;i<row.length;i+=2){const a=mark(row[i],j),b=mark(row[i+1],j),d=mark(row[i],j+1),p=mark(row[i+1],j+1);tri(letters,a,b,p);tri(letters,a,p,d);}});
   emit(t,'UPPER-BAND-LETTERING',letters,true);
  }
 }
 for(const o of original)o.hopeLegacyTankShell=true;
 scene.refresh();
})(window);

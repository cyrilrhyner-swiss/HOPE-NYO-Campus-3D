/* October photo 3, Middle Class. Each rear-wall sheet is located by its
   neighbouring window/door jambs. The three board-wall cards are registered
   to the four photographed board corners, independent of the visitor's pose.
   Pixel anchors are recorded in tools/photo_middle_class_fix_evidence.json. */
(function(root){
 'use strict';
 const scene=root.hopePhotoCorrectionScene;
 if(!scene||root.hopeMiddleClassDisplays)return;
 const find=id=>scene.meshes.find(o=>o.id===id&&!o.hidden&&o.raw?.length);
 const board=find('HOPE-PHOTO-A2-MIDDLE-BLACKBOARD');
 const room=root.hopeClassrooms?.getRoomUses?.().find(r=>r.room==='nursery_middle');
 const old=['FOLDED-MARKERS','CENTRAL-CARD'].map(k=>find('HOPE-PHOTO-FINAL-NURSERY-A2-'+k));
 if(!board||!room||old.some(o=>!o))return;
 const palette=["#b8b571","#b0b170","#aaa36c","#a09264","#a1895b","#908869","#85896d","#83846c","#a87b5f","#8e7d6d","#817b6c","#757c6f","#a56c57","#a85a4b","#786862"],specs=[{"name":"middleCounting","wall":"side","rows":["798dd4dcdcccce","88cddddcddcc8c","dcddddddcddddd","888888c88cccdd","a7a777777b7777","535556666777aa","44444444444444","a2322332223344","b6bbbbbbbbbbbb","e999999999999e","d8ddcdddcddcdd","53555553555554","767766777eeb7a","e8cc9eccceeeec","c888888cccc888","ebeebbbebeebba","e99a9aaaaea99a","44444444444444","53333323433333","b6aa76767e7a7b"],"extent":[21.94,21.475,2.39,1.395]},{"name":"middleFigure","wall":"side","rows":["999aa77","555ee67","a59ab67","759aa66","a7aee76","e7aeb76","e7eeea6","eaebea6","aaaee66","a79ee67","ea9ee67","e99ea57","a9aaa5a"],"extent":[19.15,18.75,2.51,1.525]},{"name":"middleBoardLeft","wall":"board","rows":["2111","1111","2111","2221","1111","1211","1111"],"extent":[57.26,57.0195,2.6885,2.307]},{"name":"middleBoardCentre","wall":"board","rows":["1111","1122","1110","1510","0000","0100","1110"],"extent":[56.8,56.5735,2.7045,2.317]},{"name":"middleBoardRight","wall":"board","rows":["1111","1301","1201","0200","1210","1200","0000"],"extent":[56.445,56.188,2.743,2.332]}];
 const made=[];
 function emit(id,raw,color){
  const o=scene.pushRuntimeMesh('HOPE-PHOTO-A2-DISPLAY-'+id,'details',color,1,raw,false,false);
  o.v8Material=0;o.v14Building='A';o.v14Room='A2';o.v28Room='nursery_middle';made.push(o);return o;
 }
 const sizes={};
 for(const spec of specs){
  // The two sheets fit within the retained jambs; their sizes are refined
  // against a render at the registered view. Card corners use the board-plane fit.
  const [left,right,top,bottom]=spec.extent,side=spec.wall==='side';
  const rows=spec.rows,nx=rows[0].length,ny=rows.length,paint=palette.map(()=>[]);
  const rect=[left,1/(right-left),bottom,1/(top-bottom)];
  function point(u,v,tape=false){
   const across=left+(right-left)*u,y=top+(bottom-top)*v;
   const lift=.003+.0035*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)+(tape?.003:0);
   return side?[room.bounds[2]-lift,y,across]:[across,y,room.bounds[1]+lift];
  }
  const normal=side?[-1,0,0]:[0,0,1];
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const a=point(i/nx,j/ny),b=point((i+1)/nx,j/ny),c=point((i+1)/nx,(j+1)/ny),d=point(i/nx,(j+1)/ny);
   scene.addQuad(paint[parseInt(rows[j][i],16)],a,b,c,d,normal);
  }
  for(let i=0;i<paint.length;i++)if(paint[i].length){
   const o=emit(spec.name+'-'+i,paint[i],palette[i]);
   o.hopeTeachingPrint={key:spec.name,mode:side?6:5,rect};
  }
  sizes[spec.name]={wall:spec.wall,left,right,top,bottom};
  // Distinct dark blue tape pieces, including the diagonal top pair on the
  // coloured chart, are visible against the mint wall. The board cards have
  // no comparable visible tape in this view.
  if(side){
   const positions=spec.name==='middleCounting'?
    [[.05,0,.65],[.50,.005,.12],[.96,0,-.50],[0,.38,1.48],[1,.32,1.5],[.005,.68,1.5],[1,.56,1.48],[.01,.98,.07],[.57,1,.20],[.99,.98,-.15]]:
    [[.02,.98,.34],[.46,1,-.05],[.98,.97,-.22]];
   const tape=[];
   for(const [u,v,angle] of positions){
    const hw=.013,hh=.033,cs=Math.cos(angle),sn=Math.sin(angle);
    const corners=[[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]].map(([x,y])=>point(u+(x*cs-y*sn)/(left-right),v+(x*sn+y*cs)/(top-bottom),true));
    scene.addQuad(tape,...corners,normal);
   }
   emit(spec.name+'-TAPE',tape,'#365279');
  }
 }
 for(const o of old)o.hidden=true;
 root.hopeMiddleClassDisplays={source:'oct26_a_middle',sizes,meshes:made.map(o=>o.id)};
 scene.refresh();
})(window);

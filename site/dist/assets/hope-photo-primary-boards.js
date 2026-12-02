/* Chalk on the end walls photographed in the October doorway views.
   P2 uses an isolated crop from the labelled Primary 2 original. Unseen
   board edges continue the adjacent erased tone. */
(function(root){
 'use strict';
 const scene=root.hopePhotoCorrectionScene;
 if(!scene||root.hopePrimaryBoardPrints)return;
 const evidence=root.hopeR28Interiors?.getReport().primaryBoardEvidence||[];
 const samples={"P1":{"colors":["#98a1bc","#7f859a","#717688","#6a6c77","#63646b","#5e5c5e","#58514a","#4c4439"],"rows":["777677776777667776667776","333356545565656656554545","101123223345434444445554","000001111122223223434444","000001001112222112344343","000011113332222111344443"]},"P3":{"colors":["#535666","#44464f","#3d4049","#393b44","#36373c","#2c2d2d","#262725","#222220"],"rows":["777767777676676766667776","124555556555675655555666","001334234434464314322345","000111012122461113211124","000100013011361334323323","001100023121351214312333"]}};
 const primary2={"colors":["#696b72","#626365","#5d5d5e","#595858","#56514d","#515151","#4c4b49"],"rows":["433343444444446666444344","112212222344444464444344","001121222256666666664444","001111011135566666666666","111110000012355565655666","221100000000112232322355"]};
 samples.P2=primary2;
 const reports=[];
 for(const row of evidence){
  const sample=samples[row.room];
  if(!sample)continue;
  const parent=scene.meshes.find(o=>o.id==='R28-EXISTING-'+row.room+'-blackboard'&&!o.hidden);
  if(!parent)continue;
  const [minX,bottom,centerZ,maxX,top]=row.bounds;
  const faceSign=row.side==='lowerZ'?1:-1;
  const start=faceSign===1?maxX:minX,end=faceSign===1?minX:maxX;
  const width=end-start,height=top-bottom;
  // Find the classroom-facing surface in the actual board mesh. The same
  // mesh also holds the board on the opposite end wall.
  let facing=-Infinity;
  for(let i=2;i<parent.raw.length;i+=6){
   const z=parent.raw[i];
   if(Math.abs(z-centerZ)<.05)facing=Math.max(facing,faceSign*z);
  }
  if(!Number.isFinite(facing))continue;
  const plane=faceSign*(facing+.0025),normal=[0,0,faceSign];
  const rect=[start,1/width,bottom,1/height],parts=[];
  const pos=(u,v,offset=0)=>[start+u*width,top-v*height,plane+faceSign*offset];
  function rectangle(raw,l,t,r,b,offset=0){
   const corners=[pos(l,t,offset),pos(r,t,offset),pos(r,b,offset),pos(l,b,offset)];
   scene.addQuad(raw,...corners,normal);
  }
  function put(id,raw,color){
   const o=scene.pushRuntimeMesh('HOPE-PHOTO-'+row.room+'-CHALK-'+id,parent.cat,color,1,raw,false,false);
   o.v28Room=row.room;o.v14Building='B';o.v8Material=0;
   o.hopeTeachingPrint={key:'board'+row.room,mode:5,rect};parts.push(o.id);
  }
  const grids=sample.colors.map(()=>[]);
  sample.rows.forEach((line,y)=>{
   // Join consecutive cells of the same tone into one rectangle.
   for(let x=0;x<line.length;){
    let end=x+1;while(end<line.length&&line[end]===line[x])end++;
    rectangle(grids[Number(line[x])],x/line.length,y/sample.rows.length,end/line.length,(y+1)/sample.rows.length);
    x=end;
   }
  });
  grids.forEach((raw,i)=>{if(raw.length)put('TONE-'+i,raw,sample.colors[i]);});
  const columns={P1:[.28],P2:[],P3:[.143,.247,.351,.474,.582,.691]}[row.room];
  const rules=[];
  for(const [i,u] of columns.entries()){
   // The slight off-vertical lean is visible in the rectified chalk rulings.
   const shift=[.007,-.003,.005,-.006,.004,-.002][i],h=.0021;
   const c=[pos(u-h,.025,.0018),pos(u+h,.025,.0018),pos(u+shift+h,.98,.0018),pos(u+shift-h,.98,.0018)];
   scene.addQuad(rules,...c,normal);
  }
  if(rules.length)put('RULES',rules,row.room==='P3'?'#757681':'#95939b');
  reports.push({room:row.room,source:row.photo,rect,plane,parts,columns});
 }
 root.hopePrimaryBoardPrints=reports;
 scene.refresh();
})(window);

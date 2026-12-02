/* Base finishes for the existing classrooms, shared by every quality level.
   Colour averages are visual estimates from the May facade photographs. */
(function(root){
 'use strict';
 const scene=root.hopePhotoCorrectionScene;
 if(!scene||root.hopeClassroomPalette)return;
 const clay={A:[191,170,139],B:[191,164,135]};
 const mint={A:[135,182,145],B:[130,183,150]};
 const edgeBlue={A:[21,94,172],B:[19,93,166]};
 const blockId=/^(?:EX-|V\d+-|HOPE-PHOTO-(?:EX-)?)([AB])(?:-|[123]|wall|veranda)/;
 const masonry=/^(?:EX-[AB]wall|EX-A-V21-REAR-CLASSROOM-WALL|EX-A-V9-OFFICE-CORRECTED-UPPER-WALL|EX-B-HIGH-WALL-TRAPEZOIDS|V56-[AB]-END-INFILL-(?:HIGH|LOW))$/;
 const fascia=/^(?:EX-[AB]-ROOF-EDGES|HOPE-PHOTO-A-VERANDA-FASCIA|EX-B-PHOTO-VERANDA-FASCIA-BLUE)$/;
 const paintedTop=/^(?:EX-[AB]-PULT-MAIN|EX-Bveranda_roof|HOPE-PHOTO-A-VERANDA-SHEET)$/;
 const paintedStructure=/(?:PIER|CROSS-FRAMES|STRUCTURAL-BANDS|SINGLE-BEAM|ENTRY-END-BEAM|RETAINED-REAR-END-PAINT)/;
 const report={sources:['p_0518_0066','p_0518_0069','p_0518_0053','p_0520_0081','p_0520_0084','aRear','bRear'],
  masonry:[],mint:[],fascia:[],paintedTop:[],enamel:[],glass:[]};
 for(const o of scene.meshes){
  const id=o.id,block=id.match(blockId)?.[1];
  if(!block||!o.raw?.length||o.kind==='line'||o.v9Decal)continue;
  const [r,g,b]=o.col;
  if(masonry.test(id)){
   o.hopeExteriorFinish=1;
   o.col=clay[block].map(channel=>channel/255);
   report.masonry.push(id);
  }else if(o.roof&&fascia.test(id)){
   o.col=edgeBlue[block].map(channel=>channel/255);
   report.fascia.push(id);
  }else if(o.roof&&paintedTop.test(id)){
   o.col=[46/255,101/255,153/255];
   report.paintedTop.push(id);
  }else if(!o.roof&&g>r*1.10&&g>b*1.02&&paintedStructure.test(id)){
   o.col=o.col.map((channel,i)=>.34*channel+.66*mint[block][i]/255);
   report.mint.push(id);
  }else if(!o.roof&&o.cat==='existing'&&/window|door/i.test(id)&&!o.hopeLightSpill){
   if(o.v8Material===8&&/glass|glazing/i.test(id)){
    o.hopeClassroomGlass=true;
    if((o.alpha??1)>.99)o.alpha=.22;
    report.glass.push(id);
   }else if(o.v8Material===9&&b>g*1.22&&g>r*1.50&&!/handle|brass/i.test(id)){
    // Keep the original brightness differences between painted frames,
    // pressed panels and narrow bars as the common blue gets less grey.
    o.col=[r*.61,g*.92,Math.min(.97,b*1.17)];
    o.hopeClassroomEnamel=true;
    report.enamel.push(id);
   }
  }
 }
 root.hopeClassroomPalette=report;
 scene.refresh?.();
})(window);

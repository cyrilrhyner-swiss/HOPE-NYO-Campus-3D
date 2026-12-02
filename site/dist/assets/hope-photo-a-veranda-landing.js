// Block A's construction-end photo shows a low landing wrapping the veranda
// nosing and a clipped yellow-green border beside the concrete.
(function (root) {
 'use strict';

 function init(api) {
  if (!api?.meshes || root.hopePhotoAVerandaLanding) return;
  const floor = api.meshes.find(mesh => mesh.id === 'EX-Averanda_floor' && !mesh.hidden);
  if (!floor?.raw?.length) return;
  const edge = [Infinity, Infinity];
  let upperLevel = -Infinity;
  for (let i = 0; i < floor.raw.length; i += 6) {
   edge[0] = Math.min(edge[0], floor.raw[i]);
   edge[1] = Math.min(edge[1], floor.raw[i+2]);
   upperLevel = Math.max(upperLevel, floor.raw[i+1]);
  }
  const [x, z] = edge;
  // Match the adjoining tread at the passage end of the same veranda.
  const passageTread = root.hopePhotoPassageGround?.surfaces.find(surface => surface.id === 'HOPE-PHOTO-A-VERANDA-END-TREAD');
  const level = passageTread?.top ?? upperLevel - .10;
  const bottom = passageTread?.bottom ?? -.168;
  const points = [[x-.84,z-.55], [x,z-.55], [x,z+5.65], [x-.63,z+5.65]];
  const surface = [];
  function addTriangle(raw,a,b,c,normal) {
   raw.push(...a,...normal,...b,...normal,...c,...normal);
  }
  function quad(a,b,c,d,normal) {
   api.addQuad(surface,a,b,c,d,normal);
  }
  const p = (j, y) => [points[j][0],y,points[j][1]];
  quad(p(3,level),p(2,level),p(1,level),p(0,level),[0,1,0]);
  for (const [j,k] of [[0,1],[2,3],[3,0]]) {
   const [dx,dz] = points[k].map((v,i) => v-points[j][i]);
   const length = Math.hypot(dx,dz);
   quad(p(j,level),p(k,level),p(k,bottom),p(j,bottom),[dz/length,0,-dx/length]);
  }
  const landing = api.pushRuntimeMesh('EX-A-PHOTO-BABY-VERANDA-LOWER-LANDING','existing','#b2a48f',1,surface,false,false);
  landing.col = [...floor.col];
  landing.v8Material = 21;
  landing.v14Building = 'A';

  // Offset from the tapered outer edge. Leave both ends of the apron clear.
  const plantMeshes = [[],[],[]];
  const plantCenters = [];
  for (let i = 0; i < 23; i++) {
   const t = i/22;
   const cx = x-.99+.15*t+.045*Math.sin(i*2.61);
   const cz = z-.24+5.72*t;
   const radius = .15+.038*(.5+.5*Math.sin(i*5.11));
   const height = .13+.048*(.5+.5*Math.sin(i*4.71));
   const raw = plantMeshes[i%3];
   const peak = [cx-.014,-.046+height,cz];
   const ring = Array.from({length:10}, (_,j) => {
    const a = j*Math.PI/5;
    const f = .88+.12*Math.sin(i*3.12+j*4.3);
    return [cx+Math.cos(a)*radius*f,-.025+height*.33,cz+Math.sin(a)*radius*f];
   });
   for(let j=0;j<ring.length;j++){
    const a=ring[j],b=ring[(j+1)%ring.length];
    const lowA=[cx+(a[0]-cx)*.79,-.047,cz+(a[2]-cz)*.79];
    const lowB=[cx+(b[0]-cx)*.79,-.047,cz+(b[2]-cz)*.79];
    const angle=(j+.5)*Math.PI/5;
    const normal=[Math.cos(angle),0,Math.sin(angle)];
    addTriangle(raw,peak,b,a,[normal[0]*.45,.89,normal[2]*.45]);
    api.addQuad(raw,a,b,lowB,lowA,normal);
   }
   plantCenters.push([cx,cz]);
  }
  const colors = ['#718436','#879845','#62772d'];
  plantMeshes.forEach((raw,i) => {
   const shrub = api.pushRuntimeMesh('EX-A-PHOTO-BABY-VERANDA-HEDGE-'+i,'details',colors[i],1,raw,false,false);
   shrub.v8Material = 5;
   shrub.v9Planting = true;
  });
  root.hopePhotoAVerandaLanding = {
   sources: ['oct26_a_corner','oct26_a_overview','oct26_a_oblique'],
   landing: points, plantCenters, level, status: 'Estimated in relation to the existing slab, from October photos.'
  };
  api.refresh?.();
 }

 if (root.hopePhotoCorrectionScene) init(root.hopePhotoCorrectionScene);
})(window);

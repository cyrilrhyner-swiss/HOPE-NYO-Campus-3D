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

  // The corner and wide October photos show separate clipped clumps along
  // the tread, with clumps turning onto the short end of the bed. Coordinates
  // and sizes are estimates relative to the existing concrete edge.
  const plantMeshes = [[], [], []];
  const plantCenters = [];
  const grass = api.meshes.find(mesh => mesh.id === 'site-P_GRASS' && !mesh.hidden);
  const grassY = grass?.raw?.[1] ?? bottom;
  const samples = [
   // Offset along the veranda, horizontal radii, height above the turf.
   [-.09, .19, .21, .19], [.38, .28, .31, .28], [1.04, .21, .24, .17],
   [1.81, .18, .23, .20], [2.76, .26, .29, .23], [3.94, .19, .23, .17],
   [4.46, .17, .21, .14], [5.25, .22, .25, .20]
  ];
  const crowns = samples.map(([offset, rx, rz, height]) => {
   const cz = z + offset;
   const edgeX = points[0][0] + (points[3][0]-points[0][0]) * (cz-points[0][1]) / (points[3][1]-points[0][1]);
   return [edgeX-rx-.045, cz, rx, rz, height];
  });
  crowns.push([x-1.14,z-.46,.23,.18,.24]);

  function face(raw, a, b, c) {
   const u = b.map((v,j) => v-a[j]), v = c.map((n,j) => n-a[j]);
   const normal = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
   const length = Math.hypot(...normal);
   addTriangle(raw,a,b,c,normal.map(n => n/length));
  }
  const noise = (a,b) => {
   const value = Math.sin(a*127.1+b*311.7)*43758.5453;
   return value-Math.floor(value);
  };
  for (const [i,[cx,cz,rx,rz,height]] of crowns.entries()) {
   const shade = plantMeshes[0], leaf = plantMeshes[1], margin = plantMeshes[2];
   // A short rooted stem forks into the sprays; the foliage itself forms
   // the silhouette. Each leaf starts on the line of its own branch.
   const fork=[cx,grassY+height*.28,cz], roots=[];
   for (let k=0; k<4; k++) {
    const angle=k*Math.PI*.5+i;
    roots.push([cx+.016*Math.cos(angle),bottom-.004,cz+.016*Math.sin(angle)]);
   }
   for (let k=0; k<4; k++) face(shade,fork,roots[(k+1)%4],roots[k]);
   const sprayCount = height>.21 ? 24 : 18;
   for (let j=0; j<sprayCount; j++) {
    const tier=(j+.5)/sprayCount, angle=j*2.399963+i*.73;
    const dx=Math.cos(angle), dz=Math.sin(angle);
    const reach=.26+.44*Math.sin(Math.PI*(.23+.77*tier));
    const branchX=cx+dx*rx*reach, branchZ=cz+dz*rz*reach;
    const branchY=grassY+height*(.10+.89*tier);
    const branchTip=[branchX,branchY,branchZ];
    face(shade,[cx+dz*.004,fork[1],cz-dx*.004], [cx-dz*.004,fork[1],cz+dx*.004], branchTip);

    // Four successive leaves alternate across the sprays. The lower
    // outward leaves droop close to the soil and partly screen the stems.
    for (let n=0; n<4; n++) {
     const side=n%2===0 ? -1 : 1, along=.34+.215*n;
     const direction=angle+side*(.48+.46*noise(j,n+i));
     const ux=Math.cos(direction), uz=Math.sin(direction);
     const length=(.32+.14*noise(i*4+n,j))*Math.min(rx,rz);
     const width=length*(.26+.075*noise(n+2,j+i));
     const ax=cx+(branchX-cx)*along, az=cz+(branchZ-cz)*along;
     const ay=fork[1]+(branchY-fork[1])*along;
     const base=[ax,ay,az];
     const tip=[ax+ux*length,Math.max(grassY+.004,ay-length*(.16+.48*(1-tier))),az+uz*length];
     const middle=(side,rise) => [ax+ux*length*.48-uz*width*side,ay+length*rise,az+uz*length*.48+ux*width*side];
     const left=middle(-1,.025), right=middle(1,.045);
     if ((j+n)%4===0) {
      // The close photograph resolves a darker centre and two pale margins.
      const innerLeft=middle(-.55,.18), innerRight=middle(.51,.16);
      face(margin,base,innerLeft,left); face(margin,left,innerLeft,tip);
      face(leaf,base,innerRight,innerLeft); face(leaf,innerLeft,innerRight,tip);
      face(margin,base,right,innerRight); face(margin,innerRight,right,tip);
     } else {
      // Smaller or edge-on leaves resolve as two halves of a folded blade.
      const core=tier<.29 && n<2 ? shade : leaf;
      face(core,base,tip,left); face((j+n)%5===0 ? leaf : margin,base,right,tip);
     }
    }
   }
   plantCenters.push([cx,cz]);
  }
  const colors = ['#638534','#9bc83b','#e2ee67'];
  plantMeshes.forEach((raw,i) => {
   const shrub = api.pushRuntimeMesh('EX-A-PHOTO-BABY-VERANDA-HEDGE-'+i,'details',colors[i],1,raw,false,false);
   shrub.v8Material = 5;
   shrub.v9Planting = true;
  });
  root.hopePhotoAVerandaLanding = {
   sources: ['oct26_a_corner','oct26_storage_wide','oct26_passage','oct26_a_oblique'],
   landing: points, plantCenters, level, status: 'Estimated in relation to the existing slab, from October photos.'
  };
  api.refresh?.();
 }

 if (root.hopePhotoCorrectionScene) init(root.hopePhotoCorrectionScene);
})(window);

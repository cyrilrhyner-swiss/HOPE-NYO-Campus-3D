// User-requested lettuce beside T01, within the existing garden footprint.
// Planting rows and individual heads are illustrative, not a crop survey.
(function(root){'use strict';
 let installed=false;
 function init(api){
  if(installed)return root.hopeGardenLettuce;
  if(!api?.meshes||!api.pushRuntimeMesh||!api.boxRaw)return null;
  const garden=api.meshes.find(o=>o.id==='R28-VEGETABLE-GARDEN'&&!o.hidden&&o.raw?.length);
  if(!garden)return null;
  const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for(let i=0;i<garden.raw.length;i+=6)for(let j=0;j<3;j++){b[j]=Math.min(b[j],garden.raw[i+j]);b[j+3]=Math.max(b[j+3],garden.raw[i+j]);}
  const leaves=[[],[],[]],soil=[],centres=[],beds=[],floor=b[4]+.035;
  const rand=(n,k)=>{const x=Math.sin(n*127.1+k*311.7)*43758.5453;return x-Math.floor(x);};
  function tri(raw,a,b,c){
   const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   if(n[1]<0){[b,c]=[c,b];n=n.map(x=>-x);}const length=Math.hypot(...n)||1;n=n.map(x=>x/length);
   for(const p of [a,b,c])raw.push(...p,...n);
  }
  for(let row=0;row<3;row++)for(let col=0;col<2;col++){
   const x0=b[0]+.60+col*5.20,z0=b[2]+.45+row*1.50,x1=x0+4.60,z1=z0+1.20;
   if(x1>b[3]-.25||z1>b[5]-.20)continue;
   soil.push(...api.boxRaw(x0,floor-.015,z0,x1,floor,z1));beds.push([x0,z0,x1,z1]);
   for(let r=0;r<2;r++)for(let c=0;c<8;c++){
    const seed=centres.length,x=x0+.37+c*.55+(rand(seed,1)-.5)*.035,z=z0+.32+r*.55+(rand(seed,2)-.5)*.025;
    const rotation=rand(seed,3)*Math.PI*2,size=.90+rand(seed,4)*.16;centres.push({x,z,bed:beds.length-1});
    for(let leaf=0;leaf<14;leaf++){
     const inner=leaf>=8,angle=rotation+leaf*(inner?2.40:Math.PI/4),dx=Math.cos(angle),dz=Math.sin(angle),raw=leaves[(leaf+seed)%3],sections=[];
     for(let k=0;k<5;k++){
      const t=k/4,radius=(inner?.012+.125*t:.022+.185*t)*size;
      const width=(.008+Math.sin(Math.PI*t)* (inner?.045:.067))*size;
      const y=floor+(inner?.075+.105*t+.026*Math.sin(Math.PI*t):.045+.060*Math.sin(Math.PI*t)+.030*t*t)*size;
      const wave=Math.sin(t*12+leaf+seed)*.009*t;
      sections.push([[-dz*width+dx*radius+x,y+wave,dz*radius+dx*width+z],
       [dx*radius+x,y+.012,dz*radius+z],[dz*width+dx*radius+x,y-wave,dz*radius-dx*width+z]]);
     }
     for(let k=0;k<4;k++)for(let side=0;side<2;side++){
      tri(raw,sections[k][side],sections[k+1][side],sections[k+1][side+1]);
      tri(raw,sections[k][side],sections[k+1][side+1],sections[k][side+1]);
     }
    }
   }
  }
  const soilMesh=api.pushRuntimeMesh('HOPE-T01-GARDEN-LETTUCE-SOIL','landscape','#806648',1,soil,false,false);soilMesh.v8Material=4;
  const ids=[soilMesh.id],colors=['#7ea849','#9dbc59','#60903e'];
  leaves.forEach((raw,i)=>{const o=api.pushRuntimeMesh('HOPE-T01-GARDEN-LETTUCE-'+i,'landscape',colors[i],1,raw,false,false);o.v8Material=5;o.hopeLettuce=true;ids.push(o.id);});
  installed=true;root.hopeGardenLettuce={source:'User request: salad in the existing garden beside T01',gardenBounds:b,beds,centres,meshIds:ids,status:'Representative lettuce heads and planting rows within the retained garden; exact crop layout is estimated.'};
  api.refresh?.();return root.hopeGardenLettuce;
 }
 root.HopeGardenLettuce={init};if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(window);

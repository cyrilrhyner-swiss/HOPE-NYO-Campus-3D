/* Three rotomoulded water tanks, using the existing bases, outlets and
   incoming pipe positions. Profiles estimated from May and October views. */
(function(root){
 'use strict';
 const scene=root.hopePhotoCorrectionScene;if(!scene)return;
 const original=scene.meshes.filter(o=>['tanks-body','tanks-rim','PHOTO-RIBBED-TANK-SHELLS','PHOTO-TANK-LIDS'].includes(o.id)&&!o.hidden);
 if(original.length!==4)return;
 const profiles=root.hopeTankProfiles;
 if(!profiles||profiles.detailedReady)return;
 const {relief,revolve,appendCrown,taperShell}=profiles;
 const vertex=(p,n)=>[...p,...n],tri=(raw,a,b,c)=>raw.push(...a,...b,...c);
 if(relief.some(t=>!scene.entities[t.key]?.pos))return;
 function emit(t,tag,raw,ink){
  const o=scene.pushRuntimeMesh('HOPE-PHOTO-'+t.key.toUpperCase()+'-'+tag,'tanks',ink||'#171b21',1,raw,false,true);
  o.hopeTankDetail=true;o.v8Material=ink?0:68;if(!ink)o.hopeMouldedTank=true;
  return o;
 }

 // The October Block B photo shows RT01's small mark at the left edge.
 // WA0028 and the October office photo show RT03's wider mark at the right.
 // Both masks read left to right in the viewer's established projection.
 const marks={
  rt01:{start:-.60,end:-.34,offset:.046,height:.21,colors:['#665736','#95804f','#c1a55e'],rows:[
   '.............',
   '.....b.......',
   '...aaa..a....',
   '..babaabc....',
   '..b.bbbbbb...',
   '.bb.baa......',
   '.abbbaaacb...',
   '.abccbaacb...',
   '.bcccbbbcc...',
   '.bcccacccb...',
   '.cccb.aa.....',
   '.bbbbbccca...',
   '.cccccbbca...',
   '.bccccbac....',
   '.bccbba......',
   '.abaabba.....',
   '.acccccb.....',
   '.accbcc......',
   '..cccc.......',
   '.............'
  ]},
  rt03:{start:-2.68,end:-2.10,offset:.038,height:.145,colors:['#71663e','#a38f56','#d1ba78'],rows:[
   '..........................................................................',
   '.......a...........ba..aba..aa.........aaa................................',
   '.....bbbba....abbabba..acb..aba...aba..bbbbba......aaaa...ba....ab...a....',
   '....accbbc....bcbab....acb...bba..acb..bbccba.....acbbba..bba...ab..ab...a',
   '....acb.bcb...bcb......acb...bca..aca....bb.......abbabb..bcba..aca.ab..ab',
   '....bca.acba..bcb......acb...acb..acb....bb.......bcaacb..bcca..aca.ab..bb',
   '...acc...aa...bcb......acb...bca..acb....bb.......bb..b...bcbba.aca.abaaba',
   '...acc........bca......bcca.acb...acb....bb.......bb......bcbbb.aba.bb.ab.',
   '...bcb........bcba.....bcccbbba...acb....bb.......bb......acbbbaaba.ababa.',
   '...cca........bccb.....bccbccba...acb....bb.......cb......acbacbaba.abcb..',
   '..acca........bcba.....bcb.aabb...acb....bb......acb......acaabcbba.abcb..',
   '..acc.....aaa.bca......bcb...bca..acb....bc......aca...aaaaca.abcba.abbaa.',
   '..bcc.....bcb.bcb......bcb...acb..acb....bca.....aca...bbaacb.abcca.acaab.',
   '..cccbbcbbccb.bcb......bcb...acb...cb....aca.....bcbaaaccaacb..bcba..ba.bb',
   '..ccbbbbbcbcb.acb......bcb...acb...cb....aca.....bcbbbbbca.cb..abcb..ba.ab',
   '.acba.....bcc.bcb......acb...acb...cca...aca....acca...abbacc...acb..bb..b',
   '..baa.....acb..bb......aaa....ba...bb....aba.....bb.....aa.bb....bb..bb..a',
   '..........................................a.......................a...a...',
   '..........................................................................',
   '..........................................................................'
  ]},
 };
 function addMark(t,c,body,mark){
  const inks=mark.colors.map(()=>[]),rows=mark.rows.length,cols=mark.rows[0].length;
  function point(x,row){
   const y=t.top-mark.offset-mark.height*row/rows;
   const j=body.findIndex(p=>p[1]>=y),lo=body[j-1],hi=body[j];
   const r=lo[0]+(hi[0]-lo[0])*(y-lo[1])/(hi[1]-lo[1])+.002;
   const a=mark.start+(mark.end-mark.start)*x/cols,dx=Math.cos(a),dz=Math.sin(a);
   return vertex([c[0]+r*dx,y,c[2]+r*dz],[dx,0,dz]);
  }
  mark.rows.forEach((line,j)=>{
   for(let x=0;x<cols;){
    const shade=line[x],start=x++;
    while(x<cols&&line[x]===shade)x++;
    if(shade==='.')continue;
    const raw=inks[shade.charCodeAt(0)-97],a=point(start,j),b=point(x,j),d=point(start,j+1),q=point(x,j+1);
    tri(raw,a,b,d);tri(raw,d,b,q);
   }
  });
  inks.forEach((raw,i)=>emit(t,'UPPER-BAND-LETTERING'+(i?'-'+i:''),raw,mark.colors[i]));
 }
 for(const t of relief){
  const c=scene.entities[t.key].pos,raw=[],body=[[1.075,t.seat],[1.093,t.seat+.014],[1.098,t.seat+.045]];
  for(let i=0;i<t.ribs;i++){
   const y=t.seat+t.first+(t.last-t.first)*i/(t.ribs-1),r=1.099+.003*Math.sin(i*.331),w=t.width;
   body.push([r,y-w],[r+t.bulge*.46,y-w*.46],[r+t.bulge,y-w*.04],[r+t.bulge*.62,y+w*.39],[r,y+w*.77]);
  }
  body.push([1.100,t.top-.062],[1.104,t.top-.035],[1.098,t.top-.015],[1.081,t.top+.002],[1.035,t.top+.018],[.88,t.top+.032],[.38,t.top+.047],[.245,t.top+.049],[.244,t.top+.066],[.257,t.top+.069],[.254,t.top+.088],[.228,t.top+.099],[.04,t.top+.103],[0,t.top+.103]);
  taperShell(body,t);
  revolve(raw,c,body);emit(t,'MOULDED-SHELL-AND-ACCESS-LID',raw);
  const raised=[];appendCrown(raised,c,t,true);emit(t,'MOULDED-CROWN',raised);
  if(marks[t.key])addMark(t,c,body,marks[t.key]);
 }
 profiles.detailedReady=true;
 scene.refresh();
})(window);

'use strict';
// Only anonymous person presentation changes here; route/collision state stays in the evacuation model.
const fs=require('node:fs'),path=require('node:path');
function patch(html){
 const start=html.indexOf('const hopeSimulationPeople=(()=>{'),end=html.indexOf('// Independent optional evacuation presentation',start);
 if(start<0||end<=start)throw Error('Missing shared people renderer');
 let renderer=html.slice(start,end);
 if(renderer.includes('// V123: adult silhouettes and final class-facing orientation.'))return html;
 const changes=[
  [' function draw(batches,agent,history,height,radius,crowd){',' // V123: adult silhouettes and final class-facing orientation.\n function draw(batches,agent,history,height,radius,crowd,assemblyYaw){'],
  ['const yaw=sitting?(agent.seatYaw??Math.PI/2):moved>.0001?', 'const yaw=sitting?(agent.seatYaw??Math.PI/2):Number.isFinite(assemblyYaw)?assemblyYaw:moved>.0001?'],
  ['draw(batches,agent,history,living?(agent.teacher||agent.visitor?1.62:1.12):(agent.teacher?1.62:1.12),living?((agent.teacher||agent.visitor) ? .18 : .14):.102,crowd);',
   'draw(batches,agent,history,living?(agent.teacher||agent.visitor?1.62:1.12):(agent.teacher?1.72:1.12),living?((agent.teacher||agent.visitor) ? .18 : .14):(agent.teacher?.106:.102),crowd,!living&&agent.done?agent.assemblyYaw:undefined);']
 ];
 for(const [from,to]of changes){if(renderer.split(from).length!==2)throw Error('Expected one renderer anchor: '+from);renderer=renderer.replace(from,to);}
 return html.slice(0,start)+renderer+html.slice(end);
}
module.exports={patch};
if(require.main===module){const file=path.join(__dirname,'../dist/index.html'),source=fs.readFileSync(file,'utf8');fs.writeFileSync(file,patch(source));console.log('Prepared larger evacuation teachers and assembly-facing orientation.');}

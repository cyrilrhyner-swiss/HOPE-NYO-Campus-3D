const fs=require('fs'),path=require('path');
const file=path.join(__dirname,'../dist/index.html');let html=fs.readFileSync(file,'utf8');
const before="projectPriceLabels(){if(!enabled)return [];const d=data(),r=d.rooms[0],anchor=topic==='classrooms'?[(d.rooms[1][0]+d.rooms[1][2])/2,2.4,(d.rooms[1][1]+d.rooms[1][3])/2]:[r[0]+2.5,1.4,r[1]+3.5];return [{...screenPoint(anchor),topic,item,count}];}";
const after="projectPriceLabels(){if(!enabled||!count)return [];return data().rooms.slice(0,count).map((r,room)=>{const anchor=topic==='classrooms'?[(r[0]+r[2])/2,2.4,(r[1]+r[3])/2]:[r[0]+2.5,1.4,r[1]+3.5];return {...screenPoint(anchor),topic,item,count,room};});}";
if(html.includes(after)){console.log('Support anchors already updated.');process.exit(0);}if(html.split(before).length!==2)throw Error('Expected original support price anchor exactly once');fs.writeFileSync(file,html.replace(before,after));console.log('Updated Support labels to use highlighted-room anchors.');

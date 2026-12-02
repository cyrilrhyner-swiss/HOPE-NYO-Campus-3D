'use strict';
const fs=require('node:fs'),path=require('node:path');
function patch(html){
 const anchor='#hopeSimulationTools,#hopeSunPanel,#hopeConstructionPanel,#hopeEvacPanel,#hopeLivingPanel,#hopeAirPanel,#hopeSupportPanel,#hopeRainPanel,#hopeLightPanel';
 if(html.includes(anchor+',#hopeSimSceneCaption'))return html;
 if(html.split(anchor).length!==2)throw Error('Simulation focus guard changed');
 return html.replace(anchor,anchor+',#hopeSimSceneCaption');
}
module.exports={patch};
if(require.main===module){const file=process.argv[2]||path.join(__dirname,'../dist/index.html'),html=fs.readFileSync(file,'utf8'),out=patch(html);fs.writeFileSync(file,out);console.log(out===html?'Camera focus guard already installed':'Installed simulation camera focus guard');}

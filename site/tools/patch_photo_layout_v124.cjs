'use strict';const fs=require('node:fs'),p='dist/index.html';let html=fs.readFileSync(p,'utf8');
function change(before,after){if(html.includes(after))return;if(!html.includes(before))throw Error('Missing photo layout anchor '+before.slice(0,70));html=html.replace(before,after);}
change(' let x,y,w,h;\n if(compact){const panel=', ' let x,y,w,h;\n const paired=window.hopePhotoCompareLayout?.getFrame(width,height,aspect);\n if(paired){({x,y,w,h}=paired.model);root.classList.remove(\'v15-compact\');}\n else if(compact){const panel=');
change('function v15AfterCompareClose(){\n v21StandardPresetActive=false;', 'function v15AfterCompareClose(){\n window.hopePhotoCompareLayout?.close();\n v21StandardPresetActive=false;');
change('window.hopePhotoReview={getState:v27PhotoFlowState,', 'window.hopePhotoLayoutScene={refresh:v15Frame,isOpen:()=>!comparePanel.hidden};\nwindow.hopePhotoReview={getState:v27PhotoFlowState,');
const assets='<link rel="stylesheet" href="assets/hope-photo-layout.css">\n<script defer src="assets/hope-photo-layout.js"></script>\n';
if(!html.includes('assets/hope-photo-layout.js'))html=html.replace('</body></html>',assets+'</body></html>');
fs.writeFileSync(p,html);console.log('Installed equal photo/model frames and compact disclosure controls.');

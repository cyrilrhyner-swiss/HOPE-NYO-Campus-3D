// Browser hit-testing regression. Uses the actual exported label CSS + simulation CSS.
// Run in the browser-capable runtime; does not require a server or network.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../dist/index.html'),'utf8');
assert(html.includes("el.className='pin'+")&&html.includes("document.getElementById('label-layer')"),'real world-label DOM changed; update browser fixture');
const baseCss=html.match(/<style[^>]*>([\s\S]*?)<\/style>/i)?.[1];assert(baseCss,'exported base styles unavailable');
const css=fs.readFileSync(path.join(__dirname,'../dist/assets/hope-simulation-experience-mobile-v118.css'),'utf8');
(async()=>{const browser=await chromium.launch({executablePath:process.env.HOPE_TEST_CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});try{
 for(const viewport of [{width:390,height:844},{width:844,height:390}]){
  const page=await browser.newPage({viewport,isMobile:true,hasTouch:true});
  await page.setContent('<main id="main"><canvas id="view"></canvas><div id="label-layer"><button type="button" class="pin" data-key="blockB"><span class="p-dot"></span><span>BLOCK B</span></button></div></main>');
  await page.addStyleTag({content:baseCss});await page.addStyleTag({content:css});
  await page.addStyleTag({content:'html,body,#main{margin:0;width:100%;height:100%;position:fixed;inset:0}#label-layer .pin{left:150px;top:220px;transform:none}'});
  await page.evaluate(()=>{window.counts={canvasDown:0,canvasMove:0,labelDown:0,labelClick:0};const canvas=document.getElementById('view'),label=document.querySelector('#label-layer .pin');canvas.addEventListener('pointerdown',()=>counts.canvasDown++);canvas.addEventListener('pointermove',e=>{if(e.buttons)counts.canvasMove++});label.addEventListener('pointerdown',()=>counts.labelDown++);label.addEventListener('click',()=>counts.labelClick++);});
  const label=page.locator('#label-layer .pin');assert(await label.isVisible());
  await label.click();assert.equal(await page.evaluate(()=>counts.labelClick),1,'labels selectable outside simulations');
  await page.evaluate(()=>document.body.classList.add('simExperienceOpen'));
  const box=await label.boundingBox();assert(box&&box.width>0&&box.height>0,'label remains visible while inspecting');
  const point={x:box.x+box.width/2,y:box.y+box.height/2};assert.equal(await page.evaluate(p=>document.elementFromPoint(p.x,p.y).id,point),'view','visible world label must pass pointer hit-testing to canvas');
  await page.mouse.move(point.x,point.y);await page.mouse.down();await page.mouse.move(point.x+45,point.y+35,{steps:4});await page.mouse.up();
  const counts=await page.evaluate(()=>window.counts);assert.equal(counts.canvasDown,1);assert(counts.canvasMove>=1,'drag starting over world label reaches canvas');assert.equal(counts.labelDown,1,'inspection drag does not hit label');
  await page.evaluate(()=>document.body.classList.add('simModelToolsVisible'));await label.click();assert.equal(await page.evaluate(()=>counts.labelClick),2,'Tools restores label interaction');
  await page.evaluate(()=>document.body.classList.remove('simExperienceOpen','simModelToolsVisible'));await label.click();assert.equal(await page.evaluate(()=>counts.labelClick),3,'closing simulation restores label interaction');
  await page.close();console.log('PASS: '+viewport.width+'×'+viewport.height+' label remains visible, simulation drags hit canvas, Tools/normal mode restore label clicks.');
 }
}finally{await browser.close();}})().catch(error=>{console.error(error);process.exitCode=1;});

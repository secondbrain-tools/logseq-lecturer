// Formulas and generated lists set at the size of their text, on real exported HTML
// (content-typesetting; change typeset-content-with-the-text).
import {test,expect,chromium} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const fixture=path.join(root,'output/playwright/typesetting');
const browserOptions={headless:true,executablePath:process.env.LECTURER_TEST_CHROMIUM||chromium.executablePath(),args:['--no-sandbox']};
const types={'.js':'application/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.json':'application/json','.ttf':'font/ttf','.woff2':'font/woff2'};
let server,base,browser;

test.beforeAll(async()=>{
 execFileSync(process.env.LECTURER_ACCEPTANCE_PYTHON||path.join(root,'.venv/bin/python'),[path.join(root,'scripts/proof_typesetting.py'),fixture],{stdio:'inherit'});
 server=createServer(async(req,res)=>{
  try{
   const name=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname),file=path.resolve(fixture,'.'+name);
   if(!file.startsWith(fixture+path.sep))throw Error('outside');
   const data=await readFile(file);
   res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);
  }catch{res.writeHead(404);res.end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch(browserOptions);
});
test.afterAll(async()=>{await browser?.close();server?.closeAllConnections();await new Promise(r=>server?server.close(r):r());});

async function open(title){
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/index.html');
 await page.waitForFunction(()=>window.LecturerDeck?.isReady());
 await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode().catch(()=>{}))));
 await page.evaluate(title=>{
  const index=LecturerDeck.getSlides().findIndex(s=>s.querySelector('.pub-slide-title')?.textContent.trim()===title);
  if(index<0)throw new Error('Unknown fixture slide: '+title);
  LecturerDeck.slide(index);
 },title);
 return {page,errors};
}

test('an inline formula is as high as its text, sits on the baseline and scales with Font scale',async()=>{
 const {page,errors}=await open('Inline formula');
 const formulas=await page.evaluate(async()=>{
  const slide=LecturerDeck.getCurrentSlide();
  return Promise.all([...slide.querySelectorAll('img.pub-math')].map(async img=>{
   // A zero-size inline box before the formula marks the baseline of its line.
   const mark=document.createElement('span');mark.style.cssText='display:inline-block;width:0;height:0';img.before(mark);
   const baseline=mark.getBoundingClientRect().bottom,box=img.getBoundingClientRect();mark.remove();
   const svg=await (await fetch(img.src)).text();
   return {height:img.offsetHeight,font:parseFloat(getComputedStyle(img.parentElement).fontSize),top:box.top,bottom:box.bottom,baseline,
           background:/fill="#fff(fff)?"|<rect/i.test(svg)};
  }));
 });
 expect(formulas).toHaveLength(2);
 const [plain,scaled]=formulas;
 for(const formula of formulas){
  expect(formula.height/formula.font).toBeGreaterThan(0.7);expect(formula.height/formula.font).toBeLessThan(1.1);
  expect(formula.top).toBeLessThan(formula.baseline);expect(formula.bottom).toBeGreaterThan(formula.baseline);
  expect(formula.background).toBe(false);
 }
 expect(Math.abs(scaled.height/plain.height-2)).toBeLessThan(0.05);
 expect(errors).toEqual([]);
 await page.close();
});

test('a placed Contents block with Font scale 0.5 sets its entries at half the size',async()=>{
 const {page,errors}=await open('Two lists');
 const sizes=await page.evaluate(()=>[...LecturerDeck.getCurrentSlide().querySelectorAll('.pub-generated-contents')]
  .map(list=>parseFloat(getComputedStyle(list.querySelector('li')).fontSize)));
 expect(sizes).toHaveLength(2);
 expect(Math.abs(sizes[0]/sizes[1]-0.5)).toBeLessThan(0.01);
 expect(errors).toEqual([]);
 await page.close();
});

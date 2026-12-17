// Render one SVG drawing to a square PNG with headless Chromium (adopt-lecturer-logo).
// Usage: node scripts/render_brand_png.mjs <source.svg> <target.png> <size>
// CHROMIUM_PATH selects the browser executable, as in the plugin smoke tests.
import fs from 'node:fs';
const [source,target,sizeText]=process.argv.slice(2),size=Number(sizeText);
if(!source||!target||!Number.isInteger(size)||size<1)throw Error('Usage: render_brand_png.mjs <source.svg> <target.png> <size>');
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:size,height:size},deviceScaleFactor:1});
 const svg=fs.readFileSync(source,'utf8').replace(/width="\d+" height="\d+"/,`width="${size}" height="${size}"`);
 await page.setContent(`<!doctype html><style>html,body{margin:0;background:transparent}svg{display:block}</style>${svg}`);
 await page.locator('svg').screenshot({path:target,omitBackground:true});
}finally{await browser.close();}

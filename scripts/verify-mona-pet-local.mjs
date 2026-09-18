import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const browser = await chromium.launch({headless:true});
const page = await browser.newPage({viewport:{width:1440,height:1000}});
await page.emulateMedia({reducedMotion:'reduce'});
const errors=[];
page.on('pageerror', e=>errors.push(e.message));
try {
 await page.goto('http://localhost:3000/login',{waitUntil:'domcontentloaded',timeout:60000});
 await page.locator('input[name="email"]').fill(process.env.UI_TEST_EMAIL || 'hr@adarshshipping.in');
 await page.locator('input[name="password"]').fill(process.env.UI_TEST_PASSWORD || 'password@123');
 await page.locator('button[type="submit"]').click();
 await page.waitForURL(url=>url.pathname!='/login',{timeout:60000});
 const pet=page.locator('[data-mona-pet-trigger]');
 await pet.waitFor({timeout:60000});
 await pet.click();
 await page.getByRole('region',{name:/conversation/}).waitFor();
 await mkdir('artifacts/mona-pet',{recursive:true});
 const results=[];
 for (const width of [320,768,1024,1440]) {
  await page.setViewportSize({width,height:900});
  for (const theme of ['light','night','violet']) {
   await page.evaluate(theme=>{document.documentElement.classList.remove('theme-light','theme-night','theme-violet');document.documentElement.classList.add('theme-'+theme)},theme);
   const box=await page.getByRole('region',{name:/conversation/}).boundingBox();
   if(!box || box.x<0 || box.y<0 || box.x+box.width>width+1 || box.y+box.height>900) throw Error('Panel outside viewport '+JSON.stringify({width,theme,box}));
   results.push({width,theme,box});
   if(width===1440 || width===320) await page.screenshot({path:`artifacts/mona-pet/${theme}-${width}.png`});
  }
 }
 await page.getByRole('region',{name:/conversation/}).locator('textarea').press('Escape');
 await page.getByRole('region',{name:/conversation/}).waitFor({state:'hidden'});
 await page.getByRole('button',{name:'Pet controls',exact:true}).click();
 await page.getByRole('button',{name:'Settings',exact:true}).click();
 await page.getByRole('button',{name:'Pixel',exact:true}).click();
 await page.reload({waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:'Talk to Pixel',exact:true}).waitFor();
 await writeFile('artifacts/mona-pet/verification.json',JSON.stringify({results,errors},null,2));
 console.log(JSON.stringify({checks:results.length,errors}));
} finally { await browser.close(); }


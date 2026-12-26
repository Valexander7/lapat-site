import {test,expect} from '@playwright/test';import Axe from '@axe-core/playwright';import fs from 'fs';
const pages=['','samples/aircon/','samples/phone-layout/','tools/quote-maker/','tools/width-finder/',
  'samples/reel/','samples/pitik/film.html','samples/pitik/','samples/salo/commercial.html',
  'samples/salo/breakdown.html','samples/logo/'];
for(const p of pages){
  for(const [w,h] of [[320,640],[375,812],[768,576],[901,700],[1280,800]])test(`${p||'home'} fits ${w}px`,async({page})=>{
    const errs=[];page.on('console',m=>m.type()==='error'&&errs.push(m.text()));page.on('pageerror',e=>errs.push(String(e)));
    page.on('response',r=>r.status()>=400&&errs.push(r.url()));
    await page.setViewportSize({width:w,height:h});await page.goto(p);await page.evaluate(()=>document.fonts.ready);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
    expect(errs).toEqual([]);
  });
  test(`${p||'home'} accessibility`,async({page})=>{await page.goto(p);
    const r=await new Axe({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
    expect(r.violations.map(v=>[v.id,v.nodes.map(n=>n.target.join(' ')).slice(0,4)])).toEqual([])});
}
test('local links and anchors resolve',async({page,request})=>{for(const p of pages){await page.goto(p);
  for(const u of await page.$$eval('a[href]',a=>a.map(x=>x.href))){if(!u.startsWith('http://127.0.0.1'))continue;
    const r=await request.get(u);expect(r.status(),u).toBe(200);const id=new URL(u).hash.slice(1);if(id)expect(await r.text(),u).toContain(`id="${id}"`)}}});
test('the word always fits its box',async({page})=>{for(const w of [320,768,1280]){await page.setViewportSize({width:w,height:800});await page.goto('');await page.evaluate(()=>document.fonts.ready);
  for(const v of ['100','60','20']){await page.locator('#width').fill(v);await page.waitForTimeout(80);
    const [f,t]=await page.evaluate(()=>[frame.clientWidth,word.offsetWidth]);expect(t).toBeLessThanOrEqual(f);expect(t).toBeGreaterThan(f*.7)}}});
test('board matches the saved fixes',async({page})=>{const d=JSON.parse(fs.readFileSync('data/prs.json')).data.search.nodes;await page.goto('');
  await expect(page.locator('.board li')).toHaveCount(100);await expect(page.locator('.board button')).toHaveCount(Math.min(100,d.length));
  await page.locator('.board button').first().focus();await page.keyboard.press('Enter');
  const first=[...d].sort((a,b)=>a.mergedAt<b.mergedAt?-1:1)[0];await expect(page.locator('#picked strong')).toHaveText(first.title);await expect(page.locator('#picked a')).toHaveAttribute('href',first.url)});
test('brief is copied',async({page})=>{await page.goto('');await page.selectOption('#job','Small tool');await page.fill('#what','Count stock');await page.click('#brief button');
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('Hi John, I need: Small tool\n\nCount stock')});
test('quote totals',async({page})=>{await page.goto('tools/quote-maker/');const tot=page.locator('.sheet tfoot tr:last-child td:last-child');
  await page.fill('#d0','Part');await page.fill('#q0','3');await page.fill('#p0','1,234.55');await expect(tot).toHaveText('₱3,703.65');
  await page.selectOption('#vat','add');await expect(tot).toHaveText('₱4,148.09');await page.selectOption('#vat','inc');await expect(tot).toHaveText('₱3,703.65');
  await expect(page.locator('.sheet tfoot tr:first-child td:last-child')).toHaveText('₱3,306.83');
  await page.fill('#d0','<img src=x onerror=alert(1)>');await expect(page.locator('.sheet img')).toHaveCount(0);
  await page.reload();await expect(tot).toHaveText('₱3,703.65');
  await page.emulateMedia({media:'print'});await expect(page.locator('#q')).toBeHidden();await expect(page.locator('#sheet')).toBeVisible()});
test('width finder bookmark',async({page})=>{await page.goto('tools/width-finder/');const href=await page.locator('#mark').getAttribute('href');const run=()=>page.evaluate(c=>{(0,eval)(decodeURIComponent(c.slice(11)))},href);
  await page.goto('tools/width-finder/demo.html');await page.setViewportSize({width:375,height:700});await run();
  await expect(page.locator('#lapat-width-finder')).toHaveText('div.menu goes 73px past the edge');await run();await expect(page.locator('#lapat-width-finder')).toHaveCount(0);
  await page.setViewportSize({width:800,height:700});await run();await expect(page.locator('#lapat-width-finder')).toContainText('Nothing goes past')});
test('aircon estimate',async({page})=>{await page.goto('samples/aircon/');await page.selectOption('#type',{index:1});await page.fill('#qty','3');await expect(page.locator('#sum')).toHaveText('₱3,000');
  await page.fill('#area','Biñan');await page.fill('#day','2027-01-05');await page.click('button');expect(await page.evaluate(()=>navigator.clipboard.readText())).toContain('Price shown: ₱3,000')});

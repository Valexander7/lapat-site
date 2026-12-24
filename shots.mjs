// Makes the picture files used on the site from the real sample pages.
import {chromium} from '@playwright/test';import http from 'http';
const B='http://127.0.0.1:4199/';const b=await chromium.launch();const S=process.argv[2];
const p=await b.newPage({viewport:{width:1200,height:800}});
await p.goto(B+'samples/aircon/');await p.selectOption('#type',{index:1});await p.fill('#qty','2');await p.locator('#qty').blur();await p.screenshot({path:S+'/aircon.png'});
await p.goto(B+'samples/phone-layout/');await p.waitForTimeout(600);await p.screenshot({path:S+'/phone-layout.png'});
await p.setViewportSize({width:1200,height:630});await p.goto(B);await p.waitForTimeout(1200);await p.screenshot({path:S+'/share.png'});await b.close();

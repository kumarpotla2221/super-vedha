import { chromium } from '@playwright/test'; import fs from 'node:fs/promises';
await fs.mkdir('artifacts/screenshots', { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const page = await context.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') console.log('BROWSER:', m.text().slice(0, 500)); });
await page.goto('http://localhost:8081', { waitUntil: 'networkidle' }); await page.waitForTimeout(2500);
console.log('INITIAL:', (await page.locator('body').innerText()).slice(0, 1800));
await page.screenshot({ path: 'artifacts/screenshots/01-onboarding.png', fullPage: true });
if (await page.getByRole('button', { name: 'Get Started', exact: true }).count()) {
    await page.getByRole('button', { name: 'Get Started', exact: true }).click();
    await page.getByLabel('What should Vedha call you?').fill('Ravi');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByRole('button', { name: 'Begin my journey', exact: true }).click();
    await page.waitForTimeout(1200);
}
await page.screenshot({ path: 'artifacts/screenshots/02-home.png', fullPage: true });
console.log('HOME:', (await page.locator('body').innerText()).slice(0, 1200));
for (const [name, url] of [['learn', '/learn'], ['speak', '/speak'], ['progress', '/progress'], ['profile', '/profile'], ['vocabulary', '/vocabulary'], ['translator', '/translator'], ['pronunciation', '/pronunciation'], ['challenge', '/challenge'], ['history', '/history'], ['mistakes', '/mistakes'], ['settings', '/settings'], ['connection', '/settings/connection'], ['privacy', '/settings/data'], ['lesson', '/lessons/lesson-1-1'], ['roleplay', '/scenario/roleplay-0']]) {
    await page.goto('http://localhost:8081' + url, { waitUntil: 'networkidle' }); await page.waitForTimeout(300);
    await page.screenshot({ path: 'artifacts/screenshots/' + name + '.png', fullPage: true });
    const body = await page.locator('body').innerText(); if (/Unmatched Route|Something went wrong|Let’s try that again/.test(body)) errors.push(name + ': ' + body.slice(0, 500));
    console.log('VISITED:', name, body.slice(0, 65).replaceAll('\n', ' '));
}
await page.goto('http://localhost:8081', { waitUntil: 'networkidle' }); console.log('PERSISTENCE:', (await page.locator('body').innerText()).includes('Ravi') ? 'name restored' : 'FAILED');
console.log('ERRORS:', JSON.stringify(errors)); await browser.close(); if (errors.length) process.exitCode = 1;

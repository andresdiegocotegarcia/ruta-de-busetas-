import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [dependencies, baseline, current, mode] = process.argv.slice(2);
const require = createRequire(path.resolve(dependencies, 'package.json'));
const { launch } = await import(pathToFileURL(require.resolve('chrome-launcher')).href);
const { default: lighthouse } = await import(pathToFileURL(require.resolve('lighthouse')).href);
const puppeteer = require('puppeteer-core');
const axeSource = await fs.readFile(require.resolve('axe-core/axe.min.js'), 'utf8');
const output = new URL('./', import.meta.url);
const chrome = await launch({ chromeFlags: ['--headless', '--disable-gpu'] });
let browser;

try {
  browser = await puppeteer.connect({ browserURL: 'http://127.0.0.1:' + chrome.port, defaultViewport: null });
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => {
    if (new URL(location.href).searchParams.has('sinCuenta')) return;
    const email = 'prueba@example.invalid';
    localStorage.setItem('busetas-accounts', JSON.stringify([{ email, role: 'passenger' }]));
    sessionStorage.setItem('busetas-session', email);
  });
  await page.setViewport({ width: 1024, height: 768 });
  const summary = [];
  const versions = mode === 'funcional' ? [] : [['antes', baseline], ['despues', current]];
  for (const [phase, origin] of versions) {
    for (const screen of ['mapa', 'buscar', 'ayuda']) {
      const url = origin + '/#' + screen;
      await page.goto(url);
      await page.waitForSelector('#' + screen, { visible: true });
      await page.evaluate(axeSource);
      const axe = await page.evaluate(() => window.axe.run({
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }
      }));
      const report = await lighthouse(url, {
        port: chrome.port, logLevel: 'error', onlyCategories: ['accessibility'],
        disableStorageReset: true
      }, undefined, page);
      const prefix = 'C1_' + phase + '_' + screen;
      await fs.writeFile(new URL(prefix + '_axe.json', output), JSON.stringify(axe, null, 2));
      await fs.writeFile(new URL(prefix + '_lighthouse.json', output), JSON.stringify(report.lhr));
      if (screen !== 'buscar') {
        await page.goto(url);
        await page.screenshot({ path: fileURLToPath(new URL('C8_' + phase + '_' + screen + '.png', output)) });
      }
      summary.push({
        phase, screen, url, axe: axe.violations.map(({ id, nodes }) => ({ id, count: nodes.length })),
        lighthouse: Math.round(report.lhr.categories.accessibility.score * 100),
        date: axe.timestamp
      });
    }
  }
  if (summary.length) await fs.writeFile(new URL('C1_resumen.json', output), JSON.stringify(summary, null, 2));

  const guest = await browser.newPage();
  await guest.setViewport({ width: 320, height: 760 });
  await guest.goto(current + '/?sinCuenta#ayuda');
  await guest.waitForFunction(() => {
    const element = document.getElementById('voice-guide');
    return Number.isFinite(element.duration) || element.error;
  }, { timeout: 8000 });
  const audio = await guest.$eval('#voice-guide', element => ({
    duration: element.duration,
    controls: element.controls,
    autoplay: element.autoplay,
    error: element.error?.message
  }));
  assert.ok(audio.duration > 0 && audio.controls && !audio.autoplay, JSON.stringify(audio));
  await fs.writeFile(new URL('B6_audio.json', output), JSON.stringify({
    date: new Date().toISOString(), url: guest.url(), ...audio,
    transcript: await guest.$eval('#voice-transcript', element => element.textContent)
  }, null, 2));
  await guest.select('#font-size', '200');
  await guest.click('[data-setting="high-contrast"]');
  await guest.click('[data-setting="reduce-motion"]');
  await guest.reload();
  assert.equal(await guest.$eval('#font-size', element => element.value), '200');
  assert.equal(await guest.$eval('[data-setting="high-contrast"]', element => element.getAttribute('aria-pressed')), 'true');
  assert.equal(await guest.$eval('[data-setting="reduce-motion"]', element => element.getAttribute('aria-pressed')), 'true');
  const preferences = await guest.$('.preferences');
  await fs.writeFile(new URL('B8_ajustes_200.png', output), await preferences.screenshot());

  for (const screen of ['ayuda', 'inicio', 'buscar', 'rutas', 'mapa', 'declaracion', 'acceso']) {
    await guest.goto(current + '/?sinCuenta#' + screen);
    assert.equal(await guest.$eval('#' + screen, element => element.hidden), false);
    const width = await guest.evaluate(() => ({
      page: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
      elements: [...document.querySelectorAll('body *')].filter(element =>
        element.getBoundingClientRect().right > window.innerWidth).map(element => element.tagName + '#' + element.id + '.' + element.className)
    }));
    assert.ok(width.page <= width.viewport, screen + ' ' + JSON.stringify(width));
  }
  await guest.goto(current + '/?sinCuenta#buscar');
  await guest.keyboard.type('Terminal');
  const result = await guest.$('#results button');
  assert.ok(result);
  await guest.keyboard.press('Tab');
  assert.equal(await guest.evaluate(element => document.activeElement === element, result), true);
  await guest.keyboard.down('Shift');
  await guest.keyboard.press('Tab');
  await guest.keyboard.up('Shift');
  assert.equal(await guest.evaluate(() => document.activeElement.id), 'query');
  await guest.keyboard.press('Tab');
  await guest.keyboard.press('Enter');
  await guest.waitForSelector('#mapa', { visible: true });
  assert.equal(await guest.$eval('#toggle', element => element.getAttribute('aria-pressed')), 'true');
  assert.ok((await guest.$eval('#next-stop', element => element.textContent)).length > 0);
  await guest.goto(current + '/?sinCuenta#ayuda');
  await guest.click('#reset-preferences');
  assert.equal(await guest.$eval('#font-size', element => element.value), '100');
  await fs.writeFile(new URL('B8_prueba_funcional.json', output), JSON.stringify({
    date: new Date().toISOString(), url: current, viewport: '320 × 760',
    checks: ['Persistencia de letra al 200 %, alto contraste y reducción de movimiento',
      'Siete pantallas públicas sin desplazamiento horizontal de página',
      'Búsqueda y apertura del mapa con Tab, Mayús+Tab y Enter', 'Próximo paradero en texto',
      'Restablecimiento al tamaño normal']
  }, null, 2));
} finally {
  await browser?.disconnect();
  await chrome.kill();
}

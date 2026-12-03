/**
 * Audit d'accessibilité (GOC-33), sur le site construit dans dist/ :
 * axe-core (WCAG 2.2 A/AA, base du RGAA) sur chaque page, échec sur tout défaut « serious » ou « critical »
 * et sur toute erreur JavaScript. L'éco-conception est mesurée en CI par GreenIT-Analysis (.github/greenit-urls.yaml).
 */
import { relative } from 'node:path';
import type { AddressInfo } from 'node:net';
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';
import { loadConfig } from '../src/config.ts';
import { listHtmlFiles } from '../src/build.ts';
import { createStaticServer } from '../src/server.ts';

const config = loadConfig();
const server = createStaticServer(config.outDir, config.basePath);
await new Promise<void>((resolve) => server.listen(0, resolve));
const origin = `http://localhost:${(server.address() as AddressInfo).port}`;

const pages = (await listHtmlFiles(config.outDir))
  .map((f) => config.basePath + relative(config.outDir, f).replace(/index\.html$/, ''))
  .sort();
pages.push(`${config.basePath}recherche/?q=strategie`);

const browser = await chromium.launch();
const failures: string[] = [];

try {
  for (const path of pages) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(origin + path, { waitUntil: 'networkidle' });

    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    const blocking = axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    const minor = axe.violations.filter((v) => !blocking.includes(v));
    console.log(`${path.padEnd(32)} axe : ${blocking.length} bloquant(s), ${minor.length} mineur(s)`);

    for (const v of blocking) failures.push(`${path} : [axe ${v.impact}] ${v.id} : ${v.help} (${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')})`);
    for (const v of minor) console.warn(`⚠ ${path} : [axe ${v.impact}] ${v.id} : ${v.help}`);
    for (const e of errors) failures.push(`${path} : erreur JavaScript : ${e}`);
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}

if (failures.length) {
  for (const f of failures) console.error(`✖ ${f}`);
  process.exitCode = 1;
} else {
  console.log(`✔ ${pages.length} pages : aucun défaut axe bloquant`);
}

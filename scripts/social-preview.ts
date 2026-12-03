/// <reference lib="dom" />
/**
 * Génère le visuel de partage 1280×640 (README + Open Graph) : public/social-preview.png
 *
 * « Plaquette » composée en HTML aux couleurs du site, avec une vraie capture mobile de la fiche
 * Strategy. Prérequis : `npm run build` (le script photographie dist/).
 * Usage : npm run social-preview
 */
import { access, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { loadConfig, SOCIAL_IMAGE } from '../src/config.ts';
import { createStaticServer } from '../src/server.ts';
import { Diagnostics } from '../src/errors.ts';
import { loadPatterns } from '../src/content/load-patterns.ts';
import { loadAuthors } from '../src/content/authors.ts';
import { buildCatalogue } from '../src/content/catalogue.ts';
import { loadSite } from '../src/content/site.ts';
import { FAMILY_LABELS } from '../src/content/schema.ts';
import { escapeHtml } from '../src/render/html.ts';

const config = { ...loadConfig(), mode: 'production' as const };
const SHOWCASE = ['builder', 'prototype', 'adapter', 'decorator', 'observer', 'strategy'];
const SCREEN_PAGE = 'patterns/strategy/';

try {
  await access(join(config.outDir, SCREEN_PAGE, 'index.html'));
} catch {
  console.error(`✖ ${SCREEN_PAGE} absent de ${config.outDir} : lancez d'abord npm run build`);
  process.exit(1);
}

const diag = new Diagnostics();
const [site, authors, sources] = await Promise.all([
  loadSite(join(config.contentDir, 'site.yaml'), diag),
  loadAuthors(join(config.contentDir, 'authors.yaml'), diag),
  loadPatterns(join(config.contentDir, 'patterns'), diag),
]);
const catalogue = buildCatalogue(sources, authors, 'production', diag);
if (!site || diag.hasErrors) {
  console.error('✖ contenu invalide : lancez npm run build pour voir les erreurs');
  process.exit(1);
}
const { config: s } = site;
const families = new Set(catalogue.all.map((p) => p.family)).size;
const displayUrl = (s.url ?? '').replace(/^https?:\/\//, '').replace(/\/$/, '');

const server = createStaticServer(config.outDir, config.basePath);
await new Promise<void>((resolve) => server.listen(0, resolve));
const origin = `http://localhost:${(server.address() as AddressInfo).port}${config.basePath}`;
const browser = await chromium.launch();

try {
  // 1. Vraie capture mobile de la fiche (iPhone 14 : 390×844, écran Retina).
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await phone.goto(origin + SCREEN_PAGE, { waitUntil: 'networkidle' });
  await phone.evaluate(() => document.fonts.ready);
  const screen = (await phone.screenshot({ type: 'png' })).toString('base64');

  // 2. Composition de la plaquette. Polices embarquées : setContent crée une page d'une autre origine.
  const font = async (file: string) => (await readFile(join(config.publicDir, 'fonts', file))).toString('base64');
  const [dmSans, spaceGrotesk] = await Promise.all([font('dm-sans-latin.woff2'), font('space-grotesk-latin.woff2')]);
  const tiles = SHOWCASE.map((id) => catalogue.get(id))
    .filter((p) => p !== undefined)
    .map(
      (p) => `<div class="tile fam-${p.family}"><span class="top"><span class="num">${String(p.number).padStart(2, '0')}</span><span>${FAMILY_LABELS[p.family].letter}</span></span><span class="sym">${escapeHtml(p.symbol)}</span><span class="name">${escapeHtml(p.name)}</span></div>`,
    )
    .join('');

  const page = await browser.newPage({ viewport: { width: SOCIAL_IMAGE.width, height: SOCIAL_IMAGE.height }, deviceScaleFactor: 1 });
  await page.setContent(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>
@font-face { font-family: 'DM Sans'; font-weight: 300 700; src: url(data:font/woff2;base64,${dmSans}) format('woff2'); }
@font-face { font-family: 'Space Grotesk', sans-serif; font-weight: 400 700; src: url(data:font/woff2;base64,${spaceGrotesk}) format('woff2'); }
* { box-sizing: border-box; margin: 0; }
body {
  width: 1280px; height: 640px; overflow: hidden; position: relative; color: #fff;
  font-family: 'DM Sans', sans-serif;
  background:
    radial-gradient(circle at 78% 30%, rgba(75, 0, 235, .55), transparent 55%),
    radial-gradient(circle at 10% 100%, rgba(221, 248, 73, .10), transparent 45%),
    #1E0D39;
}
/* Trame discrète de tableau périodique */
body::before {
  content: ''; position: absolute; inset: 0; opacity: .07;
  background-image: linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px);
  background-size: 64px 64px;
}
.left { position: absolute; left: 80px; top: 70px; width: 680px; }
.kicker { font-family: 'Space Grotesk', sans-serif; font-size: 20px; font-weight: 700; letter-spacing: .16em; color: #DDF849; text-transform: uppercase; }
.logo { margin-top: 18px; font-family: 'Space Grotesk', sans-serif; font-size: 30px; font-weight: 700; color: #C8C2D6; }
.logo b { color: #DDF849; }
h1 { margin-top: 4px; font-family: 'Space Grotesk', sans-serif; font-size: 104px; line-height: .95; font-weight: 700; letter-spacing: -.045em; }
h1 mark { background: #DDF849; color: #1E0D39; padding: 0 14px; border-radius: 14px; }
.pitch { margin-top: 26px; font-size: 25px; line-height: 1.45; color: #E6E3EE; max-width: 640px; }
.pitch strong { color: #fff; }
.tiles { display: flex; gap: 12px; margin-top: 34px; }
.tile { width: 92px; height: 92px; padding: 9px; border-radius: 12px; display: flex; flex-direction: column; justify-content: space-between; }
.top { display: flex; justify-content: space-between; font-family: 'Space Grotesk', sans-serif; font-size: 12px; font-weight: 500; }
.sym { font-family: 'Space Grotesk', sans-serif; font-size: 34px; line-height: 1; font-weight: 700; letter-spacing: -.03em; }
.name { font-size: 11px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fam-creational { background: #DDF849; color: #1E0D39; }
.fam-structural { background: #fff; color: #1E0D39; }
.fam-structural .num { color: #4B00EB; }
.fam-behavioral { background: #2A1650; color: #fff; border: 1.5px solid #6B5A92; }
.fam-behavioral .num { color: #DDF849; }
.url { position: absolute; left: 80px; bottom: 44px; font-family: 'Space Grotesk', sans-serif; font-size: 20px; color: #C8C2D6; letter-spacing: .02em; }
/* Téléphone */
.phone {
  position: absolute; right: 92px; top: 44px; width: 340px; height: 690px; padding: 12px;
  border-radius: 52px; background: #0B0418; box-shadow: 0 0 0 2px #3E3552, 0 30px 80px rgba(0, 0, 0, .55);
}
.screen { position: relative; width: 100%; height: 100%; border-radius: 41px; overflow: hidden; background: #fff; padding-top: 46px; }
.screen img { width: 100%; display: block; }
.status { position: absolute; top: 0; left: 0; right: 0; height: 46px; display: flex; align-items: center; justify-content: space-between; padding: 4px 30px 0 34px; font: 600 15px/1 'DM Sans', sans-serif; color: #1E0D39; }
.status i { display: inline-block; width: 24px; height: 11px; border: 1.5px solid #1E0D39; border-radius: 3px; position: relative; }
.status i::after { content: ''; position: absolute; inset: 1.5px 5px 1.5px 1.5px; background: #1E0D39; border-radius: 1px; }
.island { position: absolute; top: 11px; left: 50%; width: 96px; height: 28px; margin-left: -48px; border-radius: 20px; background: #0B0418; }
</style></head><body>
  <div class="left">
    <p class="kicker">${escapeHtml(s.school)} · promo ${escapeHtml(s.promo)}</p>
    <p class="logo">GoC<b>_</b></p>
    <h1>Gang of <mark>Coda</mark></h1>
    <p class="pitch"><strong>${catalogue.all.length} design patterns</strong> en ${families} familles, expliqués par les étudiant·es : problème, solution, <strong>diagramme UML</strong> et <strong>code</strong> en TypeScript, Java, C# et Python.</p>
    <div class="tiles">${tiles}</div>
  </div>
  ${displayUrl ? `<p class="url">${escapeHtml(displayUrl)}</p>` : ''}
  <div class="phone"><div class="screen"><div class="status"><span>9:41</span><i></i></div><span class="island"></span><img src="data:image/png;base64,${screen}" alt=""></div></div>
</body></html>`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const raw = await page.screenshot({ type: 'png' });

  // 3. Compression (palette PNG) : nette pour le README, légère pour le partage.
  const png = await sharp(raw).png({ palette: true, quality: 90, effort: 10 }).toBuffer();
  const out = join(config.publicDir, SOCIAL_IMAGE.path);
  await writeFile(out, png);
  console.log(`✔ ${out} (${SOCIAL_IMAGE.width}×${SOCIAL_IMAGE.height}, ${Math.round(png.length / 1024)} Ko)`);
} finally {
  await browser.close();
  server.close();
}

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layout } from '../src/render/layout.ts';
import { html } from '../src/render/html.ts';
import type { RenderContext } from '../src/render/context.ts';
import type { SiteConfig } from '../src/content/site.ts';

function ctx(site: Partial<SiteConfig> = {}): RenderContext {
  return {
    site: { title: 'Gang of Coda', school: 'Coda Dijon', promo: '2028', description: 'd', repository: '', start_path: [], mentors: [], ...site },
    catalogue: {} as RenderContext['catalogue'],
    basePath: '/',
    mode: 'production',
    assets: { css: 'assets/site.css', fonts: [], gangCss: 'assets/gang.css', scripts: { 'code-tabs': '', 'code-tools': '', 'family-filter': '', konami: '', search: '' } },
    photos: new Map(),
    url: (p = '') => `/${p}`,
    patternHref: () => undefined,
  };
}

const page = { title: 'T', description: 'd', path: '', main: html`<p>x</p>` };

test('le pied de page affiche le badge EcoIndex : lien rectangulaire avec la note', () => {
  const out = layout(ctx({ ecoindex: { url: 'https://www.ecoindex.fr/resultat/?id=abc', grade: 'B' } }), page);
  const badge = /<a class="ecoindex[^"]*"[^>]*>[\s\S]*?<\/a>/.exec(out)?.[0] ?? '';
  assert.match(badge, /href="https:\/\/www\.ecoindex\.fr\/resultat\/\?id=abc"/);
  assert.match(badge, /<span class="ecoindex__label">EcoIndex<\/span>/);
  assert.match(badge, /<span class="ecoindex__grade ecoindex__grade--b">B<\/span>/);
  // Nom accessible explicite, qui commence par le texte visible (RGAA 6.1)
  assert.match(badge, /<span class="sr-only">, note B : voir le détail de la mesure sur ecoindex\.fr<\/span>/);
});

test('sans ecoindex.url, le badge pointe vers la dernière mesure ecoindex.fr de l’url du site', () => {
  const out = layout(ctx({ url: 'https://coda-dijon.github.io/goc/', ecoindex: { grade: 'A' } }), page);
  assert.match(out, /<a class="ecoindex" href="https:\/\/bff\.ecoindex\.fr\/redirect\/\?url=https%3A%2F%2Fcoda-dijon\.github\.io%2Fgoc%2F">/);
  assert.match(out, /ecoindex__grade--a">A</);
});

test('sans ecoindex.url ni url du site, pas de badge (aucune mesure à montrer)', () => {
  assert.ok(!layout(ctx({ ecoindex: { grade: 'A' } }), page).includes('class="ecoindex'));
});

test('sans note renseignée, le badge invite à consulter la mesure', () => {
  const out = layout(ctx({ ecoindex: { url: 'https://www.ecoindex.fr/' } }), page);
  assert.match(out, /<span class="ecoindex__grade ecoindex__grade--none">Voir<\/span>/);
});

test('sans réglage ecoindex, pas de badge', () => {
  assert.ok(!layout(ctx(), page).includes('class="ecoindex'));
});

test('le pied de page indique la licence du contenu (CC BY-SA 4.0)', () => {
  const out = layout(ctx(), page);
  assert.match(out, /<a rel="license" href="https:\/\/creativecommons\.org\/licenses\/by-sa\/4\.0\/deed\.fr">CC BY-SA 4\.0<\/a>/);
});

test('balises Open Graph et Twitter : URL absolue de la page et visuel de partage', () => {
  const out = layout(ctx({ url: 'https://coda-dijon.github.io/goc/' }), { ...page, title: 'Strategy (Stratégie)', path: 'patterns/strategy/', description: 'Rendre des algorithmes interchangeables.' });
  const meta = (p: string) => new RegExp(`<meta (?:property|name)="${p}" content="([^"]*)">`).exec(out)?.[1];
  assert.equal(meta('og:title'), 'Strategy (Stratégie) · Gang of Coda');
  assert.equal(meta('og:description'), 'Rendre des algorithmes interchangeables.');
  assert.equal(meta('og:url'), 'https://coda-dijon.github.io/goc/patterns/strategy/');
  assert.equal(meta('og:image'), 'https://coda-dijon.github.io/goc/social-preview.png');
  assert.equal(meta('og:image:width'), '1280');
  assert.equal(meta('og:image:height'), '640');
  assert.ok(meta('og:image:alt')?.startsWith('Gang of Coda'));
  assert.equal(meta('og:locale'), 'fr_FR');
  assert.equal(meta('og:site_name'), 'Gang of Coda');
  assert.equal(meta('twitter:card'), 'summary_large_image');
  assert.match(out, /<link rel="canonical" href="https:\/\/coda-dijon\.github\.io\/goc\/patterns\/strategy\/">/);
});

test('sans URL publique configurée, pas de balises Open Graph (une image OG doit être absolue)', () => {
  assert.ok(!layout(ctx(), page).includes('og:image'));
});

test('le pied de page ne mentionne plus « Inspiré par refactoring.guru »', () => {
  assert.ok(!/nspiré/.test(layout(ctx(), page)));
});

test('le nom de l’école renvoie vers son site quand school_url est renseigné', () => {
  const out = layout(ctx({ school_url: 'https://www.coda.school/' }), page);
  assert.match(out, /<p><a href="https:\/\/www\.coda\.school\/">Coda Dijon<\/a> - \d{4}<\/p>/);
});

test('sans school_url, le nom de l’école reste du texte', () => {
  assert.match(layout(ctx(), page), /<p>Coda Dijon - \d{4}<\/p>/);
});

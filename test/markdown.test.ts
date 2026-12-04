import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createMarkdownRenderer, type LinkResolution } from '../src/markdown/pipeline.ts';
import { createCodeHighlighter } from '../src/markdown/highlight.ts';
import { Diagnostics } from '../src/errors.ts';

const highlighter = await createCodeHighlighter();

const fakeMermaid = {
  async render(diagrams: { source: string }[]) {
    return diagrams.map((d) =>
      d.source.includes('INVALIDE')
        ? { ok: false as const, error: 'Parse error on line 2' }
        : { ok: true as const, svg: '<svg id="m0" role="graphics-document document"><title>T</title></svg>' },
    );
  },
  async close() {},
};
after(() => fakeMermaid.close());

const links: Record<string, LinkResolution> = {
  strategy: { href: '/patterns/strategy/', label: 'Strategy' },
  state: { label: 'State', unpublished: true },
};

async function render(md: string) {
  const diag = new Diagnostics();
  const renderer = createMarkdownRenderer({
    highlighter,
    mermaid: fakeMermaid,
    resolveLink: (target) => links[target.toLowerCase()],
  });
  const out = await renderer.render(md, { file: 'x.md', firstLine: 1 }, diag);
  return { ...out, diag };
}

test('titres, listes, tableaux, liens, images et code en ligne', async () => {
  const { html } = await render('Texte avec `code` et [lien](https://a.b).\n\n- un\n- deux\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n![Alt](img.png)\n\n### Sous-titre');
  for (const fragment of ['<code>code</code>', '<a href="https://a.b">lien</a>', '<li>un</li>', '<table>', '<img src="img.png" alt="Alt"', '<h3 id="sous-titre">']) {
    assert.ok(html.includes(fragment), `manque ${fragment} dans ${html}`);
  }
});

test('le HTML brut est échappé par défaut', async () => {
  const { html } = await render('<script>alert(1)</script>\n\nTexte <b>gras</b>');
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&#x3C;script>') || html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('<b>'));
});

test('[[Strategy]] devient un lien vers la fiche, avec texte alternatif possible', async () => {
  const { html } = await render('Voir [[Strategy]] et [[strategy|ce pattern]].');
  assert.ok(html.includes('<a href="/patterns/strategy/">Strategy</a>'), html);
  assert.ok(html.includes('<a href="/patterns/strategy/">ce pattern</a>'), html);
});

test('un lien vers une fiche inexistante est une erreur avec la ligne', async () => {
  const { diag } = await render('Intro\n\nVoir [[Inconnu]].');
  assert.equal(diag.errors.length, 1);
  assert.match(diag.errors[0]?.message ?? '', /Inconnu/);
  assert.equal(diag.errors[0]?.line, 3);
});

test('un lien vers une fiche non publiée reste du texte, avec un avertissement', async () => {
  const { html, diag } = await render('Voir [[State]].');
  assert.ok(html.includes('State'));
  assert.ok(!html.includes('<a'));
  assert.equal(diag.errors.length, 0);
  assert.equal(diag.warnings.length, 1);
});

test(':::analogie produit l’encadré, un type inconnu déclenche un avertissement', async () => {
  const { html, diag } = await render(':::analogie\nPour aller à la gare…\n:::\n\n:::bizarre\nTexte\n:::');
  assert.match(html, /<aside class="callout callout--analogie"><p class="callout__label">Analogie<\/p><p>Pour aller à la gare…<\/p><\/aside>/);
  assert.equal(diag.warnings.length, 1);
  assert.match(diag.warnings[0]?.message ?? '', /bizarre/);
});

test('les « deux-points » ordinaires du texte ne sont pas mangés par les directives', async () => {
  const { html } = await render('Ratio 16:9 et remise:Strategie, à 10:30.');
  assert.ok(html.includes('Ratio 16:9 et remise:Strategie, à 10:30.'), html);
});

test('chaque ## devient une section numérotée avec ancre stable et sommaire', async () => {
  const { html, toc } = await render('Intro.\n\n## Problème\n\nA\n\n## Quand l’utiliser\n\nB');
  assert.deepEqual(toc, [
    { id: 'probleme', title: 'Problème', number: '01' },
    { id: 'quand-lutiliser', title: 'Quand l’utiliser', number: '02' },
  ]);
  assert.match(html, /<section class="section" aria-labelledby="probleme"><p class="section__number" aria-hidden="true">01<\/p><h2 id="probleme">Problème<\/h2><p>A<\/p><\/section>/);
  assert.ok(html.startsWith('<p>Intro.</p>'));
});

test('les blocs de code sont colorés au build, sans script', async () => {
  const { html, usesCodeTabs } = await render('```ts\nconst a = 1;\n```');
  assert.match(html, /<pre class="shiki[^"]*"[^>]*tabindex="0"/);
  assert.match(html, /<span class="tk">const<\/span>/);
  assert.ok(!html.includes('style='), `aucun style en ligne : ${html}`);
  assert.equal(usesCodeTabs, false);
});

test('un langage inconnu est un avertissement, le code reste lisible', async () => {
  const { html, diag } = await render('```klingon\nqapla\n```');
  assert.ok(html.includes('qapla'));
  assert.equal(diag.warnings.length, 1);
});

test('title="Panier.ts" et {2} : titre au-dessus du bloc et ligne surlignée', async () => {
  const { html } = await render('```ts title="Panier.ts" {2}\nconst a = 1;\nconst b = 2;\n```');
  assert.match(html, /<figcaption class="code__title">Panier\.ts<\/figcaption>/);
  assert.match(html, /class="line highlighted"/);
});

test('des blocs consécutifs group="exemple" deviennent un groupe d’onglets lisible sans JS', async () => {
  const { html, usesCodeTabs } = await render('```ts group="exemple"\nlet a;\n```\n\n```java group="exemple"\nint a;\n```\n\nFin');
  assert.equal(usesCodeTabs, true);
  assert.match(html, /<div class="code-tabs" data-group="exemple">/);
  assert.match(html, /<p class="code-tabs__label" id="[^"]+">TypeScript<\/p>/);
  assert.match(html, /<p class="code-tabs__label" id="[^"]+">Java<\/p>/);
  assert.equal(html.match(/class="code-tabs"/g)?.length, 1);
});

test('mermaid devient un SVG accessible ; l’absence d’accTitle est signalée', async () => {
  const { html, diag } = await render('```mermaid\nclassDiagram\n  A <|-- B\n```');
  assert.match(html, /<figure class="diagram"><svg role="img" id="m0">/);
  assert.equal(diag.warnings.length, 1);
  assert.match(diag.warnings[0]?.message ?? '', /accTitle/);
});

test('une syntaxe mermaid invalide fait échouer le build en citant le fichier et la ligne', async () => {
  const { diag } = await render('Intro\n\n```mermaid\naccTitle: x\naccDescr: y\nINVALIDE\n```');
  assert.equal(diag.errors.length, 1);
  assert.equal(diag.errors[0]?.file, 'x.md');
  assert.equal(diag.errors[0]?.line, 3);
  assert.match(diag.errors[0]?.message ?? '', /Parse error/);
});

test('les commentaires HTML sont retirés (notes pour les rédacteur·rices)', async () => {
  const { html } = await render('<!-- note interne -->\n\nTexte');
  assert.equal(html, '<p>Texte</p>');
});

test('les encadrés avantages + limites consécutifs sont regroupés côte à côte', async () => {
  const { html } = await render('## Bilan\n\n:::avantages\n- a\n:::\n\n:::limites\n- b\n:::');
  assert.match(html, /<div class="pros-cons"><aside class="callout callout--avantages">[\s\S]*<\/aside><aside class="callout callout--limites">/);
});

test('coloration sobre : les tokens de même couleur sont fusionnés, la couleur par défaut n’ajoute pas de span', async () => {
  const { html } = await render('```ts\nconst total = prix * quantite;\n```');
  const line = /<span class="line">([\s\S]*?)<\/span><\/code>/.exec(html)?.[1] ?? '';
  const spans = line.match(/<span/g)?.length ?? 0;
  assert.ok(spans <= 3, `trop de spans (${spans}) : ${line}`);
  assert.ok(!/style=/i.test(html), 'aucun style en ligne : couleurs en classes, couleur par défaut héritée du <pre>');
});

test('numéros de ligne : chaque ligne, même vide, a son span (compteur CSS sans saut)', async () => {
  const { html } = await render('```ts\nconst a = 1;\n\n\nconst b = 2;\nconst c = 3;\n```');
  assert.equal(html.match(/<span class="line">/g)?.length, 5);
  assert.equal(html.match(/<span class="line"><\/span>/g)?.length, 2);
});

test('tokenClasses : un style de token du thème devient des classes, un style inconnu reste en ligne', async () => {
  const { tokenClasses } = await import('../src/markdown/highlight.ts');
  assert.deepEqual(tokenClasses('color:#DDF849;font-weight:bold'), ['tk', 'tb']);
  assert.deepEqual(tokenClasses('color:#FFFFFF;font-weight:bold'), ['tb']);
  assert.deepEqual(tokenClasses('color:#B7AFCB;font-style:italic'), ['tc', 'ti']);
  assert.equal(tokenClasses('color:#123456'), undefined);
});

test('images et liens en chemin absolu reçoivent le chemin de base du site', async () => {
  const renderer = createMarkdownRenderer({ highlighter, mermaid: fakeMermaid, resolveLink: () => undefined, url: (p) => `/goc${p}` });
  const { html } = await renderer.render('![Alt](/images/a.webp) [lien](/patterns/strategy/) [ext](https://a.b) [rel](img.png) [proto](//cdn.x/y)', { file: 'x.md', firstLine: 1 }, new Diagnostics());
  assert.ok(html.includes('src="/goc/images/a.webp"'), html);
  assert.ok(html.includes('href="/goc/patterns/strategy/"'), html);
  assert.ok(html.includes('href="https://a.b"') && html.includes('href="img.png"') && html.includes('href="//cdn.x/y"'), html);
});

import { html, unsafeRaw, type SafeHtml } from '../html.ts';
import type { RenderContext } from '../context.ts';
import type { Pattern } from '../../content/catalogue.ts';
import type { RenderedMarkdown } from '../../markdown/pipeline.ts';
import { FAMILIES, FAMILY_LABELS } from '../../content/schema.ts';
import { familyClass, formatDate, pad, SCOPE_LABELS, symbolChip } from '../components.ts';

/** Whitepaper PDF : toutes les fiches publiées en un seul document, généré au build. */
export const WHITE_PAPER = {
  path: 'gang-of-coda-whitepaper-design-patterns.pdf',
  /** Édition collector : le même contenu aux couleurs du mode Gang of Coda (Konami Code). */
  collectorPath: 'gang-of-coda-whitepaper-design-patterns-collector.pdf',
  title: 'Whitepaper : les design patterns',
} as const;

/** Ancre d'une fiche dans le whitepaper. */
export const articleId = (id: string) => `fiche-${id}`;

/**
 * Adapte le HTML d'une fiche pour qu'il cohabite avec les autres dans un seul document :
 *  - les id (titres, onglets de code) sont préfixés par la fiche, pour rester uniques ;
 *  - chaque lien passe par `resolveHref` (lien vers une autre fiche → ancre interne du PDF).
 * Les SVG Mermaid sont laissés tels quels : leurs id sont déjà propres à chaque fiche.
 */
export function adaptArticleHtml(source: string, prefix: string, resolveHref: (href: string) => string): string {
  const scope = (id: string) => `${prefix}--${id}`;
  return source
    .split(/(<svg\b[\s\S]*?<\/svg>)/)
    .map((part, i) => {
      if (i % 2 === 1) return part;
      return part
        .replace(/(\s(?:id|for))="([^"]+)"/g, (_, name: string, id: string) => `${name}="${scope(id)}"`)
        .replace(/(\saria-(?:labelledby|describedby|controls))="([^"]+)"/g, (_, name: string, ids: string) =>
          `${name}="${ids.split(/\s+/).map(scope).join(' ')}"`,
        )
        .replace(/\shref="([^"]+)"/g, (_, href: string) => ` href="${href.startsWith('#') ? `#${scope(href.slice(1))}` : resolveHref(href)}"`);
    })
    .join('');
}

/** "245 Ko", "1,2 Mo" : taille affichée à côté du lien de téléchargement (RGAA 6.1, format et poids). */
export function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / 1024 / 1024).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`;
}

const PRINT_CSS = `
@page { size: A4; margin: 16mm 15mm 18mm; }
@page :first { margin: 0; }
html { font-size: 11.5px; }
body { background: var(--white); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
a { color: var(--accent); }
.book-page { break-before: page; }
.cover {
  display: flex; flex-direction: column; justify-content: space-between; height: 297mm; padding: 26mm 22mm 20mm;
  background: var(--ink); color: var(--white);
}
.cover a { color: var(--white); }
.cover__kicker { font-family: var(--font-display); font-size: 1.2rem; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; color: var(--lime); }
.cover__logo { margin-top: 1rem; font-family: var(--font-display); font-size: 2rem; font-weight: 700; color: var(--on-dark-muted); }
.cover__logo b { color: var(--lime); }
.cover__title { margin-top: 2.5rem; font-family: var(--font-display); font-size: 5.6rem; line-height: .98; font-weight: 700; letter-spacing: -.045em; }
.cover__title mark { background: var(--lime); color: var(--ink); padding: 0 .12em; border-radius: 12px; }
.cover__lead { margin-top: 2rem; max-width: 34em; font-size: 1.5rem; line-height: 1.45; color: var(--on-dark-muted); }
.cover__tiles { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 3rem; padding: 0; list-style: none; }
.cover__tiles li { display: flex; flex-direction: column; justify-content: space-between; width: 64px; height: 64px; padding: 6px; border-radius: 9px; }
.cover__tiles .fam-behavioral { border-color: var(--on-dark-muted); }
.cover__num { font-family: var(--font-display); font-size: .75rem; color: var(--num); }
.cover__sym { font-family: var(--font-display); font-size: 1.7rem; line-height: 1; font-weight: 700; }
.cover__meta { display: flex; justify-content: space-between; gap: 2rem; font-size: 1.1rem; color: var(--on-dark-muted); }
.book-h1 { font-family: var(--font-display); font-size: 3rem; line-height: 1.05; font-weight: 700; letter-spacing: -.03em; margin-bottom: 1.75rem; }
.book-contents { padding: 0; list-style: none; }
.book-contents > li + li { margin-top: 1.5rem; }
.book-contents__family { display: flex; align-items: center; gap: 8px; padding-bottom: .5rem; border-bottom: 1px solid var(--ink); font-family: var(--font-display); font-size: 1.35rem; font-weight: 700; }
.book-contents__family .legend__swatch { width: 14px; height: 14px; border: 1px solid var(--ink); }
.book-contents ol { padding: 0; list-style: none; }
.book-contents ol li { display: flex; align-items: center; gap: 12px; padding: 7px 0; border-bottom: 1px solid var(--line); break-inside: avoid; }
.book-contents a { flex: 1; display: flex; align-items: baseline; gap: .6rem; color: var(--ink); text-decoration: none; }
.book-contents__name { font-weight: 700; font-size: 1.15rem; }
.book-contents__fr { color: var(--muted); }
.book-contents__intent { display: block; flex: 1; font-size: .95rem; color: var(--ink-2); }
.book-contents__upcoming { color: var(--muted); font-size: 1rem; }
.book-intro { max-width: 46em; font-size: 1.2rem; line-height: 1.65; color: var(--ink-2); }
.book-intro > * + * { margin-top: 1rem; }
.book-families { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 2rem; }
.book-family { padding: 16px; border-radius: 12px; }
.book-family__name { font-family: var(--font-display); font-size: 1.4rem; font-weight: 700; }
.book-family p { margin-top: .4rem; color: var(--sub); }
.article-hero { padding-bottom: 1.75rem; margin-bottom: 2rem; border-bottom: 1px solid var(--line); }
.article-hero .pattern-hero__id { gap: 1.25rem; }
.article-hero .big-symbol { width: 104px; height: 104px; }
.article-hero .big-symbol__sym { font-size: 2.8rem; }
.article-hero .pattern-title { font-size: 3.6rem; }
.article-hero .pattern-intent { margin-top: 1.25rem; font-size: 1.35rem; }
.article-meta { display: flex; flex-wrap: wrap; gap: .25rem 1.5rem; margin-top: 1rem; font-size: .95rem; color: var(--muted); }
.article-meta a { color: var(--muted); }
.prose { max-width: none; font-size: 1.15rem; }
.prose .section { margin-bottom: 2.25rem; }
.prose h2 { font-size: 2rem; break-after: avoid; }
.prose h3 { break-after: avoid; }
.section__number { break-after: avoid; }
.code, .diagram, .callout, .pros-cons, .code-tabs__label, .prose li { break-inside: avoid; }
.code-tabs__label { break-after: avoid; }
.code pre { white-space: pre-wrap; overflow: visible; font-size: .9rem; line-height: 1.6; padding: 16px 20px; }
.code .line.highlighted { width: calc(100% + 40px); margin-inline: -20px; padding-inline: 17px; }
.diagram { padding: 1.5rem; overflow: visible; }
.diagram svg { max-height: 120mm; width: auto; }
.related__item { min-height: 0; }
.back-to-contents { margin-top: 2rem; font-size: .95rem; }
`;

export interface WhitePaperOptions {
  /** Date de génération affichée en couverture (AAAA-MM-JJ). */
  date: string;
  /** Édition collector : styles du mode Gang of Coda (gang.css) et couverture coucher de soleil. */
  collector?: boolean;
}

/** Couleur du pied de page imprimé par Chromium (hors du document, donc hors CSS). */
export const footerColor = (collector?: boolean) => (collector ? '#CDBFE6' : '#5E5670');

/**
 * Impression de l'édition collector, par-dessus PRINT_CSS et gang.css. Le fond nuit est peint par la page
 * (marges comprises) grâce à @page ; le contenu garde les contrastes vérifiés du mode Gang.
 */
const COLLECTOR_CSS = `
@page { background: #1A0B33; }
html.gang body { background: #1A0B33; }
html.gang a { color: var(--lime); }
html.gang .cover {
  position: relative;
  background: linear-gradient(180deg, #1A0B33 0%, #2A0E52 45%, #4A1066 78%, #6B1A6E 100%);
  color: #FFFFFF;
}
html.gang .cover::after {
  content: ''; position: absolute; left: 0; right: 0; bottom: 16mm; height: 4mm;
  background: linear-gradient(90deg, var(--gang-pink), var(--gang-orange), var(--lime));
}
html.gang .cover__collector {
  display: inline-block; margin-top: 2rem; padding: 6px 16px; border-radius: 999px; transform: rotate(-3deg);
  background: var(--gang-pink); color: var(--gang-dark-text);
  font-family: var(--font-display); font-size: 1.3rem; font-weight: 700; letter-spacing: .14em; text-transform: uppercase;
}
html.gang .cover__title { font-style: italic; text-shadow: 6px 6px 0 var(--gang-pink); }
html.gang .cover__title mark { color: var(--gang-dark-text); text-shadow: none; box-shadow: 6px 6px 0 var(--gang-pink); }
html.gang .cover__lead, html.gang .cover__meta { color: #EEE6FB; }
html.gang .cover__meta { padding-bottom: 10mm; }
html.gang .cover a { color: #FFFFFF; }
html.gang .book-h1 { font-style: italic; text-shadow: 4px 4px 0 var(--gang-pink); }
html.gang .book-contents__family { border-color: var(--lime); }
html.gang .book-contents__name { color: #FFFFFF; }
html.gang .book-contents__family .legend__swatch { border-color: #FFFFFF; }
html.gang .article-hero { border-color: var(--line-2); }
html.gang .code pre { box-shadow: 0 0 0 1px var(--line-2); }
`;

/** Document HTML imprimé en PDF par Chromium. Il n'est pas publié tel quel sur le site. */
export function renderWhitePaper(ctx: RenderContext, bodies: Map<string, RenderedMarkdown>, options: WhitePaperOptions): string {
  const { catalogue, site } = ctx;
  const articles = catalogue.visible;
  const inBook = new Set(articles.map((p) => p.id));
  const families = FAMILIES.filter((f) => catalogue.all.some((p) => p.family === f));
  const upcoming = catalogue.all.filter((p) => !inBook.has(p.id));

  // Liens du site → ancres du PDF pour les fiches incluses, URL publique pour le reste.
  const siteBase = site.url ? (site.url.endsWith('/') ? site.url : `${site.url}/`) : undefined;
  const resolveHref = (href: string): string => {
    if (/^[a-z][a-z0-9+.-]*:/i.test(href) || !href.startsWith(ctx.basePath)) return href;
    const [path = '', hash] = href.slice(ctx.basePath.length).split('#');
    const target = articles.find((p) => p.path === path);
    if (target) return `#${hash ? `${articleId(target.id)}--${hash}` : articleId(target.id)}`;
    return siteBase ? new URL(path + (hash ? `#${hash}` : ''), siteBase).href : href;
  };
  const authorLinks = (p: Pattern): SafeHtml => {
    const authors = catalogue.authorsOf(p);
    return html`${authors.map((a, i) => html`${i > 0 ? (i === authors.length - 1 ? ' et ' : ', ') : ''}<a href="${resolveHref(ctx.url(`auteurs/#auteur-${a.id}`))}">${a.name}</a>`)}`;
  };

  const cover = html`<section class="cover" aria-labelledby="couverture">
  <div>
    <p class="cover__kicker">${site.school} · promo ${site.promo}</p>
    <p class="cover__logo" aria-hidden="true">GoC<b>_</b></p>
    <h1 class="cover__title" id="couverture">Whitepaper<br><mark>Design Patterns</mark></h1>
    ${options.collector ? html`<p class="cover__collector">Édition collector</p>` : ''}
    <p class="cover__lead">${site.description}</p>
    <ul class="cover__tiles" aria-label="Fiches de ce whitepaper">
      ${articles.map((p) => html`<li class="${familyClass(p.family)}"><span class="cover__num">${pad(p.number)}</span><span class="cover__sym">${p.symbol}</span><span class="sr-only">${p.name}</span></li>`)}
    </ul>
  </div>
  <div class="cover__meta">
    <p>${site.title} · ${articles.length} fiche${articles.length > 1 ? 's' : ''} sur ${catalogue.all.length}<br>Édition du ${formatDate(options.date)}</p>
    ${siteBase ? html`<p><a href="${siteBase}">${siteBase.replace(/^https?:\/\//, '').replace(/\/$/, '')}</a></p>` : ''}
  </div>
</section>`;

  const contents = html`<section class="book-page" aria-labelledby="sommaire">
  <h2 class="book-h1" id="sommaire">Sommaire</h2>
  <ol class="book-contents">
    <li><a href="#familles"><span class="book-contents__name">Comment lire ce whitepaper</span></a></li>
    ${families.map((f) => {
      const all = catalogue.all.filter((p) => p.family === f);
      return html`<li>
      <p class="book-contents__family"><span class="legend__swatch ${familyClass(f)}" aria-hidden="true"></span>${FAMILY_LABELS[f].name}</p>
      <ol>
        ${all.map((p) =>
          inBook.has(p.id)
            ? html`<li>${symbolChip(p)}<a href="#${articleId(p.id)}"><span class="book-contents__name">${p.name}</span><span class="book-contents__fr">${p.name_fr}</span><span class="book-contents__intent">${p.intent}</span></a></li>`
            : html`<li>${symbolChip(p)}<span class="book-contents__upcoming">${p.name} · ${p.name_fr} (fiche à venir)</span></li>`,
        )}
      </ol>
    </li>`;
    })}
  </ol>
</section>`;

  const intro = html`<section class="book-page" aria-labelledby="familles">
  <h2 class="book-h1" id="familles">Comment lire ce whitepaper</h2>
  <div class="book-intro">
    <p>Ce document rassemble les fiches du site <strong>${site.title}</strong>, écrites par les étudiantes et étudiants de ${site.school}. Chaque fiche suit le même plan : le problème, la solution, la structure en UML, le code dans plusieurs langages, quand l’utiliser, puis ses avantages et ses limites.</p>
    <p>Le sommaire, les liens entre fiches et la section « Patterns liés » sont cliquables : ils mènent directement à la fiche concernée dans ce PDF. Les signets du lecteur PDF reprennent le même plan.</p>
    ${upcoming.length > 0 ? html`<p>${upcoming.length} fiche${upcoming.length > 1 ? 's sont' : ' est'} encore en cours d’écriture et rejoindr${upcoming.length > 1 ? 'ont' : 'a'} une prochaine édition.</p>` : ''}
  </div>
  <div class="book-families">
    ${families.map((f) => html`<div class="book-family ${familyClass(f)}"><p class="book-family__name">${FAMILY_LABELS[f].letter} · ${FAMILY_LABELS[f].name}</p><p>${FAMILY_LABELS[f].question} ? ${catalogue.all.filter((p) => p.family === f).length} patterns.</p></div>`)}
  </div>
</section>`;

  const article = (p: Pattern) => {
    const fam = FAMILY_LABELS[p.family];
    const body = bodies.get(p.id);
    const authors = catalogue.authorsOf(p);
    const scopes = p.scope.map((s) => SCOPE_LABELS[s]).join(' et ');
    const aka = [p.aliases.length ? `aussi appelé ${p.aliases.join(', ')}` : '', `en français : ${p.name_fr}`].filter(Boolean).join(' · ');
    const online = siteBase ? new URL(p.path, siteBase).href : undefined;
    const related = p.related.length
      ? html`<section class="section" aria-labelledby="${articleId(p.id)}--patterns-lies">
        <h2 id="${articleId(p.id)}--patterns-lies">Patterns liés</h2>
        <ul class="related">
          ${p.related.map((r) => {
            const target = catalogue.get(r.id)!;
            const content = html`${symbolChip(target)}<span>${target.name}${r.relation ? html`<span class="related__relation"> · ${r.relation}</span>` : ''}${inBook.has(target.id) ? '' : html`<span class="upcoming-note"> (fiche à venir)</span>`}</span>`;
            return html`<li>${inBook.has(target.id) ? html`<a class="related__item" href="#${articleId(target.id)}">${content}</a>` : html`<span class="related__item is-upcoming">${content}</span>`}</li>`;
          })}
        </ul>
      </section>`
      : '';
    return html`<article class="book-page" id="${articleId(p.id)}" aria-labelledby="${articleId(p.id)}--titre">
  <header class="article-hero">
    <div class="pattern-hero__id">
      <div class="big-symbol ${familyClass(p.family)}" aria-hidden="true">
        <span class="big-symbol__top"><span class="big-symbol__num">${pad(p.number)}</span><span>${fam.letter}</span></span>
        <span class="big-symbol__sym">${p.symbol}</span>
      </div>
      <div>
        <p class="pill"><span class="pill__dot ${familyClass(p.family)}" aria-hidden="true"></span>${fam.name} · portée ${scopes}</p>
        <h2 class="pattern-title" id="${articleId(p.id)}--titre">${p.name}</h2>
        <p class="pattern-aka">${aka}</p>
      </div>
    </div>
    <p class="pattern-intent">${p.intent}</p>
    <p class="article-meta">
      ${authors.length ? html`<span>Rédigé par ${authorLinks(p)}</span>` : ''}
      <span>Mis à jour le ${formatDate(p.updated)}</span>
      ${online ? html`<span>En ligne : <a href="${online}">${online.replace(/^https?:\/\//, '')}</a></span>` : ''}
      ${p.source ? html`<span>Source : <a href="${p.source}">${new URL(p.source).hostname}</a></span>` : ''}
    </p>
  </header>
  <div class="prose">
    ${body ? unsafeRaw(adaptArticleHtml(body.html, articleId(p.id), resolveHref)) : ''}
    ${related}
    <p class="back-to-contents"><a href="#sommaire">↑ Retour au sommaire</a></p>
  </div>
</article>`;
  };

  const doc = html`<!doctype html>
<html lang="fr"${options.collector ? html` class="gang"` : ''}>
<head>
<meta charset="utf-8">
<title>${WHITE_PAPER.title}${options.collector ? ' (édition collector)' : ''} · ${site.title}</title>
<meta name="description" content="${site.description}">
<meta name="author" content="${site.title}, ${site.school}">
<link rel="stylesheet" href="${ctx.url(ctx.assets.css)}">
${options.collector ? html`<link rel="stylesheet" href="${ctx.url(ctx.assets.gangCss)}">` : ''}
<style>${unsafeRaw(PRINT_CSS)}${options.collector ? unsafeRaw(COLLECTOR_CSS) : ''}</style>
</head>
<body>
<main>
${cover}
${contents}
${intro}
${articles.map(article)}
</main>
</body>
</html>
`;
  return doc.value;
}

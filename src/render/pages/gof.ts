import { html, type SafeHtml } from '../html.ts';
import { layout } from '../layout.ts';
import type { RenderContext } from '../context.ts';
import { FAMILIES, FAMILY_LABELS, SCOPES, type Family, type Scope } from '../../content/schema.ts';
import { familyClass, pad, pill, SCOPE_LABELS, authorList } from '../components.ts';
import type { Pattern } from '../../content/catalogue.ts';

interface GridItem {
  key: string;
  family: Family;
  scope: Scope;
  symbol: string;
  name: string;
  nameFr: string;
  intent: string;
  number?: number;
  pattern?: Pattern;
}

const ROWS: Record<Scope, { label: string; hint: string }> = {
  class: { label: 'Classe', hint: 'Héritage, relations statiques' },
  object: { label: 'Objet', hint: 'Composition, relations dynamiques' },
};

function why(item: GridItem): string {
  return item.scope === 'class'
    ? 'Portée classe : la relation passe par l’héritage, elle est donc fixée à la compilation.'
    : 'Portée objet : la relation passe par la composition, elle peut donc changer pendant l’exécution.';
}

/** Grille GoF portée × intention, déduite de family et scope (GOC-26). Fonctionne sans JavaScript. */
export function renderGof(ctx: RenderContext): string {
  const { catalogue } = ctx;
  const items: GridItem[] = [];
  for (const p of catalogue.all) {
    for (const scope of p.scope) {
      const multi = p.scope.length > 1;
      items.push({
        key: multi && scope === 'class' ? `${p.id}-classe` : p.id,
        family: p.family,
        scope,
        symbol: p.symbol,
        name: multi ? `${p.name} (${SCOPE_LABELS[scope]})` : p.name,
        nameFr: p.name_fr,
        intent: p.intent,
        number: p.number,
        pattern: p,
      });
    }
  }
  const featuredKey = (ctx.site.featured && catalogue.get(ctx.site.featured.id)?.id) ?? items[0]?.key;

  const element = (item: GridItem): SafeHtml => html`<li><a class="element ${familyClass(item.family)}" href="#detail-${item.key}">
      <span class="element__num" aria-hidden="true">${item.number ? pad(item.number) : '—'}</span>
      <span class="element__symbol" aria-hidden="true">${item.symbol}</span>
      <span class="element__name">${item.name}</span>
    </a></li>`;

  const families = FAMILIES;
  const table = html`<table class="gof-table">
    <caption class="sr-only">Classification du Gang of Four : l’intention en colonnes, la portée en lignes. Chaque lien affiche le détail du pattern.</caption>
    <thead>
      <tr>
        <td></td>
        ${families.map((f) => html`<th scope="col"><span class="gof-head"><span class="legend__swatch ${familyClass(f)}" aria-hidden="true"></span>${FAMILY_LABELS[f].name}</span><span class="gof-head__desc">${FAMILY_LABELS[f].question}</span></th>`)}
      </tr>
    </thead>
    <tbody>
      ${SCOPES.map(
        (scope) => html`<tr>
        <th scope="row"><span class="gof-row__kicker">Portée</span><span class="gof-row__label">${ROWS[scope].label}</span><span class="gof-row__hint">${ROWS[scope].hint}</span></th>
        ${families.map((f) => {
          const cell = items.filter((i) => i.scope === scope && i.family === f);
          return html`<td>${cell.length ? html`<ul class="gof-cell">${cell.map(element)}</ul>` : ''}</td>`;
        })}
      </tr>`,
      )}
    </tbody>
  </table>`;

  const detail = (item: GridItem): SafeHtml => {
    const p = item.pattern;
    const href = p ? ctx.patternHref(p) : undefined;
    const authors = p ? catalogue.authorsOf(p) : [];
    return html`<section class="detail${item.key === featuredKey ? ' detail--default' : ''}" id="detail-${item.key}" tabindex="-1" aria-labelledby="detail-${item.key}-titre">
      <div class="detail__head">
        <span class="detail__symbol ${familyClass(item.family)}" aria-hidden="true">${item.symbol}</span>
        <div>
          <h2 class="detail__title" id="detail-${item.key}-titre">${item.name}</h2>
          <p class="detail__fr">en français : ${item.nameFr}</p>
        </div>
      </div>
      <ul class="chips" aria-label="Classement">
        <li>${FAMILY_LABELS[item.family].name}</li>
        <li>Portée : ${SCOPE_LABELS[item.scope]}</li>
      </ul>
      <div>
        <h3 class="detail__label">Intention</h3>
        <p class="detail__intent">${item.intent}</p>
      </div>
      <div>
        <h3 class="detail__label">Pourquoi cette case</h3>
        <p class="detail__why">${why(item)}</p>
      </div>
      ${authors.length > 0
        ? html`<p class="detail__author">Fiche rédigée par ${authorList(ctx, authors)}</p>`
        : ''}
      ${href ? html`<a class="button" href="${href}">Lire la fiche ${p!.name}<span aria-hidden="true">→</span></a>` : html`<p class="meta">Fiche à venir.</p>`}
    </section>`;
  };

  const main = html`<div class="container container--wide page">
  <div class="intro">
    ${pill('Design Patterns, 1994 · chapitre 1')}
    <h1 class="display display--md">La grille originale du <mark class="highlight">Gang of Four</mark></h1>
    <p class="lead">Avant d’être un catalogue, les patterns sont une classification sur deux axes. En colonnes, <strong>l’intention</strong> : créer, structurer, faire collaborer. En lignes, <strong>la portée</strong> : le pattern agit-il sur des classes, figées par l’héritage, ou sur des objets, assemblés à l’exécution ? Choisissez un élément pour afficher son détail.</p>
  </div>
  <div class="gof">
    <div class="gof__table" role="region" aria-label="Grille portée × intention" tabindex="0">
      ${table}
      <ul class="legend legend--small" aria-label="Légende">
        <li><span class="legend__swatch fam-structural" aria-hidden="true"></span>Adaptateur existe en version classe et objet</li>
      </ul>
    </div>
    <div class="gof__details">
      ${items.map(detail)}
    </div>
  </div>
  <p class="credit">Classification issue de <cite>Design Patterns</cite> (Gamma, Helm, Johnson, Vlissides).</p>
</div>`;

  return layout(ctx, {
    title: 'Grille GoF : portée × intention',
    description: 'La classification originale des design patterns du Gang of Four : intention (création, structure, comportement) et portée (classe, objet).',
    path: 'grille-gof/',
    current: 'grille',
    main,
  });
}

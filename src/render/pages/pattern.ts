import { html, unsafeRaw, type SafeHtml } from '../html.ts';
import { layout } from '../layout.ts';
import type { RenderContext } from '../context.ts';
import type { Pattern } from '../../content/catalogue.ts';
import type { RenderedMarkdown, TocEntry } from '../../markdown/pipeline.ts';
import { FAMILY_LABELS } from '../../content/schema.ts';
import { avatar, familyClass, formatDate, pad, symbolChip, SCOPE_LABELS, authorList, schoolName } from '../components.ts';

function intentHtml(p: Pattern): SafeHtml {
  if (!p.intent_highlight) return html`${p.intent}`;
  const [before, ...after] = p.intent.split(p.intent_highlight);
  return html`${before ?? ''}<mark class="highlight">${p.intent_highlight}</mark>${after.join(p.intent_highlight)}`;
}

/** Fiche pattern, fidèle à la maquette « 3 · Fiche Strategy » (GOC-10, 11, 13, 14). */
export function renderPattern(ctx: RenderContext, p: Pattern, body: RenderedMarkdown): string {
  const { catalogue } = ctx;
  const fam = FAMILY_LABELS[p.family];
  const authors = catalogue.authorsOf(p);
  const { prev, next } = catalogue.neighbours(p.id);
  const scopes = p.scope.map((s) => SCOPE_LABELS[s]).join(' et ');

  const toc: TocEntry[] = [...body.toc];
  const relatedId = 'patterns-lies';
  if (p.related.length > 0) toc.push({ id: relatedId, title: 'Patterns liés', number: pad(toc.length + 1) });

  const aka = [
    p.aliases.length ? `aussi appelé ${p.aliases.join(', ')}` : '',
    `en français : ${p.name_fr}`,
  ].filter(Boolean).join(' · ');

  const related = p.related.length
    ? html`<section class="section" aria-labelledby="${relatedId}" data-pagefind-ignore>
      <p class="section__number" aria-hidden="true">${pad(toc.length)}</p>
      <h2 id="${relatedId}">Patterns liés</h2>
      <ul class="related">
        ${p.related.map((r) => {
          const target = catalogue.get(r.id)!;
          const href = ctx.patternHref(target);
          const content = html`${symbolChip(target)}<span>${target.name}${r.relation ? html`<span class="related__relation"> · ${r.relation}</span>` : ''}${href ? '' : html`<span class="upcoming-note"> (fiche à venir)</span>`}</span>`;
          return html`<li>${href ? html`<a class="related__item" href="${href}">${content}</a>` : html`<span class="related__item is-upcoming">${content}</span>`}</li>`;
        })}
      </ul>
    </section>`
    : '';

  const neighbours = prev || next
    ? html`<nav class="neighbours" aria-label="Patterns voisins">
      ${prev ? html`<a class="neighbours__prev" href="${ctx.patternHref(prev)!}" rel="prev"><span class="neighbours__dir">← Précédent</span><span class="neighbours__name">${prev.name}</span></a>` : html`<span></span>`}
      ${next ? html`<a class="neighbours__next" href="${ctx.patternHref(next)!}" rel="next"><span class="neighbours__dir">Suivant →</span><span class="neighbours__name">${next.name}</span></a>` : ''}
    </nav>`
    : '';

  const main = html`<div data-pagefind-body>
  <div class="pattern-hero">
    <div class="container">
      <nav class="breadcrumb" aria-label="Fil d’Ariane" data-pagefind-ignore>
        <ol>
          <li><a href="${ctx.url()}">Patterns</a></li>
          <li><a href="${ctx.url('grille-gof/')}">${fam.name}</a></li>
          <li><a href="${ctx.url(p.path)}" aria-current="page">${p.name}</a></li>
        </ol>
      </nav>
      <div class="pattern-hero__grid">
        <div class="pattern-hero__id">
          <div class="big-symbol ${familyClass(p.family)}" aria-hidden="true">
            <span class="big-symbol__top"><span class="big-symbol__num">${pad(p.number)}</span><span>${fam.letter}</span></span>
            <span class="big-symbol__sym" data-pagefind-meta="symbol">${p.symbol}</span>
          </div>
          <div>
            <p class="pill"><span class="pill__dot ${familyClass(p.family)}" aria-hidden="true"></span>${fam.name} · portée ${scopes}</p>
            <h1 class="pattern-title" data-pagefind-meta="title">${p.name}</h1>
            <p class="pattern-aka">${aka}</p>
          </div>
        </div>
        <p class="pattern-intent" data-pagefind-meta="intent">${intentHtml(p)}</p>
      </div>
      <div class="byline" data-pagefind-ignore>
        ${authors.length > 0
          ? html`<div class="byline__authors">${authors.map(avatar)}<div><p class="byline__label">Rédigé par</p><p class="byline__names">${authorList(ctx, authors)}</p></div></div>`
          : ''}
        ${authors.length > 0 ? html`<p>${[...new Set(authors.map((a) => `${a.track}, promo ${a.promo}`))].join(' · ')}</p>` : ''}
        <p>Mis à jour le <time datetime="${p.updated}">${formatDate(p.updated)}</time></p>
      </div>
    </div>
  </div>

  <div class="container pattern-layout">
    ${toc.length > 0
      ? html`<nav class="toc" aria-labelledby="sommaire" data-pagefind-ignore>
      <h2 class="toc__title" id="sommaire">Sur cette page</h2>
      <ol>
        ${toc.map((t) => html`<li><a href="#${t.id}"><span class="toc__num" aria-hidden="true">${t.number}</span>${t.title}</a></li>`)}
      </ol>
    </nav>`
      : ''}
    <article class="prose" aria-labelledby="titre-fiche">
      <h2 class="sr-only" id="titre-fiche">Fiche ${p.name}</h2>
      ${unsafeRaw(body.html)}
      ${related}
      <div data-pagefind-ignore>${neighbours}</div>
    </article>
  </div>
</div>`;

  const footer = html`<p>Fiche rédigée par ${authors.length ? authorList(ctx, authors) : 'la promo'} · ${schoolName(ctx)}</p>`;

  const banner = p.status === 'draft'
    ? html`<p class="draft-banner" role="note">Brouillon : cette fiche n’est visible qu’en développement et ne sera pas publiée.</p>`
    : undefined;

  return layout(ctx, {
    title: `${p.name} (${p.name_fr})`,
    description: p.intent,
    path: p.path,
    main,
    footer,
    banner,
    scripts: [ctx.assets.scripts['code-tools'], ...(body.usesCodeTabs ? [ctx.assets.scripts['code-tabs']] : [])],
  });
}

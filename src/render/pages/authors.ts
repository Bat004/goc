import { html, type SafeHtml } from '../html.ts';
import { layout } from '../layout.ts';
import type { RenderContext } from '../context.ts';
import type { Author } from '../../content/authors.ts';
import { familyClass, pill, schoolName } from '../components.ts';

const silhouette = html`<svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true" focusable="false"><circle cx="22" cy="16" r="8"/><path d="M7 39c2-8 8-12 15-12s13 4 15 12"/></svg>`;

/** Logos des réseaux (pleins, en currentColor) ; lien générique pour les autres. */
const LOGOS: Record<string, SafeHtml> = {
  github: html`<path fill="currentColor" d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>`,
  linkedin: html`<path fill="currentColor" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.937 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.064 2.064 0 1 1 0-4.128 2.064 2.064 0 0 1 0 4.128zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>`,
};
const genericLink = html`<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>`;

function socialLink(label: string, url: string, author: string): SafeHtml {
  const logo = LOGOS[label.toLowerCase()] ?? genericLink;
  return html`<a class="social" href="${url}"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${logo}</svg><span class="sr-only">${label} de ${author}</span></a>`;
}

function portrait(ctx: RenderContext, a: Author): SafeHtml {
  const img = ctx.photos.get(a.id);
  if (!img) return html`<div class="portrait portrait--empty" aria-hidden="true">${silhouette}</div>`;
  const srcset = (list: { path: string; width: number }[]) => list.map((i) => `${ctx.url(i.path)} ${i.width}w`).join(', ');
  const sizes = '(min-width: 1000px) 240px, (min-width: 520px) 45vw, 90vw';
  return html`<picture class="portrait">
      <source type="image/avif" srcset="${srcset(img.avif)}" sizes="${sizes}">
      <source type="image/webp" srcset="${srcset(img.webp)}" sizes="${sizes}">
      <img src="${ctx.url(img.webp[0]!.path)}" alt="Portrait de ${a.name}" width="${img.width}" height="${img.height}" loading="lazy" decoding="async">
    </picture>`;
}

/** Page « À propos : les auteurs » (GOC-28). */
export function renderAuthors(ctx: RenderContext): string {
  const { catalogue, site } = ctx;
  const authors = [...catalogue.authors].sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }));
  const published = catalogue.visible.length;

  const card = (a: Author) => {
    const fiches = catalogue.patternsBy(a.id);
    return html`<li class="author" id="auteur-${a.id}">
      ${portrait(ctx, a)}
      <div>
        <h3 class="author__name">${a.name}</h3>
        <p class="author__track">${a.track} · promo ${a.promo}</p>
      </div>
      ${fiches.length
        ? html`<ul class="badges" aria-label="Fiches de ${a.name}">${fiches.map(
            (p) => html`<li><a class="badge" href="${ctx.patternHref(p)!}"><span class="badge__symbol ${familyClass(p.family)}" aria-hidden="true">${p.symbol}</span>${p.name}</a></li>`,
          )}</ul>`
        : html`<p class="meta">Fiche en cours de rédaction</p>`}
      ${a.links.length ? html`<ul class="author__links" aria-label="Profils de ${a.name}">${a.links.map((l) => html`<li>${socialLink(l.label, l.url, a.name)}</li>`)}</ul>` : ''}
    </li>`;
  };

  const main = html`<div class="container page">
  <section class="about-hero" aria-labelledby="titre-auteurs">
    <div class="about-hero__text">
      ${pill(`À propos · Promo ${site.promo}`)}
      <h1 id="titre-auteurs" class="display display--lg">Gang of Four, 1994.<br><mark class="highlight">Gang of Coda</mark>, ${site.promo}.</h1>
    </div>
    <div class="about-hero__side">
      <p class="lead">Les fiches de ce site ont été écrites, codées et relues par les étudiantes et étudiants de la promo ${site.promo} de ${schoolName(ctx)}. Une façon d’apprendre les patterns en les expliquant aux autres.</p>
      <dl class="stats">
        <div class="stat stat--dark"><dt>fiches publiées</dt><dd>${published}</dd></div>
        <div class="stat"><dt>auteurs et autrices</dt><dd>${authors.length}</dd></div>
      </dl>
    </div>
  </section>

  <section aria-labelledby="t-auteurs">
    <div class="section-head">
      <h2 id="t-auteurs" class="h2">Les auteurs et autrices</h2>
      <p class="meta">Par ordre alphabétique · chaque badge renvoie à une fiche</p>
    </div>
    <ul class="authors">
      ${authors.map(card)}
    </ul>
  </section>

  <div class="cards cards--spaced">
    ${site.mentors.length
      ? html`<section class="card card--soft" aria-labelledby="encadrement">
      <p class="eyebrow" id="encadrement">Encadrement pédagogique</p>
      ${site.mentors.map((m) => html`<h2 class="card__title">${m.name}</h2><p>${m.role}</p>`)}
    </section>`
      : ''}
    <section class="card card--outline" aria-labelledby="merci">
      <p class="eyebrow">Merci</p>
      <h2 id="merci" class="card__title">À ceux qui ont ouvert la voie</h2>
      <p>Erich Gamma, Richard Helm, Ralph Johnson et John Vlissides pour <cite>Design Patterns</cite> (1994), et Alexander Shvets pour <a href="https://refactoring.guru/fr/design-patterns">refactoring.guru</a>, qui a inspiré la forme de ces fiches.</p>
    </section>
  </div>

  ${site.repository
    ? html`<section class="cta" aria-labelledby="contribuer">
    <div>
      <h2 id="contribuer" class="card__title">Une fiche à corriger ou enrichir ?</h2>
      <p>Les prochaines promos reprennent le flambeau : chaque fiche peut être améliorée.</p>
    </div>
    <a class="button button--lime" href="${site.repository}/blob/main/CONTRIBUTING.md">Proposer une contribution<span aria-hidden="true">→</span></a>
  </section>`
    : ''}
</div>`;

  return layout(ctx, {
    title: 'À propos : les auteurs et autrices',
    description: `Les étudiantes et étudiants de la promo ${site.promo} de ${site.school} qui ont écrit les fiches.`,
    path: 'auteurs/',
    current: 'auteurs',
    main,
  });
}

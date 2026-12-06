import { html, attr, type SafeHtml } from './html.ts';
import type { RenderContext } from './context.ts';
import { SOCIAL_IMAGE } from '../config.ts';
import { schoolName } from './components.ts';

export type Section = 'tableau' | 'grille' | 'auteurs' | 'recherche';

export interface PageOptions {
  /** Titre propre à la page ; le nom du site est ajouté après. */
  title: string;
  description: string;
  path: string;
  current?: Section | undefined;
  main: SafeHtml;
  /** Contenu supplémentaire du pied de page. */
  footer?: SafeHtml | undefined;
  scripts?: string[];
  /** Masque le champ de recherche du header (la page de recherche a le sien). */
  hideHeaderSearch?: boolean;
  /** Bandeau au-dessus du header (ex. brouillon en dev). */
  banner?: SafeHtml | undefined;
}

const NAV: { id: Section; label: string; path: string }[] = [
  { id: 'tableau', label: 'Tableau', path: '' },
  { id: 'grille', label: 'Grille GoF', path: 'grille-gof/' },
  { id: 'auteurs', label: 'Auteurs', path: 'auteurs/' },
];

/**
 * Badge EcoIndex statique (pas de script tiers ni d'appel d'API à chaque visite, contrairement au badge officiel).
 * La note est celle de site.yaml ; la CI mesure l'accueil avec GreenIT-Analysis (rapport greenit-report).
 */
function ecoindexBadge(ctx: RenderContext): SafeHtml | string {
  const eco = ctx.site.ecoindex;
  if (!eco) return '';
  // ecoindex.fr redirige vers la dernière mesure de l'URL donnée.
  const href = eco.url ?? (ctx.site.url ? `https://bff.ecoindex.fr/redirect/?url=${encodeURIComponent(ctx.site.url)}` : undefined);
  if (!href) return '';
  const grade = eco.grade;
  return html`<a class="ecoindex" href="${href}"><span class="ecoindex__label">EcoIndex</span><span class="ecoindex__grade ecoindex__grade--${grade ? grade.toLowerCase() : 'none'}">${grade ?? 'Voir'}</span><span class="sr-only">${grade ? `, note ${grade} : voir` : ' : voir'} le détail de la mesure sur ecoindex.fr</span></a>`;
}

/** Open Graph et Twitter : aperçu riche quand une page est partagée. Nécessite l'URL publique (site.yaml). */
function socialMeta(ctx: RenderContext, page: PageOptions, fullTitle: string): SafeHtml | string {
  const base = ctx.site.url;
  if (!base) return '';
  const absolute = (path: string) => new URL(path, base.endsWith('/') ? base : `${base}/`).href;
  const pageUrl = absolute(page.path);
  return html`<link rel="canonical" href="${pageUrl}">
<meta property="og:type" content="${page.path.startsWith('patterns/') ? 'article' : 'website'}">
<meta property="og:site_name" content="${ctx.site.title}">
<meta property="og:locale" content="fr_FR">
<meta property="og:title" content="${fullTitle}">
<meta property="og:description" content="${page.description}">
<meta property="og:url" content="${pageUrl}">
<meta property="og:image" content="${absolute(SOCIAL_IMAGE.path)}">
<meta property="og:image:width" content="${SOCIAL_IMAGE.width}">
<meta property="og:image:height" content="${SOCIAL_IMAGE.height}">
<meta property="og:image:alt" content="${SOCIAL_IMAGE.alt}">
<meta name="twitter:card" content="summary_large_image">`;
}

/**
 * Lien de téléchargement du whitepaper, avec format et poids (RGAA 6.1). Le lien de l'édition collector
 * est masqué hors du mode Gang of Coda ; gang.css inverse les deux (aucun JavaScript nécessaire).
 */
export function whitePaperLink(ctx: RenderContext, className?: string, label = 'Whitepaper'): SafeHtml | string {
  const wp = ctx.whitePaper;
  if (!wp) return '';
  const link = (edition: string, path: string, text: string, size: string) =>
    html`<a class="${[className, `whitepaper-link--${edition}`].filter(Boolean).join(' ')}" href="${ctx.url(path)}" type="application/pdf" download>${text} <span class="nowrap">(PDF, ${size})</span></a>`;
  return html`${link('standard', wp.path, label, wp.size)}${wp.collector ? link('collector', wp.collector.path, `${label} (édition collector)`, wp.collector.size) : ''}`;
}

const searchIcon = html`<svg class="icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`;

export function layout(ctx: RenderContext, page: PageOptions): string {
  const { site } = ctx;
  const fullTitle = page.title === site.title ? site.title : `${page.title} · ${site.title}`;
  const doc = html`<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${fullTitle}</title>
<meta name="description" content="${page.description}">
<meta name="color-scheme" content="light">
${socialMeta(ctx, page, fullTitle)}
<link rel="icon" href="${ctx.url('favicon.svg')}" type="image/svg+xml">
${ctx.assets.fonts.map((f) => html`<link rel="preload" href="${ctx.url(f)}" as="font" type="font/woff2" crossorigin>`)}
<link rel="stylesheet" href="${ctx.url(ctx.assets.css)}">
<link rel="stylesheet" href="${ctx.url(ctx.assets.gangCss)}" id="gang-css" disabled>
<script type="module" src="${ctx.url(ctx.assets.scripts.konami)}"></script>
${(page.scripts ?? []).map((s) => html`<script type="module" src="${ctx.url(s)}"></script>`)}
</head>
<body>
<nav class="skip-links" aria-label="Accès rapide">
  <a href="#contenu">Aller au contenu</a>
  ${page.hideHeaderSearch ? '' : html`<a href="#recherche">Aller à la recherche</a>`}
</nav>
${page.banner ?? ''}
<header class="site-header">
  <div class="container site-header__inner">
    <a class="logo" href="${ctx.url()}"><span class="logo__mark" aria-hidden="true">GoC<span class="logo__accent">_</span></span><span class="logo__name">${site.title}</span><span class="sr-only">, accueil</span></a>
    <nav class="views" aria-label="Vues du catalogue">
      <ul>
        ${NAV.map((item) => html`<li><a href="${ctx.url(item.path)}"${attr('aria-current', page.current === item.id && 'page')}>${item.label}</a></li>`)}
      </ul>
    </nav>
    ${page.hideHeaderSearch
      ? ''
      : html`<form class="search-form" role="search" action="${ctx.url('recherche/')}" method="get">
      <label class="sr-only" for="recherche">Rechercher un pattern</label>
      <input id="recherche" name="q" type="search" placeholder="Observateur, Proxy, Builder…" autocomplete="off" enterkeyhint="search">
      <button type="submit">${searchIcon}<span class="sr-only">Lancer la recherche</span></button>
    </form>`}
  </div>
</header>
<main id="contenu" tabindex="-1">
${page.main}
</main>
<footer class="site-footer">
  <div class="container site-footer__inner">
    ${page.footer ?? html`<p>${schoolName(ctx)} - ${String(new Date().getFullYear())}</p>`}
    ${ecoindexBadge(ctx)}
    <p>Licence <a rel="license" href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr">CC BY-SA 4.0</a></p>
  </div>
</footer>
${ctx.mode === 'development' ? html`<script type="module" src="/__goc/live-reload.js"></script>` : ''}
</body>
</html>
`;
  return doc.value;
}

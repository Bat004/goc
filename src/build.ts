import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { loadConfig, urlFor, type BuildConfig } from './config.ts';
import { Diagnostics, formatDiagnostic } from './errors.ts';
import { loadAuthors } from './content/authors.ts';
import { buildCatalogue } from './content/catalogue.ts';
import { loadPatterns } from './content/load-patterns.ts';
import { checkSiteReferences, loadSite } from './content/site.ts';
import { createCodeHighlighter, type CodeHighlighter } from './markdown/highlight.ts';
import { createMermaidRenderer, type DiagramRenderer } from './markdown/mermaid.ts';
import { createMarkdownRenderer, type RenderedMarkdown } from './markdown/pipeline.ts';
import { optimizePhoto, type ResponsiveImage } from './images.ts';
import { minifyCss, minifyHtml, minifyJs } from './minify.ts';
import { CODE_CSS } from './markdown/highlight.ts';
import type { Assets, RenderContext } from './render/context.ts';
import { renderHome } from './render/pages/home.ts';
import { renderGof } from './render/pages/gof.ts';
import { renderPattern } from './render/pages/pattern.ts';
import { renderAuthors } from './render/pages/authors.ts';
import { renderNotFound, renderSearch } from './render/pages/misc.ts';
import { footerColor, formatSize, renderWhitePaper, WHITE_PAPER } from './render/pages/white-paper.ts';
import { createPdfRenderer, type PdfRenderer } from './pdf.ts';

const run = promisify(execFile);

/** Services coûteux à créer, réutilisés d'un build à l'autre par le serveur de dev. */
export interface BuildServices {
  highlighter: CodeHighlighter;
  mermaid: DiagramRenderer;
  pdf: PdfRenderer;
}

export interface BuildResult {
  ok: boolean;
  diag: Diagnostics;
  pages: number;
  durationMs: number;
}

export async function createServices(config: BuildConfig): Promise<BuildServices> {
  const fontCss = join(config.cacheDir, 'mermaid-fonts.css');
  await mkdir(config.cacheDir, { recursive: true });
  await writeFile(
    fontCss,
    ['space-grotesk-latin', 'dm-sans-latin']
      .map((f, i) => `@font-face{font-family:'${i === 0 ? 'Space Grotesk' : 'DM Sans'}';font-weight:300 700;src:url('${join(config.publicDir, 'fonts', `${f}.woff2`)}') format('woff2')}`)
      .join('\n'),
  );
  return {
    highlighter: await createCodeHighlighter(),
    mermaid: createMermaidRenderer({ cacheDir: config.cacheDir, fontCss }),
    pdf: createPdfRenderer(),
  };
}

const hash = (content: string | Buffer) => createHash('sha256').update(content).digest('hex').slice(0, 10);

async function writeAsset(outDir: string, name: string, ext: string, content: string): Promise<string> {
  const path = `assets/${name}.${hash(content)}.${ext}`;
  await writeFile(join(outDir, path), content);
  return path;
}

/**
 * Une seule feuille de styles, externe et minifiée : site.css, puis les couleurs de code (thème Shiki)
 * et les règles des diagrammes Mermaid, sorties des pages (aucun style en ligne dans le HTML).
 */
async function buildAssets(config: BuildConfig, diagramCss: Iterable<string>): Promise<Assets> {
  await mkdir(join(config.outDir, 'assets'), { recursive: true });
  const css = minifyCss([await readFile(join(config.rootDir, 'src/styles/site.css'), 'utf8'), CODE_CSS, ...new Set(diagramCss)].join('\n'));

  // Scripts navigateur compilés par TypeScript 7 (tsc natif), sans bundler.
  const tsc = join(config.rootDir, 'node_modules/.bin/tsc');
  await run(tsc, ['-p', join(config.rootDir, 'tsconfig.client.json')], { cwd: config.rootDir });
  const compiled = join(config.cacheDir, 'client');
  const script = async (name: keyof Assets['scripts']) =>
    writeAsset(config.outDir, name, 'js', minifyJs(await readFile(join(compiled, `${name}.js`), 'utf8')));

  // Mode Gang of Coda (Konami Code) : feuille à part, téléchargée seulement à l'activation.
  const gangCss = minifyCss(await readFile(join(config.rootDir, 'src/styles/gang.css'), 'utf8'));

  return {
    css: await writeAsset(config.outDir, 'site', 'css', css),
    gangCss: await writeAsset(config.outDir, 'gang', 'css', gangCss),
    fonts: ['fonts/space-grotesk-latin.woff2', 'fonts/dm-sans-latin.woff2'],
    scripts: {
      'code-tabs': await script('code-tabs'),
      'code-tools': await script('code-tools'),
      'family-filter': await script('family-filter'),
      konami: await script('konami'),
      search: await script('search'),
    },
  };
}

async function writePage(outDir: string, path: string, content: string): Promise<void> {
  const file = path.endsWith('.html') ? join(outDir, path) : join(outDir, path, 'index.html');
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, minifyHtml(content));
}

async function indexSearch(config: BuildConfig, diag: Diagnostics): Promise<void> {
  const pagefind = await import('pagefind');
  const { index, errors } = await pagefind.createIndex({ forceLanguage: 'fr' });
  if (!index) {
    diag.error(`index de recherche : ${errors.join(', ')}`);
    return;
  }
  const added = await index.addDirectory({ path: config.outDir });
  if (added.errors.length) diag.error(`index de recherche : ${added.errors.join(', ')}`);
  await index.writeFiles({ outputPath: join(config.outDir, 'pagefind') });
  await pagefind.close();
}

/** Construit le site complet dans config.outDir. N'écrit rien si le contenu contient des erreurs. */
export async function build(config: BuildConfig, services?: BuildServices): Promise<BuildResult> {
  const started = performance.now();
  const diag = new Diagnostics();
  const own = services ?? (await createServices(config));
  const { contentDir } = config;

  try {
    // 1. Contenu : lecture et validation de tout, avant d'écrire quoi que ce soit.
    const siteFile = join(contentDir, 'site.yaml');
    const [site, authors, sources] = await Promise.all([
      loadSite(siteFile, diag),
      loadAuthors(join(contentDir, 'authors.yaml'), diag),
      loadPatterns(join(contentDir, 'patterns'), diag),
    ]);
    const catalogue = buildCatalogue(sources, authors, config.mode, diag);
    if (site) checkSiteReferences(site, catalogue, siteFile, diag);

    const url = (path = '') => urlFor(config.basePath, path);
    const patternHref = (p: { visible: boolean; path: string }) => (p.visible ? url(p.path) : undefined);

    // 2. Markdown → HTML (coloration et diagrammes au build).
    const markdown = createMarkdownRenderer({
      highlighter: own.highlighter,
      mermaid: own.mermaid,
      url,
      resolveLink: (target) => {
        const p = catalogue.findByName(target);
        if (!p) return undefined;
        const href = patternHref(p);
        return href ? { href, label: p.name } : { label: p.name, unpublished: true };
      },
    });
    const bodies = new Map<string, RenderedMarkdown>();
    await Promise.all(
      catalogue.visible.map(async (p) => {
        bodies.set(p.id, await markdown.render(p.body, { file: p.file, firstLine: p.bodyStartLine }, diag));
      }),
    );

    if (diag.hasErrors || !site) return { ok: false, diag, pages: 0, durationMs: performance.now() - started };

    // 3. Sortie : on repart d'un dossier propre.
    await rm(config.outDir, { recursive: true, force: true });
    await mkdir(config.outDir, { recursive: true });
    await cp(config.publicDir, config.outDir, { recursive: true });
    const assets = await buildAssets(config, catalogue.visible.flatMap((p) => bodies.get(p.id)?.css ?? []));

    const photos = new Map<string, ResponsiveImage>();
    await Promise.all(
      authors
        .filter((a) => a.photo)
        .map(async (a) => {
          const img = await optimizePhoto(join(contentDir, 'authors', 'photos', a.photo!), config.outDir, a.id, diag);
          if (img) photos.set(a.id, img);
        }),
    );

    const base: RenderContext = { site: site.config, catalogue, basePath: config.basePath, mode: config.mode, assets, photos, url, patternHref };

    // 4. Whitepaper PDF : toutes les fiches du build, avec sommaire et liens internes.
    //    Deux éditions : la standard, et la collector aux couleurs du mode Gang of Coda (Konami Code).
    const date = new Date().toISOString().slice(0, 10);
    const printWhitePaper = async (collector: boolean, path: string) => {
      const pdf = await own.pdf.render({
        root: config.outDir,
        basePath: config.basePath,
        html: renderWhitePaper(base, bodies, { date, collector }),
        footer: `${site.config.title} · ${WHITE_PAPER.title}${collector ? ' · édition collector' : ''}`,
        footerColor: footerColor(collector),
      });
      await writeFile(join(config.outDir, path), pdf);
      return { path, size: formatSize(pdf.length) };
    };
    const standard = await printWhitePaper(false, WHITE_PAPER.path);
    const collector = await printWhitePaper(true, WHITE_PAPER.collectorPath);
    const ctx: RenderContext = { ...base, whitePaper: { ...standard, collector } };

    const pages: [string, string][] = [
      ['', renderHome(ctx)],
      ['grille-gof/', renderGof(ctx)],
      ['auteurs/', renderAuthors(ctx)],
      ['recherche/', renderSearch(ctx)],
      ['404.html', renderNotFound(ctx)],
      ...catalogue.visible.map((p): [string, string] => [p.path, renderPattern(ctx, p, bodies.get(p.id)!)]),
    ];
    await Promise.all(pages.map(([path, content]) => writePage(config.outDir, path, content)));

    // 5. Index de recherche statique (Pagefind).
    await indexSearch(config, diag);

    return { ok: !diag.hasErrors, diag, pages: pages.length, durationMs: performance.now() - started };
  } catch (e) {
    diag.add(e);
    return { ok: false, diag, pages: 0, durationMs: performance.now() - started };
  } finally {
    if (!services) await Promise.all([own.mermaid.close(), own.pdf.close()]);
  }
}

export function report(result: BuildResult, config: BuildConfig): void {
  for (const w of result.diag.warnings) console.warn(formatDiagnostic('avertissement', w));
  for (const e of result.diag.errors) console.error(formatDiagnostic('erreur', e));
  if (result.ok) {
    console.log(`✔ ${result.pages} pages générées dans ${config.outDir} en ${Math.round(result.durationMs)} ms (${config.mode}, base ${config.basePath})`);
  } else {
    console.error(`✖ build en échec : ${result.diag.errors.length} erreur(s)`);
  }
}

if (import.meta.main) {
  const config = loadConfig();
  const result = await build(config);
  report(result, config);
  process.exitCode = result.ok ? 0 : 1;
}

export async function listHtmlFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries.filter((e) => e.isFile() && e.name.endsWith('.html')).map((e) => join(e.parentPath, e.name));
}

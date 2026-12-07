import { unified, type Processor } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkDirective from 'remark-directive';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import { visit, SKIP } from 'unist-util-visit';
import { toString as hastToString } from 'hast-util-to-string';
import type { Root as MdRoot, Code, Text, PhrasingContent, RootContent as MdContent, Parent as MdParent } from 'mdast';
import type { Root as HastRoot, Element, ElementContent, RootContent as HastContent } from 'hast';
import type { Diagnostics } from '../errors.ts';
import { LANGUAGES, resolveLanguage, type CodeHighlighter, type LanguageId } from './highlight.ts';
import { accessibleSvg, extractSvgStyle, pruneSvg, type DiagramRenderer } from './mermaid.ts';

export interface LinkResolution {
  href?: string;
  label: string;
  /** La fiche existe mais n'a pas de page dans ce build (brouillon en production). */
  unpublished?: boolean;
}

export interface TocEntry {
  id: string;
  title: string;
  number: string;
}

export interface RenderContext {
  file: string;
  /** Ligne du fichier où commence le corps Markdown (après le front matter). */
  firstLine: number;
}

export interface RenderedMarkdown {
  html: string;
  toc: TocEntry[];
  usesCodeTabs: boolean;
  /** Règles CSS des diagrammes, sorties des SVG : à ajouter à la feuille de styles du site. */
  css: string[];
}

export interface MarkdownOptions {
  highlighter: CodeHighlighter;
  mermaid: DiagramRenderer;
  resolveLink: (target: string) => LinkResolution | undefined;
  /** Préfixe les chemins absolus du site (`/images/x.webp`) avec le chemin de base (ex. `/goc/` sur GitHub Pages). */
  url?: (path: string) => string;
}

/** Encadrés disponibles via `:::nom` (GOC-12). */
export const CALLOUTS: Record<string, string> = {
  analogie: 'Analogie',
  attention: 'Attention',
  'a-retenir': 'À retenir',
  avantages: '+ Avantages',
  limites: '− Limites',
};

interface FileData {
  ctx: RenderContext;
  diag: Diagnostics;
  toc?: TocEntry[];
  usesCodeTabs?: boolean;
  css?: string[];
}

const lineOf = (data: FileData, node: { position?: { start: { line: number } } | undefined }) =>
  node.position ? data.ctx.firstLine + node.position.start.line - 1 : data.ctx.firstLine;

const el = (tagName: string, properties: Element['properties'], children: ElementContent[] = []): Element => ({
  type: 'element',
  tagName,
  properties,
  children,
});
const txt = (value: string) => ({ type: 'text' as const, value });

/** Identifiants d'ancre stables et lisibles : « Quand l’utiliser » → quand-lutiliser. */
export function slugify(text: string): string {
  return (
    text
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/['’]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section'
  );
}

// ---------------------------------------------------------------- remark

/** Le HTML brut écrit dans le Markdown est affiché comme du texte, donc échappé (GOC-09). Les commentaires sont retirés. */
function remarkEscapeHtml() {
  return (tree: MdRoot) => {
    visit(tree, 'html', (node, index, parent) => {
      // Les commentaires servent de notes aux rédacteur·rices : ils ne sont pas publiés.
      if (/^<!--[\s\S]*-->$/.test(node.value.trim()) && parent && index !== undefined) {
        parent.children.splice(index, 1);
        return index;
      }
      (node as unknown as Text).type = 'text';
      return undefined;
    });
  };
}

/** Images et liens Markdown en chemin absolu (`/dossier/image.webp`) : préfixés par le chemin de base du site. */
function remarkBaseUrls(options: MarkdownOptions) {
  return (tree: MdRoot) => {
    if (!options.url) return;
    visit(tree, ['image', 'link', 'definition'], (node) => {
      const n = node as { url: string };
      if (n.url.startsWith('/') && !n.url.startsWith('//')) n.url = options.url!(n.url);
    });
  };
}

/** `[[Strategy]]` ou `[[Strategy|texte]]` deviennent des liens vers la fiche (GOC-08). */
function remarkWikiLinks(options: MarkdownOptions) {
  const pattern = /\[\[([^\]|]+?)(?:\|([^\]]+))?\]\]/g;
  return (tree: MdRoot, file: { data: unknown }) => {
    const data = file.data as FileData;
    visit(tree, 'text', (node: Text, index, parent) => {
      if (!parent || index === undefined || parent.type === 'link' || !node.value.includes('[[')) return;
      const parts: PhrasingContent[] = [];
      let last = 0;
      for (const match of node.value.matchAll(pattern)) {
        const [whole, rawTarget = '', label] = match;
        const target = rawTarget.trim();
        if (match.index > last) parts.push({ type: 'text', value: node.value.slice(last, match.index) });
        const resolved = options.resolveLink(target);
        if (!resolved) {
          data.diag.error(`lien [[${target}]] : aucune fiche ne porte ce nom`, data.ctx.file, lineOf(data, node));
          parts.push({ type: 'text', value: label ?? target });
        } else if (!resolved.href || resolved.unpublished) {
          data.diag.warn(`lien [[${target}]] : la fiche n’est pas publiée, le lien est rendu en texte`, data.ctx.file, lineOf(data, node));
          parts.push({ type: 'text', value: label ?? resolved.label });
        } else {
          parts.push({ type: 'link', url: resolved.href, children: [{ type: 'text', value: label ?? resolved.label }] });
        }
        last = match.index + whole.length;
      }
      if (parts.length === 0) return;
      if (last < node.value.length) parts.push({ type: 'text', value: node.value.slice(last) });
      (parent as MdParent).children.splice(index, 1, ...(parts as MdContent[]));
      return [SKIP, index + parts.length];
    });
  };
}

/** `:::analogie … :::` → encadré. Les directives non prévues redeviennent le texte d'origine. */
function remarkCallouts() {
  return (tree: MdRoot, file: { data: unknown; value: unknown }) => {
    const data = file.data as FileData;
    const source = String(file.value);
    visit(tree, (node, index, parent) => {
      if (node.type === 'containerDirective') {
        const label = CALLOUTS[node.name];
        if (!label) {
          data.diag.warn(
            `encadré « :::${node.name} » inconnu (types possibles : ${Object.keys(CALLOUTS).join(', ')})`,
            data.ctx.file,
            lineOf(data, node),
          );
        }
        node.data = {
          hName: 'aside',
          hProperties: { className: label ? ['callout', `callout--${node.name}`] : ['callout'] },
        };
        if (label) {
          node.children.unshift({
            type: 'paragraph',
            data: { hProperties: { className: ['callout__label'] } },
            children: [{ type: 'text', value: label }],
          });
        }
        return;
      }
      if ((node.type === 'textDirective' || node.type === 'leafDirective') && parent && index !== undefined) {
        const start = node.position?.start.offset;
        const end = node.position?.end.offset;
        const value = start !== undefined && end !== undefined ? source.slice(start, end) : `:${node.name}`;
        const text: Text = { type: 'text', value };
        const replacement: MdContent = node.type === 'leafDirective' ? { type: 'paragraph', children: [text] } : text;
        (parent as MdParent).children.splice(index, 1, replacement);
        return [SKIP, index + 1];
      }
      return undefined;
    });
  };
}

interface CodeMeta {
  title?: string | undefined;
  group?: string | undefined;
  lines: Set<number>;
}

export function parseCodeMeta(meta: string | null | undefined): CodeMeta {
  const result: CodeMeta = { lines: new Set() };
  if (!meta) return result;
  for (const [, key, value] of meta.matchAll(/(\w+)="([^"]*)"/g)) {
    if (key === 'title') result.title = value;
    if (key === 'group') result.group = value;
  }
  const ranges = /\{([\d,\s-]+)\}/.exec(meta)?.[1];
  for (const part of ranges?.split(',') ?? []) {
    const [from, to] = part.trim().split('-').map(Number);
    if (from === undefined || Number.isNaN(from)) continue;
    for (let n = from; n <= (to ?? from); n++) result.lines.add(n);
  }
  return result;
}

interface CodeBlockData {
  hName: string;
  hProperties: Element['properties'];
  hChildren: HastContent[];
  group?: string | undefined;
  lang?: LanguageId | undefined;
}

/** Coloration (GOC-15/19), groupes d'onglets (GOC-17) et diagrammes Mermaid (GOC-21/24). */
function remarkCodeBlocks(options: MarkdownOptions) {
  return async (tree: MdRoot, file: { data: unknown }) => {
    const data = file.data as FileData;
    const mermaidNodes: { node: Code; id: string }[] = [];
    let diagramCount = 0;

    visit(tree, 'code', (node: Code) => {
      if (node.lang === 'mermaid') {
        mermaidNodes.push({ node, id: `diagramme-${slugify(data.ctx.file.split('/').pop() ?? 'page')}-${++diagramCount}` });
        return;
      }
      const lang = resolveLanguage(node.lang);
      if (node.lang && !lang) {
        data.diag.warn(`langage « ${node.lang} » non pris en charge pour la coloration : bloc affiché en texte brut`, data.ctx.file, lineOf(data, node));
      }
      const meta = parseCodeMeta(node.meta);
      const pre = options.highlighter.highlight(node.value, lang, meta.lines).children as HastContent[];
      const children: HastContent[] = meta.title ? [el('figcaption', { className: ['code__title'] }, [txt(meta.title)]), ...pre] : pre;
      const blockData: CodeBlockData = { hName: 'figure', hProperties: { className: ['code'] }, hChildren: children, group: meta.group, lang };
      Object.assign(node, { type: 'codeBlock', data: blockData });
    });

    if (mermaidNodes.length > 0) {
      const results = await options.mermaid.render(mermaidNodes.map(({ node, id }) => ({ source: node.value, id })));
      mermaidNodes.forEach(({ node }, i) => {
        const result = results[i];
        if (!/^\s*accTitle\s*:/m.test(node.value) || !/^\s*accDescr\s*[:{]/m.test(node.value)) {
          data.diag.warn('diagramme sans accTitle et accDescr : ajoutez un titre et une description pour les lecteurs d’écran', data.ctx.file, lineOf(data, node));
        }
        if (!result || !result.ok) {
          data.diag.error(`diagramme Mermaid invalide : ${result?.ok === false ? result.error.split('\n')[0] : 'rendu impossible'}`, data.ctx.file, lineOf(data, node));
          Object.assign(node, { type: 'codeBlock', data: { hName: 'pre', hProperties: {}, hChildren: [txt(node.value)] } });
          return;
        }
        const { svg, rules } = extractSvgStyle(accessibleSvg(pruneSvg(result.svg)));
        (data.css ??= []).push(...rules);
        Object.assign(node, {
          type: 'codeBlock',
          data: { hName: 'figure', hProperties: { className: ['diagram'] }, hChildren: [{ type: 'raw', value: svg }] },
        });
      });
    }

    // Blocs consécutifs du même groupe → un seul composant d'onglets.
    let tabCount = 0;
    visit(tree, (node) => {
      if (!('children' in node)) return;
      const parent = node as MdParent;
      for (let i = 0; i < parent.children.length; i++) {
        const group = blockGroup(parent.children[i]);
        if (!group) continue;
        let j = i;
        while (j + 1 < parent.children.length && blockGroup(parent.children[j + 1]) === group) j++;
        const blocks = parent.children.slice(i, j + 1).map((n) => (n as unknown as { data: CodeBlockData }).data);
        const groupIndex = ++tabCount;
        const panels = blocks.map((b, k) => {
          const label = b.lang ? LANGUAGES[b.lang].label : 'Texte';
          const id = `code-${slugify(group)}-${groupIndex}-${k + 1}`;
          return el('div', { className: ['code-tabs__panel'], dataLang: b.lang ?? 'text' }, [
            el('p', { className: ['code-tabs__label'], id }, [txt(label)]),
            el(b.hName, { ...b.hProperties }, b.hChildren as ElementContent[]),
          ]);
        });
        const wrapper = {
          type: 'codeTabs',
          data: { hName: 'div', hProperties: { className: ['code-tabs'], dataGroup: group }, hChildren: panels },
        };
        parent.children.splice(i, j - i + 1, wrapper as unknown as MdContent);
        data.usesCodeTabs = true;
      }
    });
  };
}

function blockGroup(node: MdContent | undefined): string | undefined {
  if (!node || (node.type as string) !== 'codeBlock') return undefined;
  return (node as unknown as { data: CodeBlockData }).data.group;
}

// ---------------------------------------------------------------- rehype

/** Ancres stables sur les titres, sections numérotées et sommaire « Sur cette page » (GOC-11). */
function rehypeSections() {
  return (tree: HastRoot, file: { data: unknown }) => {
    const data = file.data as FileData;
    const used = new Set(['contenu', 'sommaire']);
    const unique = (base: string) => {
      let id = base;
      for (let n = 1; used.has(id); n++) id = `${base}-${n}`;
      used.add(id);
      return id;
    };
    visit(tree, 'element', (node: Element) => {
      if (/^h[2-6]$/.test(node.tagName) && !node.properties.id) node.properties.id = unique(slugify(hastToString(node)));
      if (node.tagName === 'img') Object.assign(node.properties, { loading: 'lazy', decoding: 'async' });
    });

    // Paires Avantages / Limites côte à côte.
    visit(tree, (node) => {
      if (node.type !== 'root' && node.type !== 'element') return undefined;
      const cls = node.type === 'element' ? (node as Element).properties.className : undefined;
      if (Array.isArray(cls) && cls.includes('pros-cons')) return SKIP;
      const kids = (node as Element).children;
      for (let i = 0; i < kids.length; i++) {
        const a = kids[i];
        const b = nextElement(kids, i);
        if (isCallout(a, 'avantages') && b && isCallout(b.node, 'limites')) {
          kids.splice(i, b.index - i + 1, el('div', { className: ['pros-cons'] }, [a as Element, b.node as Element]) as never);
        }
      }
      return undefined;
    });

    const toc: TocEntry[] = [];
    const out: HastContent[] = [];
    let current: Element | undefined;
    for (const child of tree.children) {
      if (child.type === 'element' && child.tagName === 'h2') {
        const number = String(toc.length + 1).padStart(2, '0');
        const id = String(child.properties.id);
        toc.push({ id, title: hastToString(child), number });
        current = el('section', { className: ['section'], ariaLabelledBy: [id] }, [
          el('p', { className: ['section__number'], ariaHidden: 'true' }, [txt(number)]),
          child,
        ]);
        out.push(current);
      } else if (current) {
        if (!(child.type === 'text' && child.value.trim() === '')) current.children.push(child as ElementContent);
      } else if (!(child.type === 'text' && child.value.trim() === '')) {
        out.push(child);
      }
    }
    tree.children = out;
    data.toc = toc;
  };
}

function isCallout(node: HastContent | ElementContent | undefined, kind: string): boolean {
  if (node?.type !== 'element' || node.tagName !== 'aside') return false;
  const cls = node.properties.className;
  return Array.isArray(cls) && cls.includes(`callout--${kind}`);
}

function nextElement(kids: ElementContent[] | HastContent[], i: number) {
  for (let j = i + 1; j < kids.length; j++) {
    const k = kids[j];
    if (k?.type === 'text' && k.value.trim() === '') continue;
    return k ? { node: k, index: j } : undefined;
  }
  return undefined;
}

// ---------------------------------------------------------------- API

export function createMarkdownRenderer(options: MarkdownOptions) {
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkDirective)
    .use(remarkEscapeHtml)
    .use(remarkCallouts)
    .use(remarkBaseUrls, options)
    .use(remarkWikiLinks, options)
    .use(remarkCodeBlocks, options)
    .use(remarkRehype)
    .use(rehypeSections)
    .use(rehypeStringify, { allowDangerousHtml: true }) as unknown as Processor;

  return {
    async render(markdown: string, ctx: RenderContext, diag: Diagnostics): Promise<RenderedMarkdown> {
      const fileData: FileData = { ctx, diag };
      const result = await processor.process({ value: markdown, path: ctx.file, data: fileData as never });
      const data = result.data as unknown as FileData;
      return { html: String(result.value).trim(), toc: data.toc ?? [], usesCodeTabs: data.usesCodeTabs ?? false, css: data.css ?? [] };
    },
  };
}

export type MarkdownRenderer = ReturnType<typeof createMarkdownRenderer>;

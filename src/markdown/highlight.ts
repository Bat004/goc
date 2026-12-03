import { createHighlighter } from 'shiki';
import type { Element, ElementContent, Root } from 'hast';
import { codaTheme, CODA_CODE_COLORS } from './shiki-theme.ts';

/** Langages chargés au build (GOC-15). Aucun JavaScript de coloration n'est envoyé au navigateur. */
export const LANGUAGES = {
  typescript: { label: 'TypeScript', aliases: ['ts', 'typescript'] },
  javascript: { label: 'JavaScript', aliases: ['js', 'javascript', 'mjs'] },
  java: { label: 'Java', aliases: ['java'] },
  csharp: { label: 'C#', aliases: ['cs', 'csharp', 'c#'] },
  python: { label: 'Python', aliases: ['py', 'python'] },
  php: { label: 'PHP', aliases: ['php'] },
  shellscript: { label: 'Shell', aliases: ['sh', 'bash', 'shell', 'shellscript'] },
  json: { label: 'JSON', aliases: ['json'] },
  yaml: { label: 'YAML', aliases: ['yaml', 'yml'] },
  markdown: { label: 'Markdown', aliases: ['md', 'markdown'] },
} as const;

export type LanguageId = keyof typeof LANGUAGES;

const ALIASES = new Map<string, LanguageId>(
  Object.entries(LANGUAGES).flatMap(([id, l]) => l.aliases.map((a) => [a, id as LanguageId] as const)),
);

export function resolveLanguage(lang: string | null | undefined): LanguageId | undefined {
  return lang ? ALIASES.get(lang.toLowerCase()) : undefined;
}

export interface CodeHighlighter {
  /** Renvoie l'arbre hast `<pre class="shiki">`. Sans langage connu, le code est rendu en texte brut. */
  highlight(code: string, lang: LanguageId | undefined, highlightedLines?: ReadonlySet<number>): Root;
}

export async function createCodeHighlighter(): Promise<CodeHighlighter> {
  const shiki = await createHighlighter({ themes: [codaTheme], langs: Object.keys(LANGUAGES) });
  return {
    highlight(code, lang, highlightedLines = new Set()) {
      return shiki.codeToHast(code.replace(/\n$/, ''), {
        lang: lang ?? 'text',
        theme: 'coda',
        transformers: [
          {
            pre(node) {
              // Fond et couleur du bloc : dans la feuille de styles (CODE_CSS), pas en attribut style.
              delete node.properties.style;
            },
            // Chaque ligne, même vide, garde son <span class="line"> : il porte le numéro de ligne (compteur CSS).
            line(node, line) {
              compactLine(node);
              externalizeTokenStyles(node);
              if (highlightedLines.has(line)) this.addClassToHast(node, 'highlighted');
            },
          },
        ],
      });
    },
  };
}

/**
 * Styles de tokens du thème Coda → classes CSS courtes (une par couleur, plus gras et italique).
 * La feuille correspondante (CODE_CSS) est ajoutée à site.css au build : une fois en cache, au lieu
 * d'un attribut style répété sur chaque token.
 */
const c = CODA_CODE_COLORS;
const COLOR_CLASSES = new Map<string, string>([
  [c.keyword, 'tk'],
  [c.string, 'ts'],
  [c.number, 'tn'],
  [c.type, 'tt'],
  [c.comment, 'tc'],
].map(([color, cls]) => [color!.toLowerCase(), cls!]));

export const CODE_CSS = [
  `.shiki{background-color:${c.background};color:${c.foreground}}`,
  ...[...COLOR_CLASSES].map(([color, cls]) => `.shiki .${cls}{color:${color}}`),
  '.shiki .tb{font-weight:bold}',
  '.shiki .ti{font-style:italic}',
].join('\n');

/** Classes équivalentes à un style de token, ou undefined s'il contient autre chose (il reste alors en ligne). */
export function tokenClasses(style: string): string[] | undefined {
  const classes: string[] = [];
  for (const decl of style.split(';').map((d) => d.trim().toLowerCase()).filter(Boolean)) {
    const [prop, value] = decl.split(':').map((x) => x.trim());
    if (prop === 'color' && value === c.foreground.toLowerCase()) continue; // hérité du <pre>
    else if (prop === 'color' && COLOR_CLASSES.has(value!)) classes.push(COLOR_CLASSES.get(value!)!);
    else if (prop === 'font-weight' && value === 'bold') classes.push('tb');
    else if (prop === 'font-style' && value === 'italic') classes.push('ti');
    else return undefined;
  }
  return classes;
}

/** Remplace l'attribut style de chaque token par ses classes. */
export function externalizeTokenStyles(line: Element): void {
  for (const child of line.children) {
    if (child.type !== 'element' || child.properties.style === undefined) continue;
    const classes = tokenClasses(String(child.properties.style));
    if (!classes) continue;
    delete child.properties.style;
    if (classes.length) child.properties.className = classes;
  }
}

const DEFAULT_STYLE = `color:${CODA_CODE_COLORS.foreground}`.toLowerCase();

/**
 * Sobriété du DOM (RGESN) : un token de la couleur par défaut devient du texte simple (il hérite la couleur
 * du <pre>), et les tokens voisins de même style sont fusionnés. Divise par deux à trois le nombre de nœuds.
 */
export function compactLine(line: Element): void {
  const out: ElementContent[] = [];
  for (const child of line.children) {
    const last = out[out.length - 1];
    if (child.type === 'element' && child.tagName === 'span') {
      const style = String(child.properties.style ?? '').toLowerCase().replace(/;$/, '');
      if (style === DEFAULT_STYLE && child.children.every((c) => c.type === 'text')) {
        const text = child.children.map((c) => (c.type === 'text' ? c.value : '')).join('');
        if (last?.type === 'text') last.value += text;
        else out.push({ type: 'text', value: text });
        continue;
      }
      if (last?.type === 'element' && String(last.properties.style ?? '').toLowerCase().replace(/;$/, '') === style) {
        last.children.push(...child.children);
        continue;
      }
    }
    out.push(child);
  }
  line.children = out;
}

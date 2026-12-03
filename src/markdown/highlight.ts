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
            // Chaque ligne, même vide, garde son <span class="line"> : il porte le numéro de ligne (compteur CSS).
            line(node, line) {
              compactLine(node);
              if (highlightedLines.has(line)) this.addClassToHast(node, 'highlighted');
            },
          },
        ],
      });
    },
  };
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

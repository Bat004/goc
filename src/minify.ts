/**
 * Minification légère et sans dépendance des fichiers produits par le build (HTML, CSS, JS).
 * Uniquement des transformations sûres : on retire ce qui ne change ni le rendu ni le comportement.
 */

/**
 * CSS : commentaires et espaces superflus. L'espace avant « : » est conservé, car il est significatif
 * dans un sélecteur (`.prose :not(pre)` ≠ `.prose:not(pre)`).
 */
export function minifyCss(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};,>])\s*/g, '$1')
    .replace(/:\s+/g, ':')
    .replace(/;}/g, '}')
    .trim();
}

/** Éléments de bloc : les espaces autour de leurs balises ne s'affichent pas. */
const BLOCK = 'html|head|body|meta|link|title|script|style|header|footer|main|nav|section|article|aside|div|p|h[1-6]|ul|ol|li|dl|dt|dd|figure|figcaption|form|table|thead|tbody|tr|th|td|pre|blockquote|hr|br|noscript|svg|g|defs|marker|path|rect|line|desc';
const AROUND_BLOCK = new RegExp(`\\s+(?=<\\/?(?:${BLOCK})[\\s/>])|(<\\/?(?:${BLOCK})(?:\\s[^>]*)?>)\\s+`, 'g');

/**
 * HTML : commentaires, indentation et espaces autour des balises de bloc. Le contenu de <pre>, <textarea>,
 * <script> et <style> est laissé intact ; ailleurs, une suite d'espaces devient un seul espace (même rendu).
 */
export function minifyHtml(html: string): string {
  return html
    .split(/(<(pre|textarea|script|style)\b[\s\S]*?<\/\2>)/)
    .map((part, i) => {
      if (i % 3 === 1) return part; // bloc préservé
      if (i % 3 === 2) return ''; // nom de balise capturé par split
      return part
        .replace(/<!--(?!\[)[\s\S]*?-->/g, '')
        .replace(/\s+/g, ' ')
        .replace(AROUND_BLOCK, (m, tag: string | undefined) => tag ?? '');
    })
    .join('')
    .trim();
}

/**
 * JS (sortie de tsc, sans commentaires) : indentation et lignes vides. Les fins de ligne sont gardées,
 * pour ne jamais dépendre de l'insertion automatique des points-virgules. Si un gabarit `…` s'étend
 * sur plusieurs lignes, le fichier est laissé tel quel.
 */
export function minifyJs(js: string): string {
  const lines = js.split('\n');
  if (lines.some((l) => (l.match(/`/g)?.length ?? 0) % 2 === 1)) return js;
  return lines.map((l) => l.trim()).filter(Boolean).join('\n');
}

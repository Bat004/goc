import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CODA_CODE_COLORS } from '../src/markdown/shiki-theme.ts';

/** Rapport de contraste WCAG 2 entre deux couleurs hexadécimales. */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1! + 0.05) / (l2! + 0.05);
}

const css = readFileSync(new URL('../src/styles/site.css', import.meta.url), 'utf8');
const token = (name: string) => {
  const m = new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(css);
  assert.ok(m, `token --${name} absent`);
  return m[1]!;
};

// Couples texte / fond réellement utilisés par les gabarits (RGAA 3.2 : 4,5:1 pour le texte courant).
const PAIRS: [string, string, string][] = [
  ['ink', 'white', 'texte principal'],
  ['ink-2', 'white', 'texte secondaire'],
  ['muted', 'white', 'métadonnées'],
  ['muted', 'soft', 'métadonnées sur fond doux'],
  ['ink-2', 'soft', 'texte des cartes'],
  ['accent', 'white', 'numéros et liens actifs'],
  ['white', 'accent', 'boutons'],
  ['ink', 'lime', 'tuiles Création, surlignage'],
  ['ink-2', 'lime', 'sous-titres des tuiles Création'],
  ['white', 'ink', 'tuiles Comportement'],
  ['on-dark-muted', 'ink', 'sous-titres sur fond sombre'],
  ['lime', 'ink', 'numéros des tuiles Comportement'],
];

for (const [fg, bg, usage] of PAIRS) {
  test(`contraste AA : ${usage} (--${fg} sur --${bg})`, () => {
    const ratio = contrast(token(fg), token(bg));
    assert.ok(ratio >= 4.5, `${ratio.toFixed(2)}:1 < 4,5:1`);
  });
}

test('thème de code : chaque couleur atteint 4,5:1 sur le fond bleu nuit', () => {
  const { background, ...colors } = CODA_CODE_COLORS;
  for (const [name, color] of Object.entries(colors)) {
    const ratio = contrast(color, background);
    assert.ok(ratio >= 4.5, `${name} ${color} : ${ratio.toFixed(2)}:1`);
  }
});

test('le focus (accent) se distingue du fond à 3:1 au moins', () => {
  assert.ok(contrast(token('accent'), token('white')) >= 3);
  assert.ok(contrast(token('accent'), token('soft')) >= 3);
});

/* Mode Gang of Coda (Konami Code) : les tokens redéfinis dans gang.css pour le fond sombre. */
const gangCss = readFileSync(new URL('../src/styles/gang.css', import.meta.url), 'utf8');
const gangBlock = /html\.gang \{([\s\S]*?)\}/.exec(gangCss)?.[1] ?? '';
const gang = (name: string) => {
  const m = new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(gangBlock);
  return m ? m[1]! : token(name);
};

const GANG_PAIRS: [string, string, string][] = [
  ['ink', 'gang-night', 'texte principal sur la nuit'],
  ['ink', 'gang-dusk', 'texte principal en bas du dégradé'],
  ['ink-2', 'gang-dusk', 'texte secondaire en bas du dégradé'],
  ['muted', 'gang-dusk', 'métadonnées en bas du dégradé'],
  ['muted', 'soft', 'métadonnées sur les panneaux'],
  ['ink-2', 'white', 'texte des cartes'],
  ['accent', 'gang-dusk', 'liens survolés et puces'],
  ['accent', 'white', 'liens survolés sur les cartes'],
  ['lime', 'gang-dusk', 'numéros et surtitres lime'],
  ['lime', 'soft', 'surtitres lime sur les panneaux'],
  ['gang-dark-text', 'lime', 'boutons et surlignage'],
  ['gang-dark-text', 'gang-pink', 'avatars et étiquettes roses'],
];

for (const [fg, bg, usage] of GANG_PAIRS) {
  test(`contraste AA, mode Gang : ${usage} (--${fg} sur --${bg})`, () => {
    const ratio = contrast(gang(fg), gang(bg));
    assert.ok(ratio >= 4.5, `${ratio.toFixed(2)}:1 < 4,5:1`);
  });
}

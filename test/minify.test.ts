import { test } from 'node:test';
import assert from 'node:assert/strict';
import { minifyCss, minifyHtml, minifyJs } from '../src/minify.ts';

test('minifyCss retire commentaires et espaces, sans changer le sens des sélecteurs', () => {
  assert.equal(minifyCss('/* x */\n.a > .b {\n  color: red ;\n}\n'), '.a>.b{color:red}');
  assert.equal(minifyCss('.prose :not(pre) > code { padding: 2px; }'), '.prose :not(pre)>code{padding:2px}', 'espace descendant avant :not conservé');
});

test('minifyHtml retire l’indentation et les commentaires, garde <pre> et les espaces entre éléments en ligne', () => {
  const out = minifyHtml('<!doctype html>\n<html>\n  <body>\n    <!-- note -->\n    <p>Un <a href="#">lien</a> <em>ici</em></p>\n    <pre><code>a\n  b</code></pre>\n  </body>\n</html>\n');
  assert.equal(out, '<!doctype html><html><body><p>Un <a href="#">lien</a> <em>ici</em></p><pre><code>a\n  b</code></pre></body></html>');
});

test('minifyHtml laisse intact le contenu de <script>', () => {
  const html = '<script>\n  const a = 1;\n</script>';
  assert.equal(minifyHtml(html), html);
});

test('minifyJs retire indentation et lignes vides, mais pas un gabarit sur plusieurs lignes', () => {
  assert.equal(minifyJs('function f() {\n    return 1;\n}\n\nf();\n'), 'function f() {\nreturn 1;\n}\nf();');
  const multi = 'const s = `a\n    b`;\n';
  assert.equal(minifyJs(multi), multi);
});

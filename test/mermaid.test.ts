import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accessibleSvg, extractSvgStyle, pruneSvg } from '../src/markdown/mermaid.ts';

const svg = `<svg id="d" role="graphics-document document" aria-roledescription="classDiagram"><title>T</title><style>#d{fill:red}</style>`
  + `<g><defs><marker id="d_aggregationStart"><path d="M0"/></marker></defs>`
  + `<defs><marker id="d_compositionStart"><path d="M1"/></marker></defs>`
  + `<defs><filter id="drop"><feDropShadow/></filter></defs>`
  + `<path marker-start="url(#d_aggregationStart)" d="M2"/></g></svg>`;

test('pruneSvg retire les marqueurs, filtres et defs que le diagramme n’utilise pas', () => {
  const out = pruneSvg(svg);
  assert.ok(out.includes('id="d_aggregationStart"'), 'marqueur utilisé conservé');
  assert.ok(!out.includes('d_compositionStart'), 'marqueur inutilisé retiré');
  assert.ok(!out.includes('<filter'), 'filtre inutilisé retiré');
  assert.equal(out.match(/<defs>/g)?.length, 1, 'defs vides retirés');
});

test('accessibleSvg : un seul rôle img, sans rôle de document', () => {
  assert.match(accessibleSvg(svg), /^<svg role="img" id="d">/);
});

test('extractSvgStyle sort la feuille de Mermaid du SVG, la rend commune et ne garde que les règles utiles', () => {
  const { svg, rules } = extractSvgStyle(
    '<svg id="d-1" style="max-width: 10px;"><style>#d-1{fill:red}@keyframes dash{to{x:0}}#d-1 .used rect{stroke:blue}#d-1 .unused{fill:green}#d-1 .used,#d-1 .other{x:1}</style>'
      + '<g class="used" style=""><text style="stroke: none" class="t">T</text><rect style="font-weight: bolder"/></g></svg>',
  );
  assert.ok(!svg.includes('<style'), 'plus de <style> dans le SVG');
  assert.ok(svg.includes('style="max-width: 10px;"'), 'largeur propre au diagramme conservée');
  assert.ok(!/<(g|text|rect)\b[^>]*style=/.test(svg), `plus de style en ligne : ${svg}`);
  assert.match(svg, /<text class="t ms-[0-9a-f]{6}">/);
  assert.deepEqual(rules.slice(0, 3), ['.diagram svg{fill:red}', '.diagram svg .used rect{stroke:blue}', '.diagram svg .used{x:1}']);
  assert.ok(rules.slice(3).every((r) => /^\.diagram svg \.ms-[0-9a-f]{6}\{[^}]*!important\}$/.test(r)), rules.join('\n'));
  assert.ok(rules.some((r) => r.includes('stroke:none!important')));
});

test('extractSvgStyle limite les règles au type de diagramme : un flowchart ne déteint pas sur un diagramme de classes', () => {
  const { rules } = extractSvgStyle(
    '<svg id="f-1" class="flowchart"><style>#f-1 .node .label text{text-anchor:middle}#f-1 .node rect{stroke:url(#f-1-gradient)}</style>'
      + '<g class="node"><g class="label"><text>T</text></g><rect/></g></svg>',
  );
  assert.deepEqual(rules, ['.diagram svg.flowchart .node .label text{text-anchor:middle}', '.diagram svg.flowchart .node rect{stroke:url(#f-1-gradient)}']);
});

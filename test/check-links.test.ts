import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractLinks } from '../scripts/check-links.ts';

test('extractLinks repère href, src, srcset et les id', () => {
  const r = extractLinks('<a href="/a/#x">a</a><img src="i.webp" srcset="a.avif 240w, b.avif 480w"><h2 id="x">');
  assert.deepEqual(r.links, ['/a/#x', 'i.webp', 'a.avif', 'b.avif']);
  assert.ok(r.ids.has('x'));
});

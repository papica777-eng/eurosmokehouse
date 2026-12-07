import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');

test('Rust/Wasm smokehouse_engine computes exact integer-gram cured yield and wholesale lead days', async () => {
  const wasmBytes = fs.readFileSync(path.join(root, 'public', 'wasm', 'smokehouse_engine.wasm'));
  const { instance } = await WebAssembly.instantiate(wasmBytes);
  const ex = instance.exports;
  assert.equal(ex.cured_yield_grams(10_000, 6800), 6_800);
  assert.equal(ex.wholesale_lead_days(50, 0), 4);
  assert.equal(ex.wholesale_lead_days(240, 1), 12);
});

test('Astro static build outputs clean Euro Smokehouse landing page with all editorial assets and zero cart clutter', () => {
  const html = fs.readFileSync(path.join(root, 'docs', 'index.html'), 'utf8');
  assert.match(html, /<title>Euro Smokehouse — Melbourne<\/title>/);
  assert.match(html, /EURO.*SMOKEHOUSE/s);
  assert.match(html, /Suho Meso/);
  assert.match(html, /Wholesale/i);
  assert.doesNotMatch(html, /\+ Add|Add to Cart|YUGOSLAV/i);
  for (const rel of [
    'CNAME',
    '.nojekyll',
    'images/hero-curing-room.jpg',
    'images/plate-beechwood.jpg',
    'images/plate-goran-smokehouse.webp',
    'wasm/smokehouse_engine.wasm',
  ]) {
    assert.ok(fs.existsSync(path.join(root, 'docs', rel)), `Missing docs/${rel}`);
  }
});

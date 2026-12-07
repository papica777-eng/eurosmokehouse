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

test('Astro build outputs Euro Smokehouse with real screen-blended smoke video, exact tagline, and ZERO Cevapi Project / Goran links', () => {
  const html = fs.readFileSync(path.join(root, 'docs', 'index.html'), 'utf8');
  assert.match(html, /<title>Euro Smokehouse — Melbourne<\/title>/);
  assert.match(html, /EURO SMOKEHOUSE/);
  assert.match(html, /Artisan techniques\. Traditional, generational knowledge…finest cuts for your home or business\./);
  assert.match(html, /smoke\.mp4/);
  assert.match(html, /Suho Meso/);
  assert.match(html, /Smoked Pork Ribs/);
  assert.doesNotMatch(html, /cevapi|ćevapi|goran|origigi/i, 'Must NEVER mention or link Cevapi Project, Goran, or Origigi');
  for (const rel of [
    'CNAME',
    '.nojekyll',
    'media/smoke.mp4',
    'images/hero-curing-room.jpg',
    'images/plate-chambers.jpg',
    'images/plate-beechwood.jpg',
    'images/plate-smoked-ribs.jpg',
    'wasm/smokehouse_engine.wasm',
  ]) {
    assert.ok(fs.existsSync(path.join(root, 'docs', rel)), `Missing docs/${rel}`);
  }
  assert.ok(!fs.existsSync(path.join(root, 'public', 'images', 'plate-goran-smokehouse.webp')), 'Goran photo must be removed');
});

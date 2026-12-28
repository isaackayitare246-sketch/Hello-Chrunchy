import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const app = readFileSync(join(root, 'app.js'), 'utf8');
const html = readFileSync(join(root, 'index.html'), 'utf8');

test('structured menu exposes the agreed IDs and planning prices', () => {
  const block = app.match(/const MENU = \[([\s\S]*?)\n\];/)?.[1];
  assert.ok(block, 'MENU catalogue exists');
  const entries = [...block.matchAll(/\{ id: '([^']+)', label: '([^']+)', price: (\d+) \}/g)]
    .map(([, id, label, price]) => [id, label, Number(price)]);
  assert.deepEqual(entries.map(([id]) => id), [
    'fish', 'fries', 'combo', 'coke', 'fanta_orange', 'fanta_pineapple', 'fanta_citron', 'water'
  ]);
  assert.deepEqual(entries.map(([, , price]) => price), [9000, 9000, 17000, 1500, 1500, 1500, 1500, 1000]);
  assert.match(app, /const DELIVERY_FEE = 1500/);
  assert.match(html, /planning estimates, not authoritative prices|not authoritative/i);
});

test('request submission validates quantities and collects structured {id, quantity} items', () => {
  assert.match(app, /Number\.isSafeInteger\(quantity\) && quantity >= 0 && quantity <= 20/);
  assert.match(app, /if \(!items\)\s*\{[\s\S]*?menuHost\.querySelector\(':invalid'\)/);
  assert.match(app, /selected\.push\(\{ id: item\.id, quantity \}\)/);
  assert.match(app, /const items = selectedItems\(\)/);
  assert.match(app, /body:\s*\{[\s\S]*?items,[\s\S]*?fulfilment,/);
  assert.match(html, /id="menu-items"/);
});

test('customer sees unverified payment note and owners render backend items and total', () => {
  assert.doesNotMatch(html, /\+\d[\d ()\-.]{6,}\d/);
  assert.match(html, /Payment is <strong>not verified by this page<\/strong>/);
  assert.match(app, /itemsList\(row\.priced_items\?\.length \? row\.priced_items : row\.items\)/);
  assert.match(app, /itemsList\(hasPricedItems \? order\.priced_items : order\.items\)/);
  assert.match(app, /items_subtotal_rwf,delivery_fee_rwf,total_rwf/);
  assert.match(app, /row\.priced_items\?\.length/);
  assert.match(app, /row\.total_rwf/);
  assert.match(app, /estimate only/);
  assert.match(app, /if \(selected\.length\) \{[\s\S]*?Kigali delivery fee/);
  assert.match(app, /money\(selected\.length \? subtotal \+ DELIVERY_FEE : 0\)/);
  assert.match(html, /Delivery within Kigali/);
  assert.doesNotMatch(html, /value="pickup"/);
});

test('ordering launch gate remains hard off', () => {
  assert.match(app, /const CUSTOMER_ORDERING_LAUNCH_APPROVED = false/);
  assert.match(html, /PRIVATE LOCAL STAGING/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validSubmit } from '../supabase/functions/_shared/gateway.mjs';

const schema = readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
const base = {
  customer_name: 'Test Customer', customer_phone: '12345',
  items: [{ id: 'fish', quantity: 1 }], fulfilment: 'delivery',
  delivery_address: 'Kigali', notes: null,
  lookup_token: '0123456789abcdefghijklmn', turnstile_token: 'captcha-test'
};
const prices = {
  fish: 9000, fries: 9000, combo: 17000, coke: 1500,
  fanta_orange: 1500, fanta_pineapple: 1500, fanta_citron: 1500, water: 1000
};

test('gateway accepts the fixed menu IDs but never client pricing', () => {
  const items = Object.keys(prices).map((id) => ({ id, quantity: 1 }));
  assert.deepEqual(validSubmit({ ...base, items })?.items, items);
  assert.equal(validSubmit({ ...base, items: [{ id: 'fish', quantity: 1, price: 1 }] }), null);
  assert.equal(validSubmit({ ...base, items: [{ id: 'fish', quantity: 1, total_rwf: 1 }] }), null);
});

test('database RPC owns each menu price and persists computed snapshots and totals', () => {
  assert.match(schema, /p_items jsonb/i);
  assert.match(schema, /revoke all on function public\.submit_order\(text,text,jsonb,text,text,text,text\) from public, anon, authenticated/i);
  assert.match(schema, /grant execute on function public\.submit_order\(text,text,jsonb,text,text,text,text\) to service_role/i);
  for (const [id, price] of Object.entries(prices)) {
    assert.match(schema, new RegExp(`when '${id}' then v_name := '[^']+'; v_unit_price := ${price};`));
  }
  assert.match(schema, /'unit_price_rwf', v_unit_price,\s*'line_total_rwf', v_line_total/i);
  assert.match(schema, /items_subtotal_rwf, delivery_fee_rwf, total_rwf/i);
  assert.match(schema, /v_delivery_fee := 1500/i);
  assert.match(schema, /v_total := v_subtotal \+ v_delivery_fee/i);
  assert.match(schema, /drop function if exists public\.submit_order\(text,text,text,text,text,text,text\)/i);
});

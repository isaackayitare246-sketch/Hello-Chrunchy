import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const schema = readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
const ui = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const config = readFileSync(new URL('../supabase-config.js', import.meta.url), 'utf8');
const projectConfig = readFileSync(new URL('../supabase/config.toml', import.meta.url), 'utf8');
const submit = readFileSync(new URL('../supabase/functions/submit-order/index.ts', import.meta.url), 'utf8');
const status = readFileSync(new URL('../supabase/functions/get-order-status/index.ts', import.meta.url), 'utf8');

test('SQL restricts customer access and narrows owner writes', () => {
  assert.match(schema, /alter table public\.orders enable row level security/i);
  assert.match(schema, /alter table public\.order_owners enable row level security/i);
  assert.match(schema, /revoke all on table public\.orders from public, anon, authenticated/i);
  assert.match(schema, /revoke all on table public\.order_owners from public, anon, authenticated/i);
  assert.match(schema, /grant update \(status\) on table public\.orders to authenticated/i);
  assert.match(schema, /revoke create on schema public from public, anon, authenticated/i);
  assert.match(schema, /revoke all on function public\.submit_order\([^;]+from public, anon, authenticated/i);
  assert.match(schema, /grant execute on function public\.submit_order\([^;]+to service_role/i);
  assert.match(schema, /revoke all on function public\.get_order_status\([^;]+from public, anon, authenticated/i);
  assert.match(schema, /returns table \(public_reference text, items text, priced_items jsonb, total_rwf integer, fulfilment text, status text, created_at timestamptz\)/i);
  assert.match(schema, /select o\.public_reference, o\.items, o\.priced_items, o\.total_rwf, o\.fulfilment, o\.status, o\.created_at/i);
  assert.match(schema, /orders_delivery_only check \(fulfilment = 'delivery'\)/i);
  assert.match(schema, /select count\(\*\) from jsonb_object_keys\(v_item\)/i);
  assert.doesNotMatch(schema, /jsonb_object_length\(/i);
  assert.doesNotMatch(schema, /fulfilment\s+in\s*\([^)]*pickup/i);
  assert.match(schema, /revoke all on table public\.order_rate_limits from public, anon, authenticated, service_role/i);
  assert.match(schema, /grant execute on function public\.consume_order_rate_limit\([^;]+to service_role/i);
  assert.match(schema, /window_started < now\(\) - interval '1 day'/i);
});

test('owner dashboard selects only existing columns granted by the schema', () => {
  const selected = ui.match(/\.select\('([^']+)'\)\s*\.order\('created_at'/)?.[1]?.split(',') || [];
  const granted = schema.match(/grant select \(([^)]+)\)\s*on table public\.orders to authenticated/i)?.[1]
    ?.split(',').map((column) => column.trim()) || [];
  assert.ok(selected.length > 0, 'owner order query exists');
  for (const column of selected) assert.ok(granted.includes(column), `owner dashboard column ${column} is granted`);
  for (const column of ['priced_items', 'items_subtotal_rwf', 'delivery_fee_rwf', 'total_rwf']) {
    assert.ok(selected.includes(column), `owner dashboard selects ${column}`);
  }
});

test('UI remains fail-closed and sends the gateway CAPTCHA contract', () => {
  assert.match(ui, /CUSTOMER_ORDERING_LAUNCH_APPROVED = false/);
  assert.match(ui, /const trackingReady = backendReady && CUSTOMER_TRACKING_ENABLED === true/);
  assert.match(ui, /if \(client && trackingReady\)/);
  assert.match(config, /CUSTOMER_TRACKING_ENABLED = false/);
  assert.match(ui, /client\.functions\.invoke\('submit-order'/);
  assert.match(ui, /client\.functions\.invoke\('get-order-status'/);
  assert.match(ui, /turnstile_token: turnstileToken/);
  assert.match(config, /SUPABASE_ANON_KEY = ''/);
  assert.match(config, /TURNSTILE_SITE_KEY = ''/);
  assert.doesNotMatch(config, /export const (SUPABASE_SERVICE_ROLE_KEY|TURNSTILE_SECRET_KEY)/);
});

test('project-level Supabase config disables platform JWT only for public gateway endpoints', () => {
  assert.match(projectConfig, /\[functions\.submit-order\]\s*verify_jwt\s*=\s*false/i);
  assert.match(projectConfig, /\[functions\.get-order-status\]\s*verify_jwt\s*=\s*false/i);
});

test('Edge entrypoints read only server runtime secrets', () => {
  for (const source of [submit, status]) {
    assert.match(source, /Deno\.env\.get\('SUPABASE_SERVICE_ROLE_KEY'\)/);
    assert.match(source, /Deno\.env\.get\('RATE_LIMIT_HMAC_SECRET'\)/);
    assert.match(source, /Deno\.env\.get\('ORDERING_ALLOWED_ORIGIN'\)/);
    assert.doesNotMatch(source, /console\.(log|error)\(/);
  }
});

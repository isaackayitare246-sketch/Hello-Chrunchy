import test from 'node:test';
import assert from 'node:assert/strict';
import { loadRuntimeConfig, mergeRuntimeConfig } from '../runtime-config.js';

const base = {
  SUPABASE_URL: 'https://staging.example.supabase.co',
  SUPABASE_ANON_KEY: '',
  SUPABASE_SCHEMA_VERIFIED: false,
  OWNER_UI_ENABLED: false,
  CUSTOMER_TRACKING_ENABLED: false,
  PUBLIC_ORDERING_ENABLED: false,
  BUSINESS_DETAILS_VERIFIED: false,
  PRIVACY_NOTICE_VERIFIED: false,
  ABUSE_PROTECTION_VERIFIED: false,
  TURNSTILE_SITE_KEY: ''
};

test('local runtime overrides are whitelisted and type checked', () => {
  const config = mergeRuntimeConfig(base, {
    SUPABASE_ANON_KEY: 'public-anon-key',
    OWNER_UI_ENABLED: true,
    PUBLIC_ORDERING_ENABLED: true,
    SUPABASE_SCHEMA_VERIFIED: 'true',
    SUPABASE_SERVICE_ROLE_KEY: ['must', 'not', 'be', 'consumed'].join('-'),
    unexpected: 'ignored'
  });
  assert.equal(config.SUPABASE_ANON_KEY, 'public-anon-key');
  assert.equal(config.OWNER_UI_ENABLED, true);
  assert.equal(config.PUBLIC_ORDERING_ENABLED, true);
  assert.equal(config.SUPABASE_SCHEMA_VERIFIED, false);
  assert.equal(Object.hasOwn(config, 'SUPABASE_SERVICE_ROLE_KEY'), false);
  assert.equal(Object.hasOwn(config, 'unexpected'), false);
});

test('missing or unreadable local config preserves fail-closed defaults', async () => {
  const fallback = await loadRuntimeConfig(base, async () => { throw new Error('not found'); });
  assert.deepEqual(fallback, base);
});

test('local config can configure owner frontend without changing committed defaults', async () => {
  const configured = await loadRuntimeConfig(base, async () => ({
    SUPABASE_URL: 'https://owner-test.example.supabase.co',
    SUPABASE_ANON_KEY: 'public-anon-key',
    SUPABASE_SCHEMA_VERIFIED: true,
    OWNER_UI_ENABLED: true
  }));
  assert.equal(configured.OWNER_UI_ENABLED, true);
  assert.equal(configured.SUPABASE_SCHEMA_VERIFIED, true);
  assert.equal(configured.PUBLIC_ORDERING_ENABLED, false);
  assert.equal(base.OWNER_UI_ENABLED, false);
});

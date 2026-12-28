// Optional, git-ignored local settings let the owner dashboard be tested without
// changing the committed staging defaults. Never put server secrets in browser config.
const STRING_KEYS = ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'TURNSTILE_SITE_KEY'];
const BOOLEAN_KEYS = [
  'SUPABASE_SCHEMA_VERIFIED', 'OWNER_UI_ENABLED', 'CUSTOMER_TRACKING_ENABLED', 'PUBLIC_ORDERING_ENABLED',
  'BUSINESS_DETAILS_VERIFIED', 'PRIVACY_NOTICE_VERIFIED', 'ABUSE_PROTECTION_VERIFIED'
];

export function mergeRuntimeConfig(base, override = {}) {
  const merged = { ...base };
  for (const key of STRING_KEYS) {
    if (typeof override[key] === 'string') merged[key] = override[key];
  }
  for (const key of BOOLEAN_KEYS) {
    if (typeof override[key] === 'boolean') merged[key] = override[key];
  }
  return merged;
}

export async function loadRuntimeConfig(base, loadLocal = () => import('./supabase-config.local.js')) {
  try {
    return mergeRuntimeConfig(base, await loadLocal());
  } catch {
    // Missing/unreadable optional override fails back to the committed, paused config.
    return mergeRuntimeConfig(base);
  }
}

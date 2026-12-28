// Copy to supabase-config.local.js for local owner-dashboard testing only.
// That target filename is git-ignored. Never put service-role keys, Turnstile
// secrets, customer data, or passwords in any browser-served config file.
// Keep customer ordering disabled; the app has an independent hard-off launch gate.
export const SUPABASE_URL = 'https://YOUR_PROJECT_REF.supabase.co';
export const SUPABASE_ANON_KEY = '';
export const SUPABASE_SCHEMA_VERIFIED = false;
export const OWNER_UI_ENABLED = false;
export const CUSTOMER_TRACKING_ENABLED = false;
export const PUBLIC_ORDERING_ENABLED = false;
export const BUSINESS_DETAILS_VERIFIED = false;
export const PRIVACY_NOTICE_VERIFIED = false;
export const ABUSE_PROTECTION_VERIFIED = false;
export const TURNSTILE_SITE_KEY = '';

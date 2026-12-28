// Local staging config only. The Supabase anon/publishable key is intended for browser use
// when RLS is correctly enabled; NEVER put a service_role/secret key in this file.
export const SUPABASE_URL = ''; // Configure only for disposable local testing.
export const SUPABASE_ANON_KEY = ''; // Fill only with the project's anon/publishable key.
export const SUPABASE_SCHEMA_VERIFIED = false; // True only after the reviewed migration was applied and tested.
export const OWNER_UI_ENABLED = false; // Keep off until schema + owner access are verified.
export const CUSTOMER_TRACKING_ENABLED = false; // True only after the status Edge Function is deployed and tested.
export const PUBLIC_ORDERING_ENABLED = false; // Keep off until menu, service and abuse controls are verified.
export const BUSINESS_DETAILS_VERIFIED = false;
export const PRIVACY_NOTICE_VERIFIED = false;
export const ABUSE_PROTECTION_VERIFIED = false;
// Public Turnstile site key only; the corresponding secret stays in Edge Function secrets.
export const TURNSTILE_SITE_KEY = '';

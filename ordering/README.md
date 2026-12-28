# Hello Chrunchy — private ordering draft

This folder is a **separate, unlaunched ordering draft**. Its source is visible in this public repository, but it does not replace or modify the existing Stitch-based site at the repository root. Nothing here has been deployed or connected to a live ordering flow. Keep any local config overrides out of git.

## Canonical implementation

- `supabase/schema.sql` is the sole canonical SQL draft. It defines the request-only `submit_order` / `get_order_status` contract, owner access and an HMAC-keyed server-side rate-limit table. The database owns the fixed menu catalogue, line-price snapshots, subtotal, delivery fee and total; there are no payment fields or automatic confirmations.
- A former standalone schema draft is superseded and must not be applied.
- Customer requests are not confirmed orders. No payment is taken or inferred; business details must be confirmed directly before launch.

## Gateway contract

The UI calls two Supabase Edge Functions; both implementations live in `supabase/functions/`:

- `submit-order`: accepts `customer_name`, `customer_phone`, `items` as an array of `{id, quantity}`, `fulfilment`, `delivery_address`, `notes`, `lookup_token`, and `turnstile_token`. Valid IDs are `fish`, `fries`, `combo`, `coke`, `fanta_orange`, `fanta_pineapple`, `fanta_citron`, and `water`; quantities are whole numbers 1–20, each ID may occur only once, and item objects accept no other fields. The Edge gateway and database independently reject unknown or malformed items. Current planning prices are fish 9,000 RWF (2 pieces), fries 9,000, combo 17,000, sodas 1,500 each and water 1,000; Kigali delivery adds 1,500 RWF. These are estimates, not verified authoritative menu prices. The database calculates and snapshots item prices and totals, ignoring any client-supplied amount (and rejecting extra fields). Delivery within Kigali is the only fulfilment mode; the database requires an address and adds the RWF 1,500 fee. The gateway also verifies Cloudflare Turnstile (`action=order_request`, matching origin hostname), uses a database-backed limit of 4 submissions per IP per 10 minutes, then calls `submit_order` with the server-only service-role key. Success is `{ "reference": "HC-…" }` only.
- `get-order-status`: accepts `{ "reference", "lookup_token" }`; applies 30 lookups/IP and 5 lookups/IP+reference per 10 minutes; calls `get_order_status`; returns `{ "request": <safe projection or null> }`, including the structured priced-items snapshot and `total_rwf`; it never returns name, phone, address, notes or lookup hash.
- Both reject unexpected origins/methods, invalid JSON and oversized payloads; responses are `no-store`. Failures do not log request bodies, tokens, PII or provider/database errors. SQL rate-limit records store only an HMAC fingerprint, not raw IP; the database function expires rows older than one day.
- `supabase/functions/config.toml` disables platform JWT verification for these public endpoints; the gateway enforces its own origin, CAPTCHA and rate-limit checks. CORS is not authentication. Do not remove the CAPTCHA/rate-limit checks or add wildcard origins.

Set Edge Function secrets only at deployment time: `SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY`, `RATE_LIMIT_HMAC_SECRET` (at least 32 characters), and `ORDERING_ALLOWED_ORIGIN` (one exact HTTPS origin). `SUPABASE_URL` is also needed by the functions. Set only the public Turnstile **site key** in browser config; never put a service-role key or Turnstile secret in browser code. The ingress must supply a trustworthy `x-forwarded-for`, `cf-connecting-ip` or `x-real-ip` header; the gateway uses the final forwarded address when that header is used.

For local owner-dashboard testing, copy `supabase-config.local.example.js` to the git-ignored `supabase-config.local.js` and fill in the project URL, anon/publishable key, then enable the schema/owner flags only after verifying schema and owner membership. Enable `CUSTOMER_TRACKING_ENABLED` separately only after deploying and testing `get-order-status`; schema verification alone is not enough to activate its button. `runtime-config.js` accepts only the known public config fields and typed values; a missing override falls back to the committed paused config. Do not put secrets or credentials in it, and do not include that local file in any deployment. The public-ordering launch gate in `app.js` is independently hard-coded off, so local config cannot enable customer submissions.

## Owner and PII safeguards

- SQL revokes customer RPC/table access from `anon` and `authenticated`; only `service_role` can call customer RPCs. Never expose that key to the browser.
- `orders` and `order_owners` have RLS enabled. Approved owners can read requests, including `priced_items`, `items_subtotal_rwf`, `delivery_fee_rwf` and `total_rwf`, and update only the `status` column; public roles cannot enroll owners or write orders. The dashboard selects those exact granted database columns. Create the owner in Supabase Auth and insert its UUID administratively; do not enable public sign-up.
- The owner dashboard intentionally reads customer contact/address data and pricing details, so the owner account and project grants still need a live security review.

The legacy `get_order_status(text,text)` function is dropped and recreated to add `priced_items` and `total_rwf` to its safe output; the schema must be applied before the updated tracking UI/gateway is usable. The old pickup-accepting constraint is replaced by delivery-only validation; applying this draft will fail if legacy rows include pickup or lack a delivery address, requiring deliberate cleanup first.

## Disabled gates and required verification

`app.js` has a hard-coded `CUSTOMER_ORDERING_LAUNCH_APPROVED = false`; the Supabase anon key is blank and all verification flags are false. Keep these gates closed. The gateway source and mocked contract tests are now present, but there is **no deployed Edge Function, applied SQL, configured CAPTCHA, or live Supabase integration test**. This work is not launch-ready.

Before any deployment, review/apply the schema only in a disposable project; verify grants, RLS, owner membership, update restrictions, rate limiting, CAPTCHA, wrong-token behavior, failure paths and data retention against the real Supabase Edge runtime; confirm the business details/privacy notice; then obtain separate explicit launch approval. No SQL was applied and no website was changed in this task.

## Local tests / preview

From this folder:

```sh
node --test tests/*.test.mjs
python3 -m http.server 4173
```

The Node tests exercise the gateway request contract with mocked Supabase RPC and Turnstile responses. They are not a substitute for disposable-project/Edge-runtime integration tests. The local static page remains paused with unconfigured credentials.

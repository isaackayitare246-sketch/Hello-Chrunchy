import { createSubmitHandler } from '../_shared/gateway.mjs';

const env = {
  SUPABASE_URL: Deno.env.get('SUPABASE_URL') ?? '',
  SUPABASE_SERVICE_ROLE_KEY: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  RATE_LIMIT_HMAC_SECRET: Deno.env.get('RATE_LIMIT_HMAC_SECRET') ?? '',
  TURNSTILE_SECRET_KEY: Deno.env.get('TURNSTILE_SECRET_KEY') ?? '',
  ORDERING_ALLOWED_ORIGIN: Deno.env.get('ORDERING_ALLOWED_ORIGIN') ?? ''
};
Deno.serve(createSubmitHandler({ env }));

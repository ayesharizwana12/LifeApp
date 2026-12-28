import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { codeFor } from './mail';

/**
 * A freshly started local server sends its built-in email, which has no code in it, until it has loaded ours.
 * That takes some seconds, so wait for a real email with a code before the first test.
 */
export default async function ready() {
  const url = process.env.TEST_SUPABASE_URL ?? 'http://127.0.0.1:54321';
  const key = process.env.TEST_SUPABASE_KEY ?? 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH';
  const { auth } = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const until = Date.now() + 60_000;
  for (;;) {
    const email = `ready-${randomUUID()}@example.test`;
    try {
      const { error } = await auth.signUp({ email, password: randomUUID() });
      if (error) throw error;
      await codeFor(email, 'Your confirmation code', 10);
      return;
    } catch (e) {
      if (Date.now() > until) throw new Error('The local server is not sending sign-up codes. Is `npm run db:start` running?', { cause: e });
      await new Promise(r => setTimeout(r, 1000));
    }
  }
}

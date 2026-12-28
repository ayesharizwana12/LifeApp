import { readdirSync, readFileSync } from 'node:fs';

test('the setup file has every migration as it is now', () => {
  const setup = readFileSync('supabase/setup.sql', 'utf8');
  for (const f of readdirSync('supabase/migrations')) {
    expect(setup).toContain(readFileSync(`supabase/migrations/${f}`, 'utf8').trim());
    expect(setup).toContain(`('${f.split('_')[0]}'`);
  }
});

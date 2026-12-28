import { randomBytes } from 'node:crypto';
import { addressOf, cleanCode, groupCode, idOf, newKey, randomCode } from '@/domain/codes';

test('a key survives being written by hand, and names its owner', () => {
  const key = newKey(randomBytes);
  expect(key).toMatch(/^[A-HJKMNP-TV-Z2-9]{20}$/);
  const written = ` ${groupCode(key).toLowerCase().replace(/-/g, ' ')} `;
  expect(cleanCode(written)).toBe(key);
  expect(addressOf(written)).toBe(addressOf(key));
  expect(newKey(randomBytes, idOf(addressOf(key))!).slice(0, 6)).toBe(key.slice(0, 6));
  expect(idOf('someone@gmail.com')).toBeNull();
});
test('bytes that would favour some letters are thrown away', () => {
  let n = 0;
  expect(randomCode(3, k => Uint8Array.from({ length: k }, () => [255, 240, 0, 29, 30, 1][n++ % 6]!))).toBe('A9A');
});

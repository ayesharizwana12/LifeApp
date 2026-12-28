/** No I, L, O, U, 0 or 1, so a code read out loud or copied by hand is hard to get wrong. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';
export const KEY_LENGTH = 20;
const ID_LENGTH = 6;

export const cleanCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const groupCode = (s: string) => cleanCode(s).match(/.{1,5}/g)?.join('-') ?? '';
/** Every letter is equally likely: a byte that would favour the first letters is thrown away. */
export function randomCode(length: number, bytes: (n: number) => Uint8Array): string {
  let out = '';
  while (out.length < length) for (const b of bytes(length)) if (b < 240 && out.length < length) out += ALPHABET[b % 30];
  return out;
}
/** A key is one person's way back in. Its first 6 letters say who they are, and the other 14 are the secret. */
export const newKey = (bytes: (n: number) => Uint8Array, id = randomCode(ID_LENGTH, bytes)) => cleanCode(id) + randomCode(KEY_LENGTH - ID_LENGTH, bytes);
export const addressOf = (key: string) => `p-${cleanCode(key).slice(0, ID_LENGTH).toLowerCase()}@people.invalid`;
export const idOf = (address: string) => /^p-(\w{6})@people\.invalid$/.exec(address)?.[1]?.toUpperCase() ?? null;

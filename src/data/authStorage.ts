import * as SecureStore from 'expo-secure-store';

/** Some phones refuse values above about 2 KB, and a session is larger, so it is stored in pieces. */
const SIZE = 1800;
const name = (key: string, i: number) => `${key.replace(/[^\w.-]/g, '_')}.${i}`;
export const authStorage = {
  async getItem(key: string): Promise<string | null> {
    let out = '';
    for (let i = 0; ; i++) {
      const part = await SecureStore.getItemAsync(name(key, i));
      if (part === null) return i === 0 ? null : out;
      out += part;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    await this.removeItem(key);
    for (let i = 0; i * SIZE < value.length; i++) await SecureStore.setItemAsync(name(key, i), value.slice(i * SIZE, (i + 1) * SIZE));
  },
  async removeItem(key: string): Promise<void> {
    for (let i = 0; (await SecureStore.getItemAsync(name(key, i))) !== null; i++) await SecureStore.deleteItemAsync(name(key, i));
  },
};

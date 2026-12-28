const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

/** Without a server the app runs in on-device mode: tracking works, accounts and circles are not offered. */
export const server = url && key ? { url, key } : null;

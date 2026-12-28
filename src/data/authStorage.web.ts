/** The browser has no secure store. The web build is for testing and previews. */
export const authStorage = typeof window === 'undefined' ? undefined : window.localStorage;

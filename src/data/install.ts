/** Only the website version has to be added to a Home Screen by hand. */
export const needsInstall = () => false;
export const siteAddress = () => process.env.EXPO_PUBLIC_SITE_URL ?? null;
export const canShare = true;

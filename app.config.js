// GitHub Pages serves the site from a folder named after the repository, so the website build needs to know that folder.
module.exports = ({ config }) => ({ ...config, experiments: { ...config.experiments, baseUrl: process.env.BASE_PATH ?? '' } });

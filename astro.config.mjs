import { defineConfig } from 'astro/config';

// Served from GitHub Pages under the repository name. Change `site` and drop
// `base` when the site moves to its own domain.
export default defineConfig({
  site: 'https://thomasbass26-del.github.io',
  base: '/indigooak-site-mockup',
  trailingSlash: 'always',
  build: { format: 'directory' },
});

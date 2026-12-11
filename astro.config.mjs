import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

import sitemap from '@astrojs/sitemap';

// GitHub Pages: set SITE_URL (e.g. https://giulianotesta.github.io) and, for a project repo,
// BASE_PATH (e.g. /portfolio). For a <user>.github.io repo or a custom domain leave BASE_PATH unset.
export default defineConfig({
  site: process.env.SITE_URL || 'https://giulianotesta.github.io',
  // a <user>.github.io repo is served from the root
  base: !process.env.BASE_PATH || process.env.BASE_PATH.endsWith('.github.io') ? '/' : process.env.BASE_PATH,
  trailingSlash: 'ignore',
  // React only hydrates the stack carousel island
  integrations: [react(), sitemap()],
  // three.js is lazy-loaded only for the hero monogram
  vite: { build: { chunkSizeWarningLimit: 700 } },
});
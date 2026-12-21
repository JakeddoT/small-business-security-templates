import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://cyberchecklists.com',
  build: { format: 'file', inlineStylesheets: 'always' },
  compressHTML: false,
});

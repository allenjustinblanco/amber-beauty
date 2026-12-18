import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://allenjustinblanco.github.io',
  base: '/amber-beauty',
  integrations: [react()],
  build: {
    inlineStylesheets: 'auto',
  },
});

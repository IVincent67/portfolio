import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://ian.geyrozaga.workers.dev',
  build: { inlineStylesheets: 'auto' },
  vite: { build: { target: ['chrome90', 'edge90', 'firefox90', 'safari14'], cssTarget: ['chrome90', 'edge90', 'firefox90', 'safari14'] } },
});

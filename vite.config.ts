/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [react()],
  // Uma página por idioma (/ e /en/), como o Google recomenda: cada uma com o seu lang, título e hreflang.
  build: {
    rollupOptions: {
      input: { pt: resolve(__dirname, 'index.html'), en: resolve(__dirname, 'en/index.html') }
    }
  },
  test: { environment: 'node' }
});

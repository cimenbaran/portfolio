import { statSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { approvedCvPath } from './src/content/contact';
import { staticMuseumIndex } from './src/content/static-index';

const approvedCvFile = new URL(`./public/${approvedCvPath}`, import.meta.url);
const hasApprovedCv =
  statSync(approvedCvFile, { throwIfNoEntry: false })?.isFile() ?? false;

export default defineConfig({
  base: './',
  plugins: [react(), staticMuseumIndex(hasApprovedCv)],
  define: { __MUSEUM_HAS_APPROVED_CV__: JSON.stringify(hasApprovedCv) },
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) return 'three';
          if (id.includes('/node_modules/postprocessing/'))
            return 'postprocessing';
        },
      },
    },
  },
});

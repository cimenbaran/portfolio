import { defineConfig } from 'vite'

export default defineConfig({
  // In GitHub Actions, VITE_BASE_PATH is set to /<repo-name>/ automatically.
  // Locally it falls back to '/' so `npm run dev` still works.
  base: process.env.VITE_BASE_PATH || '/',
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// W dev API i SPA mają wspólną domenę dzięki proxy (ciasteczko sesji i CSRF działają jak na produkcji).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:8080' },
  },
})

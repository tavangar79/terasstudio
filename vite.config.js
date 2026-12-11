import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// In development (npm run dev) the API calls are forwarded to the Express server on port 4000.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') }, // import Button from '@/components/ui/button'
  },
  build: { chunkSizeWarningLimit: 2000 }, // admin panel: one bundle is fine
  server: {
    port: 5173,
    host: true, // so you can open it from your phone on the same Wi-Fi (for the QR scanner)
    proxy: {
      '/api': 'http://localhost:4000',
      '/webhook': 'http://localhost:4000',
    },
  },
});

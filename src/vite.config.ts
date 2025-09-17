import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./"),
    },
  },
  define: {
    global: 'globalThis',
  },
  server: {
    host: true,
    port: 3000,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          supabase: ['@supabase/supabase-js'],
          solana: ['@solana/wallet-adapter-phantom', '@solana/web3.js'],
          ui: ['lucide-react', 'qrcode'],
        },
      },
    },
  },
  optimizeDeps: {
    include: [
      '@solana/wallet-adapter-phantom',
      '@solana/web3.js',
      '@supabase/supabase-js',
      'qrcode'
    ],
    exclude: ['sonner@2.0.3']
  },
})
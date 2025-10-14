import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      plugins: [
        react()
      ],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      },
      build: {
        commonjsOptions: {
          // This will properly handle the "use client" directive
          transformMixedEsModules: true
        },
        rollupOptions: {
          output: {
            manualChunks: {
              // Split vendor chunks for better caching
              'vendor': ['react', 'react-dom'],
              'framer': ['framer-motion'],
              'charts': ['recharts'],
              'date': ['date-fns'],
              'supabase': ['@supabase/supabase-js', '@supabase/gotrue-js']
            }
          }
        },
        // Increase the warning limit to reduce noise during development
        chunkSizeWarningLimit: 1000
      }
    };
});

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';
import {prerender} from './prerender/plugin';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  return {
    base: '/',
    plugins: [react(), tailwindcss(), prerender({apiUrl: env.VITE_API_URL || ''})],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY || ""),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      // Enable CSS code splitting so only the styles needed per page are loaded
      cssCodeSplit: true,
      rollupOptions: {
        output: {
          // Served from a new folder because the edge cached HTML under old asset URLs
          // during the switch away from the SPA catch-all redirect.
          entryFileNames: 'assets/v2/[name]-[hash].js',
          chunkFileNames: 'assets/v2/[name]-[hash].js',
          assetFileNames: 'assets/v2/[name]-[hash][extname]',
          manualChunks(id) {
            // Split heavy animation library into its own chunk
            if (id.includes('node_modules/motion') || id.includes('node_modules/framer-motion')) {
              return 'motion';
            }
            // Radix UI components into their own chunk
            if (id.includes('node_modules/@radix-ui') || id.includes('node_modules/@base-ui')) {
              return 'ui';
            }
            // Form-only libraries — not needed until a dialog opens
            if (id.includes('node_modules/zod') || id.includes('node_modules/react-hook-form') || id.includes('node_modules/@hookform')) {
              return 'forms';
            }
            // React DOM is the heaviest individual vendor — isolate it for caching
            if (id.includes('node_modules/react-dom')) {
              return 'react-dom';
            }
            // React core
            if (id.includes('node_modules/react/') || id.includes('node_modules/react-is') || id.includes('node_modules/scheduler')) {
              return 'react';
            }
            // All other node_modules
            if (id.includes('node_modules')) {
              return 'vendor';
            }
          }
        }
      }
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Required for SPA path routing (serves index.html for any unmatched route)
      historyApiFallback: true,
    },
  };
});

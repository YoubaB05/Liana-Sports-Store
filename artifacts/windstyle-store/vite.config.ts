import path from 'path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

import runtimeErrorOverlay from '@replit/vite-plugin-runtime-error-modal';

const workspaceRoot = path.resolve(import.meta.dirname, '..', '..');

export default defineConfig(async ({ mode }) => {
  const env = { ...loadEnv(mode, workspaceRoot, ''), ...process.env };
  const rawPort = env.FRONTEND_PORT || env.PORT;

  if (!rawPort) {
    throw new Error(
      'FRONTEND_PORT or PORT environment variable is required but was not provided.',
    );
  }

  const port = Number(rawPort);

  if (Number.isNaN(port) || port <= 0) {
    throw new Error(`Invalid frontend port value: "${rawPort}"`);
  }

  const basePath = env.BASE_PATH;

  if (!basePath) {
    throw new Error(
      'BASE_PATH environment variable is required but was not provided.',
    );
  }

  return {
    base: basePath,
    envDir: workspaceRoot,
    define: {
      __ENV_TIKTOK_PIXEL_ID__: JSON.stringify(
        (env.VITE_TIKTOK_PIXEL_ID || env.TIKTOK_PIXEL_ID || '').trim(),
      ),
      __ENV_META_PIXEL_ID__: JSON.stringify(
        (env.VITE_META_PIXEL_ID || env.META_PIXEL_ID || '').trim(),
      ),
    },
    plugins: [
      react(),
      tailwindcss(),
      runtimeErrorOverlay(),
      ...(env.NODE_ENV !== 'production' && env.REPL_ID !== undefined
        ? [
            await import('@replit/vite-plugin-cartographer').then((m) =>
              m.cartographer({
                root: path.resolve(import.meta.dirname, '..'),
              }),
            ),
            await import('@replit/vite-plugin-dev-banner').then((m) =>
              m.devBanner(),
            ),
          ]
        : []),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, 'src'),
        '@assets': path.resolve(
          import.meta.dirname,
          '..',
          '..',
          'attached_assets',
        ),
      },
      dedupe: ['react', 'react-dom'],
    },
    root: path.resolve(import.meta.dirname),
    build: {
      outDir: path.resolve(import.meta.dirname, 'dist/public'),
      emptyOutDir: true,
    },
    server: {
      port,
      strictPort: true,
      host: '0.0.0.0',
      proxy: {
        '/api': {
          target: env.API_ORIGIN || 'http://localhost:5000',
          changeOrigin: true,
        },
      },
      allowedHosts: true,
      fs: {
        strict: true,
      },
    },
    preview: {
      port,
      host: '0.0.0.0',
      allowedHosts: true,
    },
  };
});

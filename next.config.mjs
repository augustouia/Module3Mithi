/** @type {import('next').NextConfig} */
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  output: 'standalone',
  distDir: '.next',
  // Webpack aliases for path resolution
  webpack: (config, { isServer }) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      '@': resolve(__dirname),
      '@shared': resolve(__dirname, 'SHARED'),
      '@lib': resolve(__dirname, 'lib'),
      '@components': resolve(__dirname, 'UI/components'),
      '@hooks': resolve(__dirname, 'UI/src/hooks'),
      '@/db/': resolve(__dirname, 'lib/db/'),
      '@/lib/auth/': resolve(__dirname, 'lib/auth/'),
      '@/lib/wms/': resolve(__dirname, 'lib/wms/'),
      '@/components/layout/': resolve(__dirname, 'UI/components/layout/'),
      '@/components/shared/': resolve(__dirname, 'UI/components/shared/'),
      '@/components/features/': resolve(__dirname, 'UI/components/features/'),
      '@/components/ui/': resolve(__dirname, 'UI/src/components/ui/'),
      '@/features/': resolve(__dirname, 'UI/features/'),
      '@/features/src/': resolve(__dirname, 'UI/src/features/'),
      '@/app/actions/': resolve(__dirname, 'app/actions/'),
    };

    // Handle node: imports (e.g., node:crypto, node:diagnostics_channel from mysql2)
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        crypto: require.resolve('crypto-browserify'),
        stream: require.resolve('stream-browserify'),
        buffer: require.resolve('buffer'),
        util: require.resolve('util'),
        process: require.resolve('process/browser'),
      };
    }

    // Handle node: protocol imports
    config.resolve.plugins = config.resolve.plugins || [];
    config.resolve.plugins.push({
      apply(resolver) {
        resolver.ensureHook('resolve')
          .tapAsync('NodeProtocolPlugin', (request, resolveContext, callback) => {
            if (request.request && request.request.startsWith('node:')) {
              const modifiedRequest = { ...request, request: request.request.slice(5) };
              return resolver.doResolve(
                resolver.ensureHook('resolve'),
                modifiedRequest,
                'Resolved node: protocol',
                resolveContext,
                callback
              );
            }
            callback();
          });
      },
    });

    return config;
  },
}

export default nextConfig
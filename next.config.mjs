/** @type {import('next').NextConfig} */
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { createRequire } from 'module';

const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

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
    // Apply fallbacks for both server and client to handle node: protocol
    config.resolve.fallback = {
      ...config.resolve.fallback,
      crypto: require.resolve('crypto-browserify'),
      stream: require.resolve('stream-browserify'),
      buffer: require.resolve('buffer'),
      util: require.resolve('util'),
      process: require.resolve('process/browser'),
    };

    // Use resolve.alias to handle node: protocol for client
    if (!isServer) {
      config.resolve.alias = {
        ...config.resolve.alias,
        'node:crypto': require.resolve('crypto-browserify'),
        'node:stream': require.resolve('stream-browserify'),
        'node:buffer': require.resolve('buffer'),
        'node:util': require.resolve('util'),
        'node:process': require.resolve('process/browser'),
        'node:diagnostics_channel': false,
      };
    }

    // For server, use externals to not bundle node: modules
    if (isServer) {
      config.externals = config.externals || [];
      config.externals.push({
        'node:crypto': 'commonjs node:crypto',
        'node:diagnostics_channel': 'commonjs node:diagnostics_channel',
        'node:stream': 'commonjs node:stream',
        'node:buffer': 'commonjs node:buffer',
        'node:util': 'commonjs node:util',
        'node:process': 'commonjs node:process',
      });
    }

    return config;
  },
}

export default nextConfig
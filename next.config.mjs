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
  webpack: (config) => {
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
    };
    return config;
  },
}

export default nextConfig
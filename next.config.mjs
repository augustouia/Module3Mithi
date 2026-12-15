/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  output: 'standalone',
  distDir: '.next',
  // Disable Turbopack to use webpack config with aliases
  // transpilePackages: ['@shared', '@lib', '@components', '@hooks'],
  // Webpack aliases for path resolution
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      '@': require('path').resolve(__dirname),
      '@shared': require('path').resolve(__dirname, 'SHARED'),
      '@lib': require('path').resolve(__dirname, 'lib'),
      '@components': require('path').resolve(__dirname, 'UI/components'),
      '@hooks': require('path').resolve(__dirname, 'UI/src/hooks'),
    };
    return config;
  },
}

export default nextConfig
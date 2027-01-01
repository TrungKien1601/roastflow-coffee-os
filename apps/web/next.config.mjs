/** @type {import('next').NextConfig} */
const apiBase = (process.env.API_INTERNAL_URL || 'http://127.0.0.1:4000').replace(/\/+$/, '');

const nextConfig = {
  transpilePackages: ['@roastflow/shared'],
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: `${apiBase}/api/v1/:path*`,
      },
      {
        source: '/api-docs',
        destination: `${apiBase}/docs`,
      },
      {
        source: '/api-docs/:path*',
        destination: `${apiBase}/docs/:path*`,
      },
    ];
  },
};

export default nextConfig;

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['three'],
  output: 'docs',
  distDir: 'export',
  trailingSlash: true,
  // Optional: required if you use the <Image /> component without a custom loader
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
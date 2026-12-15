/** @type {import('next').NextConfig} */
const nextConfig = {
    output: 'export',
  transpilePackages: ['three'],
   build: {
  dir: out;
   }
      trailingSlash: true, 
   
  // Optional: required if you use the <Image /> component without a custom loader
  images: {
    unoptimized: true,
  },
};

export default nextConfig;

// apps/web/next.config.mjs
/** @type {import('next').NextConfig} */
const nextConfig = {
  // The shared package is plain ESM source in the monorepo.
  transpilePackages: ['@qup-space/shared'],
  reactStrictMode: true,
};

export default nextConfig;

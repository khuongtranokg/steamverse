import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@steamverse/shared', '@steamverse/core-engine'],
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone', // build ringkas untuk Docker
  allowedDevOrigins: ['127.0.0.1'],
  experimental: {
    // izinkan upload gambar sampul (maks 4 MB + overhead form)
    serverActions: { bodySizeLimit: '5mb' },
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["pg", "twilio"],
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;

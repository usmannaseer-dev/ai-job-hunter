import type { NextConfig } from "next";

const apiProxyTarget =
  process.env.NEXT_PUBLIC_API_PROXY_TARGET || "http://localhost:5000/api";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiProxyTarget.replace(/\/$/, "")}/:path*`,
      },
    ];
  },
};

export default nextConfig;

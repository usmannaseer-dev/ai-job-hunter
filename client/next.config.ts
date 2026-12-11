import type { NextConfig } from "next";

const defaultProxyTarget =
  process.env.VERCEL === "1"
    ? "https://ai-job-hunter-4bim.vercel.app/api"
    : "http://localhost:5000/api";

const apiProxyTarget = process.env.NEXT_PUBLIC_API_PROXY_TARGET || defaultProxyTarget;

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

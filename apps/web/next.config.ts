import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  transpilePackages: ["@repo/api-client", "@repo/session-cookie", "@repo/ui"],
};

export default nextConfig;

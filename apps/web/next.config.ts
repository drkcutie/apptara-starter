import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  transpilePackages: ["@repo/api-client", "@repo/env", "@repo/ui"],
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // No advisory checks against npm and no nudges for agents to run `next upgrade`:
    // upgrades come only through Dependabot and the minimum release age (HARDENING.md).
    agentUpgrade: false,
  },
};

// Next.js requires a default export.
export default nextConfig;

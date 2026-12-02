import { existsSync } from "node:fs";
import { resolve } from "node:path";
import type { NextConfig } from "next";

// Config lives in the root .env, shared with the core scripts (STACK.md, Config).
// Variables already set in the environment win; the container gets them only from it.
const rootEnv = resolve(import.meta.dirname, "../../.env");
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

// Baseline browser protections; the why of each header lives in HARDENING.md.
const securityHeaders = [
  // Survey links carry tokens: the URL must never reach another site.
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  // A self-contained server for the container image (apps/web/Dockerfile).
  output: "standalone",
  // Trace from the monorepo root so workspace packages end up in the standalone output.
  outputFileTracingRoot: resolve(import.meta.dirname, "../.."),
  // Workspace packages ship TypeScript sources: Next.js compiles them with the app.
  transpilePackages: ["@fenix/core"],
  poweredByHeader: false,
  experimental: {
    // No advisory checks against npm and no nudges for agents to run `next upgrade`:
    // upgrades come only through Dependabot and the minimum release age (HARDENING.md).
    agentUpgrade: false,
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

// Next.js requires a default export.
export default nextConfig;

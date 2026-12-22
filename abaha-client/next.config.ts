import type { NextConfig } from "next";

// Uploaded images are served by the Express API from the root cdn-all-images/
// folder. Allow exactly that origin + path for next/image and nothing else.
const imageBaseUrl = new URL(process.env.NEXT_PUBLIC_IMAGE_URL ?? "http://localhost:5000/uploads");
const isLocalImageHost = ["localhost", "127.0.0.1", "[::1]"].includes(imageBaseUrl.hostname);

const nextConfig: NextConfig = {
  cacheComponents: true,
  experimental: {
    // Every prerendered page reads the CMS API. Fewer pages at a time keeps the
    // API (and its database) from queueing requests past their timeout, and a
    // page that still can't reach it is tried again instead of failing the build.
    staticGenerationMaxConcurrency: 2,
    staticGenerationRetryCount: 3,
  },
  partialPrefetching: true,
  // Tailwind is compiled by postcss.config.mjs, which webpack and Turbopack both read.
  images: {
    remotePatterns: [
      {
        protocol: imageBaseUrl.protocol.replace(":", "") as "http" | "https",
        hostname: imageBaseUrl.hostname,
        port: imageBaseUrl.port,
        pathname: `${imageBaseUrl.pathname.replace(/\/$/, "")}/**`,
        search: "",
      },
    ],
    // Next.js 16 blocks optimizing images from local IPs by default (SSRF
    // protection). Only relax that when the configured image host is this machine.
    dangerouslyAllowLocalIP: isLocalImageHost,
  },
};

export default nextConfig;

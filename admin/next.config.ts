import type { NextConfig } from "next";

// Uploaded images are served by the Express API from the root cdn-all-images/
// folder. Allow exactly that origin + path for next/image and nothing else.
const imageBaseUrl = new URL(process.env.NEXT_PUBLIC_IMAGE_URL ?? "http://localhost:5000/uploads");
const isLocalImageHost = ["localhost", "127.0.0.1", "[::1]"].includes(imageBaseUrl.hostname);

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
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

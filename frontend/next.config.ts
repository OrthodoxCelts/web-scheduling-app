import type { NextConfig } from "next";

// The browser talks only to Next.js; /api/* is proxied to the Spring Boot service.
// This avoids CORS and lets the backend URL be configured at deploy time.
const backendUrl = process.env.BACKEND_URL ?? "http://localhost:8080";

const nextConfig: NextConfig = {
  output: "standalone",
  // Lets a phone on the same network open the development server.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "*.local"],
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backendUrl}/api/:path*` }];
  },
};

export default nextConfig;

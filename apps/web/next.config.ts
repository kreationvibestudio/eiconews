import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  trailingSlash: true,
  images: {
    remotePatterns: [
      { protocol: "http", hostname: "127.0.0.1", port: "1337", pathname: "/**" },
      { protocol: "http", hostname: "localhost", port: "1337", pathname: "/**" },
      { protocol: "https", hostname: "eiconews.com", pathname: "/**" },
    ],
  },
};

export default nextConfig;

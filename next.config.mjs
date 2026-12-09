import { BASE } from "./lib/base.js";

/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: BASE,
  // Links shared before the move (…vercel.app/?take=…) keep working: the query string is carried over.
  async redirects() {
    return [{ source: "/", destination: BASE, basePath: false, permanent: false }];
  },
};
export default nextConfig;

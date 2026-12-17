import { BASE } from "./lib/base.js";

/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: BASE,
  // The checker draws figures as pictures on the server (lib/figurePng.js): resvg is a native package, and it
  // needs the font file and the young-class drawings inside the server functions.
  serverExternalPackages: ["@resvg/resvg-js"],
  outputFileTracingIncludes: { "/*": ["./public/fonts/LiberationSerif-Regular.ttf", "./public/drawn/*.json"] },
  // Links shared before the move (…vercel.app/?take=…) keep working: the query string is carried over.
  async redirects() {
    return [{ source: "/", destination: BASE, basePath: false, permanent: false }];
  },
};
export default nextConfig;

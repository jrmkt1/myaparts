import type { NextConfig } from "next";

const CLOUDINARY_TRANSFORM =
  "https://res.cloudinary.com/dcmncdoyw/image/upload/c_pad,w_1000,h_1000,b_white,q_85/fl_relative,g_center,l_myaparts:watermark-logo,o_35,w_0.30";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "www.myaparts.com.br",
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: "/fotos-produtos/peca/:file",
        destination: `${CLOUDINARY_TRANSFORM}/v1/myaparts/produtos/:file`,
      },
      {
        source: "/fotos-produtos/:cldPath*",
        destination: `${CLOUDINARY_TRANSFORM}/:cldPath*`,
      },
    ];
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;

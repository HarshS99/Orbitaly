import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "**.bbci.co.uk" },
      { protocol: "https", hostname: "**.bbc.co.uk" },
      { protocol: "https", hostname: "ichef.bbci.co.uk" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "**.reuters.com" },
      { protocol: "https", hostname: "**.thehindu.com" },
      { protocol: "https", hostname: "**.ndtvimg.com" },
      { protocol: "https", hostname: "**.indianexpress.com" },
      { protocol: "https", hostname: "**.livemint.com" },
      { protocol: "https", hostname: "**.nasa.gov" },
    ],
    unoptimized: false,
  },
  poweredByHeader: false,
};

export default nextConfig;

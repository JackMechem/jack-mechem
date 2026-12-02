/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Screenshots normally live in public/. Ones uploaded through /admin are served
    // from Vercel Blob, and photos from Convex file storage, so next/image needs
    // permission to optimise images from there.
    remotePatterns: [
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
      { protocol: "https", hostname: "*.convex.cloud", pathname: "/api/storage/**" },
    ],
    // 75 everywhere, 90 for photos viewed large (components/photos/PhotoViewer.tsx)
    qualities: [75, 90],
  },
  // Renamed projects: keep old case-study links working.
  async redirects() {
    return [{ source: "/work/fermata", destination: "/work/marbble", permanent: true }];
  },
};

module.exports = nextConfig;

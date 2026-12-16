/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverComponentsExternalPackages: ['postgres'],
    // Sunucusuz ortamda (Vercel) soru bankası dosyaları da fonksiyon paketine eklenir.
    outputFileTracingIncludes: {
      '/**': ['./data/quizler/**/*'],
    },
  },
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '**' }],
  },
};

export default nextConfig;

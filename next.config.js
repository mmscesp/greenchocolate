/** @type {import('next').NextConfig} */
const allowedServerActionOrigins = (process.env.SERVER_ACTION_ALLOWED_ORIGINS || '')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);

const nextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins: allowedServerActionOrigins,
      bodySizeLimit: '64kb',
    },
  },
  images: {
    unoptimized: false,
    // Optimised variants are cached for a year: source images use content-hashed URLs, so a changed
    // photo gets a new URL. Keeps Netlify Image CDN hits warm and Supabase egress near zero.
    minimumCacheTTL: 31536000,
    qualities: [50, 68, 72, 74, 75, 78, 80, 82, 85, 88, 90],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.pexels.com',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        // Supabase Storage public bucket for imported club photos (scripts/import-barcelona-directory.ts).
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/club-photos/**',
      },
    ],
  },
  async headers() {
    const isDevelopment = process.env.NODE_ENV !== 'production';
    const csp = [
      "default-src 'self'",
      "base-uri 'self'",
      "frame-ancestors 'none'",
      "form-action 'self'",
      `script-src 'self' 'unsafe-inline' ${isDevelopment ? "'unsafe-eval' " : ''}https://challenges.cloudflare.com https://www.googletagmanager.com https://tagassistant.google.com`,
      "style-src 'self' 'unsafe-inline' https:",
      "img-src 'self' data: blob: https:",
      "media-src 'self' data: blob: https:",
      "font-src 'self' data: https:",
      "connect-src 'self' https: wss:",
      // MapLibre GL runs its tile parser in a blob: web worker (OpenFreeMap vector tiles).
      "worker-src 'self' blob:",
      "child-src 'self' blob:",
      "frame-src 'self' https://challenges.cloudflare.com https://www.googletagmanager.com https://tagassistant.google.com",
      "object-src 'none'",
      'upgrade-insecure-requests',
    ].join('; ');

    const longCache = [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=31536000' }];
    return [
      // Public images/video rarely change: cache 30 days in browsers/CDN, serve stale while refreshing.
      { source: '/images/:path*', headers: longCache },
      { source: '/videos/:path*', headers: longCache },
      {
        source: '/:path*',
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains; preload',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Content-Security-Policy',
            value: csp,
          },
        ],
      },
    ];
  },
  async redirects() {
    // Clubs removed on 2026-11-30 (verified against Google): duplicates -> the surviving club,
    // closed / non-existent listings -> the directory. Permanent, so their search equity is kept.
    const removedClubs = {
      'hash-social-club-barcelona': 'clubs/dragon-club-barcelona',
      'bulldog-barcelona': 'clubs/the-corner-social-club-barcelona',
      'haze-social-club-barcelona': 'clubs/cookies-weed-club-barcelona',
      'jungle-haze-barcelona': 'clubs/jungle-haze-club-barcelona',
      'asociacion-senzi-barcelona': 'clubs/club-tulipan-barcelona',
      'hollyweed-weed-club-barcelona': 'spain/barcelona/clubs',
      'sensi-social-club-barcelona': 'spain/barcelona/clubs',
      'abcda-barcelona': 'spain/barcelona/clubs',
      'alcatraz-barcelona-barcelona': 'spain/barcelona/clubs',
      'smoke-green-barcelona': 'spain/barcelona/clubs',
      'la-maria-gracia-club-barcelona': 'spain/barcelona/clubs',
      'la-cima-club-gracia-barcelona': 'spain/barcelona/clubs',
      'pengz-barcelona': 'spain/barcelona/clubs',
      'weed-shop-barcelona': 'spain/barcelona/clubs',
    };
    const removedClubRedirects = Object.entries(removedClubs).map(([slug, target]) => ({
      source: `/:lang(en|es|fr|de)/clubs/${slug}`,
      destination: `/:lang/${target}`,
      permanent: true,
    }));
    return [
      ...removedClubRedirects,
      {
        source: '/learn',
        destination: '/editorial',
        permanent: true,
      },
      {
        source: '/learn/:path*',
        destination: '/editorial/:path*',
        permanent: true,
      },
      {
        source: '/blog',
        destination: '/editorial',
        permanent: true,
      },
      {
        source: '/blog/:path*',
        destination: '/editorial/:path*',
        permanent: true,
      },
      {
        source: '/:lang(en|es|fr|de)/learn',
        destination: '/:lang/editorial',
        permanent: true,
      },
      {
        source: '/:lang(en|es|fr|de)/learn/:path*',
        destination: '/:lang/editorial/:path*',
        permanent: true,
      },
      {
        source: '/:lang(en|es|fr|de)/blog',
        destination: '/:lang/editorial',
        permanent: true,
      },
      {
        source: '/:lang(en|es|fr|de)/blog/:path*',
        destination: '/:lang/editorial/:path*',
        permanent: true,
      },
    ];
  },
};

module.exports = nextConfig;

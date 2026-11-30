// Next.js Proxy for Session Management, Route Protection & i18n
// Supabase Auth Integration + Locale Detection
// Updated to use modern @supabase/ssr cookie API (setAll/getAll pattern)

import { type NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { isLocale } from '@/lib/i18n-config';
import { getCanonicalHostRedirectUrl, getLocale } from '@/lib/request-routing';
import { isBlockedBot } from '@/lib/bots';

function getLocaleFromPathname(pathname: string): string | null {
  const firstSegment = pathname.split('/')[1];
  if (firstSegment && isLocale(firstSegment)) {
    return firstSegment;
  }
  return null;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Bandwidth scrapers that ignore robots.txt get a cheap 403 before any other work.
  if (isBlockedBot(request.headers.get('user-agent'))) {
    return new NextResponse('Forbidden', { status: 403, headers: { 'Cache-Control': 'public, max-age=86400' } });
  }

  // Canonical host: apex / http → https://www in a single 301 (locale added in the same hop).
  const canonicalHostRedirect = getCanonicalHostRedirectUrl(request);
  if (canonicalHostRedirect) {
    const firstPathSegment = pathname.split('/')[1] ?? '';
    const needsLocale =
      !pathname.startsWith('/api') &&
      !isLocale(firstPathSegment) &&
      !/^[a-z]{2}$/i.test(firstPathSegment) &&
      !/\.[a-z0-9]+$/i.test(pathname);
    if (needsLocale) {
      canonicalHostRedirect.pathname = `/${getLocale(request)}${pathname === '/' ? '' : pathname}`;
    }
    return NextResponse.redirect(canonicalHostRedirect, 301);
  }

  const isSeoDiscoveryPath =
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml' ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/llms.txt' ||
    pathname === '/llms-full.txt' ||
    pathname.startsWith('/.well-known/');

  if (isSeoDiscoveryPath) {
    return NextResponse.next({
      request: { headers: request.headers },
    });
  }

  // Check if this is an API route - skip locale handling for API
  if (pathname.startsWith('/api')) {
    return NextResponse.next({
      request: { headers: request.headers },
    });
  }

  // Check if there is any supported locale in the pathname
  const pathnameLocale = getLocaleFromPathname(pathname);
  const pathnameIsMissingLocale = !pathnameLocale;
  const firstSegment = pathname.split('/')[1] ?? '';
  const hasLocaleLikePrefix = /^[a-z]{2}$/i.test(firstSegment);

  // Let invalid locale prefixes fall through to the App Router so [lang]/layout can 404 them.
  if (pathnameIsMissingLocale && hasLocaleLikePrefix) {
    return NextResponse.next({
      request: { headers: request.headers },
    });
  }

  // Redirect if there is no locale (and it's not an API/static route)
  if (pathnameIsMissingLocale) {
    const locale = getLocale(request);
    const localizedPath = pathname === '/' ? `/${locale}` : `/${locale}${pathname.startsWith('/') ? '' : '/'}${pathname}`;
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = localizedPath;

    // Temporary (307): the target depends on Accept-Language / NEXT_LOCALE.
    const localeRedirect = NextResponse.redirect(redirectUrl, 307);
    localeRedirect.headers.set('Vary', 'Accept-Language, Cookie');
    return localeRedirect;
  }

  const localizedPathname = pathnameLocale
    ? pathname.replace(new RegExp(`^/${pathnameLocale}`), '') || '/'
    : pathname;

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-scm-locale', pathnameLocale);

  let response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  // Refresh session if expired
  const { data: { user } } = await supabase.auth.getUser();

  // Protected routes (require authentication)
  const protectedRoutes = [
    '/profile',
    '/account/requests',
  ];

  // Role-scoped routes
  const adminRoutes = ['/admin'];
  const clubPanelRoutes = ['/club-panel/dashboard'];
  const adminAuthRoutes = ['/admin/login'];

  const isProtected = protectedRoutes.some(route => localizedPathname.startsWith(route));
  const isAdminRoute = adminRoutes.some(route => localizedPathname.startsWith(route));
  const isClubPanelRoute = clubPanelRoutes.some(route => localizedPathname.startsWith(route));
  const isAdminAuthRoute = adminAuthRoutes.some(route => localizedPathname.startsWith(route));

  // Protect authenticated routes
  const shouldProtectRoute =
    isProtected ||
    isClubPanelRoute ||
    (isAdminRoute && !isAdminAuthRoute);

  if (shouldProtectRoute) {
    if (!user) {
      // Determine which login page to use
      const loginPath = localizedPathname.startsWith('/admin')
        ? '/admin/login'
        : localizedPathname.startsWith('/club-panel') 
        ? '/club-panel/login' 
        : '/account/login';
        
      const loginUrl = new URL(`/${pathnameLocale}${loginPath}`, request.url);
      loginUrl.searchParams.set('redirect', localizedPathname);
      return NextResponse.redirect(loginUrl);
    }

    // Check admin role for admin routes
    if (isAdminRoute || isClubPanelRoute) {
      const { data: profile } = await supabase
        .from('Profile')
        .select('role')
        .eq('authId', user.id)
        .single();

      // Strict ADMIN-only for /admin/**
      if (isAdminRoute && (!profile || profile.role !== 'ADMIN')) {
        return NextResponse.redirect(new URL(`/${pathnameLocale}`, request.url));
      }

      // CLUB_ADMIN or ADMIN for /club-panel/**
      if (
        isClubPanelRoute &&
        (!profile || (profile.role !== 'ADMIN' && profile.role !== 'CLUB_ADMIN'))
      ) {
        return NextResponse.redirect(new URL(`/${pathnameLocale}`, request.url));
      }
    }
  }

  // Redirect authenticated users away from auth pages
  const authRoutes = ['/club-panel/login', '/club-panel/signup', '/account/login', '/account/register', '/admin/login'];
  if (authRoutes.some(route => localizedPathname.startsWith(route)) && user) {
    // Get user role to redirect appropriately
    const { data: profile } = await supabase
      .from('Profile')
      .select('role')
      .eq('authId', user.id)
      .single();

    const role = profile?.role || 'USER';
    let landingPage = `/${pathnameLocale}`;
    
    if (localizedPathname.startsWith('/admin/login')) {
      landingPage = role === 'ADMIN' ? `/${pathnameLocale}/admin` : `/${pathnameLocale}`;
    } else if (role === 'CLUB_ADMIN') {
      landingPage = `/${pathnameLocale}/club-panel/dashboard`;
    } else if (role === 'ADMIN') {
      landingPage = `/${pathnameLocale}/admin`;
    }

    return NextResponse.redirect(new URL(landingPage, request.url));
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|manifest.webmanifest|llms.txt|llms-full.txt|\\.well-known(?:/.*)?|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|mp4|webm|mov|ogg)$).*)',
  ],
};



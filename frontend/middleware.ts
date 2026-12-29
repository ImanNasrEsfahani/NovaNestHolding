import { NextResponse, type NextRequest } from 'next/server';
import { cookieName } from './app/i18n/setting';
import { resolvePublicRoute } from './utils/publicRoutes';
import { errorLanguage, renderNotFoundDocument } from './utils/errorPage';

export const config = {
  // Exempt only Next.js runtime infrastructure. The separate Django host
  // serves the API; this frontend has no /api route handlers.
  // Bare /api, /static and /_next must not fall through to the [lang] page.
  matcher: ['/((?!_next/static(?:/|$)|_next/image(?:/|$)|_next/data(?:/|$)|_next/webpack-hmr(?:/|$)).*)'],
};

const rootAssets = new Set([
  '/robots.txt', '/sitemap.xml', '/manifest.json', '/browserconfig.xml',
  '/favicon.ico', '/favicon-16x16.png', '/favicon-32x32.png', '/favicon-96x96.png',
  '/apple-icon.png', '/apple-icon-precomposed.png',
  ...[57,60,72,76,114,120,144,152,180].map(size => `/apple-icon-${size}x${size}.png`),
  ...[36,48,72,96,144,192].map(size => `/android-icon-${size}x${size}.png`),
  ...[70,144,150,310].map(size => `/ms-icon-${size}x${size}.png`),
]);

function withSecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  return response;
}

function withLanguage(response: NextResponse, req: NextRequest, language: 'en' | 'fa'): NextResponse {
  if (req.cookies.get(cookieName)?.value !== language) {
    response.cookies.set(cookieName, language, { path: '/', sameSite: 'lax' });
  }
  return withSecurityHeaders(response);
}

export function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname;
  if (rootAssets.has(pathname)) return NextResponse.next();
  // Actual static file paths are served by Next.js (missing files get its 404).
  // Do not exempt arbitrary extensionless URLs under /static, since a route
  // such as /static/about-us could otherwise match the dynamic language root.
  if (/^\/static\/(?:fonts|images|logos|pdfs)\/.+\.[^/]+$/.test(pathname)) return NextResponse.next();
  const decision = resolvePublicRoute(pathname);
  if (decision.kind === 'page') return withLanguage(NextResponse.next(), req, decision.lang);
  if (decision.kind === 'redirect') {
    const target = req.nextUrl.clone();
    target.pathname = decision.path;
    return withLanguage(NextResponse.redirect(target, decision.status), req, 'en');
  }
  // A real HTTP 404, not a redirect or a soft 404. No user-controlled HTML.
  const body = renderNotFoundDocument(errorLanguage(pathname));
  return withSecurityHeaders(new NextResponse(req.method === 'HEAD' ? null : body, {
    status: 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Robots-Tag': 'noindex, nofollow',
      'Cache-Control': 'no-store',
    },
  }));
}

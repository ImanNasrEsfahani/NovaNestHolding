import { isPublicPersianAffiliatePath } from './publicLocalePolicy';

const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

if (!configuredSiteUrl && process.env.NODE_ENV === 'production') {
  throw new Error('NEXT_PUBLIC_SITE_URL must be configured in production');
}

export const SITE_URL = (configuredSiteUrl || 'http://localhost:3000').replace(/\/+$/, '');

const siteHostname = new URL(SITE_URL).hostname.toLowerCase().replace(/^www\./, '');
const absoluteHttpUrl = /^https?:\/\//i;
const protocolRelativeUrl = /^\/\//;
const hasScheme = /^[a-z][a-z\d+\-.]*:/i;

function isCurrentSite(hostname: string): boolean {
  return hostname.toLowerCase().replace(/^www\./, '') === siteHostname;
}

function normalizedPath(pathname: string): string {
  const path = pathname.replace(/\/{2,}/g, '/');
  return path.startsWith('/') ? path : `/${path}`;
}

function currentSiteUrlToPath(url: URL): string {
  return `${normalizedPath(url.pathname)}${url.search}${url.hash}`;
}

/** Same-origin links become relative; external URLs and special schemes stay unchanged. */
export function appHref(href: string): string {
  const value = href.trim();
  if (!value) return '/';
  if (value.startsWith('#') || value.startsWith('?')) return value;

  if (absoluteHttpUrl.test(value)) {
    try {
      const url = new URL(value);
      return isCurrentSite(url.hostname) ? currentSiteUrlToPath(url) : value;
    } catch {
      return value;
    }
  }

  if (protocolRelativeUrl.test(value)) {
    try {
      const url = new URL(`https:${value}`);
      return isCurrentSite(url.hostname) ? currentSiteUrlToPath(url) : value;
    } catch {
      return value;
    }
  }

  if (hasScheme.test(value)) return value;
  return `/${value.replace(/^\/+/, '')}`;
}

/** Public-page navigation without avoidable locale or legacy-route redirects.
 * Keep static assets, external URLs, query-only links and fragments unchanged.
 * Unknown page paths still go through the middleware allowlist (never silently
 * redirect them to the home page).
 */
export function localizedHref(href: string, lang: string = 'en'): string {
  const normalized = appHref(href);
  if (!normalized.startsWith('/') || normalized.startsWith('//')) return normalized;
  const splitAt = normalized.search(/[?#]/);
  const pathname = splitAt < 0 ? normalized : normalized.slice(0, splitAt);
  const suffix = splitAt < 0 ? '' : normalized.slice(splitAt);
  // Public files and technical endpoints must never receive a locale prefix.
  if (/^\/(?:static|_next|api)(?:\/|$)/.test(pathname) || /^\/[^/]+\.[^/]+$/.test(pathname)) return normalized;
  const requested = pathname === '/en' || pathname === '/fa' || /^\/(?:en|fa)\//.test(pathname)
    ? pathname : `/${lang === 'fa' ? 'fa' : 'en'}${pathname === '/' ? '' : pathname}`;
  const path = requested.replace(/\/$/, '');
  if (/^\/(?:en|fa)\/join-us$/.test(path)) return `/en/join-our-team${suffix}`;
  const destination = path === '/fa' || (path.startsWith('/fa/') && !isPublicPersianAffiliatePath(path))
    ? `/en${path.slice(3)}` : path;
  return `${destination}${suffix}`;
}

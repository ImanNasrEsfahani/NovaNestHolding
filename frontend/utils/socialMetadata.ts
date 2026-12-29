import { versionedAssetUrl } from './versionedAssetUrl';
import type { Metadata } from 'next';
import { SITE_URL } from '@/utils/site';
import { persianAffiliateSlugs } from '@/utils/publicRoutes';

/** Site-wide share-preview fallbacks; do not assign a page URL to the layout. */
export const DEFAULT_SITE_TITLE = 'NovaNest Holding';
export const DEFAULT_SITE_DESCRIPTION =
  'NovaNest Holding connects entrepreneurs, startups, investors, and partners through investment, acceleration, entrepreneurship, and business development opportunities.';
export const DEFAULT_SOCIAL_IMAGE = '/static/images/novanest-holding.png';

export function metadataLanguage(lang?: string): 'en' | 'fa' {
  return lang === 'fa' ? 'fa' : 'en';
}

export function metadataBrand(lang?: string): string {
  return metadataLanguage(lang) === 'fa' ? 'نووانست هلدینگ' : DEFAULT_SITE_TITLE;
}

type SocialImage = {
  url: string;
  width?: number;
  height?: number;
  alt?: string;
};

export type PageMetadataOptions = {
  title?: string | null;
  description?: string | null;
  socialTitle?: string | null;
  socialDescription?: string | null;
  image?: string | SocialImage | null;
  /** Canonical localized path, without query string or fragment. */
  path?: string;
  lang?: string;
  /** Only include languages whose URLs are actually publicly available. */
  languageAlternates?: Record<string, string>;
  twitterCard?: 'summary' | 'summary_large_image';
  robots?: Metadata['robots'];
};

function withFallback(value: string | null | undefined, fallback: string): string {
  return value?.trim() || fallback;
}

/** Clean and bound long biography/partner descriptions, not visible page text. */
export function summarizeMetadataText(value?: string | null, limit = 180): string {
  const text = (value || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&').replace(/&quot;/gi, '"').replace(/&apos;|&#39;|&rsquo;/gi, '’')
    .replace(/\s+/g, ' ').trim();
  if (text.length <= limit) return text;
  const prefix = text.slice(0, limit - 1);
  const boundary = prefix.lastIndexOf(' ');
  return `${(boundary > limit * 0.65 ? prefix.slice(0, boundary) : prefix).trimEnd()}…`;
}

// Verified dimensions of the current, dedicated affiliate sharing assets.
// New partner assets can supply their own dimensions, or omit them safely.
const AFFILIATE_IMAGE_DIMENSIONS: Record<string, { width: number; height: number }> = {
  '/static/images/affiliates/sama-owj-novanest-social-20261014.png': { width: 1200, height: 1200 },
  '/static/images/affiliates/gohar-afarinan-farda-novanest-social.png': { width: 1200, height: 1200 },
  '/static/images/affiliates/iran-job-logo.webp': { width: 1024, height: 1024 },
};

function resolveSocialImage(image: PageMetadataOptions['image'], alt: string, brand: string): SocialImage {
  const candidate = typeof image === 'string' ? { url: image, alt } : image;
  const url = candidate?.url?.trim();
  if (url) {
    try {
      const absolute = new URL(url, `${SITE_URL}/`);
      if (absolute.protocol === 'http:' || absolute.protocol === 'https:') {
        const knownDimensions = absolute.origin === new URL(SITE_URL).origin
          ? AFFILIATE_IMAGE_DIMENSIONS[absolute.pathname]
          : undefined;
        return { ...knownDimensions, ...candidate, url: absolute.origin === new URL(SITE_URL).origin
          ? new URL(versionedAssetUrl(`${absolute.pathname}${absolute.search}${absolute.hash}`), `${SITE_URL}/`).toString()
          : absolute.toString(), alt: candidate?.alt || alt };
      }
    } catch { /* fall back to the existing brand image */ }
  }
  return {
    url: new URL(versionedAssetUrl(DEFAULT_SOCIAL_IMAGE), `${SITE_URL}/`).toString(),
    width: 963,
    height: 963,
    alt: brand,
  };
}

/** Generate aligned SEO, Open Graph, Twitter and canonical metadata per URL. */
export function createPageMetadata(options: PageMetadataOptions = {}): Metadata {
  const lang = metadataLanguage(options.lang || options.path?.split('/')[1]);
  const brand = metadataBrand(lang);
  const fallbackDescription = lang === 'fa'
    ? 'نووانست هلدینگ با خدمات سرمایه‌گذاری، شتاب‌دهی، کارآفرینی و توسعه کسب‌وکار، کارآفرینان، استارتاپ‌ها، سرمایه‌گذاران و شرکای تجاری را به یکدیگر متصل می‌کند.'
    : DEFAULT_SITE_DESCRIPTION;
  const title = withFallback(options.title, brand);
  const description = withFallback(options.description, fallbackDescription);
  const socialTitle = withFallback(options.socialTitle, title);
  const socialDescription = withFallback(options.socialDescription, description);
  const image = resolveSocialImage(options.image, socialTitle, brand);
  const pageUrl = options.path ? new URL(options.path, `${SITE_URL}/`).toString() : undefined;
  const languages = options.languageAlternates && Object.fromEntries(
    Object.entries(options.languageAlternates).map(([key, path]) => [key, new URL(path, `${SITE_URL}/`).toString()]),
  );
  const alternateLocale = languages
    ? (['en', 'fa'] as const).filter((key) => key !== lang && key in languages)
        .map((key) => key === 'fa' ? 'fa_IR' : 'en_CA')
    : [];

  return {
    title,
    description,
    ...(pageUrl ? { alternates: { canonical: pageUrl, ...(languages ? { languages } : {}) } } : {}),
    openGraph: {
      title: socialTitle,
      description: socialDescription,
      siteName: brand,
      type: 'website',
      locale: lang === 'fa' ? 'fa_IR' : 'en_CA',
      ...(alternateLocale.length ? { alternateLocale } : {}),
      ...(pageUrl ? { url: pageUrl } : {}),
      images: [image],
    },
    twitter: {
      card: options.twitterCard || 'summary',
      title: socialTitle,
      description: socialDescription,
      images: [{ url: image.url, alt: image.alt }],
    },
    ...(options.robots !== undefined ? { robots: options.robots } : {}),
  };
}

/** Restrict schema-controlled affiliate social images to local public assets. */
export function safeSocialImage(path?: string | null): string | undefined {
  return path && /^\/static\/images\/[a-z0-9/_-]+\.(png|jpe?g|webp|svg)$/i.test(path) && !path.includes('..')
    ? path
    : undefined;
}

/** Prefer raster images for social crawlers, which may not render SVG logos. */
export function safeRasterSocialImage(path?: string | null): string | undefined {
  const safe = safeSocialImage(path);
  return safe && !/\.svg$/i.test(safe) ? safe : undefined;
}

/** These are the only bilingual affiliate profiles allowed by middleware.ts. */
export function affiliateProfileAlternates(slug: string): Record<string, string> | undefined {
  if (!persianAffiliateSlugs.has(slug)) return undefined;
  const path = `/affiliate/${encodeURIComponent(slug)}`;
  return { en: `/en${path}`, fa: `/fa${path}`, 'x-default': `/en${path}` };
}

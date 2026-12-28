import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/utils/site';

export default function robots(): MetadataRoute.Robots {
  return {
    // Keep page assets and noindex application pages crawlable. robots.txt is
    // not access control, and missing pages should return their actual 404.
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/admin/'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

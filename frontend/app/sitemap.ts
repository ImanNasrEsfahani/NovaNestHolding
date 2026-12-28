import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/utils/site';
import { englishIndexablePaths, persianIndexablePaths } from '@/utils/publicRoutes';

export default function sitemap(): MetadataRoute.Sitemap {
  // Only canonical, publicly accessible, indexable pages. Application forms
  // remain accessible but excluded because their metadata declares noindex.
  return Array.from(new Set([...englishIndexablePaths, ...persianIndexablePaths])).map(path => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: path === '/en' ? 'weekly' as const : 'monthly' as const,
    priority: path === '/en' ? 1 : path.startsWith('/en/profile/') ? 0.5 : 0.7,
  }));
}

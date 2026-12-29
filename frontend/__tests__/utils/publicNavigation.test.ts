import { localizedHref } from '@/utils/site';
import { englishIndexablePaths, persianIndexablePaths, resolvePublicRoute } from '@/utils/publicRoutes';
import { errorLanguage, renderNotFoundDocument, errorContactHref, errorHomeHref } from '@/utils/errorPage';

describe('public navigation', () => {
  it('links directly to published pages and preserves query strings and anchors', () => {
    expect(localizedHref('/', 'fa')).toBe('/en');
    expect(localizedHref('/fa/about-us#contact')).toBe('/en/about-us#contact');
    expect(localizedHref('/fa/join-us?source=menu')).toBe('/en/join-our-team?source=menu');
    expect(localizedHref('/fa/pnp/#pnp-application-form')).toBe('/en/pnp#pnp-application-form');
  });

  it('keeps the three bilingual affiliate profiles and their forms', () => {
    for (const slug of ['sama-owj-middle-east', 'gohar-afarinan-farda', 'iran-job']) {
      const profile = `/fa/affiliate/${slug}`;
      for (const path of [profile, `${profile}/apply`]) {
        expect(localizedHref(path)).toBe(path);
        expect(resolvePublicRoute(path)).toEqual({ kind: 'page', lang: 'fa' });
      }
    }
  });

  it('does not change external links, static files or non-navigation URLs', () => {
    for (const href of ['https://example.com/path', 'mailto:info@novanestholding.com',
      'tel:+17789865432', '/static/images/novanest-holding.png', '/robots.txt', '#contact', '?a=1']) {
      expect(localizedHref(href, 'fa')).toBe(href);
    }
  });

  it('keeps canonical sitemap paths accessible, and unknown paths missing', () => {
    const paths = [...englishIndexablePaths, ...persianIndexablePaths];
    expect(new Set(paths).size).toBe(paths.length);
    for (const path of paths) expect(resolvePublicRoute(path).kind).toBe('page');
    for (const path of ['/api', '/static', '/_next', '/en/invalid', '/fa/invalid', '/en/affiliate/nonexistent']) {
      expect(resolvePublicRoute(path)).toEqual({ kind: 'missing' });
    }
    expect(resolvePublicRoute('/en/join-us')).toEqual({ kind: 'redirect', path: '/en/join-our-team', status: 308 });
  });

  it('provides localized, self-contained noindex error documents with valid destinations', () => {
    expect(errorLanguage('/fa/invalid')).toBe('fa');
    expect(errorLanguage('/en/invalid')).toBe('en');
    for (const lang of ['en', 'fa'] as const) {
      const document = renderNotFoundDocument(lang);
      expect(document).toContain(`lang="${lang}"`);
      expect(document).toContain('noindex,nofollow');
      expect(document).toContain(`href="${errorHomeHref}"`);
      expect(document).toContain(`href="${errorContactHref}"`);
    }
  });
});

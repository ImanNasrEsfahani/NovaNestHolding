import { versionedAssetUrl } from '@/utils/versionedAssetUrl';
import { primaryFontHref, siteFontCss } from '@/utils/siteFonts';

const logo = '/static/images/novanest-holding.png';
describe('public asset versions', () => {
  it('adds a deterministic content hash and is idempotent', () => {
    const versioned = versionedAssetUrl(logo);
    expect(versioned).toMatch(/\?v=[0-9a-f]{16}$/);
    expect(versionedAssetUrl(versioned)).toBe(versioned);
  });
  it('replaces obsolete versions but preserves other parameters and fragments', () => {
    expect(versionedAssetUrl(`${logo}?size=small&v=old#preview`)).toMatch(/\?size=small&v=[0-9a-f]{16}#preview$/);
  });
  it('leaves external URLs, hashed Next assets and unknown files unchanged', () => {
    for (const src of ['https://example.org/logo.png', '//example.org/logo.png', '/_next/static/media/hero.abcd.webp', '/static/images/missing.png', '/static/images/%ZZ.png']) {
      expect(versionedAssetUrl(src)).toBe(src);
    }
  });
  it('preloads the exact font URL declared in CSS for the requested locale', () => {
    expect(primaryFontHref('en')).toContain('subset-Barlow-Regular.woff2?v=');
    expect(primaryFontHref('fa')).toContain('subset-IRANYekan.woff2?v=');
    expect(siteFontCss).toContain(primaryFontHref('en'));
    expect(siteFontCss).toContain(primaryFontHref('fa'));
    expect(siteFontCss).toContain('unicode-range');
  });
});

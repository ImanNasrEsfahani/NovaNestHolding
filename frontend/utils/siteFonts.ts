import { versionedAssetUrl } from './versionedAssetUrl';

// Keep the original font families, weights, swap and Persian unicode ranges.
// Use the same versioned URL for the CSS and the locale-specific preload.
export const siteFontCss = `
/* Define custom fonts with @font-face */
@font-face {
  font-family: 'Gilda Display';
  src:
    url('${versionedAssetUrl('/static/fonts/subset-GildaDisplay-Regular.woff2')}') format('woff2');
  font-weight: normal;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: 'Barlow';
  src:
    url('${versionedAssetUrl('/static/fonts/subset-Barlow-Regular.woff2')}') format('woff2');
  font-weight: normal;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: 'IranYekan';
  src: url('${versionedAssetUrl('/static/fonts/subset-IRANYekan.woff2')}') format('woff2');
  font-weight: normal;
  font-style: normal;
  font-display: swap;
  unicode-range: U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF, U+200C;
}

@font-face {
  font-family: 'Markazi';
  src: url('${versionedAssetUrl('/static/fonts/subset-MarkaziText-Regular.woff2')}') format('woff2');
  font-weight: normal;
  font-style: normal;
  font-display: swap;
  unicode-range: U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF, U+200C;
}
`;

export function primaryFontHref(lang: string): string {
  return versionedAssetUrl(lang === 'fa'
    ? '/static/fonts/subset-IRANYekan.woff2'
    : '/static/fonts/subset-Barlow-Regular.woff2');
}

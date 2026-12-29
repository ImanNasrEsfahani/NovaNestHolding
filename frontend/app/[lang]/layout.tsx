import type { Metadata } from 'next';
import Footer from '@/components/home/Footer';
import Navbar from '@/components/common/Navbar';
import ScrollUpButton from '@/components/common/ScrollUpButton';
import FormStateScope from 'stores/FormStateScope';
import { SITE_URL } from '@/utils/site';
import { createPageMetadata, DEFAULT_SITE_TITLE } from '@/utils/socialMetadata';
import { dir } from 'i18next';
import { languages } from 'app/i18n/setting';
import { primaryFontHref, siteFontCss } from '@/utils/siteFonts';
import { versionedAssetUrl } from '@/utils/versionedAssetUrl';
import './globals.css';

// Site-wide fallbacks have no canonical or Open Graph URL. Every page supplies
// its own localized metadata instead of inheriting the home page's URL.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: DEFAULT_SITE_TITLE,
  ...createPageMetadata(),
};

export async function generateStaticParams() {
  return languages.map((lang) => ({ lang }));
}

export default function RootLayout({
  params: { lang },
  children,
}: {
  params: { lang: string };
  children: React.ReactNode;
}) {
  // Never mutate a shared client store from a Server Component. The route is
  // the source of truth for locale, including during concurrent SSR requests.
  return (
    <html lang={lang} dir={dir(lang)}>
      <head>
        <link rel="preload" href={primaryFontHref(lang)} as="font" type="font/woff2" crossOrigin="anonymous" />
        <style>{siteFontCss}</style>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="apple-touch-icon" sizes="57x57" href={versionedAssetUrl('/apple-icon-57x57.png')} />
        <link rel="apple-touch-icon" sizes="60x60" href={versionedAssetUrl('/apple-icon-60x60.png')} />
        <link rel="apple-touch-icon" sizes="72x72" href={versionedAssetUrl('/apple-icon-72x72.png')} />
        <link rel="apple-touch-icon" sizes="76x76" href={versionedAssetUrl('/apple-icon-76x76.png')} />
        <link rel="apple-touch-icon" sizes="114x114" href={versionedAssetUrl('/apple-icon-114x114.png')} />
        <link rel="apple-touch-icon" sizes="120x120" href={versionedAssetUrl('/apple-icon-120x120.png')} />
        <link rel="apple-touch-icon" sizes="144x144" href={versionedAssetUrl('/apple-icon-144x144.png')} />
        <link rel="apple-touch-icon" sizes="152x152" href={versionedAssetUrl('/apple-icon-152x152.png')} />
        <link rel="apple-touch-icon" sizes="180x180" href={versionedAssetUrl('/apple-icon-180x180.png')} />
        <link rel="icon" type="image/x-icon" sizes="any" href={versionedAssetUrl('/favicon.ico')} />
        <link rel="icon" type="image/png" sizes="192x192" href={versionedAssetUrl('/android-icon-192x192.png')} />
        <link rel="icon" type="image/png" sizes="32x32" href={versionedAssetUrl('/favicon-32x32.png')} />
        <link rel="icon" type="image/png" sizes="96x96" href={versionedAssetUrl('/favicon-96x96.png')} />
        <link rel="icon" type="image/png" sizes="16x16" href={versionedAssetUrl('/favicon-16x16.png')} />
        <link rel="manifest" href="/manifest.json" />
        <meta name="msapplication-TileColor" content="#ffffff" />
        <meta name="msapplication-TileImage" content={versionedAssetUrl('/ms-icon-144x144.png')} />
        <meta name="theme-color" content="#ffffff" />
      </head>
      <body>
        <Navbar lang={lang} />
        <FormStateScope>
          <main className="w-full mx-auto">{children}</main>
        </FormStateScope>
        <Footer lang={lang} />
        <ScrollUpButton lang={lang} />
      </body>
    </html>
  );
}

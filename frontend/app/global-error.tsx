'use client';

import { versionedAssetUrl } from '@/utils/versionedAssetUrl';

import { useEffect, useState } from 'react';
import ErrorPanel from '@/components/common/ErrorPanel';
import { errorCopy, errorLanguage } from '@/utils/errorPage';
import type { ErrorLanguage } from '@/utils/errorPage';

type ErrorProps = { error: Error & { digest?: string }; reset: () => void };

// The root layout itself can fail. This boundary supplies its own HTML/body and
// does not rely on the Navbar, translation loader, Zustand or global CSS.
export default function GlobalError({ reset }: ErrorProps) {
  const [lang, setLang] = useState<ErrorLanguage>('en');
  useEffect(() => setLang(errorLanguage(window.location.pathname)), []);
  const copy = errorCopy(500, lang);
  return (
    <html lang={lang} dir={lang === 'fa' ? 'rtl' : 'ltr'}>
      <head>
        <title>{`${copy.title} | ${copy.brand}`}</title>
        <meta name="robots" content="noindex,nofollow" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href={versionedAssetUrl('/favicon.ico')} />
      </head>
      <body style={{ margin: 0 }}>
        <ErrorPanel status={500} lang={lang} onRetry={reset} />
      </body>
    </html>
  );
}

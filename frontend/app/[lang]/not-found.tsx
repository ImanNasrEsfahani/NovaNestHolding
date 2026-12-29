'use client';

import { usePathname } from 'next/navigation';
import ErrorPanel from '@/components/common/ErrorPanel';
import { errorLanguage } from '@/utils/errorPage';

// Next.js also inserts noindex metadata for notFound(). The middleware handles
// unknown public URLs before rendering; this covers route-level notFound calls.
export default function NotFound() {
  const lang = errorLanguage(usePathname());
  return <ErrorPanel status={404} lang={lang} embedded />;
}

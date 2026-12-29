'use client';

import { usePathname } from 'next/navigation';
import ErrorPanel from '@/components/common/ErrorPanel';
import { errorLanguage } from '@/utils/errorPage';

type ErrorProps = { error: Error & { digest?: string }; reset: () => void };

// Preserve the existing layout (Navbar/Footer) if only a page segment fails.
// Never expose server error details or automatically resubmit a form.
export default function PageError({ reset }: ErrorProps) {
  const lang = errorLanguage(usePathname());
  return <ErrorPanel status={500} lang={lang} embedded onRetry={reset} />;
}

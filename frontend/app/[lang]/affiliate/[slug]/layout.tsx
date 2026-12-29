import { versionedAssetUrl } from '@/utils/versionedAssetUrl';
import type { Metadata } from 'next';

// Affiliate-only tab icon; keep the existing site favicon and bypass stale browser cache.
export const metadata: Metadata = {
  icons: {
    icon: [
      { url: versionedAssetUrl('/favicon.ico'), sizes: 'any', type: 'image/x-icon' },
      { url: versionedAssetUrl('/favicon-32x32.png'), sizes: '32x32', type: 'image/png' },
    ],
    shortcut: versionedAssetUrl('/favicon.ico'),
  },
};

export default function AffiliateLayout({ children }: { children: React.ReactNode }) {
  return children;
}

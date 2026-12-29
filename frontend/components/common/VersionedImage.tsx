import Image, { type ImageProps } from 'next/image';
import { versionedAssetUrl } from '@/utils/versionedAssetUrl';

/** Keep Next.js responsive optimization, but invalidate it when public bytes change. */
export default function VersionedImage({ src, unoptimized, ...props }: ImageProps) {
  const versioned = typeof src === 'string' ? versionedAssetUrl(src) : src;
  // Next 13 identifies SVGs by the suffix of src. A query string would otherwise
  // hide that suffix from the default loader and send SVGs to the raster optimizer.
  const localSvg = typeof src === 'string' && typeof versioned === 'string'
    && src.startsWith('/') && !src.startsWith('//') && /\.svg(?:[?#]|$)/i.test(src);
  return <Image {...props} src={versioned} unoptimized={localSvg || unoptimized} />;
}

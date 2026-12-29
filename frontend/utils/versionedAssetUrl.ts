import assetVersions from './publicAssetVersions.json';

const versions: Readonly<Record<string, string>> = assetVersions;

/** Version only known local public assets. Static imports already have a hash. */
export function versionedAssetUrl(src: string): string {
  if (!src.startsWith('/') || src.startsWith('//')) return src;
  const fragmentIndex = src.indexOf('#');
  const fragment = fragmentIndex < 0 ? '' : src.slice(fragmentIndex);
  const beforeFragment = fragmentIndex < 0 ? src : src.slice(0, fragmentIndex);
  const queryIndex = beforeFragment.indexOf('?');
  const pathname = queryIndex < 0 ? beforeFragment : beforeFragment.slice(0, queryIndex);
  let lookup = pathname;
  try { lookup = decodeURIComponent(pathname); } catch { return src; }
  if (!Object.prototype.hasOwnProperty.call(versions, lookup)) return src;
  const query = new URLSearchParams(queryIndex < 0 ? '' : beforeFragment.slice(queryIndex + 1));
  query.set('v', versions[lookup]);
  return `${pathname}?${query.toString()}${fragment}`;
}

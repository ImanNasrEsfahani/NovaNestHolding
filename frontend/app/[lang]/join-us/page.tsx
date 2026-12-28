import { permanentRedirect } from 'next/navigation';

// Legacy URL only: the active application lives at /en/join-our-team.
// Keep existing bookmarks working without rendering a second form.
export default function LegacyJoinUsPage({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams || {})) {
    if (Array.isArray(value)) {
      for (const item of value) query.append(key, item);
    } else if (typeof value === 'string') {
      query.append(key, value);
    }
  }
  const suffix = query.toString();
  permanentRedirect(`/en/join-our-team${suffix ? `?${suffix}` : ''}`);
}

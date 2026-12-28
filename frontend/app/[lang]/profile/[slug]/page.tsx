import type { Metadata } from 'next';
import Profile from '@/components/profile/Profile';
import type { Person } from '@/types/global';
import englishTeam from '../../../i18n/locales/en/ourTeam.json';
import persianTeam from '../../../i18n/locales/fa/ourTeam.json';
import { notFound } from 'next/navigation';
import { createPageMetadata, metadataBrand, metadataLanguage, safeRasterSocialImage, summarizeMetadataText } from '@/utils/socialMetadata';

type PageParams = { slug: string; lang: string };

// Use the same source data as the Our Team cards. Importing the JSON directly
// also makes the list of profile routes visible to Next.js at build time.
function getPeople(lang: string): Person[] {
  const roles = lang === 'fa' ? persianTeam.roles : englishTeam.roles;
  return Object.values(roles).flatMap((role) => role.people) as Person[];
}

export function generateMetadata({ params: { slug, lang } }: { params: PageParams }): Metadata {
  const locale = metadataLanguage(lang);
  const brand = metadataBrand(locale);
  const person = getPeople(locale).find((entry) => entry.slug === slug);
  if (!person) {
    return createPageMetadata({
      lang: locale,
      title: locale === 'fa' ? `پروفایل یافت نشد | ${brand}` : `Profile not found | ${brand}`,
      robots: { index: false, follow: false },
    });
  }

  // Do not duplicate bios, roles or portraits in another SEO data file.
  // The exact localized person displayed by this route is the source of truth.
  const position = person.position || person.job_title;
  const biography = person.about?.find((paragraph) => typeof paragraph === 'string' && paragraph.trim());
  const description = summarizeMetadataText(biography) || (locale === 'fa'
    ? `با ${person.name}${position ? `، ${position}` : ''} در شبکه منتورهای نووانست آشنا شوید.`
    : `Meet ${person.name}${position ? `, ${position}` : ''}, in the NovaNest mentor network.`);
  const image = safeRasterSocialImage(person.image);

  return createPageMetadata({
    lang: locale,
    title: `${person.name} | ${brand}`,
    description,
    socialTitle: position ? `${person.name} | ${position}` : `${person.name} | ${brand}`,
    image: image ? { url: image, alt: person.name } : undefined,
    path: `/${locale}/profile/${encodeURIComponent(slug)}`,
    twitterCard: 'summary',
  });
}

// Pre-render every currently published mentor/profile URL rather than relying
// entirely on first-request generation of the dynamic [slug] route.
export function generateStaticParams(): Array<{ slug: string }> {
  const slugs = new Set(
    Object.values(englishTeam.roles)
      .flatMap((role) => role.people)
      .map((person) => person.slug)
      .filter(Boolean)
  );
  return Array.from(slugs, (slug) => ({ slug }));
}

// Keep on-demand generation available for new slugs added in future builds.
export const dynamicParams = true;

export default function Page({ params: { slug, lang } }: { params: PageParams }) {
  const person = getPeople(lang).find((entry) => entry.slug === slug);

  if (!person) {
    notFound();
  }

  return (
    <>
      <br />
      <br />
      <br />
      <br />
      <Profile person={person} lang={lang} />
    </>
  );
}

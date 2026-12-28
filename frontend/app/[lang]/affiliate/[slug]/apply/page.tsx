import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getServerTranslation } from 'app/i18n';
import AffiliateProfile from '@/components/our-team/AffiliateProfile';
import type { AffiliatePartner, AffiliatesContent } from '@/components/our-team/AffiliateTypes';
import { affiliateProfileAlternates, createPageMetadata, metadataBrand, metadataLanguage, safeRasterSocialImage } from '@/utils/socialMetadata';

import { affiliateMetadataCopy } from '@/utils/profileMetadata';

type Params = { params: { lang: string; slug: string } };

// Use the same Persian allowlist as middleware and sitemap.
import { persianAffiliateSlugs } from '@/utils/publicRoutes';

function supportedLanguage(lang: string, slug: string): boolean {
  return lang === 'en' || (lang === 'fa' && persianAffiliateSlugs.has(slug));
}

function findPartner(lang: string, slug: string) {
  const { t } = getServerTranslation(lang === 'fa' ? 'fa' : 'en', 'ourTeamAffiliates');
  const content = t('affiliates', { returnObjects: true }) as unknown as AffiliatesContent;
  // The same registry rules and email recipients apply in both languages.
  const partner = (content.partners || []).find((item: AffiliatePartner) =>
    item.slug === slug && Boolean(item.primaryEmail)
  );
  return { content, partner };
}

export function generateMetadata({ params: { lang, slug } }: Params): Metadata {
  const locale = metadataLanguage(lang);
  const isFa = locale === 'fa';
  const brand = metadataBrand(locale);
  const partner = supportedLanguage(lang, slug) ? findPartner(lang, slug).partner : undefined;
  if (!partner) {
    return createPageMetadata({
      lang: locale,
      title: isFa ? `فرم درخواست یافت نشد | ${brand}` : `Affiliate application not found | ${brand}`,
      robots: { index: false, follow: false },
    });
  }

  const profileAlternates = affiliateProfileAlternates(slug);
  const languageAlternates = profileAlternates && Object.fromEntries(
    Object.entries(profileAlternates).map(([key, path]) => [key, `${path}/apply`]),
  );
  const copy = affiliateMetadataCopy(slug, locale, 'application');
  const social = partner.social?.application;
  const customImage = safeRasterSocialImage(social?.image);
  const socialImage = customImage || safeRasterSocialImage(partner.logo);
  const description = isFa
    ? `درخواست خود را از طریق ${partner.name}، شریک تجاری نووانست هلدینگ، با تکمیل فرم اختصاصی ثبت کنید.`
    : `Submit your application to NovaNest Holding through ${partner.name}, using the affiliate partner's dedicated application form.`;
  return createPageMetadata({
    lang: locale,
    title: isFa ? `درخواست از طریق ${partner.name} | ${brand}` : `Apply with ${partner.name} | ${brand}`,
    description: copy?.description || social?.description || description,
    socialTitle: social?.title || (isFa
      ? `${brand} × ${partner.name} | فرم درخواست افیلیت`
      : `${brand} × ${partner.name} | Affiliate Application`),
    socialDescription: copy?.description || social?.description || description,
    image: socialImage ? {
      url: socialImage,
      alt: customImage
        ? (isFa ? `لوگوی نووانست هلدینگ و ${partner.name}` : `NovaNest Holding and ${partner.name} affiliate logos`)
        : (isFa ? `لوگوی ${partner.name}` : `${partner.name} logo`),
    } : undefined,
    twitterCard: 'summary_large_image',
    path: `/${locale}/affiliate/${encodeURIComponent(slug)}/apply`,
    languageAlternates,
    // Sharing previews remain available, but these forms must not be indexed.
    robots: { index: false, follow: false },
  });
}

export default function Page({ params: { lang, slug } }: Params) {
  if (!supportedLanguage(lang, slug)) notFound();
  const { content, partner } = findPartner(lang, slug);
  if (!partner) notFound();

  // Reuse the exact English layout; its direction is inherited from the locale.
  // The form keeps its original backend payload and validation in both languages.
  return <AffiliateProfile partner={partner} content={content} lang={lang} formVariant="application" />;
}

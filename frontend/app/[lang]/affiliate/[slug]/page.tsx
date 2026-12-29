import JsonLd from '@/components/common/JsonLd';
import { affiliatePageSchema } from '@/utils/structuredData';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getServerTranslation } from 'app/i18n';
import AffiliateProfile from '@/components/our-team/AffiliateProfile';
import type { AffiliatePartner, AffiliatesContent } from '@/components/our-team/AffiliateTypes';
import { affiliateProfileAlternates, createPageMetadata, metadataBrand, metadataLanguage, safeRasterSocialImage, summarizeMetadataText } from '@/utils/socialMetadata';

import { affiliateMetadataCopy } from '@/utils/profileMetadata';

type Params = { params: { lang: string; slug: string } };

function contentFor(lang: string): AffiliatesContent {
  const { t } = getServerTranslation(lang === 'fa' ? 'fa' : 'en', 'ourTeamAffiliates');
  return t('affiliates', { returnObjects: true }) as unknown as AffiliatesContent;
}

function findPartner(lang: string, slug: string) {
  const content = contentFor(lang);
  const partner = (content.partners || []).find((item: AffiliatePartner) => item.slug === slug);
  return { content, partner };
}

export function generateMetadata({ params: { lang, slug } }: Params): Metadata {
  const locale = metadataLanguage(lang);
  const isFa = locale === 'fa';
  const brand = metadataBrand(locale);
  const { partner } = findPartner(locale, slug);
  if (!partner || (lang !== 'en' && lang !== 'fa')) {
    return createPageMetadata({
      lang: locale,
      title: isFa ? `شریک تجاری یافت نشد | ${brand}` : `Affiliate not found | ${brand}`,
      robots: { index: false, follow: false },
    });
  }

  // Preserve partner-specific social copy and artwork already defined in the
  // localized registry. A raster partner logo is the next best fallback.
  const copy = affiliateMetadataCopy(slug, locale, 'profile');
  const social = partner.social?.profile;
  const customImage = safeRasterSocialImage(social?.image);
  const socialImage = customImage || safeRasterSocialImage(partner.logo);
  const description = summarizeMetadataText(partner.description || partner.category);
  const fallbackDescription = isFa
    ? `با همکاری نووانست هلدینگ و ${partner.name}، خدمات این شریک تجاری و فرصت‌های ارتباط با شبکه افیلیت نووانست آشنا شوید.`
    : `Discover the collaboration between NovaNest Holding and ${partner.name}. Explore the affiliate partner profile and services.`;
  return createPageMetadata({
    lang: locale,
    title: `${partner.name} | ${brand}`,
    description: copy?.description || description || fallbackDescription,
    socialTitle: social?.title || (copy ? `${partner.name} | ${brand}` : undefined) || (isFa
      ? `${brand} × ${partner.name} | همکاری تجاری`
      : `${brand} × ${partner.name} | Affiliate Partnership`),
    socialDescription: copy?.description || social?.description || description || fallbackDescription,
    image: socialImage ? {
      url: socialImage,
      alt: customImage
        ? (isFa ? `لوگوی نووانست هلدینگ و ${partner.name}` : `NovaNest Holding and ${partner.name} affiliate logos`)
        : (isFa ? `لوگوی ${partner.name}` : `${partner.name} logo`),
    } : undefined,
    twitterCard: 'summary_large_image',
    path: `/${locale}/affiliate/${encodeURIComponent(slug)}`,
    languageAlternates: affiliateProfileAlternates(slug),
  });
}

export default function AffiliatePage({ params: { lang, slug } }: Params) {
  if (lang !== 'en' && lang !== 'fa') notFound();
  const { content, partner } = findPartner(lang, slug);
  if (!partner) notFound();

  const { t } = getServerTranslation(lang, 'formComponent');
  const formLabels = {
    formTitle: t('ContactProfileForm.formTitle'),
    formSubtitle: `${t('ContactProfileForm.formSubtitle')} · ${partner.name}`,
    firstName: t('firstName'),
    lastName: t('lastName'),
    email: t('email'),
    phoneNumber: t('phoneNumber'),
    message: t('contactForm.message'),
    firstNameRequired: t('firstNameRequired'),
    lastNameRequired: t('lastNameRequired'),
    emailRequired: t('emailRequired'),
    emailInvalid: t('emailErrorMessage'),
    phoneNumberRequired: t('phoneNumberRequired'),
    messageRequired: t('contactForm.messageRequired'),
    sendButton: t('sendButton'),
    sendingButton: t('sendingButton'),
    successMessage: t('successMessage'),
    failedMessage: t('failedMessage')
  };

  return (
    <>
      <JsonLd data={affiliatePageSchema(partner, lang)} />
      <AffiliateProfile partner={partner} content={content} lang={lang} formLabels={formLabels} />
    </>
  );
}

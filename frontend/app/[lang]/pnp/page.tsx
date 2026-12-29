import JsonLd from '@/components/common/JsonLd';
import { staticPageSchema } from '@/utils/structuredData';
import type { Metadata } from 'next';
import { getStaticPageMetadata } from '@/utils/pageMetadata';
import { getServerTranslation } from 'app/i18n';
import Banner from '@/components/common/Banner';
import Intro from '@/components/common/Intro';
import WhyStartBusiness from '@/components/pnp/WhyStartBusiness';
import Requirement from '@/components/pnp/Requirement';
import Why from '@/components/pnp/Why';
import AffiliateApplicationForm from '@/components/our-team/AffiliateApplicationForm';
import Accordions from '@/components/startup/Accordions';
import DownloadGuidePanel from '@/components/DownloadGuidePanel';
import ServicesSection from '@/components/common/ServicesSection';
import Businesses from '@/components/pnp/Businesses';
import ProvinceComparison from '@/components/pnp/ProvinceComparison';
import GovernmentFeeSchedule from '@/components/pnp/GovernmentFeeSchedule';
import PnpEntrepreneurTimeline from '@/components/pnp/PnpEntrepreneurTimeline';
import Link from 'next/link';

export function generateMetadata({ params: { lang } }: { params: { lang: string } }): Metadata {
  return getStaticPageMetadata('pnp', lang);
}

export default function pnp({ params: { lang } }: { params: { lang: string } }) {
  const { t } = getServerTranslation(lang, 'pnp');
  const benefits = t('faq', { returnObjects: true }) as Array<{ id: string; title: string; items: string[] }>;
  // Replace the outdated 'popular provinces' FAQ with a verified, linked comparison table.
  const accordionData = benefits
    .filter((b) => b.title !== 'Which provinces are currently popular for starting a business?')
    .map((b) => ({ header: b.title, content: b.items }));

  const assessmentLabel = lang === 'fa' ? 'درخواست ارزیابی رایگان شرایط' : 'Request a free eligibility assessment';
  const contactHref = '#pnp-application-form';

  const businessesHeading = lang === 'fa'
    ? 'نمونه کسب‌وکارهایی که مشتریان ما راه‌اندازی کرده‌اند'
    : 'Examples of businesses our clients have opened';

  return (
    <>
      <JsonLd data={staticPageSchema('pnp', lang)} />
      <div className="hidden md:inline"><Banner image="/static/images/pnp/pnp-banner.png" title={t('banner')} lang={lang} /></div>
      <div className="inline md:hidden"><Banner image="/static/images/pnp/pnp-banner-mobile.png" title={t('banner')} lang={lang} backgroundPosition="right" backgroundSize="cover" /></div>
      <Intro title={t('Intro.title', { returnObjects: true })} subtitle={t('Intro.subtitle', { returnObjects: true })} description={t('Intro.description', { returnObjects: true })} />
      <WhyStartBusiness lang={lang} />
      <Requirement lang={lang} />
      <ProvinceComparison lang={lang} />
      <div className="mx-auto -mt-5 mb-8 flex max-w-7xl justify-center px-4">
        <Link
          href={contactHref}
          className="inline-flex items-center justify-center rounded-lg bg-gray-800 px-6 py-3.5 text-center text-sm font-semibold text-white transition-colors hover:bg-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-800"
        >
          {assessmentLabel}
        </Link>
      </div>
      <GovernmentFeeSchedule lang={lang} />
      <ServicesSection title={t('services.title')} description={t('services.description')} serviceDetails={t('services.serviceDetails', { returnObjects: true })} image={{ src: t('services.image.src'), alt: t('services.image.alt') }} descriptionIsHtml={true} />
      <Why lang={lang} />
      <PnpEntrepreneurTimeline lang={lang} />
      <Businesses heading={businessesHeading} items={t('businesses.list', { returnObjects: true })} className="pt-12 lg:pt-24" />
      <section id="pnp-application-form" className="mx-auto w-full max-w-responsive scroll-mt-28 px-4 pt-12 pb-12" dir={lang === 'fa' ? 'rtl' : 'ltr'}>
        <header className="mx-auto mb-8 max-w-4xl text-center">
          <h2 className="text-3xl font-header font-bold text-gray-800 md:text-4xl">
            {lang === 'fa' ? 'فرم ارزیابی رایگان شرایط کارآفرینی استانی کانادا' : 'Free Entrepreneur PNP Eligibility Assessment'}
          </h2>
          <p className="mt-3 text-base text-gray-600">
            {lang === 'fa'
              ? 'اطلاعات زیر را برای ارزیابی اولیه شرایط خود تکمیل کنید. تیم نووانست پس از بررسی با شما تماس خواهد گرفت.'
              : 'Complete the information below for an initial eligibility assessment. Our team will review your request and contact you about the next steps.'}
          </p>
        </header>
        <AffiliateApplicationForm variant="pnp" lang={lang} />
      </section>
      <section className="w-full max-w-responsive mx-auto pt-12 lg:pt-32">
        <h2 className="text-center text-3xl font-header md:text-4xl font-bold mb-4 text-gray-800">FAQ (Frequently Asked Question)</h2>
        <div className="w-full max-w-4xl mx-auto pt-9 py-12"><Accordions data={accordionData} /></div>
      </section>
      <DownloadGuidePanel
        tagLabel={t('download.tagLabel', { returnObjects: true })}
        heading={t('download.heading', { returnObjects: true })}
        description={t('download.description', { returnObjects: true })}
        bullets={t('download.bullets', { returnObjects: true })}
        href={t('download.href', { returnObjects: true })}
        buttonLabel={t('download.buttonLabel', { returnObjects: true })}
        thumbnail={t('download.thumbnail', { returnObjects: true })}
        fileName={t('download.fileName', { returnObjects: true })}
        fileSize={t('download.fileSize', { returnObjects: true })}
        downloadOnButton
      />
      <div className="mx-auto mb-16 flex max-w-7xl justify-center px-4">
        <Link
          href={contactHref}
          className="inline-flex items-center justify-center rounded-lg bg-gray-800 px-6 py-3.5 text-center text-sm font-semibold text-white transition-colors hover:bg-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-800"
        >
          {assessmentLabel}
        </Link>
      </div>
    </>
  );
}

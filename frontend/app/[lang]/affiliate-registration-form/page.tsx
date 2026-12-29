import JsonLd from '@/components/common/JsonLd';
import { staticPageSchema } from '@/utils/structuredData';
import Banner from '@/components/common/Banner';
import JoinAsaPartnerForm from '@/components/partner-membership/JoinAsaPartnerForm';
import type { Metadata } from 'next';
import { getStaticPageMetadata } from '@/utils/pageMetadata';
import { getServerTranslation } from 'app/i18n';
// import CallToAction from '@/components/common/CallToAction';
import Intro from '@/components/common/Intro';

export function generateMetadata({ params: { lang } }: { params: { lang: string } }): Metadata {
  return getStaticPageMetadata('affiliate-registration-form', lang);
}

export default async function AffiliateFormPage({
  params: { lang }
}: {
  params: { lang: string };
}) {
  const { t } = getServerTranslation(lang, 'formComponent');

  return (
    <>
      <JsonLd data={staticPageSchema('affiliate-registration-form', lang)} />
      <div className="hidden md:inline">
        <Banner
          image="/static/images/affiliate-registeration-form/header.png"
          title={t('affiliateForm', { returnObjects: true }).banner}
          lang={lang}
        />
      </div>
      <div className="inline md:hidden">
        <Banner
          image="/static/images/affiliate-registeration-form/header-mobile.png"
          title={t('affiliateForm', { returnObjects: true }).banner}
          lang={lang}
        />
      </div>

      <Intro
        title={t("affiliateForm", { returnObjects: true }).title}
        subtitle={t("affiliateForm", { returnObjects: true }).subtitle}
        description={t("affiliateForm", { returnObjects: true }).description}
      />

      {/* <CallToAction text={t('affiliateForm', { returnObjects: true }).callToAction} /> */}

      <JoinAsaPartnerForm lang={lang} />
    </>
  );
}

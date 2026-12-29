import JsonLd from '@/components/common/JsonLd';
import { staticPageSchema } from '@/utils/structuredData';
import type { Metadata } from 'next';
import { getStaticPageMetadata } from '@/utils/pageMetadata';
import { getServerTranslation } from 'app/i18n';
import Banner from '@/components/common/Banner';
import StartupFormForm from '@/components/startups-form/StartupFormForm';
import CallToAction from '@/components/common/CallToAction';
import Intro from '@/components/common/Intro';

export function generateMetadata({ params: { lang } }: { params: { lang: string } }): Metadata {
  return getStaticPageMetadata('startups-validation', lang);
}

export default function StartupValidationPage({
  params: { lang }
}: {
  params: { lang: string };
}) {
  const { t } = getServerTranslation(lang, 'formComponent');

  return (
    <>
      <JsonLd data={staticPageSchema('startups-validation', lang)} />
      <div className="hidden md:inline">
        <Banner
          image="/static/images/startup-validation-form/header.png"
          title={t('startUp', { returnObjects: true }).banner}
          lang={lang}
        />
      </div>
      <div className="inline md:hidden">
        <Banner
          image="/static/images/startup-validation-form/header-mobile.png"
          title={t('startUp', { returnObjects: true }).banner}
          lang={lang}
        />
      </div>

      <Intro
        title={t('startUp', { returnObjects: true }).title}
        subtitle={t('startUp', { returnObjects: true }).subtitle}
        description={(t('startUp', { returnObjects: true }).description || [])}
      />

      <CallToAction text={t("startUp.callToAction", { returnObject: true })} />
      <StartupFormForm lang={lang} />
    </>
  );
}

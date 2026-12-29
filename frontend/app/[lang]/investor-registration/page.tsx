import JsonLd from '@/components/common/JsonLd';
import { staticPageSchema } from '@/utils/structuredData';
import Banner from '@/components/common/Banner';
import InvestorRegistrationForm from '@/components/investor-registration/InvestorRegistrationForm';
import type { Metadata } from 'next';
import { getStaticPageMetadata } from '@/utils/pageMetadata';
import { getServerTranslation } from 'app/i18n';
import Intro from '@/components/common/Intro';

export function generateMetadata({ params: { lang } }: { params: { lang: string } }): Metadata {
  return getStaticPageMetadata('investor-registration', lang);
}

export default function InvestorRegistrationPage({
  params: { lang },
}: {
  params: { lang: string };
}) {

  const { t } = getServerTranslation(lang, "investorForm")

  return (
    <>
      <JsonLd data={staticPageSchema('investor-registration', lang)} />
      <div className="hidden md:inline">
        <Banner
          image="/static/images/investor-registeration-form/header.png"
          title={t('banner', { returnObjects: true })}
          lang={lang}
          backgroundPosition='top'
          backgroundSize='cover'
        />
      </div>
      <div className="inline md:hidden">
        <Banner
          image="/static/images/investor-registeration-form/header-mobile.png"
          title={t('banner', { returnObjects: true })}
          lang={lang}
          backgroundPosition='center'
          backgroundSize='cover'
        />
      </div>

      <Intro
        title={t("title", { returnObject: true })}
        subtitle={t("subtitle", { returnObject: true })}
        description={t('description', { returnObjects: true }) as string | string[]}
      />


      <InvestorRegistrationForm lang={lang} />
    </>
  );
}

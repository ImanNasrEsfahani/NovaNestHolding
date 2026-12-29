import JsonLd from '@/components/common/JsonLd';
import { staticPageSchema } from '@/utils/structuredData';
import type { Metadata } from 'next';
import { getStaticPageMetadata } from '@/utils/pageMetadata';
import { getServerTranslation } from 'app/i18n';
// import AccelerationCard from '@/components/acceleration/AccelerationCard';
import Banner from '@/components/common/Banner';
import Intro from '@/components/common/Intro';
import Why from '@/components/acceleration/Why';
import Process from '@/components/acceleration/Process';
import Impact from '@/components/acceleration/Impact';
import CallToAction from '@/components/common/CallToAction';
import SmallReservationForm from '@/components/common/form/SmallReservationForm';

// const base = process.env.NEXT_PUBLIC_BASE_URL || "";

export function generateMetadata({ params: { lang } }: { params: { lang: string } }): Metadata {
  return getStaticPageMetadata('acceleration', lang);
}

export default function Page({
  params: { lang }
}: {
  params: { lang: string };
}) {
  const { t } = getServerTranslation(lang, 'acceleration');

  return (
    <div>
      <JsonLd data={staticPageSchema('acceleration', lang)} />
      <div className="hidden md:inline">
        <Banner
          image="/static/images/acceleration/accleration-hero.png"
          title={t('banner')}
          lang={lang}
        />
      </div>
      <div className="inline md:hidden">
        <Banner
          image="/static/images/acceleration/accleration-heromob.png"
          title={t('banner')}
          lang={lang}
        />
      </div>

      <Intro
        title={t("Intro", { returnObjects: true }).title}
        subtitle={t("Intro", { returnObjects: true }).subtitle}
        description={t("Intro", { returnObjects: true }).description}
      />

      <Why lang={lang} />
      <Impact lang={lang} />
      <Process lang={lang} />


      <CallToAction text={t("callToAction", { returnObjects: true })} />

      <div id="acceleration-form" className="max-w-responsive mx-auto lg:px-4 mt-9 mb-36">
        <SmallReservationForm
          lang={lang}
          subject='acceleration'
        />
      </div>
    </div>
  );
}

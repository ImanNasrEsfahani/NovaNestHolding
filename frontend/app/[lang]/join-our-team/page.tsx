import JsonLd from '@/components/common/JsonLd';
import { staticPageSchema } from '@/utils/structuredData';
import type { Metadata } from 'next';
import { getStaticPageMetadata } from '@/utils/pageMetadata';
import { getServerTranslation } from 'app/i18n';
import Banner from '@/components/common/Banner';
import JoinOurTeamForm from '@/components/job-form/JoinOurTeamForm';
import Intro from "@/components/common/Intro";
import AboutUs from '@/components/home/AboutUs';

export function generateMetadata({ params: { lang } }: { params: { lang: string } }): Metadata {
  return getStaticPageMetadata('join-our-team', lang);
}

export default function ApplyFormPage({
  params: { lang }
}: {
  params: { lang: string };
}) {
  const { t } = getServerTranslation(lang, 'formComponent');

  return (
    <>
      <JsonLd data={staticPageSchema('join-our-team', lang)} />
      <div className="hidden md:inline">
        <Banner
          image="/static/images/our-team/header.png"
          title={t('join-our-team', { returnObjects: true }).banner}
          lang={lang}
        />
      </div>
      <div className="inline md:hidden">
        <Banner
          image="/static/images/our-team/header-mobile.jfif"
          title={t('join-our-team', { returnObjects: true }).banner}
          lang={lang}
        />
      </div>

      <AboutUs
        lang={lang}
        translations={{
          AboutUs: t('joinAsATrainee.aboutUS.aboutUs', { returnObjects: true }),
          AboutUsContent: t('joinAsATrainee.aboutUS.aboutUsContent', { returnObjects: true }),
          ReadMore: t('joinAsATrainee.aboutUS.readMore', { returnObjects: true }),
        }}
        href="/en/about-us"
      />

      <Intro
        title={t('join-our-team.title', { returnObjects: true })}
        subtitle={t('join-our-team.subtitle', { returnObjects: true })}
        description={t('join-our-team.description', { returnObjects: true })}
      />

      <div className="w-full max-w-responsive mx-auto">
        <JoinOurTeamForm lang={lang} />
      </div>
    </>
  );
}

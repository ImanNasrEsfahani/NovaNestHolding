import JsonLd from '@/components/common/JsonLd';
import { staticPageSchema } from '@/utils/structuredData';
import Banner from '@/components/common/Banner';
import type { Metadata } from 'next';
import { getStaticPageMetadata } from '@/utils/pageMetadata';
import { getServerTranslation } from 'app/i18n';
// import CallToAction from '@/components/common/CallToAction';
import Intro from '@/components/common/Intro';
import Accordion from '@/components/startup/Accordions';
import Image from '@/components/common/VersionedImage';
import '../../[lang]/globals.css';
import AboutUs from '@/components/home/AboutUs';
import TraineeRegistrationForm from '@/components/join-as-a-trainee/TraineeRegistrationForm';
import Priority from '@/components/home/Priority';
import Procedure from '@/components/academy/procedure';

export function generateMetadata({ params: { lang } }: { params: { lang: string } }): Metadata {
  return getStaticPageMetadata('join-as-a-trainee', lang);
}

export default function TraineePage({
  params: { lang }
}: {
  params: { lang: string };
}) {

  const { t } = getServerTranslation(lang, 'formComponent');
  const { t: tAcademy } = getServerTranslation(lang, 'academy');

  const raw = tAcademy('FAQ.accordion', { returnObjects: true });
  const items = Array.isArray(raw) ? raw : [];
  const mid = Math.ceil(items.length / 2);
  const left = items.slice(0, mid);
  const right = items.slice(mid);

  return (
    <>
      <JsonLd data={staticPageSchema('join-as-a-trainee', lang)} />
      <div className="hidden md:inline">
        <Banner
          brand="academy"
          image="/static/images/our-team/header.png"
          title={t('joinAsATrainee', { returnObjects: true }).banner}
          lang={lang}
          backgroundPosition='top'
          backgroundSize='cover'
        />
      </div>
      <div className="inline md:hidden">
        <Banner
          brand="academy"
          image="/static/images/our-team/header-mobile.jfif"
          title={t('joinAsATrainee', { returnObjects: true }).banner}
          lang={lang}
          backgroundPosition='center'
          backgroundSize='cover'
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
        title={t("joinAsATrainee.title", { returnObjects: true })}
        subtitle={t("joinAsATrainee.subTitle", { returnObjects: true })}
        description={t("joinAsATrainee.Description", { returnObjects: true })}
      />

      <section className="w-full max-w-responsive mx-auto pt-9 pb-16">
        <h2 className="text-center text-3xl font-header md:text-4xl font-bold mb-1 lg:mb-4 text-gray-800">{t('joinAsATrainee.intro')}</h2>

        <div className="grid lg:grid-cols-2 gap-9 lg:gap-12 items-stretch">
          <div className="flex flex-col justify-center">
            <Accordion data={t('joinAsATrainee.accordion', { returnObjects: true }) || []} />
          </div>

          <div className="min-h-[100vw] lg:min-h-[10vw] flex items-center justify-center order-first lg:order-last">
            <div className="w-full h-full relative">
              <Image
              src="/static/images/academy/academy-illustration.jpeg"
              alt="Services"
              fill
              className="object-contain rounded-lg"
              sizes="(min-width: 1024px) 400px, 100vw"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Recruitment & Progression (Procedure component) */}
      <Procedure title={tAcademy("process.title", { returnObjects: true })} steps={tAcademy("process.steps", { returnObjects: true })} />

      {/* Learning Opportunities */}
      <Priority
        Priorities={tAcademy('opportunities.title', { returnObjects: true })}
        cardData={(tAcademy('opportunities.list', { returnObjects: true }) || []) as Array<{ title: string; image: string }>}
        mobileCol={2}
      />

      {/* <CallToAction text={t("joinAsATrainee.callToAction", { returnObjects: true })} /> */}

      <TraineeRegistrationForm lang={lang} />

      {/* FAQ */}
      <section className="w-full max-w-responsive mx-auto pt-9 py-16">
        <h3 className="text-4xl font-header leading-loose text-center font-bold">
          {tAcademy('FAQ', { returnObjects: true }).title}
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-12">
          <div className="space-y-4">
            <Accordion data={left} />
          </div>

          <div className="space-y-4">
            <Accordion data={right} />
          </div>
        </div>
      </section>
    </>
  );
}

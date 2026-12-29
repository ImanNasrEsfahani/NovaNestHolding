import JsonLd from '@/components/common/JsonLd';
import { staticPageSchema } from '@/utils/structuredData';
import type { Metadata } from 'next';
import { getStaticPageMetadata } from '@/utils/pageMetadata';
import Hero from '@/components/home/Hero';
import SpecialFeatures from '@/components/home/SpecialFeatures';
import Differentiators from '@/components/about/Differentiators';
import Priority from '@/components/home/Priority';
import PeopleCarousel from '@/components/our-team/PeopleCarousel';
import type { Person } from '@/types/global';
import englishTeam from '../i18n/locales/en/ourTeam.json';
import persianTeam from '../i18n/locales/fa/ourTeam.json';
import HalvesCards from '@/components/home/HalvesCards';
import HomeCardsContainer from '@/components/home/HomeCardsContainer';
import Academy from '@/components/home/Academy';
import AboutUs from '@/components/home/AboutUs';
import ServicesSection from '@/components/common/ServicesSection';
import { getServerTranslation } from 'app/i18n';
import NavigationButton from '@/components/common/NavigationButton';
import Intro from '@/components/common/Intro';

export function generateMetadata({ params: { lang } }: { params: { lang: string } }): Metadata {
  return getStaticPageMetadata('home', lang);
}

export default function Page({ params }: { params: { lang: string } }) {
  const { t } = getServerTranslation(params.lang, 'mainPage');
  const { t: tPNP } = getServerTranslation(params.lang, 'pnp');
  const lang = params.lang === 'fa' ? 'fa' : 'en';
  const mentors = (lang === 'fa' ? persianTeam : englishTeam).roles.Mentors;

  return (
    <>
      <JsonLd data={staticPageSchema('home', lang)} />
      <Hero lang={lang} titles={[t('investment'), t('Acceleration'), t('Entrepreneurship - PNP')]} backgroundImage="hero.webp" />
      <section className="w-full max-w-responsive mx-auto w-100">
        <AboutUs
          lang={lang}
          compactMobileTopSpacing
          translations={{ AboutUs: t('AboutUs'), AboutUsContent: t('AboutUsContent'), ReadMore: t('ReadMore') }}
          href="/en/about-us"
        />
        <HomeCardsContainer lang={lang} />
        <SpecialFeatures lang={lang} />
        <Intro
          title={tPNP('Intro.title', { returnObjects: true })}
          subtitle={tPNP('Intro.subtitle', { returnObjects: true })}
          description={tPNP('Intro.description', { returnObjects: true })}
        />
        <ServicesSection
          title={tPNP('services.title')}
          description={tPNP('services.description')}
          serviceDetails={tPNP('services.serviceDetails', { returnObjects: true })}
          image={{ src: tPNP('services.image.src'), alt: tPNP('services.image.alt') }}
          descriptionIsHtml={true}
        />
        <div className="max-w-xs mx-auto mb-16 md:mb:24">
          <NavigationButton text={t('ReserveMyFreeConsultation')} simple lang={lang} href="/en/pnp#pnp-application-form" />
        </div>
        <Academy lang={lang} />
        <HalvesCards lang={lang} />
        <section className="max-w-responsive mx-auto px-2 lg:px-6 my-16" aria-labelledby="home-mentors-heading">
          <h2 id="home-mentors-heading" className="text-3xl md:text-4xl font-header font-bold text-blue text-center mb-4">
            {mentors.title}
          </h2>
          <PeopleCarousel people={mentors.people as Person[]} />
        </section>
        <Differentiators lang={lang} />
        <Priority
          Priorities={t('Priorities', { returnObjects: true })}
          cardData={(t('cardData1', { returnObjects: true }) || []) as Array<{ title: string; image: string }>}
        />
      </section>
    </>
  );
}

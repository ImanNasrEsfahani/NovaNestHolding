import JsonLd from '@/components/common/JsonLd';
import { staticPageSchema } from '@/utils/structuredData';
import type { Metadata } from 'next';
import { getStaticPageMetadata } from '@/utils/pageMetadata';
import Image from '@/components/common/VersionedImage';
import { getServerTranslation } from 'app/i18n';
import Banner from '@/components/common/Banner';
import CallToAction from '@/components/common/CallToAction';
import Accordion from '@/components/startup/Accordions';
import Intro from '@/components/common/Intro';
import TraineeRegistrationForm from '@/components/join-as-a-trainee/TraineeRegistrationForm';
import Priority from '@/components/home/Priority';
import Procedure from '@/components/academy/procedure';

// const base = process.env.NEXT_PUBLIC_BASE_URL || "";

export function generateMetadata({ params: { lang } }: { params: { lang: string } }): Metadata {
  return getStaticPageMetadata('academy', lang);
}

export default function Page({
    params: { lang }
}: {
    params: { lang: string };
}) {
    const { t: tAcademy } = getServerTranslation(lang, 'academy');
    const raw = tAcademy('FAQ.accordion', { returnObjects: true }) || [];
    const items = Array.isArray(raw) ? raw : [];
    const mid = Math.ceil(items.length / 2);
    const left = items.slice(0, mid);
    const right = items.slice(mid);

    return (
        <>
            <JsonLd data={staticPageSchema('academy', lang)} />
            <div className="hidden md:inline">
                <Banner
                    brand="academy"
                    image="/static/images/acceleration/accleration-hero.png"
                    title={tAcademy('banner')}
                    lang={lang}
                    backgroundPosition="top"
                    backgroundSize="cover"
                />
            </div>
            <div className="inline md:hidden">
                <Banner
                    brand="academy"
                    image="/static/images/acceleration/accleration-heromob.png"
                    title={tAcademy('banner')}
                    lang={lang}
                    backgroundPosition="center"
                    backgroundSize="cover"
                />
            </div>

            <Intro
                title={tAcademy('title')}
                subtitle={tAcademy('subtitle')}
                description={tAcademy('description', { returnObjects: true })}
            />


            {/* Why Join */}
            <section className="w-full max-w-responsive mx-auto mt-9 mb-20">
                <h3 className="text-center text-3xl font-semibold text-gray-800 mb-2">{tAcademy('why.title')}</h3>
                <p className="text-center text-gray-700 pl-4 mb-12">{tAcademy('why.description')}</p>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                    <div className="flex items-center justify-center">
                        <ul className="grid gap-1 text-gray-700 list-inside pl-4">
                            {(tAcademy('why.list', { returnObjects: true }) || []).map((text: string, idx: number) => (
                                <li key={idx} className="flex">
                                    • {text}
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="flex items-center justify-center">
                        <div className="w-full rounded-lg overflow-hidden shadow">
                            <Image
                                src="/static/images/academy/academy-illustration.jpeg"
                                alt="NovaNest Academy illustration"
                                width={900}
                                height={600}
                                className="w-full h-auto object-cover"
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Recruitment & Progression (Procedure component) */}
            <Procedure title={tAcademy("process.title")} steps={tAcademy("process.steps", { returnObjects: true })} />


            {/* Learning Opportunities */}
            <Priority
                Priorities={tAcademy('opportunities.title', { returnObjects: true }) || {}}
                cardData={(tAcademy('opportunities.list', { returnObjects: true }) || []) as Array<{ title: string; image: string }>}
            />

            <CallToAction text={tAcademy("callToAction")} />

            <section className='max-w-responsive mx-auto lg:px-4 w-100'>
                <TraineeRegistrationForm lang={lang} />
            </section>

                        {/* FAQ */}
            <section className="w-full max-w-responsive mx-auto pt-9 py-16">
                <h3 className="text-4xl font-header leading-loose text-center font-bold">
                    {tAcademy('FAQ.title')}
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

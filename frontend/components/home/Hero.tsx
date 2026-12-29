import Link from 'next/link';
import HeroSlideshow from './HeroSlideshow';
import { getHeroSlides } from './heroAssets';
import '../../app/[lang]/globals.css';

export default function Hero({ titles, lang }: {
  titles: string[];
  subTitle?: string;
  backgroundImage?: string;
  mobileBackgroundImage?: string;
  lang: string;
}) {
  const locale = lang === 'fa' ? 'fa' : 'en';
  const destinations = ['/en/investment', '/en/acceleration', '/en/pnp'];

  return (
    <HeroSlideshow locale={locale} slides={getHeroSlides(locale)}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,0,0.80)_0%,rgba(0,0,0,0.17)_57%,transparent_100%)] sm:hidden" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden bg-gradient-to-t from-black/80 via-black/10 to-transparent sm:block" />
      <ul className="absolute inset-x-0 bottom-[calc(15%_-_0.75rem)] z-10 mx-auto flex w-full list-disc flex-col items-start justify-center gap-1 px-8 font-header text-[clamp(17px,4.7vw,21px)] leading-[1.2] tracking-wide text-white sm:bottom-16 sm:gap-2 sm:pl-12 sm:pr-6 sm:text-xl sm:leading-[inherit] sm:tracking-wider lg:bottom-16 lg:gap-6 lg:pl-20 lg:text-2xl">
        {titles.map((title, index) => (
          <li key={index} className="get-shadow marker:text-white">
            <Link prefetch={false} href={destinations[index] ?? '/en'} className="inline-block rounded-sm underline-offset-4 transition-colors hover:text-[#F0D0A2] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
              {title}
            </Link>
          </li>
        ))}
      </ul>
    </HeroSlideshow>
  );
}

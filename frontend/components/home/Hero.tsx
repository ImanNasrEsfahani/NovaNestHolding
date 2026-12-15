import Link from 'next/link';
import '../../app/[lang]/globals.css';

export default function Hero({
  titles,
  backgroundImage,
  mobileBackgroundImage = 'hero-mobile.webp',
  lang
}: {
  titles: string[];
  subTitle?: string;
  backgroundImage: string;
  mobileBackgroundImage?: string;
  lang: string;
}) {
  const locale = lang === 'fa' ? 'fa' : 'en';
  const destinations = [`/${locale}/investment`, `/${locale}/acceleration`, `/${locale}/pnp`];
  const imageBase = '/static/images/home/hero';

  return (
    <div className="relative flex flex-col overflow-hidden bg-neutral-900 pt-20 sm:h-[100svh] sm:min-h-[100svh] sm:pt-0">
      <picture className="block w-full shrink-0 sm:absolute sm:inset-0">
        <source media="(min-width: 640px)" srcSet={`${imageBase}/${backgroundImage}`} />
        {/* On mobile, the natural photo ratio sets the hero height without cropping the team. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${imageBase}/${mobileBackgroundImage}`}
          alt={locale === 'fa' ? 'عکس گروهی تیم نووانست' : 'NovaNest team group photo'}
          width={1280}
          height={786}
          loading="eager"
          className="block h-auto w-full sm:h-full sm:object-cover sm:object-[center_25%]"
        />
      </picture>
      {/* A slightly longer, subtle mobile-only fade keeps elevated links readable. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 top-20 bg-[linear-gradient(to_top,rgba(0,0,0,0.80)_0%,rgba(0,0,0,0.17)_57%,transparent_100%)] sm:hidden" />
      {/* Preserve the existing desktop gradient unchanged. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden bg-gradient-to-t from-black/80 via-black/10 to-transparent sm:block" />
      <ul className="absolute inset-x-0 bottom-[calc(15%_-_0.75rem)] z-10 mx-auto flex w-full list-disc flex-col items-start justify-center gap-1 px-8 font-header text-[clamp(17px,4.7vw,21px)] leading-[1.2] tracking-[0.025em] text-white sm:bottom-8 sm:gap-2 sm:pl-12 sm:pr-6 sm:text-xl sm:leading-[inherit] sm:tracking-wider lg:bottom-12 lg:gap-6 lg:pl-20 lg:text-2xl">
        {titles.map((title, index) => (
          <li key={index} className="get-shadow marker:text-white">
            <Link
              href={destinations[index] ?? `/${locale}`}
              className="inline-block rounded-sm underline-offset-4 transition-colors hover:text-[#F0D0A2] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              {title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

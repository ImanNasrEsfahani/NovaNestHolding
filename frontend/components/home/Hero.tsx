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
    <div className="relative flex min-h-[100svh] flex-col overflow-hidden bg-neutral-900 pt-20 sm:h-[100svh] sm:pt-0">
      <picture className="block w-full shrink-0 sm:absolute sm:inset-0">
        <source media="(min-width: 640px)" srcSet={`${imageBase}/${backgroundImage}`} />
        {/* A native picture selects only the appropriate art-directed image. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${imageBase}/${mobileBackgroundImage}`}
          alt={locale === 'fa' ? 'عکس گروهی تیم نووانست' : 'NovaNest team group photo'}
          width={1040}
          height={1280}
          loading="eager"
          className="block h-auto w-full sm:h-full sm:object-cover sm:object-[center_25%]"
        />
      </picture>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden bg-gradient-to-t from-black/80 via-black/10 to-transparent sm:block" />
      <ul className="relative z-10 mx-auto flex w-full flex-1 list-disc flex-col items-start justify-center gap-2 py-6 pl-12 pr-6 font-header text-xl tracking-wider text-white sm:absolute sm:bottom-8 sm:left-0 sm:right-0 sm:py-0 lg:bottom-12 lg:gap-6 lg:pl-20 lg:text-2xl">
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

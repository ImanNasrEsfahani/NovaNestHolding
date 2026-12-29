import type { StaticImageData } from 'next/image';
import slide0Desktop from '@/public/static/images/home/hero/hero-03-franchise-desktop.webp';
import slide0DesktopSmall from '@/public/static/images/home/hero/hero-03-franchise-desktop-small.webp';
import slide0Tablet from '@/public/static/images/home/hero/hero-03-franchise-tablet.webp';
import slide0TabletSmall from '@/public/static/images/home/hero/hero-03-franchise-tablet-small.webp';
import slide0Mobile from '@/public/static/images/home/hero/hero-03-franchise-mobile.webp';
import slide0MobileSmall from '@/public/static/images/home/hero/hero-03-franchise-mobile-small.webp';
import slide1Desktop from '@/public/static/images/home/hero/hero-02-networking-desktop.webp';
import slide1DesktopSmall from '@/public/static/images/home/hero/hero-02-networking-desktop-small.webp';
import slide1Tablet from '@/public/static/images/home/hero/hero-02-networking-tablet.webp';
import slide1TabletSmall from '@/public/static/images/home/hero/hero-02-networking-tablet-small.webp';
import slide1Mobile from '@/public/static/images/home/hero/hero-02-networking-mobile.webp';
import slide1MobileSmall from '@/public/static/images/home/hero/hero-02-networking-mobile-small.webp';
import slide2Desktop from '@/public/static/images/home/hero/hero-01-team-desktop.webp';
import slide2DesktopSmall from '@/public/static/images/home/hero/hero-01-team-desktop-small.webp';
import slide2Tablet from '@/public/static/images/home/hero/hero-01-team-tablet.webp';
import slide2TabletSmall from '@/public/static/images/home/hero/hero-01-team-tablet-small.webp';
import slide2Mobile from '@/public/static/images/home/hero/hero-01-team-mobile.webp';
import slide2MobileSmall from '@/public/static/images/home/hero/hero-01-team-mobile-small.webp';
import slides from './heroSlides.json';

// Static imports give each variant a content-hashed Next.js asset URL.
// Pass only the URL/width descriptors to the interactive client component.
type Source = { src: string; srcSet: string };
type Sources = Record<'desktop' | 'tablet' | 'mobile', Source>;
export type HeroSlide = Sources & { id: string; alt: string; title: string };

function sources(small: StaticImageData, full: StaticImageData): Source {
  return { src: small.src, srcSet: `${small.src} ${small.width}w, ${full.src} ${full.width}w` };
}

const assets: Record<string, Sources> = {
  'franchise': {
    desktop: sources(slide0DesktopSmall, slide0Desktop),
    tablet: sources(slide0TabletSmall, slide0Tablet),
    mobile: sources(slide0MobileSmall, slide0Mobile),
  },
  'networking': {
    desktop: sources(slide1DesktopSmall, slide1Desktop),
    tablet: sources(slide1TabletSmall, slide1Tablet),
    mobile: sources(slide1MobileSmall, slide1Mobile),
  },
  'team': {
    desktop: sources(slide2DesktopSmall, slide2Desktop),
    tablet: sources(slide2TabletSmall, slide2Tablet),
    mobile: sources(slide2MobileSmall, slide2Mobile),
  },
};

export function getHeroSlides(locale: 'en' | 'fa'): HeroSlide[] {
  return slides.map(slide => ({
    ...assets[slide.id], id: slide.id, alt: slide.alt[locale], title: slide.title[locale],
  }));
}

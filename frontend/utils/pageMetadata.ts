import type { Metadata } from 'next';
import { createPageMetadata, metadataBrand, metadataLanguage } from '@/utils/socialMetadata';

type LocalizedCopy = { title: string; description: string; imageAlt: string };
type StaticPage = { image: string; width: number; height: number; en: LocalizedCopy; fa: LocalizedCopy };

// Metadata is kept separate from rendered page content. The Persian copy is
// available if the locale is enabled later; this does not change middleware.
const pages = {
  home: {
    image: '/static/images/home/hero/hero-01-team-desktop.webp',
    width: 2560, height: 1080,
    en: { title: 'Investment, Acceleration & Entrepreneurship', description: 'Connect with NovaNest Holding for startup investment, business acceleration, Canadian provincial entrepreneurship opportunities and a global mentor and partner network.', imageAlt: 'NovaNest Holding team and business network' },
    fa: { title: 'سرمایه‌گذاری، شتاب‌دهی و کارآفرینی', description: 'با نووانست هلدینگ، فرصت‌های سرمایه‌گذاری در استارتاپ‌ها، شتاب‌دهی کسب‌وکار، کارآفرینی استانی کانادا و ارتباط با شبکه منتورها و شرکای تجاری را بررسی کنید.', imageAlt: 'تیم و شبکه تجاری نووانست هلدینگ' },
  },
  'about-us': {
    image: '/static/images/about/group.webp',
    width: 4096, height: 1924,
    en: { title: 'About Us', description: 'Discover NovaNest Holding’s history, mission, vision, founder and international network supporting entrepreneurs, startups and growing businesses. Contact our team.', imageAlt: 'NovaNest Holding company and team' },
    fa: { title: 'درباره ما', description: 'با تاریخچه، مأموریت، چشم‌انداز، بنیان‌گذار و شبکه بین‌المللی نووانست هلدینگ در حمایت از کارآفرینان و رشد کسب‌وکارها آشنا شوید و با تیم ما ارتباط بگیرید.', imageAlt: 'شرکت و تیم نووانست هلدینگ' },
  },
  academy: {
    image: '/static/images/academy/academy-illustration.jpeg',
    width: 1400, height: 1400,
    en: { title: 'Business Academy', description: 'Learn with real startup teams through practical projects, mentorship and structured trainee development. Explore NovaNest Academy’s learning opportunities and apply.', imageAlt: 'Practical learning and startup training at NovaNest Academy' },
    fa: { title: 'آکادمی کسب‌وکار', description: 'در آکادمی نووانست از طریق پروژه‌های واقعی، همکاری با تیم‌های استارتاپی و راهنمایی منتورها مهارت‌های حرفه‌ای کسب کنید و برای دوره کارآموزی درخواست دهید.', imageAlt: 'آموزش عملی و مهارت‌آموزی استارتاپی در آکادمی نووانست' },
  },
  acceleration: {
    image: '/static/images/acceleration/accleration-hero.png',
    width: 1400, height: 787,
    en: { title: 'Startup & Business Acceleration', description: 'Explore NovaNest’s business acceleration services, mentorship, growth support and market development for innovative startups. Request a consultation.', imageAlt: 'NovaNest startup and business acceleration' },
    fa: { title: 'شتاب‌دهی استارتاپ و کسب‌وکار', description: 'با خدمات شتاب‌دهی نووانست برای استارتاپ‌های نوآور، منتورینگ، توسعه بازار و رشد کسب‌وکار آشنا شوید و درخواست مشاوره ثبت کنید.', imageAlt: 'شتاب‌دهی استارتاپ و کسب‌وکار در نووانست' },
  },
  investment: {
    image: '/static/images/investment/investment-hero.webp',
    width: 1672, height: 941,
    en: { title: 'Startup & Business Investment', description: 'Explore NovaNest’s startup investment approach, priority sectors and support for scalable ventures, founders and investors. Request an investment consultation.', imageAlt: 'NovaNest startup and business investment' },
    fa: { title: 'سرمایه‌گذاری در استارتاپ و کسب‌وکار', description: 'با رویکرد سرمایه‌گذاری نووانست، حوزه‌های اولویت‌دار و حمایت از استارتاپ‌های مقیاس‌پذیر، بنیان‌گذاران و سرمایه‌گذاران آشنا شوید و مشاوره درخواست کنید.', imageAlt: 'سرمایه‌گذاری نووانست در استارتاپ و کسب‌وکار' },
  },
  pnp: {
    image: '/static/images/pnp/pnp-banner.png',
    width: 1400, height: 640,
    en: { title: 'Canada Entrepreneur PNP', description: 'Explore Canadian provincial entrepreneur immigration streams, business requirements, provincial comparisons, fees and timelines. Request a free eligibility assessment.', imageAlt: 'Canadian provincial entrepreneurship and PNP business opportunities' },
    fa: { title: 'کارآفرینی استانی کانادا (PNP)', description: 'با برنامه‌های کارآفرینی استانی کانادا، شرایط راه‌اندازی یا خرید کسب‌وکار، مقایسه استان‌ها، هزینه‌ها و مراحل اقدام آشنا شوید و ارزیابی رایگان شرایط درخواست کنید.', imageAlt: 'فرصت‌های کارآفرینی و برنامه‌های استانی کانادا' },
  },
  'our-team': {
    image: '/static/images/our-team/header.png',
    width: 1400, height: 787,
    en: { title: 'Our Team, Mentors & Business Affiliates', description: 'Meet NovaNest Holding’s mentors, professional team and business affiliates. Discover their expertise, experience and opportunities for collaboration.', imageAlt: 'NovaNest Holding team, mentors and business affiliates' },
    fa: { title: 'تیم ما، منتورها و شرکای تجاری', description: 'با منتورها، اعضای تیم حرفه‌ای و شرکای تجاری نووانست هلدینگ، تخصص و تجربه آن‌ها و فرصت‌های همکاری آشنا شوید.', imageAlt: 'تیم، منتورها و شرکای تجاری نووانست هلدینگ' },
  },
  'join-us': {
    image: '/static/images/work-with-us/header.png',
    width: 1200, height: 799,
    en: { title: 'Work With Us', description: 'Interested in working with NovaNest Holding? Share your professional qualifications, experience and areas of interest using our application form.', imageAlt: 'Professional collaboration opportunities at NovaNest Holding' },
    fa: { title: 'همکاری با ما', description: 'اگر به همکاری با نووانست هلدینگ علاقه‌مند هستید، سوابق حرفه‌ای، تخصص و حوزه‌های مورد علاقه خود را از طریق فرم درخواست همکاری ارسال کنید.', imageAlt: 'فرصت‌های همکاری حرفه‌ای با نووانست هلدینگ' },
  },
  'join-our-team': {
    image: '/static/images/join-our-team-form/header.png',
    width: 1400, height: 787,
    en: { title: 'Join Our Professional Team', description: 'Apply to join the NovaNest professional team. Introduce your skills, background and experience to explore collaboration in our international business network.', imageAlt: 'Join the NovaNest professional team' },
    fa: { title: 'پیوستن به تیم حرفه‌ای نووانست', description: 'برای پیوستن به تیم حرفه‌ای نووانست درخواست دهید و مهارت‌ها، سوابق و تجربه خود را برای بررسی فرصت‌های همکاری در شبکه بین‌المللی کسب‌وکار معرفی کنید.', imageAlt: 'پیوستن به تیم حرفه‌ای نووانست' },
  },
  'join-as-a-mentor': {
    image: '/static/images/join-as-a-mentor/mentor-role.png',
    width: 768, height: 768,
    en: { title: 'Join as a Mentor', description: 'Share your expertise with entrepreneurs and startup teams through NovaNest’s mentor network. Explore mentoring opportunities and submit your application.', imageAlt: 'Startup mentorship and professional guidance at NovaNest' },
    fa: { title: 'پیوستن به شبکه منتورها', description: 'تخصص و تجربه خود را از طریق شبکه منتورهای نووانست با کارآفرینان و تیم‌های استارتاپی به اشتراک بگذارید، فرصت‌های منتورینگ را بررسی کنید و درخواست دهید.', imageAlt: 'منتورینگ استارتاپ‌ها و راهنمایی حرفه‌ای در نووانست' },
  },
  'join-as-a-trainee': {
    image: '/static/images/join-as-a-trainee/header.png',
    width: 1400, height: 787,
    en: { title: 'Join as a Trainee', description: 'Build practical skills through real startup projects, professional mentorship and structured learning. Explore NovaNest’s trainee pathway and register.', imageAlt: 'Trainee and hands-on learning opportunities at NovaNest' },
    fa: { title: 'پیوستن به دوره کارآموزی', description: 'با پروژه‌های واقعی استارتاپی، راهنمایی منتورهای حرفه‌ای و یادگیری ساختارمند مهارت کسب کنید. مسیر کارآموزی نووانست را بررسی کرده و ثبت‌نام کنید.', imageAlt: 'فرصت‌های کارآموزی و یادگیری عملی در نووانست' },
  },
  'investor-registration': {
    image: '/static/images/investor-registeration-form/header.png',
    width: 1200, height: 800,
    en: { title: 'Investor Registration', description: 'Register your interest as an investor with NovaNest Holding. Share your investment preferences, capital range and sectors of interest with our team.', imageAlt: 'Investor registration with NovaNest Holding' },
    fa: { title: 'ثبت‌نام سرمایه‌گذاران', description: 'علاقه‌مندی خود را برای سرمایه‌گذاری با نووانست هلدینگ ثبت کنید و اولویت‌های سرمایه‌گذاری، حدود سرمایه و حوزه‌های مورد علاقه خود را با تیم ما در میان بگذارید.', imageAlt: 'ثبت‌نام سرمایه‌گذاران در نووانست هلدینگ' },
  },
  'affiliate-registration-form': {
    image: '/static/images/affiliate-registeration-form/header.png',
    width: 1200, height: 800,
    en: { title: 'Business Affiliate Registration', description: 'Apply to become a NovaNest Holding business affiliate. Introduce your company and explore strategic collaboration and international business opportunities.', imageAlt: 'Business affiliation and strategic collaboration with NovaNest Holding' },
    fa: { title: 'ثبت‌نام شرکای تجاری (افیلیت)', description: 'برای پیوستن به شبکه شرکای تجاری نووانست هلدینگ درخواست دهید، شرکت خود را معرفی کنید و فرصت‌های همکاری راهبردی و توسعه بین‌المللی کسب‌وکار را بررسی کنید.', imageAlt: 'همکاری تجاری و عضویت در شبکه افیلیت نووانست هلدینگ' },
  },
  'startups-validation': {
    image: '/static/images/startup-validation-form/header.png',
    width: 1200, height: 730,
    en: { title: 'Startup Validation & Application', description: 'Submit your startup for review by NovaNest Holding. Share your business idea, product stage, market, business model and relevant materials for assessment.', imageAlt: 'Startup validation and business idea assessment at NovaNest' },
    fa: { title: 'اعتبارسنجی و ارزیابی استارتاپ', description: 'استارتاپ خود را برای ارزیابی نووانست هلدینگ معرفی کنید و اطلاعات ایده کسب‌وکار، مرحله توسعه محصول، بازار، مدل کسب‌وکار و مستندات مرتبط را ارسال کنید.', imageAlt: 'اعتبارسنجی استارتاپ و ارزیابی ایده کسب‌وکار در نووانست' },
  },
} satisfies Record<string, StaticPage>;

export type StaticPageKey = keyof typeof pages;

export function getStaticPageMetadata(page: StaticPageKey, requestedLang: string): Metadata {
  const lang = metadataLanguage(requestedLang);
  const entry = pages[page];
  const copy = entry[lang];
  const brand = metadataBrand(lang);
  const title = page === 'home' ? `${brand} | ${copy.title}` : `${copy.title} | ${brand}`;
  return createPageMetadata({
    lang,
    title,
    description: copy.description,
    image: { url: entry.image, width: entry.width, height: entry.height, alt: copy.imageAlt },
    path: page === 'home' ? `/${lang}` : `/${lang}/${page}`,
    twitterCard: 'summary_large_image',
  });
}

import Link from 'next/link';
import { localizedHref } from '@/utils/site';

/** Navigation-only CTA: keep form state and submit logic out of static sections. */
export default function NavigationButton({ text, href, lang = 'en', simple = false }: {
  text: string; href: string; lang?: string; simple?: boolean;
}) {
  const destination = localizedHref(href, lang);
  const base = 'delay-50 flex h-[50px] w-full flex-wrap place-content-center rounded-xl bg-black text-white transition duration-150 ease-in-out py-4 hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
  const arrow = (className: string) => <svg aria-hidden="true" className={className} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M7.21 14.77a.75.75 0 0 1 .02-1.06L11.17 10 7.23 6.29a.75.75 0 0 1 1.04-1.08l4.5 4.25a.75.75 0 0 1 0 1.08l-4.5 4.25a.75.75 0 0 1-1.06-.02Z" clipRule="evenodd" /></svg>;
  if (simple) return <a href={destination} className={base}>{text}{arrow('ml-4 mt-1 size-5 rtl:rotate-180')}</a>;
  return (
    <Link href={destination} prefetch={false} className={`group relative overflow-hidden ${base}`}>
      <span className="z-10 flex flex-row-reverse items-center gap-2 px-8 py-4">
        {arrow('size-5 rtl:rotate-180')}<span className="text-md">{text}</span>
      </span>
    </Link>
  );
}

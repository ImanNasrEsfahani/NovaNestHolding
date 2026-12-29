import React from 'react';
import NavigationButton from '@/components/common/NavigationButton';

interface AboutUsProps {
    lang: string;
    translations: {
        AboutUs: string;
        AboutUsContent: string | string[];
        ReadMore?: string;
    };
    href?: string;
    /** Reduce the space above About Us on the homepage's mobile layout only. */
    compactMobileTopSpacing?: boolean;
}

export default function AboutUs({ lang, translations, href, compactMobileTopSpacing = false }: AboutUsProps) {
    return (
        <section className={`w-full max-w-responsive mx-auto text-center pb-10 ${compactMobileTopSpacing ? 'pt-14 sm:pt-20' : 'pt-20'}`}>
            <h2 className="text-5xl font-header font-bold mb-4 text-gray-800 relative">{translations.AboutUs}</h2>
            <p className="text-gray-700 text-lg md:text-xl leading-relaxed text-justify md:text-center tracking-wide mb-8">
                {Array.isArray(translations.AboutUsContent)
                    ? translations.AboutUsContent.map((content, index) => (
                          <span key={index}>
                              {content}
                              {index < translations.AboutUsContent.length - 1 && <br />}
                          </span>
                      ))
                    : translations.AboutUsContent}
            </p>

            {href && (
              <div className="max-w-xs lg:w-[200px] mx-auto">
                <NavigationButton lang={lang} text={translations.ReadMore || ""} href={href} />
              </div>
            )}
        </section>
    );
};

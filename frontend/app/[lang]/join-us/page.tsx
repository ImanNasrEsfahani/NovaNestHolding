import Banner from '@/components/common/Banner';
import type { Metadata } from 'next';
import { getStaticPageMetadata } from '@/utils/pageMetadata';
import { getServerTranslation } from 'app/i18n';
import JoinOurTeam from '@/components/join-our-team/JoinOurTeam';

export function generateMetadata({ params: { lang } }: { params: { lang: string } }): Metadata {
  return getStaticPageMetadata('join-us', lang);
}

export default function ApplyFormPage({
  params: { lang }
}: {
  params: { lang: string };
}) {
  const { t } = getServerTranslation(lang, 'formComponent');

  return (
    <div dir={t('dir')}>
      <Banner
        image="/static/images/work-with-us/header.png"
        title={t('join-our-team', { returnObjects: true })['BannerTitle']}
        lang={lang}
      />
      <div className="max-w-responsive mx-auto">
        <JoinOurTeam lang={lang} />
      </div>
    </div>
  );
}

import { errorCopy, errorHomeHref, errorContactHref, errorPageCss } from '@/utils/errorPage';
import type { ErrorLanguage, ErrorStatus } from '@/utils/errorPage';

type Props = {
  status: ErrorStatus;
  lang: ErrorLanguage;
  embedded?: boolean;
  onRetry?: () => void;
};

/** Full-document links remain usable even when the Next client router failed. */
export default function ErrorPanel({ status, lang, embedded = false, onRetry }: Props) {
  const copy = errorCopy(status, lang);
  const dir = lang === 'fa' ? 'rtl' : 'ltr';
  return (
    <section lang={lang} dir={dir} aria-labelledby="nn-error-title"
      className={`nn-error${embedded ? ' nn-error--embedded' : ''}`}>
      <style>{errorPageCss}</style>
      <div className="nn-error__card">
        <div className="nn-error__brand"><span className="nn-error__logo" aria-hidden="true" />{copy.brand}</div>
        <p className="nn-error__code">{copy.code}</p>
        <h1 id="nn-error-title" className="nn-error__title">{copy.title}</h1>
        <p className="nn-error__description">{copy.description}</p>
        <div className="nn-error__actions">
          {onRetry && <button type="button" className="nn-error__action" onClick={onRetry}>{copy.retry}</button>}
          <a className={`nn-error__action${onRetry ? ' nn-error__action--secondary' : ''}`} href={errorHomeHref}>{copy.home}</a>
          <a className="nn-error__action nn-error__action--secondary" href={errorContactHref}>{copy.contact}</a>
        </div>
      </div>
    </section>
  );
}

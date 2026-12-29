import { versionedAssetUrl } from './versionedAssetUrl';

export type ErrorLanguage = 'en' | 'fa';
export type ErrorStatus = 404 | 500;

export const errorHomeHref = '/en';
export const errorContactHref = '/en/about-us#contact';

export function errorLanguage(pathname?: string | null): ErrorLanguage {
  return pathname === '/fa' || pathname?.startsWith('/fa/') ? 'fa' : 'en';
}

export function errorCopy(status: ErrorStatus, lang: ErrorLanguage) {
  if (lang === 'fa') return {
    brand: 'نووانست هلدینگ',
    code: status === 404 ? '۴۰۴' : '۵۰۰',
    title: status === 404 ? 'صفحه موردنظر یافت نشد' : 'مشکلی در نمایش صفحه رخ داد',
    description: status === 404
      ? 'ممکن است آدرس صفحه تغییر کرده باشد یا این صفحه دیگر در دسترس نباشد. از صفحه اصلی به بخش‌های فعال سایت دسترسی پیدا کنید.'
      : 'در حال حاضر نتوانستیم این صفحه را نمایش دهیم. لطفاً دوباره تلاش کنید یا به صفحه اصلی بازگردید.',
    home: 'بازگشت به صفحه اصلی',
    contact: 'تماس با ما',
    retry: 'تلاش مجدد',
  };
  return {
    brand: 'NovaNest Holding',
    code: String(status),
    title: status === 404 ? 'Page not found' : 'Something went wrong',
    description: status === 404
      ? 'The page may have moved or may no longer be available. You can find our current services and information on the home page.'
      : 'We could not display this page right now. Please try again or return to the home page.',
    home: 'Back to home',
    contact: 'Contact us',
    retry: 'Try again',
  };
}

// Self-contained styling: even an Edge 404 or failed root layout can render it.
// Do not use the image optimizer, translation loader or client store here.
export const errorPageCss = `
@font-face{font-family:NNErrorPersian;src:url('${versionedAssetUrl('/static/fonts/subset-IRANYekan.woff2')}') format('woff2');font-display:swap}
.nn-error{box-sizing:border-box;min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:32px 20px;background:#f7f3ee;color:#26324b;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;text-align:center}
.nn-error *{box-sizing:border-box}
.nn-error[dir=rtl]{font-family:NNErrorPersian,Tahoma,Arial,sans-serif}
.nn-error--embedded{min-height:68vh;padding:112px 20px 48px}
.nn-error__card{width:100%;max-width:680px;background:#fff;border:1px solid #e9ded1;border-top:4px solid #aa8453;border-radius:18px;box-shadow:0 14px 42px rgba(38,50,75,.09);padding:clamp(24px,5vw,56px)}
.nn-error__brand{display:flex;flex-direction:column;align-items:center;gap:8px;color:#26324b;font-size:16px;font-weight:650;line-height:1.5}
.nn-error__logo{width:72px;height:72px;background:url('${versionedAssetUrl('/static/images/novanest-holding.png')}') center/contain no-repeat;display:block}
.nn-error__code{font-size:clamp(56px,13vw,108px);font-weight:700;line-height:1.1;margin:22px 0 12px;color:#806037;letter-spacing:.03em}
.nn-error__title{font-size:clamp(24px,4.5vw,34px);line-height:1.45;margin:0 0 14px;font-weight:650;color:#26324b}
.nn-error__description{max-width:490px;margin:0 auto;color:#515d6e;font-size:16px;line-height:1.85}
.nn-error__actions{margin-top:28px;display:flex;flex-wrap:wrap;gap:12px;justify-content:center}
.nn-error__action{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:11px 22px;font:inherit;font-weight:650;line-height:1.45;text-decoration:none;border:1px solid #26324b;border-radius:9px;background:#26324b;color:#fff;cursor:pointer}
.nn-error__action--secondary{background:#fff;color:#26324b}
.nn-error__action:hover{background:#182236;color:#fff}
.nn-error__action:focus-visible{outline:3px solid #806037;outline-offset:4px}
@media(max-width:480px){.nn-error__actions{flex-direction:column}.nn-error__action{width:100%}.nn-error--embedded{padding-top:100px}}
`;

/** Serve a true 404 directly without rendering a potentially invalid locale. */
export function renderNotFoundDocument(lang: ErrorLanguage): string {
  const copy = errorCopy(404, lang);
  const dir = lang === 'fa' ? 'rtl' : 'ltr';
  return `<!doctype html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#f7f3ee"><link rel="icon" href="${versionedAssetUrl('/favicon.ico')}"><title>${copy.title} | ${copy.brand}</title><style>body{margin:0}${errorPageCss}</style></head><body><main class="nn-error" dir="${dir}"><div class="nn-error__card"><div class="nn-error__brand"><span class="nn-error__logo" aria-hidden="true"></span>${copy.brand}</div><p class="nn-error__code">${copy.code}</p><h1 class="nn-error__title">${copy.title}</h1><p class="nn-error__description">${copy.description}</p><div class="nn-error__actions"><a class="nn-error__action" href="${errorHomeHref}">${copy.home}</a><a class="nn-error__action nn-error__action--secondary" href="${errorContactHref}">${copy.contact}</a></div></div></main></body></html>`;
}

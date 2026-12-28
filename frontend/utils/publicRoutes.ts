import enTeam from '../app/i18n/locales/en/ourTeam.json';
import enAffiliates from '../app/i18n/locales/en/ourTeamAffiliates.json';
import faAffiliates from '../app/i18n/locales/fa/ourTeamAffiliates.json';

// Existing English pages (Academy remains linked from the Persian footer).
const staticPaths = [
  '', '/about-us', '/academy', '/acceleration', '/affiliate-registration-form',
  '/investment', '/investor-registration', '/join-as-a-mentor',
  '/join-as-a-trainee', '/join-our-team', '/our-team', '/pnp', '/startups-validation',
];
const profiles = Array.from(new Set(Object.values(enTeam.roles).flatMap(role =>
  role.people.map(person => person.slug).filter(Boolean))));
export const persianAffiliateSlugs = new Set(['sama-owj-middle-east', 'gohar-afarinan-farda', 'iran-job']);
const englishPartners = enAffiliates.affiliates.partners;
const persianPartners = faAffiliates.affiliates.partners.filter(partner =>
  persianAffiliateSlugs.has(partner.slug) && englishPartners.some(en => en.slug === partner.slug));

export const englishIndexablePaths = [
  ...staticPaths.map(path => `/en${path}`),
  ...profiles.map(slug => `/en/profile/${encodeURIComponent(slug)}`),
  ...englishPartners.map(partner => `/en/affiliate/${encodeURIComponent(partner.slug)}`),
];
export const persianIndexablePaths = persianPartners.map(partner =>
  `/fa/affiliate/${encodeURIComponent(partner.slug)}`);
const englishPages = new Set([
  ...englishIndexablePaths,
  ...englishPartners.filter(partner => Boolean(partner.primaryEmail)).map(partner =>
    `/en/affiliate/${encodeURIComponent(partner.slug)}/apply`),
]);
const persianPages = new Set([
  ...persianIndexablePaths,
  ...persianPartners.filter(partner => Boolean(partner.primaryEmail)).map(partner =>
    `/fa/affiliate/${encodeURIComponent(partner.slug)}/apply`),
]);

export type RouteDecision =
  | { kind: 'page'; lang: 'en' | 'fa' }
  | { kind: 'redirect'; path: string; status: 307 | 308 }
  | { kind: 'missing' };

/** Only redirect aliases that resolve to an existing page. Unknown paths stay 404. */
export function resolvePublicRoute(pathname: string): RouteDecision {
  const path = pathname === '/' ? '/' : pathname.replace(/\/$/, '');
  if (englishPages.has(path)) return { kind: 'page', lang: 'en' };
  if (persianPages.has(path)) return { kind: 'page', lang: 'fa' };
  if (['/join-us', '/en/join-us', '/fa/join-us'].includes(path)) {
    return { kind: 'redirect', path: '/en/join-our-team', status: 308 };
  }
  const englishPath = path === '/' || path === '/fa' ? '/en'
    : path.startsWith('/fa/') ? `/en${path.slice(3)}`
    : path.startsWith('/en/') || path === '/en' ? path : `/en${path}`;
  if (englishPages.has(englishPath)) return { kind: 'redirect', path: englishPath, status: 307 };
  return { kind: 'missing' };
}

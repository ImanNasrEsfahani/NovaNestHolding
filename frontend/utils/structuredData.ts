import { versionedAssetUrl } from './versionedAssetUrl';
import { SITE_URL } from './site';
import { getStaticPageMetadata, type StaticPageKey } from './pageMetadata';
import { metadataLanguage, summarizeMetadataText } from './socialMetadata';
import { persianAffiliateSlugs } from './publicLocalePolicy';
import type { Person } from '@/types/global';
import type { AffiliatePartner } from '@/components/our-team/AffiliateTypes';

export type SchemaNode = Record<string, unknown>;
export type SchemaGraph = { '@context': 'https://schema.org'; '@graph': SchemaNode[] };
const organizationId = `${SITE_URL}/#organization`;
const websiteId = `${SITE_URL}/#website`;
const home = `${SITE_URL}/en`;
const ref = (id: string) => ({ '@id': id });
const graph = (...nodes: SchemaNode[]): SchemaGraph => ({ '@context': 'https://schema.org', '@graph': nodes });

function localImage(path?: string): string | undefined {
  return path && /^\/static\/images\/[a-z0-9/_-]+\.(png|jpe?g|webp|svg)$/i.test(path) && !path.includes('..')
    ? new URL(versionedAssetUrl(path), `${SITE_URL}/`).href : undefined;
}

function externalUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : undefined;
  } catch { return undefined; }
}

export function serializeJsonLd(data: SchemaGraph): string {
  // JSON-LD is emitted into an HTML script element, not executed as JavaScript.
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

function organization(): SchemaNode {
  return {
    '@type': 'Organization', '@id': organizationId,
    name: 'NovaNest Holding', alternateName: 'نووانست هلدینگ', url: home,
    logo: localImage('/static/images/novanest-holding.png'),
    email: 'info@novanestholding.com', telephone: '+1-778-986-5432',
    address: { '@type': 'PostalAddress', streetAddress: '3833 Evergreen PL', addressLocality: 'Burnaby', addressRegion: 'BC', postalCode: 'V3J 0M2', addressCountry: 'CA' },
  };
}

function website(): SchemaNode {
  return { '@type': 'WebSite', '@id': websiteId, url: `${SITE_URL}/`, name: 'NovaNest Holding', publisher: ref(organizationId), inLanguage: ['en', 'fa'] };
}

function pageNode(url: string, name: string, description: string, lang: string, type = 'WebPage'): SchemaNode {
  return { '@type': type, '@id': `${url}#webpage`, url, name, description, inLanguage: lang, isPartOf: ref(websiteId), publisher: ref(organizationId) };
}

function breadcrumbs(url: string, trail: Array<{ name: string; url: string }>): SchemaNode {
  return { '@type': 'BreadcrumbList', '@id': `${url}#breadcrumbs`, itemListElement: trail.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: item.url })) };
}

const services: Partial<Record<StaticPageKey, string>> = {
  investment: 'Startup & Business Investment', acceleration: 'Startup & Business Acceleration', pnp: 'Entrepreneurship & Business Development',
};

export function staticPageSchema(page: StaticPageKey, lang: string): SchemaGraph | null {
  // The only public Persian pages are partner profiles and their forms.
  if (lang !== 'en' || page === 'join-us') return null;
  const metadata = getStaticPageMetadata(page, lang);
  const url = page === 'home' ? home : `${home}/${page}`;
  const name = typeof metadata.title === 'string' ? metadata.title : 'NovaNest Holding';
  const description = metadata.description || '';
  const node = pageNode(url, name, description, lang, page === 'about-us' ? 'AboutPage' : page === 'our-team' ? 'CollectionPage' : 'WebPage');
  const nodes: SchemaNode[] = [organization(), website(), node];
  if (page !== 'home') {
    const crumb = breadcrumbs(url, [{ name: 'Home', url: home }, { name: name.replace(/ \| NovaNest Holding$/, ''), url }]);
    node.breadcrumb = ref(`${url}#breadcrumbs`);
    nodes.push(crumb);
  }
  if (page === 'home' || page === 'about-us') node.about = ref(organizationId);
  const serviceName = services[page];
  if (serviceName) {
    node.mainEntity = ref(`${url}#service`);
    nodes.push({ '@type': 'Service', '@id': `${url}#service`, name: serviceName, description, url, provider: ref(organizationId) });
  }
  if (page === 'academy') {
    node.mainEntity = ref(`${url}#academy`);
    nodes.push({ '@type': 'EducationalOrganization', '@id': `${url}#academy`, name: 'NovaNest Academy', url, description, parentOrganization: ref(organizationId) });
  }
  return graph(...nodes);
}

export function mentorPageSchema(person: Person, lang: string): SchemaGraph | null {
  if (lang !== 'en' || !person.slug || !person.name) return null;
  const url = `${home}/profile/${encodeURIComponent(person.slug)}`;
  const description = summarizeMetadataText(person.about?.[0], 500);
  const node = pageNode(url, person.name, description, lang, 'ProfilePage');
  const personId = `${url}#person`;
  node.mainEntity = ref(personId);
  node.breadcrumb = ref(`${url}#breadcrumbs`);
  return graph(organization(), website(), node, {
    '@type': 'Person', '@id': personId, name: person.name, url,
    jobTitle: person.position || person.job_title, description,
    image: localImage(person.image), affiliation: ref(organizationId),
  }, breadcrumbs(url, [{ name: 'Home', url: home }, { name: 'Our Team', url: `${home}/our-team` }, { name: person.name, url }]));
}

export function affiliatePageSchema(partner: AffiliatePartner, lang: string): SchemaGraph | null {
  if (!partner.slug || !partner.name || (lang !== 'en' && !(lang === 'fa' && persianAffiliateSlugs.has(partner.slug)))) return null;
  const locale = metadataLanguage(lang);
  const path = `/affiliate/${encodeURIComponent(partner.slug)}`;
  const url = `${SITE_URL}/${locale}${path}`;
  // Keep the entity ID stable across the two language versions.
  const partnerId = `${home}${path}#organization`;
  const description = summarizeMetadataText(partner.description || partner.about?.[0], 500);
  const node = pageNode(url, partner.name, description, locale);
  node.mainEntity = ref(partnerId);
  node.breadcrumb = ref(`${url}#breadcrumbs`);
  return graph(organization(), website(), node, {
    '@type': 'Organization', '@id': partnerId, name: partner.name, description,
    url: `${home}${path}`, logo: localImage(partner.logo),
    sameAs: (partner.websites || []).map(externalUrl).filter(Boolean),
  }, breadcrumbs(url, [{ name: locale === 'fa' ? 'صفحه اصلی' : 'Home', url: home }, { name: locale === 'fa' ? 'تیم ما' : 'Our Team', url: `${home}/our-team` }, { name: partner.name, url }]));
}

import { affiliatePageSchema, mentorPageSchema, serializeJsonLd, staticPageSchema } from '@/utils/structuredData';
import enTeam from '../../app/i18n/locales/en/ourTeam.json';
import enAffiliates from '../../app/i18n/locales/en/ourTeamAffiliates.json';
import faAffiliates from '../../app/i18n/locales/fa/ourTeamAffiliates.json';
import type { Person } from '@/types/global';

describe('JSON-LD', () => {
  it('has distinct Holding and Academy IDs and no schema for retired locales', () => {
    const schema = staticPageSchema('academy', 'en')!;
    expect(schema['@graph'].filter(node => node['@type'] === 'EducationalOrganization')).toHaveLength(1);
    expect(new Set(schema['@graph'].map(node => node['@id'])).size).toBe(schema['@graph'].length);
    expect(staticPageSchema('academy', 'fa')).toBeNull();
    expect(staticPageSchema('join-us', 'en')).toBeNull();
  });
  it('marks up all public mentor profiles', () => {
    for (const person of enTeam.roles.Mentors.people) {
      const schema = mentorPageSchema(person as Person, 'en')!;
      expect(schema['@graph'].find(node => node['@type'] === 'Person')?.name).toBe(person.name);
      expect(mentorPageSchema(person as Person, 'fa')).toBeNull();
    }
  });
  it('uses a stable partner ID across languages', () => {
    for (const en of enAffiliates.affiliates.partners) {
      const fa = faAffiliates.affiliates.partners.find(p => p.slug === en.slug)!;
      const entity = (schema: ReturnType<typeof affiliatePageSchema>) => schema!['@graph'].find(node => String(node['@id']).includes('/affiliate/') && node['@type'] === 'Organization');
      expect(entity(affiliatePageSchema(en, 'en'))?.['@id']).toBe(entity(affiliatePageSchema(fa, 'fa'))?.['@id']);
      expect(affiliatePageSchema(fa, 'fa')).not.toBeNull();
    }
  });
  it('escapes HTML script closing tags without changing the JSON value', () => {
    const data = { '@context': 'https://schema.org' as const, '@graph': [{ name: '</script><script>alert(1)</script>' }] };
    const serialized = serializeJsonLd(data);
    expect(serialized).not.toContain('<');
    expect(JSON.parse(serialized)).toEqual(data);
  });
});

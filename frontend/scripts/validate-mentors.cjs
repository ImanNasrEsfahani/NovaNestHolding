/* Dependency-free validation of the bilingual public mentor directory.
 * Run from frontend/ with npm run validate:mentors. Also runs before npm run build.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const load = (file) => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const fields = ['slug', 'name', 'position', 'job_title', 'image', 'location', 'education', 'skills', 'interests', 'about', 'contactLinks'].sort();
const textFields = ['slug', 'name', 'position', 'job_title', 'image', 'location', 'education'];
const nonempty = (v) => typeof v === 'string' && v.trim().length > 0;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateContact(link, context) {
  assert(link && typeof link === 'object' && !Array.isArray(link), `${context}: invalid contact link`);
  assert(Object.keys(link).every((k) => ['type', 'value', 'label', 'message'].includes(k)), `${context}: unexpected contact field`);
  assert(nonempty(link.type) && nonempty(link.value), `${context}: missing contact type/value`);
  for (const k of ['label', 'message']) {
    if (k in link) assert(typeof link[k] === 'string', `${context}: ${k} must be a string`);
  }
  const type = link.type.toLowerCase().trim();
  const value = link.value.trim();
  if (['phone', 'tel', 'whatsapp'].includes(type)) {
    assert(/^[+\d\s().-]+$/.test(value) && /^\+?\d{7,15}$/.test(value.replace(/[\s().-]/g, '')), `${context}: invalid phone number`);
  } else if (['email', 'mail'].includes(type)) {
    assert(emailPattern.test(value), `${context}: invalid contact email`);
  } else {
    let url;
    try { url = new URL(value); } catch { throw new Error(`${context}: invalid contact URL`); }
    assert(url.protocol === 'https:' && url.hostname && !url.username && !url.password, `${context}: unsafe contact URL`);
    if (type === 'linkedin') assert(/^https:\/\/(?:www\.)?linkedin\.com\//i.test(value), `${context}: invalid LinkedIn URL`);
  }
}

function readWebpDimensions(data, context) {
  assert(data.length >= 20 && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP', `${context}: invalid WebP signature`);
  assert.equal(data.readUInt32LE(4) + 8, data.length, `${context}: invalid RIFF size`);
  let dimensions;
  let imageChunk = false;
  for (let offset = 12; offset < data.length;) {
    assert(offset + 8 <= data.length, `${context}: truncated chunk`);
    const type = data.toString('ascii', offset, offset + 4);
    const size = data.readUInt32LE(offset + 4);
    const start = offset + 8;
    const next = start + size + (size % 2);
    assert(next <= data.length, `${context}: truncated chunk data`);
    if (type === 'VP8X') {
      assert(size === 10, `${context}: invalid VP8X`);
      assert((data[start] & 2) === 0, `${context}: animated portrait is not allowed`);
      dimensions = [data.readUIntLE(start + 4, 3) + 1, data.readUIntLE(start + 7, 3) + 1];
    } else if (type === 'VP8 ') {
      assert(size >= 10 && data[start + 3] === 0x9d && data[start + 4] === 1 && data[start + 5] === 0x2a, `${context}: invalid VP8 image`);
      const actual = [data.readUInt16LE(start + 6) & 0x3fff, data.readUInt16LE(start + 8) & 0x3fff];
      if (dimensions) assert.deepEqual(actual, dimensions, `${context}: inconsistent canvas`);
      dimensions = actual;
      imageChunk = true;
    } else if (type === 'VP8L') {
      assert(size >= 5 && data[start] === 0x2f, `${context}: invalid VP8L image`);
      const bits = data.readUInt32LE(start + 1);
      const actual = [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
      if (dimensions) assert.deepEqual(actual, dimensions, `${context}: inconsistent canvas`);
      dimensions = actual;
      imageChunk = true;
    }
    offset = next;
  }
  assert(imageChunk && dimensions, `${context}: missing image payload`);
  return dimensions;
}

function validateDirectory({ checkImages = true } = {}) {
  const teams = Object.fromEntries(['en', 'fa'].map((lang) => [lang, load(`app/i18n/locales/${lang}/ourTeam.json`)]));
  const emails = load('components/profile/mentorOrganizationEmails.json');
  const checkedImages = new Set();
  const slugs = {};
  for (const lang of ['en', 'fa']) {
    const roles = teams[lang].roles;
    assert.deepEqual(Object.keys(roles), ['Mentors'], `${lang}: use the canonical mentor directory; team members belong in ourTeamMembers.json`);
    assert(Array.isArray(roles.Mentors.people) && roles.Mentors.people.length > 0, `${lang}: missing mentors`);
    slugs[lang] = roles.Mentors.people.map((p) => p.slug);
    assert.equal(new Set(slugs[lang]).size, slugs[lang].length, `${lang}: duplicate mentor slug`);
    for (const [role, group] of Object.entries(roles)) {
      assert(Array.isArray(group.people), `${lang}/${role}: people must be an array`);
      for (const p of group.people) {
        const context = `${lang}/${role}/${p.slug}`;
        assert.deepEqual(Object.keys(p).sort(), fields, `${context}: expected exactly 11 fields`);
        for (const key of textFields) assert(nonempty(p[key]), `${context}: missing ${key}`);
        assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug), `${context}: invalid slug`);
        for (const key of ['skills', 'interests', 'about']) {
          assert(Array.isArray(p[key]) && p[key].length > 0 && p[key].every(nonempty), `${context}: invalid ${key}`);
        }
        assert(Array.isArray(p.contactLinks), `${context}: contactLinks must be an array`);
        p.contactLinks.forEach((link) => validateContact(link, context));
        assert.equal(p.image, `/static/images/our-team/mentors/${p.slug}.webp`, `${context}: incorrect mentor image path`);
        if (checkImages && !checkedImages.has(p.image)) {
          const image = fs.readFileSync(path.join(root, 'public', p.image.slice(1)));
          assert.deepEqual(readWebpDimensions(image, context), [768, 1024], `${context}: expected 768x1024 WebP`);
          checkedImages.add(p.image);
        }
        if (lang === 'fa') assert(/[\u0600-\u06ff]/.test(p.name) && /[\u0600-\u06ff]/.test(p.about.join(' ')), `${context}: missing Persian content`);
        const email = emails[p.slug];
        assert(typeof email === 'string' && emailPattern.test(email) && /@novanestholding\.com$/i.test(email), `${context}: missing corporate display email`);
      }
    }
  }
  assert.deepEqual(slugs.fa, slugs.en, 'Mentor slugs/order differ between EN and FA');
  assert.deepEqual(Object.keys(emails).sort(), [...slugs.en].sort(), 'Corporate email directory and mentor list differ');
  // One image path in both locales; current contact URLs may differ by locale.
  console.log(`Mentor validation passed: ${slugs.en.length} EN + ${slugs.fa.length} FA, 11 fields each, ${checkedImages.size} WebP assets checked${checkImages ? '' : ' (data-only test)'}.`);
}

if (require.main === module) validateDirectory();
module.exports = { validateDirectory, readWebpDimensions };

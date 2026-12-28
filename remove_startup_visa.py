#!/usr/bin/env python3
"""Run with Python 3 from the NovaNestHolding checkout, AFTER extracting the ZIP.
No third-party packages, no Git commits, no server or database access.
Previews all changes; use --dry-run to inspect without any writes.
"""
import argparse
import json
import os
import re
import subprocess
from pathlib import Path

DELETE = [
    'frontend/app/[lang]/startup/page.tsx',
    'frontend/app/[lang]/startup/layout.tsx',
    'frontend/app/i18n/locales/en/startUp.json',
    'frontend/app/i18n/locales/fa/startUp.json',
    'frontend/components/startup/WhoCanApply.tsx',
    'frontend/components/startup/Why.tsx',
    'frontend/components/startup/TwoColumnShowcase.tsx',
    'frontend/public/static/images/home/features/startup-visa.png',
]
DELETE += ['frontend/public/static/images/startup/' + name for name in (
    'catalogue-cover.png', 'diaco-center.png', 'gateway.webp', 'handicraft.png',
    'header-mobile.png', 'header.png', 'landa-gene.png', 'landa-trip.png',
    'nature-of-startups.webp', 'startup-visa-canada-roadmap.png', 'team.png', 'vision-raft.png',
    'icons/award.svg', 'icons/building-2.svg', 'icons/file-text.svg', 'icons/globe.svg',
    'icons/graduation-cap.svg', 'icons/handshake.svg', 'icons/trending-up.svg', 'icons/users.svg',
)]
DELETE += ['frontend/public/static/pdfs/startup-visa-canada-catalogue-novanest-venture-' + lang + '.pdf' for lang in ('en', 'fa', 'zh')]
PROTECTED = ['frontend/components/startup/Accordions.tsx', 'frontend/public/static/images/startup/circle-check.svg', 'frontend/app/[lang]/startups-validation/page.tsx', 'frontend/app/[lang]/pnp/page.tsx']
# These files were checked against GitHub: t comes from formComponent,
# and startUp is a nested key used by the live Startup Validation form.
VALIDATION_KEY_USERS = {
    'frontend/app/[lang]/startups-validation/page.tsx',
    'frontend/components/startups-form/StartUpFirstSaleRefactor.tsx',
    'frontend/components/startups-form/StartUpMvpRefactore.tsx',
    'frontend/components/startups-form/StartUpSaleDevelopRefactore.tsx',
    'frontend/components/startups-form/StartupFormBusinessModel.tsx',
    'frontend/components/startups-form/StartupFormForm.tsx',
}
OLD_DESC = 'Get detailed information about the Canada Startup Visa program, including step-by-step application process, success stories and roadmap.'
NEW_DESC = 'Explore Canadian provincial entrepreneur programs (PNP), including eligibility requirements, application steps and business establishment pathways.'
OLD_STORY = 'Canada’s investment and immigration programs (Startup Visa and Provincial Entrepreneurship)'
NEW_STORY = 'Canada’s investment and provincial entrepreneurship programs'
OLD_BULLET = '• Delivering specialized services within the Canada Start-up Visa Program'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path.cwd())
    parser.add_argument('--dry-run', action='store_true')
    args = parser.parse_args()
    root = args.root.resolve()
    if not (root / '.git').exists() or not all((root / p).is_file() for p in PROTECTED):
        raise SystemExit('ERROR: Run from the NovaNestHolding repository root, or specify --root.')
    def safe(rel):
        p = root / rel
        if p.resolve() != p or not p.resolve().is_relative_to(root):
            raise SystemExit('ERROR: symbolic link or unsafe path: ' + rel)
        return p
    # Confirm replacement files were extracted before touching dependencies.
    if 'ACTIVE_SERVICE_CHOICES' not in safe('backend/forms/consultation_requests.py').read_text(encoding='utf-8'):
        raise SystemExit('ERROR: Extract the replacement ZIP first.')
    if 'startUp.json' in safe('frontend/types/i18n.ts').read_text(encoding='utf-8'):
        raise SystemExit('ERROR: Extract the replacement ZIP first (i18n imports still present).')
    changes = {}
    def edit(rel, transform):
        p = safe(rel)
        old = p.read_bytes()
        raw = old.decode('utf-8-sig')
        new = transform(raw)
        if new != raw:
            if rel.endswith('.json'): json.loads(new)
            changes[rel] = (old, (b'\xef\xbb\xbf' if old.startswith(b'\xef\xbb\xbf') else b'') + new.encode('utf-8'))
    def remove_key(raw, key):
        obj = json.loads(raw)
        if key not in obj: return raw
        del obj[key]
        indent = re.search(r'\n( +)"', raw)
        out = json.dumps(obj, ensure_ascii=False, indent=len(indent.group(1)) if indent else 2)
        return out + ('\n' if raw.endswith('\n') else '')
    def remove_bullets(raw):
        # Delete only exact present-service bullet; retain historical experience.
        lines = raw.splitlines(keepends=True)
        out = ''.join(l for l in lines if l.strip().rstrip(',') != json.dumps(OLD_BULLET, ensure_ascii=False))
        if out != raw: json.loads(out)
        return out
    for lang in ('en', 'fa'):
        prefix = 'frontend/app/i18n/locales/' + lang + '/'
        edit(prefix + 'pnp.json', lambda s: s.replace(OLD_DESC, NEW_DESC))
        edit(prefix + 'aboutUs.json', lambda s: s.replace(OLD_STORY, NEW_STORY))
        edit(prefix + 'ourTeam.json', remove_bullets)
        edit(prefix + 'mainPage.json', lambda s: remove_key(s, 'StartUp Visa'))
        edit(prefix + 'formComponent.json', lambda s: remove_key(s, 'startupApplicantForm'))
        form_rel = prefix + 'formComponent.json'
        before = json.loads(safe(form_rel).read_text(encoding='utf-8-sig'))
        after = json.loads(changes[form_rel][1].decode('utf-8-sig')) if form_rel in changes else before
        if 'startUp' not in before or before['startUp'] != after.get('startUp'):
            raise SystemExit('ERROR: Startup Validation translation key missing or changed: ' + form_rel)
    edit('frontend/services/forms/small-reservation/index.ts', lambda s: s.replace("'entrepreneur-pnp' | 'startup'", "'entrepreneur-pnp'"))
    edit('frontend/components/common/form/SmallReservationFormClient.tsx', lambda s: s.replace("'entrepreneur-pnp', 'startup'", "'entrepreneur-pnp'"))
    edit('frontend/app/sitemap.ts', lambda s: s.replace('these or the archived /startup route in the public indexable sitemap.', 'these in the public indexable sitemap.'))
    # Inspect tracked source (including local edits), not generated directories.
    tracked = subprocess.check_output(['git', '-C', str(root), 'ls-files', '-z'], text=False).decode('utf-8').split('\0')
    candidates = {rel for rel in DELETE if safe(rel).is_file()}
    # Match actual asset paths and unique component imports, never generic startup terms.
    refs = {}
    for rel in tracked:
        if not rel.startswith('frontend/') or rel in candidates or not rel.endswith(('.ts','.tsx','.js','.jsx','.json','.css','.md','.cjs','.mjs')): continue
        p = safe(rel)
        if not p.is_file(): continue
        try: s = changes[rel][1].decode('utf-8-sig') if rel in changes else p.read_text(encoding='utf-8-sig')
        except UnicodeError: continue
        for target in candidates:
            if '/public/' in target:
                needle = target.split('/public', 1)[1]
                match = needle in s
            elif target.endswith('/startUp.json'):
                # startUp is also a KEY inside formComponent.json, not the
                # retired startUp translation namespace. Only exempt verified
                # key accesses; keep direct imports and other usages guarded.
                if rel.endswith('/formComponent.json'):
                    inspected = re.sub(r'"startUp"\s*:', '"__validation_key__":', s)
                elif rel in VALIDATION_KEY_USERS and re.search(
                    r"const\s*\{\s*t\s*\}\s*=\s*getServerTranslation\(\s*lang\s*,\s*['\"]formComponent['\"]\s*\)", s
                ):
                    inspected = re.sub(r"\bt\s*\(\s*(['\"])startUp\1(?=\s*[,\)])", 't("__validation_key__"', s)
                else:
                    inspected = s
                match = bool(re.search(r"(?:['\"]startUp['\"]|(?:/|['\"])startUp\.json|startUp:)", inspected))
            elif '/components/startup/' in target:
                name = Path(target).stem
                match = bool(re.search(r'\b' + re.escape(name) + r'\b', s)) if name != 'Why' else bool(re.search(r'(?:components/)?startup/Why(?:[\'\"]|\.tsx)', s))
            else: match = False
            if match: refs.setdefault(target, []).append(rel)
    if refs:
        print('STOP: references to files scheduled for deletion remain:')
        for target, sources in sorted(refs.items()): print(target, '<-', ', '.join(sources))
        raise SystemExit('No files changed. Review the references first.')
    for rel in sorted(changes): print('UPDATE', rel)
    for rel in sorted(candidates): print('DELETE', rel)
    print(f'Planned: {len(changes)} local content updates, {len(candidates)} deletions.')
    if args.dry_run or not (changes or candidates): return
    if input('Type REMOVE SUV to proceed: ').strip() != 'REMOVE SUV':
        print('Cancelled. No files changed.'); return
    # Check again before writing; never overwrite concurrent local edits.
    for rel, (old, _) in changes.items():
        if safe(rel).read_bytes() != old: raise SystemExit('File changed during review: ' + rel)
    for rel, (_, new) in changes.items():
        p = safe(rel)
        tmp = p.with_name(p.name + '.suv-tmp')
        with tmp.open('xb') as f: f.write(new)
        os.replace(tmp, p)
    for rel in sorted(candidates): safe(rel).unlink()
    for rel in ('frontend/app/[lang]/startup', 'frontend/public/static/images/startup/icons'):
        try: safe(rel).rmdir()
        except OSError: pass
    print('Finished. Review git diff and git status before committing. No Git or server changes made automatically.')

if __name__ == '__main__':
    main()

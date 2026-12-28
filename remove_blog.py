#!/usr/bin/env python3
"""Remove only audited legacy Blog/Magazine files after extracting the ZIP.
Run from the NovaNestHolding repository root: python remove_blog.py --dry-run
No packages required. Git is used to list source files, not to modify the index.
"""
import argparse
import hashlib
from pathlib import Path
import re
import subprocess
import sys

TARGETS = {
    'frontend/app/i18n/locales/en/magazine.json': '39174ae83af7b56d901a1947721f069d4ecce933',
    'frontend/app/i18n/locales/fa/magazine.json': 'eb7cb2b768e40fe5b8f50fad5b8bc1b8b56fa2fc',
    'frontend/public/static/images/home/magazine/annie-spratt-hWJsOnaWTqs-unsplash 1.webp': '15fdbcdba2061342a773a3e116ed1eb3cfd0c31d',
    'frontend/public/static/images/home/magazine/emile-perron-xrVDYZRGdw4-unsplash 1.webp': '8aa46f985e0cd503b41c672744b88a536182c141',
    'frontend/public/static/images/home/magazine/magazine-hero.webp': 'd2e30b36303b4b919dab4928ae3a89825f921448',
    'frontend/public/static/images/home/magazine/remy_loz-3S0INpfREQc-unsplash (1) 1.webp': '05f5a51ade39f6f23ecb7b7e7e1c082688c5a7d9',
    'frontend/utils/fetchBlogData.ts': 'da5a89f7527d2ffc0232aa083c4af47e5386c02b',
    'frontend/utils/useFetchBlog.ts': '3f4841c4b70ca745562ebd64db1275e500e5eaa0',
}
REPLACEMENTS = {'backend/config/urls.py': '4f04baaa224db59a0f3cb825f0fab93b7baf8a3d', 'frontend/app/[lang]/statics.ts': 'cf444a14d10b0777d10c0c0a91a7515511adc5c4', 'frontend/app/i18n/locales/en/MentorForm.json': '71ef6c348aa3cabd9358e3cb00979db5f0d40601', 'frontend/app/i18n/locales/en/cardData.json': 'c06d8c30f967064a39ecb06f240bbee5ed90ae7a', 'frontend/app/i18n/locales/fa/MentorForm.json': '2948237f0471b632f59bee627e536c256caabd78', 'frontend/app/i18n/locales/fa/cardData.json': '5a6c6b1779f8de44a55c68c2f374747e5d23ffbd', 'frontend/stores/dataStore.ts': 'bab8291be055ba6596a9e7df543d857055285796', 'frontend/types/global.d.ts': '94485b4859eb0a666fa165a60c8b1fdb8c4149de', 'frontend/types/i18n.ts': 'b2d41e2fc95d74ea70150e3816eafceac909bcf0'}
TEXT_SUFFIXES = {'.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json', '.py', '.html', '.htm', '.css', '.scss', '.xml', '.yaml', '.yml', '.md', '.txt', '.ini', '.conf', '.toml', '.sh', '.ps1', '.svg'}
# Match specific modules, namespaces, image names and obsolete symbols, not
# unrelated terms such as "categories", "tags", "cardData" or "startup".
REFERENCE = re.compile(
    r'\b(?:useFetchBlog|FetchBlogData|MagazineData|SportsInterface|cardData2|setCardsData|setCardData|setCategories|setTags)\b'
    r'|\b(?:eNmagazine|fAmagazine)\b'
    r'|[\"\']magazine(?:\.json)?[\"\']'
    r'|(?:/|\\)magazine(?:/|\\|\.json)'
    r'|/blog(?:/|[?\#\"\'\s]|$)'
    r'|\bNovaNest blogs\b'
    r'|' + '|'.join(re.escape(Path(p).name) for p in TARGETS if p.endswith('.webp')),
    re.IGNORECASE,
)


def git_blob(data):
    return hashlib.sha1(b'blob ' + str(len(data)).encode('ascii') + b'\0' + data).hexdigest()


def matches(path, expected):
    data = path.read_bytes()
    return git_blob(data) == expected or (path.suffix.lower() in TEXT_SUFFIXES and git_blob(data.replace(b'\r\n', b'\n')) == expected)


def checked_path(root, relative):
    p = root / relative
    # Do not follow links or junctions outside the working tree.
    if p.resolve() != p.absolute() or p.is_symlink():
        raise ValueError('Unsafe path: ' + relative)
    return p


def tracked_sources(root):
    result = subprocess.run(['git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', 'frontend', 'backend'], cwd=root, check=True, stdout=subprocess.PIPE)
    for name in sorted(set(result.stdout.decode('utf-8').split('\0'))):
        if (name and name not in TARGETS
                and Path(name).name not in {'package-lock.json', 'npm-shrinkwrap.json', 'pnpm-lock.yaml', 'yarn.lock'}
                and Path(name).suffix.lower() in TEXT_SUFFIXES):
            p = root / name
            if p.is_file() and not p.is_symlink():
                yield name, p


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dry-run', action='store_true', help='Check and display changes; do not delete anything.')
    args = parser.parse_args()
    root = Path.cwd().resolve()
    if not (root / 'frontend/package.json').is_file() or not (root / 'backend/config/urls.py').is_file() or not (root / '.git').exists():
        print('STOP: Run from the repository root (frontend, backend, .git).')
        return 1
    try:
        changed = [name for name, digest in REPLACEMENTS.items() if not checked_path(root, name).is_file() or not matches(root / name, digest)]
        if changed:
            print('STOP: Install the ZIP first. These replacement files are missing or differ from the supplied versions:')
            print('\n'.join(changed))
            print('If you have local edits, review them before replacing. No files changed.')
            return 1
        pending = []
        for name, digest in TARGETS.items():
            p = checked_path(root, name)
            if not p.exists():
                continue
            if not p.is_file() or not matches(p, digest):
                print('STOP: Target differs from the audited GitHub version:', name)
                print('No files changed. Review this file before deleting it manually.')
                return 1
            pending.append((name, p, digest))
        refs = []
        for name, p in tracked_sources(root):
            content = p.read_text(encoding='utf-8-sig', errors='replace')
            for number, line in enumerate(content.splitlines(), 1):
                if REFERENCE.search(line):
                    refs.append(f'{name}:{number}')
            # Store-specific fields can also be accessed without a setter.
            if re.search(r'\b(?:useSubmit|SubmitStore|SubmitState)\b', content) and name != 'frontend/stores/dataStore.ts':
                for number, line in enumerate(content.splitlines(), 1):
                    if re.search(r'\.(?:cardsData|cardData|categories|tags)\b', line):
                        refs.append(f'{name}:{number} (possible old store field)')
        if refs:
            print('STOP: Possible remaining Blog/Magazine references:')
            print('\n'.join(sorted(set(refs))))
            print('No files changed. Review these references; do not remove unrelated features.')
            return 1
        print(f'{len(pending)} audited files to delete; {len(TARGETS)-len(pending)} already absent:')
        for name, _, _ in pending:
            print('  DELETE ' + name)
        if args.dry_run or not pending:
            print('No files changed.')
            return 0
        if input('Type REMOVE BLOG to confirm: ').strip() != 'REMOVE BLOG':
            print('Cancelled. No files changed.')
            return 0
        # Recheck before any deletion, including changes made during the prompt.
        for name, p, digest in pending:
            if checked_path(root, name) != p or not p.is_file() or not matches(p, digest):
                print('STOP: File changed during confirmation:', name)
                return 1
        for name, p, _ in pending:
            p.unlink()
            print('Deleted:', name)
        folder = root / 'frontend/public/static/images/home/magazine'
        if folder.is_dir() and not folder.is_symlink():
            try:
                folder.rmdir()  # Empty directory only; never recursive.
            except OSError:
                pass
        print('Done. Review git status and run your frontend build before committing.')
        return 0
    except (OSError, ValueError, subprocess.CalledProcessError) as exc:
        print('STOP:', exc)
        print('Review git status before retrying.')
        return 1


if __name__ == '__main__':
    sys.exit(main())

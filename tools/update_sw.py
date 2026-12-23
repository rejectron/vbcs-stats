#!/usr/bin/env python3
"""Refresh the offline file list and build id in sw.js.

Usage (from the app folder):  python3 tools/update_sw.py

Run it after changing any file of the app. The build id is a hash of every file
the app needs, so tablets only download a new version when something changed.
tests/sw.test.mjs computes the same hash and fails if sw.js is out of date.
"""
import hashlib
import os
import re
import sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
TOP = ['index.html', 'manifest.webmanifest']
DIRS = ['css', 'js', 'icons', 'img']


def app_files():
    files = list(TOP)
    for d in DIRS:
        for base, _dirs, names in os.walk(os.path.join(ROOT, d)):
            for n in names:
                if n.startswith('.'):
                    continue
                files.append(os.path.relpath(os.path.join(base, n), ROOT).replace(os.sep, '/'))
    return sorted(files)


def build_id(files):
    h = hashlib.sha256()
    for f in files:
        h.update(f.encode('utf-8') + b'\0')
        with open(os.path.join(ROOT, f), 'rb') as fh:
            h.update(fh.read())
        h.update(b'\0')
    return h.hexdigest()[:10]


def main():
    files = app_files()
    build = build_id(files)
    path = os.path.join(ROOT, 'sw.js')
    src = open(path, encoding='utf-8').read()
    listing = 'const FILES = [\n' + ''.join(f"  '{f}',\n" for f in files) + '];'
    out, n1 = re.subn(r"const BUILD = '[^']*';", f"const BUILD = '{build}';", src, count=1)
    out, n2 = re.subn(r'const FILES = \[[^\]]*\];', listing, out, count=1)
    if n1 != 1 or n2 != 1:
        sys.exit('sw.js: BUILD / FILES markers not found')
    if out != src:
        open(path, 'w', encoding='utf-8').write(out)
    print(f'sw.js: build {build}, {len(files)} files' + ('' if out != src else ' (unchanged)'))


if __name__ == '__main__':
    main()

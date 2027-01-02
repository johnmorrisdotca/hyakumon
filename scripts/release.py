#!/usr/bin/env python3
"""Copy the White Room (concepts/2) into public/, the folder Vercel serves, add the production head tags, and write a page for every crest.
The preview pictures (public/og/) are made apart, by concepts/2/scripts/make-og-images.mjs."""
import re, shutil, subprocess, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
src, out = root / "concepts" / "2", root / "public"
# crests added since the last release get their day as the crest of the day
subprocess.run(["node", str(root / "scripts" / "make-day-rounds.mjs")], cwd=root, check=True)
subprocess.run(["pnpm", "typecheck"], cwd=root, check=True)
subprocess.run(["pnpm", "build"], cwd=root, check=True)
# a language with a gap in its words, or a string left in the code, stops the release here
subprocess.run(["pnpm", "lint:i18n"], cwd=root, check=True)
subprocess.run(["pnpm", "test:coverage"], cwd=root, check=True)
subprocess.run(["node", str(root / "scripts" / "check-works.mjs")], check=True)
for f in src.iterdir():
    if f.is_file() and f.suffix in {".html", ".js", ".css"}:
        shutil.copy2(f, out / f.name)
shutil.rmtree(out / "i18n", ignore_errors=True)
(out / "i18n").mkdir()
for f in (src / "i18n").glob("*.js"):
    if f.name != "pseudo.js":
        shutil.copy2(f, out / "i18n" / f.name)
shutil.rmtree(out / "data", ignore_errors=True)
if (src / "data").is_dir():
    shutil.copytree(src / "data", out / "data")
page = out / "index.html"
s = page.read_text()
s = re.sub(r"<title>[^<]*</title>", "<title>百紋 Hyakumon — a gallery of Japanese family crests</title>", s, count=1)
if "og:title" not in s:
    head = """<base href="/" />
<link rel="canonical" href="https://hyakumon.com/" />
<meta property="og:title" content="百紋 Hyakumon" />
<meta property="og:description" content="A gallery of Japanese family crests, each drawn before your eyes with compass and ruler. 家紋の展示室。" />
<meta property="og:image" content="https://hyakumon.com/og.png" />
<meta property="og:url" content="https://hyakumon.com/" />
<meta property="og:type" content="website" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="icon" href="/favicon.ico" sizes="48x48" />
<link rel="icon" href="/icon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-icon.png" />
"""
    s = s.replace('<meta name="theme-color"', head + '<meta name="theme-color"', 1)
page.write_text(s)
# one page for every crest, and the sitemap
subprocess.run(["node", str(src / "scripts" / "make-crest-pages.mjs")], check=True)
subprocess.run(["node", str(root / "scripts" / "check-addresses.mjs")], check=True)
print("public/ updated:", sorted(p.name for p in out.iterdir()))

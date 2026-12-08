#!/usr/bin/env python3
"""Copy the White Room (concepts/2) into public/, the folder Vercel serves, add the production head tags, and write a page for every crest.
The preview pictures (public/og/) are made apart, by concepts/2/scripts/make-og-images.mjs."""
import re, shutil, subprocess, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
src, out = root / "concepts" / "2", root / "public"
# no tracked text file names the project's owner; copyright lines, contact addresses, LICENSE, NOTICE, package files and the
# shipped credit strings in the i18n dictionaries are the exceptions
name = "".join(chr(c) for c in (74, 111, 104, 110))
word, email = re.compile(r"\b" + name + r"\b", re.I), re.compile(r"[\w.+-]+@[\w.-]+")
skip = re.compile(r"(^|/)(LICENSE|NOTICE(\.md)?|package(-lock)?\.json|pnpm-lock\.yaml)$|/i18n/[\w-]+\.js$")
named = []
for f in subprocess.run(["git", "ls-files"], cwd=root, check=True, capture_output=True, text=True).stdout.split("\n"):
    if not f or skip.search(f):
        continue
    try:
        text = (root / f).read_text()
    except (UnicodeDecodeError, FileNotFoundError):
        continue
    named += [f"{f}:{n}" for n, line in enumerate(text.split("\n"), 1) if "©" not in line and "Copyright" not in line and word.search(email.sub("", line))]
if named:
    raise SystemExit("a file names the project's owner (state rules plainly, with their date):\n" + "\n".join(named))
# a language with a gap in its words, or a string left in the code, stops the release here
subprocess.run(["node", str(src / "scripts" / "check-i18n.mjs")], check=True)
for check in ("check-works.mjs", "check-coverage.mjs", "check-museum.mjs", "check-building.mjs", "growth.mjs", "check-walk.mjs", "check-house-seats.mjs"):
    subprocess.run(["node", str(root / "scripts" / check)], check=True)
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
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Ccircle cx='32' cy='32' r='30' fill='%23d3281d'/%3E%3Ctext x='32' y='42' font-size='26' text-anchor='middle' fill='white' font-family='sans-serif' font-weight='700'%3E%E7%99%BE%3C/text%3E%3C/svg%3E" />
"""
    s = s.replace('<meta name="theme-color"', head + '<meta name="theme-color"', 1)
page.write_text(s)
# one page for every crest, and the sitemap
subprocess.run(["node", str(src / "scripts" / "make-crest-pages.mjs")], check=True)
subprocess.run(["node", str(root / "scripts" / "check-addresses.mjs")], check=True)
print("public/ updated:", sorted(p.name for p in out.iterdir()))

#!/usr/bin/env python3
"""Build dist/ from src/. `--refresh` pulls the current merged fixes from GitHub (needs gh)."""
import datetime as dt, html, json, os, pathlib, shutil, subprocess, sys
R = pathlib.Path(__file__).parent
DATA = R / "data/prs.json"
Q = '{search(query:"author:Valexander7 is:pr is:merged is:public -user:Valexander7",type:ISSUE,first:100){nodes{... on PullRequest{number title url mergedAt repository{nameWithOwner}}}}}'
if "--refresh" in sys.argv:
    try:
        new = subprocess.run(["gh", "api", "graphql", "-f", "query=" + Q], capture_output=True, text=True, check=True).stdout
        fresh, old = json.loads(new), json.loads(DATA.read_text())
        size = lambda d: len(d["data"]["search"]["nodes"])
        if size(fresh) >= size(old):
            DATA.write_text(json.dumps(fresh, indent=1, ensure_ascii=False))
        else:
            print("Refresh returned fewer fixes than saved, keeping saved data")
    except Exception as e:
        print("Refresh failed, using saved data:", e)
prs = sorted(json.loads(DATA.read_text())["data"]["search"]["nodes"], key=lambda p: p["mergedAt"])[:100]
manila = dt.timezone(dt.timedelta(hours=8))
day = lambda p: dt.datetime.fromisoformat(p["mergedAt"].replace("Z", "+00:00")).astimezone(manila).strftime("%B %-d, %Y")
e = lambda s: html.escape(s, quote=True)
name = lambda p: p["repository"]["nameWithOwner"]
meta = lambda p: f"{name(p)}, merged {day(p)}"
last = prs[-1]
board = "\n".join(
    f'<li><button type="button" aria-pressed="{"true" if p is last else "false"}" aria-label="Fix {i}: {e(p["title"])}" data-t="{e(p["title"])}" data-m="{e(meta(p))}" data-u="{e(p["url"])}"></button></li>'
    for i, p in enumerate(prs, 1)) + "\n" + "<li aria-hidden=\"true\"><i></i></li>" * (100 - len(prs))
listing = "\n".join(f'<li><a href="{e(p["url"])}">{e(p["title"])}</a>, {e(name(p))}</li>' for p in reversed(prs))
base = os.environ.get("SITE_URL", "").rstrip("/")
og = f'<link rel="canonical" href="{base}/"><meta property="og:url" content="{base}/"><meta property="og:image" content="{base}/assets/share.png"><meta name="twitter:card" content="summary_large_image">' if base else ""
v = dict(COUNT=len(prs), PROJECTS=len({name(p) for p in prs}), FIRST=day(prs[0]), BOARD=board, LIST=listing, OG=og, P_TITLE=e(last["title"]), P_META=e(meta(last)), P_URL=e(last["url"]))
D = R / "dist"; shutil.rmtree(D, ignore_errors=True); shutil.copytree(R / "src", D)
subprocess.run([
    "node_modules/.bin/esbuild", "scripts/pitik.js", "--bundle", "--minify",
    "--format=esm", "--target=es2021", "--outfile=dist/samples/pitik/model-2.js",
], cwd=R, check=True)
# Give direct links to the sample pages a project-specific preview.
for page, image in {
    "reel/index.html": "reel", "pitik/index.html": "pitik-web",
    "pitik/film.html": "pitik", "salo/commercial.html": "salo",
    "salo/breakdown.html": "salo", "logo/index.html": "logo-film",
}.items():
    path = D / "samples" / page
    text = path.read_text()
    if base:
        url = e(base + "/samples/" + page.removesuffix("index.html"))
        title = text.split("<title>")[1].split("</title>")[0]
        description = text.split('<meta name="description" content="')[1].split('"')[0]
        tags = [f'<link rel="canonical" href="{url}">', '<meta name="twitter:card" content="summary_large_image">']
        for key, value in dict(title=title, description=description, type="website", url=url,
                               image=f"{e(base)}/assets/{image}.webp").items():
            tags.append(f'<meta property="og:{key}" content="{value}">')
        path.write_text(text.replace("</head>", "\n".join(tags) + "\n</head>"))
t = (D / "index.html").read_text()
for k, x in v.items(): t = t.replace("{{%s}}" % k, str(x))
assert "{{" not in t, "unfilled placeholder"
(D / "index.html").write_text(t); (D / ".nojekyll").touch()
print(f"Built dist: {len(prs)} fixes, {v['PROJECTS']} projects")

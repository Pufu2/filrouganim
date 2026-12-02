"""Fabrique les visuels des posts réseaux sociaux aux couleurs du site (docs/CHARTE.md, style « lumière »).

    python3 outils/reseaux/visuels.py            # tous les posts de posts.yml
    python3 outils/reseaux/visuels.py 03 05      # seulement ceux dont la clé commence par 03 ou 05

Les images (1080 × 1350, portrait 4:5 : le plus haut accepté par l API Instagram) arrivent dans outils/reseaux/sortie/.
Il faut Node et Playwright (chromium) ; les polices viennent de statique/polices et de Google Fonts (Fraunces italique).
"""
import base64
import json
import pathlib
import subprocess
import sys

import yaml
from jinja2 import Template

ICI = pathlib.Path(__file__).resolve().parent
RACINE = ICI.parents[1]
SORTIE = ICI / "sortie"


def donnee(chemin):
    """Un fichier local en adresse data: (le rendu se fait hors de tout serveur)."""
    p = pathlib.Path(chemin)
    type_ = {"png": "image/png", "woff2": "font/woff2"}[p.suffix[1:]]
    return f"data:{type_};base64," + base64.b64encode(p.read_bytes()).decode()


GABARIT = Template(r"""<!doctype html><html lang="fr"><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,600;1,9..144,500&display=block" rel="stylesheet">
<style>
@font-face { font-family: Satoshi; font-weight: 500; src: url({{ polices.s500 }}) format("woff2"); }
@font-face { font-family: Satoshi; font-weight: 700; src: url({{ polices.s700 }}) format("woff2"); }
:root { --creme: #f6f4ef; --fil: #d61f35; --encre: #17191d; --texte: #4a4e56; }
* { box-sizing: border-box; margin: 0; }
body { background: #ddd; }
.post { position: relative; width: 1080px; height: 1350px; overflow: hidden; background: var(--creme); font-family: Satoshi, sans-serif; color: var(--encre);
  display: flex; flex-direction: column; padding: 80px 96px 70px; }
.lum { position: absolute; border-radius: 50%; filter: blur(70px); pointer-events: none; }
.l1 { width: 520px; height: 520px; left: -160px; top: 220px; background: rgba(255,255,255,.95); }
.l2 { width: 460px; height: 460px; right: -140px; top: -120px; background: rgba(255, 214, 190, .55); }
.l3 { width: 560px; height: 560px; right: -200px; bottom: 120px; background: rgba(255,255,255,.9); }
.l4 { width: 380px; height: 380px; left: 120px; bottom: -180px; background: rgba(214, 31, 53, .10); }
.fil { position: absolute; left: 0; width: 100%; pointer-events: none; }
.fil path { fill: none; stroke: var(--fil); stroke-width: 3.2; stroke-linecap: round; opacity: .85; }
.haut { position: relative; display: flex; justify-content: space-between; align-items: flex-start; }
.etiquette { display: inline-block; background: var(--fil); color: #fff; font-weight: 700; font-size: 30px; letter-spacing: .01em; padding: 14px 30px 15px; border-radius: 99px; box-shadow: 0 10px 24px -12px rgba(214,31,53,.7); }
.logo { width: 132px; height: 132px; mix-blend-mode: multiply; margin: -26px -30px 0 0; }
h1 { position: relative; font-family: Fraunces, Georgia, serif; font-weight: 600; font-size: {{ p.taille }}px; line-height: 1.04; letter-spacing: -.008em; word-spacing: .06em; margin-top: 54px; font-optical-sizing: auto; }
h1 em { display: block; font-style: italic; font-weight: 500; color: var(--fil); letter-spacing: -.004em; }
.milieu { position: relative; flex: 1; display: flex; flex-direction: column; justify-content: center; }
.verre { background: rgba(255,255,255,.62); border: 1.5px solid rgba(255,255,255,.95); border-radius: 44px; backdrop-filter: blur(18px);
  box-shadow: 0 1px 2px rgba(0,0,0,.03), 0 40px 70px -40px rgba(23,25,29,.45); }
.liste { padding: 14px 44px; }
.ligne { display: flex; align-items: center; gap: 34px; padding: 22px 0; font-size: {{ 44 if p.liste|length <= 3 else 39 }}px; font-weight: 700; letter-spacing: -.01em; }
.ligne + .ligne { border-top: 1.5px solid rgba(23,25,29,.07); }
.ligne img { width: {{ 116 if p.liste|length <= 3 else 98 }}px; height: auto; flex: none; filter: drop-shadow(0 14px 16px rgba(23,25,29,.16)); }
.bloc-icone { display: flex; flex-direction: column; align-items: center; gap: 0; }
.rond { width: 330px; height: 330px; border-radius: 50%; display: grid; place-items: center; margin-bottom: -70px; z-index: 1; }
.rond img { width: 220px; filter: drop-shadow(0 22px 22px rgba(23,25,29,.2)); }
.bloc-icone p { padding: 104px 60px 54px; font-size: 41px; line-height: 1.42; font-weight: 500; color: var(--encre); text-align: center; }
.tel { display: flex; align-items: center; gap: 52px; margin: 24px 0 28px; }
.cadre-tel { flex: none; width: 350px; height: 590px; border-radius: 64px; background: #17191d; padding: 16px; box-shadow: 0 50px 80px -40px rgba(23,25,29,.55); }
.cadre-tel img { width: 100%; height: 100%; object-fit: cover; object-position: top center; border-radius: 50px; display: block; }
.puces { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 26px; }
.puces li { font-size: 38px; font-weight: 700; line-height: 1.2; padding-left: 46px; position: relative; }
.puces li::before { content: ""; position: absolute; left: 0; top: 13px; width: 22px; height: 22px; border-radius: 50%; background: var(--fil); box-shadow: 0 0 0 7px rgba(214,31,53,.14); }
.bas { position: relative; display: flex; flex-direction: column; align-items: center; gap: 30px; }
.bouton { background: var(--fil); color: #fff; font-weight: 700; font-size: 44px; padding: 26px 64px 28px; border-radius: 99px; box-shadow: 0 18px 34px -16px rgba(214,31,53,.75); }
.pied { font-weight: 700; font-size: 36px; letter-spacing: .005em; }
</style></head><body>
<div class="post">
  <div class="lum l1"></div><div class="lum l2"></div><div class="lum l3"></div><div class="lum l4"></div>
  <svg class="fil" style="top:{{ p.fil_haut }}px" viewBox="0 0 1080 300" preserveAspectRatio="none"><path d="{{ p.fil }}"/></svg>
  <div class="haut"><span class="etiquette">{{ p.etiquette }}</span><img class="logo" src="{{ logo }}" alt=""></div>
  <h1>{{ p.titre }}<em>{{ p.titre_fin }}</em></h1>
  <div class="milieu">
  {% if p.liste %}
    <div class="verre liste">{% for ic, t in p.liste %}<div class="ligne"><img src="{{ icones[ic] }}" alt="">{{ t }}</div>{% endfor %}</div>
  {% elif p.icone %}
    <div class="bloc-icone"><div class="rond verre"><img src="{{ icones[p.icone] }}" alt=""></div><p class="verre">{{ p.texte }}</p></div>
  {% elif p.telephone %}
    <div class="tel"><div class="cadre-tel"><img src="{{ capture }}" alt=""></div>
      <ul class="puces">{% for x in p.puces %}<li>{{ x }}</li>{% endfor %}</ul></div>
  {% endif %}
  </div>
  <div class="bas"><span class="bouton">{{ p.bouton }}</span><span class="pied">{{ p.pied }}</span></div>
</div></body></html>""")

# Le fil rouge : une courbe différente selon le post, pour que la grille Instagram ne se répète pas.
FILS = [
    (560, "M-20 240 C 180 40, 340 300, 560 150 S 900 20, 1100 120"),
    (470, "M-20 60 C 220 260, 420 10, 640 170 S 960 260, 1100 80"),
    (600, "M-20 180 C 160 280, 380 40, 600 120 S 920 280, 1100 200"),
    (520, "M-20 120 C 200 10, 400 290, 620 190 S 940 30, 1100 160"),
    (380, "M-20 220 C 240 60, 460 260, 700 110 S 980 60, 1100 230"),
    (540, "M-20 90 C 180 270, 420 60, 640 200 S 900 300, 1100 60"),
]


def capture_telephone(url, dest):
    js = """const { chromium, devices } = require('playwright');
(async () => { const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] });
  const p = await c.newPage(); await p.goto(process.argv[1], { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
  await p.screenshot({ path: process.argv[2] }); await b.close(); })();"""
    subprocess.run(["node", "-e", js, url, str(dest)], check=True)


def main(filtres):
    posts = yaml.safe_load((ICI / "posts.yml").read_text())
    if filtres:
        posts = [p for p in posts if any(p["cle"].startswith(f) for f in filtres)]
    SORTIE.mkdir(exist_ok=True)
    icones = {f.stem: donnee(f) for f in (ICI / "icones").glob("*.png")}
    polices = {"s500": donnee(RACINE / "statique/polices/satoshi-500.woff2"), "s700": donnee(RACINE / "statique/polices/satoshi-700.woff2")}
    logo = donnee(RACINE / "statique/icone-512.png")
    pages = []
    for i, p in enumerate(posts):
        n = int(p["cle"][:2]) - 1 if p["cle"][:2].isdigit() else i
        p.setdefault("fil_haut", FILS[n % len(FILS)][0])
        p.setdefault("fil", FILS[n % len(FILS)][1])
        longueur = len(p["titre"]) + len(p["titre_fin"])
        p.setdefault("taille", 112 if longueur < 34 else 100 if longueur < 50 else 88)
        capture = None
        if p.get("telephone"):
            dest = SORTIE / f"{p['cle']}-capture.png"
            capture_telephone(p["telephone"], dest)
            capture = donnee(dest)
        html = SORTIE / f"{p['cle']}.html"
        html.write_text(GABARIT.render(p=p, icones=icones, polices=polices, logo=logo, capture=capture))
        pages.append([str(html), str(SORTIE / f"{p['cle']}.png")])
    js = """const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  for (const [h, png] of JSON.parse(process.argv[1])) { await p.goto('file://' + h, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready); await p.locator('.post').screenshot({ path: png }); }
  await b.close(); })();"""
    subprocess.run(["node", "-e", js, json.dumps(pages)], check=True)
    for _, png in pages:
        print(png)


if __name__ == "__main__":
    main(sys.argv[1:])

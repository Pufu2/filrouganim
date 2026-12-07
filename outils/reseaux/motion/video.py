"""Vidéos animées (Reels, Shorts) à partir des scènes décrites dans outils/reseaux/motion/videos.yml.

    python3 outils/reseaux/motion/video.py salaire-cee ete-2027     # une ou plusieurs clés
    python3 outils/reseaux/motion/video.py                          # toutes celles qui n'ont pas encore leur .mp4

Types de scènes : titre (pastille, titre, fin, note), phrase (idem), chiffre (haut, valeur, decimales, unite, note),
liste (titre, fin, items), fin (texte, lien). Chaque scène a une durée « duree » en secondes.
La première scène est visible dès la première image (c'est l'accroche). Musique : Mixkit (voir musiques.yml),
choisie selon la clé, ou imposée par « musique: <id> ». « voix: fichier.wav » (dans motion/voix/) : voix posée
sur la musique baissée ; caler les durées des scènes sur les phrases. Sortie : outils/reseaux/sortie/<clé>.mp4, 1080 × 1920
(+ <clé>.jpg, couverture, si aucun visuel de ce nom n'existe : vidéos « seules », format: video dans calendrier.yml).
"""
import hashlib
import pathlib
import subprocess
import sys
import urllib.request

import yaml
from jinja2 import Template

ICI = pathlib.Path(__file__).resolve().parent
RACINE = ICI.parents[2]
SORTIE = ICI.parent / "sortie"
CACHE = pathlib.Path.home() / ".cache" / "filrouganim-musiques"
FILS = ["M-20 200 C 200 40, 380 280, 600 140 S 900 40, 1100 150", "M-20 90 C 220 260, 420 30, 640 170 S 960 260, 1100 80",
        "M-20 160 C 160 280, 380 40, 600 120 S 920 280, 1100 200"]


def musique(video):
    liste = yaml.safe_load((ICI / "musiques.yml").read_text())
    choix = next((m for m in liste if m["id"] == video.get("musique")), None) or \
        liste[int(hashlib.md5(video["cle"].encode()).hexdigest(), 16) % len(liste)]
    CACHE.mkdir(parents=True, exist_ok=True)
    fichier = CACHE / f"{choix['id']}.mp3"
    if not fichier.exists():
        url = f"https://assets.mixkit.co/music/{choix['id']}/{choix['id']}.mp3"
        fichier.write_bytes(urllib.request.urlopen(url, timeout=60).read())
    return fichier, choix["debut"]


def rendre(video):
    temps, t = [], 0.0
    for s in video["scenes"]:
        temps.append([round(t, 2), round(t + s["duree"], 2)])
        t += s["duree"]
    fil = FILS[int(hashlib.md5(video["cle"].encode()).hexdigest(), 16) % len(FILS)]
    html = ICI / f"{video['cle']}.rendu.html"
    html.write_text(Template((ICI / "gabarit.html").read_text()).render(
        scenes=video["scenes"], temps=temps, duree=round(t, 2), racine=RACINE.as_uri(), fil=fil))
    son, debut = musique(video)
    voix = [str(ICI / "voix" / video["voix"])] if video.get("voix") else []
    subprocess.run(["node", str(ICI / "rendu.js"), str(html), str(round(t, 2)), str(son), str(debut),
                    str(SORTIE / f"{video['cle']}.mp4"), *voix], check=True)
    html.unlink()
    couverture = SORTIE / f"{video['cle']}.jpg"   # image de couverture (LinkedIn, Pinterest) pour les vidéos seules
    if not couverture.exists():
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", "1.2", "-i", str(SORTIE / f"{video['cle']}.mp4"),
                        "-frames:v", "1", "-q:v", "2", str(couverture)], check=True)


def main(cles):
    videos = yaml.safe_load((ICI / "videos.yml").read_text())
    for v in videos:
        if (cles and v["cle"] in cles) or (not cles and not (SORTIE / f"{v['cle']}.mp4").exists()):
            rendre(v)


if __name__ == "__main__":
    main(sys.argv[1:])

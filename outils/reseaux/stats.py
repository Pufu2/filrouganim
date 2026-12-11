"""Statistiques TikTok, Bluesky et X (via Buffer) des posts notés dans journal.yml, et vues des Shorts YouTube (flux public).

    python3 outils/reseaux/stats.py

La clé API Buffer est ajoutée par le proxy (jamais dans le code).
"""
import pathlib
import re
import sys
import urllib.request

import yaml

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from publier import JOURNAL, appel_buffer  # noqa: E402


def main():
    journal = yaml.safe_load(JOURNAL.read_text()) or {}
    for cle, fait in journal.items():
        for reseau in ("tiktok", "bluesky", "x"):
            ident = (fait.get(reseau) or {}).get("buffer")
            if not ident:
                continue
            post = appel_buffer("""query($id: PostId!) { post(input: {id: $id}) { status externalLink
                metrics { name value } } }""", id=ident)["post"]
            chiffres = ", ".join(f"{m['name']} {m['value']:g}" for m in post["metrics"] or []) or "pas encore de chiffres"
            print(f"{reseau:8} {cle:28} {post['status']:8} {chiffres}  {post['externalLink'] or ''}")


def youtube():
    """Vues des vidéos de la chaîne (flux RSS public : les 15 dernières, sans clé)."""
    flux = urllib.request.urlopen("https://www.youtube.com/feeds/videos.xml?channel_id=UCvHmrZL-4E9knwB3oYuCUeg",
                                  timeout=60).read().decode()
    for entree in flux.split("<entry>")[1:]:
        titre = re.search(r"<title>([^<]*)", entree).group(1)
        vues = re.search(r'views="(\d+)"', entree)
        date = re.search(r"<published>([^T]*)", entree).group(1)
        print(f"youtube  {date} {titre[:60]:60} {vues.group(1) if vues else '?'} vues")


if __name__ == "__main__":
    main()
    youtube()

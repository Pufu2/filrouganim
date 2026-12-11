"""Vidéos TikTok récentes à commenter, chez des créateurs du milieu de l'animation.

    python3 outils/reseaux/a_commenter.py            # liste les vidéos des 21 derniers jours (lien, date, légende)

TikTok n'a pas d'API de recherche : on lit la page publique « embed » de chaque créateur (liste « createurs »
de a_commenter.yml), légendes comprises. Les 5 vidéos de la semaine et leur commentaire, écrit à la main
pour chacune, vont dans « tiktok » de a_commenter.yml ; le tableau de bord les affiche (programme.json).
"""
import datetime, json, pathlib, re, urllib.request, yaml

ICI = pathlib.Path(__file__).parent
UA = {"User-Agent": "Mozilla/5.0"}


def lire(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return r.read().decode("utf-8", "replace")


def videos(createur, jours=21):
    page = lire(f"https://www.tiktok.com/embed/@{createur}")
    legendes = {i: json.loads(f'"{d}"') for i, d in re.findall(r'"id":"(\d{15,})"[^{}]{0,400}?"desc":"((?:[^"\\]|\\.)*)"', page)}
    limite = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=jours)
    for i in sorted(set(re.findall(r"/video/(\d{15,})", page)) | set(legendes), reverse=True):
        quand = datetime.datetime.fromtimestamp(int(i) >> 32, datetime.timezone.utc)
        if quand >= limite:
            yield {"id": i, "auteur": createur, "date": quand.date().isoformat(),
                   "lien": f"https://www.tiktok.com/@{createur}/video/{i}", "legende": legendes.get(i, "")}


if __name__ == "__main__":
    conf = yaml.safe_load((ICI / "a_commenter.yml").read_text())
    for c in conf["createurs"]:
        try:
            for v in videos(c):
                print(f"{v['date']}  {v['lien']}\n            {v['legende'][:200]}")
        except Exception as e:
            print(f"{c} : {e}")

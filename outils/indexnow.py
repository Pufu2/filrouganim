#!/usr/bin/env python3
"""IndexNow : prévient Bing, Yandex et les autres moteurs qui l'acceptent des pages nouvelles ou modifiées.

Deux temps, parce que les pages doivent être en ligne avant d'être signalées :

    python3 outils/indexnow.py preparer _site etat/   # après la fabrication : compare au passage précédent
    python3 outils/indexnow.py envoyer etat/           # après la mise en ligne : envoie la liste

etat/empreintes.json garde l'empreinte du contenu (<main>) de chaque page du plan du site, d'un passage à l'autre
(cache GitHub). Une page dont seul le numéro de version d'une feuille de style a changé n'est pas signalée.
"""
import hashlib
import json
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

import yaml

RACINE = Path(__file__).resolve().parent.parent
MAX = 10000  # la limite d'IndexNow par envoi


def empreinte(fichier):
    h = fichier.read_text(encoding="utf-8", errors="ignore")
    m = re.search(r"<main\b.*?</main>", h, re.S)
    contenu = re.sub(r"\?v=[0-9a-f]+", "", m.group(0) if m else h)
    return hashlib.sha1(contenu.encode()).hexdigest()


def preparer(site, etat):
    config = yaml.safe_load((RACINE / "config.yml").read_text(encoding="utf-8"))
    base = config["url"].rstrip("/")
    urls = re.findall(r"<loc>([^<]+)</loc>", (site / "sitemap.xml").read_text(encoding="utf-8"))
    avant_f = etat / "empreintes.json"
    avant = json.loads(avant_f.read_text()) if avant_f.exists() else {}
    maintenant, changees = {}, []
    for u in urls:
        chemin = u[len(base):] if u.startswith(base) else None
        if chemin is None:
            continue
        f = site / chemin.lstrip("/") / "index.html" if chemin.endswith("/") else site / chemin.lstrip("/")
        if not f.exists():
            continue
        maintenant[u] = empreinte(f)
        if avant.get(u) != maintenant[u]:
            changees.append(u)
    etat.mkdir(parents=True, exist_ok=True)
    # gardé à part : il ne remplace l'état précédent qu'une fois l'envoi accepté (sinon, on renverra au passage suivant)
    (etat / "empreintes-nouvelles.json").write_text(json.dumps(maintenant, sort_keys=True))
    (etat / "a-envoyer.json").write_text(json.dumps(changees[:MAX]))
    print(f"IndexNow : {len(maintenant)} pages, {len(changees)} nouvelles ou modifiées depuis le passage précédent.")


def valider(etat):
    nouv = etat / "empreintes-nouvelles.json"
    if nouv.exists():
        nouv.replace(etat / "empreintes.json")


def envoyer(etat):
    config = yaml.safe_load((RACINE / "config.yml").read_text(encoding="utf-8"))
    cle, base = config.get("indexnow"), config["url"].rstrip("/")
    urls = json.loads((etat / "a-envoyer.json").read_text()) if (etat / "a-envoyer.json").exists() else []
    if not cle:
        return
    if not urls:
        print("IndexNow : rien à envoyer.")
        valider(etat)
        return
    hote = base.split("://", 1)[1]
    corps = json.dumps({"host": hote, "key": cle, "keyLocation": f"{base}/{cle}.txt", "urlList": urls}).encode()
    req = urllib.request.Request("https://api.indexnow.org/indexnow", data=corps, method="POST",
                                 headers={"Content-Type": "application/json; charset=utf-8"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            print(f"IndexNow : {len(urls)} pages signalées (réponse {r.status}).")
        valider(etat)
    except urllib.error.HTTPError as e:
        # un refus ne doit pas faire échouer la mise en ligne : on le note seulement
        print(f"IndexNow : refusé ({e.code}) : {e.read().decode(errors='ignore')[:300]}")
    except Exception as e:
        print(f"IndexNow : pas de réponse ({e})")


if __name__ == "__main__":
    if len(sys.argv) >= 4 and sys.argv[1] == "preparer":
        preparer(Path(sys.argv[2]), Path(sys.argv[3]))
    elif len(sys.argv) >= 3 and sys.argv[1] == "envoyer":
        envoyer(Path(sys.argv[2]))
    else:
        sys.exit(__doc__)

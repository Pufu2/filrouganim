"""Commentaires reçus sous nos posts Facebook, Instagram et Threads, et réponses.

    python3 outils/reseaux/commentaires.py                       # liste les commentaires sans réponse (JSON)
    python3 outils/reseaux/commentaires.py --repondre facebook <id> "texte"
    python3 outils/reseaux/commentaires.py --repondre instagram <id> "texte"
    python3 outils/reseaux/commentaires.py --repondre threads <id> "texte"
    python3 outils/reseaux/commentaires.py --pour-toi <reseau> <id> "raison" [auteur texte lien]   # pour l'utilisateur
    python3 outils/reseaux/commentaires.py --note <reseau> <id> "texte"         # réponse faite via Make (YouTube, Bluesky)

YouTube et Bluesky passent par le scénario Make « API commentaires (YouTube, Bluesky) » (id 9066180, à lancer
avec les outils Make ; résultats écrits dans le data store 289914) : voir la tâche programmée des commentaires.
Les réponses Bluesky sont lues ici par l'API publique (public.api.bsky.app).

Les posts suivis sont ceux de journal.yml (posts et Reels). Ce qui a été fait est noté dans commentaires.yml :
« repondu » (avec la réponse) ou « a_toi » (critique, sujet sensible, données personnelles : affiché dans le
tableau de bord). Les clés sont ajoutées par le proxy : Meta (pages_manage_engagement, instagram_manage_comments)
et Threads (threads_read_replies, threads_manage_replies).
"""
import json
import sys

import yaml

from publier import ICI, JOURNAL, PAGE, PARIS, appel, appel_threads

SUIVI = ICI / "commentaires.yml"
NOUS_IG = "filrouganim"


def suivi():
    return (yaml.safe_load(SUIVI.read_text()) if SUIVI.exists() else None) or {}


def noter(cle, valeur):
    s = suivi()
    s[cle] = valeur
    SUIVI.write_text(yaml.safe_dump(s, allow_unicode=True, sort_keys=False))


def jeton_page():
    return appel("GET", f"/{PAGE}", fields="access_token")["access_token"]


def nos_posts():
    """(réseau, identifiant du post, clé du calendrier, lien) pour chaque post publié."""
    journal = yaml.safe_load(JOURNAL.read_text()) or {}
    for cle, f in journal.items():
        for source, suffixe in ((f, ""), (f.get("reel") if isinstance(f.get("reel"), dict) else {}, ":reel")):
            if source.get("facebook"):
                yield "facebook", source["facebook"], cle + suffixe, None
            if source.get("instagram"):
                yield "instagram", source["instagram"], cle + suffixe, source.get("instagram_lien")


def threads_a_traiter(deja):
    """Réponses directes aux posts Threads de filrouganim auxquelles nous n'avons pas encore répondu."""
    liste = []
    nos = appel_threads("GET", "/me/threads", fields="id,permalink", limit=50).get("data", [])
    for post in nos:
        for c in appel_threads("GET", f"/{post['id']}/replies", fields="id,text,username,timestamp,has_replies").get("data", []):
            if c.get("username") == NOUS_IG or f"threads:{c['id']}" in deja:
                continue
            if c.get("has_replies") and any(x.get("username") == NOUS_IG for x in
                                            appel_threads("GET", f"/{c['id']}/replies", fields="username").get("data", [])):
                continue
            liste.append({"reseau": "threads", "id": c["id"], "lien": post.get("permalink"), "auteur": c.get("username", "?"),
                          "texte": c.get("text", ""), "le": c.get("timestamp")})
    return liste


BLUESKY = "filrouganim.bsky.social"


def bluesky_a_traiter(deja):
    """Réponses directes à nos posts Bluesky (API publique, sans clé) auxquelles nous n'avons pas répondu."""
    import urllib.request
    def lire(methode, **q):
        url = f"https://public.api.bsky.app/xrpc/{methode}?" + urllib.parse.urlencode(q)
        with urllib.request.urlopen(url, timeout=30) as r:
            return json.load(r)
    import urllib.parse
    liste = []
    for item in lire("app.bsky.feed.getAuthorFeed", actor=BLUESKY, limit=50, filter="posts_no_replies").get("feed", []):
        post = item["post"]
        if post["author"]["handle"] != BLUESKY or not post.get("replyCount"):
            continue
        fil = lire("app.bsky.feed.getPostThread", uri=post["uri"], depth=2)["thread"]
        for rep in fil.get("replies", []):
            p = rep.get("post") or {}
            if not p or p["author"]["handle"] == BLUESKY or f"bluesky:{p['uri']}" in deja:
                continue
            if any((x.get("post") or {}).get("author", {}).get("handle") == BLUESKY for x in rep.get("replies", [])):
                continue
            rkey = post["uri"].rsplit("/", 1)[1]
            liste.append({"reseau": "bluesky", "id": p["uri"], "racine": post["uri"], "auteur": p["author"]["handle"],
                          "texte": p["record"].get("text", ""), "le": p["record"].get("createdAt"),
                          "lien": f"https://bsky.app/profile/{BLUESKY}/post/{rkey}"})
    return liste


def a_traiter():
    deja, jeton, liste = suivi(), jeton_page(), []
    for reseau, media, cle, lien in nos_posts():
        if reseau == "facebook":
            r = appel("GET", f"/{media}/comments", fields="id,message,from,created_time,comments{from}",
                      filter="toplevel", access_token=jeton)
            for c in r.get("data", []):
                nous = any((x.get("from") or {}).get("id") == PAGE for x in (c.get("comments") or {}).get("data", []))
                if (c.get("from") or {}).get("id") == PAGE or nous or f"facebook:{c['id']}" in deja:
                    continue
                liste.append({"reseau": "facebook", "id": c["id"], "post": cle, "auteur": (c.get("from") or {}).get("name", "?"),
                              "texte": c.get("message", ""), "le": c.get("created_time")})
        else:
            r = appel("GET", f"/{media}/comments", fields="id,text,username,timestamp,replies{username}")
            for c in r.get("data", []):
                nous = any(x.get("username") == NOUS_IG for x in (c.get("replies") or {}).get("data", []))
                if c.get("username") == NOUS_IG or nous or f"instagram:{c['id']}" in deja:
                    continue
                liste.append({"reseau": "instagram", "id": c["id"], "post": cle, "lien": lien, "auteur": c.get("username", "?"),
                              "texte": c.get("text", ""), "le": c.get("timestamp")})
    return liste + threads_a_traiter(deja) + bluesky_a_traiter(deja)


def repondre(reseau, ident, texte):
    if reseau == "facebook":
        r = appel("POST", f"/{ident}/comments", message=texte, access_token=jeton_page())
    elif reseau == "instagram":
        r = appel("POST", f"/{ident}/replies", message=texte)
    elif reseau == "threads":
        conteneur = appel_threads("POST", "/me/threads", media_type="TEXT", text=texte, reply_to_id=ident)["id"]
        r = appel_threads("POST", "/me/threads_publish", creation_id=conteneur)
    else:
        raise SystemExit(f"Réseau inconnu : {reseau}")
    noter(f"{reseau}:{ident}", {"etat": "repondu", "reponse": texte, "id": r.get("id"), "le": maintenant()})
    return r


def maintenant():
    import datetime
    return datetime.datetime.now(PARIS).isoformat(timespec="minutes")


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["--repondre"]:
        print(repondre(a[1], a[2], a[3]))
    elif a[:1] == ["--note"]:
        noter(f"{a[1]}:{a[2]}", {"etat": "repondu", "reponse": a[3], "le": maintenant()})
        print("Réponse notée.")
    elif a[:1] == ["--pour-toi"]:
        c = next((x for x in a_traiter() if x["reseau"] == a[1] and x["id"] == a[2]), {})
        if len(a) > 4:  # YouTube (lu via Make) : auteur, texte, lien donnés à la main
            c = {"auteur": a[4], "texte": a[5] if len(a) > 5 else "", "lien": a[6] if len(a) > 6 else None}
        noter(f"{a[1]}:{a[2]}", {"etat": "a_toi", "raison": a[3], "auteur": c.get("auteur"), "texte": c.get("texte"),
                                 "post": c.get("post"), "lien": c.get("lien"), "le": maintenant()})
        print("Noté pour l'utilisateur.")
    else:
        print(json.dumps(a_traiter(), ensure_ascii=False, indent=1))

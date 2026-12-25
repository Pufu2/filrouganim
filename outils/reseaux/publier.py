"""Publie les posts du calendrier sur la Page Facebook et le compte Instagram Fil Roug'Anim.

    python3 outils/reseaux/publier.py                 # les posts dus (date et heure passées) et pas encore publiés,
                                                      # puis un Reel (vidéo du visuel) pour un post publié il y a 3 jours ou plus
    python3 outils/reseaux/publier.py --essai         # montre ce qui partirait, sans rien publier
    python3 outils/reseaux/publier.py --cle mairies   # un post précis, même s'il n'est pas encore dû
    python3 outils/reseaux/publier.py --cle presentation --linkedin   # rattrape LinkedIn pour un post déjà publié ailleurs (idem --threads, --tiktok, --bluesky, --x, --youtube)
    python3 outils/reseaux/publier.py --programme   # met à jour programme.json (tableau de bord) sans rien publier
    python3 outils/reseaux/publier.py --stories     # fabrique les images de story (9:16) des posts à venir, à pousser ensuite
    python3 outils/reseaux/publier.py --cle mairies --story   # rattrape la story Instagram + Facebook d'un post déjà publié

La clé d'accès Meta (utilisateur système du portefeuille Fil Roug'Anim) n'est jamais dans le code :
le proxy de l'environnement l'ajoute aux requêtes vers graph.facebook.com.
LinkedIn passe par un scénario Make (webhook → téléchargement de l'image → post de la Page) ;
la clé du webhook est elle aussi ajoutée par le proxy.
TikTok, Bluesky et X passent par Buffer (offre gratuite, clé ajoutée par le proxy) : sur TikTok chaque vidéo part
en même temps que son Reel ; sur Bluesky et X chaque post part le jour même (texte court).
Les images sont lues sur GitHub (dépôt public), branche annuaire-inverse : elles doivent y être poussées avant.
Ce qui a été publié est noté dans outils/reseaux/journal.yml (à valider dans git ensuite).
"""
import datetime
import json
import pathlib
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from zoneinfo import ZoneInfo

import yaml

ICI = pathlib.Path(__file__).resolve().parent
G = "https://graph.facebook.com/v21.0"
PAGE = "1502035072989837"
INSTAGRAM = "17841458954564404"
LINKEDIN = "https://hook.eu1.make.com/2qd176cq0sbqc7koc6w112z5ydsfxvg6"  # scénario Make → Page LinkedIn (clé API ajoutée par le proxy)
BUFFER = "https://api.buffer.com"  # Buffer (offre gratuite) → compte TikTok ; clé API ajoutée par le proxy
TIKTOK = "6b1720825ead0a865d4bf29e"  # canal TikTok dans Buffer
BLUESKY = "6b17dcfc5ead0a865d5709dc"  # canal Bluesky dans Buffer (@filrouganim.bsky.social)
X = "6b17e05c5ead0a865d5725c4"  # canal X dans Buffer (@filrouganim)
THREADS = "https://graph.threads.net/v1.0"  # compte Threads @filrouganim (jeton ajouté par le proxy, à renouveler tous les 60 jours)
IMAGES = "https://raw.githubusercontent.com/Pufu2/filrouganim/annuaire-inverse/outils/reseaux/sortie/"
PARIS = ZoneInfo("Europe/Paris")
JOURNAL = ICI / "journal.yml"


def appel(methode, chemin, **champs):
    donnees = urllib.parse.urlencode(champs).encode() if methode == "POST" else None
    url = G + chemin + ("" if methode == "POST" or not champs else "?" + urllib.parse.urlencode(champs))
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data=donnees, method=methode), timeout=120) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        corps = json.load(e)
        raise SystemExit(f"Erreur Meta sur {chemin} : {corps.get('error', corps)}")


def lien_suivi(post, reseau):
    return f"https://filrouganim.fr{post['lien']}?utm_source={reseau}&utm_medium=social&utm_campaign={post['cle']}"


def video_youtube(post):
    """Champs du Short YouTube (branche Make filtrée sur « video ») si la vidéo du visuel existe."""
    nom = pathlib.Path(post["image"]).with_suffix(".mp4").name
    if not (ICI / "sortie" / nom).exists():
        return {}
    titre = post.get("titre_image", "Fil Roug'Anim")
    description = f"{post['texte']}\n\n👉 {lien_suivi(post, 'youtube')}\n\n{post.get('hashtags', '')} #Shorts".strip()
    return {"video": IMAGES + nom, "titre_video": f"{titre} #Shorts"[:100], "description_video": description[:4900]}


def texte_telegram(post):
    """Légende de la photo sur la chaîne Telegram (1024 caractères au plus)."""
    lien = f"\n\n👉 {lien_suivi(post, 'telegram')}"
    paragraphes = post["texte"].split("\n\n")
    while len(paragraphes) > 1 and len("\n\n".join(paragraphes)) + len(lien) > 1024:
        paragraphes.pop(-2 if "IA" in paragraphes[-1] else -1)
    return ("\n\n".join(paragraphes) + lien)[:1024]


def publier_linkedin(post):
    """Envoie le post au webhook Make, qui le publie sur la Page LinkedIn (et sur Pinterest : champs lien, texte_pinterest)."""
    texte = f"{post['texte']}\n\n👉 {lien_suivi(post, 'linkedin')}\n\n{post.get('hashtags', '')}".strip()
    description = post.get("texte_pinterest") or post["texte"]
    if len(description) > 480:
        description = description[:description.rfind("\n", 0, 480)].strip()
    corps = json.dumps({"cle": post["cle"], "texte": texte, "image": IMAGES + post["image"],
                        "titre_image": post.get("titre_image", "Fil Roug'Anim")[:100],
                        "lien": lien_suivi(post, "pinterest"), "texte_pinterest": description,
                        "texte_alternatif": f"Visuel Fil Roug'Anim : {post.get('titre_image', '')}",
                        "texte_telegram": texte_telegram(post),
                        **video_youtube(post)}).encode()
    requete = urllib.request.Request(LINKEDIN, data=corps, method="POST", headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(requete, timeout=60) as r:
        return r.read().decode()


def publier_youtube(post):
    """Rattrapage du Short seul : le champ youtube_seul fait sauter LinkedIn et Pinterest dans Make."""
    champs = video_youtube(post)
    if not champs:
        raise SystemExit(f"Pas de vidéo pour {post['cle']}")
    corps = json.dumps({"cle": post["cle"], "image": IMAGES + post["image"], "youtube_seul": True, **champs}).encode()
    requete = urllib.request.Request(LINKEDIN, data=corps, method="POST", headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(requete, timeout=60) as r:
        return r.read().decode()


def appel_threads(methode, chemin, **champs):
    donnees = urllib.parse.urlencode(champs).encode() if methode == "POST" else None
    url = THREADS + chemin + ("" if methode == "POST" or not champs else "?" + urllib.parse.urlencode(champs))
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data=donnees, method=methode), timeout=120) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        raise SystemExit(f"Erreur Threads sur {chemin} : {json.load(e).get('error')}")


def publier_threads(post):
    """Threads : 500 caractères au plus, lien cliquable, pas de hashtags."""
    texte = post.get("texte_threads") or f"{post['texte']}\n\n👉 https://filrouganim.fr{post['lien']}?utm_source=threads"
    if len(texte) > 500:
        raise SystemExit(f"Texte Threads trop long pour {post['cle']} ({len(texte)} caractères) : ajouter texte_threads.")
    if post.get("format") == "video":
        video = IMAGES + pathlib.Path(post["image"]).with_suffix(".mp4").name
        conteneur = appel_threads("POST", "/me/threads", media_type="VIDEO", video_url=video, text=texte)["id"]
    else:
        conteneur = appel_threads("POST", "/me/threads", media_type="IMAGE", image_url=IMAGES + post["image"], text=texte)["id"]
    for _ in range(60):
        if appel_threads("GET", f"/{conteneur}", fields="status")["status"] == "FINISHED":
            break
        time.sleep(5)
    fil = appel_threads("POST", "/me/threads_publish", creation_id=conteneur)["id"]
    return appel_threads("GET", f"/{fil}", fields="permalink").get("permalink") or fil


def appel_buffer(requete, **variables):
    corps = json.dumps({"query": requete, "variables": variables}).encode()
    r = urllib.request.Request(BUFFER, data=corps, method="POST", headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(r, timeout=120) as reponse:
            donnees = json.load(reponse)
    except urllib.error.HTTPError as e:
        raise SystemExit(f"Erreur Buffer : {e.code} {e.read().decode()[:300]}")
    if donnees.get("errors"):
        raise SystemExit(f"Erreur Buffer : {donnees['errors']}")
    return donnees["data"]


def poster_buffer(post, canal, texte, assets, metadata=None):
    donnees = appel_buffer("""mutation($input: CreatePostInput!) { createPost(input: $input) {
        ... on PostActionSuccess { post { id status } } ... on MutationError { message } } }""",
        input={"channelId": canal, "text": texte, "schedulingType": "automatic", "mode": "shareNow",
               "needsApproval": False, "aiAssisted": bool(post.get("ia")), "metadata": metadata or {}, "assets": assets})
    resultat = donnees["createPost"]
    if "post" not in resultat:
        raise SystemExit(f"Buffer a refusé {post['cle']} : {resultat.get('message')}")
    return {"buffer": resultat["post"]["id"], "publie_le": datetime.datetime.now(PARIS).isoformat(timespec="minutes")}


def publier_tiktok(post):
    """TikTok via Buffer : la vidéo du post, publiée tout de suite ; « ia: true » coche l'étiquette contenu IA."""
    video = IMAGES + pathlib.Path(post["image"]).with_suffix(".mp4").name
    legende = post.get("texte_tiktok") or post.get("texte_reel") or post["texte"]
    texte = f"{legende}\n\n👉 Lien en bio\n\n{post.get('hashtags', '')}".strip()[:2200]
    return poster_buffer(post, TIKTOK, texte, [{"video": {"url": video}}],
                         {"tiktok": {"title": post.get("titre_image", "")[:90], "isAiGenerated": bool(post.get("ia"))}})


def texte_court(post, reseau, limite, poids_lien=None):
    """Texte court (Bluesky 300, X 280 : un lien y compte 23) : « texte_<réseau> », « texte_bluesky », sinon le début du texte."""
    lien = f"https://filrouganim.fr{post['lien']}?utm_source={reseau}"
    taille = lambda t: len(t) + (poids_lien - len(lien) if poids_lien else 0)  # noqa: E731
    corps = post.get(f"texte_{reseau}") or post.get("texte_bluesky")
    if not corps:
        paragraphes, corps = [x.strip() for x in post["texte"].split("\n\n") if x.strip()], ""
        for x in paragraphes:
            essai = f"{corps}\n\n{x}".strip()
            if taille(f"{essai}\n\n👉 {lien}") > limite:
                break
            corps = essai
        corps = corps or paragraphes[0][:limite - taille(lien) - 6]
    texte = f"{corps}\n\n👉 {lien}"
    if taille(texte) > limite:
        raise SystemExit(f"Texte {reseau} trop long pour {post['cle']} ({taille(texte)}) : ajouter texte_{reseau}.")
    return texte


def media_buffer(post):
    if post.get("format") == "video":
        return [{"video": {"url": IMAGES + pathlib.Path(post["image"]).with_suffix(".mp4").name}}]
    return [{"image": {"url": IMAGES + post["image"]}}]


def publier_bluesky(post):
    """Bluesky via Buffer : 300 caractères au plus, visuel ou vidéo, lien."""
    return poster_buffer(post, BLUESKY, texte_court(post, "bluesky", 300), media_buffer(post))


def publier_x(post):
    """X via Buffer (Buffer prend en charge l'accès payant à l'API) : 280 caractères, visuel ou vidéo, lien."""
    return poster_buffer(post, X, texte_court(post, "x", 280), media_buffer(post),
                         {"twitter": {"isAiGenerated": bool(post.get("ia"))}})


def sans_bloquer(fonction, post):
    """Une panne d'un réseau secondaire ne doit pas empêcher de noter ce qui est parti ailleurs (sinon doublons)."""
    try:
        return fonction(post)
    except (SystemExit, Exception) as e:  # noqa: BLE001
        return {"erreur": str(e)[:300]}


def publier_reel(post):
    """Reel Instagram + vidéo Facebook à partir de la vidéo du visuel (3 jours après le post image)."""
    nom = pathlib.Path(post["image"]).with_suffix(".mp4").name
    video = IMAGES + nom
    urllib.request.urlopen(video, timeout=60).read(1)
    legende = post.get("texte_reel") or post["texte"]
    texte_ig = f"{legende}\n\n👉 Lien en bio\n\n{post.get('hashtags', '')}".strip()
    conteneur = appel("POST", f"/{INSTAGRAM}/media", media_type="REELS", video_url=video, caption=texte_ig,
                      share_to_feed="true")["id"]
    for _ in range(60):
        etat = appel("GET", f"/{conteneur}", fields="status_code")["status_code"]
        if etat == "FINISHED":
            break
        if etat == "ERROR":
            raise SystemExit(f"Reel Instagram refusé pour {post['cle']}")
        time.sleep(5)
    ig = appel("POST", f"/{INSTAGRAM}/media_publish", creation_id=conteneur)
    jeton_page = appel("GET", f"/{PAGE}", fields="access_token")["access_token"]
    fb = appel("POST", f"/{PAGE}/videos", file_url=video, title=post.get("titre_image", ""),
               description=f"{legende}\n\n👉 {lien_suivi(post, 'facebook')}", access_token=jeton_page)
    return {"instagram": ig["id"], "instagram_lien": appel("GET", f"/{ig['id']}", fields="permalink").get("permalink"),
            "facebook": fb.get("id"), "publie_le": datetime.datetime.now(PARIS).isoformat(timespec="minutes")}


def image_story(post):
    """Image 1080 × 1920 de la story : le visuel du post, coins arrondis et ombre douce, sur fond crème (sortie/story-<image>)."""
    from PIL import Image, ImageDraw, ImageFilter
    nom = "story-" + pathlib.Path(post["image"]).with_suffix(".jpg").name
    cible = ICI / "sortie" / nom
    if cible.exists():
        return nom
    fond = Image.new("RGB", (1080, 1920), "#f6f4ef")
    visuel = Image.open(ICI / "sortie" / post["image"]).convert("RGB")
    echelle = min(960 / visuel.width, 1700 / visuel.height)
    visuel = visuel.resize((round(visuel.width * echelle), round(visuel.height * echelle)), Image.LANCZOS)
    x, y = (1080 - visuel.width) // 2, (1920 - visuel.height) // 2
    masque = Image.new("L", visuel.size, 0)
    ImageDraw.Draw(masque).rounded_rectangle((0, 0, *visuel.size), radius=36, fill=255)
    ombre = Image.new("L", fond.size, 0)
    ombre.paste(masque, (x, y + 18))
    ombre = ombre.filter(ImageFilter.GaussianBlur(28)).point(lambda v: v * 0.22)
    fond.paste(Image.new("RGB", fond.size, "#17191d"), (0, 0), ombre)
    fond.paste(visuel, (x, y), masque)
    fond.save(cible, quality=90)
    return nom


def publier_story(post):
    """Story Instagram + story de la Page Facebook avec l'image de story si elle est en ligne, sinon le visuel du post."""
    nom = "story-" + pathlib.Path(post["image"]).with_suffix(".jpg").name
    image = IMAGES + nom
    try:
        urllib.request.urlopen(image, timeout=60).read(1)
    except urllib.error.URLError:
        image = IMAGES + post["image"]
    conteneur = appel("POST", f"/{INSTAGRAM}/media", media_type="STORIES", image_url=image)["id"]
    for _ in range(30):
        if appel("GET", f"/{conteneur}", fields="status_code")["status_code"] == "FINISHED":
            break
        time.sleep(5)
    ig = appel("POST", f"/{INSTAGRAM}/media_publish", creation_id=conteneur)["id"]
    jeton_page = appel("GET", f"/{PAGE}", fields="access_token")["access_token"]
    photo = appel("POST", f"/{PAGE}/photos", url=image, published="false", access_token=jeton_page)["id"]
    fb = appel("POST", f"/{PAGE}/photo_stories", photo_id=photo, access_token=jeton_page)
    return {"instagram": ig, "facebook": fb.get("post_id") or fb.get("id") or True,
            "publie_le": datetime.datetime.now(PARIS).isoformat(timespec="minutes")}


def publier(post, essai):
    """Post image (Facebook + Instagram) ; ou, si « format: video », directement en Reel / vidéo."""
    if post.get("format") == "video" and not essai:
        resultat = publier_reel(post)
        resultat["reel"] = "le jour même"
        return resultat
    image = IMAGES + post["image"]
    texte_fb = f"{post['texte']}\n\n👉 {lien_suivi(post, 'facebook')}"
    texte_ig = f"{post['texte']}\n\n👉 Lien en bio\n\n{post.get('hashtags', '')}".strip()
    if essai:
        print(f"--- {post['cle']} ({post['date']} {post['heure']})\nimage : {image}\n[Facebook]\n{texte_fb}\n[Instagram]\n{texte_ig}\n")
        return None
    urllib.request.urlopen(image, timeout=60).read(1)  # l'image doit être en ligne avant d'appeler Meta
    jeton_page = appel("GET", f"/{PAGE}", fields="access_token")["access_token"]
    fb = appel("POST", f"/{PAGE}/photos", url=image, caption=texte_fb, access_token=jeton_page)
    conteneur = appel("POST", f"/{INSTAGRAM}/media", image_url=image, caption=texte_ig)["id"]
    for _ in range(30):
        if appel("GET", f"/{conteneur}", fields="status_code")["status_code"] == "FINISHED":
            break
        time.sleep(5)
    ig = appel("POST", f"/{INSTAGRAM}/media_publish", creation_id=conteneur)
    lien_ig = appel("GET", f"/{ig['id']}", fields="permalink").get("permalink")
    return {"facebook": fb.get("post_id") or fb.get("id"), "instagram": ig["id"], "instagram_lien": lien_ig,
            "publie_le": datetime.datetime.now(PARIS).isoformat(timespec="minutes")}


TELEGRAM_DEPUIS = "2026-12-09"  # la route Telegram du scénario Make existe depuis ce jour-là



ZONE_PUFU2 = "C"  # zone de vacances scolaires de Pufu2 (Île-de-France)


def seance_semaine(auj):
    """Pufu2 fait tous les réseaux en une séance par semaine : le lundi, ou le dimanche qui précède une semaine de
    vacances scolaires (zone C, dates de donnees/territoire.yml). Renvoie la séance en cours : semaine (lundi), date, vacances."""
    periodes = yaml.safe_load((ICI.parent.parent / "donnees" / "territoire.yml").read_text()).get("periodes", [])
    def en_vacances(lundi):
        for p in periodes:
            z = (p.get("zones") or {}).get(ZONE_PUFU2) or p
            if datetime.date.fromisoformat(str(z["debut"])) <= lundi + datetime.timedelta(days=2) < datetime.date.fromisoformat(str(z["fin"])):
                return True
        return False
    def seance(lundi):
        v = en_vacances(lundi)
        return {"semaine": str(lundi), "date": str(lundi - datetime.timedelta(days=1) if v else lundi), "vacances": v}
    lundi = auj - datetime.timedelta(days=auj.weekday())
    suivante = seance(lundi + datetime.timedelta(days=7))
    s = suivante if suivante["date"] == str(auj) else seance(lundi)
    s["prochaine"] = seance(datetime.date.fromisoformat(s["semaine"]) + datetime.timedelta(days=7))["date"]
    return s

def exporter_programme(calendrier, journal):
    """programme.json, lu par le tableau de bord (onglet Réseaux sociaux) : posts de la quinzaine et publications faites."""
    auj = datetime.datetime.now(PARIS).date()
    posts = []
    for post in calendrier:
        jour = datetime.date.fromisoformat(str(post["date"]))
        if abs((jour - auj).days) > 7:
            continue
        lien = f"https://filrouganim.fr{post['lien']}"
        posts.append({"date": str(jour), "heure": post["heure"], "cle": post["cle"], "titre": post.get("titre_image", post["cle"]),
                      "lien": lien, "image": IMAGES + post["image"], "video": post.get("format") == "video",
                      "groupes": f"{post['texte']}\n\n👉 {lien}?utm_source=facebook-groupes&utm_medium=social&utm_campaign={post['cle']}",
                      "perso": f"{post['texte'].split(chr(10) * 2)[0]}\n\nOn en parle sur Fil Roug'Anim 👉 {lien}?utm_source=linkedin-perso&utm_medium=social&utm_campaign={post['cle']}"})
    faites = []
    def noter(reseau, cle, le, lien=None):
        faites.append({"reseau": reseau, "cle": cle, "le": str(le)[:10], **({"lien": lien} if lien else {})})
    for cle, fait in journal.items():
        le = fait.get("publie_le", "")
        if "facebook" in fait:
            noter("facebook", cle, le, f"https://www.facebook.com/{fait['facebook']}")
        if "instagram_lien" in fait:
            noter("instagram", cle, le, fait["instagram_lien"])
        if str(fait.get("threads", "")).startswith("http"):
            noter("threads", cle, le, fait["threads"])
        if fait.get("linkedin"):
            noter("linkedin", cle, le)
            noter("pinterest", cle, le)
            if str(le)[:10] >= TELEGRAM_DEPUIS:
                noter("telegram", cle, le)
        if fait.get("youtube"):
            noter("youtube", cle, le)
        if isinstance(fait.get("reel"), dict):
            noter("instagram", cle + ":reel", fait["reel"]["publie_le"], fait["reel"].get("instagram_lien"))
            noter("facebook", cle + ":reel", fait["reel"]["publie_le"])
        for reseau in ("tiktok", "bluesky", "x"):
            if isinstance(fait.get(reseau), dict) and "publie_le" in fait[reseau]:
                noter(reseau, cle, fait[reseau]["publie_le"])
    suivi = yaml.safe_load((ICI / "commentaires.yml").read_text()) if (ICI / "commentaires.yml").exists() else None
    pour_toi = [{"reseau": k.split(":")[0], **{c: v[c] for c in ("auteur", "texte", "raison", "post", "lien", "le") if v.get(c)}}
                for k, v in (suivi or {}).items() if v.get("etat") == "a_toi"]
    repondus = sum(1 for v in (suivi or {}).values() if v.get("etat") == "repondu")
    # comptes à suivre (abonnements.yml) : lien direct vers le profil, ou vers une recherche
    profils = {"instagram": "https://www.instagram.com/{}/", "threads": "https://www.threads.com/@{}",
               "tiktok": "https://www.tiktok.com/@{}", "bluesky": "https://bsky.app/profile/{}", "x": "https://x.com/{}"}
    ab = yaml.safe_load((ICI / "abonnements.yml").read_text()) if (ICI / "abonnements.yml").exists() else {}
    abonnements = {"par_jour": ab.get("par_jour", {}), "par_semaine": ab.get("par_semaine", {})}
    for reseau, liste in ab.items():
        if reseau in ("par_jour", "par_semaine"):
            continue
        abonnements[reseau] = [{"id": x.get("compte") or x["nom"], "nom": x.get("nom") or x["compte"],
                                "compte": x.get("compte"), "fait": str(x["fait"]) if x.get("fait") else None,
                                "lien": x.get("cherche") or x.get("url") or profils[reseau].format(x["compte"]),
                                "recherche": bool(x.get("cherche"))}
                               for x in liste]
    # vidéos à commenter par Pufu2, avec le commentaire à copier (a_commenter.yml)
    ac = yaml.safe_load((ICI / "a_commenter.yml").read_text()) if (ICI / "a_commenter.yml").exists() else {}
    abonnements["commenter_tiktok"] = [{"id": str(x["id"]), "nom": "@" + x["auteur"], "sujet": x.get("sujet"),
                                        "lien": f"https://www.tiktok.com/@{x['auteur']}/video/{x['id']}",
                                        "commentaire": x["commentaire"], "recherche": False}
                                       for x in (ac or {}).get("tiktok") or []]
    abonnements["commenter_threads"] = [{"id": str(x["id"]), "nom": "@" + x["auteur"], "sujet": x.get("sujet"),
                                         "lien": f"https://www.threads.com/@{x['auteur']}/post/{x['id']}",
                                         "commentaire": x["commentaire"], "recherche": False}
                                        for x in (ac or {}).get("threads") or []]
    # le message du jour pour un groupe Facebook (groupes.yml), sinon le prochain
    gr = yaml.safe_load((ICI / "groupes.yml").read_text()) if (ICI / "groupes.yml").exists() else {}
    plan = [x for x in (gr or {}).get("plan", []) if str(x.get("date")) >= str(auj) and not x.get("fait")]
    groupe = plan[0] if plan else None
    seance = seance_semaine(auj)
    fin_semaine = str(datetime.date.fromisoformat(seance["semaine"]) + datetime.timedelta(days=6))
    def entree(x):
        return {"date": str(x["date"]), "groupe": x["groupe"], "url": x.get("url"), "message": x["message"], "conseil": x.get("conseil"),
                "image": ("https://raw.githubusercontent.com/Pufu2/filrouganim/annuaire-inverse/outils/reseaux/" + x["image"]) if x.get("image") else None}
    # tous les messages de groupe de la semaine de la séance (déjà postés compris : le tableau de bord les coche)
    groupes_semaine = [entree(x) for x in (gr or {}).get("plan", []) if seance["date"] <= str(x.get("date")) <= fin_semaine]
    if groupe:
        groupe = {"date": str(groupe["date"]), "groupe": groupe["groupe"], "url": groupe.get("url"),
                  "message": groupe["message"], "conseil": groupe.get("conseil"),
                  "image": ("https://raw.githubusercontent.com/Pufu2/filrouganim/annuaire-inverse/outils/reseaux/" + groupe["image"]) if groupe.get("image") else None}
    # notre groupe Facebook : les posts de la semaine à programmer (groupes.yml, notre_groupe), écrits chaque lundi
    ng = (gr or {}).get("notre_groupe")
    if ng and ng.get("posts"):
        ng = {"nom": ng.get("nom"), "url": ng.get("url"), "semaine": str(ng.get("semaine")),
              "posts": [{"quand": x["quand"], "message": x["message"],
                         "image": ("https://raw.githubusercontent.com/Pufu2/filrouganim/annuaire-inverse/outils/reseaux/" + x["image"]) if x.get("image") else None}
                        for x in ng["posts"]]}
    else:
        ng = None
    (ICI / "programme.json").write_text(json.dumps({"maj": datetime.datetime.now(PARIS).isoformat(timespec="minutes"),
                                                   "posts": posts, "faites": faites, "commentaires_pour_toi": pour_toi,
                                                   "commentaires_repondus": repondus, "abonnements": abonnements,
                                                   "groupe": groupe, "notre_groupe": ng, "seance": seance, "groupes_semaine": groupes_semaine,
                                                   # groupes rejoints dont je n'ai pas encore les règles : le tableau de bord les demande
                                                   "groupes_sans_fiche": [str(x).rstrip("… ").strip() for x in (gr or {}).get("a_suivre") or []]}, ensure_ascii=False, indent=1) + "\n")


def main(args):
    essai = "--essai" in args
    cle = args[args.index("--cle") + 1] if "--cle" in args else None
    calendrier = yaml.safe_load((ICI / "calendrier.yml").read_text())
    journal = yaml.safe_load(JOURNAL.read_text()) if JOURNAL.exists() else {}
    journal = journal or {}
    if "--programme" in args:  # met seulement à jour programme.json, sans rien publier
        return exporter_programme(calendrier, journal)
    if "--stories" in args:  # images de story des posts d'aujourd'hui et à venir
        auj = datetime.datetime.now(PARIS).date()
        for post in calendrier:
            if datetime.date.fromisoformat(str(post["date"])) >= auj and post.get("format") != "video":
                print(image_story(post))
        return None
    maintenant = datetime.datetime.now(PARIS)
    reel_fait = False
    for post in calendrier:
        moment = datetime.datetime.fromisoformat(f"{post['date']}T{post['heure']}").replace(tzinfo=PARIS)
        if (cle and post["cle"] != cle) or (not cle and moment > maintenant):
            continue
        if post["cle"] in journal:
            fait = journal[post["cle"]]
            # Reel 3 jours après le post image, un seul par passage
            video = ICI / "sortie" / pathlib.Path(post["image"]).with_suffix(".mp4").name
            depuis = maintenant - datetime.datetime.fromisoformat(fait["publie_le"])
            if (not cle and not essai and not reel_fait and "reel" not in fait and video.exists()
                    and depuis >= datetime.timedelta(days=3)):
                fait["reel"] = publier_reel(post)
                if "tiktok" not in fait:
                    fait["tiktok"] = sans_bloquer(publier_tiktok, post)
                reel_fait = True
                JOURNAL.write_text(yaml.safe_dump(journal, allow_unicode=True, sort_keys=False))
                print(f"Reel : {post['cle']} → {fait['reel']['instagram_lien']}")
            for reseau, fonction in (("linkedin", publier_linkedin), ("threads", publier_threads), ("tiktok", publier_tiktok),
                                     ("bluesky", publier_bluesky), ("x", publier_x),
                                     ("youtube", publier_youtube), ("story", publier_story)):
                if reseau not in fait and not essai and f"--{reseau}" in args:
                    fait[reseau] = fonction(post)
                    JOURNAL.write_text(yaml.safe_dump(journal, allow_unicode=True, sort_keys=False))
                    print(f"{reseau} : {post['cle']} → {fait[reseau]}")
            continue
        resultat = publier(post, essai)
        if resultat:
            resultat["linkedin"] = publier_linkedin(post)
            resultat["threads"] = publier_threads(post)
            resultat["bluesky"] = sans_bloquer(publier_bluesky, post)
            resultat["x"] = sans_bloquer(publier_x, post)
            if post.get("format") != "video":
                resultat["story"] = sans_bloquer(publier_story, post)
            if post.get("format") == "video":
                resultat["tiktok"] = sans_bloquer(publier_tiktok, post)
            journal[post["cle"]] = resultat
            JOURNAL.write_text(yaml.safe_dump(journal, allow_unicode=True, sort_keys=False))
            print(f"Publié : {post['cle']} → {resultat}")
    if not essai:
        exporter_programme(calendrier, journal)
        print("Rien d'autre à publier." if journal else "Rien n'était dû.")


if __name__ == "__main__":
    main(sys.argv[1:])

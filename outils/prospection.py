#!/usr/bin/env python3
"""Prospection : un e-mail court et personnel aux structures repérées (admin, onglet Prospection) près des animateurs
qui ont décrit le poste qu'ils cherchent (annuaire inversé). Chaque envoi est noté dans admin_prospects (statut
« contacté », étape datée), et une structure déjà contactée n'est jamais réécrite par ce lot.

Usage (GitHub Actions, à la demande ; voir .github/workflows/prospection.yml) :
    python3 outils/prospection.py --lot 1 --essai             # n'envoie rien aux structures, montre qui recevrait quoi
    python3 outils/prospection.py --lot 1                     # envoie
    python3 outils/prospection.py --lot 1 --relance [--essai] # une seule relance, aux structures du lot restées « contacté »
                                                              # depuis au moins 7 jours (--delai) sans réponse

Copie de contrôle : si la variable COPIE_EMAIL (secret GitHub) est définie, un exemple du message (l'e-mail type) est
aussi envoyé à cette adresse (« [Copie] » ou « [Aperçu essai] » dans l'objet), une seule fois par lancement.

Démarchage entre professionnels : l'expéditeur est identifié, le message concerne leur métier, et on peut refuser
la suite en répondant « stop ». Les animateurs ne sont jamais nommés : le poste et le département seulement.
"""

import argparse
import datetime as dt
import html
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

import yaml

RACINE = Path(__file__).resolve().parent.parent
IDF = {"75": "à Paris", "77": "en Seine-et-Marne", "78": "dans les Yvelines", "91": "en Essonne", "92": "dans les Hauts-de-Seine",
       "93": "en Seine-Saint-Denis", "94": "dans le Val-de-Marne", "95": "dans le Val-d'Oise"}
# « dans le Bas-Rhin », « en Maine-et-Loire »… pour toute la France (lots automatiques autour des nouveaux animateurs)
LIEU = {d["code"]: d["a"] for d in yaml.safe_load((RACINE / "donnees" / "territoire.yml").read_text(encoding="utf-8"))["departements"]}
LIEU.update(IDF)


def appel(url, cle, methode="GET", corps=None):
    req = urllib.request.Request(url, method=methode, data=json.dumps(corps).encode() if corps is not None else None,
                                 headers={"apikey": cle, "Authorization": f"Bearer {cle}", "Content-Type": "application/json",
                                          "Prefer": "return=minimal"})
    with urllib.request.urlopen(req, timeout=30) as r:
        t = r.read()
        return json.loads(t) if t else None


def envoyer(cle_brevo, de, nom, a, sujet, texte, corps):
    data = json.dumps({"sender": {"email": de, "name": nom}, "replyTo": {"email": de, "name": nom}, "to": [{"email": a}],
                       "subject": sujet, "textContent": texte, "htmlContent": corps}).encode()
    req = urllib.request.Request("https://api.brevo.com/v3/smtp/email", data=data, method="POST",
                                 headers={"api-key": cle_brevo, "Content-Type": "application/json", "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.status


RESERVE_BREVO = 60  # envois gardés chaque jour pour les e-mails du site (alertes familles, confirmations…)
PLAFOND_JOUR = 300 - RESERVE_BREVO  # offre gratuite Brevo : 300 e-mails par jour, au-delà ils attendent en file


def envois_du_jour(base, cle):
    """Premiers messages et relances de prospection déjà demandés à Brevo aujourd'hui (jour de Paris),
    comptés dans les étapes : la limite tient même si le crédit Brevo est illisible."""
    paris = dt.timezone(dt.timedelta(hours=1))
    debut = dt.datetime.now(paris).replace(hour=0, minute=0, second=0, microsecond=0)
    lignes = appel(f"{base}/admin_prospects?select=etapes&maj=gte.{urllib.parse.quote(debut.isoformat())}", cle) or []
    n = 0
    for l in lignes:
        for e in l.get("etapes") or []:
            try:
                d = dt.datetime.fromisoformat(str(e.get("date")).replace("Z", "+00:00"))
            except (ValueError, TypeError):
                continue
            if d.tzinfo and d >= debut and "reponse" not in e and "reponse_envoyee" not in e:
                n += 1
    return n


def credits_brevo(cle_brevo):
    """Envois encore possibles aujourd'hui sur le compte Brevo (offre gratuite : 300 par jour).
    Au-delà, Brevo accepte la demande mais n'envoie rien : il faut donc s'arrêter avant. None si inconnu."""
    req = urllib.request.Request("https://api.brevo.com/v3/account",
                                 headers={"api-key": cle_brevo, "Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            compte = json.load(r)
    except Exception as e:
        print(f"Prospection : crédit Brevo illisible ({e})", file=sys.stderr)
        return None
    for p in compte.get("plan") or []:
        if p.get("creditsType") == "sendLimit":
            return int(p.get("credits") or 0)
    return None


def dep_de(texte):
    m = re.search(r"\((\d{2}|2A|2B)[,)]", texte or "")
    if m:
        return m.group(1)
    if re.search(r"paris", texte or "", re.I):
        return "75"
    if re.search(r"le-de-france", texte or "", re.I):
        return "idf"
    return None


def liste(mots):
    return mots[0] if len(mots) == 1 else ", ".join(mots[:-1]) + " et " + mots[-1]


MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
WEBMAILS = {"gmail.com", "orange.fr", "wanadoo.fr", "free.fr", "hotmail.fr", "hotmail.com", "outlook.fr", "outlook.com",
            "laposte.net", "yahoo.fr", "yahoo.com", "sfr.fr", "neuf.fr", "live.fr", "aol.com", "icloud.com", "club-internet.fr"}
# domaines jamais écrits : la Ville de Paris recrute uniquement par son portail (paris.fr/paris-recrute)
EXCLUS = {"paris.fr"}
STOP = "Vous ne souhaitez plus recevoir nos messages ? Répondez « stop »."


def animateurs(base, cle):
    """Les animateurs qui cherchent : demandes de l'annuaire inversé et fiches publiées (poste, département, zone)."""
    try:  # personnes_agees : l'animateur est ouvert à l'animation auprès des personnes âgées (EHPAD, résidences)
        dem = appel(f"{base}/demandes?select=poste,departement,ville,zone,cree_le,personnes_agees", cle) or []
        fiches = appel(f"{base}/profils?select=poste_recherche,departement,ville,code_commune,mobilite,cree_le,personnes_agees"
                       "&publie=is.true", cle) or []
    except urllib.error.HTTPError:
        dem = appel(f"{base}/demandes?select=poste,departement,ville,zone,cree_le", cle) or []
        fiches = appel(f"{base}/profils?select=poste_recherche,departement,ville,code_commune,mobilite,cree_le&publie=is.true", cle) or []
    for f in fiches:
        dem.append({"poste": "animateur-stagiaire" if "stag" in (f.get("poste_recherche") or "").lower() else "animateur",
                    "departement": f.get("departement"), "ville": f.get("ville"), "code_commune": f.get("code_commune"),
                    "zone": [z for z in (f.get("mobilite") or []) if z != "france"], "cree_le": f.get("cree_le"), "fiche": True,
                    "personnes_agees": f.get("personnes_agees")})
    return dem


def message(x, d, demandes, site, relance, familles=None):
    """Objet, texte brut, HTML et phrase-clé du message pour une structure (premier envoi ou relance)."""
    if d == "idf":  # organisateur de toute l'Île-de-France : les animateurs qui cherchent en Île-de-France seulement
        local = [m for m in demandes if m["departement"] in IDF or set(m.get("zone") or []) & set(IDF)]
    else:
        local = [m for m in demandes if m["departement"] == d or d in (m.get("zone") or [])]
    pour = local or demandes  # sans animateur dans le département : on parle des animateurs du site, sans lieu
    n = len(pour)
    stag = sum(1 for m in pour if m.get("poste") == "animateur-stagiaire")
    s = "s" if n > 1 else ""
    verbe = "cherchent" if n > 1 else "cherche"
    toujours = " toujours" if relance else ""
    lien = f"{site}/recruter/"
    date = ""
    if relance:
        try:
            j = dt.datetime.fromisoformat(x["etapes"][0]["date"])
            date = f" du {j.day}{'er' if j.day == 1 else ''} {MOIS[j.month - 1]}"
        except Exception:
            pass
    mairie = (x.get("nom") or "").lower().startswith("mairie")
    ehpad = bool(re.search(r"·\s*(ehpad|résidence|residence|personnes âgées)", x.get("ville") or "", re.I))
    if ehpad:
        # établissements pour personnes âgées : seulement les animateurs qui ont coché « ouvert aux personnes âgées »
        pa = [m for m in demandes if m.get("personnes_agees") and (m["departement"] == d or d in (m.get("zone") or []))]
        if not pa:
            return None
        n = len(pa)
        s, verbe = ("s" if n > 1 else ""), ("se disent" if n > 1 else "se dit")
        ab = yaml.safe_load((RACINE / "config.yml").read_text(encoding="utf-8")).get("abonnement") or {}
        prix_ab, prix_pass = ab.get("prix_fondateur") or ab.get("prix") or "39,50 €", ab.get("pass_mois_prix") or "19 €"
        lieu = LIEU.get(d, "près de chez vous")
        sujet = (("Rappel : " if relance else "") + (f"{n} animateurs prêts à animer auprès de vos résidents" if n > 1
                                                       else "un animateur prêt à animer auprès de vos résidents"))
        sujet = sujet[0].upper() + sujet[1:]
        cle = (f"En ce moment, {n} animateur{s} {lieu} {verbe}{toujours} ouvert{s} à l'animation auprès des personnes âgées "
               "(EHPAD, résidences).")
        nd = sum(1 for m in pa if not m.get("fiche"))  # demandes ouvrables (les fiches se voient avec l'abonnement)
        gratuit = (f"créer sa page, publier une offre et ouvrir {'la demande de l’un d’eux' if n > 1 else 'sa demande'}" if nd
                   else "créer sa page et publier une offre")
        offre = (f"Votre établissement peut {gratuit}, gratuitement. Ensuite, l'abonnement (dès {prix_ab} par an) ou "
                 f"le Pass recrutement (dès {prix_pass} pour un mois, sans engagement) donne accès à toutes leurs demandes et à "
                 "leurs profils, en tête de liste pour votre établissement. Aucune commission.")
        if relance:
            paras = [f"Je me permets de revenir vers vous au sujet de mon message{date}. Pourriez-vous le transmettre à "
                     "la personne chargée de l'animation ?", cle, offre, "C'est mon dernier message à ce sujet."]
        else:
            paras = ["Pourriez-vous transmettre ce message à la personne chargée de l'animation ?",
                     f"Sur Fil Roug'Anim, des animateurs décrivent le poste qu'ils cherchent. {cle}", offre]
        bouton = "Créer la page de votre établissement (2 minutes)"
    else:
        # mairies, accueils de loisirs, centres sociaux, colos… : un seul but, que la structure crée sa page (familles
        # d'abord : périscolaire, accueils, séjours) ; les animateurs qui cherchent viennent en bonus
        if n == 1:
            qui = "un stagiaire BAFA" if stag else "un animateur"
        else:
            qui = (f"{n} stagiaires BAFA" if stag == n else
                   f"{n} animateurs" + (f", dont {stag} stagiaire{'s' if stag > 1 else ''} BAFA," if stag else ""))
        nf = sum(1 for f in (familles or []) if f.get("departement") == d)
        lieu = LIEU.get(d, "près de chez vous")
        lieux = lieu if d != "idf" else "en Île-de-France"  # les animateurs comptés cherchent dans ce département
        ab = yaml.safe_load((RACINE / "config.yml").read_text(encoding="utf-8")).get("abonnement") or {}
        prix_ab = ab.get("prix_fondateur") or ab.get("prix") or "39,50 €"
        # premier message (validé le 14/12) : la publication gratuite des accueils et des séjours, pour les familles
        sujet = (f"Vos accueils et séjours, visibles par les familles {lieux}" if d in LIEU or d == "idf"
                 else "Vos accueils et séjours, visibles par les familles de votre secteur")
        if local:
            cle = (f"En bonus, {qui} {verbe}{toujours if relance else ' en ce moment'} un poste {lieux} : vous verrez "
                   f"{'sa demande' if n == 1 else 'leurs demandes'} dès que votre page sera validée.")
        else:
            cle = "En bonus, vous verrez les demandes des animateurs BAFA de votre secteur dès qu'elles arrivent."
        fam = (f" En ce moment, {nf} famille{'s' if nf > 1 else ''} {'cherchent' if nf > 1 else 'cherche'} une place {lieu}."
               if nf else "")
        if relance:
            # relance (validée le 13/12) : proposer d'abord la veille hebdomadaire, plus simple que la page
            sujet = (f"Chaque semaine, les stagiaires BAFA qui cherchent un stage {lieux}" if local else
                     "Chaque semaine, les stagiaires BAFA qui cherchent un stage près de chez vous")
            veille = f"{site}/recruter/veille/?utm_source=prospection&utm_campaign=relance-veille"
            chiffres = (f"En ce moment, {qui} {verbe} un poste {lieux}." if local else
                        "Vous saurez ainsi dès qu'un stagiaire BAFA cherche un stage dans votre secteur.")
            paras = ([f"Pourriez-vous transmettre ce message au service enfance-jeunesse ? Je reviens vers vous au sujet de "
                      f"mon message{date}."] if mairie else [f"Je reviens vers vous au sujet de mon message{date}."])
            paras[0] += (" Si créer une page vous semble trop pour l'instant, il y a plus simple : laissez seulement votre "
                         "adresse e-mail et votre département. Vous recevrez gratuitement, chaque semaine, le nombre de "
                         "stagiaires BAFA qui cherchent un stage près de chez vous, d'animateurs disponibles et de familles "
                         "qui cherchent une place.")
            paras += [chiffres, "Pas de compte à créer, et vous vous désinscrivez en un clic.",
                      f"Recevoir les chiffres de votre secteur : {veille}",
                      ("Et si vous voulez présenter les accueils de votre commune aux familles" if mairie else
                       "Et si vous voulez présenter vos accueils aux familles")
                      + ", votre page reste gratuite. Dès qu'elle est validée, la première demande d'un stagiaire de votre "
                        f"secteur vous est envoyée en entier : "
                        f"{site}/recruter/sejours/?utm_source=prospection&utm_medium=email&utm_campaign=relance-sejours",
                      "C'est mon dernier message à ce sujet."]
            cle = chiffres
        else:
            fam1 = (f" En ce moment, {nf} famille{'s' if nf > 1 else ''} {'cherchent' if nf > 1 else 'cherche'} une place {lieux}."
                    if nf else "")
            paras = [("Pourriez-vous transmettre ce message au service enfance-jeunesse ? Je vous écris au sujet des accueils "
                      "de votre commune (périscolaire, mercredis, vacances) et de ses séjours." if mairie else
                      "Je vous écris au sujet de vos accueils (périscolaire, mercredis, vacances) et de vos séjours."),
                     "Fil Roug'Anim est un site où les familles cherchent un accueil de loisirs, un périscolaire ou une colo "
                     "près de chez elles. Vous pouvez y publier gratuitement vos accueils et vos séjours : les familles de "
                     "votre secteur les trouvent et vous envoient leur demande directement." + fam1]
            fin = ("Vous verrez aussi, en plus, les animateurs BAFA qui cherchent un poste près de chez vous." if local
                   else "Vous verrez aussi, en plus, les demandes des animateurs BAFA de votre secteur dès qu'elles arrivent.")
            cle = fin
        bouton = None if relance else "Publier vos accueils et séjours (2 minutes, gratuit)"  # la relance porte ses liens dans le texte
        lien = f"{site}/recruter/sejours/?utm_source=prospection&utm_medium=email&utm_campaign=accueils-sejours"

    def para_html(t):
        # les liens écrits dans un paragraphe deviennent cliquables (sans le suivi utm dans le texte affiché)
        return re.sub(r"(https?://\S+)", lambda m: f'<a href="{m.group(1)}">{m.group(1).split("//")[1].split("?")[0]}</a>',
                      html.escape(t, quote=False))
    apres = [fin] if (bouton and not ehpad) else []  # premier message : les animateurs en une ligne, après le lien
    texte = ("Bonjour,\n\n" + "\n\n".join(paras) + (f"\n\n{bouton} : {lien}" if bouton else "")
             + "".join(f"\n\n{t}" for t in apres) + "\n\n"
             f"Bonne journée,\nRafaël\nFil Roug'Anim · {site}\n\n{STOP}\n")
    corps = ("<p>Bonjour,</p>" + "".join(f"<p>{para_html(t)}</p>" for t in paras)
             + (f'<p>{html.escape(bouton)} : <a href="{html.escape(lien)}">{lien.split("//")[1].split("?")[0]}</a></p>' if bouton else "")
             + "".join(f"<p>{para_html(t)}</p>" for t in apres)
             + f"<p>Bonne journée,<br>Rafaël<br>Fil Roug'Anim · <a href=\"{site}\">filrouganim.fr</a></p>"
             + f'<p style="font-size:12px;color:#6b6f76">{html.escape(STOP)}</p>')
    return sujet, texte, corps, cle


def traiter(lot, essai=False, relance=False, delai=7, prospects=None):
    """Envoie (ou montre, en essai) les messages d'un lot. « auto » = tous les lots automatiques (« lot auto-AAAA-MM-JJ »).
    prospects : liste fournie à la place de la table (essai des lots automatiques, avant leur import)."""
    config = yaml.safe_load((RACINE / "config.yml").read_text(encoding="utf-8"))
    cle = (os.environ.get("SUPABASE_SECRET_KEY") or "").strip()
    cle_brevo = (os.environ.get("BREVO_API_KEY") or "").strip()
    copie = (os.environ.get("COPIE_EMAIL") or "").strip()
    if not cle or not (cle_brevo or essai):
        sys.exit("Prospection : secrets SUPABASE_SECRET_KEY et BREVO_API_KEY absents, rien n'est envoyé.")
    base, site = config["supabase"]["url"].rstrip("/") + "/rest/v1", config["url"].rstrip("/")
    de = config.get("email") or "contact@filrouganim.fr"
    maintenant = dt.datetime.now(dt.timezone.utc)
    auto = lot.startswith("auto")

    demandes = animateurs(base, cle)
    # les familles qui cherchent une place (besoins déposés sur le site ces 90 derniers jours), par département
    depuis_f = (maintenant - dt.timedelta(days=90)).strftime("%Y-%m-%dT%H:%M:%S")
    try:
        familles = appel(f"{base}/besoins_familles?select=departement&cree_le=gte.{depuis_f}", cle) or []
    except Exception:
        familles = []
    if prospects is None:
        statut = "contacte" if relance else "a_contacter"
        prospects = appel(f"{base}/admin_prospects?select=cle,nom,email,ville,statut,etapes,note&type=eq.organisateur"
                          f"&statut=eq.{statut}&email=not.is.null", cle) or []
        # chaque lot ne touche que ses structures : le lot 1 (repérées à la main), les suivants notés « lot N » à l'import
        prefixe = "lot auto-" if lot == "auto" else f"lot {lot} "
        prospects = [x for x in prospects if ((x.get("note") or "").startswith(prefixe) if lot != "1"
                                              else not (x.get("note") or "").startswith("lot "))]
    expediteur = f"Rafaël · {config['nom']}"
    # « stop » : jamais d'e-mail à une adresse, ni à un domaine (hors webmails), qui a déjà refusé
    refus = appel(f"{base}/admin_prospects?select=email&statut=eq.pas_interesse&email=not.is.null", cle) or []
    adresses_refus = {r["email"].strip().lower() for r in refus}
    domaines_refus = {a.split("@")[1] for a in adresses_refus if "@" in a and a.split("@")[1] not in WEBMAILS}
    envoyes, ignores, trop_tot, deja, copies, vus, stop = 0, 0, 0, 0, 0, set(), 0
    budget, reportes = None, 0
    if not essai:
        deja_jour = envois_du_jour(base, cle)
        budget = max(0, PLAFOND_JOUR - deja_jour)
        credits = credits_brevo(cle_brevo)
        if credits is not None:
            budget = min(budget, max(0, credits - RESERVE_BREVO - 1))  # 1 pour la copie de contrôle
        print(f"Prospection : {deja_jour} envoi(s) de prospection déjà faits aujourd'hui, crédit Brevo "
              f"{credits if credits is not None else 'illisible'} : {budget} envoi(s) possible(s) pour ce lot "
              f"(plafond {PLAFOND_JOUR} par jour, {RESERVE_BREVO} gardés pour les e-mails du site).")
    for x in prospects:
        if budget is not None and envoyes >= budget:
            reportes += 1
            continue
        adresse = (x.get("email") or "").strip().lower()
        if adresse in adresses_refus or adresse.split("@")[-1] in domaines_refus | EXCLUS:
            stop += 1
            continue
        d = dep_de(x.get("ville")) or dep_de(x.get("nom"))
        if not ((auto and d in LIEU) or d in IDF or d == "idf"):
            ignores += 1
            continue
        etapes = x.get("etapes") or []
        if relance:
            # une seule relance : uniquement les structures qui n'ont reçu que le premier message de ce lot
            if len(etapes) != 1:
                deja += 1
                continue
            try:
                ecart = maintenant - dt.datetime.fromisoformat(etapes[0]["date"])
            except Exception:
                ecart = dt.timedelta(0)
            if ecart < dt.timedelta(days=delai):
                trop_tot += 1
                continue
        m = message(x, d, demandes, site, relance, familles)
        if m is None:  # établissement pour personnes âgées sans animateur ouvert aux personnes âgées dans son secteur
            ignores += 1
            continue
        sujet, texte, corps, phrase = m
        modele = (sujet, texte)
        if modele not in vus:
            vus.add(modele)
            if essai:
                print(f"\n----- modèle (ex. {x['cle']}) -----\nObjet : {sujet}\n\n{texte}-----")
            if copie and cle_brevo and not copies:  # un seul e-mail type par lancement, pour voir à quoi il ressemble
                tag = "[Aperçu essai]" if essai else "[Copie]"
                note = f"{tag} Modèle envoyé par exemple à {x['nom']} <{x['email']}> ({'relance' if relance else 'premier envoi'}, lot {lot})"
                try:
                    envoyer(cle_brevo, de, config["nom"], copie, f"{tag} {sujet}", f"{note}\n\n{texte}",
                            f'<p style="font-size:12px;color:#6b6f76">{html.escape(note)}</p><hr>{corps}')
                    copies += 1
                except Exception as e:
                    print(f"Prospection : copie de contrôle non envoyée ({e})", file=sys.stderr)
        if essai:
            print(f"(essai) {x['cle']} <{x['email']}> [{d}] : {phrase}")
            envoyes += 1
            continue
        try:
            envoyer(cle_brevo, de, expediteur, x["email"], sujet, texte, corps)
        except urllib.error.HTTPError as e:
            print(f"Prospection : envoi refusé pour {x['cle']} ({e.code}) {e.read().decode(errors='ignore')[:200]}", file=sys.stderr)
            continue
        except Exception as e:
            print(f"Prospection : envoi échoué pour {x['cle']} ({e})", file=sys.stderr)
            continue
        lot_note = ((x.get("note") or "").split(" ")[1] if lot == "auto" else lot)
        etape = {"n": len(etapes) + 1, "date": dt.datetime.now(dt.timezone.utc).isoformat(), "lot": lot_note}
        if relance:
            etape["relance"] = True
        appel(f"{base}/admin_prospects?cle=eq.{urllib.parse.quote(x['cle'])}", cle, "PATCH",
              {"statut": "contacte", "etapes": etapes + [etape], "maj": dt.datetime.now(dt.timezone.utc).isoformat()})
        envoyes += 1
    quoi = "relances" if relance else "e-mails"
    print(f"Prospection lot {lot} : {envoyes} {quoi} {'à envoyer (essai, rien n’est parti aux structures)' if essai else 'envoyés'}, "
          f"{ignores} structures hors secteur laissées de côté, {stop} écartées (« stop » déjà reçu de cette adresse ou de ce domaine)."
          + (f" {trop_tot} contactées depuis moins de {delai} jours, {deja} déjà relancées." if relance else "")
          + (f" {copies} copie(s) de contrôle envoyée(s)." if copie else " Pas de copie de contrôle (secret COPIE_EMAIL absent).")
          + (f" {reportes} reportée(s) au prochain passage (crédit Brevo du jour épuisé)." if reportes else ""))
    return envoyes


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--lot", default="1")
    p.add_argument("--essai", action="store_true")
    p.add_argument("--relance", action="store_true")
    p.add_argument("--delai", type=int, default=7, help="relance : jours minimum depuis le premier envoi")
    args = p.parse_args()
    traiter(args.lot, args.essai, args.relance, args.delai)


if __name__ == "__main__":
    main()

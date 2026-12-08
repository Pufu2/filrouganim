#!/usr/bin/env python3
"""Envoie une lettre d'information aux inscrits confirmés (table lettre_inscrits, v59).

Une lettre est un fichier Markdown dans contenu/lettres/ :

    ---
    sujet: "Les colos de l'été recrutent"
    publics: [animateurs]          # animateurs, structures, ou les deux
    ---
    Bonjour,

    Le texte de la lettre, en Markdown (liens, listes, titres ##).

Usage :
    python3 outils/lettre.py contenu/lettres/2027-01-colos.md --essai          # n'envoie rien, compte les destinataires
    python3 outils/lettre.py contenu/lettres/2027-01-colos.md --a moi@exemple.fr  # un seul envoi, pour relire
    python3 outils/lettre.py contenu/lettres/2027-01-colos.md                  # l'envoi réel

Chaque inscrit ne reçoit une lettre donnée qu'une fois (colonne derniere_lettre) : relancer l'envoi après
une coupure reprend là où il s'était arrêté. Secrets : SUPABASE_SECRET_KEY et BREVO_API_KEY.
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

import markdown
import yaml

RACINE = Path(__file__).resolve().parent.parent
PUBLICS = {"animateurs", "structures"}


def requete(url, cle, methode="GET", corps=None):
    req = urllib.request.Request(url, method=methode, data=json.dumps(corps).encode() if corps is not None else None,
                                 headers={"apikey": cle, "Authorization": f"Bearer {cle}", "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            brut = r.read()
            return json.loads(brut) if brut else None
    except urllib.error.HTTPError as e:
        sys.exit(f"Lettre : Supabase refuse ({e.code}) : {e.read().decode(errors='ignore')[:300]}")


def envoyer(cle_brevo, expediteur, nom_site, a, sujet, texte, corps_html, stop):
    corps = json.dumps({"sender": {"email": expediteur, "name": nom_site}, "to": [{"email": a}], "subject": sujet,
                        "textContent": texte, "htmlContent": corps_html,
                        "headers": {"List-Unsubscribe": f"<{stop}>"}}).encode()
    req = urllib.request.Request("https://api.brevo.com/v3/smtp/email", data=corps, method="POST",
                                 headers={"api-key": cle_brevo, "Content-Type": "application/json", "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.status


def lire_lettre(chemin):
    brut = Path(chemin).read_text(encoding="utf-8")
    m = re.match(r"^---\n(.*?)\n---\n(.*)$", brut, re.S)
    if not m:
        sys.exit("Lettre : le fichier doit commencer par un en-tête --- sujet / publics ---")
    entete, texte = yaml.safe_load(m.group(1)) or {}, m.group(2).strip()
    sujet, publics = (entete.get("sujet") or "").strip(), set(entete.get("publics") or [])
    if not sujet or not texte or not publics or not publics <= PUBLICS:
        sys.exit("Lettre : il faut un sujet, un texte et des publics parmi animateurs, structures.")
    return sujet, sorted(publics), texte


def habiller(config, site, sujet, texte_md, stop):
    """Le même gabarit sobre que les autres e-mails du site : logo, texte, pied avec le lien de désinscription."""
    corps = markdown.markdown(texte_md, extensions=["extra", "sane_lists", "nl2br"])
    corps = corps.replace("<a ", '<a style="color:#d61f35" ')
    nom = html.escape(config["nom"])
    contenu = (f'<div style="max-width:600px;margin:0 auto;padding:24px 20px;font-family:Arial,Helvetica,sans-serif;'
               f'font-size:16px;line-height:1.55;color:#17191d">'
               f'<p style="margin:0 0 20px"><a href="{site}/" style="text-decoration:none;color:#17191d;font-weight:bold">'
               f'<img src="{site}/icone-512.png" alt="" width="36" height="36" style="vertical-align:middle;margin-right:8px">'
               f'{nom}</a></p>{corps}'
               f'<hr style="border:0;border-top:1px solid #e6e1da;margin:28px 0 14px">'
               f'<p style="font-size:13px;color:#6e655d">Vous recevez cette lettre parce que vous vous êtes inscrit sur '
               f'<a href="{site}/lettre/" style="color:#6e655d">{nom}</a>. '
               f'<a href="{html.escape(stop)}" style="color:#6e655d">Se désinscrire en un clic</a>.</p></div>')
    texte = f"{texte_md}\n\n--\nVous recevez cette lettre parce que vous vous êtes inscrit sur {config['nom']}.\nSe désinscrire : {stop}\n"
    return texte, contenu


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("fichier", help="la lettre, dans contenu/lettres/")
    parser.add_argument("--essai", action="store_true", help="n'envoie rien, compte les destinataires")
    parser.add_argument("--a", metavar="ADRESSE", help="envoie seulement à cette adresse, pour relire")
    args = parser.parse_args()
    config = yaml.safe_load((RACINE / "config.yml").read_text(encoding="utf-8"))
    sujet, publics, texte_md = lire_lettre(args.fichier)
    nom_lettre = Path(args.fichier).stem
    site = config["url"].rstrip("/")
    cle = (os.environ.get("SUPABASE_SECRET_KEY") or "").strip()
    cle_brevo = (os.environ.get("BREVO_API_KEY") or "").strip()

    if args.a:
        if not cle_brevo:
            sys.exit("Lettre : BREVO_API_KEY absent.")
        texte, contenu = habiller(config, site, sujet, texte_md, f"{site}/lettre/")
        envoyer(cle_brevo, config["email_alertes"], config["nom"], args.a, "[Relecture] " + sujet, texte, contenu, f"{site}/lettre/")
        print("Lettre : envoi de relecture parti.")
        return

    sb = config.get("supabase") or {}
    if not (sb.get("url") and cle and (cle_brevo or args.essai)):
        sys.exit("Lettre : secrets SUPABASE_SECRET_KEY et BREVO_API_KEY absents, rien n'est envoyé.")
    base = sb["url"].rstrip("/") + "/rest/v1/lettre_inscrits"
    filtre_publics = urllib.parse.quote("{" + ",".join(publics) + "}")
    inscrits = requete(f"{base}?select=id,email,jeton,derniere_lettre&confirme_le=not.is.null"
                       f"&publics=ov.{filtre_publics}", cle) or []
    a_faire = [i for i in inscrits if i.get("derniere_lettre") != nom_lettre]
    print(f"Lettre « {sujet} » ({', '.join(publics)}) : {len(inscrits)} inscrits confirmés, {len(a_faire)} à envoyer.")
    if args.essai:
        return
    envoyes = 0
    for i in a_faire:
        stop = f"{site}/lettre/?arreter={i['jeton']}"
        texte, contenu = habiller(config, site, sujet, texte_md, stop)
        try:
            envoyer(cle_brevo, config["email_alertes"], config["nom"], i["email"], sujet, texte, contenu, stop)
        except Exception as e:  # une adresse refusée n'arrête pas les autres
            print(f"Lettre : un envoi a échoué ({e})", file=sys.stderr)
            continue
        requete(f"{base}?id=eq.{i['id']}", cle, "PATCH",
                {"derniere_lettre": nom_lettre, "dernier_envoi": dt.datetime.now(dt.timezone.utc).isoformat()})
        envoyes += 1
    print(f"Lettre : {envoyes} e-mails envoyés.")


if __name__ == "__main__":
    main()

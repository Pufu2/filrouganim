#!/usr/bin/env python3
"""Un e-mail unique aux animateurs inscrits : leur page de profil à partager, le CV, et le carnet de stage.

À la main seulement (Actions > Annonce aux animateurs > Run workflow), après accord de Pufu2 :
    python3 outils/annonce_profils.py --essai          # n'envoie rien, compte et affiche un exemple
    python3 outils/annonce_profils.py --a adresse      # un seul exemplaire, à cette adresse (relecture)
    python3 outils/annonce_profils.py                  # à tous les profils publiés, vérifiés et publics

Secrets : SUPABASE_SECRET_KEY et BREVO_API_KEY (les mêmes que les alertes). Les adresses ne sont écrites nulle part.
"""

import argparse
import html
import os
import sys
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent))
from alertes import envoyer, lire  # noqa: E402

RACINE = Path(__file__).resolve().parent.parent


def slug(texte):
    import re
    import unicodedata
    t = unicodedata.normalize("NFD", texte).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")


def message(p, site, nom_site):
    lien = f"{site}/profil/{slug(p.get('prenom') or '') or 'animateur'}-{p['id'][:8]}/"
    espace = f"{site}/compte/?onglet=tableau"
    stagiaire = "stagiaire-bafa" in (p.get("diplomes") or [])
    sans_cv = not p.get("cv_nom")
    points_t = [f"Votre page à partager : {lien}\n"
                "Envoyez-la à une structure, à vos proches, sur WhatsApp ou LinkedIn : elle s'affiche avec une image soignée "
                "(votre prénom, vos diplômes, vos dates ; jamais votre âge, votre ville ni votre contact). Dans votre espace, "
                "le bloc « Partager mon profil » vous propose des messages déjà écrits et un QR code à mettre sur votre CV."]
    points_h = [f'<p><b>Votre page à partager</b> : <a href="{html.escape(lien)}">{html.escape(lien.split("//", 1)[1])}</a><br>'
                "Envoyez-la à une structure, à vos proches, sur WhatsApp ou LinkedIn : elle s'affiche avec une image soignée "
                "(votre prénom, vos diplômes, vos dates ; jamais votre âge, votre ville ni votre contact). Dans votre espace, "
                "le bloc « Partager mon profil » vous propose des messages déjà écrits et un QR code à mettre sur votre CV.</p>"]
    if sans_cv:
        points_t.append("Ajoutez votre CV en PDF à l'étape « Présentation et CV » : les structures écrivent d'abord aux profils complets.")
        points_h.append("<p><b>Ajoutez votre CV</b> en PDF, à l'étape « Présentation et CV » : les structures écrivent d'abord aux profils complets.</p>")
    if stagiaire:
        c = f"{site}/outils/carnet-de-stage-bafa/"
        points_t.append(f"Pour votre stage pratique : le carnet de stage BAFA, gratuit et sans compte, compte vos 14 jours et prépare votre bilan. {c}")
        points_h.append(f'<p><b>Pour votre stage pratique</b> : <a href="{html.escape(c)}">le carnet de stage BAFA</a>, gratuit et sans compte, '
                        "compte vos 14 jours et prépare votre bilan.</p>")
    prenom = p.get("prenom") or ""
    sujet = "Votre profil se partage maintenant en un clic"
    pied = f"Vous recevez cet e-mail unique parce que vous avez un profil d'animateur sur {nom_site}."
    texte = (f"Bonjour {prenom},\n\nDu nouveau sur {nom_site} pour trouver votre poste plus vite.\n\n" + "\n\n".join(points_t) +
             f"\n\nPartager mon profil : {espace}\n\nBonne recherche !\nL'équipe {nom_site}\n\n{pied}\n")
    corps = (f"<p>Bonjour {html.escape(prenom)},</p><p>Du nouveau sur {html.escape(nom_site)} pour trouver votre poste plus vite.</p>" + "".join(points_h) +
             f'<p><a href="{html.escape(espace)}" style="display:inline-block;background:#d61f35;color:#fff;padding:10px 16px;border-radius:10px;'
             f'text-decoration:none;font-weight:700">Partager mon profil</a></p><p>Bonne recherche !<br>L\'équipe {html.escape(nom_site)}</p>'
             f'<p style="font-size:13px;color:#6e655d">{html.escape(pied)}</p>')
    return sujet, texte, corps


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--essai", action="store_true", help="n'envoie rien")
    parser.add_argument("--a", help="un seul exemplaire, à cette adresse")
    args = parser.parse_args()
    config = yaml.safe_load((RACINE / "config.yml").read_text(encoding="utf-8"))
    cle = (os.environ.get("SUPABASE_SECRET_KEY") or "").strip()
    cle_brevo = (os.environ.get("BREVO_API_KEY") or "").strip()
    if not (cle and (cle_brevo or args.essai)):
        sys.exit("Annonce : secrets SUPABASE_SECRET_KEY et BREVO_API_KEY absents.")
    base, site = config["supabase"]["url"].rstrip("/") + "/rest/v1", config["url"].rstrip("/")
    profils = lire(f"{base}/profils?select=id,prenom,email_contact,diplomes,cv_nom&publie=is.true&verifie=is.true&resume_public=is.true"
                   f"&email_contact=not.is.null", cle) or []
    if args.essai:
        print(f"(essai) {len(profils)} profil(s) recevraient l'annonce.")
        if profils:
            print(message(profils[0], site, config["nom"])[1])
        return
    if args.a:
        modele = profils[0] if profils else {"id": "00000000", "prenom": "Camille", "diplomes": ["stagiaire-bafa"]}
        sujet, texte, corps = message(dict(modele, cv_nom=None, diplomes=["stagiaire-bafa"]), site, config["nom"])
        envoyer(cle_brevo, config["email_alertes"], config["nom"], args.a, "[Relecture] " + sujet, texte, corps)
        print("Annonce : exemplaire de relecture envoyé.")
        return
    envoyes = 0
    for p in profils:
        sujet, texte, corps = message(p, site, config["nom"])
        try:
            envoyer(cle_brevo, config["email_alertes"], config["nom"], p["email_contact"], sujet, texte, corps)
            envoyes += 1
        except Exception as e:  # une adresse refusée n'arrête pas les autres
            print(f"Annonce : un envoi a échoué ({e})", file=sys.stderr)
    print(f"Annonce : {envoyes} e-mail(s) envoyé(s) sur {len(profils)}.")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Répondre à une structure qui a écrit à contact@ (question, demande de précisions), depuis contact@filrouganim.fr.

Usage (GitHub Actions, à la demande ; voir .github/workflows/reponse.yml) :
    python3 outils/repondre.py --a adresse@structure.fr --sujet "RE: …" --message "Bonjour,\n\n…" [--essai]
Le texte est envoyé tel quel (texte brut et HTML). En essai, rien ne part : le message est seulement affiché.
"""

import argparse
import html
import json
import os
import sys
import urllib.request
from pathlib import Path

import yaml

RACINE = Path(__file__).resolve().parent.parent


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--a", required=True)
    p.add_argument("--sujet", required=True)
    p.add_argument("--message", required=True)
    p.add_argument("--essai", action="store_true")
    args = p.parse_args()
    config = yaml.safe_load((RACINE / "config.yml").read_text(encoding="utf-8"))
    de = config.get("email") or "contact@filrouganim.fr"
    nom = f"Rafaël · {config['nom']}"
    texte = args.message.replace("\\n", "\n").strip() + "\n"
    corps = "".join(f"<p>{html.escape(b).replace(chr(10), '<br>')}</p>" for b in texte.strip().split("\n\n"))
    print(f"De : {nom} <{de}>\nÀ : {args.a}\nObjet : {args.sujet}\n\n{texte}")
    if args.essai:
        print("(essai : rien n'est parti)")
        return
    cle = (os.environ.get("BREVO_API_KEY") or "").strip()
    if not cle:
        sys.exit("Réponse : secret BREVO_API_KEY absent, rien n'est envoyé.")
    data = json.dumps({"sender": {"email": de, "name": nom}, "replyTo": {"email": de, "name": nom},
                       "to": [{"email": args.a}], "subject": args.sujet, "textContent": texte,
                       "htmlContent": corps}).encode()
    req = urllib.request.Request("https://api.brevo.com/v3/smtp/email", data=data, method="POST",
                                 headers={"api-key": cle, "Content-Type": "application/json", "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        print(f"Réponse envoyée ({r.status}).")


if __name__ == "__main__":
    main()

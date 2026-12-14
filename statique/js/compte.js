/* Fil Roug'Anim : la page « Mon espace ».
   Connexion avec Google, avec un e-mail et un mot de passe, ou par lien reçu par e-mail (Supabase).
   Puis le profil (animateur, directeur) ou la fiche de structure, remplis pas à pas avec un aperçu, les offres et les candidatures.
   Ce qui vient des personnes est toujours écrit avec textContent, jamais comme du HTML. */
(function () {
  "use strict";
  var racine = document.getElementById("espace-compte");
  if (!racine || !window.supabase) return;

  var L = JSON.parse(document.getElementById("libelles").textContent);
  var recuperation = /type=recovery/.test(location.hash);
  var sb = window.supabase.createClient(racine.dataset.url, racine.dataset.cle, {
    auth: { flowType: "implicit", detectSessionInUrl: true, persistSession: true }
  });
  var params = new URLSearchParams(location.search);
  var utilisateur = null, profil = null, structure = null, organisme = null, parent = null, offreEnCours = null;
  // l'administration peut ouvrir l'espace d'un autre compte (?compte=…) : tout se lit et s'enregistre alors pour ce compte
  var espaceDe = null;
  function idEspace() { return espaceDe || utilisateur.id; }
  // le canal du premier passage (voir base.html), joint à la fiche quand elle est créée
  function provenance() { try { return espaceDe ? null : (localStorage.getItem("fra-provenance") || null); } catch (e) { return null; } }
  var MEMOIRE = "fra-inscription";

  function $(id) { return document.getElementById(id); }

  /* -- les onglets de « Mon espace » : un menu à gauche (en haut sur téléphone), une partie à la fois -- */
  var VIDES = {
    "v-structure": { candidats: "Pas encore de candidature : publiez une offre (onglet « Mes offres ») pour en recevoir.",
                     profils: "Les profils des animateurs de votre secteur arrivent ici dès que votre page est en ligne.",
                     demandes: "Les demandes de l'annuaire inversé arrivent ici dès que votre page est en ligne : les animateurs de votre secteur décrivent le poste qu'ils cherchent.",
                     offres: "Enregistrez d'abord votre page (onglet « Ma page ») : vous pourrez ensuite publier vos offres.",
                     abonnement: "Enregistrez d'abord votre page (onglet « Ma page ») : l'abonnement se règle juste après.",
                     tableau: "Enregistrez d'abord votre page (onglet « Ma page ») : votre tableau de bord apparaîtra ici." },
    "v-candidat": { candidatures: "Pas encore de candidature : créez votre profil, puis postulez aux offres en un clic.",
                    demandes: "Décrivez le poste que vous cherchez : votre demande part chez les 3 structures les plus proches.",
                    offres: "Créez votre profil (onglet « Mon profil ») : les offres de votre secteur apparaîtront ici.",
                    tableau: "Créez votre profil (onglet « Mon profil ») : votre tableau de bord apparaîtra ici." }
  };
  var ongletActuel = {};
  function majVide(vue) {
    var v = $(vue), nom = ongletActuel[vue]; if (!v || !nom) return;
    var vide = v.querySelector(".co-vide");
    if (!vide) { vide = document.createElement("div"); vide.className = "carte-compte co-vide"; vide.appendChild(document.createElement("p")); v.appendChild(vide); }
    var visibles = Array.prototype.filter.call(v.querySelectorAll('[data-onglet="' + nom + '"]'), function (b) { return !b.hidden && b.children.length; });
    var texte = (VIDES[vue] || {})[nom];
    var cacher = visibles.length > 0 || !texte;
    if (vide.hidden !== cacher) vide.hidden = cacher;
    if (vide.firstChild.textContent !== (texte || "")) vide.firstChild.textContent = texte || "";
    if (nom === "demandes" && vue === "v-candidat" && !vide.hidden && !vide.querySelector("a")) {
      var a = document.createElement("a"); a.className = "bouton-r"; a.href = L.lien_demande || "/trouver-un-poste/demande/"; a.textContent = "Décrire ce que je cherche"; vide.appendChild(a);
    }
  }

  /* -- l'en-tête de chaque onglet (comme l'espace de jasonmarinho.com) : sur-titre, grand titre, actions, et « À faire » à droite -- */
  var ICO = {
    tableau: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    page: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    offres: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/>',
    candidats: '<circle cx="9" cy="8" r="3"/><path d="M3 20c.8-3.4 3.2-5 6-5s5.2 1.6 6 5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 15c2.4 0 4.2 1.3 5 4"/>',
    demandes: '<path d="M4 12l16-8-6 16-2-6z"/>',
    abonnement: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
    outils: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    sejours: '<path d="M3 20l7-12 4 6 2-3 5 9z"/><circle cx="17" cy="6" r="2"/>',
    carnet: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
    familles: '<circle cx="8" cy="7" r="3"/><circle cx="17" cy="9" r="2"/><path d="M2 20c.7-3.6 3-5.5 6-5.5s5.3 1.9 6 5.5M14 20c.4-2.4 1.6-3.8 3-3.8s2.6 1.4 3 3.8"/>'
  };
  function iconeOnglet(nom) { var sv = document.createElementNS("http://www.w3.org/2000/svg", "svg"); sv.setAttribute("viewBox", "0 0 24 24"); sv.setAttribute("aria-hidden", "true"); sv.innerHTML = ICO[nom] || ICO.page; return sv; }
  function E_LIEN_EXEMPLE_ORG() { return L.lien_exemple_organisme; }
  function enteteDonnees(vue, nom) {
    var pl = function (n, mot, motPl) { return n + " " + (n > 1 ? (motPl || mot + "s") : mot); };
    if (vue === "v-structure") {
      var st = structure || {}, auj = aujourdhui();
      var enLigne = mesOffres.filter(function (o) { return o.publiee && o.expire_le >= auj; });
      var bientot = enLigne.filter(function (o) { return (new Date(o.expire_le) - new Date(auj)) / 864e5 <= 7; }).length;
      var nouvelles = recues.filter(function (c) { return c.statut === "envoyee"; }).length;
      var afaire = [];
      if (nouvelles) afaire.push([nouvelles, pl(nouvelles, "nouvelle candidature", "nouvelles candidatures"), "candidats"]);
      if (demandesRecues.length) afaire.push([demandesRecues.length, pl(demandesRecues.length, "demande reçue", "demandes reçues").replace(/^\d+ /, ""), "demandes"]);
      if (bientot) afaire.push([bientot, (bientot > 1 ? "offres expirent" : "offre expire") + " cette semaine", "offres"]);
      var nomSt = st.nom || "votre structure";
      return {
        tableau: { sur: "Espace structure", t: "Tableau de bord", em: "", p: nomSt + (st.ville ? " · " + st.ville : "") + (!st.verifiee ? " · vérification en cours" : pageEnLigne(st) ? " · votre page est en ligne" : "") + (paye(st) ? " · abonnée" : " · formule gratuite"),
                   actions: [["Nouvelle offre", "#nouvelle-offre", 1], ["Publier un séjour ou un accueil", "sejours"]], guide: null,
                   resume: null },
        page: { sur: "Espace structure", t: "Ma page et mes centres", em: "", p: "Présentation, projet, photos, avantages : c'est ce que les animateurs lisent avant de postuler.",
                actions: [["Voir l'aperçu", ".as-voir-fiche", 1]].concat(pageEnLigne(structure) && st.slug && st.page_publique ? [["Ma page en ligne", L.lien_structures + st.slug + "/", 2]] : []), guide: ["Un exemple de page", "/recruter/exemple-de-page-structure/"],
                resume: null },
        offres: { sur: "Espace structure", t: "Mes offres", em: "", p: "Elles paraissent sur la page des offres, sur votre page, et dans les alertes du lundi des animateurs de votre secteur.",
                  actions: [["Nouvelle offre", "#nouvelle-offre", 1], ["Écrire mon annonce", "#outil-annonce", 2]], guide: ["Une annonce qui donne envie", "#guide-reussir-son-recrutement"],
                  resume: null },
        candidats: { sur: "Espace structure", t: "Candidatures", em: "", p: "Les animateurs qui ont postulé à vos offres. Donnez un statut à chacun : il le voit dans son espace.",
                     actions: [], guide: ["Accueillir un stagiaire BAFA", "#guide-accueillir-un-stagiaire-bafa"],
                     resume: null },
        profils: { sur: "Espace structure", t: "Profils du secteur", em: "", p: "Les animateurs et directeurs qui cherchent près de chez vous ou peuvent y travailler. Mettez les meilleurs en favoris.",
                   actions: [], guide: null, resume: null },
        demandes: { sur: "Espace structure", t: "Demandes reçues", em: "", p: "Les animateurs qui cherchent un poste envoient leur demande aux 3 structures les plus proches. Répondez vite : vous n'êtes que trois.",
                    actions: [], guide: ["Comment ça marche", "/trouver-un-poste/demande/"],
                    resume: null },
        abonnement: { sur: "Espace structure", t: "Abonnement et factures", em: "", p: "Un prix à l'année pour votre page, vos offres et les profils des candidats. Chaque centre en plus est à moitié prix.",
                      actions: [], guide: ["Conditions de vente", "/conditions-de-vente/"],
                      resume: null },
        sejours: { sur: "Espace structure", t: "Séjours et accueils", em: "", p: "Colos, mini-séjours, accueils de loisirs des vacances et des mercredis : les familles vous demandent une place en ligne. Un en ligne à la fois gratuitement, tous avec l'abonnement.",
                   actions: [], guide: null, resume: null },
        carnet: { sur: "Espace structure", t: "Carnet de séjour", em: "", p: "Les nouvelles de la journée, envoyées aux familles par e-mail et dans leur espace, et le code à donner aux familles de chaque session.",
                  actions: [], guide: null, resume: null },
        familles: { sur: "Espace structure", t: "Demandes des familles", em: "", p: "Chaque demande arrive ici et par e-mail. La première est complète gratuitement ; ensuite, l'abonnement ou le Pass recrutement affiche les coordonnées.",
                    actions: [], guide: null, resume: null },
        outils: { sur: "Espace structure", t: "Boîte à outils", em: "", p: "Écrire une annonce, calculer l'encadrement ou le budget de l'équipe, et les guides pour recruter un service civique ou un apprenti. Réservés aux structures abonnées.",
                  actions: [], guide: null, resume: null }
      }[nom];
    }
    if (vue === "v-organisme") {
      var FO = window.FRA_ORGANISME, oc = (FO && FO.compte && FO.compte()) || null, op = FO && FO.parts ? FO.parts() : [];
      var oa = op.filter(function (p) { return ["actif", "reserve", "facture"].indexOf(p.statut) >= 0; }).length;
      return {
        tableau: { sur: "Espace organisme", t: "Tableau de bord", em: "", p: oc ? oc.nom + (oc.verifie ? " · fiche reliée à vos sessions" : " · fiche en vérification") + " · " + (oa ? pl(oa, "département partenaire", "départements partenaires") : "pas encore partenaire") : "Présentez votre organisme pour commencer.",
                   actions: [["Choisir mes départements", "zones"], ["Voir une fiche partenaire d'exemple", E_LIEN_EXEMPLE_ORG(), 2]], guide: null, resume: null },
        fiche: { sur: "Espace organisme", t: oc ? "Ma fiche" : "Présentez votre organisme", em: "", p: "Elle s'affiche sur votre page organisme (rubrique Sessions › Organismes) et, dans vos départements, en tête des pages de sessions.", actions: [], guide: null, resume: null },
        zones: { sur: "Espace organisme", t: "Mes départements", em: "", p: "Choisissez sur la carte les départements où vos sessions passent en tête.", actions: [], guide: null, resume: null },
        factures: { sur: "Espace organisme", t: "Clics et factures", em: "", p: "Chaque clic compté, jour par jour, et vos factures mensuelles : vous vérifiez tout ce que vous payez.", actions: [], guide: null, resume: null }
      }[nom] || null;
    }
    if (vue === "v-parent") {
      var FP = window.FRA_PARENT, ins = FP && FP.inscriptions ? FP.inscriptions() : [], conf = ins.filter(function (i) { return i.statut === "acceptee"; }).length;
      var pa = (FP && FP.compte && FP.compte()) || {};
      return {
        tableau: { sur: "Espace parent", t: "Tableau de bord", em: "", p: (pa.nom || "Votre espace") + " · " + pl(ins.length, "demande envoyée", "demandes envoyées") + " · " + pl(conf, "place confirmée", "places confirmées"),
                   actions: [["Voir les offres", "/enfants/", 2], ["Décrire mon besoin", "/enfants/demande/", 2]], guide: null, resume: null },
        inscriptions: { sur: "Espace parent", t: "Demandes et inscriptions", em: "", p: "Chaque demande de place envoyée avec l'adresse de ce compte, et sa réponse. Quand la structure confirme une place, l'inscription se termine directement avec elle.",
                        actions: [["Voir les offres", "/enfants/", 2]], guide: null, resume: null },
        carnet: { sur: "Espace parent", t: "Carnet de séjour", em: "", p: "Pendant le séjour, l'équipe raconte la journée : activités, sorties, veillées. Vous recevez aussi chaque nouvelle par e-mail.", actions: [], guide: null, resume: null },
        enfants: { sur: "Espace parent", t: FP && FP.compte && FP.compte() ? "Mes enfants" : "Créer mon espace parent", em: "", p: "Leur prénom et leur année de naissance : de quoi remplir vos demandes plus vite. Aucune information de santé ici.", actions: [], guide: null, resume: null },
        favoris: { sur: "Espace parent", t: "Offres gardées", em: "", p: "Sur chaque fiche, « ♡ Garder » met l'offre de côté ici, pour comparer tranquillement (gardé dans ce navigateur).", actions: [], guide: null, resume: null }
      }[nom] || null;
    }
    if (vue !== "v-candidat") return null;
    var pr = profil || {};
    return {
      tableau: { sur: "Espace animateur", t: "Tableau de bord", em: "", p: (pr.prenom || "Votre espace") + (pr.ville ? " · " + pr.ville : "") + (!pr.publie ? " · profil caché" : pr.verifie === false ? " · profil en cours de vérification" : " · profil visible des structures"),
                 actions: [["Voir les offres pour moi", "offres"], ["Décrire ce que je cherche", L.lien_demande, 2]], guide: null, resume: null },
      profil: { sur: "Espace animateur", t: "Mon profil", em: "", p: "Les structures vérifiées de votre secteur le consultent et vous écrivent directement. Plus il est complet, plus on vous contacte.",
                actions: [["Voir ma fiche", "#bloc-profil .as-voir-fiche", 1]], guide: ["Un exemple de profil", "/trouver-un-poste/exemple-de-profil/"], resume: null },
      candidatures: { sur: "Espace animateur", t: "Mes candidatures", em: "", p: "Chaque offre à laquelle vous avez postulé, et où en est la réponse. La structure vous écrit directement quand elle est intéressée.",
                      actions: [], guide: ["Préparer son entretien", "/trouver-un-poste/preparer-son-entretien/"], resume: null },
      demandes: { sur: "Espace animateur", t: "Mes demandes", em: "", p: "Décrivez le poste que vous cherchez : votre demande part chez les 3 structures les plus proches, qui vous répondent par e-mail.",
                  actions: [["Décrire ce que je cherche", L.lien_demande, 2]], guide: null, resume: null },
      offres: { sur: "Espace animateur", t: "Offres pour moi", em: "", p: "Les offres en ligne dans votre département et là où vous pouvez travailler. Vous postulez en un clic, avec votre profil.",
                actions: [["Toutes les offres du site", L.lien_offre, 2]], guide: ["Trouver son stage pratique", "/trouver-un-poste/trouver-son-stage-pratique/"], resume: null }
    }[nom];
  }
  function majEntete(vue) {
    var v = $(vue), nom = ongletActuel[vue]; if (!v || !nom) return;
    var d = enteteDonnees(vue, nom), e = v.querySelector(".co-entete");
    if (!e) { e = el("section", "co-entete"); var nav = v.querySelector(".co-nav"); v.insertBefore(e, nav.nextSibling); }
    e.textContent = "";
    if (!d) { e.hidden = true; return; }
    e.hidden = false;
    var g = el("div", "co-e-texte");
    var sur = el("p", "co-e-sur"); sur.appendChild(iconeOnglet(nom === "profil" ? "page" : nom === "candidatures" ? "offres" : nom));
    sur.appendChild(document.createTextNode(nom === "tableau" ? new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) : d.sur)); g.appendChild(sur);
    var h = el("h2"); h.appendChild(document.createTextNode(d.t)); if (d.em) h.appendChild(el("em", null, d.em)); g.appendChild(h);
    g.appendChild(el("p", "co-e-p", d.p));
    var acts = el("div", "co-e-actions");
    (d.actions || []).forEach(function (a, i) {
      var b;
      if (a[2] === 2) { b = el("a", i === 0 ? "bouton-r" : "bouton-blanc", a[0]); b.href = a[1]; if (a[1] === L.lien_offre && nom === "offres") b.setAttribute("data-sortie", "");  // déjà sur « Offres pour moi » : la vraie page des offres
        if (/^http/.test(a[1]) && a[1].indexOf(location.host) < 0) { b.target = "_blank"; b.rel = "noopener"; } }
      else if (a[2] === 1) { b = el("button", i === 0 ? "bouton-r" : "bouton-blanc", a[0]); b.type = "button"; b.addEventListener("click", function () { var c = v.querySelector(a[1]); if (c) { c.click(); var bl = c.closest("[data-onglet]"); if (bl) allerA(bl.id); } }); }
      else { b = el("button", i === 0 ? "bouton-r" : "bouton-blanc", a[0]); b.type = "button"; b.dataset.ongletVers = a[1]; }
      acts.appendChild(b);
    });
    if (d.guide) { var gd = el("a", "co-e-guide", "✦ " + d.guide[0]); gd.href = d.guide[1]; acts.appendChild(gd); }
    if (acts.children.length) g.appendChild(acts);
    e.appendChild(g);
    var r = d.resume;
    if (r) {
      var c = el("div", "co-e-resume");
      c.appendChild(el("p", "co-e-r-t", r.t));
      if (r.jauge) {
        var pc = $("bloc-structure").querySelector('[data-ap="pourcent"]');
        var pct = pc ? parseInt(pc.textContent, 10) || 0 : 0;
        var big = el("p", "co-e-r-pc"); big.appendChild(el("b", null, pct + " %")); big.appendChild(el("span", null, " complétée")); c.appendChild(big);
        var j = el("div", "co-e-jauge"); var jj = el("span"); jj.style.width = pct + "%"; j.appendChild(jj); c.appendChild(j);
      }
      (r.lignes || []).forEach(function (l) {
        var b = el("button", "co-e-ligne"); b.type = "button"; b.dataset.ongletVers = l[2];
        b.appendChild(el("b", null, String(l[0]))); b.appendChild(el("span", null, l[1])); b.appendChild(el("i", null, "›"));
        c.appendChild(b);
      });
      if (!(r.lignes || []).length && r.vide) c.appendChild(el("p", "co-e-r-vide", r.vide));
      if (r.grands) {
        var gr = el("div", "co-e-grands");
        r.grands.forEach(function (x) { var d2 = el("div"); d2.appendChild(el("b", null, String(x[0]))); d2.appendChild(el("span", null, x[1])); gr.appendChild(d2); });
        c.appendChild(gr);
      }
      if (r.mini && r.mini.length) {
        var m = el("p", "co-e-mini");
        r.mini.forEach(function (x) { var s2 = el("span"); s2.appendChild(el("b", null, String(x[0]))); s2.appendChild(document.createTextNode(" " + x[1])); m.appendChild(s2); });
        c.appendChild(m);
      }
      e.appendChild(c);
    } else e.classList.add("co-entete-seul");
    if (r) e.classList.remove("co-entete-seul");
  }

  function montrerOnglet(vue, nom, remonter) {
    var v = $(vue), nav = v && v.querySelector(".co-nav");
    if (!nav) return;
    if (!nav.querySelector('[data-onglet-vers="' + nom + '"]')) nom = nav.querySelector("[data-onglet-vers]").dataset.ongletVers;
    // un onglet fermé (structure sans abonnement) renvoie vers l'abonnement, avec l'explication
    var cible = nav.querySelector('[data-onglet-vers="' + nom + '"]');
    if (cible && cible.classList.contains("co-ferme")) {
      nom = structure ? "abonnement" : "page";
      message(structure ? "Cette partie fait partie de l'abonnement : les demandes des animateurs de votre secteur, leurs profils complets et la boîte à outils. Votre page et une offre restent gratuites."
                        : "Commencez par enregistrer votre page : ensuite votre espace s'ouvre.");
    }
    ongletActuel[vue] = nom;
    if (vue === "v-structure" && nom === "candidats" && typeof aMarquerVues !== "undefined" && aMarquerVues.length) marquerVues();
    Array.prototype.forEach.call(nav.querySelectorAll("[data-onglet-vers]"), function (b) {
      if (b.dataset.ongletVers === nom || (b.dataset.ongletsAussi || "").split(" ").indexOf(nom) >= 0) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    Array.prototype.forEach.call(v.querySelectorAll("[data-onglet]"), function (b) { b.classList.toggle("hors-onglet", b.dataset.onglet !== nom); });
    try { sessionStorage.setItem("fra-onglet-" + vue, nom); } catch (e) {}
    majVide(vue);
    try { majEntete(vue); } catch (err) {}
    document.body.classList.remove("menu-ouvert");
    if (vueApp === vue) majTitreApp();
    if (remonter) window.scrollTo({ top: Math.max(0, v.getBoundingClientRect().top + window.scrollY - 100), behavior: "smooth" });
  }
  function ongletDepart(vue, defaut, force) {
    var mem = null;
    try { mem = sessionStorage.getItem("fra-onglet-" + vue); } catch (e) {}
    montrerOnglet(vue, force ? defaut : (params.get("onglet") || mem || defaut));
  }
  function allerA(id) {
    var e = $(id); if (!e) return;
    var vue = e.closest(".compte-vue"), b = e.closest("[data-onglet]");
    if (vue && b) montrerOnglet(vue.id, b.dataset.onglet);
    setTimeout(function () { e.scrollIntoView({ behavior: "smooth", block: "start" }); }, 30);
  }
  // une partie qui s'affiche ou se cache (chargement, abonnement) : on remet à jour le message « rien ici »
  if (window.MutationObserver) ["v-structure", "v-candidat"].forEach(function (vue) {
    var v = $(vue); if (!v) return;
    new MutationObserver(function (ms) {
      if (ms.some(function (m) { return !m.target.classList || !m.target.classList.contains("co-vide"); })) majVide(vue);
    }).observe(v, { attributes: true, attributeFilter: ["hidden"], subtree: true });
  });
  function pastille(nom, valeur) {
    var p = document.querySelector('#v-structure [data-pastille="' + nom + '"]');
    if (!p) return;
    p.hidden = !valeur; p.textContent = valeur === true ? "!" : String(valeur || "");
    p.classList.toggle("co-pastille-neutre", nom === "offres");
    if (vueApp) majTitreApp();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-onglet-vers]");
    if (b) { montrerOnglet(b.closest(".compte-vue").id, b.dataset.ongletVers, true); return; }
    var a = e.target.closest && e.target.closest('a[href^="#bloc-"]');
    if (a && $(a.getAttribute("href").slice(1))) { e.preventDefault(); allerA(a.getAttribute("href").slice(1)); }
  });
  function libelle(liste, v) { var t = L[liste].filter(function (x) { return x[0] === v; })[0]; return t ? t[1] : v; }
  function nomDep(code) { var i = L.deps.indexOf(code); return i < 0 ? (code === "france" ? "partout en France" : code) : L.noms_deps[i]; }
  function el(tag, classe, texte) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texte != null) e.textContent = texte;
    return e;
  }
  function dateFr(iso, annee) {
    if (!iso) return "";
    var o = { day: "numeric", month: "long" };
    if (annee !== false) o.year = "numeric";
    return new Date(iso.slice(0, 10) + "T12:00:00").toLocaleDateString("fr-FR", o);
  }
  function jourMois(iso) { return iso ? new Date(iso.slice(0, 10) + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : ""; }
  function aujourdhui() { return new Date().toISOString().slice(0, 10); }
  function majuscule(t) { return t ? t.charAt(0).toUpperCase() + t.slice(1) : t; }
  function initiales(nom) {
    var mots = (nom || "").replace(/^L['’]/i, "").replace(/['’]/g, " ").split(/\s+/).filter(function (m) { return m && ["des", "de", "du", "la", "le", "les", "et", "d", "l"].indexOf(m.toLowerCase()) < 0; });
    return ((mots[0] || "?").charAt(0) + (mots[1] ? mots[1].charAt(0) : "")).toUpperCase();
  }
  function memoire(v) {
    try {
      if (v === undefined) return JSON.parse(localStorage.getItem(MEMOIRE) || "null");
      if (v === null) localStorage.removeItem(MEMOIRE); else localStorage.setItem(MEMOIRE, JSON.stringify(v));
    } catch (e) { return null; }
  }

  var CONNEXION_SEULE = "fra-connexion-seule";
  var VUES = ["v-chargement", "v-connexion", "v-lien", "v-mdp-oublie", "v-nouveau-mdp", "v-inscription", "v-choix", "v-candidat", "v-structure", "v-organisme", "v-parent", "v-admin", "v-session"];
  var estAdmin = false;
  // l'administration dans l'espace de quelqu'un d'autre (?compte=…) : tout est ouvert, pour aider ; dans son propre espace,
  // elle voit exactement ce que voit un nouveau compte (création, formule gratuite, cadenas), pour tout essayer
  function adminOuvert() { return estAdmin && !!espaceDe; }
  // l'administration : un bandeau qui reste toujours visible hors de l'admin, pour savoir où l'on est et y revenir
  function bandeauAdmin(ids) {
    var b = $("bandeau-admin");
    if (!estAdmin || ids.indexOf("v-admin") >= 0 || !(ids.indexOf("v-structure") >= 0 || ids.indexOf("v-candidat") >= 0)) { if (b) b.hidden = true; return; }
    if (!b) {
      b = el("div", "bandeau-admin"); b.id = "bandeau-admin"; b.setAttribute("role", "status");
      b.appendChild(el("span", "ba-sur", "Administration"));
      b.appendChild(el("span", "ba-t"));
      var r = el("a", "ba-retour", "← Revenir à l'admin"); r.href = "?role=admin"; b.appendChild(r);
      document.body.appendChild(b);
    }
    var st = ids.indexOf("v-structure") >= 0;
    b.querySelector(".ba-t").textContent = espaceDe
      ? (st ? "Espace de la structure « " + ((structure && structure.nom) || "sans nom") + " »" : "Espace de l'animateur « " + ((profil && profil.prenom) || "sans prénom") + " »") + " : vous voyez et modifiez tout"
      : (st ? "Votre espace structure" : "Votre espace animateur");
    b.hidden = false;
  }
  function voirAdmin() {
    montrer("v-admin", "v-session");
    $("chapo-compte").textContent = "L'administration de Fil Roug'Anim : les chiffres, ce qu'il reste à traiter, et toutes les fiches.";
    ongletDepart("v-admin", "accueil");
    if (window.FRA_ADMIN) window.FRA_ADMIN.charger();
  }
  var VUES_AUTH = ["v-connexion", "v-lien", "v-mdp-oublie", "v-nouveau-mdp", "v-inscription"];
  function montrer() {
    var ids = Array.prototype.slice.call(arguments);
    VUES.forEach(function (v) { $(v).hidden = ids.indexOf(v) < 0; });
    // connexion et inscription : la page passe en deux colonnes, sans le haut de page
    var auth = ids.some(function (v) { return VUES_AUTH.indexOf(v) >= 0; });
    $("auth").hidden = !auth;
    document.body.classList.toggle("page-auth", auth);
    // l'administration prend toute la largeur de l'écran
    document.body.classList.toggle("admin-large", ids.indexOf("v-admin") >= 0);
    majParcours();
    majApp(ids);
    bandeauAdmin(ids);
  }
  /* -- « Mon espace » en application : menu fixe à gauche, barre du haut, carte du compte en bas du menu -- */
  var vueApp = null;
  function majApp(ids) {
    vueApp = ["v-structure", "v-candidat", "v-organisme", "v-parent", "v-admin"].filter(function (v) { return ids.indexOf(v) >= 0; })[0] || null;
    document.body.classList.toggle("en-app", !!vueApp);
    if (!vueApp) return;
    var nav = $(vueApp).querySelector(".co-nav");
    // l'administration a sa barre du haut (façon accueil) : la bascule et le compte y vont
    var droite = vueApp === "v-admin" && window.FRA_ADMIN_G ? window.FRA_ADMIN_G.droite() : null;
    // la bascule de l'administration, sous le logo
    var bas = $("co-bascule");
    if (bas && !bas.hidden && droite) { if (bas.parentNode !== droite) droite.insertBefore(bas, droite.firstChild); }
    else if (bas && !bas.hidden && bas.parentNode !== nav) nav.insertBefore(bas, nav.querySelector(".co-groupe"));
    // la carte du compte, en bas du menu
    var moi = nav.querySelector(".co-moi") || (droite && droite.querySelector(".co-moi"));
    if (!moi) {
      moi = el("div", "co-moi");
      var b = el("button", "co-moi-bouton"); b.type = "button"; b.setAttribute("aria-expanded", "false");
      b.appendChild(el("span", "co-moi-av")); var tx = el("span", "co-moi-t"); tx.appendChild(el("b")); tx.appendChild(el("small")); b.appendChild(tx);
      b.appendChild(el("span", "co-moi-ch", "⌃"));
      var menu = el("div", "co-moi-menu"); menu.hidden = true;
      var site = el("a", null, "Retour au site"); site.href = "/"; menu.appendChild(site);
      var aide = el("a", null, "Une question ? Écrivez-nous"); aide.href = "mailto:" + L.email_site; menu.appendChild(aide);
      // la suppression du compte n'est plus ici (trop près d'un mauvais clic) : elle est dans « Paramètres du compte », tout en bas
      var par = el("button", null, "Paramètres du compte"); par.type = "button"; par.addEventListener("click", function () { menu.hidden = true; ouvrirParametres(); }); menu.appendChild(par);
      var dec = el("button", "co-moi-sortir", "Se déconnecter"); dec.type = "button"; dec.addEventListener("click", function () { $("deconnexion").click(); }); menu.appendChild(dec);
      b.addEventListener("click", function () { menu.hidden = !menu.hidden; b.setAttribute("aria-expanded", menu.hidden ? "false" : "true"); });
      document.addEventListener("click", function (e) { if (!moi.contains(e.target)) { menu.hidden = true; b.setAttribute("aria-expanded", "false"); } });
      moi.appendChild(menu); moi.appendChild(b); nav.appendChild(moi);
    }
    if (droite && moi.parentNode !== droite) droite.appendChild(moi);
    else if (!droite && moi.parentNode !== nav) nav.appendChild(moi);
    var nom = vueApp === "v-structure" ? (structure && structure.nom) || "Ma structure" : vueApp === "v-candidat" ? (profil && profil.prenom) || "Mon profil" : vueApp === "v-organisme" ? (organisme && organisme.nom) || "Mon organisme" : vueApp === "v-parent" ? (parent && parent.nom) || "Mon espace parent" : "Administration";
    moi.querySelector(".co-moi-av").textContent = initiales(nom) || "?";
    moi.querySelector(".co-moi-t b").textContent = nom;
    moi.querySelector(".co-moi-t small").textContent = vueApp === "v-structure" ? (actif(structure) ? "Structure · abonnée" : pageEnLigne(structure) ? "Structure · en ligne, gratuite" : "Structure · en vérification")
      : vueApp === "v-candidat" ? "Animateur · " + (profil && profil.publie ? "profil visible" : "profil caché") : vueApp === "v-organisme" ? "Organisme de formation" : vueApp === "v-parent" ? "Espace parent" : (utilisateur && utilisateur.email || "");
    // la barre du haut
    var barre = $("app-barre");
    if (!barre) {
      barre = el("header", "app-barre"); barre.id = "app-barre";
      var burger = el("button", "app-burger"); burger.type = "button"; burger.setAttribute("aria-label", "Ouvrir le menu");
      burger.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
      burger.addEventListener("click", function () { document.body.classList.toggle("menu-ouvert"); });
      barre.appendChild(burger);
      barre.appendChild(el("h1", "app-titre"));
      var outils = el("div", "app-outils");
      function bouton(href, titre, svg) { var a = el("a", "app-ic"); a.href = href; a.title = titre; a.setAttribute("aria-label", titre); a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + svg + "</svg>"; outils.appendChild(a); return a; }
      bouton("/", "Retour au site", '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>');
      var mp = bouton("#", "Ma page en ligne", '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'); mp.id = "app-ma-page"; mp.target = "_blank"; mp.rel = "noopener";
      bouton("mailto:" + L.email_site, "Une question ? Écrivez-nous", '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14M12 17h0"/>');
      var cloche = el("button", "app-ic app-cloche"); cloche.type = "button"; cloche.title = "À faire"; cloche.setAttribute("aria-label", "À faire");
      cloche.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg><i hidden></i>';
      cloche.addEventListener("click", function () { if (vueApp && vueApp !== "v-admin") montrerOnglet(vueApp, "tableau", true); });
      outils.appendChild(cloche);
      barre.appendChild(outils);
      var ec = $("espace-compte"); ec.insertBefore(barre, ec.firstChild);
      var voile = el("div", "app-voile"); voile.addEventListener("click", function () { document.body.classList.remove("menu-ouvert"); }); ec.appendChild(voile);
    }
    majDock();
    var mp2 = $("app-ma-page");
    mp2.hidden = !(vueApp === "v-structure" && pageEnLigne(structure) && structure.slug && structure.page_publique);
    if (!mp2.hidden) mp2.href = L.lien_structures + structure.slug + "/";
    majTitreApp();
  }
  // téléphone : la barre du bas remplace celle du haut, comme une application ; le logo au milieu ouvre le tableau de bord
  // (comme Airbnb), de part et d'autre les 3 rubriques suivantes du menu, et « Menu » pour toutes les autres
  // (les boutons renvoient aux mêmes boutons du menu ; caché sur ordinateur et dans l'administration)
  function courtNom(t) { t = t.replace(/^(Mes|Mon|Ma)\s+/, ""); t = t.split(/\s+/)[0]; return t.charAt(0).toUpperCase() + t.slice(1); }
  function majDock() {
    var dock = $("app-dock");
    if (!dock) {
      dock = el("nav", "app-dock"); dock.id = "app-dock"; dock.setAttribute("aria-label", "Rubriques principales");
      $("espace-compte").appendChild(dock);
    }
    dock.hidden = !vueApp || vueApp === "v-admin";
    if (dock.hidden || dock.dataset.vue === vueApp) return;
    dock.dataset.vue = vueApp;
    dock.textContent = "";
    var nav = $(vueApp).querySelector(".co-nav");
    var liste = Array.prototype.filter.call(nav.querySelectorAll("[data-onglet-vers]"), function (b) { return !b.hidden && b.dataset.ongletVers !== "guide"; });
    var tableau = liste.filter(function (b) { return b.dataset.ongletVers === "tableau"; })[0];
    // la barre du bas : les trois rubriques les plus utiles (structure : les familles plutôt que « Mes offres », qui est sur l'accueil)
    var PREF = { "v-structure": ["familles", "candidats", "demandes"] }[vueApp];
    var autres = PREF ? PREF.map(function (n) { return liste.filter(function (b) { return b.dataset.ongletVers === n; })[0]; }).filter(Boolean)
                      : liste.filter(function (b) { return b !== tableau; }).slice(0, 3);
    function onglet(b, logo) {
      var d = el("button", "app-dock-b" + (logo ? " app-dock-logo" : "")); d.type = "button"; d.dataset.dock = b.dataset.ongletVers;
      if (logo) { var im = document.createElement("img"); im.src = L.marque || "/marque-sombre.png"; im.alt = ""; d.appendChild(im); }
      else { var ic = b.querySelector("svg"); if (ic) d.appendChild(ic.cloneNode(true)); }
      d.appendChild(el("span", null, logo ? "Accueil" : courtNom((b.querySelector("span") || b).textContent)));
      d.addEventListener("click", function () { document.body.classList.remove("menu-ouvert"); b.click(); window.scrollTo(0, 0); });
      dock.appendChild(d);
    }
    if (autres[0]) onglet(autres[0]);
    if (autres[1]) onglet(autres[1]);
    if (tableau) onglet(tableau, true);
    if (autres[2]) onglet(autres[2]);
    var m = el("button", "app-dock-b app-dock-menu"); m.type = "button"; m.setAttribute("aria-label", "Toutes les rubriques et mon compte");
    m.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    m.appendChild(el("span", null, "Menu"));
    m.addEventListener("click", function () { document.body.classList.toggle("menu-ouvert"); m.setAttribute("aria-expanded", document.body.classList.contains("menu-ouvert") ? "true" : "false"); });
    dock.appendChild(m);
  }
  function majTitreApp() {
    if (!vueApp) return;
    var dk = $("app-dock"), cour = $(vueApp).querySelector(".co-nav [data-onglet-vers][aria-current]");
    if (dk) Array.prototype.forEach.call(dk.querySelectorAll("[data-dock]"), function (d) {
      if (cour && d.dataset.dock === cour.dataset.ongletVers) d.setAttribute("aria-current", "page"); else d.removeAttribute("aria-current");
    });
    var c = $(vueApp).querySelector(".co-nav [data-onglet-vers][aria-current] span");
    $("app-barre").querySelector(".app-titre").textContent = c ? c.textContent : "Mon espace";
    var n = Array.prototype.reduce.call($(vueApp).querySelectorAll(".co-nav .co-pastille:not([hidden]):not(.co-pastille-neutre)"), function (a, p) { return a + (parseInt(p.textContent, 10) || 1); }, 0);
    var i = $("app-barre").querySelector(".app-cloche i"); i.hidden = !n; i.textContent = n;
  }
  // un assistant en création à l'écran : la page passe en « parcours » (sans menu de l'espace ni haut de page)
  function majParcours() {
    var oui = Array.prototype.some.call(document.querySelectorAll(".assistant.as-parcours"), function (a) {
      for (var x = a; x && x !== document.body; x = x.parentNode) if (x.hidden) return false;
      return true;
    });
    document.body.classList.toggle("en-parcours", oui);
  }
  // le message se pose par-dessus la page, en haut : il part seul après quelques secondes (une erreur reste jusqu'à ce qu'on la ferme)
  var minuteurMessage = null;
  function message(texte, erreur) {
    var m = $("message");
    clearTimeout(minuteurMessage);
    m.textContent = texte || "";
    m.hidden = !texte;
    m.classList.toggle("erreur", !!erreur);
    if (!texte) return;
    var x = document.createElement("button"); x.type = "button"; x.className = "msg-fermer"; x.setAttribute("aria-label", "Fermer"); x.textContent = "×";
    x.addEventListener("click", function () { m.hidden = true; }); m.appendChild(x);
    if (!erreur) minuteurMessage = setTimeout(function () { m.hidden = true; }, Math.max(5000, texte.length * 70));
  }
  function erreurLisible(e) {
    var t = (e && (e.message || e.error_description)) || String(e);
    if (e && (e.status === 429 || /rate limit/i.test(t))) return "Trop de demandes d'un coup : réessayez dans quelques minutes.";
    if (/permission denied for (function|table)|JWT expired|invalid JWT/i.test(t)) return "Votre connexion a expiré : rechargez la page (ou reconnectez-vous), puis recommencez.";
    if (/invalid login credentials/i.test(t)) return "Adresse e-mail ou mot de passe incorrect. Vous vous étiez inscrit avec Google ? Utilisez le bouton « Continuer avec Google ». Pas encore de compte ? Créez-le avec « Commencer ».";
    if (/signups? not allowed|user not found|otp_disabled/i.test(t)) return "Aucun compte avec cette adresse. Pour en créer un, passez par « Commencer ».";
    if (/email not confirmed/i.test(t)) return "Votre adresse n'est pas encore confirmée : cliquez sur le lien reçu par e-mail (regardez aussi dans les indésirables).";
    if (/password should be|weak password/i.test(t)) return "Mot de passe trop simple : 8 caractères au moins, sans votre adresse e-mail.";
    if (/user already registered|already been registered/i.test(t)) return "Un compte existe déjà avec cette adresse : connectez-vous.";
    if (/provider is not enabled|unsupported provider/i.test(t)) return "La connexion avec Google arrive bientôt. En attendant, utilisez votre adresse e-mail.";
    if (/mime type|invalid_mime/i.test(t)) return "Ce type de fichier n'est pas accepté (PDF pour le CV, JPEG, PNG ou WebP pour les images).";
    if (/payload too large|maximum allowed size|exceeded/i.test(t)) return "Le fichier est trop lourd (2 Mo au plus).";
    if (/check constraint/i.test(t)) return "Un champ n'est pas au bon format (adresse e-mail, lien commençant par https://, dates, longueur du texte…).";
    if (/déjà/.test(t)) return t;
    if (/structures_slug_key|duplicate key/i.test(t)) return "Cette adresse de page est déjà prise : choisissez-en une autre.";
    if (/fetch|network/i.test(t)) return "Connexion au service impossible. Vérifiez votre connexion internet et réessayez.";
    return "Ça n'a pas marché : " + t;
  }

  /* -- formulaires : remplir et lire, sans HTML -- */
  function remplir(form, donnees) {
    Array.prototype.forEach.call(form.elements, function (c) {
      if (!c.name || !(c.name in donnees) || c.type === "file") return;
      var v = donnees[c.name];
      if (c.type === "checkbox") c.checked = Array.isArray(v) ? v.indexOf(c.value) >= 0 : !!v;
      else if (c.type === "radio") c.checked = c.value === v;
      else c.value = v == null ? "" : (Array.isArray(v) ? v.join(", ") : v);
    });
    Array.prototype.forEach.call(form.querySelectorAll("[data-commune]"), function (b) { if (b.majCommune) b.majCommune(); });
  }
  function lire(form, champs) {
    var o = {};
    champs.forEach(function (nom) {
      var liste = form.querySelectorAll('[name="' + nom + '"]');
      if (!liste.length) return;
      if (liste[0].type === "radio") {
        var c = Array.prototype.filter.call(liste, function (x) { return x.checked; })[0];
        o[nom] = c ? c.value : null;
      } else if (liste[0].type === "checkbox" && liste.length > 1) {
        o[nom] = Array.prototype.filter.call(liste, function (c) { return c.checked; }).map(function (c) { return c.value; });
      } else if (liste[0].type === "checkbox") {
        o[nom] = liste[0].checked;
      } else {
        var v = liste[0].value.trim();
        o[nom] = v === "" ? null : v;
      }
    });
    return o;
  }
  /* -- la ville : seulement une commune de la liste officielle (API Géo de l'État), qui donne le département -- */
  var GEO = "https://geo.api.gouv.fr/communes";
  var NOMS_DEPS = {};
  L.deps.forEach(function (c, i) { NOMS_DEPS[c] = L.noms_deps[i]; });
  function sansAccent(t) { return (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function ChampCommune(b) {
    var saisie = b.querySelector(".cm-saisie"), info = b.querySelector(".cm-info"), aideDepart = info.textContent;
    var form = saisie.form, h = function (n) { return b.querySelector('[name="' + n + '"]'); };
    var boite = b.querySelector(".cm-boite"), liste = el("div", "villes-liste villes-une-colonne cm-liste");
    liste.hidden = true; liste.setAttribute("role", "listbox"); liste.id = "cm-" + Math.random().toString(36).slice(2, 8);
    boite.classList.add("villes-hote"); boite.appendChild(liste);
    saisie.setAttribute("role", "combobox"); saisie.setAttribute("aria-controls", liste.id); saisie.setAttribute("aria-expanded", "false"); saisie.setAttribute("aria-autocomplete", "list");
    var minuterie = null, demande = 0, boutons = [], panne = false;
    function choisie() { return !!(h("ville").value && h("departement").value); }
    function valider() {
      saisie.setCustomValidity(choisie() || (panne && saisie.value.trim().length > 1) ? "" : saisie.value.trim() ? "Choisissez votre ville dans la liste qui s'affiche." : "Indiquez votre ville.");
    }
    function montrerInfo() {
      var ok = choisie();
      b.classList.toggle("cm-ok", ok);
      info.textContent = ok ? "✓ " + h("ville").value + " · " + (NOMS_DEPS[h("departement").value] || "département") + " (" + h("departement").value + ")" : aideDepart;
      valider();
    }
    function prendre(c) {
      h("ville").value = c.nom; h("departement").value = c.codeDepartement; h("code_commune").value = c.code || "";
      saisie.value = c.nom; fermer(); montrerInfo();
      h("departement").dispatchEvent(new Event("change", { bubbles: true }));
    }
    function fermer() { liste.hidden = true; saisie.setAttribute("aria-expanded", "false"); }
    function afficher(titre, communes) {
      liste.textContent = "";
      liste.appendChild(el("p", "villes-titre", titre));
      boutons = communes.map(function (c) {
        var x = el("button", "villes-choix");
        x.type = "button"; x.setAttribute("role", "option");
        x.appendChild(el("b", null, c.nom));
        x.appendChild(el("span", null, (c.codesPostaux && c.codesPostaux[0] ? c.codesPostaux[0] + " · " : "") + (NOMS_DEPS[c.codeDepartement] || "") + " (" + c.codeDepartement + ")"));
        x.addEventListener("mousedown", function (e) { e.preventDefault(); });
        x.addEventListener("click", function () { prendre(c); saisie.focus(); });
        liste.appendChild(x);
        return x;
      });
      liste.hidden = false; saisie.setAttribute("aria-expanded", "true");
    }
    function chercher() {
      var q = saisie.value.trim(), n = ++demande;
      if (q.length < 2) return fermer();
      var url = GEO + "?" + (/^\d{5}$/.test(q) ? "codePostal=" + q : "nom=" + encodeURIComponent(q)) + "&fields=nom,code,codeDepartement,codesPostaux&boost=population&limit=15";
      fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (l) {
        if (n !== demande) return;
        panne = false;
        // la France métropolitaine et la Corse (les départements du site)
        l = l.filter(function (c) { return NOMS_DEPS[c.codeDepartement]; }).slice(0, 7);
        if (!l.length) afficher("Aucune commune ne correspond. Vérifiez l'orthographe, ou tapez le code postal.", []);
        else afficher("Choisissez votre commune", l);
      }).catch(function () {
        if (n !== demande) return;
        // service de l'État injoignable : on n'empêche pas l'inscription, on garde ce qui est tapé
        panne = true; fermer();
        info.textContent = "La liste des communes ne répond pas. Tapez votre ville, puis indiquez le département entre parenthèses : Créteil (94).";
        var m = saisie.value.match(/^(.+?)\s*\((\d[\dAB]|\d{3})\)\s*$/);
        if (m && NOMS_DEPS[m[2]]) { h("ville").value = m[1]; h("departement").value = m[2]; h("code_commune").value = ""; montrerInfo(); }
        valider();
      });
    }
    saisie.addEventListener("input", function () {
      h("ville").value = ""; h("departement").value = ""; h("code_commune").value = "";
      montrerInfo();
      clearTimeout(minuterie); minuterie = setTimeout(chercher, 220);
    });
    saisie.addEventListener("focus", function () { if (!choisie() && saisie.value.trim().length > 1) chercher(); });
    saisie.addEventListener("blur", function () { setTimeout(fermer, 150); });
    saisie.addEventListener("keydown", function (e) {
      if (e.key === "Escape") fermer();
      if (e.key === "ArrowDown" && !liste.hidden && boutons[0]) { e.preventDefault(); boutons[0].focus(); }
      if (e.key === "Enter" && !liste.hidden && boutons.length) { e.preventDefault(); boutons[0].click(); }
    });
    liste.addEventListener("keydown", function (e) {
      var i = boutons.indexOf(document.activeElement);
      if (e.key === "ArrowDown" && i < boutons.length - 1) { e.preventDefault(); boutons[i + 1].focus(); }
      if (e.key === "ArrowUp") { e.preventDefault(); if (i > 0) boutons[i - 1].focus(); else saisie.focus(); }
      if (e.key === "Escape") { fermer(); saisie.focus(); }
    });
    // les champs cachés ne reviennent pas à vide d'eux-mêmes avec reset()
    form.addEventListener("reset", function () { h("ville").value = ""; h("departement").value = ""; h("code_commune").value = ""; b.classList.remove("cm-ok"); info.textContent = aideDepart; });
    // après remplir() : la case montre la ville enregistrée
    b.majCommune = function () { saisie.value = h("ville").value; montrerInfo(); };
    montrerInfo();
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-commune]"), ChampCommune);

  function occupe(form, oui) {
    Array.prototype.forEach.call(form.querySelectorAll('[type="submit"]'), function (b) { b.disabled = oui; b.setAttribute("aria-busy", oui ? "true" : "false"); });
  }

  /* -- mots de passe : l'œil pour les afficher -- */
  Array.prototype.forEach.call(document.querySelectorAll("[data-oeil]"), function (b) {
    b.addEventListener("click", function () {
      var i = b.parentNode.querySelector("input"), voir = i.type === "password";
      i.type = voir ? "text" : "password";
      b.setAttribute("aria-pressed", voir ? "true" : "false");
      b.setAttribute("aria-label", voir ? "Cacher le mot de passe" : "Afficher le mot de passe");
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-vers]"), function (b) {
    b.addEventListener("click", function () {
      message("");
      montrer(b.dataset.vers);
      var email = ($("f-connexion").email.value || "").trim();
      var champ = $(b.dataset.vers).querySelector('input[type="email"]');
      if (champ && email && !champ.value) champ.value = email;
      if (champ) champ.focus();
    });
  });
  function adresseRetour(role) {
    var garder = new URLSearchParams();
    if (role) garder.set("role", role);
    ["role", "postuler", "postuler_sejour", "titre", "profil", "type"].forEach(function (k) { if (params.get(k) && !garder.get(k)) garder.set(k, params.get(k)); });
    return location.origin + location.pathname + (garder.toString() ? "?" + garder.toString() : "");
  }

  /* -- démarrage -- */
  async function demarrer() {
    var h = new URLSearchParams(location.hash.slice(1));
    if (h.get("error_description")) {
      message(/expired|invalid/i.test(h.get("error_description")) ? "Ce lien n'est plus valable (il sert une seule fois, pendant une heure). Demandez-en un nouveau."
                                                                    : "La connexion n'a pas abouti : " + h.get("error_description"), true);
      history.replaceState(null, "", location.pathname + location.search);
    }
    var r = await sb.auth.getSession();
    var session = r.data && r.data.session;
    if (!session) {
      if (params.get("inscription")) { montrer("v-inscription"); preparerInscription(); }
      else montrer("v-connexion");
      return;
    }
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    utilisateur = session.user;
    $("email-session").textContent = utilisateur.email;
    if (recuperation) { montrer("v-nouveau-mdp"); $("f-nouveau-mdp").mdp.focus(); return; }
    var rep = await Promise.all([
      sb.from("profils").select(CHAMPS_VUS + ",publie,resume_public,seize_ans,alertes").eq("id", utilisateur.id).maybeSingle(),
      sb.from("structures").select("*").eq("id", utilisateur.id).maybeSingle(),
      sb.from("comptes_organismes").select("id,nom").eq("id", utilisateur.id).maybeSingle(),
      sb.from("comptes_parents").select("id,nom").eq("id", utilisateur.id).maybeSingle()
    ]);
    organisme = rep[2] && rep[2].data; parent = rep[3] && rep[3].data;
    if (rep[0].error || rep[1].error) { montrer("v-session"); message(erreurLisible(rep[0].error || rep[1].error), true); return; }
    profil = rep[0].data; structure = rep[1].data;
    // l'administration : la base dit si ce compte en fait partie ; il passe d'un espace à l'autre
    var ad = await sb.rpc("est_admin");
    estAdmin = !!(ad && ad.data === true);
    if (estAdmin && params.get("compte") && params.get("compte") !== utilisateur.id) {
      espaceDe = params.get("compte");
      var autre = await Promise.all([
        sb.from("profils").select(CHAMPS_VUS + ",publie,resume_public,seize_ans,alertes").eq("id", espaceDe).maybeSingle(),
        sb.from("structures").select("*").eq("id", espaceDe).maybeSingle()
      ]);
      profil = autre[0].data; structure = autre[1].data;
      var ao = await sb.from("comptes_organismes").select("id,nom").eq("id", espaceDe).maybeSingle();
      organisme = ao.data;
      var ap = await sb.from("comptes_parents").select("id,nom").eq("id", espaceDe).maybeSingle();
      parent = ap.data;
    }
    // « Mon espace » n'ouvre pas de compte : un compte que Google vient de créer depuis la connexion est retiré,
    // et la personne passe par « Commencer » (où elle choisit animateur ou structure)
    var connexionSeule = false;
    try { connexionSeule = localStorage.getItem(CONNEXION_SEULE) === "1"; localStorage.removeItem(CONNEXION_SEULE); } catch (e) {}
    var toutNeuf = utilisateur.created_at && (Date.now() - new Date(utilisateur.created_at).getTime()) < 15 * 60 * 1000;
    if (connexionSeule && toutNeuf && !profil && !structure && !organisme && !parent && !estAdmin) {
      await sb.rpc("supprimer_mon_compte");
      try { localStorage.removeItem("fra-role"); } catch (e) {} await sb.auth.signOut();
      utilisateur = null; memoire(null);
      montrer("v-inscription"); preparerInscription();
      message("Vous n'avez pas encore de compte avec cette adresse. Créez-le ici : choisissez votre profil (animateur, structure, parent…), puis continuez avec Google.");
      return;
    }
    if (estAdmin) {
      // un compte administrateur ne se supprime pas depuis le site (la base le refuse aussi, v47)
      document.body.classList.add("est-admin");
      $("co-bascule").hidden = false;
      var voulu = params.get("role") || "admin";
      Array.prototype.forEach.call(document.querySelectorAll("[data-bascule]"), function (a) { if (a.dataset.bascule === voulu) a.setAttribute("aria-current", "page"); });
      if (voulu === "admin") return voirAdmin();
      // l'administration sans fiche à elle pour ce rôle : on ouvre l'espace d'un compte existant de ce type (le plus
      // récent), sans rien créer ; « &creer=1 » garde la création de sa propre fiche
      if (!espaceDe && !params.get("creer")) {
        var TABLES = { structure: ["structures", structure], candidat: ["profils", profil], organisme: ["comptes_organismes", organisme], parent: ["comptes_parents", parent] };
        var tb = TABLES[voulu];
        if (tb && !tb[1]) {
          var ex = await sb.from(tb[0]).select("id").neq("id", utilisateur.id).order("cree_le", { ascending: false }).limit(1);
          var id1 = ex && ex.data && ex.data[0] && ex.data[0].id;
          if (id1) { location.replace(location.pathname + "?role=" + voulu + "&compte=" + encodeURIComponent(id1) + (params.get("onglet") ? "&onglet=" + params.get("onglet") : "")); return; }
        }
      }
      // sans structure ni profil à soi : on choisit dans l'administration l'espace à ouvrir (ou on crée le sien avec &creer=1)
      if (voulu === "structure") return voirStructure();
      if (voulu === "candidat") return voirCandidat();
      if (voulu === "organisme") return voirOrganisme();
      if (voulu === "parent") return voirParent();
    }
    if (profil) return voirCandidat();
    if (structure) return voirStructure();
    if (organisme) return voirOrganisme();
    if (parent) return voirParent();
    var m = memoire() || {};
    var role = params.get("role") || (params.get("postuler") || params.get("postuler_sejour") ? "candidat" : m.role);
    if (role === "candidat") return voirCandidat();
    if (role === "structure") return voirStructure();
    if (role === "organisme") return voirOrganisme();
    if (role === "parent") return voirParent();
    montrer("v-choix", "v-session");
  }

  /* -- connexion -- */
  Array.prototype.forEach.call(document.querySelectorAll("[data-google]"), function (b) {
    b.addEventListener("click", async function () {
      if (roleChoisi) memoire({ role: roleChoisi, poste: posteChoisi });
      // depuis « Mon espace », Google ne sert qu'à se connecter : au retour, un compte tout neuf est refusé
      try { if (b.closest("#v-connexion")) localStorage.setItem(CONNEXION_SEULE, "1"); else localStorage.removeItem(CONNEXION_SEULE); } catch (e) {}
      b.disabled = true;
      var r = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: adresseRetour(roleChoisi) } });
      if (r.error) { b.disabled = false; message(erreurLisible(r.error), true); }
    });
  });
  $("f-connexion").addEventListener("submit", async function (e) {
    e.preventDefault();
    var form = this;
    occupe(form, true);
    var r = await sb.auth.signInWithPassword({ email: form.email.value.trim(), password: form.mdp.value });
    occupe(form, false);
    if (r.error) { message(erreurLisible(r.error), true); return; }
    message("");
    form.mdp.value = "";
    demarrer();
  });
  $("f-lien").addEventListener("submit", async function (e) {
    e.preventDefault();
    var form = this, email = form.email.value.trim();
    occupe(form, true);
    var r = await sb.auth.signInWithOtp({ email: email, options: { emailRedirectTo: adresseRetour(null), shouldCreateUser: false } });
    occupe(form, false);
    if (r.error) message(erreurLisible(r.error), true);
    else message("C'est envoyé. Ouvrez l'e-mail reçu à " + email + " et cliquez sur le lien (regardez aussi dans les indésirables).");
  });
  $("f-mdp-oublie").addEventListener("submit", async function (e) {
    e.preventDefault();
    var form = this, email = form.email.value.trim();
    occupe(form, true);
    var r = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    occupe(form, false);
    if (r.error) message(erreurLisible(r.error), true);
    else message("Si un compte existe à " + email + ", un lien pour choisir un nouveau mot de passe vient de partir (regardez aussi dans les indésirables).");
  });
  $("f-nouveau-mdp").addEventListener("submit", async function (e) {
    e.preventDefault();
    var form = this;
    occupe(form, true);
    var r = await sb.auth.updateUser({ password: form.mdp.value });
    occupe(form, false);
    if (r.error) { message(erreurLisible(r.error), true); return; }
    recuperation = false;
    form.mdp.value = "";
    message("Mot de passe enregistré.");
    demarrer();
  });
  sb.auth.onAuthStateChange(function (evenement) {
    if (evenement === "PASSWORD_RECOVERY") { recuperation = true; montrer("v-nouveau-mdp"); }
  });

  /* -- inscription en trois étapes : profil, compte, confirmation -- */
  var roleChoisi = null, posteChoisi = null;
  var TEXTES = {
    candidat: ["Votre profil en 3 étapes", "Votre profil", "Diplômes, dates, ce que vous cherchez, votre CV si vous voulez : un aperçu se met à jour pendant que vous écrivez.",
               "C'est en ligne", "Les structures vérifiées de votre secteur peuvent vous écrire, et vous postulez en un clic.",
               "Les structures de votre secteur vous trouvent."],
    structure: ["Votre fiche en 3 étapes", "Votre fiche", "Photos, projet, publics, activités : un aperçu de votre page se met à jour pendant que vous écrivez.",
                "La vérification", "Nous vérifions la structure (en général sous 2 jours ouvrés), puis vos offres et votre page sont en ligne.",
                "Les animateurs de votre secteur vous trouvent."],
    organisme: ["Votre espace en 3 étapes", "Votre fiche et vos départements", "Votre présentation, puis vos départements sur la carte de France, avec le prix de chacun.",
                "En avant", "Dès le paiement, vos sessions passent en premier dans vos départements, avec un bouton vers vos inscriptions.",
                "Les jeunes de vos départements vous choisissent."],
    parent: ["Votre espace parent en 2 minutes", "Votre espace", "Votre nom et vos enfants : vos demandes de place déjà envoyées avec cette adresse apparaissent tout de suite.",
             "Pendant le séjour", "L'équipe raconte les journées dans le carnet de séjour : vous recevez chaque nouvelle par e-mail.",
             "Les vacances de vos enfants, au même endroit."]
  };
  function etapeInscription(n) {
    [1, 2, 3].forEach(function (i) {
      $("ins-" + i).hidden = i !== n;
      var li = $("ea-" + i);
      if (i === n) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
      li.classList.toggle("fait", i < n);
    });
    if (n === 2 && roleChoisi) {
      var t = TEXTES[roleChoisi], b = document.querySelector('.profil-choix[aria-checked="true"] b');
      $("ins-choisi-nom").textContent = b ? b.textContent : "";
      $("ins-2-titre").textContent = t[0];
      $("ins-e2").textContent = t[1]; $("ins-e2-t").textContent = t[2];
      $("ins-e3").textContent = t[3]; $("ins-e3-t").textContent = t[4];
      $("auth-titre").textContent = t[5];
    } else $("auth-titre").textContent = "Votre espace dans l'animation.";
  }
  function choisir(b) {
    Array.prototype.forEach.call(document.querySelectorAll(".profil-choix"), function (x) { x.setAttribute("aria-checked", x === b ? "true" : "false"); });
    roleChoisi = b.dataset.role;
    posteChoisi = b.dataset.poste || null;
    $("ins-continuer").disabled = false;
  }
  Array.prototype.forEach.call(document.querySelectorAll(".profil-choix"), function (b) {
    b.addEventListener("click", function () { choisir(b); });
  });
  // arrivée depuis la page Structures (?role=structure) : le profil est déjà choisi
  function preparerInscription() {
    var role = params.get("role");
    var b = role && document.querySelector('.profil-choix[data-role="' + role + '"]');
    if (b) { choisir(b); etapeInscription(2); }
  }
  $("ins-continuer").addEventListener("click", function () { if (roleChoisi) { etapeInscription(2); $("f-inscription").email.focus(); } });
  $("ins-retour").addEventListener("click", function () { etapeInscription(1); });
  var emailInscrit = "";
  $("f-inscription").addEventListener("submit", async function (e) {
    e.preventDefault();
    var form = this;
    emailInscrit = form.email.value.trim();
    memoire({ role: roleChoisi, poste: posteChoisi });
    occupe(form, true);
    var r = await sb.auth.signUp({ email: emailInscrit, password: form.mdp.value, options: { emailRedirectTo: adresseRetour(roleChoisi) } });
    occupe(form, false);
    if (r.error) { message(erreurLisible(r.error), true); return; }
    message("");
    form.mdp.value = "";
    if (r.data && r.data.session) { demarrer(); return; }                 // la confirmation par e-mail est désactivée
    if (r.data && r.data.user && r.data.user.identities && !r.data.user.identities.length) {
      message("Un compte existe déjà avec cette adresse : connectez-vous (ou utilisez « Mot de passe oublié »).", true);
      montrer("v-connexion"); $("f-connexion").email.value = emailInscrit; return;
    }
    $("ins-envoye").textContent = "Nous avons envoyé un e-mail à " + emailInscrit + ". Cliquez sur le lien qu'il contient : votre espace s'ouvre, et vous remplissez votre " + (roleChoisi === "structure" ? "fiche" : roleChoisi === "parent" ? "espace" : "profil") + ".";
    etapeInscription(3);
  });
  $("ins-renvoyer").addEventListener("click", async function () {
    var r = await sb.auth.resend({ type: "signup", email: emailInscrit, options: { emailRedirectTo: adresseRetour(roleChoisi) } });
    message(r.error ? erreurLisible(r.error) : "C'est renvoyé.", !!r.error);
  });

  Array.prototype.forEach.call(document.querySelectorAll(".role"), function (b) {
    b.addEventListener("click", function () {
      message("");
      if (b.dataset.role === "candidat") voirCandidat(); else if (b.dataset.role === "organisme") voirOrganisme(); else if (b.dataset.role === "parent") voirParent(); else voirStructure();
    });
  });

  /* ====================================================================================
     L'assistant : une étape à la fois (création), ou des onglets (modification)
     ==================================================================================== */
  function Assistant(bloc, quandChange) {
    var form = bloc.querySelector("form"), etapes = Array.prototype.slice.call(form.querySelectorAll(".etape"));
    var n = 0, creation = true, plusLoin = 0;
    var nav = bloc.querySelector(".as-onglets");
    // à la création : le plan des étapes à gauche (comme les parcours d'inscription des sites pros)
    var plan = el("aside", "as-plan"), ol = el("ol", "as-plan-etapes"), conseil = el("div", "as-conseil");
    plan.setAttribute("aria-label", "Les étapes");
    plan.appendChild(el("p", "as-plan-sur", bloc.id === "bloc-profil" ? "Votre profil d'animateur" : "Votre fiche structure"));
    plan.appendChild(el("p", "as-plan-duree", etapes.length + " étapes · " + (bloc.querySelector(".as-duree") || {}).textContent.replace(/^Environ/, "environ")));
    plan.appendChild(ol);
    conseil.appendChild(el("b", null, "Le conseil"));
    conseil.appendChild(el("p"));
    plan.appendChild(conseil);
    var aide = el("p", "as-plan-aide");
    aide.appendChild(document.createTextNode("Une question ? "));
    var mel = el("a", null, "Écrivez-nous"); mel.href = "mailto:" + L.email_site; aide.appendChild(mel);
    plan.appendChild(aide);
    bloc.insertBefore(plan, bloc.firstChild);
    var points = etapes.map(function (f, i) {
      var li = el("li"), b = el("button");
      b.type = "button";
      b.appendChild(el("i", null, String(i + 1)));
      b.appendChild(el("span", null, f.dataset.titre));
      b.addEventListener("click", function () { if (i <= plusLoin) aller(i); });
      li.appendChild(b); ol.appendChild(li);
      return li;
    });
    etapes.forEach(function (f, i) {
      var b = el("button", null, f.dataset.titre);
      b.type = "button";
      b.addEventListener("click", function () { aller(i); });
      nav.appendChild(b);
    });
    function aller(i) {
      n = Math.max(0, Math.min(etapes.length - 1, i));
      etapes.forEach(function (f, k) { f.hidden = k !== n; });
      Array.prototype.forEach.call(nav.children, function (b, k) { if (k === n) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
      var actif = nav.children[n]; if (actif && !nav.hidden) nav.scrollTo({ left: Math.max(0, actif.offsetLeft - 40), behavior: "smooth" });  // l'onglet en cours reste visible
      bloc.querySelector(".as-n").textContent = creation ? "Étape " + (n + 1) + " sur " + etapes.length : (bloc.id === "bloc-profil" ? "Mon profil" : "Ma fiche");
      plusLoin = Math.max(plusLoin, n);
      // en modification : chaque partie dit si elle est remplie, et le plan compte les parties complètes
      if (!creation) {
        var pleines = etapes.filter(function (f, k) { return rempli(k); }).length;
        plan.children[0].textContent = bloc.id === "bloc-profil" ? "Votre profil" : "Votre fiche";
        plan.children[1].textContent = pleines + " partie" + (pleines > 1 ? "s" : "") + " sur " + etapes.length + " remplie" + (pleines > 1 ? "s" : "");
      }
      points.forEach(function (li, k) {
        li.dataset.facultatif = etapes[k].querySelector(".etape-facultatif") ? "1" : "";
        li.className = k === n ? "en-cours" + (!creation && rempli(k) ? " rempli" : "") : !creation ? (rempli(k) ? "fait" : "vide") : k <= plusLoin ? "fait" : "";
        li.firstChild.disabled = k > plusLoin;
        if (k === n) li.firstChild.setAttribute("aria-current", "step"); else li.firstChild.removeAttribute("aria-current");
      });
      conseil.hidden = !etapes[n].dataset.aide;
      conseil.lastChild.textContent = etapes[n].dataset.aide || "";
      bloc.querySelector(".as-titre").textContent = etapes[n].dataset.titre;
      bloc.querySelector(".as-barre span").style.width = ((n + 1) / etapes.length * 100) + "%";
      bloc.querySelector(".as-retour").hidden = n === 0;
      var derniere = n === etapes.length - 1;
      bloc.querySelector(".as-suivant").hidden = derniere;
      bloc.querySelector(".as-fin").hidden = !derniere;
      bloc.querySelector(".as-enregistrer").hidden = creation || derniere;
      if (quandChange) quandChange();
    }
    // une partie est « remplie » si au moins un de ses champs a une valeur (case cochée, texte, choix)
    function rempli(k) {
      return Array.prototype.some.call(etapes[k].querySelectorAll("input, select, textarea"), function (c) {
        if (c.type === "hidden" || c.type === "file" || c.type === "button" || c.type === "submit") return false;
        if (c.type === "checkbox" || c.type === "radio") return c.checked;
        return String(c.value || "").trim() !== "";
      });
    }
    // les champs de l'étape sont-ils bons ? (le navigateur montre le premier problème)
    function valide(i) {
      var champs = etapes[i].querySelectorAll("input, select, textarea");
      for (var k = 0; k < champs.length; k++) {
        if (!champs[k].checkValidity()) { champs[k].reportValidity(); return false; }
      }
      return true;
    }
    bloc.querySelector(".as-suivant").addEventListener("click", function () {
      if (!valide(n)) return;
      aller(n + 1);
      if (creation) window.scrollTo({ top: 0, behavior: "smooth" }); else bloc.scrollIntoView({ block: "start", behavior: "smooth" });
    });
    bloc.querySelector(".as-retour").addEventListener("click", function () { aller(n - 1); });
    // à l'envoi : tout doit être bon, on montre l'étape du premier problème
    form.addEventListener("submit", function (e) {
      for (var i = 0; i < etapes.length; i++) {
        var champs = etapes[i].querySelectorAll("input, select, textarea");
        for (var k = 0; k < champs.length; k++) {
          if (!champs[k].checkValidity()) { e.preventDefault(); e.stopImmediatePropagation(); aller(i); champs[k].reportValidity(); return; }
        }
      }
    }, true);
    function majPlan() { if (!creation) points.forEach(function (li, k) { if (k !== n) li.className = rempli(k) ? "fait" : "vide"; else li.classList.toggle("rempli", rempli(k)); }); }
    form.addEventListener("input", function () { majPlan(); if (quandChange) quandChange(); });
    form.addEventListener("change", function () { majPlan(); if (quandChange) quandChange(); });
    return {
      ouvrir: function (enCreation) {
        creation = enCreation; plusLoin = creation ? 0 : etapes.length - 1; nav.hidden = creation; bloc.querySelector(".as-duree").hidden = !creation;
        plan.hidden = false;  // en modification aussi : le plan des parties, à gauche (les onglets restent pour le mobile)
        if (creation) { plan.children[0].textContent = bloc.id === "bloc-profil" ? "Votre profil d'animateur" : "Votre fiche structure"; plan.children[1].textContent = etapes.length + " étapes · " + (bloc.querySelector(".as-duree") || {}).textContent.replace(/^Environ/, "environ"); }
        bloc.classList.toggle("as-parcours", creation);
        aller(0);
        majParcours();
      }
    };
  }

  /* -- dépôt de fichiers par glisser-déposer -- */
  Array.prototype.forEach.call(document.querySelectorAll(".depot"), function (d) {
    ["dragenter", "dragover"].forEach(function (t) { d.addEventListener(t, function () { d.classList.add("survol"); }); });
    ["dragleave", "drop"].forEach(function (t) { d.addEventListener(t, function () { d.classList.remove("survol"); }); });
  });
  // une image réduite (1600 px au plus) et réencodée en JPEG : plus légère, et sans les données de lieu de l'appareil photo
  function reduireImage(fichier, cote) {
    return new Promise(function (ok, ko) {
      if (!/^image\/(jpeg|png|webp)$/.test(fichier.type)) { ko(new Error("mime type")); return; }
      var img = new Image(), url = URL.createObjectURL(fichier);
      img.onload = function () {
        var k = Math.min(1, cote / Math.max(img.width, img.height));
        var c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        var ctx = c.getContext("2d");
        ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? ok(b) : ko(new Error("image")); }, "image/jpeg", 0.84);
      };
      img.onerror = function () { URL.revokeObjectURL(url); ko(new Error("Cette image ne peut pas être lue.")); };
      img.src = url;
    });
  }
  function nomAuHasard(prefixe) { return prefixe + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + ".jpg"; }

  /* ====================================================================================
     Candidat (animateur, directeur)
     ==================================================================================== */
  var CHAMPS_PROFIL = ["prenom", "annee_naissance", "email_contact", "departement", "ville", "code_commune", "poste_recherche", "dispo_debut", "dispo_fin", "disponibilites",
                       "diplomes", "recherche", "experiences", "activites", "permis_b", "personnes_agees", "mobilite", "presentation", "publie", "resume_public", "seize_ans", "alertes"];
  var assistantProfil = Assistant($("bloc-profil"), apercuProfil);
  var cvAEnvoyer = null;
  // l'espace des organismes de formation : tout est dans statique/js/organisme.js
  async function voirOrganisme() {
    montrer("v-organisme", "v-session");
    memoire({ role: "organisme" });
    $("chapo-compte").textContent = "Votre espace organisme de formation.";
    for (var i = 0; i < 100 && !window.FRA_ORGANISME; i++) await new Promise(function (r) { setTimeout(r, 30); });
    window.FRA_ORGANISME.apres = function (c) { organisme = c; majApp(["v-organisme"]); try { majEntete("v-organisme"); } catch (err) {} };
    var c = await window.FRA_ORGANISME.ouvrir({ id: idEspace(), email: utilisateur.email });
    organisme = c;
    ongletDepart("v-organisme", c ? "tableau" : "fiche", !c);
  }
  // l'espace parent : tout est dans statique/js/parent.js
  async function voirParent() {
    montrer("v-parent", "v-session");
    memoire({ role: "parent" });
    try { if (!espaceDe) localStorage.setItem("fra-role", "parent"); } catch (e) {}
    $("chapo-compte").textContent = "Votre espace parent.";
    for (var i = 0; i < 100 && !window.FRA_PARENT; i++) await new Promise(function (r) { setTimeout(r, 30); });
    window.FRA_PARENT.apres = function (c) { parent = c; majApp(["v-parent"]); try { majEntete("v-parent"); } catch (err) {} };
    var c = await window.FRA_PARENT.ouvrir({ id: idEspace(), email: utilisateur.email });
    parent = c;
    ongletDepart("v-parent", c ? "tableau" : "enfants", !c);
  }
  function voirCandidat() {
    montrer("v-candidat", "v-session");
    try { if (!espaceDe) localStorage.setItem("fra-role", "candidat"); } catch (e) {}
    var nouveau = !profil, m = memoire() || {};
    $("chapo-compte").textContent = nouveau ? "Votre profil en quelques minutes. C'est gratuit, et ça le restera." : "Votre espace : vos candidatures, les offres pour vous et votre profil.";
    var depart = profil || { email_contact: utilisateur.email, publie: true, resume_public: true, prenom: (utilisateur.user_metadata && (utilisateur.user_metadata.given_name || "")) || "" };
    if (nouveau && m.poste === "directeur") { depart.recherche = ["direction"]; depart.poste_recherche = "Direction de séjour ou d'accueil"; }
    $("f-profil").reset();
    remplir($("f-profil"), depart);
    remplirQualifs(depart.qualifications);
    cvAEnvoyer = null;
    montrerCv();
    montrerMobilite();
    var apercu = false;
    assistantProfil.ouvrir(nouveau && !apercu);
    ongletDepart("v-candidat", nouveau ? "profil" : "tableau", nouveau);
    if (apercu) message("Aperçu administrateur : tous les onglets sont ouverts. Vous n'avez pas de profil d'animateur ; pour voir celui de quelqu'un, ouvrez son espace depuis l'admin (Animateurs, « Ouvrir son espace »).");
    $("bloc-mes-candidatures").hidden = $("bloc-offres-pour-toi").hidden = nouveau;
    $("tuiles-candidat").hidden = nouveau;
    if (nouveau) {
      if (params.get("postuler") || params.get("postuler_sejour")) message("Créez d'abord votre profil : vous pourrez postuler juste après.");
      // une demande déjà envoyée sans profil : on la montre, pour la suivre ou la retirer
      mesDemandes().then(function (d) { $("bloc-mes-demandes").hidden = !d.length; });
      return;
    }
    tableauCandidat();
    mesDemandes();
    if (params.get("postuler")) ouvrirPostuler(params.get("postuler"));
    if (params.get("postuler_sejour")) ouvrirPostulerSejour(params.get("postuler_sejour"), params.get("titre") || "");
    mesPostulationsSejour();
  }
  // postuler pour encadrer un séjour ou un accueil (depuis le bouton de la fiche, visible des seuls animateurs)
  function ouvrirPostulerSejour(id, titre) {
    var k = el("div", "carte-compte pj-sejour");
    k.appendChild(el("h2", null, "Encadrer « " + titre.slice(0, 80) + " »"));
    k.appendChild(el("p", "petit", "La structure reçoit votre candidature avec votre profil (et votre CV si vous l'avez ajouté), et vous répond directement."));
    var f = el("form", "formulaire"), lp = el("label", "champ"); lp.appendChild(el("span", null, "Vous postulez comme"));
    var sel = el("select"); [["animateur", "Animateur ou animatrice"], ["animateur-stagiaire", "Stagiaire BAFA"], ["directeur", "Directeur ou directrice"], ["directeur-adjoint", "Directeur adjoint"],
      ["assistant-sanitaire", "Assistant sanitaire"], ["surveillant-baignade", "Surveillant de baignade"], ["autre", "Autre"]].forEach(function (x) { var o = el("option", null, x[1]); o.value = x[0]; sel.appendChild(o); });
    lp.appendChild(sel); f.appendChild(lp);
    var lm = el("label", "champ"); lm.appendChild(el("span", null, "Un mot pour la structure (facultatif)")); var ta = el("textarea"); ta.rows = 4; ta.maxLength = 1000; lm.appendChild(ta); f.appendChild(lm);
    var b = el("button", "bouton-r", "Envoyer ma candidature"); b.type = "submit"; f.appendChild(b);
    f.addEventListener("submit", async function (e) {
      e.preventDefault(); b.disabled = true;
      var r = await sb.rpc("postuler_sejour", { sid: parseInt(id, 10), poste: sel.value, message: ta.value });
      b.disabled = false;
      if (r.error) { message(erreurLisible(r.error), true); return; }
      fermerFiche(); message("Candidature envoyée ! La structure la reçoit tout de suite par e-mail, avec votre profil."); mesPostulationsSejour();
    });
    k.appendChild(f); ouvrirFiche(k);
  }
  async function mesPostulationsSejour() {
    var r = await sb.rpc("mes_postulations_sejour"), l = (r && r.data) || [], bloc = $("bloc-mes-candidatures");
    var ancien = $("pj-sejours"); if (ancien) ancien.remove();
    if (!bloc) return;
    if (!l.length) { var t = el("p", "rs-pour-vous pj-sejours"); t.id = "pj-sejours"; t.appendChild(el("b", null, "Encadrer un séjour ou un accueil : ")); t.appendChild(document.createTextNode("sur chaque fiche de « Inscrire mon enfant », le bouton « Postuler pour encadrer » envoie votre profil à la structure. "));
      var a0 = el("a", null, "Voir les séjours et accueils →"); a0.href = "/enfants/"; t.appendChild(a0); bloc.appendChild(t); return; }
    var d = el("div", "pj-sejours"); d.id = "pj-sejours"; d.appendChild(el("h3", null, "Mes candidatures aux séjours et accueils"));
    var ul = el("ul", "pj-liste");
    l.forEach(function (x) { var li = el("li"); var a = el("a", null, x.sejour); a.href = x.url; a.target = "_blank"; a.rel = "noopener"; li.appendChild(a);
      li.appendChild(el("small", null, " · " + x.structure + " · " + ({ envoyee: "envoyée", vue: "vue", retenue: "retenue 🎉", "non-retenue": "non retenue" }[x.statut] || x.statut) + " · " + dateFr(String(x.cree_le).slice(0, 10)))); ul.appendChild(li); });
    d.appendChild(ul); bloc.appendChild(d);
  }
  // « Je peux aussi travailler… » : les départements de la région du candidat (et ceux déjà cochés)
  function montrerMobilite() {
    var f = $("f-profil"), i = L.deps.indexOf(f.departement.value), region = i < 0 ? null : L.regions_deps[i];
    Array.prototype.forEach.call(document.querySelectorAll("#cases-mobilite label"), function (l) {
      var c = l.querySelector("input");
      l.hidden = !(l.dataset.region === "toutes" || l.dataset.region === region || c.checked) || c.value === f.departement.value;
    });
  }
  $("f-profil").departement.addEventListener("change", montrerMobilite);
  Array.prototype.forEach.call(document.querySelectorAll(".puces-idees"), function (p) {
    var champ = $("f-profil").elements[p.dataset.remplir];
    Array.prototype.forEach.call(p.querySelectorAll(".puce-idee"), function (b) {
      b.addEventListener("click", function () { champ.value = b.textContent; champ.dispatchEvent(new Event("input", { bubbles: true })); });
    });
  });
  // les qualifications : une case par qualification, et sa date de fin (mois) facultative
  function lireQualifs() {
    return Array.prototype.filter.call(document.querySelectorAll("[data-qualif]"), function (c) { return c.checked; }).map(function (c) {
      var fin = document.querySelector('[data-qualif-fin="' + c.dataset.qualif + '"]').value;
      return fin ? { q: c.dataset.qualif, fin: fin } : { q: c.dataset.qualif };
    });
  }
  function remplirQualifs(liste) {
    var parQ = {};
    (liste || []).forEach(function (x) { parQ[x.q] = x; });
    Array.prototype.forEach.call(document.querySelectorAll("[data-qualif]"), function (c) {
      var x = parQ[c.dataset.qualif];
      c.checked = !!x;
      var f = document.querySelector('[data-qualif-fin="' + c.dataset.qualif + '"]');
      f.value = x && x.fin ? x.fin : "";
      c.closest(".qualif").classList.toggle("on", !!x);
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-qualif]"), function (c) {
    c.addEventListener("change", function () { c.closest(".qualif").classList.toggle("on", c.checked); });
  });
  function age(annee) { return annee ? new Date().getFullYear() - annee : null; }
  function lireProfil() {
    var d = lire($("f-profil"), CHAMPS_PROFIL);
    d.annee_naissance = d.annee_naissance ? parseInt(d.annee_naissance, 10) : null;
    d.qualifications = lireQualifs();
    d.activites = (d.activites || "").split(",").map(function (x) { return x.trim().slice(0, 30); }).filter(Boolean).slice(0, 10);
    return d;
  }
  // l'aperçu de la carte, et le profil complet à X %
  function apercuProfil() {
    var d = lireProfil(), b = $("bloc-profil");
    function ap(nom) { return b.querySelector('[data-ap="' + nom + '"]'); }
    ap("initiale").textContent = (d.prenom || "?").charAt(0).toUpperCase();
    ap("nom").textContent = d.prenom || "Votre prénom";
    ap("lieu").textContent = [(d.ville ? d.ville + " " : "") + (d.departement ? "(" + d.departement + ")" : ""), d.annee_naissance ? age(d.annee_naissance) + " ans" : "", d.poste_recherche].filter(Boolean).join(" · ") || "Votre ville";
    var det = (d.diplomes || []).map(function (x) { return libelle("diplomes", x); });
    if (d.dispo_debut) det.push("disponible dès le " + dateFr(d.dispo_debut, false));
    ap("detail").textContent = det.join(" · ") || "Vos diplômes";
    ap("badge").textContent = d.publie === false ? "Profil caché" : (cvAEnvoyer || (profil && profil.cv_nom) ? "CV joint" : "Disponible");
    ap("note").textContent = d.publie === false ? "Les structures ne le voient pas" : "Vu par les structures vérifiées";
    var points = [d.prenom, d.departement, (d.diplomes || []).length, (d.recherche || []).length, d.poste_recherche, d.dispo_debut, d.disponibilites,
                  (d.experiences || []).length, (d.activites || []).length, (d.mobilite || []).length, d.presentation && d.presentation.length > 40,
                  cvAEnvoyer || (profil && profil.cv_nom), d.email_contact];
    var p = Math.round(points.filter(Boolean).length / points.length * 100);
    ap("pourcent").textContent = p + " %";
    ap("jauge").style.width = p + "%";
  }
  $("bloc-profil").querySelector(".as-voir-fiche").addEventListener("click", function () {
    var d = lireProfil();
    d.cv_nom = cvAEnvoyer ? cvAEnvoyer.name : (profil && profil.cv_nom);
    d.maj_le = profil ? profil.maj_le : new Date().toISOString();
    ouvrirFiche(ficheProfil(d, { apercu: true }));
  });

  // le CV : un PDF de 2 Mo au plus, dans le dossier du candidat (lisible par lui et par les structures vérifiées)
  function montrerCv() {
    var nom = cvAEnvoyer ? cvAEnvoyer.name + " (envoyé à l'enregistrement)" : (profil && profil.cv_nom);
    $("cv-actuel").hidden = !nom;
    $("cv-nom").textContent = nom || "";
    $("cv-voir").hidden = !!cvAEnvoyer || !nom;
  }
  $("f-profil").cv_fichier.addEventListener("change", function () {
    var f = this.files[0];
    this.value = "";
    if (!f) return;
    if (f.type !== "application/pdf") { message("Le CV doit être un fichier PDF.", true); return; }
    if (f.size > 2 * 1024 * 1024) { message("Le CV fait plus de 2 Mo : enregistrez-le en PDF plus léger (« Réduire la taille du fichier »).", true); return; }
    message("");
    cvAEnvoyer = f;
    montrerCv(); apercuProfil();
  });
  // « Partir de mon CV » : le PDF est lu ici (cv-lecture.js, pdf.js), et seuls les champs encore vides sont remplis
  $("cv-auto-f").addEventListener("change", async function () {
    var f = this.files[0], res = $("cv-auto-res"), F = $("f-profil"); this.value = "";
    if (!f) return;
    function dire(html, classe) { res.hidden = false; res.className = "cv-auto-res " + (classe || ""); res.textContent = ""; html.forEach(function (x) { res.appendChild(x); }); }
    if (f.type !== "application/pdf") return dire([el("p", null, "Le CV doit être un fichier PDF. Depuis Word ou Google Docs : « Enregistrer sous » ou « Télécharger », format PDF.")], "cv-auto-ko");
    if (f.size > 10 * 1024 * 1024) return dire([el("p", null, "Ce PDF est trop lourd (plus de 10 Mo).")], "cv-auto-ko");
    dire([el("p", null, "Lecture de votre CV…")]);
    var texte = "";
    try { texte = await window.FRA_CV.lire(f, L.pdfjs); } catch (e) { texte = ""; }
    if (texte.replace(/\s/g, "").length < 60) return dire([el("p", null, "Nous n'arrivons pas à lire le texte de ce PDF (un CV scanné ou en image, sans doute). Remplissez le profil à la main : c'est rapide, et vous pourrez joindre ce CV à l'étape « Présentation et CV ».")], "cv-auto-ko");
    var r = window.FRA_CV.analyser(texte), c = r.champs, faits = [];
    function vide(n) { var x = F.elements[n]; return x && !String(x.value || "").trim(); }
    ["prenom", "email_contact", "poste_recherche", "activites", "presentation"].forEach(function (n) {
      if (c[n] && vide(n)) { F.elements[n].value = c[n]; faits.push(n); }
    });
    if (c.annee_naissance && vide("annee_naissance") && F.annee_naissance.querySelector('option[value="' + c.annee_naissance + '"]')) { F.annee_naissance.value = String(c.annee_naissance); faits.push("annee_naissance"); }
    ["diplomes", "experiences", "recherche"].forEach(function (n) {
      (c[n] || []).forEach(function (v) { var x = F.querySelector('input[name="' + n + '"][value="' + v + '"]'); if (x && !x.checked) { x.checked = true; faits.push(n); } });
    });
    ["permis_b", "personnes_agees"].forEach(function (n) { if (c[n] && !F.elements[n].checked) { F.elements[n].checked = true; faits.push(n); } });
    (c.qualifications || []).forEach(function (q) { var x = document.querySelector('[data-qualif="' + q.q + '"]'); if (x && !x.checked) { x.checked = true; x.closest(".qualif").classList.add("on"); faits.push("qualifications"); } });
    var joint = false;
    if (!cvAEnvoyer && !(profil && profil.cv_nom) && f.size <= 2 * 1024 * 1024) { cvAEnvoyer = f; joint = true; montrerCv(); }
    F.dispatchEvent(new Event("input", { bubbles: true })); apercuProfil();
    var vus = faits.filter(function (x, i) { return faits.indexOf(x) === i; });
    if (!vus.length) return dire([el("p", null, "Votre CV est lu, mais nous n'y avons rien trouvé de plus que ce qui est déjà rempli." + (joint ? " Il est joint à votre profil." : ""))]);
    // un récapitulatif par étape, avec ce qui a été trouvé (les mêmes numéros que le plan à gauche)
    function coches(n) { return Array.prototype.map.call(F.querySelectorAll('input[name="' + n + '"]:checked'), function (x) { var l = x.closest("label"); return l ? (l.querySelector("b") || l).textContent.trim() : x.value; }); }
    function uniq(l) { var vu = {}; return l.filter(function (x) { var k = String(x).toLowerCase().trim(); if (!k || vu[k]) return false; vu[k] = 1; return true; }); }
    function court(t, n) { t = String(t || "").trim(); return t.length > n ? t.slice(0, n - 1).replace(/[\s,;·]+\S*$/, "") + "…" : t; }
    var a = function (n) { return vus.indexOf(n) >= 0; }, lignes = [];
    var l1 = []; if (a("prenom")) l1.push(F.prenom.value); if (a("annee_naissance")) l1.push("né·e en " + F.annee_naissance.value); if (a("email_contact")) l1.push(F.email_contact.value);
    if (l1.length) lignes.push([1, "Vous", l1.join(" · ")]);
    var l2 = []; if (a("diplomes")) l2 = l2.concat(coches("diplomes"));
    if (a("qualifications")) Array.prototype.forEach.call(document.querySelectorAll("[data-qualif]:checked"), function (x) { l2.push(x.closest("label").textContent.trim()); });
    if (a("permis_b")) l2.push("permis B"); if (a("personnes_agees")) l2.push("ouvert·e aux personnes âgées");
    if (l2.length) lignes.push([2, "Diplômes", uniq(l2).join(", ")]);
    var l3 = []; if (a("poste_recherche")) l3.push(F.poste_recherche.value); if (a("recherche")) l3 = l3.concat(coches("recherche"));
    if (l3.length) lignes.push([3, "Ce que vous cherchez", court(uniq(l3).join(" · "), 110)]);
    var l5 = []; if (a("experiences")) l5 = l5.concat(coches("experiences")); if (a("activites")) l5.push(F.activites.value);
    if (l5.length) lignes.push([5, "Expérience", court(uniq(l5).join(" · "), 110)]);
    var l7 = []; if (a("presentation")) l7.push("un premier texte, à relire"); if (joint) l7.push("CV joint");
    if (l7.length) lignes.push([7, "Présentation et CV", l7.join(" · ")]);
    var tete = el("div", "cv-auto-tete");
    tete.appendChild(el("b", null, "Votre CV est lu"));
    tete.appendChild(el("span", null, lignes.length + (lignes.length > 1 ? " étapes pré-remplies : il ne reste qu'à vérifier." : " étape pré-remplie : il ne reste qu'à vérifier.")));
    var dl = el("dl", "cv-auto-l");
    lignes.forEach(function (x) { var d = el("div"); var t = el("dt"); t.appendChild(el("i", null, String(x[0]))); t.appendChild(document.createTextNode(x[1])); d.appendChild(t); d.appendChild(el("dd", null, x[2])); dl.appendChild(d); });
    $("cv-auto").classList.add("lu"); $("cv-auto-b").lastChild.textContent = "Un autre CV";
    dire([tete, dl, el("p", "cv-auto-petit", "À compléter vous-même : votre ville (ci-dessous) et vos dates (étape 4).")], "cv-auto-ok");
  });
  $("cv-voir").addEventListener("click", function () { ouvrirCv(idEspace()); });
  $("cv-retirer").addEventListener("click", async function () {
    if (cvAEnvoyer) { cvAEnvoyer = null; montrerCv(); apercuProfil(); return; }
    if (!confirm("Retirer votre CV ? Les structures ne le verront plus.")) return;
    var r = await sb.storage.from("cv").remove([utilisateur.id + "/cv.pdf"]);
    var u = r.error ? r : await sb.from("profils").update({ cv_nom: null }).eq("id", idEspace()).select(CHAMPS_VUS + ",publie,resume_public,seize_ans,alertes").single();
    if (u.error) { message(erreurLisible(u.error), true); return; }
    profil = u.data;
    message("CV retiré.");
    montrerCv(); apercuProfil();
  });
  async function ouvrirCv(id) {
    var fen = window.open("", "_blank");
    var r = await sb.storage.from("cv").createSignedUrl(id + "/cv.pdf", 120);
    if (r.error || !r.data) { if (fen) fen.close(); message("Le CV ne peut pas être ouvert : " + erreurLisible(r.error || "introuvable"), true); return; }
    if (fen) fen.location = r.data.signedUrl; else location.href = r.data.signedUrl;
  }

  $("f-profil").addEventListener("submit", async function (e) {
    e.preventDefault();
    var form = this, d = lireProfil();
    if (d.dispo_fin && d.dispo_debut && d.dispo_fin < d.dispo_debut) { message("La fin de vos disponibilités est avant le début.", true); return; }
    occupe(form, true);
    var r = profil
      ? await sb.from("profils").update(d).eq("id", idEspace()).select(CHAMPS_VUS + ",publie,resume_public,seize_ans,alertes").single()
      : await sb.from("profils").insert(Object.assign({ provenance: provenance() }, d)).select(CHAMPS_VUS + ",publie,resume_public,seize_ans,alertes").single();
    if (!r.error && cvAEnvoyer) {
      var u = await sb.storage.from("cv").upload(utilisateur.id + "/cv.pdf", cvAEnvoyer, { upsert: true, contentType: "application/pdf", cacheControl: "60" });
      if (u.error) { occupe(form, false); profil = r.data; message("Profil enregistré, mais le CV n'est pas parti : " + erreurLisible(u.error), true); voirCandidat(); return; }
      r = await sb.from("profils").update({ cv_nom: cvAEnvoyer.name.slice(0, 120) }).eq("id", idEspace()).select(CHAMPS_VUS + ",publie,resume_public,seize_ans,alertes").single();
    }
    occupe(form, false);
    if (r.error) { message(erreurLisible(r.error), true); return; }
    var nouveau = !profil;
    profil = r.data;
    memoire(null);
    message(nouveau ? "Votre profil est créé. Nous le relisons (en général sous 2 jours ouvrés), puis il apparaît dans l'annuaire : les structures de votre secteur pourront vous écrire. Vous pouvez déjà postuler aux offres."
                    : (profil.publie ? "Profil enregistré." : "Profil enregistré. Il est caché : les structures ne le voient plus (sauf celles à qui vous avez postulé)."));
    voirCandidat();
  });

  /* ====================================================================================
     Structure
     ==================================================================================== */
  var CHAMPS_STRUCTURE = ["nom", "type", "statut", "accueils", "age_min", "age_max", "code_commune", "ville", "departement", "email_contact", "site", "identifiant", "presentation",
                          "page_publique", "slug", "accroche", "couleur", "publics", "activites", "lieux", "projet", "avantages",
                          "journee_jour", "accueil_prenom", "accueil_role", "accueil_phrase", "nb_animateurs", "nb_stagiaires", "capacite"];
  var assistantStructure = Assistant($("bloc-structure"), apercuStructure);
  var photos = [], logo = null, aSupprimer = [];
  function enSlug(t) {
    return (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  }
  function urlPhoto(chemin) { return L.photos + chemin; }
  function voirStructure() {
    montrer("v-structure", "v-session");
    try { if (!espaceDe) localStorage.setItem("fra-role", "structure"); } catch (e) {}
    var f = $("f-structure"), nouveau = !structure;
    f.reset();
    var voulu = ["periscolaire", "extrascolaire", "sejours"].indexOf(params.get("type")) >= 0 ? [params.get("type")] : [];
    remplir(f, structure ? Object.assign({}, structure, accueilsDe(structure)) : { email_contact: utilisateur.email, page_publique: true, couleur: "rouge", accueils: voulu });
    controlerStructure();
    if (!structure || !structure.couleur) remplir(f, { couleur: "rouge" });
    photos = (structure && structure.photos || []).slice();
    logo = structure && structure.logo || null;
    photoAccueil = structure && structure.accueil_photo || null;
    montrerJournee(structure && structure.journee);
    montrerPhotoAccueil();
    aSupprimer = [];
    montrerPhotos();
    var voir = $("voir-ma-page");
    voir.hidden = !(pageEnLigne(structure) && structure.slug && structure.page_publique);
    if (!voir.hidden) voir.href = L.lien_structures + structure.slug + "/";
    $("accord-structure").hidden = !nouveau;
    f.accord.required = nouveau;
    // l'administration sans fiche à elle : l'espace complet, ouvert, sans le parcours d'inscription
    var apercu = false;
    assistantStructure.ouvrir(nouveau && !apercu);
    // sans abonnement : « Qui vous accueille » se remplit, mais ne paraît sur la page qu'avec l'abonnement (cadenas)
    var gratuit = !nouveau && !paye(structure) && !adminOuvert();
    $("qa-verrou").hidden = !gratuit;
    Array.prototype.forEach.call(document.querySelectorAll("#bloc-structure .as-plan-etapes li"), function (li) { li.dataset.verrou = gratuit && /Qui vous accueille/.test(li.textContent) ? "1" : ""; });
    // gratuit : le tableau de bord, la page, les offres (une en ligne à la fois) ; avec l'abonnement : les candidats,
    // les demandes de l'annuaire inversé et la boîte à outils. Sans fiche : seulement « Ma page ».
    var ferme = !paye(structure) && !adminOuvert();
    Array.prototype.forEach.call(document.querySelectorAll("#v-structure .co-nav [data-onglet-vers]"), function (b) {
      var verrou = !adminOuvert() && nouveau && ["page", "guide"].indexOf(b.dataset.ongletVers) < 0;
      b.classList.toggle("co-ferme", verrou);
      b.classList.toggle("co-premium", !nouveau && ferme && ["demandes", "profils", "outils"].indexOf(b.dataset.ongletVers) >= 0);
      b.setAttribute("aria-disabled", verrou ? "true" : "false");
      b.title = verrou ? (nouveau ? "Enregistrez d'abord votre page" : "Avec l'abonnement") : "";
    });
    ongletDepart("v-structure", apercu ? "candidats" : nouveau ? "page" : "tableau", nouveau);
    if (!nouveau && window.FRA_SEJOURS && utilisateur) window.FRA_SEJOURS.ouvrir({ id: espaceDe || structure.id }).then(function () { majVide("v-structure"); });
    var st = $("statut-structure");
    st.hidden = false;
    st.className = "statut";
    $("chapo-compte").textContent = nouveau ? "Présentez votre structure, étape par étape. Après notre vérification, votre page et une offre sont en ligne gratuitement." : "Votre espace structure.";
    if (apercu) {
      st.textContent = "Aperçu administrateur : tous les onglets sont ouverts. « Candidats » montre tous les profils, « Boîte à outils » les guides et les outils. Pour voir les vraies offres et les vrais chiffres d'une structure, ouvrez son espace depuis l'admin (Structures, « Ouvrir son espace »).";
      st.className = "statut statut-attente";
    }
    else if (nouveau) st.hidden = true;
    else if (!structure.verifiee) {
      st.textContent = "Votre fiche est enregistrée. Nous vérifions la structure (en général sous 2 jours ouvrés) : ensuite votre page et une offre sont en ligne, gratuitement. Préparez déjà votre offre.";
      st.className = "statut statut-attente";
    } else if (!paye(structure)) {
      st.textContent = "Votre page est en ligne, gratuitement, avec une offre à la fois. L'abonnement ajoute les demandes des animateurs de votre secteur, leurs profils complets et les offres illimitées.";
      st.className = "statut statut-ok";
    } else {
      st.textContent = "Structure en ligne : votre page et vos offres sont visibles par tous, et vous voyez les profils des candidats.";
      st.className = "statut statut-ok";
    }
    if (st.classList.contains("statut-ok")) st.dataset.onglet = "aucun"; else { delete st.dataset.onglet; st.classList.remove("hors-onglet"); }
    montrerOnglet("v-structure", ongletActuel["v-structure"]);
    $("bloc-offres").hidden = nouveau;
    $("offres-gratuit").hidden = nouveau || paye(structure) || adminOuvert();
    $("bloc-centres").hidden = nouveau;
    $("bloc-candidats").hidden = !(actif(structure) || adminOuvert());
    $("bloc-candidats-verrou").hidden = nouveau || actif(structure) || adminOuvert();
    $("bloc-demandes-verrou").hidden = nouveau || actif(structure) || adminOuvert();
    if (!nouveau && !actif(structure) && !adminOuvert()) sb.rpc("demandes_du_secteur").then(function (r) {
      var n = (r && !r.error && r.data) || 0;
      $("demandes-verrou-n").textContent = n ? n + (n > 1 ? " animateurs" : " animateur") : "Des animateurs";
      $("demandes-verrou-t").textContent = n ? (n > 1 ? " cherchent" : " cherche") + " un poste près de chez vous" : " cherchent un poste près de chez vous";
    });
    $("tuiles-structure").hidden = nouveau;
    if (structure) chargerCentres().then(montrerAbonnement);
    else $("bloc-abonnement").hidden = true;
    if (structure) chargerOffres().then(tableauStructure).then(function () { tableauDeBord(); });
    $("bloc-tableau").hidden = nouveau;
    // les conseils : pour les structures abonnées ; un conseil de la semaine en tête, 4 visibles, les autres au clic
    var outils = adminOuvert() || (!nouveau && paye(structure));
    $("bloc-conseils").hidden = !outils;
    $("bloc-conseils-verrou").hidden = outils || nouveau;
    $("bloc-outils").hidden = !outils;
    $("bloc-outils-verrou").hidden = outils || nouveau;
    $("tb-outils").hidden = !outils;
    if (outils) chargerRessources();
    if (actif(structure) || adminOuvert()) chargerCandidats();
    if (structure) chargerDemandesRecues().then(function () { tableauStructure(); if (!$("tb-conseils").firstChild) return; conseilsStructure(); });
    if (params.get("profil") && !profilDemande) { profilDemande = true; ouvrirProfilDemande(params.get("profil")); }
  }

  /* -- un profil choisi dans la liste publique des animateurs (?profil=…) : la fiche complète pour une structure
        vérifiée et abonnée ; sinon, ce qu'il reste à faire pour la voir -- */
  var profilDemande = false;
  async function ouvrirProfilDemande(id) {
    if (!/^[0-9a-f-]{36}$/.test(id)) return;
    if (!actif(structure)) {
      message(!structure ? "Créez l'espace de votre structure : la fiche complète des animateurs est réservée aux structures vérifiées et abonnées."
        : !paye(structure) ? "La fiche complète des animateurs fait partie de l'abonnement : passez à l'abonnement (onglet « Abonnement »), puis vous verrez tous les profils."
        : "Abonnement réglé : la fiche complète s'ouvre dès que nous avons vérifié votre structure (en général sous 2 jours ouvrés).");
      var ab = $("bloc-abonnement");
      if (structure && ab) allerA("bloc-abonnement");
      return;
    }
    var r = await sb.from("profils").select(CHAMPS_VUS).eq("id", id).eq("publie", true).eq("verifie", true).maybeSingle();
    if (r.error || !r.data) { message("Ce profil n'est plus en ligne.", true); return; }
    var p = r.data;
    if (!favoris.length) { var fav = await sb.from("favoris").select("profil_id").eq("structure_id", idEspace()); favoris = (fav.data || []).map(function (x) { return x.profil_id; }); }
    ouvrirFiche(ficheProfil(p, { ecrire: true, cvId: p.cv_nom ? p.id : null, favori: boutonFavori(p, "fp-bouton-second") }));
  }

  /* -- l'abonnement (Stripe) : payé si la fin de période n'est pas passée ; en ligne si payé ET vérifié -- */
  function paye(s) { return !!(s && s.abonnement_fin && s.abonnement_fin >= aujourdhui()); }
  function actif(s) { return !!(s && s.verifiee && paye(s)); }   // abonnée : demandes, profils complets, offres illimitées
  function pageEnLigne(s) { return !!(s && s.verifiee); }               // vérifiée : la page et une offre en ligne, gratuitement
  var placesFondatrices = null;
  function euros(n) { return n.toLocaleString("fr-FR", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + " €"; }
  async function montrerAbonnement() {
    var A = L.abonnement || {}, b = $("bloc-abonnement");
    if (!A.paiement) { b.hidden = true; return; }
    b.hidden = false;
    var nbCentres = 1 + mesCentres.length;
    $("abo-portail").hidden = !paye(structure);
    if (paye(structure)) {
      // abonnement en cours : ce qui est payé, et l'espace abonnés pour les factures, la carte, le nombre de centres ou l'arrêt
      $("abo-sur").textContent = "Votre abonnement";
      $("abo-titre").textContent = "En cours jusqu'au " + dateFr(structure.abonnement_fin);
      var n = structure.centres_payes || 1;
      $("abo-detail").textContent = n + (n > 1 ? " centres payés" : " centre payé (votre structure)") + (structure.fondatrice ? " · tarif fondateur, à vie" : "") +
        (nbCentres > n ? ". Vous avez " + nbCentres + " centres : ajoutez-en " + (nbCentres - n) + " à l'abonnement depuis l'espace abonnés (quantité), ou écrivez-nous." : ".");
      $("ab2").hidden = true; $("bloc-abonnement").hidden = false;
      return;
    }
    // pas encore abonnée : deux cartes, l'abonnement et le Pass (la durée se choisit ici, Stripe affiche ensuite le prix fixe)
    b.hidden = true; $("ab2").hidden = false;
    if (placesFondatrices === null) {
      var r = await sb.rpc("places_fondatrices");
      placesFondatrices = r.error ? 0 : r.data;
    }
    var fond = placesFondatrices > 0;
    var p1 = fond ? 39.5 : 79, p2 = fond ? 19.75 : 39.5;
    $("ab2-sur").textContent = fond ? "Abonnement · offre fondateurs" : "Abonnement";
    $("ab2-prix").textContent = euros(p1);
    $("ab2-unite").textContent = fond ? "par an, à vie" : "par an";
    $("ab2-sous").textContent = fond ? "Moitié prix pour les 10 premières structures · plus que " + placesFondatrices + " place" + (placesFondatrices > 1 ? "s" : "") : "Pour recruter toute l'année";
    var champ = $("abo-nb");
    if (!champ.dataset.touche) champ.value = nbCentres;
    function maj() {
      var nb = Math.max(1, Math.min(30, parseInt(champ.value, 10) || 1));
      $("abo-total").textContent = nb > 1 ? euros(p1 + (nb - 1) * p2) + " par an pour " + nb + " centres (indiquez " + nb + " en quantité au paiement)" : "Chaque centre en plus : " + euros(p2) + " par an";
      $("abo-payer").textContent = "Payer " + euros(p1 + (nb - 1) * p2) + " par carte";
      var q = new URLSearchParams({ client_reference_id: idEspace(), prefilled_email: utilisateur.email, locale: "fr" });
      $("abo-payer").href = (fond ? A.paiement_fondateur : A.paiement) + "?" + q.toString();
      var choisi = document.querySelector('#ab2 .ab2-mois [aria-checked="true"]');
      if (choisi) { $("abo-ete").href = choisi.dataset.lien + "?" + q.toString(); $("abo-ete").textContent = "Payer " + choisi.dataset.prix; $("ab2-pass-prix").textContent = choisi.dataset.prix; $("ab2-pass-unite").textContent = "pour " + choisi.dataset.mois + " mois"; }
      var corps = "Bonjour,\n\nNous souhaitons régler l'abonnement Fil Roug'Anim sur facture.\n\n" +
        "Structure : " + (structure.nom || "") + "\nSIRET, RNA ou n° de déclaration : " + (structure.identifiant || "") +
        "\nNombre de centres : " + nb + "\nAdresse de facturation : \nService et n° d'engagement (Chorus Pro, si besoin) : \n" +
        "Mode de paiement (virement, mandat administratif) : \n\nRéférence du compte : " + idEspace() + "\n";
      $("abo-facture").href = "mailto:" + L.email_site + "?subject=" + encodeURIComponent("Abonnement sur facture : " + (structure.nom || "")) + "&body=" + encodeURIComponent(corps);
    }
    if (!champ.dataset.ecoute) { champ.dataset.ecoute = "1"; champ.addEventListener("input", function () { champ.dataset.touche = "1"; maj(); }); }
    Array.prototype.forEach.call(document.querySelectorAll("#ab2 .ab2-mois button"), function (bt) {
      if (bt.dataset.ecoute) return; bt.dataset.ecoute = "1";
      bt.addEventListener("click", function () { Array.prototype.forEach.call(bt.parentNode.children, function (x) { x.setAttribute("aria-checked", x === bt ? "true" : "false"); }); maj(); });
    });
    maj();
  }

  /* -- les centres de la structure : chacun sa page et ses offres, dans la limite des centres payés -- */
  var mesCentres = [], centreEnCours = null;
  var CHAMPS_CENTRE = ["nom", "type", "ville", "departement", "code_commune", "accroche", "presentation", "publics", "activites"];
  async function chargerCentres() {
    var r = await sb.from("centres").select("*").eq("structure_id", idEspace()).order("cree_le");
    mesCentres = r.error ? [] : (r.data || []);
    var liste = $("liste-centres");
    liste.textContent = "";
    var sel = $("f-offre").centre_id, garde = sel.value;
    while (sel.options.length > 1) sel.remove(1);
    mesCentres.forEach(function (c) { var o = el("option", null, c.nom + " (" + c.ville + ")"); o.value = c.id; sel.appendChild(o); });
    sel.value = garde;
    $("champ-centre-offre").hidden = !mesCentres.length;
    if (r.error) { liste.appendChild(el("p", "aucune", erreurLisible(r.error))); return; }
    if (!mesCentres.length) { liste.appendChild(el("p", "aucune", "Un seul lieu ? Rien à faire ici : la page de votre structure suffit.")); return; }
    var payes = (structure && paye(structure)) ? (structure.centres_payes || 1) - 1 : 0;
    mesCentres.forEach(function (c, i) {
      var item = el("article", "ligne-compte"), corps = el("div");
      corps.appendChild(el("h3", null, c.nom));
      corps.appendChild(el("p", "petit", libelle("types", c.type || structure.type) + " · " + c.ville + " (" + c.departement + ")"));
      var etat = i < payes ? (actif(structure) ? ["En ligne", "etat etat-ok"] : ["Payé, en attente de la vérification", "etat etat-attente"])
                           : ["À ajouter à l'abonnement (moitié prix)", "etat etat-attente"];
      corps.appendChild(el("p", etat[1], etat[0]));
      if (i < payes && actif(structure) && structure.slug) {
        var a = el("a", "petit", "Voir la page du centre");
        a.href = L.lien_structures + structure.slug + "/" + c.slug + "/"; a.target = "_blank"; a.rel = "noopener";
        corps.appendChild(a);
      }
      item.appendChild(corps);
      var actions = el("div", "boutons");
      var m = el("button", "bouton-texte", "Modifier"); m.type = "button";
      m.addEventListener("click", function () { ouvrirCentre(c); });
      var d = el("button", "bouton-texte bouton-danger", "Supprimer"); d.type = "button";
      d.addEventListener("click", async function () {
        if (!confirm("Supprimer le centre « " + c.nom + " » ? Ses offres restent, rattachées à la structure.")) return;
        var x = await sb.from("centres").delete().eq("id", c.id);
        if (x.error) message(erreurLisible(x.error), true); else { message("Centre supprimé."); chargerCentres().then(montrerAbonnement); }
      });
      actions.appendChild(m); actions.appendChild(d);
      item.appendChild(actions);
      liste.appendChild(item);
    });
  }
  function ouvrirCentre(c) {
    centreEnCours = c || null;
    var f = $("f-centre");
    f.reset();
    remplir(f, c || { ville: structure.ville, departement: structure.departement });
    $("titre-f-centre").textContent = c ? "Modifier le centre" : "Nouveau centre";
    f.hidden = false;
    f.nom.focus();
  }
  $("nouveau-centre").addEventListener("click", function () { ouvrirCentre(null); });
  $("annuler-centre").addEventListener("click", function () { $("f-centre").hidden = true; centreEnCours = null; });
  $("f-centre").addEventListener("submit", async function (e) {
    e.preventDefault();
    var form = this;
    var champs = form.querySelectorAll("[required]");
    for (var k = 0; k < champs.length; k++) { if (!champs[k].checkValidity()) { champs[k].reportValidity(); return; } }
    var d = lire(form, CHAMPS_CENTRE);
    d.activites = (d.activites || "").split(",").map(function (x) { return x.trim().slice(0, 40); }).filter(Boolean).slice(0, 12);
    var base = enSlug(d.nom).slice(0, 56) || "centre", slug = base, n = 2;
    while (mesCentres.some(function (c) { return c.slug === slug && (!centreEnCours || c.id !== centreEnCours.id); })) slug = base + "-" + n++;
    d.slug = centreEnCours && centreEnCours.nom === d.nom ? centreEnCours.slug : slug;
    occupe(form, true);
    if (espaceDe && !centreEnCours) d.structure_id = espaceDe;
    var r = centreEnCours ? await sb.from("centres").update(d).eq("id", centreEnCours.id) : await sb.from("centres").insert(d);
    occupe(form, false);
    if (r.error) { message(erreurLisible(r.error), true); return; }
    form.hidden = true;
    message(centreEnCours ? "Centre enregistré." : "Centre ajouté." + (paye(structure) ? " Ajoutez-le à votre abonnement pour qu'il soit en ligne." : ""));
    centreEnCours = null;
    chargerCentres().then(montrerAbonnement);
  });
  if (params.get("paiement") === "ok") {
    setTimeout(function () { message("Merci ! Votre paiement est bien parti. Il apparaît ici d'ici 15 minutes environ ; nous vérifions ensuite la structure, puis votre page et vos offres sont en ligne."); }, 1200);
  }

  // une fiche d'avant (un seul « type », des tranches d'âge) : ce qu'elle organise, son statut, ses âges
  function accueilsDe(st) {
    var o = {};
    if (!(st.accueils || []).length) o.accueils = { periscolaire: ["periscolaire"], "accueil-de-loisirs": ["extrascolaire"], "accueil-de-jeunes": ["accueil-de-jeunes"], sejours: ["sejours"] }[st.type] || [];
    if (!st.statut && ["association", "collectivite"].indexOf(st.type) >= 0) o.statut = st.type;
    if (st.age_min == null) {
      var b = (st.publics || []).map(function (p) { return p.match(/^(\d+)-(\d+)$/); }).filter(Boolean);
      if (b.length) { o.age_min = Math.min.apply(null, b.map(function (m) { return +m[1]; })); o.age_max = Math.max.apply(null, b.map(function (m) { return +m[2]; })); }
    }
    return o;
  }
  // le « type » d'avant, gardé pour les pages et les filtres : déduit de ce qu'elle organise
  function typeDe(d) {
    var a = d.accueils || [];
    if (a.indexOf("ehpad") >= 0 && a.every(function (x) { return x === "ehpad" || x === "autre"; })) return "ehpad";
    if (a.indexOf("extrascolaire") >= 0) return "accueil-de-loisirs";
    if (a.indexOf("periscolaire") >= 0) return "periscolaire";
    if (a.indexOf("accueil-de-jeunes") >= 0) return "accueil-de-jeunes";
    if (a.indexOf("sejours") >= 0 || a.indexOf("mini-camps") >= 0) return "sejours";
    if (a.indexOf("sejours-adaptes") >= 0) return "sejours-adaptes";
    if (a.indexOf("stages-vacances") >= 0) return "club";
    if (a.indexOf("camps") >= 0) return "mouvement";
    return ["association", "collectivite"].indexOf(d.statut) >= 0 ? d.statut : "autre";
  }
  // au moins un accueil coché, et des âges dans l'ordre
  function controlerStructure() {
    var f = $("f-structure"), cases = f.querySelectorAll('[name="accueils"]'), une = Array.prototype.some.call(cases, function (c) { return c.checked; });
    cases[0].setCustomValidity(une ? "" : "Cochez au moins ce que vous organisez.");
    // un EHPAD ou une résidence seuls : pas d'âge d'enfants à donner
    var seulEhpad = Array.prototype.some.call(cases, function (c) { return c.checked && c.value === "ehpad"; }) &&
                    !Array.prototype.some.call(cases, function (c) { return c.checked && c.value !== "ehpad" && c.value !== "autre"; });
    f.age_min.required = f.age_max.required = !seulEhpad;
    var blocAges = f.age_min.closest(".champ"); if (blocAges) blocAges.hidden = seulEhpad;
    var a = f.age_min.value, b = f.age_max.value;
    f.age_max.setCustomValidity(a !== "" && b !== "" && +b < +a ? "L'âge maximum doit être plus grand que l'âge minimum." : "");
    Array.prototype.forEach.call(f.querySelectorAll("[data-ages]"), function (x) { x.setAttribute("aria-pressed", x.dataset.ages === a + "-" + b ? "true" : "false"); });
  }
  $("f-structure").addEventListener("change", controlerStructure);
  Array.prototype.forEach.call($("f-structure").querySelectorAll("[data-ages]"), function (x) {
    x.addEventListener("click", function () {
      var f = $("f-structure"), v = x.dataset.ages.split("-");
      f.age_min.value = v[0]; f.age_max.value = v[1];
      f.dispatchEvent(new Event("change", { bubbles: true }));
    });
  });
  function lireStructure() {
    var d = lire($("f-structure"), CHAMPS_STRUCTURE);
    d.accueils = d.accueils || [];
    d.type = typeDe(d);
    d.age_min = d.age_min == null ? null : +d.age_min;
    d.age_max = d.age_max == null ? null : +d.age_max;
    // les tranches d'âge d'avant, déduites (filtres et pages déjà en ligne)
    var tranches = [[3, 5], [6, 11], [12, 14], [15, 17], [18, 25]];
    d.publics = (d.age_min == null || d.age_max == null ? [] : tranches.filter(function (t) { return t[0] <= d.age_max && t[1] >= d.age_min; }).map(function (t) { return t[0] + "-" + t[1]; }))
      .concat((d.publics || []).filter(function (p) { return p === "handicap" || p === "familles"; }));
    d.couleur = d.couleur || "rouge";
    // une journée type : les moments remplis (heure et titre), 8 au plus ; « Qui vous accueille » : la photo et les chiffres
    d.journee = lireJournee();
    if (!d.journee) d.journee_jour = null;
    d.accueil_photo = photoAccueil;
    ["nb_animateurs", "nb_stagiaires", "capacite"].forEach(function (k) { d[k] = d[k] == null ? null : Math.max(0, parseInt(d[k], 10) || 0); });
    d.activites = (d.activites || "").split(",").map(function (x) { return x.trim().slice(0, 40); }).filter(Boolean).slice(0, 12);
    d.slug = enSlug(d.slug || d.nom);
    if (d.slug.length < 3) d.slug = null;
    d.photos = photos.slice(0, 5);
    d.logo = logo;
    return d;
  }
  function apercuStructure() {
    var d = lireStructure(), b = $("bloc-structure");
    function ap(nom) { return b.querySelector('[data-ap="' + nom + '"]'); }
    var haut = ap("haut");
    haut.className = "tp-carte-haut rc-carte-structure theme-" + d.couleur;
    haut.style.backgroundImage = d.photos.length ? "linear-gradient(rgba(35,31,32,.15), rgba(35,31,32,.15)), url(" + JSON.stringify(urlPhoto(d.photos[0])) + ")" : "";
    haut.style.backgroundSize = "cover"; haut.style.backgroundPosition = "center";
    var ini = ap("initiale");
    ini.textContent = "";
    if (d.logo) { var im = el("img"); im.src = urlPhoto(d.logo); im.alt = ""; ini.appendChild(im); } else ini.textContent = d.nom ? initiales(d.nom) : "?";
    var nat = d.accueils.filter(function (a) { return a !== "autre"; }).map(function (a) { return libelle("accueils_st", a); });
    ap("badge").textContent = nat.length ? nat.slice(0, 2).join(" · ") + (nat.length > 2 ? " +" + (nat.length - 2) : "") : "Structure";
    ap("nom").textContent = d.nom || "Votre structure";
    ap("lieu").textContent = d.ville ? d.ville + (d.departement ? " (" + d.departement + ")" : "") : "Votre ville";
    ap("detail").textContent = d.age_min != null && d.age_max != null ? (d.age_min === d.age_max ? d.age_min + " ans" : "De " + d.age_min + " à " + d.age_max + " ans") : "L'âge de vos publics";
    ap("note").textContent = d.page_publique ? "filrouganim.fr/…/" + (d.slug || "votre-page") : "Page cachée";
    var points = [d.accueils.length, d.statut, d.nom, d.ville, d.departement, d.accroche, d.age_min != null, d.activites.length, d.lieux, d.presentation, d.projet,
                  d.photos.length, d.logo, d.avantages, d.site, d.email_contact, d.identifiant];
    var p = Math.round(points.filter(Boolean).length / points.length * 100);
    ap("pourcent").textContent = p + " %";
    ap("jauge").style.width = p + "%";
  }
  $("bloc-structure").querySelector(".as-voir-fiche").addEventListener("click", function () {
    var d = lireStructure();
    d.offres = mesOffres.filter(function (o) { return o.publiee && o.expire_le >= aujourdhui(); });
    d.fondatrice = structure && structure.fondatrice;
    d.journee = lireJournee();
    ouvrirFiche(ficheStructure(d));
  });
  // les photos et le logo, envoyés dès qu'on les choisit (dans le dossier de la structure)
  function montrerPhotos() {
    var g = $("photos-grille");
    g.textContent = "";
    photos.forEach(function (ch, i) {
      var li = el("li", i === 0 ? "photo-une" : null), im = el("img");
      im.src = urlPhoto(ch); im.alt = "Photo " + (i + 1); im.loading = "lazy";
      var x = el("button", null, "×");
      x.type = "button"; x.setAttribute("aria-label", "Retirer la photo " + (i + 1));
      x.addEventListener("click", function () { aSupprimer.push(ch); photos.splice(i, 1); montrerPhotos(); apercuStructure(); });
      li.appendChild(im); li.appendChild(x); g.appendChild(li);
    });
    $("photos-depot").hidden = photos.length >= 5;
    var a = $("logo-apercu");
    a.style.backgroundImage = logo ? "url(" + JSON.stringify(urlPhoto(logo)) + ")" : "";
    $("logo-retirer").hidden = !logo;
  }
  async function envoyerImage(fichier, prefixe, cote) {
    var blob = await reduireImage(fichier, cote);
    if (blob.size > 2 * 1024 * 1024) throw new Error("exceeded");
    var chemin = utilisateur.id + "/" + nomAuHasard(prefixe);
    var r = await sb.storage.from("structures").upload(chemin, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
    if (r.error) throw r.error;
    return chemin;
  }
  $("f-structure").photos_fichier.addEventListener("change", async function () {
    var liste = Array.prototype.slice.call(this.files, 0, 5 - photos.length), champ = this;
    champ.value = "";
    if (!liste.length) return;
    message("Envoi des photos…");
    try {
      for (var i = 0; i < liste.length; i++) photos.push(await envoyerImage(liste[i], "photo", 1600));
      message("Photos ajoutées. Pensez à enregistrer votre fiche.");
    } catch (e) { message(erreurLisible(e), true); }
    montrerPhotos(); apercuStructure();
  });
  $("f-structure").logo_fichier.addEventListener("change", async function () {
    var f = this.files[0];
    this.value = "";
    if (!f) return;
    try {
      var ancien = logo;
      logo = await envoyerImage(f, "logo", 400);
      if (ancien) aSupprimer.push(ancien);
      message("Logo ajouté. Pensez à enregistrer votre fiche.");
    } catch (e) { message(erreurLisible(e), true); }
    montrerPhotos(); apercuStructure();
  });
  /* -- une journée type : une ligne par moment (heure, titre, phrase) -- */
  var EX_MOMENTS = [["7h30", "Accueil"], ["9h30", "Ateliers"], ["12h", "Repas"], ["14h", "Grand jeu"], ["16h30", "Goûter, départs"], ["18h", "Fermeture"], ["", ""], ["", ""]];
  function ligneMoment(m) {
    var li = el("li", "jt-moment"), ex = EX_MOMENTS[Math.min(7, $("jt-moments").children.length)];
    [["h", ex[0] || "Heure", 8, "jt-h"], ["t", ex[1] ? "Ex. : " + ex[1] : "Moment", 40, "jt-t"], ["p", "Une phrase, facultative", 90, "jt-p"]].forEach(function (c) {
      var i = el("input", c[3]); i.placeholder = c[1]; i.maxLength = c[2]; i.value = (m && m[c[0]]) || ""; i.dataset.k = c[0];
      i.setAttribute("aria-label", { h: "Heure", t: "Moment", p: "Phrase" }[c[0]]); li.appendChild(i);
    });
    var x = el("button", "jt-retirer", "×"); x.type = "button"; x.setAttribute("aria-label", "Retirer ce moment");
    x.addEventListener("click", function () { li.remove(); if (!$("jt-moments").children.length) $("jt-moments").appendChild(ligneMoment()); apercuStructure(); });
    li.appendChild(x);
    return li;
  }
  function montrerJournee(liste) {
    var ol = $("jt-moments"); ol.textContent = "";
    (liste && liste.length ? liste : [{}, {}, {}, {}]).forEach(function (m) { ol.appendChild(ligneMoment(m)); });  // ligneMoment lit le nombre de lignes déjà là
  }
  function lireJournee() {
    var l = Array.prototype.map.call($("jt-moments").children, function (li) {
      var o = {}; Array.prototype.forEach.call(li.querySelectorAll("input"), function (i) { o[i.dataset.k] = i.value.trim(); }); return o;
    }).filter(function (m) { return m.h && m.t; }).slice(0, 8);
    return l.length ? l : null;
  }
  $("jt-ajouter").addEventListener("click", function () { if ($("jt-moments").children.length < 8) $("jt-moments").appendChild(ligneMoment()); });
  /* -- qui vous accueille : la photo -- */
  var photoAccueil = null;
  function montrerPhotoAccueil() {
    var a = $("qa-apercu"); a.textContent = "";
    if (photoAccueil) { var im = el("img"); im.src = urlPhoto(photoAccueil); im.alt = ""; a.appendChild(im); }
    $("qa-retirer").hidden = !photoAccueil;
  }
  $("f-structure").accueil_fichier.addEventListener("change", async function () {
    var f = this.files[0]; this.value = "";
    if (!f) return;
    try { var ancienne = photoAccueil; photoAccueil = await envoyerImage(f, "accueil", 500); if (ancienne) aSupprimer.push(ancienne); message("Photo ajoutée. Pensez à enregistrer votre fiche."); }
    catch (e) { message(erreurLisible(e), true); }
    montrerPhotoAccueil();
  });
  $("qa-retirer").addEventListener("click", function () { if (photoAccueil) aSupprimer.push(photoAccueil); photoAccueil = null; montrerPhotoAccueil(); });
  $("logo-retirer").addEventListener("click", function () { if (logo) aSupprimer.push(logo); logo = null; montrerPhotos(); apercuStructure(); });

  $("f-structure").addEventListener("submit", async function (e) {
    e.preventDefault();
    var form = this, d = lireStructure();
    occupe(form, true);
    var r = structure
      ? await sb.from("structures").update(d).eq("id", idEspace()).select().single()
      : await sb.from("structures").insert(Object.assign({ provenance: provenance() }, d)).select().single();
    occupe(form, false);
    if (r.error) { message(erreurLisible(r.error), true); return; }
    if (aSupprimer.length) { sb.storage.from("structures").remove(aSupprimer); aSupprimer = []; }
    var nouveau = !structure;
    structure = r.data;
    memoire(null);
    message(nouveau ? "Fiche enregistrée. Nous vérifions la structure (en général sous 2 jours ouvrés) : ensuite votre page et une offre sont en ligne, gratuitement." : "Fiche enregistrée.");
    voirStructure();
  });

  /* -- offres de la structure -- */
  var CHAMPS_OFFRE = ["centre_id", "intitule", "poste", "contrat", "type_accueil", "nb_postes", "age_min", "age_max", "ville", "departement", "debut", "fin", "public", "diplomes",
                      "remuneration_montant", "remuneration_unite", "candidater", "expire_le", "texte", "loge", "publiee"];
  var mesOffres = [];
  async function chargerOffres() {
    var r = await sb.from("offres").select("*").eq("structure_id", idEspace()).order("debut");
    mesOffres = r.data || [];
    var liste = $("liste-offres");
    liste.textContent = "";
    if (r.error) { liste.appendChild(el("p", "aucune", erreurLisible(r.error))); return; }
    if (!r.data.length) { liste.appendChild(el("p", "aucune", "Pas encore d'offre. Les structures recrutent souvent dès l'hiver pour l'été.")); return; }
    var t = el("div", "ls-table ls-offres");
    var h = el("div", "ls-rang ls-entete"); ["Offre", "Lieu", "Début", "Candidatures", "État", ""].forEach(function (x) { h.appendChild(el("span", null, x)); }); t.appendChild(h);
    r.data.forEach(function (o) {
      var rang = el("div", "ls-rang");
      var q = el("span", "ls-qui"); q.appendChild(el("b", null, o.intitule)); q.appendChild(el("small", null, libelle("contrats", o.contrat))); rang.appendChild(q);
      rang.appendChild(el("span", "ls-doux", o.ville + " (" + o.departement + ")"));
      rang.appendChild(el("span", "ls-doux", dateFr(o.debut)));
      var nc = recues.filter(function (c) { return c.offre_id === o.id; }).length;
      var ncs = el("span", "ls-doux", nc ? String(nc) : "–"); ncs.dataset.ncOffre = o.id; rang.appendChild(ncs);
      var etat, ton;
      if (o.expire_le < aujourdhui()) { etat = "Expirée"; ton = "gris"; }
      else if (!o.publiee) { etat = "En pause"; ton = "gris"; }
      else if (!pageEnLigne(structure)) { etat = "Après la vérification"; ton = "jaune"; }
      else { etat = "En ligne"; ton = "vert"; }
      var e = el("span"); e.appendChild(el("em", "tb2-etat tb2-etat-" + ton, etat));
      if (ton === "vert") e.appendChild(el("small", "ls-sous", "jusqu'au " + dateFr(o.expire_le)));
      rang.appendChild(e);
      var actions = el("span", "ls-fin");
      var modif = el("button", "tb2-lien", "Modifier");
      modif.type = "button";
      modif.addEventListener("click", function () { ouvrirOffre(o); });
      var suppr = el("button", "tb2-lien ls-danger", "Supprimer");
      suppr.type = "button";
      suppr.addEventListener("click", async function () {
        if (!confirm("Supprimer l'offre « " + o.intitule + " » ?")) return;
        var d = await sb.from("offres").delete().eq("id", o.id);
        if (d.error) message(erreurLisible(d.error), true); else { message("Offre supprimée. Elle disparaît du site dans l'heure."); chargerOffres(); }
      });
      actions.appendChild(modif); actions.appendChild(suppr);
      rang.appendChild(actions);
      t.appendChild(rang);
    });
    liste.appendChild(t);
  }
  function ouvrirOffre(o) {
    offreEnCours = o || null;
    var f = $("f-offre");
    f.reset();
    remplir(f, o || { ville: structure.ville, departement: structure.departement, candidater: structure.email_contact, publiee: true, remuneration_unite: "jour" });
    $("titre-f-offre").textContent = o ? "Modifier l'offre" : "Nouvelle offre";
    f.hidden = false;
    f.querySelector("input").focus();
  }
  $("nouvelle-offre").addEventListener("click", function () { ouvrirOffre(null); });
  $("annuler-offre").addEventListener("click", function () { $("f-offre").hidden = true; offreEnCours = null; });
  $("f-offre").debut.addEventListener("change", function () {
    var f = $("f-offre");
    if (!f.expire_le.value) f.expire_le.value = f.debut.value;
  });
  $("f-offre").addEventListener("submit", async function (e) {
    e.preventDefault();
    var form = this, d = lire(form, CHAMPS_OFFRE);
    if (!d.remuneration_montant) d.remuneration_unite = null;
    if (d.fin && d.fin < d.debut) { message("La date de fin est avant la date de début.", true); return; }
    if (d.age_min && d.age_max && +d.age_max < +d.age_min) { message("L'âge maximum des enfants est plus petit que l'âge minimum.", true); return; }
    occupe(form, true);
    if (espaceDe && !offreEnCours) d.structure_id = espaceDe;
    var r = offreEnCours
      ? await sb.from("offres").update(d).eq("id", offreEnCours.id)
      : await sb.from("offres").insert(d);
    occupe(form, false);
    if (r.error) {
      var gratuite = !paye(structure) && /row-level security|42501/i.test((r.error.message || "") + " " + (r.error.code || ""));
      message(gratuite ? "Sans abonnement, une seule offre en ligne à la fois : mettez l'autre en pause, ou passez à l'abonnement pour des offres illimitées. Vous pouvez aussi enregistrer celle-ci en pause." : erreurLisible(r.error), true);
      return;
    }
    form.hidden = true; offreEnCours = null;
    message(pageEnLigne(structure) ? "Offre enregistrée. Elle apparaît sur le site dans l'heure." : "Offre enregistrée. Elle sera en ligne dès que nous aurons vérifié la structure.");
    chargerOffres().then(tableauStructure);
  });

  /* ====================================================================================
     Les fiches (même mise en page que les pages du site : classes fp-*)
     ==================================================================================== */
  function icone(chemin) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "icone"); s.setAttribute("aria-hidden", "true");
    s.innerHTML = chemin;   // chemins fixes, écrits ici : jamais de texte venu d'une personne
    return s;
  }
  var IC = { badge: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" fill="none" stroke="currentColor" stroke-width="1.8"/>',
             lettre: '<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 7l9 6 9-6" fill="none" stroke="currentColor" stroke-width="1.8"/>' };
  function bloc(titre) { var s = el("section", "fp-bloc"); s.appendChild(el("h2", null, titre)); return s; }
  function coches(liste, douces) { var ul = el("ul", "fp-coches" + (douces ? " fp-coches-douces" : "")); liste.forEach(function (t) { ul.appendChild(el("li", null, t)); }); return ul; }
  function chiffres(liste) {
    var ul = el("ul", "fp-chiffres");
    liste.forEach(function (c) { var li = el("li"); li.appendChild(el("b", null, c[0])); li.appendChild(el("span", null, c[1])); ul.appendChild(li); });
    return ul;
  }
  function texteReplie(sec, paragraphes) {
    var t = el("div", "fp-texte");
    t.setAttribute("data-replie", "");
    paragraphes.forEach(function (p, i) {
      if (Array.isArray(p)) { t.appendChild(el("h3", null, p[1])); return; }
      (p || "").split(/\n\s*\n/).forEach(function (x) { if (x.trim()) t.appendChild(el("p", i === 0 && sec.dataset.accroche ? "fp-accroche" : null, x.trim())); });
    });
    sec.appendChild(t);
    var b = el("button", "fp-lire", "Lire la suite"); b.type = "button"; b.hidden = true;
    sec.appendChild(b);
  }
  function carteOu(points, libelleCarte) {
    var c = el("div", "fp-carte");
    c.setAttribute("data-fp-carte", JSON.stringify({ points: points }));
    c.setAttribute("data-tuiles", L.tuiles);
    c.setAttribute("role", "img"); c.setAttribute("aria-label", libelleCarte);
    return c;
  }
  function entete(racineFiche, o) {
    if (o.photos && o.photos.length) {
      var g = el("div", "fp-galerie fp-galerie-" + Math.min(o.photos.length, 5));
      o.photos.slice(0, 5).forEach(function (ch, i) { var a = el("span", "fp-photo"), im = el("img"); im.src = urlPhoto(ch); im.alt = "Photo " + (i + 1); a.appendChild(im); g.appendChild(a); });
      racineFiche.appendChild(g);
    } else {
      var ban = el("div", "fp-banniere"); ban.setAttribute("aria-hidden", "true"); ban.appendChild(el("span", null, o.banniere || ""));
      racineFiche.appendChild(ban);
    }
    var id = el("div", "fp-identite");
    var av = el("span", "fp-avatar");
    if (o.logo) { var im2 = el("img"); im2.src = urlPhoto(o.logo); im2.alt = ""; av.appendChild(im2); } else av.textContent = o.initiale;
    id.appendChild(av);
    var t = el("div");
    t.appendChild(el("h1", null, o.nom));
    t.appendChild(el("p", "fp-sous", o.sous));
    var ul = el("ul", "fp-badges");
    o.badges.forEach(function (b) { var li = el("li"); li.appendChild(icone(IC.badge)); li.appendChild(document.createTextNode(b)); ul.appendChild(li); });
    t.appendChild(ul);
    id.appendChild(t);
    racineFiche.appendChild(id);
  }
  function contactTete(aside, initiale, nom, sous, logoChemin) {
    var tete = el("div", "fp-contact-tete"), av = el("span", "fp-avatar fp-avatar-petit");
    if (logoChemin) { var im = el("img"); im.src = urlPhoto(logoChemin); im.alt = ""; av.appendChild(im); } else av.textContent = initiale;
    var s = el("span"); s.appendChild(el("b", null, nom)); s.appendChild(el("small", null, sous));
    tete.appendChild(av); tete.appendChild(s); aside.appendChild(tete);
  }

  // la fiche d'un profil de candidat : pour une structure (avec Écrire, Favori, CV), ou en aperçu pour le candidat
  var RECH_DETAIL = { "stage-pratique": "Les 14 jours de stage pratique du BAFA, dans un accueil déclaré.", "ete": "En séjour ou en centre de loisirs, juillet et août.",
    "petites-vacances": "Toussaint, Noël, hiver, printemps.", "mercredis": "Les mercredis, hors vacances scolaires.", "periscolaire": "Matins, midis et soirs des jours d'école.",
    "annee": "Un poste toute l'année.", "direction": "Direction ou direction adjointe.", "alternance": "BPJEPS ou DEJEPS en alternance." };
  var MOIS_COURTS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  function moisAnnee(ym) { var x = ym.split("-"); return ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"][+x[1] - 1] + " " + x[0]; }
  // 12 mois à partir d'aujourd'hui : en couleur, ceux où le candidat est disponible (ses dates, ou ce qu'il cherche)
  function bandeMois(p) {
    var r = p.recherche || [], debut = p.dispo_debut ? p.dispo_debut.slice(0, 7) : null, fin = p.dispo_fin ? p.dispo_fin.slice(0, 7) : null;
    var parMois = function (m) { // m : 1 à 12
      if (r.indexOf("annee") >= 0 || r.indexOf("mercredis") >= 0 || r.indexOf("periscolaire") >= 0) return m !== 8;
      return (r.indexOf("ete") >= 0 && (m === 7 || m === 8)) || (r.indexOf("petites-vacances") >= 0 && [2, 4, 10, 12].indexOf(m) >= 0);
    };
    if (!debut && !r.length) return null;
    var ul = el("ol", "fp-mois"), d = new Date(), n = 0;
    for (var i = 0; i < 12; i++) {
      var y = d.getFullYear() + Math.floor((d.getMonth() + i) / 12), m = (d.getMonth() + i) % 12 + 1, ym = y + "-" + (m < 10 ? "0" : "") + m;
      var dispo = debut ? (ym >= debut && (!fin || ym <= fin)) : parMois(m);
      var li = el("li", dispo ? "on" : null); li.appendChild(el("span", null, MOIS_COURTS[m - 1])); if (m === 1 || i === 0) li.appendChild(el("small", null, String(y)));
      li.setAttribute("aria-label", MOIS_COURTS[m - 1] + " " + y + (dispo ? " : disponible" : ""));
      if (dispo) n++;
      ul.appendChild(li);
    }
    return n ? ul : null;
  }
  // la fiche d'un animateur : la même mise en page que les fiches structure et séjour (classes fs-*, fa-*)
  function ficheProfil(p, opts) {
    opts = opts || {};
    var SVG = { c: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', b: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
                d: '<path d="M4 10l8-5 8 5-8 5z"/><path d="M7 12v4c0 1 2.2 2.5 5 2.5s5-1.5 5-2.5v-4"/>', l: '<path d="M4 6h16v13H4z"/><path d="M4 6l8 7 8-7"/>' };
    function ic(k) { var sv = document.createElementNS("http://www.w3.org/2000/svg", "svg"); sv.setAttribute("viewBox", "0 0 24 24"); sv.setAttribute("aria-hidden", "true"); sv.innerHTML = SVG[k]; return sv; }
    function sect(c, sur, titre) { var s = el("section", "fs-s"), t = el("div", "fs-tt"); t.appendChild(el("p", "fs-sur", sur)); t.appendChild(el("h2", null, titre)); s.appendChild(t); c.appendChild(s); return s; }
    var nom = p.prenom || "Votre prénom", qui = p.prenom || "le candidat", mob = p.mobilite || [], a = p.annee_naissance ? age(p.annee_naissance) : null;
    var f = el("div", "fs fa theme-sauge");
    // le haut
    var h = el("header", "fs-haut fa-haut"), hf = el("div", "fs-haut-fond"); h.appendChild(hf);
    var hi = el("div", "cadre fs-haut-in");
    if (opts.apercu) hi.appendChild(el("p", "fs-exemple", "Aperçu : voici votre profil tel que le voient les structures vérifiées et abonnées. Les autres visiteurs n'en voient qu'un résumé, sans contact."));
    var id = el("div", "fa-id"); id.appendChild(el("span", "fa-avatar", nom.charAt(0).toUpperCase()));
    var idt = el("div"); idt.appendChild(el("h1", null, nom));
    idt.appendChild(el("p", "fs-accroche", majuscule(p.poste_recherche || "Animateur ou animatrice")));
    var q = el("p", "fs-qui"); q.appendChild(el("span", null, [p.ville || nomDep(p.departement), a ? a + " ans" : null].filter(Boolean).join(" · ")));
    if (p.verifie !== false) { var v = el("span", "fs-verifiee"); v.appendChild(ic("b")); v.appendChild(document.createTextNode("Profil relu par Fil Roug'Anim")); q.appendChild(v); }
    if (p.cv_nom) { var cvb = el("span", "fs-verifiee"); cvb.appendChild(ic("c")); cvb.appendChild(document.createTextNode("CV joint")); q.appendChild(cvb); }
    idt.appendChild(q); id.appendChild(idt); hi.appendChild(id); h.appendChild(hi); f.appendChild(h);
    var c = el("div", "cadre"); f.appendChild(c);
    // le ruban de l'essentiel
    var rb = el("ul", "fs-ruban sjf-ruban");
    [["Disponible", p.dispo_debut ? (p.dispo_fin ? "du " + jourMois(p.dispo_debut) + " au " + jourMois(p.dispo_fin) : "dès le " + jourMois(p.dispo_debut)) : (p.disponibilites ? "Voir ses dates" : "À voir ensemble"), null],
     ["Diplômes", (p.diplomes || []).length ? libelle("diplomes", p.diplomes[0]) : "Pas encore", (p.diplomes || []).length > 1 ? "+ " + (p.diplomes.length - 1) + " autre" + (p.diplomes.length > 2 ? "s" : "") : null],
     ["Âge", a ? a + " ans" : "Non précisé", a ? (a >= 18 ? "majeur·e" : "mineur·e") : null],
     ["Peut travailler", mob.indexOf("france") >= 0 ? "Partout en France" : (mob.length + 1) + (mob.length ? " départements" : " département"), nomDep(p.departement) || null]].forEach(function (x) {
      var li = el("li"); li.appendChild(el("small", null, x[0])); li.appendChild(el("b", null, x[1])); if (x[2]) li.appendChild(el("em", null, x[2])); rb.appendChild(li); });
    c.appendChild(rb);
    var g = el("div", "sjf-grille"), pr = el("div", "sjf-principal"); g.appendChild(pr); c.appendChild(g);
    // ce qu'il cherche
    if ((p.recherche || []).length) {
      var s1 = sect(pr, "Le poste", "Ce que " + qui + " cherche"), k1 = el("div", "fs-carte fs-bloc-t");
      p.recherche.forEach(function (r, i) {
        var rg = el("div", "fs-rang"), t = el("div"), b = el("b", null, libelle("recherche", r));
        if (i === 0) { b.appendChild(document.createTextNode(" ")); b.appendChild(el("span", "fs-etat fs-jaune", "en priorité")); }
        t.appendChild(b); t.appendChild(el("small", null, RECH_DETAIL[r] || "")); rg.appendChild(t); k1.appendChild(rg);
      });
      if (p.disponibilites) k1.appendChild(el("p", "fs-note", "Disponibilités : " + p.disponibilites));
      s1.appendChild(k1);
    }
    // l'année
    var bande = bandeMois(p);
    if (bande) {
      var s5 = sect(pr, "Le calendrier", "Ses disponibilités sur l'année"), k5 = el("div", "fs-carte fs-bloc-t"); bande.className = "fa-mois"; k5.appendChild(bande);
      var lg = el("p", "fa-mois-leg"); lg.appendChild(el("i")); lg.appendChild(document.createTextNode(p.dispo_debut ? "Disponible " + (p.dispo_fin ? "du " + jourMois(p.dispo_debut) + " au " + jourMois(p.dispo_fin) : "dès le " + jourMois(p.dispo_debut)) : "Les périodes qui l'intéressent")); k5.appendChild(lg);
      s5.appendChild(k5);
    }
    // diplômes et qualifications
    if ((p.diplomes || []).length || (p.qualifications || []).length || p.permis_b) {
      var s2 = sect(pr, "Les diplômes", "Diplômes et qualifications"), k2 = el("ul", "fs-carte fa-dipl");
      (p.diplomes || []).forEach(function (d) { var li = el("li"); li.appendChild(ic("d")); var t = el("span"); t.appendChild(el("b", null, libelle("diplomes", d))); t.appendChild(el("small", null, /stagiaire/.test(d) ? "en cours de formation" : "diplôme")); li.appendChild(t); k2.appendChild(li); });
      (p.qualifications || []).forEach(function (qq) {
        var perime = qq.fin && qq.fin < new Date().toISOString().slice(0, 7), li = el("li"); li.appendChild(ic("b"));
        var t = el("span"); t.appendChild(el("b", null, libelle("qualifs", qq.q)));
        t.appendChild(el("small", perime ? "fp-qualif-perime" : null, qq.fin ? (perime ? "à renouveler (fin " : "valable jusqu'en ") + moisAnnee(qq.fin) + (perime ? ")" : "") : "date de fin non précisée"));
        li.appendChild(t); k2.appendChild(li); });
      if (p.permis_b) { var lp = el("li"); lp.appendChild(ic("c")); var tp = el("span"); tp.appendChild(el("b", null, "Permis B")); tp.appendChild(el("small", null, "peut conduire")); lp.appendChild(tp); k2.appendChild(lp); }
      s2.appendChild(k2);
    }
    // présentation et CV
    if (p.presentation || p.cv_nom) {
      var s3 = sect(pr, "En quelques mots", "Présentation"), k3 = el("div", "fs-carte fs-bloc-t");
      if (p.presentation) { var tx = el("div", "fs-texte"); p.presentation.split(/\n\s*\n/).forEach(function (x) { if (x.trim()) tx.appendChild(el("p", null, x.trim())); }); k3.appendChild(tx); }
      if (p.cv_nom) {
        var cv = el("div", "fp-cv fa-cv"), t = el("span");
        cv.appendChild(el("span", "fichier-icone", "PDF")); t.appendChild(el("b", null, "Le CV de " + qui)); t.appendChild(el("small", null, p.cv_nom)); cv.appendChild(t);
        if (opts.cvId) { var bcv = el("button", "fs-btn fs-btn-b", "Ouvrir le CV"); bcv.type = "button"; bcv.addEventListener("click", function () { ouvrirCv(opts.cvId); }); cv.appendChild(bcv); }
        k3.appendChild(cv);
      }
      s3.appendChild(k3);
    }
    // ce qu'il sait faire
    if ((p.experiences || []).length || (p.activites || []).length || p.personnes_agees) {
      var s4 = sect(pr, "L'expérience", "Ce que " + qui + " sait faire"), k4 = el("div", "fs-carte fs-bloc-t");
      if (p.personnes_agees) k4.appendChild(el("p", "fs-sous", "Ouvert·e aussi à l'animation auprès des personnes âgées (EHPAD, résidences)"));
      if ((p.experiences || []).length) { k4.appendChild(el("p", "fs-sous", "Ses expériences")); var u1 = el("ul", "fa-puces"); p.experiences.forEach(function (x) { u1.appendChild(el("li", null, libelle("experiences", x))); }); k4.appendChild(u1); }
      if ((p.activites || []).length) { k4.appendChild(el("p", "fs-sous", "Ses activités et talents")); var u2 = el("ul", "fa-puces fa-puces-douces"); p.activites.forEach(function (x) { u2.appendChild(el("li", null, majuscule(x))); }); k4.appendChild(u2); }
      s4.appendChild(k4);
    }
    // où
    if (p.departement) {
      var s6 = sect(pr, "Où", "Où " + qui + " peut travailler"), lx = el("div", "fs-lx"), pts = [], k6 = el("div", "fs-carte fs-lieux");
      [p.departement].concat(mob).forEach(function (d, i) {
        var rg = el("div", "fs-rang"), t = el("div");
        t.appendChild(el("b", null, d === "france" ? "Partout en France" : (i === 0 && p.ville ? p.ville : nomDep(d))));
        t.appendChild(el("small", null, d === "france" ? "pour les séjours" : (i === 0 && p.ville ? nomDep(d) + " (" + d + ")" : "département (" + d + ")")));
        rg.appendChild(t); if (i === 0) rg.appendChild(el("span", "fs-etat", "chez lui·elle")); k6.appendChild(rg);
        if (L.centres[d]) pts.push([L.centres[d][0], L.centres[d][1], nomDep(d), i === 0 ? 1 : 0]);
      });
      k6.appendChild(el("p", "fs-note", "Points au centre de chaque département, jamais l'adresse. Fond de carte IGN (Géoplateforme)."));
      if (pts.length) { var cm = carteOu(pts, "Carte des départements où " + qui + " peut travailler"); cm.classList.add("fs-map"); lx.appendChild(cm); }
      lx.appendChild(k6); s6.appendChild(lx);
    }
    if (p.maj_le) pr.appendChild(el("p", "fs-bon", "Profil mis à jour le " + dateFr(p.maj_le) + ". Ces profils vous sont confiés pour recruter, rien d'autre : ne les copiez pas, ne les transmettez pas."));
    // le contact, qui suit
    var as = el("aside", "fs-carte sjf-reserver fa-contact");
    var ct = el("div", "fa-ct"); ct.appendChild(el("span", "fa-avatar fa-avatar-p", nom.charAt(0).toUpperCase())); var ctt = el("span"); ctt.appendChild(el("b", null, nom)); ctt.appendChild(el("small", null, [p.ville, nomDep(p.departement)].filter(Boolean).join(" · "))); ct.appendChild(ctt); as.appendChild(ct);
    var dispo = el("p", "fa-dispo"); dispo.appendChild(el("small", null, "Disponible"));
    dispo.appendChild(el("b", null, p.dispo_debut ? (p.dispo_fin ? "du " + jourMois(p.dispo_debut) + " au " + jourMois(p.dispo_fin) : "dès le " + jourMois(p.dispo_debut)) : (p.disponibilites || "Dates à voir ensemble"))); as.appendChild(dispo);
    if (opts.ecrire && p.email_contact) {
      var mail = el("a", "fs-btn fs-btn-r fs-btn-large");
      mail.href = "mailto:" + encodeURIComponent(p.email_contact).replace(/%40/g, "@") + "?subject=" + encodeURIComponent("Votre profil Fil Roug'Anim" + (structure && structure.nom ? " : " + structure.nom : ""));
      mail.appendChild(ic("l")); mail.appendChild(document.createTextNode("Écrire à " + p.prenom)); as.appendChild(mail);
    } else as.appendChild(el("span", "fs-btn fs-btn-r fs-btn-large fp-inerte", "Écrire à " + (p.prenom || "vous")));
    if (opts.favori) { opts.favori.className = "fs-btn fs-btn-b fs-btn-large fa-favori"; as.appendChild(opts.favori); }
    var ras = el("ul", "sjf-r-rassure");
    (opts.apercu ? ["Les structures vérifiées vous écrivent à l'adresse de votre profil", "Vous répondez si vous voulez", "Vous pouvez cacher votre profil à tout moment"]
                 : ["Il ou elle reçoit votre message par e-mail", "Le contrat se signe directement entre vous", "Beaucoup de candidats ont 16 ou 17 ans : restez dans un cadre professionnel"]).forEach(function (x) { var li = el("li"); li.appendChild(ic("c")); li.appendChild(document.createTextNode(x)); ras.appendChild(li); });
    as.appendChild(ras);
    g.appendChild(as);
    return f;
  }

  // l'aperçu de la page de la structure, avant la vérification
  // l'aperçu de la page structure : la même mise en page que la page en ligne (gabarits/structure.html, classes fs-*)
  function ficheStructure(d) {
    var SVG = {
      p: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5h8v2M3 12h18"/>', s: '<path d="M3 20l7-12 4 6 2-3 5 9z"/><circle cx="17" cy="6" r="2"/>',
      a: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
      c: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', b: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>' };
    function ic(k) { var sv = document.createElementNS("http://www.w3.org/2000/svg", "svg"); sv.setAttribute("viewBox", "0 0 24 24"); sv.setAttribute("aria-hidden", "true"); sv.innerHTML = SVG[k]; return sv; }
    function sect(c, sur, titre, sous) { var s = el("section", "fs-s"), t = el("div", "fs-tt"); t.appendChild(el("p", "fs-sur", sur)); t.appendChild(el("h2", null, titre)); if (sous) t.appendChild(el("p", null, sous)); s.appendChild(t); c.appendChild(s); return s; }
    function rang(p, titre, sous, lien) { var r = el("div", "fs-rang"), t = el("div"); t.appendChild(el("b", null, titre)); t.appendChild(el("small", null, sous)); r.appendChild(t); if (lien) r.appendChild(el("span", "fs-lp", lien + " →")); p.appendChild(r); }
    function coches(p, liste) { if (!liste.length) return; var ul = el("ul", "fs-coches"); liste.forEach(function (x) { var li = el("li"); li.appendChild(ic("c")); li.appendChild(document.createTextNode(x)); ul.appendChild(li); }); p.appendChild(ul); }
    var acc = d.accueils || [], ages = d.age_min != null && d.age_max != null ? (d.age_min === d.age_max ? d.age_min + " ans" : "de " + d.age_min + " à " + d.age_max + " ans") : "";
    var nat = acc.filter(function (a) { return a !== "autre"; }).map(function (a) { return libelle("accueils_st", a); });
    var type = d.type ? libelle("types", d.type) : "Structure d'animation";
    var sejours = acc.indexOf("sejours") >= 0 || acc.indexOf("mini-camps") >= 0, accueil = ["periscolaire", "extrascolaire", "accueil-de-jeunes"].some(function (a) { return acc.indexOf(a) >= 0; });
    var familles = sejours || accueil, handicap = (d.publics || []).indexOf("handicap") >= 0;
    var f = el("div", "fs fs-apercu theme-" + (d.couleur || "rouge"));
    // le haut
    var h = el("header", "fs-haut" + (d.photos && d.photos.length ? " fs-haut-photo" : "")), fd = el("div", "fs-haut-fond");
    if (d.photos && d.photos.length) fd.style.backgroundImage = "url('" + urlPhoto(d.photos[0]) + "')";
    h.appendChild(fd);
    var hi = el("div", "cadre fs-haut-in");
    hi.appendChild(el("p", "fs-exemple", "Aperçu : voici votre page telle qu'elle sera en ligne une fois la structure vérifiée."));
    var qui = el("p", "fs-qui"), lg = el("span", "fs-logo");
    if (d.logo) { var im = el("img"); im.src = urlPhoto(d.logo); im.alt = ""; lg.appendChild(im); } else lg.textContent = initiales(d.nom);
    qui.appendChild(lg); qui.appendChild(el("span", null, (d.statut ? libelle("statuts", d.statut) : type) + (d.ville ? " · " + d.ville + " (" + (d.departement || "") + ")" : "")));
    var vf = el("span", "fs-verifiee"); vf.appendChild(ic("b")); vf.appendChild(document.createTextNode("Vérifiée par Fil Roug'Anim")); qui.appendChild(vf);
    hi.appendChild(qui);
    hi.appendChild(el("h1", null, d.nom || "Votre structure"));
    hi.appendChild(el("p", "fs-accroche", d.accroche || (type + (d.ville ? " à " + d.ville : "") + (ages ? ", " + ages : "") + ".")));
    h.appendChild(hi); f.appendChild(h);
    var c = el("div", "cadre"); f.appendChild(c);
    // le ruban
    var items = [];
    if (d.offres.length || !familles) items.push(["p", d.offres.length ? "Recrute" : "Travailler ici", d.offres.length ? d.offres.length + (d.offres.length > 1 ? " offres ouvertes" : " offre ouverte") : "Pas d'offre en ce moment : envoyez votre profil", d.offres.length ? "Voir les offres" : "En savoir plus"]);
    if (sejours) items.push(["s", "Séjours", acc.indexOf("mini-camps") >= 0 ? "Mini-camps" : "Séjours de vacances", "Voir les séjours"]);
    if (accueil) items.push(["a", acc.indexOf("accueil-de-jeunes") >= 0 && acc.indexOf("periscolaire") < 0 && acc.indexOf("extrascolaire") < 0 ? "Accueil de jeunes" : "Accueil de loisirs",
      [acc.indexOf("periscolaire") >= 0 ? "Périscolaire" : null, acc.indexOf("extrascolaire") >= 0 ? "vacances" : null].filter(Boolean).join(" et ") + (ages ? " · " + ages : ""), "Voir l'accueil"]);
    var rb = el("div", "fs-ruban fs-ruban-" + Math.max(1, items.length));
    items.forEach(function (x) { var a = el("a"), k = el("span", "fs-k"), t = el("span"); k.appendChild(ic(x[0])); a.appendChild(k); t.appendChild(el("b", null, x[1])); t.appendChild(el("small", null, x[2])); t.appendChild(el("em", null, x[3] + " →")); a.appendChild(t); rb.appendChild(a); });
    c.appendChild(rb);
    // deux façons de venir
    var s1 = sect(c, "Ce qu'elle propose", familles ? "Deux façons de venir" : "Travailler avec " + (d.nom || "vous"));
    var portes = el("div", "fs-portes" + (familles ? "" : " fs-portes-1")); s1.appendChild(portes);
    var p1 = el("article", "fs-carte fs-porte"), t1 = el("div", "fs-porte-t"); t1.appendChild(el("h3", null, "Travailler avec nous")); t1.appendChild(el("small", null, "Animateurs, stagiaires BAFA, directeurs")); p1.appendChild(t1);
    d.offres.slice(0, 5).forEach(function (o) { rang(p1, o.intitule, "Dès le " + dateFr(o.debut) + " · " + libelle("contrats", o.contrat) + " · " + o.ville, "Postuler"); });
    if (!d.offres.length) p1.appendChild(el("p", "fs-vide", "Vos offres en ligne apparaîtront ici, chacune avec son bouton « Postuler »."));
    coches(p1, (d.avantages || "").split("\n").map(function (x) { return x.trim().replace(/\.$/, ""); }).filter(Boolean).slice(0, 4));
    p1.appendChild(el("span", "fs-btn fs-btn-r fs-btn-large", d.offres.length ? "Postuler avec mon profil" : "Créer mon profil gratuit"));
    portes.appendChild(p1);
    if (familles) {
      var p2 = el("article", "fs-carte fs-porte"), t2 = el("div", "fs-porte-t"); t2.appendChild(el("h3", null, "Inscrire votre enfant")); t2.appendChild(el("small", null, (ages ? majuscule(ages) + " · " : "") + "demande de place en ligne, sans frais")); p2.appendChild(t2);
      if (acc.indexOf("periscolaire") >= 0) rang(p2, "Périscolaire et mercredis", "Matins, midis, soirs et mercredis" + (d.ville ? " · " + d.ville : ""), "Demander");
      if (acc.indexOf("extrascolaire") >= 0) rang(p2, "Accueil de loisirs des vacances", "Pendant les vacances scolaires" + (d.ville ? " · " + d.ville : ""), "Demander");
      if (acc.indexOf("accueil-de-jeunes") >= 0) rang(p2, "Accueil de jeunes", "Ados, espace jeunes", "Demander");
      if (sejours) p2.appendChild(el("p", "fs-vide", "Vos séjours publiés (« Séjours et accueils ») apparaîtront ici et en cartes, avec leurs dates dans le calendrier de l'année."));
      if (handicap) coches(p2, ["Enfants en situation de handicap"]);
      p2.appendChild(el("span", "fs-btn fs-btn-b fs-btn-large", "Demander une place"));
      portes.appendChild(p2);
    }
    // une journée type
    if (d.journee && d.journee.length) {
      var sj = sect(c, "Pour se projeter", "Une journée type" + ({ mercredi: ", un mercredi", vacances: ", pendant les vacances", sejour: " en séjour", periscolaire: " au périscolaire" }[d.journee_jour] || ""), "Ce que vivent les enfants, et ce que fait l'équipe.");
      var ol = el("ol", "fs-carte fs-journee"); ol.style.setProperty("--n", d.journee.length);
      d.journee.forEach(function (m) { var li = el("li"); li.appendChild(el("i", null, m.h)); li.appendChild(el("b", null, m.t)); if (m.p) li.appendChild(el("small", null, m.p)); ol.appendChild(li); });
      sj.appendChild(ol);
    }
    // qui nous sommes
    var s2 = sect(c, "La structure", "Qui nous sommes"), pres = el("div", "fs-carte fs-pres"), tx = el("div", "fs-texte");
    (d.presentation || "Votre présentation apparaîtra ici.").split(/\n\s*\n/).forEach(function (x) { if (x.trim()) tx.appendChild(el("p", null, x.trim())); });
    if (d.projet) { tx.appendChild(el("h3", null, "Notre projet")); d.projet.split(/\n\s*\n/).forEach(function (x) { if (x.trim()) tx.appendChild(el("p", null, x.trim())); }); }
    pres.appendChild(tx);
    var dl = el("dl", "fs-bref");
    [["Ce qu'elle organise", nat.join(", ")], ["Pour qui", ages ? majuscule(ages) + (handicap ? ", enfants en situation de handicap" : "") : ""], ["Les activités", (d.activites || []).join(", ")], ["Statut", d.statut ? libelle("statuts", d.statut) : ""]].forEach(function (x) {
      if (!x[1]) return; var dv = el("div"); dv.appendChild(el("dt", null, x[0])); dv.appendChild(el("dd", null, majuscule(x[1]))); dl.appendChild(dv); });
    pres.appendChild(dl); s2.appendChild(pres);
    // qui vous accueille
    var s3 = sect(c, "Les personnes", "Qui vous accueille"), avec = d.accueil_phrase || d.nb_animateurs || d.capacite, duo = el("div", "fs-duo" + (avec ? "" : " fs-duo-1"));
    if (avec) {
      var dir = el("div", "fs-carte fs-dir" + (!paye(structure) && !adminOuvert() ? " vr-apercu" : ""));
      if (d.accueil_phrase) {
        var dt = el("div", "fs-dir-t"), ph = el("span", "fs-dir-photo");
        if (d.accueil_photo) { var im2 = el("img"); im2.src = urlPhoto(d.accueil_photo); im2.alt = ""; ph.appendChild(im2); } else ph.textContent = (d.accueil_prenom || d.nom || "?").charAt(0).toUpperCase();
        dt.appendChild(ph); var dv2 = el("div"); dv2.appendChild(el("blockquote", null, "« " + d.accueil_phrase + " »"));
        if (d.accueil_prenom || d.accueil_role) { var n = el("p", "fs-dir-n"); if (d.accueil_prenom) n.appendChild(el("b", null, d.accueil_prenom)); n.appendChild(document.createTextNode((d.accueil_prenom && d.accueil_role ? ", " + d.accueil_role.toLowerCase() : d.accueil_role || ""))); dv2.appendChild(n); }
        dt.appendChild(dv2); dir.appendChild(dt);
      }
      var eq = el("div", "fs-eq");
      [[d.nb_animateurs, "animateurs"], [d.nb_stagiaires, "stagiaires BAFA par an"], [d.capacite, "enfants accueillis au plus"]].forEach(function (x) { if (x[0]) { var e = el("div"); e.appendChild(el("b", null, String(x[0]))); e.appendChild(document.createTextNode(x[1])); eq.appendChild(e); } });
      if (eq.children.length) dir.appendChild(eq);
      duo.appendChild(dir);
    }
    var cf = el("div", "fs-carte fs-conf"); cf.appendChild(el("h3", null, "Ce qui est vérifié"));
    [["b", "Structure vérifiée à la main", "Son identifiant (SIRET, RNA ou déclaration de l'accueil) est contrôlé par Fil Roug'Anim."], ["c", "Sans commission", "Le contrat ou l'inscription se fait directement avec " + (d.nom || "vous") + "."]].forEach(function (x) {
      var it = el("div", "fs-it"), t = el("div"); it.appendChild(ic(x[0])); t.appendChild(el("b", null, x[1])); t.appendChild(el("small", null, x[2])); it.appendChild(t); cf.appendChild(it); });
    duo.appendChild(cf); s3.appendChild(duo);
    // où
    if (d.departement) {
      var s4 = sect(c, "Où", "Où elle accueille"), lx = el("div", "fs-lx");
      if (L.centres[d.departement]) { var cm = carteOu([[L.centres[d.departement][0], L.centres[d.departement][1], nomDep(d.departement), 1]], "Carte : " + nomDep(d.departement)); cm.classList.add("fs-map"); lx.appendChild(cm); }
      var li2 = el("div", "fs-carte fs-lieux"); rang(li2, d.ville || "Votre ville", type + " · " + nomDep(d.departement) + " (" + d.departement + ")");
      if (d.lieux) li2.appendChild(el("p", "fs-lieux-t", d.lieux));
      lx.appendChild(li2); s4.appendChild(lx);
    }
    c.appendChild(el("p", "fs-bon", "Sur votre page en ligne s'ajoutent aussi : la barre des sections qui suit au défilement, vos séjours en cartes, le calendrier de l'année (vacances de votre zone, accueils, séjours, offres) et les questions fréquentes."));
    return f;
  }

  var dernierFocus = null;
  function ouvrirFiche(fiche) {
    dernierFocus = document.activeElement;
    var cont = $("fiche-contenu");
    cont.textContent = "";
    cont.appendChild(fiche);
    $("fiche-voile").hidden = false;
    document.documentElement.classList.add("fiche-ouverte");
    $("fiche-voile").scrollTop = 0;
    $("fiche-fermer").focus();
    if (window.FicheFRA) window.FicheFRA.preparer(cont);
  }
  function fermerFiche() {
    $("fiche-voile").hidden = true;
    $("fiche-contenu").textContent = "";
    document.documentElement.classList.remove("fiche-ouverte");
    if (dernierFocus) dernierFocus.focus();
  }
  $("fiche-fermer").addEventListener("click", fermerFiche);
  $("fiche-voile").addEventListener("click", function (e) { if (e.target === this) fermerFiche(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("fiche-voile").hidden) fermerFiche(); });

  /* -- un profil de candidat, en ligne dans la liste d'une structure -- */
  var favoris = [];
  function boutonFavori(p, classe) {
    var f = el("button", classe);
    f.type = "button";
    var maj = function () { var oui = favoris.indexOf(p.id) >= 0; f.textContent = oui ? "★ Favori" : "☆ Mettre en favori"; f.setAttribute("aria-pressed", oui); };
    maj();
    f.addEventListener("click", async function () {
      var oui = favoris.indexOf(p.id) >= 0;
      var r = oui ? await sb.from("favoris").delete().eq("profil_id", p.id) : await sb.from("favoris").insert({ profil_id: p.id });
      if (r.error) { message(erreurLisible(r.error), true); return; }
      if (oui) favoris.splice(favoris.indexOf(p.id), 1); else favoris.push(p.id);
      maj(); tableauStructure();
      Array.prototype.forEach.call(document.querySelectorAll('[data-favori="' + p.id + '"]'), function (b) { if (b !== f) b.dispatchEvent(new CustomEvent("maj")); });
    });
    f.setAttribute("data-favori", p.id);
    f.addEventListener("maj", maj);
    return f;
  }
  function carteProfil(p, avecFavori) {
    var c = el("article", "ligne-compte profil-candidat");
    var corps = el("div");
    var tete = el("div", "pc-tete");
    var COUL = ["#3f5b4b", "#a8162a", "#8a5a2b", "#2f6f73", "#5b3f86"];
    var av = el("span", "pc-avatar", (p.prenom || "?").charAt(0).toUpperCase());
    av.style.background = COUL[((p.prenom || "").charCodeAt(0) || 0) % COUL.length];
    tete.appendChild(av);
    var tt = el("div");
    tt.appendChild(el("h3", null, p.prenom + (p.annee_naissance ? ", " + age(p.annee_naissance) + " ans" : "")));
    tt.appendChild(el("p", "pc-lieu", (p.ville ? p.ville + ", " : "") + nomDep(p.departement)));
    tete.appendChild(tt);
    corps.appendChild(tete);
    if (p.poste_recherche) corps.appendChild(el("p", "accroche-profil", p.poste_recherche));
    if (p.diplomes && p.diplomes.length) {
      var ul = el("ul", "pastilles");
      p.diplomes.forEach(function (x) { ul.appendChild(el("li", null, libelle("diplomes", x))); });
      if (p.permis_b) ul.appendChild(el("li", null, "Permis B"));
      if (p.cv_nom) ul.appendChild(el("li", null, "CV joint"));
      corps.appendChild(ul);
    }
    var dispo = [];
    if (p.dispo_debut) dispo.push((p.dispo_fin ? "du " : "à partir du ") + dateFr(p.dispo_debut) + (p.dispo_fin ? " au " + dateFr(p.dispo_fin) : ""));
    if (p.disponibilites) dispo.push(p.disponibilites);
    if (dispo.length) corps.appendChild(el("p", "petit", "Disponible : " + dispo.join(" · ")));
    if (p.recherche && p.recherche.length) corps.appendChild(el("p", "petit", "Cherche : " + p.recherche.map(function (x) { return libelle("recherche", x); }).join(", ")));
    if (p.maj_le) corps.appendChild(el("p", "petit", "Profil mis à jour le " + dateFr(p.maj_le)));
    c.appendChild(corps);
    var actions = el("div", "boutons boutons-colonne");
    var voir = el("button", "bouton-r", "Voir la fiche");
    voir.type = "button";
    voir.addEventListener("click", function () {
      ouvrirFiche(ficheProfil(p, { ecrire: true, cvId: p.cv_nom ? p.id : null, favori: avecFavori && p.id ? boutonFavori(p, "fp-bouton-second") : null }));
    });
    actions.appendChild(voir);
    var a = el("a", "bouton-texte", "Écrire");
    a.href = "mailto:" + encodeURIComponent(p.email_contact).replace(/%40/g, "@") + "?subject=" + encodeURIComponent("Votre profil Fil Roug'Anim" + (structure && structure.nom ? " : " + structure.nom : ""));
    actions.appendChild(a);
    if (avecFavori && p.id) actions.appendChild(boutonFavori(p, "bouton-texte bouton-favori"));
    c.appendChild(actions);
    return c;
  }

  /* -- candidats (structures vérifiées seulement : la base refuse les autres) -- */
  var CHAMPS_VUS = "id,prenom,departement,ville,poste_recherche,mobilite,diplomes,recherche,experiences,activites,permis_b,personnes_agees," +
                   "dispo_debut,dispo_fin,disponibilites,presentation,email_contact,maj_le,cv_nom,annee_naissance,qualifications";
  async function chargerCandidats() {
    var f = $("f-candidats");
    try { majAlerteProfils(false); } catch (e) {}
    var fav = await sb.from("favoris").select("profil_id").eq("structure_id", idEspace());
    favoris = (fav.data || []).map(function (x) { return x.profil_id; });
    var q = sb.from("profils").select(CHAMPS_VUS).eq("publie", true).eq("verifie", true);
    // un EHPAD ou une résidence voit d'abord les animateurs ouverts à l'animation auprès des personnes âgées
    if (structure && (structure.type === "ehpad" || (structure.accueils || []).indexOf("ehpad") >= 0)) q = q.order("personnes_agees", { ascending: false });
    q = q.order("maj_le", { ascending: false }).limit(100);
    if (f.dep.value) q = q.or("departement.eq." + f.dep.value + ",mobilite.cs.{" + f.dep.value + "}");
    if (f.diplome.value) q = q.contains("diplomes", [f.diplome.value]);
    if (f.cherche.value) q = q.contains("recherche", [f.cherche.value]);
    if (f.favoris.checked) q = q.in("id", favoris.length ? favoris : ["00000000-0000-0000-0000-000000000000"]);
    var r = await q;
    var liste = $("liste-candidats");
    liste.textContent = "";
    if (r.error) { liste.appendChild(el("p", "aucune", erreurLisible(r.error))); return; }
    $("compte-candidats").textContent = r.data.length ? r.data.length + " profil" + (r.data.length > 1 ? "s" : "") + (r.data.length === 100 ? " (les 100 plus récents)" : "") : "";
    if (!r.data.length) { liste.appendChild(el("p", "aucune", f.favoris.checked ? "Aucun favori pour l'instant : cliquez sur « Mettre en favori » sous un profil." : "Aucun profil ne correspond pour l'instant.")); return; }
    r.data.forEach(function (p) { liste.appendChild(carteProfil(p, true)); });
    tableauStructure();
  }

  /* -- candidatures reçues par la structure -- */
  var STATUTS = [["envoyee", "Nouvelle"], ["vue", "Vue"], ["retenue", "Retenue"], ["non-retenue", "Non retenue"]];
  var aMarquerVues = [];
  function marquerVues() {
    var l = aMarquerVues.splice(0);
    l.forEach(function (c) { if (c.statut === "envoyee") sb.from("candidatures").update({ statut: "vue" }).eq("id", c.id).then(function () { c.statut = "vue"; }); });
  }
  var recues = [];
  async function chargerCandidaturesRecues() {
    var ids = mesOffres.map(function (o) { return o.id; });
    var blocR = $("bloc-candidatures-recues"), liste = $("liste-candidatures-recues");
    if (!ids.length) { blocR.hidden = true; recues = []; return; }
    if (actif(structure) && !favoris.length) {
      var fav = await sb.from("favoris").select("profil_id").eq("structure_id", idEspace());
      favoris = (fav.data || []).map(function (x) { return x.profil_id; });
    }
    var r = await sb.from("candidatures").select("id,offre_id,message,statut,cree_le,profils(" + CHAMPS_VUS + ")")
      .in("offre_id", ids).order("cree_le", { ascending: false });
    recues = r.data || [];
    try { aFaireStructure(); } catch (e) {}
    Array.prototype.forEach.call(document.querySelectorAll("[data-nc-offre]"), function (x) {
      var n = recues.filter(function (c) { return c.offre_id === x.dataset.ncOffre; }).length; x.textContent = n ? String(n) : "–";
    });
    blocR.hidden = false;
    liste.textContent = "";
    if (r.error) { liste.appendChild(el("p", "aucune", erreurLisible(r.error))); return; }
    if (!recues.length) { liste.appendChild(el("p", "aucune", "Pas encore de candidature. Elles arrivent ici dès qu'un candidat postule à l'une de vos offres en ligne.")); return; }
    var FILTRES = [["toutes", "Toutes"], ["envoyee", "Nouvelles"], ["vue", "Vues"], ["retenue", "Retenues"], ["non-retenue", "Non retenues"]];
    var fb = $("cd-filtres"), lignes = [];
    function appliquer() {
      lignes.forEach(function (l) { l.hidden = cdFiltre !== "toutes" && l.dataset.statut !== cdFiltre; });
      fb.textContent = "";
      FILTRES.forEach(function (f) {
        var n = f[0] === "toutes" ? recues.length : recues.filter(function (c) { return c.statut === f[0]; }).length;
        var p = el("button", "ls-puce" + (cdFiltre === f[0] ? " on" : "")); p.type = "button"; p.setAttribute("aria-pressed", cdFiltre === f[0] ? "true" : "false");
        p.appendChild(document.createTextNode(f[1] + " ")); p.appendChild(el("small", null, String(n)));
        p.addEventListener("click", function () { cdFiltre = f[0]; appliquer(); });
        fb.appendChild(p);
      });
    }
    recues.forEach(function (c) {
      var offre = mesOffres.filter(function (o) { return o.id === c.offre_id; })[0];
      var ligne = el("div", "cd-ligne"); ligne.dataset.statut = c.statut;
      var haut = el("div", "cd-haut");
      haut.appendChild(carteProfil(c.profils || { prenom: "Candidat" }, actif(structure)));
      var info = el("div", "cd-info");
      info.appendChild(el("b", null, offre ? offre.intitule : "Offre supprimée"));
      info.appendChild(el("small", null, "reçue " + ilYa(c.cree_le)));
      haut.appendChild(info);
      var sel = el("select", "statut-select");
      sel.setAttribute("aria-label", "Statut de la candidature");
      STATUTS.forEach(function (st) { var o = el("option", null, st[1]); o.value = st[0]; sel.appendChild(o); });
      sel.value = c.statut;
      sel.addEventListener("change", async function () {
        var u = await sb.from("candidatures").update({ statut: sel.value }).eq("id", c.id);
        if (u.error) message(erreurLisible(u.error), true); else { c.statut = sel.value; ligne.dataset.statut = sel.value; appliquer(); tableauStructure(); }
      });
      haut.appendChild(sel);
      ligne.appendChild(haut);
      if (c.message) ligne.appendChild(el("p", "cd-message", "« " + c.message + " »"));
      var det = el("details", "cd-reponses"); det.appendChild(el("summary", null, "Répondre avec un modèle")); det.appendChild(reponsesTypes(c, offre));
      ligne.appendChild(det);
      liste.appendChild(ligne); lignes.push(ligne);
      if (c.statut === "envoyee") {
        // vue par la structure seulement quand elle ouvre vraiment la page « Candidatures » : le candidat voit alors « vue »
        aMarquerVues.push(c);
        if (ongletActuel["v-structure"] === "candidats") marquerVues();
      }
    });
    appliquer();
  }
  var cdFiltre = "toutes";

  // les réponses toutes prêtes aux candidats (avec l'abonnement) : un clic ouvre la messagerie, le message est prêt
  var REPONSES = [
    ["Proposer un entretien", "Votre candidature : on se rencontre ?",
     "Bonjour {prenom},\n\nMerci pour votre candidature au poste « {poste} » chez {structure}. Votre profil nous intéresse : seriez-vous disponible pour un entretien (sur place ou par téléphone) dans les prochains jours ?\n\nVoici nos disponibilités : \n\nÀ très vite,\n{structure}", "retenue"],
    ["Confirmer le stage pratique", "Votre stage pratique BAFA chez {structure}",
     "Bonjour {prenom},\n\nBonne nouvelle : nous vous accueillons pour votre stage pratique BAFA ({poste}).\n\nPour préparer votre arrivée, pouvez-vous nous envoyer : votre numéro d'inscription BAFA (jeunes.gouv.fr), une pièce d'identité et vos disponibilités exactes ?\n\nNous vous enverrons ensuite le projet pédagogique et le planning.\n\nÀ bientôt,\n{structure}", "retenue"],
    ["Demander des précisions", "Votre candidature : une question",
     "Bonjour {prenom},\n\nMerci pour votre candidature au poste « {poste} ». Avant d'aller plus loin, pouvez-vous nous préciser vos disponibilités exactes et votre expérience avec ce public ?\n\nMerci et à bientôt,\n{structure}", null],
    ["Répondre non, poliment", "Votre candidature chez {structure}",
     "Bonjour {prenom},\n\nMerci pour l'intérêt que vous portez à {structure} et pour votre candidature au poste « {poste} ». Nous avons retenu un autre profil pour cette fois.\n\nVotre profil reste sur Fil Roug'Anim : nous n'hésiterons pas à revenir vers vous pour une prochaine saison.\n\nBonne continuation,\n{structure}", "non-retenue"]];
  function reponsesTypes(c, offre) {
    var d = el("div", "reponses-types");
    d.appendChild(el("span", "reponses-t", "Répondre avec un modèle :"));
    var p = c.profils || {}, email = p.email_contact || "";
    REPONSES.forEach(function (r) {
      var rempl = function (t) { return t.replace(/\{prenom\}/g, p.prenom || "").replace(/\{poste\}/g, offre ? offre.intitule : "").replace(/\{structure\}/g, (structure && structure.nom) || ""); };
      if (!actif(structure) && !adminOuvert()) { var b = el("button", "reponse-type reponse-verrou", r[0]); b.type = "button"; b.title = "Avec l'abonnement"; b.dataset.ongletVers = "abonnement"; d.appendChild(b); return; }
      var a = el("a", "reponse-type", r[0]);
      a.href = "mailto:" + email + "?subject=" + encodeURIComponent(rempl(r[1])) + "&body=" + encodeURIComponent(rempl(r[2]));
      if (r[3]) a.addEventListener("click", function () { sb.from("candidatures").update({ statut: r[3] }).eq("id", c.id).then(function () { c.statut = r[3]; }); });
      d.appendChild(a);
    });
    if (!actif(structure) && !adminOuvert()) d.appendChild(el("span", "reponses-abo", "avec l'abonnement"));
    return d;
  }

  /* -- tableaux de bord -- */
  function tuile(conteneur, chiffre, texte, cible) {
    var a = el("a", "tuile");
    a.href = "#" + cible;
    a.appendChild(el("b", null, String(chiffre)));
    a.appendChild(el("span", null, texte));
    conteneur.appendChild(a);
  }
  var tableauEnCours = false;
  async function tableauStructure() {
    if (!structure || tableauEnCours) return;
    tableauEnCours = true;
    if (!recues.length && mesOffres.length && !tableauStructure.fait) { tableauStructure.fait = true; await chargerCandidaturesRecues(); }
    var t = $("tuiles-structure");
    t.textContent = "";
    var enLigne = mesOffres.filter(function (o) { return o.publiee && o.expire_le >= aujourdhui(); }).length;
    var nouvelles = recues.filter(function (c) { return c.statut === "envoyee"; }).length;
    tuile(t, enLigne, enLigne > 1 ? "offres en ligne" : "offre en ligne", "bloc-offres");
    tuile(t, recues.length, (recues.length > 1 ? "candidatures" : "candidature") + (nouvelles ? " dont " + nouvelles + " nouvelle" + (nouvelles > 1 ? "s" : "") : ""), "bloc-candidatures-recues");
    if (actif(structure)) tuile(t, demandesRecues.length, demandesRecues.length > 1 ? "demandes reçues" : "demande reçue", "bloc-demandes-recues");
    if (actif(structure)) tuile(t, favoris.length, favoris.length > 1 ? "favoris" : "favori", "bloc-candidats");
    tableauEnCours = false;
    pastille("offres", enLigne);
    pastille("candidats", nouvelles);
    pastille("demandes", demandesRecues.length);
    pastille("abonnement", false);   // la formule gratuite n'est pas une alerte
    majVide("v-structure");
    try { aFaire2(); activite2(); } catch (e) {}
    apercuStructure();
    try { majEntete("v-structure"); } catch (err) {}
  }


  /* -- le tableau de bord de la structure : vues, clics, offres les plus vues, secteur, conseils -- */
  var tbJours = 30;
  Array.prototype.forEach.call(document.querySelectorAll("#bloc-tableau [data-jours]"), function (b) {
    b.addEventListener("click", function () {
      tbJours = parseInt(b.dataset.jours, 10);
      Array.prototype.forEach.call(document.querySelectorAll("#bloc-tableau [data-jours]"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      tableauDeBord();
    });
  });
  function jourIso(d) { return d.toISOString().slice(0, 10); }
  // « À faire aujourd'hui » : trois tuiles et une ligne d'état (comme les tableaux de bord des applis pros)
  var ICO_T = {
    candidats: '<circle cx="9" cy="8" r="3"/><path d="M3 20c.8-3.4 3.2-5 6-5s5.2 1.6 6 5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 15c2.4 0 4.2 1.3 5 4"/>',
    demandes: '<path d="M4 12l16-8-6 16-2-6z"/>',
    offres: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/>',
    profil: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    candidatures: '<path d="M5 12l5 5 9-10"/>'
  };
  function tuileApp(conteneur, ico, titre, n, sous, vers, ton) {
    var b = el("button", "tb-tuile" + (ton ? " tb-tuile-" + ton : ""));
    b.type = "button"; if (vers) b.dataset.ongletVers = vers;
    var i = el("span", "tb-ic"); i.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICO_T[ico] + "</svg>";
    var t = el("span", "tb-t-texte"); t.appendChild(el("b", null, titre)); t.appendChild(el("small", null, sous));
    b.appendChild(i); b.appendChild(t); b.appendChild(el("span", "tb-n", String(n)));
    conteneur.appendChild(b);
  }
  function etatApp(p, ok, texte) {
    p.textContent = ""; p.className = "tb-etat " + (ok ? "tb-etat-ok" : "tb-etat-alerte");
    p.appendChild(el("span", "tb-etat-ic", ok ? "✓" : "!")); p.appendChild(el("span", null, texte));
  }
  // le tableau de bord en 3 zones : ce qui attend une action, 4 chiffres, l'activité récente
  function ilYa(iso) {
    var j = Math.round((new Date(aujourdhui()) - new Date(String(iso).slice(0, 10))) / 864e5);
    return j <= 0 ? "aujourd'hui" : j === 1 ? "hier" : j < 30 ? "il y a " + j + " j" : dateFr(String(iso).slice(0, 10));
  }
  function lienOnglet(texte, vers) { var b = el("button", "tb2-lien", texte + " →"); b.type = "button"; b.dataset.ongletVers = vers; return b; }
  function aFaire2() {
    var box = $("tb2-afaire"); if (!box || !structure) return;
    box.textContent = "";
    var st = structure, auj = aujourdhui(), items = [];
    var enLigne = mesOffres.filter(function (o) { return o.publiee && o.expire_le >= auj; });
    var nouvelles = recues.filter(function (c) { return c.statut === "envoyee"; });
    if (!st.verifiee) items.push(["attente", "Vérification de votre structure en cours", "En général sous 2 jours ouvrés : votre page et votre offre seront en ligne juste après.", null]);
    if (demandesRecues.length) items.push(["chaud", demandesRecues.length + (demandesRecues.length > 1 ? " demandes d'animateurs reçues" : " demande d'animateur reçue"), "Vous n'êtes que 3 structures au plus à les recevoir : répondez vite.", "demandes", "Lire"]);
    if (nouvelles.length) items.push(["chaud", nouvelles.length + (nouvelles.length > 1 ? " nouvelles candidatures" : " nouvelle candidature"),
      nouvelles.slice(0, 3).map(function (c) { return (c.profils && c.profils.prenom) || "Un candidat"; }).join(", ") + " : donnez-leur une réponse.", "candidats", "Voir"]);
    enLigne.filter(function (o) { return (new Date(o.expire_le) - new Date(auj)) / 864e5 <= 7; }).forEach(function (o) {
      items.push(["alerte", "Votre offre « " + o.intitule + " » expire le " + dateFr(o.expire_le), "Prolongez-la pour qu'elle reste en ligne.", "offres", "Prolonger"]);
    });
    if (st.verifiee && !enLigne.length) items.push(["conseil", "Publiez votre première offre", "Elle paraît sur le site et dans l'alerte du lundi des animateurs de votre secteur.", "offres", "Publier"]);
    var manque = [[!!st.logo, "votre logo"], [(st.photos || []).length >= 3, "3 photos"], [!!(st.projet && st.projet.length > 80), "votre projet"], [!!st.avantages, "ce que vous offrez à l'équipe"], [!!st.presentation, "une présentation"]];
    var faits = manque.filter(function (m) { return m[0]; }).length;
    if (faits < manque.length) items.push(["conseil", "Votre page est remplie à " + Math.round(faits / manque.length * 100) + " %",
      "Ajoutez " + manque.filter(function (m) { return !m[0]; }).map(function (m) { return m[1]; }).slice(0, 2).join(" et ") + " : les pages complètes reçoivent plus de candidatures.", "page", "Compléter"]);
    if (st.verifiee && !paye(st) && !adminOuvert()) items.push(["conseil", "Recevez les demandes des animateurs de votre secteur", "Avec l'abonnement ou le Pass recrutement, elles arrivent chez vous, avec leur profil complet.", "abonnement", "Voir"]);
    $("tb2-nb").textContent = items.length ? items.length + (items.length > 1 ? " actions" : " action") : "";
    if (!items.length) { box.appendChild(el("p", "tb2-vide", "Rien à faire pour l'instant : tout est à jour.")); return; }
    items.forEach(function (x) {
      var l = el("div", "tb2-ligne"); l.appendChild(el("i", "tb2-pt tb2-" + x[0]));
      var t = el("div"); t.appendChild(el("b", null, x[1])); t.appendChild(el("small", null, x[2])); l.appendChild(t);
      if (x[3]) l.appendChild(lienOnglet(x[4], x[3]));
      box.appendChild(l);
    });
  }
  function chiffres2(somme, d0, dA) {
    var box = $("tb2-chiffres"); if (!box || !structure) return;
    box.textContent = "";
    var auj = aujourdhui(), enLigne = mesOffres.filter(function (o) { return o.publiee && o.expire_le >= auj; });
    var bientot = enLigne.filter(function (o) { return (new Date(o.expire_le) - new Date(auj)) / 864e5 <= 7; }).length;
    var nouvelles = recues.filter(function (c) { return c.statut === "envoyee"; }).length;
    function evol(types) { var n = somme(types, d0), p = somme(types, dA, d0); return [n, p ? Math.round((n - p) / p * 100) : null]; }
    var vp = evol(["page"]), vo = evol(["offre"]);
    [["Vues de votre page · " + tbJours + " j", vp[0], vp[1], null, ["page"]], ["Vues de vos offres · " + tbJours + " j", vo[0], vo[1], null, ["offre"]],
     ["Candidatures", recues.length, null, nouvelles ? "dont " + nouvelles + (nouvelles > 1 ? " nouvelles" : " nouvelle") : recues.length ? "toutes lues" : "aucune pour l'instant"],
     ["Offres en ligne", enLigne.length, null, bientot ? bientot + (bientot > 1 ? " expirent" : " expire") + " cette semaine" : enLigne.length ? "rien n'expire cette semaine" : "la première est gratuite"]
    ].forEach(function (c) {
      var d = el("div", "tb2-chiffre"); d.appendChild(el("p", "tb2-l", c[0])); d.appendChild(el("p", "tb2-v", Number(c[1]).toLocaleString("fr-FR")));
      var sous = el("p", "tb2-s");
      if (c[3]) sous.textContent = c[3];
      else if (c[2] !== null) { sous.appendChild(el("span", c[2] >= 0 ? "tb2-hausse" : "tb2-baisse", (c[2] >= 0 ? "+" : "") + c[2] + " %")); sous.appendChild(document.createTextNode(" sur la période d'avant")); }
      else sous.textContent = pageEnLigne(structure) ? "nouveau" : "dès que votre page est en ligne";
      d.appendChild(sous);
      // la petite courbe jour par jour, sous le chiffre (effets.js la dessine)
      if (c[4]) {
        var jour = new Date(d0 + "T12:00:00"), serie = [];
        for (var k = 0; k < tbJours; k++) { var j1 = jourIso(jour); jour.setDate(jour.getDate() + 1); serie.push(somme(c[4], j1, jourIso(jour))); }
        d.dataset.serie = serie.join(",");
        if (window.fraMiniCourbe) d.insertBefore(window.fraMiniCourbe(serie), sous);
      }
      box.appendChild(d);
    });
  }
  function activite2() {
    var box = $("tb2-activite"); if (!box || !structure) return;
    box.textContent = "";
    var auj = aujourdhui(), act = [];
    var ETAT = { envoyee: ["Nouvelle", "rouge"], vue: ["Vue", "gris"], retenue: ["Retenue", "vert"], "non-retenue": ["Non retenue", "gris"] };
    recues.forEach(function (c) {
      var o = mesOffres.filter(function (x) { return x.id === c.offre_id; })[0], p = c.profils || {};
      act.push({ d: c.cree_le, type: ["Candidature", "gris"], qui: p.prenom || "Un candidat", sous: o ? o.intitule : "", lieu: p.ville ? p.ville + (p.departement ? " (" + p.departement + ")" : "") : (p.departement || ""),
                 etat: ETAT[c.statut] || [c.statut, "gris"], vers: "candidats", act: "Voir" });
    });
    demandesRecues.forEach(function (d) {
      act.push({ d: d.cree_le, type: ["Demande", "rose"], qui: libelle("postes", d.poste), sous: d.prenom || "", lieu: (d.ville ? d.ville + " " : "") + "(" + d.departement + ")",
                 etat: ["Reçue", "rouge"], vers: "demandes", act: "Lire" });
    });
    mesOffres.forEach(function (o) {
      var enL = o.publiee && o.expire_le >= auj;
      act.push({ d: o.cree_le || o.debut, type: ["Offre", "vert"], qui: o.intitule, sous: enL ? "en ligne jusqu'au " + dateFr(o.expire_le) : o.expire_le < auj ? "expirée" : "en pause",
                 lieu: o.ville ? o.ville + " (" + o.departement + ")" : "", etat: enL ? ["En ligne", "vert"] : ["Hors ligne", "gris"], vers: "offres", act: "Modifier" });
    });
    act.sort(function (a, b) { return String(b.d).localeCompare(String(a.d)); });
    if (!act.length) { box.appendChild(el("p", "tb2-vide", "Pas encore d'activité : publiez une offre pour recevoir vos premières candidatures.")); return; }
    var t = el("div", "tb2-table");
    var h = el("div", "tb2-rang tb2-entete"); ["Quoi", "Qui", "Lieu", "Quand", "État", ""].forEach(function (x) { h.appendChild(el("span", null, x)); }); t.appendChild(h);
    act.slice(0, 6).forEach(function (x) {
      var r = el("div", "tb2-rang");
      r.appendChild(el("span", null)).appendChild(el("em", "tb2-tag tb2-tag-" + x.type[1], x.type[0]));
      var q = el("span", "tb2-qui"); q.appendChild(el("b", null, x.qui)); if (x.sous) q.appendChild(el("small", null, x.sous)); r.appendChild(q);
      r.appendChild(el("span", "tb2-doux", x.lieu || "")); r.appendChild(el("span", "tb2-doux", ilYa(x.d)));
      r.appendChild(el("span", null)).appendChild(el("em", "tb2-etat tb2-etat-" + x.etat[1], x.etat[0]));
      var a = el("span", "tb2-fin"); a.appendChild(lienOnglet(x.act, x.vers)); r.appendChild(a);
      t.appendChild(r);
    });
    box.appendChild(t);
  }
  function aFaireStructure() {
    try { aFaire2(); activite2(); } catch (e) {}
    var box = $("tb-tuiles"); if (!box || !structure) return;
    box.textContent = "";
    var auj = aujourdhui();
    var enLigne = mesOffres.filter(function (o) { return o.publiee && o.expire_le >= auj; });
    var bientot = enLigne.filter(function (o) { return (new Date(o.expire_le) - new Date(auj)) / 864e5 <= 7; }).length;
    var nouvelles = recues.filter(function (c) { return c.statut === "envoyee"; }).length;
    tuileApp(box, "candidats", "Candidatures", nouvelles, nouvelles ? (nouvelles > 1 ? "nouvelles à lire" : "nouvelle à lire") : (recues.length ? recues.length + " reçue" + (recues.length > 1 ? "s" : "") + " en tout" : "Aucune pour l'instant"), "candidats", nouvelles ? "chaud" : null);
    tuileApp(box, "demandes", "Demandes", demandesRecues.length, demandesRecues.length ? "Répondez vite : vous êtes 3 au plus" : "Aucune demande", "demandes", demandesRecues.length ? "chaud" : null);
    tuileApp(box, "offres", "Offres en ligne", enLigne.length, bientot ? bientot + (bientot > 1 ? " expirent" : " expire") + " cette semaine" : enLigne.length ? "Rien n'expire cette semaine" : "Publiez votre première offre", "offres", bientot ? "alerte" : null);
    var reste = (nouvelles ? 1 : 0) + (demandesRecues.length ? 1 : 0) + (bientot ? 1 : 0);
    if (!structure.verifiee) etatApp($("tb-etat"), false, "Nous vérifions votre structure (en général sous 2 jours ouvrés). Votre page et votre offre seront en ligne juste après.");
    else if (!paye(structure)) etatApp($("tb-etat"), true, "Votre page est en ligne, gratuitement. Passez à l'abonnement pour recevoir les demandes des animateurs de votre secteur.");
    else etatApp($("tb-etat"), !reste, reste ? "Quelques réponses vous attendent : un candidat contacté vite accepte plus souvent." : "Rien en attente : votre page et vos offres sont en ligne, tout est à jour.");
  }
  async function tableauDeBord() {
    if (!structure) return;
    aFaireStructure();
    var J = tbJours, auj = new Date(aujourdhui() + "T12:00:00");
    var debut = new Date(auj); debut.setDate(debut.getDate() - J + 1);
    var avant = new Date(debut); avant.setDate(avant.getDate() - J);
    var r = await sb.rpc("mes_stats", { jours: J * 2 });
    var lignes = (r && r.data) || [];
    var d0 = jourIso(debut), dA = jourIso(avant);
    function somme(types, depuis, jusque) {
      return lignes.filter(function (l) { return types.indexOf(l.type) >= 0 && l.jour >= depuis && (!jusque || l.jour < jusque); })
        .reduce(function (a, l) { return a + l.n; }, 0);
    }
    var CH = [["page", ["page"], "vues de votre page"], ["offre", ["offre"], "vues de vos offres"],
              ["postuler", ["clic_candidater", "clic_email"], "clics pour postuler"], ["site", ["clic_site"], "clics vers votre site"]];
    var box = $("tb-chiffres"); box.textContent = "";
    CH.forEach(function (c) {
      var n = somme(c[1], d0), p = somme(c[1], dA, d0);
      var t = el("div", "tb-chiffre");
      t.appendChild(el("b", null, n.toLocaleString("fr-FR")));
      t.appendChild(el("span", null, c[2]));
      if (p || n) {
        var ev = p ? Math.round((n - p) / p * 100) : null;
        t.appendChild(el("small", ev === null ? "tb-neutre" : ev >= 0 ? "tb-hausse" : "tb-baisse", ev === null ? "nouveau" : (ev >= 0 ? "+" : "") + ev + " % sur la période d'avant"));
      }
      box.appendChild(t);
    });
    // le graphe, jour par jour
    var g = $("tb-graphe"); g.textContent = "";
    var parJour = {}, max = 0;
    lignes.forEach(function (l) { if ((l.type === "page" || l.type === "offre") && l.jour >= d0) parJour[l.jour] = (parJour[l.jour] || 0) + l.n; });
    for (var i = 0; i < J; i++) { var d = new Date(debut); d.setDate(d.getDate() + i); max = Math.max(max, parJour[jourIso(d)] || 0); }
    for (i = 0; i < J; i++) {
      var dd = new Date(debut); dd.setDate(dd.getDate() + i);
      var v = parJour[jourIso(dd)] || 0, barre = el("span", "tb-barre");
      barre.style.height = (max ? Math.max(3, Math.round(v / max * 100)) : 3) + "%";
      barre.title = dd.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) + " : " + v + " vue" + (v > 1 ? "s" : "");
      if (!v) barre.classList.add("tb-zero");
      g.appendChild(barre);
    }
    g.setAttribute("aria-label", "Vues par jour sur " + J + " jours : " + somme(["page", "offre"], d0) + " au total");
    try { chiffres2(somme, d0, dA); } catch (e) {}
    var estEnLigne = pageEnLigne(structure);
    $("tb-sous").textContent = estEnLigne ? "Les vues de votre page et de vos offres, et les clics des candidats, sur " + J + " jours." :
      "Les chiffres commencent dès que votre page est en ligne (après notre vérification).";
    // les offres les plus vues
    var ol = $("tb-offres"); ol.textContent = "";
    var vuesOffre = {};
    lignes.forEach(function (l) { if (l.type === "offre" && l.jour >= d0) vuesOffre[l.offre_id] = (vuesOffre[l.offre_id] || 0) + l.n; });
    var classees = mesOffres.map(function (o) { return { o: o, n: vuesOffre[o.id] || 0 }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 5);
    if (!classees.length) ol.appendChild(el("li", "tb-vide", "Pas encore d'offre : publiez-en une pour la voir ici."));
    classees.forEach(function (x) { var li = el("li"); li.appendChild(el("span", null, x.o.intitule)); li.appendChild(el("b", null, x.n + " vue" + (x.n > 1 ? "s" : ""))); ol.appendChild(li); });
    // le secteur : les animateurs inscrits dans le département
    var sec = $("tb-secteur"); sec.textContent = "";
    carteActualites(sec.closest(".tb-col") || sec.parentNode.parentNode, "structures");
    var rp = await sb.rpc("profils_resume", { dep: structure.departement, n: 100 });
    var nb = ((rp && rp.data) || []).length;
    var p1 = el("p"); p1.appendChild(el("b", null, nb + (nb === 100 ? "+" : ""))); p1.appendChild(el("span", null, " animateur" + (nb > 1 ? "s" : "") + " dans votre département ou prêt" + (nb > 1 ? "s" : "") + " à y travailler"));
    sec.appendChild(p1);
    var p2 = el("p"); p2.appendChild(el("b", null, String(demandesRecues.length))); p2.appendChild(el("span", null, " demande" + (demandesRecues.length > 1 ? "s" : "") + " de l'annuaire inversé reçue" + (demandesRecues.length > 1 ? "s" : "")));
    sec.appendChild(p2);
    if (actif(structure)) { var a = el("button", "tb-lien", "Voir les profils →"); a.type = "button"; a.dataset.ongletVers = "candidats"; sec.appendChild(a); }
    else if (!adminOuvert()) {
      // formule gratuite : ce que l'abonnement apporterait, avec le vrai nombre de demandes du secteur
      p2.remove();
      var rd = await sb.rpc("demandes_du_secteur"), nd = (rd && !rd.error && rd.data) || 0;
      var pr = el("div", "tb-premium");
      pr.appendChild(el("p", "tb-premium-n", String(nd)));
      pr.appendChild(el("p", null, nd ? (nd > 1 ? "animateurs ont décrit" : "animateur a décrit") + " le poste qu'ils cherchent dans votre secteur ces 2 derniers mois. Avec l'abonnement, leurs demandes arrivent chez vous, avec leur profil complet."
                                       : "Avec l'abonnement, les demandes des animateurs de votre secteur arrivent chez vous, avec leur profil complet, et vos offres sont illimitées."));
      var bp = el("button", "tb-lien", "Voir l'abonnement →"); bp.type = "button"; bp.dataset.ongletVers = "abonnement"; pr.appendChild(bp);
      sec.appendChild(pr);
    }
    conseilsStructure();
  }
  function conseilsStructure() {
    var ul = $("tb-conseils"); ul.textContent = "";
    var st = structure, ok = 0, tout = 0;
    function conseil(fait, texte, cible, lienTexte) {
      tout++; if (fait) { ok++; return; }
      var li = el("li", "tb-a-faire");
      li.appendChild(el("span", null, texte));
      if (!fait && cible) { var a = el("a", null, lienTexte || "Le faire"); a.href = cible; if (/^http|^\//.test(cible)) { a.target = "_blank"; a.rel = "noopener"; } li.appendChild(a); }
      ul.appendChild(li);
    }
    var enLigne = mesOffres.filter(function (o) { return o.publiee && o.expire_le >= aujourdhui(); });
    var bientot = enLigne.filter(function (o) { return (new Date(o.expire_le) - new Date(aujourdhui())) / 864e5 <= 7; });
    conseil(!!st.logo, "Ajoutez votre logo : votre carte se reconnaît dans la liste.", "#bloc-structure");
    conseil((st.photos || []).length >= 3, "Mettez au moins 3 photos (locaux, activités, équipe) : les jeunes veulent voir où ils vont.", "#bloc-structure");
    conseil(!!(st.projet && st.projet.length > 80), "Racontez votre projet en quelques lignes : c'est ce qui vous distingue.", "#bloc-structure");
    conseil(!!st.avantages, "Listez ce que vous offrez (préparation payée, repas, BAFA financé…).", "#bloc-structure");
    conseil(enLigne.length > 0, "Publiez au moins une offre : elle apparaît sur la page des offres et sur votre page.", "#bloc-offres", "Publier une offre");
    conseil(!enLigne.some(function (o) { return !o.remuneration_montant; }), "Indiquez la rémunération dans chaque offre : c'est la première question des candidats.", "#bloc-offres", "Compléter mes offres");
    conseil(!bientot.length, bientot.length ? "Une offre expire dans moins de 7 jours : prolongez-la si vous recrutez encore." : "Vos offres ne sont pas sur le point d'expirer.", "#bloc-offres", "Voir mes offres");
    if (demandesRecues.length) conseil(false, "Répondez aux demandes de l'annuaire inversé : chacune n'est envoyée qu'à 3 structures.", "#bloc-demandes-recues", "Voir les demandes");
    $("tb-score").textContent = ok + " sur " + tout;
    $("tb-progres").style.width = Math.round(ok / tout * 100) + "%";
    if (ok === tout) ul.appendChild(el("li", "tb-fait", "Tout est fait : votre page est complète."));
    // le conseil du moment, selon le mois et le type de structure
    var m = new Date().getMonth() + 1, type = st.type || "";
    var saison = m >= 2 && m <= 4 ? ["C'est le moment de publier vos offres d'été : les animateurs signent au printemps.", "#guide-reussir-son-recrutement"]
      : m === 5 || m === 6 ? [type === "periscolaire" ? "Recrutez maintenant votre équipe périscolaire de la rentrée." : "Bouclez l'équipe d'été et pensez déjà au périscolaire de la rentrée.", "#guide-reussir-son-recrutement"]
      : m === 7 || m === 8 ? ["Faites le bilan avec chaque animateur et reproposez dès maintenant un poste pour l'été prochain.", "#guide-reussir-son-recrutement"]
      : m === 9 ? ["Faites le point sur les aides de l'année avec votre conseiller CAF et votre SDJES.", "#guide-aides-pour-recruter"]
      : m === 10 || m === 11 ? ["Publiez vos offres pour les vacances d'hiver, et pensez à un apprenti BPJEPS pour l'an prochain.", "#guide-recruter-un-apprenti"]
      : ["Préparez les vacances de printemps, et accueillez les stagiaires BAFA qui sortent de formation générale.", "#guide-accueillir-un-stagiaire-bafa"];
    if (type === "sejours" && m >= 1 && m <= 4) saison = ["Séjours d'été : cherchez vos surveillants de baignade dès maintenant, ils partent vite.", "#guide-reussir-son-recrutement"];
    var li = el("li", "tb-moment"); li.appendChild(el("span", null, saison[0]));
    var a = el("a", null, "Le guide"); a.href = saison[1]; li.appendChild(a);
    ul.insertBefore(li, ul.firstChild);
  }


  /* -- les ressources des structures abonnées (guides, conseils) : seulement dans la base, que la base
        ne donne qu'au compte d'une structure à l'abonnement en cours ; les outils s'ouvrent ici, en fenêtre -- */
  var ressources = null;
  async function chargerRessources() {
    var r = await sb.from("ressources_structures").select("slug,type,titre,court,resume,html,ordre,maj").order("ordre");
    ressources = r.error ? [] : (r.data || []);
    var conseils = ressources.filter(function (x) { return x.type === "conseil"; });
    var ol = $("liste-conseils"); ol.textContent = "";
    if (conseils.length) {
      var semaine = Math.floor(Date.now() / (7 * 864e5)) % conseils.length;
      conseils.slice(semaine).concat(conseils.slice(0, semaine)).forEach(function (c, k) {
        var li = el("li", k === 0 ? "co-c-semaine" : null); li.appendChild(el("b", null, c.titre)); li.appendChild(el("span", null, c.html)); ol.appendChild(li);
      });
    }
    $("bloc-conseils").hidden = !conseils.length;
    var ul = $("liste-guides"); ul.textContent = "";
    ressources.filter(function (x) { return x.type === "guide"; }).forEach(function (g) {
      var li = el("li"), a = el("a"); a.href = "#guide-" + g.slug;
      var t = el("span", "bo-t"); t.appendChild(el("b", null, g.court || g.titre)); t.appendChild(el("span", null, g.resume || "")); a.appendChild(t);
      a.appendChild(el("span", "bo-go", "→")); li.appendChild(a); ul.appendChild(li);
    });
    if (!ul.children.length) ul.appendChild(el("li", "tb-vide", r.error ? "Les guides n'ont pas pu être chargés : réessayez dans un instant." : "Les guides arrivent bientôt."));
  }
  function ouvrirGuide(slug) {
    var g = (ressources || []).filter(function (x) { return x.type === "guide" && x.slug === slug; })[0];
    if (!g) { allerA("bloc-outils"); return; }
    var art = el("article", "co-guide texte");
    art.appendChild(el("p", "co-e-sur", "Guide · réservé aux structures abonnées"));
    art.appendChild(el("h1", null, g.titre));
    if (g.maj) art.appendChild(el("p", "petit", "Mis à jour le " + dateFr(g.maj)));
    var corps = el("div"); corps.innerHTML = g.html;   // écrit par Fil Roug'Anim dans la base, que personne d'autre ne peut modifier
    Array.prototype.forEach.call(corps.querySelectorAll('a[href^="/"], a[href^="http"]'), function (a) { a.target = "_blank"; a.rel = "noopener"; });
    art.appendChild(corps);
    ouvrirFiche(art);
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#guide-"], a[href^="#outil-"]');
    if (!a) return;
    e.preventDefault();
    var h = a.getAttribute("href").slice(1);
    if (!adminOuvert() && (!structure || !paye(structure))) { allerA("bloc-outils-verrou"); return; }
    if (h.indexOf("guide-") === 0) ouvrirGuide(h.slice(6)); else ouvrirOutil(h.slice(6));
  });
  function ouvrirOutil(nom) {
    var smic = 12.51, coef = 4.30, minimum = Math.round(smic * coef * 100) / 100;
    var euros = function (x) { return x.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €"; };
    var art = el("article", "co-outil");
    art.appendChild(el("p", "co-e-sur", "Outil · réservé aux structures abonnées"));
    var f = el("form", "formulaire"), res = el("div", "carte-compte resultat"); res.setAttribute("aria-live", "polite");
    f.addEventListener("submit", function (e) { e.preventDefault(); });
    function champ(lib, nom2, type, val, opts) {
      var l = el("label", "champ" + (opts && opts.large ? " champ-large" : "")); l.appendChild(el("span", null, lib));
      var i;
      if (type === "select") { i = el("select"); opts.liste.forEach(function (o) { var op = el("option", null, o[1]); op.value = o[0]; i.appendChild(op); }); }
      else if (type === "textarea") { i = el("textarea"); i.rows = 3; }
      else { i = el("input"); i.type = type; if (type === "number") { i.min = "0"; i.step = "any"; i.inputMode = "decimal"; } }
      i.name = nom2; if (val != null) i.value = val; if (opts && opts.ph) i.placeholder = opts.ph;
      l.appendChild(i); return l;
    }
    function n(k) { var v = parseFloat(String(f.elements[k].value).replace(",", ".")); return isNaN(v) || v < 0 ? 0 : v; }
    var g2 = el("div", "champs-2");
    if (nom === "annonce") {
      art.appendChild(el("h1", null, "Écrire son annonce"));
      art.appendChild(el("p", "petit", "Remplissez les cases : l'annonce s'écrit dans l'ordre où les jeunes la lisent. Copiez-la, puis publiez-la dans « Mes offres »."));
      g2.appendChild(champ("Le poste", "poste", "select", null, { liste: [["Animateur ou animatrice BAFA", "Animateur BAFA"], ["Animateur ou animatrice stagiaire BAFA", "Stagiaire BAFA"], ["Directeur ou directrice adjoint(e)", "Directeur adjoint"], ["Directeur ou directrice", "Directeur"], ["Surveillant ou surveillante de baignade", "Surveillant de baignade"], ["Animateur ou animatrice périscolaire", "Animateur périscolaire"]] }));
      g2.appendChild(champ("Votre structure", "structure", "text", structure && structure.nom));
      g2.appendChild(champ("Ville", "ville", "text", structure && structure.ville));
      g2.appendChild(champ("Type d'accueil", "accueil", "select", null, { liste: [["un accueil de loisirs", "Accueil de loisirs"], ["un séjour de vacances", "Séjour de vacances"], ["un accueil périscolaire", "Périscolaire"], ["des mini-camps", "Mini-camps"]] }));
      g2.appendChild(champ("Du", "debut", "date")); g2.appendChild(champ("Au", "fin", "date"));
      g2.appendChild(champ("Âge des enfants", "public", "text", null, { ph: "6-11 ans" })); g2.appendChild(champ("Taille du groupe", "groupe", "text", null, { ph: "40 enfants" }));
      g2.appendChild(champ("Contrat", "contrat", "select", null, { liste: [["contrat d'engagement éducatif (CEE)", "CEE"], ["CDD", "CDD"], ["CDI", "CDI"], ["bénévolat (stage BAFA)", "Bénévole"]] }));
      g2.appendChild(champ("Brut par jour (€)", "brut", "number"));
      g2.appendChild(champ("Votre projet en 2 ou 3 phrases", "projet", "textarea", structure && structure.projet, { large: true }));
      g2.appendChild(champ("Ce que vous offrez (une idée par ligne)", "offre", "textarea", structure && structure.avantages, { large: true }));
      g2.appendChild(champ("Pour candidater", "contact", "text", structure && structure.email_contact, { large: true }));
    } else {
      art.appendChild(el("h1", null, "Budget de l'équipe"));
      art.appendChild(el("p", "petit", "Le coût brut de l'équipe d'animation d'une période en contrat d'engagement éducatif, poste par poste. Ajoutez les cotisations patronales."));
      [["Jours d'accueil", "jours", 20], ["Jours de préparation payés", "prepa", 1], ["Animateurs diplômés", "anim", 4], ["Brut par jour, animateur (€)", "b_anim", 60],
       ["Stagiaires BAFA", "stag", 2], ["Brut par jour, stagiaire (€)", "b_stag", minimum], ["Direction", "dir", 1], ["Brut par jour, direction (€)", "b_dir", 85]].forEach(function (c) { g2.appendChild(champ(c[0], c[1], "number", c[2])); });
    }
    f.appendChild(g2); art.appendChild(f); art.appendChild(res);
    function calcul() {
      res.textContent = "";
      if (nom === "annonce") {
        var v = function (k) { return (f.elements[k].value || "").trim(); };
        var jr = function (d) { return d ? new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : ""; };
        var l = [(v("poste") + (v("ville") ? " à " + v("ville") : "")).toUpperCase()];
        if (v("debut")) l.push(v("fin") ? "Du " + jr(v("debut")) + " au " + jr(v("fin")) : "À partir du " + jr(v("debut")));
        l.push("");
        var qui = (v("structure") || "Notre structure") + " recrute pour " + f.elements.accueil.value + (v("ville") ? " à " + v("ville") : "") + ".";
        if (v("public") || v("groupe")) qui += " Vous accompagnerez " + [v("groupe"), v("public") ? "de " + v("public") : ""].filter(Boolean).join(" ") + ".";
        l.push(qui);
        if (v("projet")) { l.push(""); l.push(v("projet")); }
        l.push(""); l.push("Contrat : " + f.elements.contrat.value + (n("brut") ? ", " + euros(n("brut")) + " brut par jour" : "") + ".");
        var offres = v("offre").split(/\n+/).map(function (x) { return x.replace(/^[-•\s]+/, "").trim(); }).filter(Boolean);
        if (offres.length) { l.push(""); l.push("Ce que nous offrons :"); offres.forEach(function (o) { l.push("- " + o); }); }
        l.push(""); l.push("Pour candidater : " + (v("contact") || "écrivez-nous en quelques lignes, avec vos disponibilités") + ".");
        var texte = l.join("\n"), manque = [];
        if (!v("debut")) manque.push("les dates"); if (!v("ville")) manque.push("la ville"); if (!v("public")) manque.push("l'âge des enfants");
        if (!n("brut") && f.elements.contrat.value.indexOf("bénévolat") < 0) manque.push("la rémunération"); if (!v("projet")) manque.push("votre projet"); if (!v("contact")) manque.push("comment candidater");
        var p = el("p", "grand-chiffre"); p.appendChild(el("b", null, (6 - manque.length) + "/6")); p.appendChild(el("span", null, manque.length ? "il manque : " + manque.join(", ") : "votre annonce répond à toutes les questions des candidats")); res.appendChild(p);
        if (n("brut") && f.elements.contrat.value.indexOf("CEE") >= 0 && n("brut") < minimum) res.appendChild(el("p", "alerte", "Attention : en CEE, le minimum légal est de " + euros(minimum) + " brut par jour."));
        var pre = el("pre", "annonce-texte", texte); res.appendChild(pre);
        var b = el("button", "bouton-r", "Copier l'annonce"); b.type = "button";
        b.addEventListener("click", function () { if (navigator.clipboard) navigator.clipboard.writeText(texte).then(function () { b.textContent = "Copiée !"; setTimeout(function () { b.textContent = "Copier l'annonce"; }, 1800); }); });
        res.appendChild(b);
      } else {
        var jours = Math.floor(n("jours")) + Math.floor(n("prepa")), total = 0, ul = el("ul", "etapes-dates");
        [["anim", "b_anim", "animateur"], ["stag", "b_stag", "stagiaire"], ["dir", "b_dir", "personne de direction"]].forEach(function (p2) {
          var nb = Math.floor(n(p2[0])), b2 = n(p2[1]); if (!nb) return;
          var sous = nb * jours * b2; total += sous;
          ul.appendChild(el("li", b2 < minimum ? "alerte" : "fait", nb + " " + p2[2] + (nb > 1 ? "s" : "") + " × " + jours + " jours × " + euros(b2) + " = " + euros(sous) + (b2 < minimum ? " (sous le minimum légal de " + euros(minimum) + ")" : "")));
        });
        var p3 = el("p", "grand-chiffre"); p3.appendChild(el("b", null, euros(total))); p3.appendChild(el("span", null, "brut pour l'équipe, soit " + euros(total / Math.max(1, Math.floor(n("jours")))) + " par jour d'accueil")); res.appendChild(p3);
        res.appendChild(ul);
        if (jours > 80) res.appendChild(el("p", "alerte", "Plus de 80 jours : c'est au-delà du plafond du CEE sur 12 mois."));
      }
    }
    f.addEventListener("input", calcul); f.addEventListener("change", calcul);
    calcul();
    ouvrirFiche(art);
  }

  /* -- l'annuaire inversé : les demandes du candidat, et celles que reçoit la structure -- */
  var POSTES_D = { "animateur-stagiaire": "Stage pratique BAFA", "animateur": "Animateur ou animatrice", "directeur": "Direction ou adjoint",
                   "surveillant-baignade": "Surveillance de baignade", "directeur-adjoint": "Direction adjointe", "autre": "Autre poste" };
  var PERIODES_D = { "ete": "l'été", "petites-vacances": "les petites vacances", "mercredis": "les mercredis", "periscolaire": "le périscolaire", "annee": "toute l'année" };
  function resumeDemande(d) {
    var q = (d.periodes || []).map(function (x) { return PERIODES_D[x] || x; });
    if (d.dispo_debut) q.push((d.dispo_fin ? "du " : "dès le ") + dateFr(d.dispo_debut, false) + (d.dispo_fin ? " au " + dateFr(d.dispo_fin, false) : ""));
    return (d.ville ? d.ville + ", " : "") + nomDep(d.departement) + (d.partout ? " · partout en France" : (d.zone || []).length > 1 ? " · toute la région" : "") +
      (q.length ? " · " + q.join(", ") : "");
  }
  async function mesDemandes() {
    var r = await sb.from("demandes").select("id,poste,departement,ville,zone,partout,periodes,dispo_debut,dispo_fin,destinataires,cree_le").eq("candidat_id", idEspace()).order("cree_le", { ascending: false });
    var liste = $("liste-mes-demandes"); liste.textContent = "";
    var d = r.data || [];
    $("bloc-mes-demandes").hidden = false;
    if (r.error || !d.length) { liste.appendChild(el("p", "aucune", r.error ? erreurLisible(r.error) : "Pas encore de demande. Décrivez le poste que vous cherchez : ça prend une minute.")); return d; }
    // une ligne par demande : le poste, envoyée le, à qui elle est partie, retirer
    var t = el("div", "ls-table ls-anim-d"), e = el("div", "ls-rang ls-entete");
    ["Poste cherché", "Envoyée", "Structures", ""].forEach(function (x) { e.appendChild(el("span", null, x)); }); t.appendChild(e);
    d.forEach(function (x) {
      var r = el("div", "ls-rang"), qui = el("span", "ls-qui");
      qui.appendChild(el("b", null, POSTES_D[x.poste] || x.poste)); qui.appendChild(el("small", null, resumeDemande(x))); r.appendChild(qui);
      r.appendChild(el("span", "ls-doux", dateFr(x.cree_le)));
      var nb = (x.destinataires || []).length, et = el("span");
      et.appendChild(el("span", "tb2-etat tb2-etat-" + (nb ? "vert" : "jaune"), nb ? "Reçue par " + nb : "En attente"));
      et.appendChild(el("small", "ls-sous", nb ? "elles vous répondent par e-mail" : "part dès qu'une structure s'abonne près de chez vous"));
      r.appendChild(et);
      var fin = el("span", "ls-fin"), b = el("button", "tb2-lien ls-danger", "Retirer"); b.type = "button";
      b.addEventListener("click", async function () {
        if (!confirm("Retirer cette demande ? Les structures ne la verront plus.")) return;
        var x2 = await sb.from("demandes").delete().eq("id", x.id);
        if (x2.error) message(erreurLisible(x2.error), true); else { message("Demande retirée."); mesDemandes(); }
      });
      fin.appendChild(b); r.appendChild(fin); t.appendChild(r);
    });
    liste.appendChild(t);
    return d;
  }
  // formule gratuite : une demande d'animateur offerte, choisie parmi celles du secteur (sans coordonnées avant de l'ouvrir)
  async function chargerDemandeOfferte() {
    var b = $("bloc-demande-offerte"); if (!b) return;
    var ok = structure && structure.verifiee && !actif(structure) && !adminOuvert() && !structure.demande_offerte;
    b.hidden = !ok; if (!ok) return;
    var l = $("liste-demande-offerte"); l.textContent = "";
    var r = await sb.rpc("demandes_du_secteur_apercu");
    var d = (r && r.data) || [];
    if (!d.length) { b.hidden = true; return; }
    d.forEach(function (x) {
      var rg = el("div", "vr-of-rang"), t = el("span");
      t.appendChild(el("b", null, (x.prenom || "Un animateur") + " · " + (x.poste || "animation")));
      t.appendChild(el("small", null, [x.ville, x.departement ? "(" + x.departement + ")" : null].filter(Boolean).join(" ") + " · " + ilYa(x.cree_le)));
      rg.appendChild(t);
      var bt = el("button", "bouton-blanc", "L'ouvrir gratuitement"); bt.type = "button";
      bt.addEventListener("click", async function () {
        if (!confirm("Ouvrir la demande de " + (x.prenom || "cet animateur") + " ? C'est votre seule demande offerte : les suivantes arrivent avec l'abonnement.")) return;
        var o = await sb.rpc("ouvrir_demande_offerte", { did: x.id });
        if (o.error) { message(erreurLisible(o.error), true); return; }
        structure.demande_offerte = x.id;
        message("C'est ouvert : la demande est ci-dessous, avec le contact. Répondez-lui vite !");
        chargerDemandesRecues();
      });
      rg.appendChild(bt); l.appendChild(rg);
    });
  }
  var demandesRecues = [];
  async function chargerDemandesRecues() {
    var blocD = $("bloc-demandes-recues");
    chargerDemandeOfferte();
    if (!actif(structure) && !(structure && structure.demande_offerte)) { blocD.hidden = true; return; }
    var r = await sb.from("demandes").select("id,prenom,annee_naissance,poste,departement,ville,zone,partout,periodes,dispo_debut,dispo_fin,diplomes,experiences,message,email_contact,cree_le")
      .contains("destinataires", [idEspace()]).order("cree_le", { ascending: false }).limit(50);
    demandesRecues = r.data || [];
    try { aFaireStructure(); } catch (e) {}
    blocD.hidden = false;
    var liste = $("liste-demandes-recues"); liste.textContent = "";
    if (r.error) { liste.appendChild(el("p", "aucune", erreurLisible(r.error))); return; }
    if (!demandesRecues.length) { liste.appendChild(el("p", "aucune", "Pas encore de demande. Elles arrivent ici, et par e-mail, dès qu'un candidat de votre secteur décrit le poste qu'il cherche.")); return; }
    demandesRecues.forEach(function (x) {
      var item = el("article", "ligne-compte"), corps = el("div");
      corps.appendChild(el("h3", null, (POSTES_D[x.poste] || x.poste) + " · " + x.prenom + (x.annee_naissance ? ", " + age(x.annee_naissance) + " ans" : "")));
      corps.appendChild(el("p", "petit", resumeDemande(x) + " · le " + dateFr(x.cree_le)));
      if ((x.diplomes || []).length) {
        var ul = el("ul", "pastilles");
        x.diplomes.forEach(function (y) { ul.appendChild(el("li", null, libelle("diplomes", y))); });
        corps.appendChild(ul);
      }
      if ((x.experiences || []).length) corps.appendChild(el("p", "petit", "Expérience : " + x.experiences.map(function (y) { return libelle("experiences", y); }).join(", ")));
      if (x.message) corps.appendChild(el("p", "presentation message-candidat", "« " + x.message + " »"));
      item.appendChild(corps);
      var a = el("a", "bouton-r", "Répondre");
      a.href = "mailto:" + encodeURIComponent(x.email_contact).replace(/%40/g, "@") + "?subject=" + encodeURIComponent("Votre demande sur Fil Roug'Anim" + (structure && structure.nom ? " : " + structure.nom : ""));
      item.appendChild(a);
      liste.appendChild(item);
    });
  }

  /* -- espace candidat : candidatures, offres pour toi -- */
  var mesCandidatures = [];
  // le tableau de bord de l'animateur : à faire, offres près de chez lui, profil à compléter, pour bien démarrer
  function carteApp(titre, lien, vers) {
    var c = el("article", "tb-carte"), tt = el("div", "tb-tete");
    tt.appendChild(el("h2", "tb-titre", titre));
    if (lien) { var b = el("button", "tb-lien", lien + " →"); b.type = "button"; b.dataset.ongletVers = vers; tt.appendChild(b); }
    c.appendChild(tt); return c;
  }
  // les actualités du secteur, écrites par l'administration (rien si aucune n'est publiée pour ce public)
  async function carteActualites(colonne, pour) {
    var r = await sb.from("actualites").select("titre,resume,categorie,lien,source,date,pour").eq("publie", true).contains("pour", [pour]).order("date", { ascending: false }).limit(3);
    if (!r || r.error || !r.data || !r.data.length || !colonne) return;
    var vieille = colonne.querySelector(".tb-actus"); if (vieille) vieille.remove();
    var c = carteApp("Actualités du secteur"); c.classList.add("tb-actus");
    var ul = el("ul", "tb-actus-l");
    r.data.forEach(function (a) {
      var li = el("li"); li.appendChild(el("small", null, (a.categorie || "Actualité") + " · " + dateFr(a.date)));
      li.appendChild(el("b", null, a.titre)); if (a.resume) li.appendChild(el("p", null, a.resume));
      if (a.lien) { var s = el("a", null, "Lire sur " + (a.source || a.lien.replace(/^https:\/\/(www\.)?/, "").split("/")[0]) + " →"); s.href = a.lien; s.target = "_blank"; s.rel = "noopener"; li.appendChild(s); }
      ul.appendChild(li);
    });
    c.appendChild(ul); colonne.appendChild(c);
  }
  /* -- « Partager mon profil » : le lien de la page publique (/profil/<prénom>-<clé>/, le résumé seulement), des messages
        prêts selon le destinataire, WhatsApp, LinkedIn, e-mail, le partage du téléphone et un QR code. Chaque canal a son
        utm_source=partage&utm_campaign=<canal> : on sait ce qui fait venir les structures. -- */
  function lienProfil(canal) {
    var s = (profil.prenom || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "animateur";
    return location.origin + "/profil/" + s + "-" + String(profil.id).slice(0, 8) + "/" + (canal ? "?utm_source=partage&utm_campaign=" + canal : "");
  }
  function messagesPartage(lien) {
    var dip = (profil.diplomes || []).filter(function (x) { return x !== "autre"; }).map(function (x) { var t = libelle("diplomes", x); return /^.[a-zà-ÿ]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t; });
    var qui = (profil.poste_recherche || "animateur").replace(/^./, function (c) { return c.toLowerCase(); });
    var dispo = profil.dispo_debut ? (profil.dispo_fin ? " du " + dateFr(profil.dispo_debut) + " au " + dateFr(profil.dispo_fin) : " à partir du " + dateFr(profil.dispo_debut)) : "";
    var dep = nomDep(profil.departement);
    return {
      structure: { t: "À une structure", sujet: "Candidature : " + (profil.poste_recherche || "animation") + (dispo ? "," + dispo : ""),
        m: "Bonjour,\n\nJe m'appelle " + (profil.prenom || "") + (dip.length ? ", je suis " + dip.join(", ") : "") + " et je cherche : " + qui + (dispo ? ", disponible" + dispo : "") + " (" + dep + ").\n\nVoici mon profil, avec mes diplômes et mes disponibilités : " + lien + "\n\nJe serais ravi(e) d'échanger avec vous.\nBien cordialement,\n" + (profil.prenom || "") },
      reseau: { t: "À mes contacts", m: "Je cherche : " + qui + (dispo ? "," + dispo : "") + " (" + dep + "). Si vous connaissez une colo, un centre de loisirs ou une asso qui recrute, voici mon profil 👉 " + lien },
      cv: { t: "Sur mon CV", m: "Mon profil d'animateur : " + lien.replace(/^https?:\/\//, "").replace(/\?.*$/, "") }
    };
  }
  function carteDePartage() {
    var c = carteApp("Partager mon profil"); c.classList.add("tb-partage");
    var pret = profil.publie && profil.resume_public && profil.verifie !== false;
    if (!pret) {
      var p = el("p", "tb-partage-etat");
      p.textContent = !profil.publie ? "Votre profil est caché : rendez-le visible dans « Mon profil » pour avoir votre lien à partager."
        : !profil.resume_public ? "Votre lien montre seulement un résumé (prénom, poste, diplômes, département, dates) : jamais votre ville, votre âge ni votre contact."
        : "Votre lien sera actif dès que nous aurons vérifié votre profil (en général sous 2 jours ouvrés).";
      c.appendChild(p);
      if (profil.publie && !profil.resume_public) {
        var b = el("button", "bouton-r tb-partage-activer", "Activer mon lien public"); b.type = "button";
        b.addEventListener("click", async function () {
          b.disabled = true;
          var r = await sb.from("profils").update({ resume_public: true }).eq("id", idEspace()).select(CHAMPS_VUS + ",publie,resume_public,seize_ans,alertes").single();
          if (r.error) { message(erreurLisible(r.error), true); b.disabled = false; return; }
          profil = r.data; c.replaceWith(carteDePartage());
        });
        c.appendChild(b);
      }
      return c;
    }
    var lien = lienProfil();
    var boite = el("div", "tb-partage-lien"), a = el("a", null, lien.replace(/^https?:\/\//, "")); a.href = lien; a.target = "_blank"; a.rel = "noopener";
    var cp = el("button", "tb-partage-copier", "Copier"); cp.type = "button";
    cp.addEventListener("click", function () { copierTexte(lienProfil("lien"), cp); });
    boite.appendChild(a); boite.appendChild(cp); c.appendChild(boite);
    c.appendChild(el("p", "tb-partage-note", "Une page à votre nom avec votre résumé (jamais votre ville, votre âge ni votre contact), et un bel aperçu dans WhatsApp ou LinkedIn. Les structures vérifiées y lisent votre fiche complète."));
    // les messages prêts, selon à qui on écrit
    var choix = el("div", "tb-partage-choix"), zone = el("textarea", "tb-partage-texte"); zone.rows = 6; zone.setAttribute("aria-label", "Le message à envoyer");
    var actions = el("div", "tb-partage-actions"), mode = "structure";
    function maj() {
      var M = messagesPartage(lienProfil(mode === "cv" ? null : "message"))[mode];
      zone.value = M.m; zone.rows = mode === "cv" ? 2 : 6;
      actions.textContent = "";
      var cop = el("button", "bouton-r", "Copier le message"); cop.type = "button"; cop.addEventListener("click", function () { copierTexte(zone.value, cop); }); actions.appendChild(cop);
      if (mode === "structure") {
        var m = el("a", "tb-partage-canal", "Envoyer par e-mail"); m.href = "mailto:?subject=" + encodeURIComponent(M.sujet) + "&body=" + encodeURIComponent(zone.value.replace(/utm_campaign=message/, "utm_campaign=email")); actions.appendChild(m);
      }
      if (mode === "reseau") {
        var w = el("a", "tb-partage-canal", "WhatsApp"); w.href = "https://wa.me/?text=" + encodeURIComponent(zone.value.replace(/utm_campaign=message/, "utm_campaign=whatsapp")); w.target = "_blank"; w.rel = "noopener"; actions.appendChild(w);
        var li = el("a", "tb-partage-canal", "LinkedIn"); li.href = "https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(lienProfil("linkedin")); li.target = "_blank"; li.rel = "noopener"; actions.appendChild(li);
        var f = el("a", "tb-partage-canal", "Facebook"); f.href = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(lienProfil("facebook")); f.target = "_blank"; f.rel = "noopener"; actions.appendChild(f);
      }
      if (navigator.share && mode !== "cv") {
        var sh = el("button", "tb-partage-canal", "Autres applis…"); sh.type = "button";
        sh.addEventListener("click", function () { navigator.share({ title: (profil.prenom || "") + " · " + (profil.poste_recherche || "Animation"), text: zone.value, url: lienProfil("appli") }).catch(function () {}); });
        actions.appendChild(sh);
      }
    }
    var M0 = messagesPartage(lien);
    Object.keys(M0).forEach(function (k) {
      var b = el("button", null, M0[k].t); b.type = "button"; b.setAttribute("aria-pressed", k === mode ? "true" : "false");
      b.addEventListener("click", function () { mode = k; choix.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); maj(); });
      choix.appendChild(b);
    });
    c.appendChild(choix); c.appendChild(zone); c.appendChild(actions); maj();
    // le QR code : à montrer sur un forum de l'emploi, à mettre sur son CV
    var qrB = el("button", "tb-partage-qr-b", "Mon QR code"); qrB.type = "button";
    var qr = el("div", "tb-partage-qr"); qr.hidden = true;
    qrB.addEventListener("click", function () {
      if (!qr.hidden) { qr.hidden = true; return; }
      function dessiner() {
        var q = qrcode(0, "M"); q.addData(lienProfil("qr")); q.make();
        qr.innerHTML = q.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
        var dl = el("a", "tb-partage-canal", "Télécharger l'image"); dl.download = "mon-qr-code-fil-rouganim.svg";
        dl.href = URL.createObjectURL(new Blob([q.createSvgTag({ cellSize: 10, margin: 4 })], { type: "image/svg+xml" }));
        qr.appendChild(el("p", null, "À mettre sur votre CV, ou à montrer sur un forum de l'emploi.")); qr.appendChild(dl); qr.hidden = false;
      }
      if (window.qrcode) return dessiner();
      var sc = document.createElement("script"); sc.src = L.qrcode; sc.onload = dessiner; document.head.appendChild(sc);
    });
    c.appendChild(qrB); c.appendChild(qr);
    return c;
  }
  function copierTexte(t, b) {
    var fini = function () { var a = b.textContent; b.textContent = "Copié ✓"; setTimeout(function () { b.textContent = a; }, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(fini, fini);
    else { var x = document.createElement("textarea"); x.value = t; document.body.appendChild(x); x.select(); try { document.execCommand("copy"); } catch (e) {} x.remove(); fini(); }
  }
  function tableauAnimateur(offres) {
    var t = $("tuiles-candidat"); t.textContent = ""; t.classList.remove("tuiles"); t.classList.add("tb-app");  // sans écraser « hors-onglet », qui cache le tableau sur les autres pages
    var g = el("div", "tb-col"), d = el("div", "tb-col tb-cote"); t.appendChild(g); t.appendChild(d);
    var retenues = mesCandidatures.filter(function (c) { return c.statut === "retenue"; }).length;
    var attente = mesCandidatures.filter(function (c) { return c.statut === "envoyee" || c.statut === "vue"; }).length;
    var c1 = carteApp("À faire aujourd'hui"), tu = el("div", "tb-tuiles"); c1.appendChild(tu);
    tuileApp(tu, "candidatures", "Réponses", retenues, retenues ? (retenues > 1 ? "candidatures retenues" : "candidature retenue") : attente ? attente + " en attente de réponse" : "Aucune pour l'instant", "candidatures", retenues ? "chaud" : null);
    tuileApp(tu, "offres", "Offres pour vous", offres.length, offres.length ? "Dans votre secteur" : "Revenez bientôt", "offres", null);
    tuileApp(tu, "demandes", "Mes demandes", "→", "Décrivez ce que vous cherchez", "demandes", null);
    var et = el("p"); c1.appendChild(et);
    etatApp(et, !!(profil.publie && profil.verifie !== false), !profil.publie ? "Votre profil est caché : les structures ne le voient pas. Rendez-le visible dans « Mon profil »." : profil.verifie === false ? "Votre profil est enregistré : nous le relisons (en général sous 2 jours ouvrés), puis il apparaît dans l'annuaire des animateurs. Vous pouvez déjà postuler aux offres." : "Votre profil est visible : les structures vérifiées de votre secteur peuvent vous écrire.");
    g.appendChild(c1);
    var c2 = carteApp("Offres près de chez vous", "Toutes", "offres"), ul = el("ul", "tb-liste-offres");
    offres.slice(0, 4).forEach(function (o) {
      var li = el("li"), a = el("a"); a.href = L.lien_offre + "#offre-" + o.id; a.target = "_blank"; a.rel = "noopener";
      var tx = el("span", "tb-o-t"); tx.appendChild(el("b", null, o.intitule)); tx.appendChild(el("small", null, ((o.structures && o.structures.nom) || "") + " · " + o.ville + " (" + o.departement + ") · dès le " + dateFr(o.debut)));
      a.appendChild(tx); a.appendChild(el("span", "tb-fleche", "→")); li.appendChild(a); ul.appendChild(li);
    });
    if (!offres.length) ul.appendChild(el("li", "tb-vide", "Pas d'offre en ligne dans votre secteur pour l'instant. Les structures recrutent souvent dès l'hiver pour l'été."));
    c2.appendChild(ul); g.appendChild(c2);
    // le profil à compléter
    var points = [[(profil.diplomes || []).length, "Vos diplômes (BAFA, stagiaire…)"], [profil.presentation && profil.presentation.length > 60, "Quelques lignes pour vous présenter"],
      [profil.dispo_debut || profil.disponibilites, "Vos dates de disponibilité"], [(profil.experiences || []).length, "Vos expériences avec les enfants"],
      [(profil.activites || []).length, "Les activités que vous aimez mener"], [profil.cv_nom, "Votre CV (facultatif)"]];
    var ok = points.filter(function (x) { return x[0]; }).length;
    var c3 = carteApp("Votre profil"), sc = el("span", "tb-score", ok + " sur " + points.length); c3.firstChild.appendChild(sc);
    var pr = el("div", "tb-progres"), ps = el("span"); ps.style.width = Math.round(ok / points.length * 100) + "%"; pr.appendChild(ps); c3.appendChild(pr);
    var ul3 = el("ul", "tb-conseils");
    points.filter(function (x) { return !x[0]; }).forEach(function (x) { var li = el("li", "tb-a-faire"); li.appendChild(el("span", null, x[1])); var b = el("a", null, "Ajouter"); b.href = "#bloc-profil"; li.appendChild(b); ul3.appendChild(li); });
    if (ok === points.length) ul3.appendChild(el("li", "tb-fait", "Profil complet : bravo !"));
    c3.appendChild(ul3); d.appendChild(c3);
    d.appendChild(carteDePartage());
    var c4 = carteApp("Pour bien démarrer"), ul4 = el("ul", "tb-liens");
    [["/trouver-un-poste/trouver-son-stage-pratique/", "Trouver son stage pratique", "Où chercher, quand, comment écrire"],
     ["/trouver-un-poste/preparer-son-entretien/", "Préparer son entretien", "Les questions qu'on vous posera"],
     [L.lien_demande, "Décrire ce que je cherche", "Les structures proches viennent à vous"]].forEach(function (x) {
      var li = el("li"), a = el("a"); a.href = x[0]; a.target = "_blank"; a.rel = "noopener";
      var tx = el("span", "tb-o-t"); tx.appendChild(el("b", null, x[1])); tx.appendChild(el("small", null, x[2])); a.appendChild(tx); a.appendChild(el("span", "tb-fleche", "→"));
      li.appendChild(a); ul4.appendChild(li);
    });
    c4.appendChild(ul4); d.appendChild(c4);
    carteActualites(d, "animateurs");
  }
  async function tableauCandidat() {
    var deps = [profil.departement].concat(profil.mobilite || []).filter(function (d) { return d !== "france"; });
    var rep = await Promise.all([
      sb.from("candidatures").select("id,offre_id,statut,cree_le,offres(intitule,ville,departement,debut,structures(nom))").eq("candidat_id", idEspace()).order("cree_le", { ascending: false }),
      sb.from("offres").select("id,intitule,ville,departement,debut,fin,contrat,poste,structures(nom)").in("departement", deps).order("debut").limit(30)
    ]);
    mesCandidatures = rep[0].data || [];
    var offres = rep[1].data || [];
    tableauAnimateur(offres);

    // Mes candidatures : une ligne par offre (offre, envoyée le, état, retirer), comme les listes de l'espace structure
    var l1 = $("liste-mes-candidatures");
    l1.textContent = "";
    if (!mesCandidatures.length) l1.appendChild(el("p", "aucune", "Pas encore de candidature. Choisissez une offre dans « Offres pour moi » et postulez avec votre profil."));
    else {
      var t1 = el("div", "ls-table ls-anim-c"), e1 = el("div", "ls-rang ls-entete");
      ["Offre", "Envoyée", "Réponse", ""].forEach(function (x) { e1.appendChild(el("span", null, x)); }); t1.appendChild(e1);
      var etats = { envoyee: ["Envoyée", "gris"], vue: ["Vue par la structure", "jaune"], retenue: ["Retenue", "vert"], "non-retenue": ["Non retenue", "gris"] };
      mesCandidatures.forEach(function (c) {
        var o = c.offres || {}, r = el("div", "ls-rang");
        var qui = el("span", "ls-qui"); qui.appendChild(el("b", null, o.intitule || "Offre retirée")); qui.appendChild(el("small", null, [(o.structures && o.structures.nom), o.ville].filter(Boolean).join(" · "))); r.appendChild(qui);
        r.appendChild(el("span", "ls-doux", dateFr(c.cree_le)));
        var et = el("span"), e = etats[c.statut] || etats.envoyee; et.appendChild(el("span", "tb2-etat tb2-etat-" + e[1], e[0]));
        if (c.statut === "retenue") et.appendChild(el("small", "ls-sous", "la structure va vous écrire"));
        r.appendChild(et);
        var fin = el("span", "ls-fin"), b = el("button", "tb2-lien ls-danger", "Retirer"); b.type = "button";
        b.addEventListener("click", async function () {
          if (!confirm("Retirer cette candidature ?")) return;
          var d = await sb.from("candidatures").delete().eq("id", c.id);
          if (d.error) message(erreurLisible(d.error), true); else { message("Candidature retirée."); tableauCandidat(); }
        });
        fin.appendChild(b); r.appendChild(fin); t1.appendChild(r);
      });
      l1.appendChild(t1);
    }

    // Offres pour moi : une ligne par offre (offre, lieu, début, contrat, postuler)
    var l2 = $("liste-offres-pour-toi");
    l2.textContent = "";
    if (!offres.length) l2.appendChild(el("p", "aucune", "Pas d'offre en ligne dans votre secteur pour l'instant. Les structures recrutent souvent dès l'hiver pour l'été : revenez bientôt."));
    else {
      var t2 = el("div", "ls-table ls-anim-o"), e2 = el("div", "ls-rang ls-entete");
      ["Offre", "Lieu", "Début", "Contrat", ""].forEach(function (x) { e2.appendChild(el("span", null, x)); }); t2.appendChild(e2);
      offres.forEach(function (o) {
        var deja = mesCandidatures.some(function (c) { return c.offre_id === o.id; }), r = el("div", "ls-rang");
        var qui = el("span", "ls-qui"), a = el("a", null, o.intitule); a.href = L.lien_offre + o.id + "/"; a.target = "_blank"; a.rel = "noopener";
        var bt = el("b"); bt.appendChild(a); qui.appendChild(bt); qui.appendChild(el("small", null, (o.structures && o.structures.nom) || "")); r.appendChild(qui);
        r.appendChild(el("span", "ls-doux", o.ville + " (" + o.departement + ")"));
        r.appendChild(el("span", "ls-doux", dateFr(o.debut)));
        r.appendChild(el("span", "ls-doux", libelle("contrats", o.contrat)));
        var fin = el("span", "ls-fin");
        if (deja) fin.appendChild(el("span", "tb2-etat tb2-etat-vert", "Postulé"));
        else { var b = el("button", "ls-postuler", "Postuler"); b.type = "button"; b.addEventListener("click", function () { ouvrirPostuler(o.id); }); fin.appendChild(b); }
        r.appendChild(fin); t2.appendChild(r);
      });
      l2.appendChild(t2);
    }
    try { majEntete("v-candidat"); } catch (err) {}
  }

  var offreVisee = null;
  async function ouvrirPostuler(id) {
    var r = await sb.from("offres").select("id,intitule,ville,departement,debut,contrat,structures(nom)").eq("id", id).maybeSingle();
    if (r.error || !r.data) { message("Cette offre n'est plus en ligne.", true); return; }
    if (mesCandidatures.some(function (c) { return c.offre_id === r.data.id; })) { message("Vous avez déjà postulé à cette offre : vous suivez la réponse dans « Mes candidatures »."); return; }
    offreVisee = r.data;
    $("postuler-titre").textContent = offreVisee.intitule;
    $("postuler-infos").textContent = ((offreVisee.structures && offreVisee.structures.nom) || "") + " · " + offreVisee.ville + " (" + offreVisee.departement + ") · à partir du " + dateFr(offreVisee.debut);
    $("bloc-postuler").hidden = false;
    allerA("bloc-postuler");
  }
  $("annuler-postuler").addEventListener("click", function () { $("bloc-postuler").hidden = true; offreVisee = null; });
  $("f-postuler").addEventListener("submit", async function (e) {
    e.preventDefault();
    if (!offreVisee) return;
    var form = this;
    occupe(form, true);
    var r = await sb.from("candidatures").insert({ offre_id: offreVisee.id, message: form.message.value.trim() || null });
    occupe(form, false);
    if (r.error) { message(/duplicate|unique/i.test(r.error.message) ? "Vous avez déjà postulé à cette offre." : erreurLisible(r.error), true); return; }
    form.reset();
    $("bloc-postuler").hidden = true;
    offreVisee = null;
    if (params.get("postuler")) history.replaceState(null, "", location.pathname);
    params.delete("postuler");
    message("Candidature envoyée. La structure voit votre profil" + (profil.cv_nom ? ", votre CV" : "") + " et votre message ; vous suivez sa réponse dans « Mes candidatures ».");
    tableauCandidat();
  });

  /* -- l'alerte « nouveaux profils » : la recherche affichée devient celle de l'e-mail (chaque matin, chaque lundi ou jamais) -- */
  var alerteChargee = false;
  function alerteActuelle() { return (structure && structure.alerte_profils) || { dep: structure ? structure.departement : "", rythme: "hebdo" }; }
  function texteChoix(sel) { return sel.value ? sel.options[sel.selectedIndex].textContent.trim() : ""; }
  function majAlerteProfils(depuisFiltres) {
    if (!structure || !$("alerte-p")) return;
    var f = $("f-candidats"), a = alerteActuelle();
    if (!alerteChargee) {   // à l'ouverture, les filtres reprennent la recherche enregistrée
      alerteChargee = true;
      if (a.dep !== undefined && !f.dep.value) f.dep.value = a.dep || "";
      if (a.diplome) f.diplome.value = a.diplome;
      if (a.cherche) f.cherche.value = a.cherche;
      var r0 = document.querySelector('input[name="alerte-rythme"][value="' + (a.rythme || "hebdo") + '"]'); if (r0) r0.checked = true;
    }
    var morceaux = [f.dep.value ? texteChoix(f.dep) : "toute la France", texteChoix(f.diplome), texteChoix(f.cherche)].filter(Boolean);
    $("alerte-p-resume").textContent = "Les nouveaux profils vérifiés : " + morceaux.join(" · ") + ".";
    var rythme = (document.querySelector('input[name="alerte-rythme"]:checked') || {}).value || "hebdo";
    var pareil = (a.dep || "") === f.dep.value && (a.diplome || "") === f.diplome.value && (a.cherche || "") === f.cherche.value && (a.rythme || "hebdo") === rythme;
    $("alerte-p-b").hidden = pareil; $("alerte-p").classList.toggle("modifiee", !pareil);
    if (!pareil) $("alerte-p-etat").textContent = "Pas encore enregistrée : les filtres et le rythme choisis deviendront votre alerte.";
    else $("alerte-p-etat").textContent = rythme === "jamais" ? "Aucune alerte : vous ne recevez pas les nouveaux profils par e-mail."
      : "Enregistrée : " + (rythme === "quotidien" ? "un e-mail chaque matin où un nouveau profil correspond." : "un e-mail le lundi s'il y a de nouveaux profils.");
  }
  Array.prototype.forEach.call(document.querySelectorAll('input[name="alerte-rythme"]'), function (x) { x.addEventListener("change", function () { majAlerteProfils(true); }); });
  $("alerte-p-b").addEventListener("click", async function () {
    var f = $("f-candidats"), b = this;
    var v = { dep: f.dep.value, rythme: (document.querySelector('input[name="alerte-rythme"]:checked') || {}).value || "hebdo" };
    if (f.diplome.value) v.diplome = f.diplome.value;
    if (f.cherche.value) v.cherche = f.cherche.value;
    b.disabled = true;
    var r = await sb.from("structures").update({ alerte_profils: v }).eq("id", idEspace()).select("alerte_profils").single();
    b.disabled = false;
    if (r.error) { $("alerte-p-etat").textContent = erreurLisible(r.error); return; }
    structure.alerte_profils = r.data.alerte_profils; majAlerteProfils(false);
  });
  Array.prototype.forEach.call($("f-candidats").elements, function (c) { c.addEventListener("change", function () { majAlerteProfils(true); }); });
  Array.prototype.forEach.call($("f-candidats").elements, function (c) { c.addEventListener("change", chargerCandidats); });
  $("f-candidats").addEventListener("submit", function (e) { e.preventDefault(); });

  /* -- session -- */
  $("deconnexion").addEventListener("click", async function () {
    try { localStorage.removeItem("fra-role"); } catch (e) {} await sb.auth.signOut();
    memoire(null);
    location.href = location.pathname;
  });
  // les fichiers d'un compte (CV, photos, logo) : supprimés avec lui
  async function supprimerMesFichiers() {
    var r = await Promise.all([sb.storage.from("cv").list(utilisateur.id), sb.storage.from("structures").list(utilisateur.id, { limit: 100 })]);
    var a = (r[0].data || []).map(function (f) { return utilisateur.id + "/" + f.name; });
    var b = (r[1].data || []).map(function (f) { return utilisateur.id + "/" + f.name; });
    if (a.length) await sb.storage.from("cv").remove(a);
    if (b.length) await sb.storage.from("structures").remove(b);
  }
  // les paramètres du compte : l'adresse, la déconnexion et, tout en bas et repliée, la suppression (il faut taper SUPPRIMER)
  function ouvrirParametres() {
    var c = el("div", "pc-param");
    c.appendChild(el("h2", null, "Paramètres du compte"));
    var l1 = el("div", "pc-param-l"), t1 = el("div"); t1.appendChild(el("b", null, "Adresse e-mail")); t1.appendChild(el("small", null, (utilisateur && utilisateur.email) || "")); l1.appendChild(t1); c.appendChild(l1);
    var l2 = el("div", "pc-param-l"), t2 = el("div"); t2.appendChild(el("b", null, "Mot de passe")); t2.appendChild(el("small", null, "Pour le changer, déconnectez-vous puis « Mot de passe oublié ? »")); l2.appendChild(t2); c.appendChild(l2);
    var l3 = el("div", "pc-param-l"), t3 = el("div"); t3.appendChild(el("b", null, "Se déconnecter")); t3.appendChild(el("small", null, "Vos données restent enregistrées.")); l3.appendChild(t3);
    var bd = el("button", "bouton-blanc", "Se déconnecter"); bd.type = "button"; bd.addEventListener("click", function () { fermerFiche(); $("deconnexion").click(); }); l3.appendChild(bd); c.appendChild(l3);
    if (!estAdmin) {
      var z = el("details", "pc-param-danger"); z.appendChild(el("summary", null, "Supprimer mon compte"));
      z.appendChild(el("p", null, "Tout est effacé définitivement : " + (structure ? "votre fiche, vos photos, vos offres et vos séjours" : profil ? "votre profil, vos candidatures et votre CV" : "votre espace et vos données") + ". Un abonnement en cours n'est pas remboursé. Ce n'est pas réversible."));
      var lab = el("label", "champ"), sp = el("span", null, "Pour confirmer, tapez SUPPRIMER"), inp = el("input"); inp.autocomplete = "off"; lab.appendChild(sp); lab.appendChild(inp); z.appendChild(lab);
      var bs = el("button", "pc-param-suppr", "Supprimer définitivement mon compte"); bs.type = "button"; bs.disabled = true;
      inp.addEventListener("input", function () { bs.disabled = inp.value.trim().toUpperCase() !== "SUPPRIMER"; });
      bs.addEventListener("click", function () { fermerFiche(); supprimerCompte(); });
      z.appendChild(bs); c.appendChild(z);
    }
    ouvrirFiche(c);
  }
  $("supprimer").addEventListener("click", function () { ouvrirParametres(); });
  async function supprimerCompte() {
    // la connexion d'un onglet resté ouvert longtemps a pu expirer : on la renouvelle avant de supprimer
    var ss = await sb.auth.refreshSession().catch(function () { return { error: true }; });
    if (!ss || ss.error || !ss.data || !ss.data.session) { message("Votre connexion a expiré : reconnectez-vous, puis recommencez depuis « Paramètres du compte ».", true); return; }
    try { await supprimerMesFichiers(); } catch (e) { /* on supprime le compte quand même */ }
    var r = await sb.rpc("supprimer_mon_compte");
    if (r.error) { message(erreurLisible(r.error) + " Si ça recommence, écrivez-nous : nous le supprimerons pour vous.", true); return; }
    try { localStorage.removeItem("fra-role"); } catch (e) {} await sb.auth.signOut();
    memoire(null);
    profil = structure = utilisateur = null;
    montrer("v-connexion");
    message("Votre compte et vos données sont supprimés.");
  }

  /* -- Rester dans l'espace : un lien vers une page du site ne fait pas quitter l'espace.
        · les formulaires (« Décrire ce que je cherche », « Décrire mon besoin ») sont des blocs des onglets ;
        · les guides, exemples, fiches, offres et conditions s'ouvrent dans la fenêtre de fiche de l'espace, avec leur seul
          contenu (le haut, le texte ou la fiche), sans le menu ni le pied du site ;
        · les pages qui ont besoin de leur propre outil (catalogue des séjours, calculateur des aides) s'ouvrent dans un
          onglet à côté, l'espace reste ouvert.
        Le logo, les liens marqués data-sortie et les sites extérieurs (Stripe, factures…) gardent leur comportement. -- */
  var A_COTE = ["/enfants/", "/enfants/aides/", "/se-former/sessions/", "/trouver-un-poste/"];
  var A_RETIRER = "script, .fil-ariane, .fs-sections, .le-suite, .le-pouce, .lien3, .rc2-fin, .le-som-mobile, .le-cote, .tp-recherche, .hb-cherche, .ill-haut, .sjf-reserver, .fs-mobile-boutons";
  async function ouvrirLecture(u) {
    var page = el("div", "esp-lecture"); page.appendChild(el("p", "esp-lecture-charge", "Chargement…")); ouvrirFiche(page);
    try {
      var rep = await fetch(u.pathname + u.search, { credentials: "same-origin" });
      if (!rep.ok) throw new Error(rep.status);
      var doc = new DOMParser().parseFromString(await rep.text(), "text/html");
      var main = doc.querySelector("main#contenu"); if (!main) throw new Error("vide");
      Array.prototype.forEach.call(main.querySelectorAll(A_RETIRER), function (x) { x.remove(); });
      page.textContent = "";
      var art = main.querySelector("article.le-texte, .le-faq");
      if (art) {
        // une page de lecture : la rubrique, le titre, le chapeau, puis le texte, dans les blocs de l'espace
        var tete = el("div", "esp-lecture-tete"), sur = main.querySelector(".fs-puce-fort, .tp-sur");
        if (sur) tete.appendChild(el("p", "fs-sur", sur.textContent.trim()));
        var h1 = main.querySelector("h1"); tete.appendChild(el("h2", null, h1 ? h1.textContent.trim() : ""));
        var ch = main.querySelector(".fs-accroche, .chapo"); if (ch) tete.appendChild(el("p", "esp-lecture-chapo", ch.textContent.trim()));
        page.appendChild(tete);
        var ruban = main.querySelector(".le-ruban"); if (ruban) page.appendChild(document.importNode(ruban, true));
        page.appendChild(document.importNode(art, true));
      } else {
        // une fiche (structure, séjour, offre, exemple) : la fiche telle quelle, comme l'aperçu d'une page dans l'espace
        Array.prototype.forEach.call(main.children, function (x) { page.appendChild(document.importNode(x, true)); });
      }
      var pied = el("p", "esp-lecture-pied"), lien = el("a", null, "Voir la page complète sur le site ↗");
      lien.href = u.pathname + u.search; lien.target = "_blank"; lien.rel = "noopener"; lien.setAttribute("data-sortie", ""); pied.appendChild(lien); page.appendChild(pied);
      if (window.FicheFRA) window.FicheFRA.preparer(page);
      $("fiche-voile").scrollTop = 0;
    } catch (err) {
      fermerFiche(); window.open(u.pathname + u.search, "_blank", "noopener");
    }
  }

  // « Décrire ce que je cherche » : dans l'espace animateur, le formulaire est un bloc de l'onglet « Mes demandes »
  function ouvrirNouvelleDemande() {
    var b = $("bloc-nouvelle-demande"); if (!b || !$("v-candidat") || $("v-candidat").hidden) return false;
    montrerOnglet("v-candidat", "demandes");
    b.hidden = false; b.scrollIntoView({ block: "start", behavior: "smooth" });
    return true;
  }
  // « Décrire mon besoin » : dans l'espace parent, le formulaire est un bloc de l'onglet « Demandes et inscriptions »
  function ouvrirNouveauBesoin() {
    var b = $("bloc-nouveau-besoin"); if (!b || !$("v-parent") || $("v-parent").hidden) return false;
    montrerOnglet("v-parent", "inscriptions");
    var f = $("enf-form"), pa = window.FRA_PARENT && window.FRA_PARENT.compte ? window.FRA_PARENT.compte() : null;
    if (f && pa && !f.elements.parent_nom.value) f.elements.parent_nom.value = pa.nom || "";
    if (f && utilisateur && !f.elements.email.value) f.elements.email.value = utilisateur.email || "";
    if (f && pa && pa.departement && !f.elements.departement.value) f.elements.departement.value = pa.departement;
    if (f && pa && pa.ville && !f.elements.ville.value) f.elements.ville.value = pa.ville;
    b.hidden = false; b.scrollIntoView({ block: "start", behavior: "smooth" });
    return true;
  }
  if ($("fermer-nouveau-besoin")) $("fermer-nouveau-besoin").addEventListener("click", function () { $("bloc-nouveau-besoin").hidden = true; });
  if ($("fermer-nouvelle-demande")) $("fermer-nouvelle-demande").addEventListener("click", function () { $("bloc-nouvelle-demande").hidden = true; });
  document.addEventListener("fra-demande-envoyee", function () { if (!$("v-candidat").hidden) mesDemandes(); });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (!a.closest("#contenu") || a.closest(".co-marque") || a.hasAttribute("data-sortie") || a.hasAttribute("download")) return;
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (u.origin !== location.origin || /^\/compte\//.test(u.pathname) || u.pathname === "/" || /\.(pdf|jpg|png|csv)$/i.test(u.pathname)) return;
    if (u.pathname === "/trouver-un-poste/demande/" && ouvrirNouvelleDemande()) { e.preventDefault(); return; }
    if (u.pathname === "/enfants/demande/" && ouvrirNouveauBesoin()) { e.preventDefault(); return; }
    e.preventDefault();
    // « Toutes les offres » depuis l'espace animateur : l'onglet « Offres pour moi »
    if (u.pathname === "/trouver-un-poste/offres/" && $("v-candidat") && !$("v-candidat").hidden) { fermerFiche(); montrerOnglet("v-candidat", "offres"); return; }
    if (A_COTE.indexOf(u.pathname) >= 0) { window.open(u.pathname + u.search + u.hash, "_blank", "noopener"); return; }
    ouvrirLecture(u);
  });

  // ce que l'espace admin (admin.js) réutilise : le client de la base et les briques de l'espace
  window.FRA_ESPACE = { sb: sb, el: el, ouvrirFiche: ouvrirFiche, fermerFiche: fermerFiche, message: message, erreur: erreurLisible,
                        montrerOnglet: montrerOnglet, dateFr: dateFr, libelle: libelle, nomDep: nomDep, age: age, L: L, ficheProfil: ficheProfil,
                        reduireImage: reduireImage, structure: function () { return structure; }, estAdminF: function () { return adminOuvert(); } };
  demarrer().catch(function (e) { montrer("v-connexion"); message(erreurLisible(e), true); });
})();

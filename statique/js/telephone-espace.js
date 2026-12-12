// Téléphone, « Mon espace » (animateur, structure, parent, organisme) : le style du site (fond crème et halos, titres en
// Fraunces, cartes en verre, icônes 3D) et, sur le tableau de bord, toutes les fonctions à portée d'un doigt : un « Bonjour »,
// puis des tuiles à icônes rangées par usage, celles de l'espace (elles ouvrent l'onglet) et celles du site (guides, outils,
// recherches : elles s'ouvrent dans la fenêtre de fiche de l'espace, ou à côté, sans quitter l'espace — compte.js).
// Rien n'est refait : les onglets, les formulaires et les données restent ceux de compte.js, parent.js, organisme.js.
(function () {
  "use strict";
  if (!window.matchMedia("(max-width: 700px)").matches) return;
  var racine = document.documentElement;
  var barre = document.querySelector(".tel-barre");
  var dossier = (barre && barre.dataset.icones) || "/illus/icones/";
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function icone(n, t) { var i = el("img"); i.src = dossier + n + ".png"; i.alt = ""; i.width = t || 40; i.height = t || 40; return i; }

  // o : un onglet de l'espace ; u : une page du site ; f : une fonction (bloc à ouvrir)
  var TUILES = {
    "v-candidat": [
      ["Mon activité", [
        { o: "offres", ic: "offres", t: "Offres pour moi", s: "Près de chez vous" },
        { o: "candidatures", ic: "candidatures", t: "Mes candidatures", s: "Les réponses des structures" },
        { u: "/trouver-un-poste/demande/", ic: "envoi", t: "Décrire ce que je cherche", s: "Les structures viennent à vous" },
        { o: "demandes", ic: "courrier", t: "Mes demandes", s: "Celles envoyées" },
        { o: "profil", ic: "profil", t: "Mon profil", s: "Ce que voient les structures" }
      ]],
      ["Me former", [
        { u: "/se-former/sessions/", ic: "bafa", t: "Trouver une session", s: "BAFA, BAFD, PSC…" },
        { u: "/outils/mon-parcours-bafa/", ic: "agenda", t: "Mon parcours BAFA", s: "Mes dates limites" },
        { u: "/se-former/financer-son-bafa/", ic: "argent", t: "Financer son BAFA", s: "Les aides" }
      ]],
      ["Trouver un poste", [
        { u: "/recruter/structures/", ic: "structure", t: "Les structures", s: "L'annuaire" },
        { u: "/enfants/", ic: "sejours", t: "Encadrer un séjour", s: "Postuler pour encadrer" },
        { u: "/outils/salaire-cee/", ic: "calcul", t: "Mon salaire en CEE", s: "Le calculer" },
        { u: "/trouver-un-poste/trouver-son-stage-pratique/", ic: "guide", t: "Trouver son stage", s: "Le guide" },
        { u: "/trouver-un-poste/preparer-son-entretien/", ic: "bulle", t: "Préparer l'entretien", s: "Le guide" },
        { u: "/trouver-un-poste/contrat-d-engagement-educatif/", ic: "contrat", t: "Le contrat (CEE)", s: "Le guide" }
      ]]
    ],
    "v-structure": [
      ["Recruter", [
        { o: "offres", ic: "annonce", t: "Mes offres", s: "Publier, modifier" },
        { o: "candidats", ic: "candidatures", t: "Candidatures", s: "Ceux qui ont postulé" },
        { o: "demandes", ic: "courrier", t: "Demandes reçues", s: "Les animateurs du secteur" },
        { o: "profils", ic: "profils", t: "Profils du secteur", s: "Leurs CV" },
        { u: "/recruter/animateurs-bafa/", ic: "carte", t: "Recruter par département", s: "Les stagiaires BAFA" }
      ]],
      ["Les familles", [
        { o: "sejours", ic: "sejours", t: "Séjours et accueils", s: "Publier, les dates" },
        { o: "familles", ic: "enfant", t: "Demandes des familles", s: "Les places demandées" },
        { u: "/recruter/remplir-ses-sejours/", ic: "guide", t: "Remplir ses séjours", s: "Le guide" },
        { u: "/outils/taux-d-encadrement/", ic: "calcul", t: "Taux d'encadrement", s: "Combien d'animateurs" },
        { u: "/recruter/declarer-son-accueil/", ic: "fiche", t: "Déclarer son accueil", s: "Le guide ACM" }
      ]],
      ["Ma structure", [
        { o: "page", ic: "maison", t: "Ma page et mes centres", s: "Ce que voient les candidats" },
        { o: "abonnement", ic: "carte-bancaire", t: "Abonnement et factures", s: "Formules, paiements" },
        { o: "outils", ic: "outils", t: "Boîte à outils", s: "Conseils, annonces" },
        { u: "/recruter/structures/", ic: "structure", t: "L'annuaire", s: "Les autres structures" }
      ]]
    ],
    "v-parent": [
      ["Trouver une place", [
        { u: "/enfants/", ic: "chercher", t: "Colos et accueils", s: "Toutes les offres" },
        { u: "/enfants/demande/", ic: "envoi", t: "Décrire mon besoin", s: "Les structures répondent" },
        { o: "inscriptions", ic: "courrier", t: "Demandes et inscriptions", s: "Le suivi" },
        { o: "favoris", ic: "garder", t: "Offres gardées", s: "Pour comparer" }
      ]],
      ["Mes enfants", [
        { o: "enfants", ic: "enfant", t: "Mes enfants", s: "Prénom, âge" },
        { o: "carnet", ic: "bulle", t: "Carnet de séjour", s: "Les nouvelles" }
      ]],
      ["Bien préparer", [
        { u: "/enfants/aides/", ic: "argent", t: "Les aides", s: "Le reste à payer" },
        { u: "/enfants/colo-pas-chere/", ic: "budget", t: "Une colo pas chère", s: "Le guide" },
        { u: "/enfants/trousseau-de-colo/", ic: "sejours", t: "Le trousseau", s: "La liste" },
        { u: "/enfants/fiche-sanitaire-de-liaison/", ic: "fiche", t: "La fiche sanitaire", s: "Le guide" }
      ]]
    ],
    "v-admin": [
      ["Aujourd'hui", [
        { o: "qg", ic: "courrier", t: "QG demandes", s: "Ce qui attend une réponse" },
        { o: "afaire", ic: "fiche", t: "À vérifier et relancer", s: "Fiches, offres, relances" },
        { o: "sante", ic: "reglages", t: "État de santé", s: "Ce qui doit marcher" }
      ]],
      ["Membres", [
        { o: "comptes", ic: "profils", t: "Membres", s: "Tous les comptes" },
        { o: "animateurs", ic: "animateur", t: "Animateurs", s: "Les profils" },
        { o: "parents", ic: "enfant", t: "Parents", s: "Les comptes parents" },
        { o: "structures", ic: "structure", t: "Pros", s: "Structures à vérifier" },
        { o: "organismes", ic: "bafa", t: "Organismes", s: "Les formations" },
        { o: "sejours", ic: "sejours", t: "Séjours", s: "Côté familles" }
      ]],
      ["Croissance", [
        { o: "ventes", ic: "argent", t: "Ventes", s: "Abonnements, dépenses" },
        { o: "prospection", ic: "envoi", t: "Prospection", s: "Les futurs clients" },
        { o: "visibilite", ic: "chercher", t: "Visibilité", s: "Google" },
        { o: "provenance", ic: "carte", t: "Provenance", s: "D'où viennent les visiteurs" },
        { o: "indexation", ic: "lien", t: "Indexation", s: "Les pages dans Google" },
        { o: "stats", ic: "stats", t: "Statistiques", s: "Le détail" },
        { o: "reseaux", ic: "bulle", t: "Réseaux sociaux", s: "Les posts prêts" }
      ]],
      ["Contenu", [
        { o: "offres", ic: "annonce", t: "Offres", s: "Toutes les offres" },
        { o: "demandes", ic: "candidatures", t: "Toutes les demandes", s: "L'annuaire inversé" },
        { o: "annuaires", ic: "accord", t: "Annuaires inversés", s: "Étape par étape" },
        { o: "site", ic: "guide", t: "Contenus du site", s: "Articles et guides" },
        { o: "actualites", ic: "idee", t: "Actualités", s: "Publier une nouvelle" },
        { o: "contenus", ic: "outils", t: "Guides et conseils", s: "Pour les abonnés" }
      ]]
    ],
    "v-organisme": [
      ["Mon partenariat", [
        { o: "fiche", ic: "fiche", t: "Ma fiche", s: "Ce que voient les jeunes" },
        { o: "zones", ic: "carte", t: "Mes départements", s: "En tête des sessions" },
        { o: "factures", ic: "chiffres", t: "Clics et factures", s: "Jour par jour" }
      ]],
      ["Sur le site", [
        { u: "/se-former/sessions/", ic: "bafa", t: "Les sessions", s: "Comme les jeunes les voient" },
        { u: "/se-former/sessions/organismes/", ic: "structure", t: "Les organismes", s: "Votre page parmi les autres" },
        { u: "/organismes-partenaires/", ic: "accord", t: "Le partenariat", s: "Comment ça marche" }
      ]]
    ]
  };

  function accueilDe(v) { return v.id === "v-admin" ? "accueil" : "tableau"; }
  function vueVisible() { return document.querySelector(".compte-vue.co-onglets:not([hidden])"); }
  function nomCompte() { var b = document.querySelector(".co-moi-t b"); return b ? b.textContent.trim() : ""; }

  function construire(v) {
    if (v.querySelector(".tel-esp-accueil")) return;
    var groupes = TUILES[v.id]; if (!groupes) return;
    var nav = v.querySelector(".co-nav");
    var s = el("section", "tel-esp-accueil"); s.dataset.onglet = accueilDe(v);
    // le bonjour : le prénom ou le nom du compte, et la date
    var t = el("div", "tel-esp-bonjour");
    var n = nomCompte(), prenom = v.id === "v-structure" || v.id === "v-organisme" ? n : n.split(" ")[0];
    var h = el("h2", null, "Bonjour"); if (prenom && !/^Mon |^Ma /.test(prenom)) { h.appendChild(document.createTextNode(" ")); h.appendChild(el("em", null, prenom)); }
    t.appendChild(h);
    t.appendChild(el("p", null, new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })));
    if (v.id !== "v-admin") s.appendChild(t);  // l'administration a déjà son « Bonjour » (le point du jour)
    groupes.forEach(function (g) {
      var bloc = el("div", "tel-esp-groupe");
      bloc.appendChild(el("h3", null, g[0]));
      var grille = el("div", "tel-esp-tuiles");
      g[1].forEach(function (x) {
        var b;
        if (x.o) {
          var cible = nav && nav.querySelector('[data-onglet-vers="' + x.o + '"]');
          if (!cible || cible.hidden) return;
          b = el("button", "tel-esp-tuile"); b.type = "button"; b.dataset.ongletVers = x.o;
          var past = cible.querySelector(".co-pastille:not([hidden])");
          if (cible.classList.contains("co-ferme")) b.classList.add("tel-esp-ferme");
          if (past && past.textContent.trim() && !past.classList.contains("co-pastille-neutre")) b.appendChild(el("i", "tel-esp-pastille", past.textContent.trim()));
        } else {
          b = el("a", "tel-esp-tuile"); b.href = x.u;
          // les outils (calculs) ont besoin de leur page : ils s'ouvrent à côté, comme les sessions
          if (/^\/outils\//.test(x.u)) { b.target = "_blank"; b.rel = "noopener"; b.setAttribute("data-sortie", ""); }
        }
        var ic = el("span", "tel-esp-ic"); ic.appendChild(icone(x.ic, 34)); b.appendChild(ic);
        b.appendChild(el("b", null, x.t));
        if (x.s) b.appendChild(el("small", null, x.s));
        grille.appendChild(b);
      });
      bloc.appendChild(grille); s.appendChild(bloc);
    });
    // juste après l'en-tête de la rubrique (ou en tête de la vue)
    var pageAdmin = v.id === "v-admin" && v.querySelector('[data-onglet="accueil"]');
    var apres = pageAdmin ? pageAdmin.firstElementChild : v.querySelector(".co-entete");
    if (apres) apres.parentNode.insertBefore(s, apres.nextSibling); else v.insertBefore(s, v.firstChild);
    var actuel = nav && nav.querySelector("[data-onglet-vers][aria-current]");
    s.classList.toggle("hors-onglet", !actuel || actuel.dataset.ongletVers !== accueilDe(v));
  }
  // les pastilles (nombres de nouveautés) arrivent après le chargement : on les recopie sur les tuiles
  function majPastilles(v) {
    var nav = v.querySelector(".co-nav"); if (!nav) return;
    Array.prototype.forEach.call(v.querySelectorAll(".tel-esp-tuile[data-onglet-vers]"), function (b) {
      var c = nav.querySelector('[data-onglet-vers="' + b.dataset.ongletVers + '"]'), p = c && c.querySelector(".co-pastille:not([hidden])");
      var i = b.querySelector(".tel-esp-pastille"), txt = p && !p.classList.contains("co-pastille-neutre") ? p.textContent.trim() : "";
      if (txt && !i) { i = el("i", "tel-esp-pastille"); b.insertBefore(i, b.firstChild); }
      if (i) { if (txt) i.textContent = txt; else i.remove(); }
      b.classList.toggle("tel-esp-ferme", !!(c && c.classList.contains("co-ferme")));
    });
  }
  // l'espace parent : l'alerte des nouveaux séjours (elle était en bas de « Inscrire mon enfant ») ; l'adresse est celle du compte
  function alerteParent(v) {
    if (v.id !== "v-parent" || v.querySelector(".tel-alerte")) return;
    var acc = v.querySelector(".tel-esp-accueil"); if (!acc) return;
    var k = el("section", "tel-alerte");
    var t = el("div", "tel-alerte-t"); t.appendChild(icone("cloche", 36));
    var tt = el("div"); tt.appendChild(el("h3", null, "Être prévenu des nouveaux séjours")); tt.appendChild(el("p", null, "Un e-mail le jeudi, seulement s'il y a du nouveau. Choisissez ce qui vous intéresse (ou rien : tous les séjours).")); t.appendChild(tt);
    k.appendChild(t);
    var choix = { age: [], periode: [], type: "" };
    function groupe(titre, cle, liste, un) {
      var g = el("div", "tel-alerte-g"); g.appendChild(el("p", "tel-alerte-l", titre));
      var r = el("div", "tel-alerte-puces");
      liste.forEach(function (x) {
        var b = el("button", "tel-alerte-puce", x[1]); b.type = "button"; b.setAttribute("aria-pressed", "false");
        b.addEventListener("click", function () {
          if (un) { choix[cle] = choix[cle] === x[0] ? "" : x[0]; Array.prototype.forEach.call(r.children, function (y) { y.setAttribute("aria-pressed", y === b && choix[cle] ? "true" : "false"); }); }
          else { var i = choix[cle].indexOf(x[0]); if (i < 0) choix[cle].push(x[0]); else choix[cle].splice(i, 1); b.setAttribute("aria-pressed", i < 0 ? "true" : "false"); }
        });
        r.appendChild(b);
      });
      g.appendChild(r); k.appendChild(g);
    }
    groupe("L'âge de l'enfant", "age", [["3-5", "3-5 ans"], ["6-8", "6-8 ans"], ["9-11", "9-11 ans"], ["12-14", "12-14 ans"], ["15-17", "15-17 ans"]]);
    groupe("Quand", "periode", [["hiver", "Hiver"], ["printemps", "Printemps"], ["juillet", "Juillet"], ["aout", "Août"], ["toussaint", "Toussaint"], ["noel", "Noël"], ["mercredis", "Mercredis"]]);
    groupe("Le type", "type", [["sejour", "Colos et séjours"], ["journee", "Accueils à la journée"]], true);
    var gd = el("div", "tel-alerte-g"); gd.appendChild(el("p", "tel-alerte-l", "Le département (numéro, facultatif)"));
    var dep = el("input", "tel-alerte-dep"); dep.inputMode = "numeric"; dep.maxLength = 3; dep.placeholder = "ex. 78"; dep.setAttribute("aria-label", "Département"); gd.appendChild(dep); k.appendChild(gd);
    var go = el("button", "bouton-r tel-alerte-go", "M'alerter"); go.type = "button"; k.appendChild(go);
    var ret = el("p", "tel-alerte-ret"); ret.hidden = true; k.appendChild(ret);
    go.addEventListener("click", async function () {
      var E = window.FRA_ESPACE, mail = (document.getElementById("email-session") || {}).textContent || "";
      if (!E || !E.sb || !/@/.test(mail)) { ret.hidden = false; ret.textContent = "L'alerte n'a pas pu être créée : rechargez la page."; return; }
      var d = (dep.value || "").trim().toUpperCase();
      var crit = { age: choix.age, periode: choix.periode, envie: [], type: choix.type || null, departement: /^(\d{2,3}|2A|2B)$/.test(d) ? d : null };
      go.disabled = true; ret.hidden = false; ret.className = "tel-alerte-ret"; ret.textContent = "Envoi…";
      var r = await E.sb.rpc("creer_alerte", { email: mail.trim(), criteres: crit });
      go.disabled = false;
      if (r.error) { ret.className = "tel-alerte-ret tel-ko"; ret.textContent = E.erreur(r.error); return; }
      ret.className = "tel-alerte-ret tel-ok"; ret.textContent = "C'est noté ! Confirmez votre adresse avec le lien que nous venons d'envoyer à " + mail.trim() + " (pensez aux courriers indésirables).";
    });
    // juste après le groupe « Trouver une place »
    var g1 = acc.querySelector(".tel-esp-groupe"); if (g1 && g1.nextSibling) acc.insertBefore(k, g1.nextSibling); else acc.appendChild(k);
  }
  // les pages vides : un bouton qui dit quoi faire (le texte reste celui du site)
  var VIDES = [
    { v: "v-organisme", sel: ".og-vide", si: /Mes départements/, b: "Mes départements", o: "zones" }
  ];
  function boutonsVides(v) {
    VIDES.forEach(function (x) {
      if (x.v !== v.id) return;
      Array.prototype.forEach.call(v.querySelectorAll(x.sel), function (p) {
        var bloc = p.classList.contains("co-vide") ? p : p.parentNode;
        if (!x.si.test(p.textContent.trim()) || bloc.querySelector(".tel-esp-action")) return;
        var b;
        if (x.o) { b = el("button", "bouton-r tel-esp-action", x.b); b.type = "button"; b.dataset.ongletVers = x.o; }
        else { b = el("a", "bouton-r tel-esp-action", x.b); b.href = x.u; }
        if (p.classList.contains("co-vide")) p.appendChild(b); else p.parentNode.insertBefore(b, p.nextSibling);
      });
    });
  }
  // l'administration n'a pas de barre du bas dans compte.js : sur le téléphone, la même que les autres espaces
  var DOCK_ADMIN = [["qg", "QG"], ["afaire", "À vérifier"], ["accueil", "Accueil"], ["comptes", "Membres"]];
  function dockAdmin(v, cour) {
    var d = document.getElementById("tel-dock-admin");
    if (v.id !== "v-admin") { if (d) d.hidden = true; return; }
    var nav = v.querySelector(".co-nav");
    if (!d) {
      d = el("nav", "app-dock"); d.id = "tel-dock-admin"; d.setAttribute("aria-label", "Rubriques principales");
      DOCK_ADMIN.forEach(function (x) {
        var cible = nav.querySelector('[data-onglet-vers="' + x[0] + '"]'); if (!cible) return;
        var b = el("button", "app-dock-b" + (x[0] === "accueil" ? " app-dock-logo" : "")); b.type = "button"; b.dataset.dock = x[0];
        if (x[0] === "accueil") { var im = el("img"); im.src = "/marque-sombre.png"; im.alt = ""; b.appendChild(im); }
        else { var ic = cible.querySelector("svg"); if (ic) b.appendChild(ic.cloneNode(true)); }
        b.appendChild(el("span", null, x[1]));
        b.addEventListener("click", function () { document.body.classList.remove("menu-ouvert"); cible.click(); window.scrollTo(0, 0); });
        d.appendChild(b);
      });
      var m = el("button", "app-dock-b app-dock-menu"); m.type = "button"; m.setAttribute("aria-label", "Toutes les rubriques");
      m.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
      m.appendChild(el("span", null, "Menu"));
      m.addEventListener("click", function () { document.body.classList.toggle("menu-ouvert"); m.setAttribute("aria-expanded", document.body.classList.contains("menu-ouvert") ? "true" : "false"); });
      d.appendChild(m);
      (document.getElementById("espace-compte") || document.body).appendChild(d);
    }
    d.hidden = false;
    Array.prototype.forEach.call(d.querySelectorAll("[data-dock]"), function (b) {
      if (cour && cour.dataset.ongletVers === b.dataset.dock) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
  }
  // les tableaux de l'administration deviennent des cartes : chaque case reçoit le nom de sa colonne (sauf la prospection)
  function etiqueterTableaux(v) {
    if (v.id !== "v-admin") return;
    Array.prototype.forEach.call(v.querySelectorAll("table.ap-table"), function (t) {
      if (t.closest("#ad-prospection")) return;
      var noms = Array.prototype.map.call(t.querySelectorAll("thead th"), function (th) { return th.textContent.trim(); });
      t.classList.add("tel-cartes");
      Array.prototype.forEach.call(t.querySelectorAll("tbody tr"), function (tr) {
        Array.prototype.forEach.call(tr.children, function (td, i) { if (noms[i] && !td.dataset.col) td.dataset.col = noms[i]; });
      });
    });
  }
  /* ---------- le tableau de bord façon Affilae : les chiffres en grandes tuiles en haut, les rubriques à la fin ---------- */
  var VERS_CHIFFRE = [[/page/i, "page"], [/offre/i, "offres"], [/candidat/i, "candidats"], [/clic|vues/i, "factures"]];
  function chiffresDe(v) {
    var l = [], t = v.querySelector('[data-onglet="tableau"]:not(.tel-esp-accueil), #ad-accueil');
    // structure, organisme : la rangée « 4 chiffres »
    Array.prototype.forEach.call(v.querySelectorAll('[data-onglet="tableau"] .tb2-chiffre'), function (c) {
      var lib = (c.querySelector(".tb2-l") || {}).textContent || "", vers = null;
      VERS_CHIFFRE.forEach(function (x) { if (!vers && x[0].test(lib)) vers = x[1]; });
      if (v.id === "v-organisme" && vers !== "factures") vers = "fiche";
      l.push({ l: lib.replace(/\s·\s30 j$/, ""), p: /30 j$/.test(lib) ? "30 jours" : "", v: (c.querySelector(".tb2-v") || {}).textContent || "–", s: (c.querySelector(".tb2-s") || {}).textContent || "", vers: vers });
    });
    // animateur : les tuiles « À faire aujourd'hui »
    Array.prototype.forEach.call(v.querySelectorAll('[data-onglet="tableau"] .tb-tuile'), function (b) {
      var n = (b.querySelector(".tb-n") || {}).textContent || "";
      if (!/^\d+$/.test(n.trim())) return;
      l.push({ l: (b.querySelector(".tb-t-texte b") || {}).textContent || "", v: n, s: (b.querySelector(".tb-t-texte small") || {}).textContent || "", vers: b.dataset.ongletVers });
    });
    // parent : ses demandes et ses enfants
    if (v.id === "v-parent") {
      var rangs = v.querySelectorAll('[data-onglet="tableau"] .ls-rang:not(.ls-entete)');
      var conf = 0, att = 0;
      Array.prototype.forEach.call(rangs, function (r) { var e = r.textContent; if (/confirmée/i.test(e)) conf++; else if (/envoyée|vue|en cours|nouvelle/i.test(e)) att++; });
      l.push({ l: "Places confirmées", v: String(conf), s: conf ? "les nouvelles arrivent dans le carnet" : "pas encore", vers: "inscriptions" });
      l.push({ l: "Demandes en attente", v: String(att), s: att ? "la structure vous répond" : "aucune", vers: "inscriptions" });
      // le prochain départ (lu dans « À suivre » : « Départ dans 222 jours : Colo à la mer ») et toutes les demandes envoyées
      var dep = null;
      Array.prototype.forEach.call(v.querySelectorAll('[data-onglet="tableau"] *'), function (x) { if (!dep && !x.children.length) { var m = /^Départ dans (\d+) jours?\s*:\s*(.+)$/.exec(x.textContent.trim()); if (m) dep = m; } });
      l.push({ l: "Prochain départ", v: dep ? dep[1] + " j" : "–", s: dep ? dep[2] : "aucun séjour prévu", vers: "inscriptions" });
      l.push({ l: "Demandes envoyées", v: String(rangs.length), s: rangs.length ? "depuis votre compte" : "aucune pour l'instant", vers: "inscriptions" });
    }
    return l;
  }
  function tableauAffilae(v) {
    var acc = v.querySelector(".tel-esp-accueil"); if (!acc) return;
    // 1. les chiffres, sous le bonjour
    var ch = chiffresDe(v), box = acc.querySelector(".tel-chiffres");
    if (ch.length) {
      var cle = JSON.stringify(ch);
      if (!box) {
        box = el("div", "tel-chiffres"); var bj = acc.querySelector(".tel-esp-bonjour");
        var tt = el("div", "tel-chiffres-t"); tt.appendChild(el("h2", null, "Vos chiffres"));
        acc.insertBefore(tt, bj ? bj.nextSibling : acc.firstChild); acc.insertBefore(box, tt.nextSibling);
      }
      if (box.dataset.cle !== cle) {
        box.dataset.cle = cle; box.textContent = "";
        ch.slice(0, 4).forEach(function (c) {
          var b = el("button", "tel-chiffre"); b.type = "button"; if (c.vers) b.dataset.ongletVers = c.vers;
          b.appendChild(el("span", "tel-chiffre-l", c.l)); b.appendChild(el("b", "tel-chiffre-v", c.v.trim()));
          b.appendChild(el("small", "tel-chiffre-s", (c.p ? c.p + " · " : "") + c.s.trim()));
          box.appendChild(b);
        });
        v.classList.add("tel-a-chiffres");
      }
    }
    // 2. les rubriques (tuiles) : plus affichées sur le téléphone (le menu ☰ les donne toutes)
    var rub = v.querySelector(".tel-esp-rubriques");
    if (!rub) {
      rub = el("section", "tel-esp-rubriques"); rub.dataset.onglet = acc.dataset.onglet;
      rub.appendChild(el("h2", "tel-esp-rub-t", "Tout votre espace"));
      Array.prototype.forEach.call(acc.querySelectorAll(".tel-esp-groupe"), function (g) { rub.appendChild(g); });
      var tous = v.querySelectorAll('[data-onglet="' + acc.dataset.onglet + '"]');
      var dernier = tous[tous.length - 1];
      dernier.parentNode.insertBefore(rub, dernier.nextSibling);
    }
    rub.classList.toggle("hors-onglet", acc.classList.contains("hors-onglet"));
    // 3. l'activité récente : une ligne par élément, la pastille ronde à la couleur de l'état
    Array.prototype.forEach.call(v.querySelectorAll(".tb2-rang:not(.tb2-entete):not(.tel-ligne-etat), .ls-pa-i .ls-rang:not(.ls-entete):not(.tel-ligne-etat)"), function (r) {
      var e = r.querySelector(".tb2-etat, .tb2-etat-vert, .tb2-etat-jaune, .tb2-etat-gris, [class*='tb2-etat-']"), t = (e ? e.textContent : r.textContent).toLowerCase();
      var ton = /retenue|confirm|en ligne|accept|payé|valid/.test(t) ? "fait" : /nouvelle|envoy|attente|vue/.test(t) ? "attente" : /refus|expir|non retenue|annul/.test(t) ? "ko" : "cours";
      r.classList.add("tel-ligne-etat", "tel-e-" + ton);
      var bt = r.querySelector(".tb2-fin button, .tb2-fin a");
      if (bt && !r.dataset.telClic) { r.dataset.telClic = "1"; r.addEventListener("click", function (ev) { if (ev.target.closest("button, a")) return; bt.click(); }); }
    });
  }
  /* ---------- l'accueil : « Ma fiche » (ce que les autres voient) et « Créer » (les actions de base) ---------- */
  function clicOnglet(v, o, puis) {
    var b = v.querySelector('.co-nav [data-onglet-vers="' + o + '"]'); if (b) b.click();
    if (puis) setTimeout(puis, 350);
    window.scrollTo(0, 0);
  }
  function boutonTexte(racine, re) { return Array.prototype.filter.call((racine || document).querySelectorAll("button"), function (b) { return re.test(b.textContent); })[0]; }
  var ACTIONS = {
    "v-structure": [["annonce", "Publier une offre", function (v) { clicOnglet(v, "offres", function () { var b = document.getElementById("nouvelle-offre"); if (b) b.click(); }); }],
                    ["sejours", "Publier un séjour ou un accueil", function (v) { clicOnglet(v, "sejours", function () { var b = boutonTexte(document.getElementById("sj-liste"), /Créer un séjour/); if (b) b.click(); }); }]],
    "v-candidat": [["envoi", "Décrire ce que je cherche", "/trouver-un-poste/demande/"]],
    "v-parent": [["envoi", "Décrire mon besoin", "/enfants/demande/"], ["chercher", "Trouver une colo ou un accueil", "/enfants/"]],
    "v-organisme": []
  };
  function initiales(n) { var m = (n || "").replace(/^(L'|Le |La |Les )/i, "").split(/\s+/).filter(function (w) { return w && !/^(de|des|du|la|le|les|et|d'|l')$/i.test(w); }); return ((m[0] || "?")[0] + (m[1] ? m[1][0] : "")).toUpperCase(); }
  function maFiche(v) {
    var acc = v.querySelector(".tel-esp-accueil"); if (!acc || v.id === "v-admin") return;
    var E = window.FRA_ESPACE || {}, nom = nomCompte(), k = acc.querySelector(".tel-fiche-moi");
    if (!k) {
      k = el("section", "tel-fiche-moi");
      var t = el("div", "tel-chiffres-t"); t.appendChild(el("h2", null, v.id === "v-structure" ? "Ma page" : v.id === "v-parent" ? "Ma famille" : "Ma fiche")); k.appendChild(t);
      var c = el("div", "tel-fm-carte"); k.appendChild(c);
      var a = el("div", "tel-actions"); k.appendChild(a);
      (ACTIONS[v.id] || []).forEach(function (x) {
        var b = el(typeof x[2] === "string" ? "a" : "button", "tel-action");
        if (typeof x[2] === "string") b.href = x[2]; else { b.type = "button"; b.addEventListener("click", function () { x[2](v); }); }
        b.appendChild(icone(x[0], 30)); b.appendChild(el("span", null, x[1])); a.appendChild(b);
      });
      var apres = acc.querySelector(".tel-chiffres") || acc.querySelector(".tel-esp-bonjour");
      acc.insertBefore(k, apres ? apres.nextSibling : acc.firstChild);
    }
    // la carte : qui je suis, où j'en suis, voir et modifier
    var c2 = k.querySelector(".tel-fm-carte"), info = [], etat = "", ok = true, voir = null, modif = null;
    if (v.id === "v-structure") {
      var st = E.structure ? E.structure() : null;
      if (st) { nom = st.nom || nom; info.push([st.ville, st.departement ? "(" + st.departement + ")" : ""].filter(Boolean).join(" ")); ok = !!st.verifiee; etat = st.verifiee ? "Vérifiée · en ligne" : "En vérification"; }
      var pc = Array.prototype.filter.call(v.querySelectorAll(".tb2-ligne b"), function (b) { return /remplie à/.test(b.textContent); })[0];
      if (pc) info.push(pc.textContent.trim().replace(/^Votre page est /, "Page "));
      voir = document.querySelector("#bloc-structure .as-voir-fiche"); modif = "page";
    } else if (v.id === "v-candidat") {
      var sc = v.querySelector(".tb-score"), et = v.querySelector(".tb-etat");
      if (sc) info.push("Profil rempli : " + sc.textContent.trim());
      ok = !!(et && et.classList.contains("tb-etat-ok")); etat = ok ? "Visible par les structures" : "Pas encore visible";
      voir = document.querySelector("#bloc-profil .as-voir-fiche"); modif = "profil";
    } else if (v.id === "v-parent") {
      var n = v.querySelectorAll('[data-onglet="tableau"] .pa-enfant').length;
      info.push(n ? n + " enfant" + (n > 1 ? "s" : "") + " dans l'espace" : "Aucun enfant ajouté"); etat = "Gratuit"; modif = "enfants";
    } else if (v.id === "v-organisme") { etat = "Organisme de formation"; modif = "fiche"; }
    var cle = [nom, info.join("|"), etat, ok].join("/");
    if (c2.dataset.cle === cle) return; c2.dataset.cle = cle; c2.textContent = "";
    var h = el("div", "tel-fm-h"); h.appendChild(el("span", "tel-fm-logo", initiales(nom)));
    var hn = el("div"); hn.appendChild(el("b", null, nom)); if (etat) hn.appendChild(el("span", "tel-fm-etat" + (ok ? " tel-fm-ok" : ""), etat)); h.appendChild(hn); c2.appendChild(h);
    info.forEach(function (x) { if (x) c2.appendChild(el("p", "tel-fm-info", x)); });
    var bs = el("div", "tel-fm-boutons");
    if (voir) { var b1 = el("button", "tel-fm-b", v.id === "v-structure" ? "Voir ma page" : "Voir ma fiche"); b1.type = "button"; b1.addEventListener("click", function () { voir.click(); }); bs.appendChild(b1); }
    if (modif) { var b2 = el("button", "tel-fm-b tel-fm-b2", v.id === "v-parent" ? "Mes enfants" : "Modifier"); b2.type = "button"; b2.addEventListener("click", function () { clicOnglet(v, modif); }); bs.appendChild(b2); }
    c2.appendChild(bs);
  }
  /* ---------- le formulaire d'une offre, étape par étape (comme les autres formulaires de l'espace) ---------- */
  function etapesOffre() { ["f-offre", "f-centre"].forEach(function (id) { etapesForm(document.getElementById(id)); }); }
  function etapesForm(f) {
    if (!f || f.dataset.telEtapes || !window.FRA_ETAPES) return;
    var pied = f.querySelector(".fm-pied"), loi = f.querySelector(".fm-loi");
    var annuler = pied && Array.prototype.filter.call(pied.querySelectorAll("button"), function (b) { return /Annuler/.test(b.textContent); })[0];
    if (annuler) annuler.classList.add("tel-annuler-pied");
    window.FRA_ETAPES(f, Array.prototype.slice.call(f.querySelectorAll(":scope > fieldset.fm-bloc")), [pied, loi].filter(Boolean),
      function (b) { var lg = b.querySelector("legend"); return lg ? lg.textContent.replace(/^\d+/, "").trim() : ""; }, annuler);
  }

  /* ---------- le menu ☰ : les groupes se déplient, comme chez Affilae ---------- */
  function groupesMenu(v) {
    var nav = v.querySelector(".co-nav"); if (!nav || nav.dataset.telGroupes) return;
    nav.dataset.telGroupes = "1";
    Array.prototype.forEach.call(nav.querySelectorAll(":scope > .co-groupe"), function (g) {
      var corps = el("div", "tel-gr-corps"), x = g.nextElementSibling;
      while (x && !x.classList.contains("co-groupe") && !x.classList.contains("co-moi")) { var y = x.nextElementSibling; corps.appendChild(x); x = y; }
      if (!corps.children.length) return;
      // un groupe d'une seule rubrique (« Aide » → Guide de l'espace, « Mon compte » → Mon profil) : la rubrique directement
      if (corps.children.length === 1) { var seul = corps.firstChild; seul.classList.add("tel-gr-seul"); g.parentNode.insertBefore(seul, g.nextSibling); g.hidden = true; return; }
      var b = el("button", "tel-gr-t"); b.type = "button"; b.setAttribute("aria-expanded", "false");
      var ic0 = corps.querySelector('[data-onglet-vers]:not([data-onglet-vers="tableau"]):not([data-onglet-vers="accueil"]) svg'); if (ic0) b.appendChild(ic0.cloneNode(true)).classList.add("tel-gr-ic");
      b.appendChild(el("span", null, g.textContent.trim()));
      b.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>');
      b.addEventListener("click", function () { var o = b.getAttribute("aria-expanded") !== "true"; b.setAttribute("aria-expanded", o ? "true" : "false"); corps.hidden = !o; });
      corps.hidden = true; g.hidden = true;
      g.parentNode.insertBefore(b, g.nextSibling); b.parentNode.insertBefore(corps, b.nextSibling);
    });
    decouvrirMenu(nav);
  }
  /* le reste du site (liens du pied de page, masqué sur téléphone) : un groupe repliable en bas du menu */
  var ICD = { gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
    newspaper: '<path d="M15 18h-5"/><path d="M18 14h-8"/><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2"/><rect width="8" height="4" x="10" y="6" rx="1"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    "circle-question-mark": '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    "book-open": '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>' };
  function decouvrirMenu(nav) {
    var liens = window.FRA_DECOUVRIR; if (!liens || nav.querySelector(".tel-decouvrir")) return;
    var corps = el("div", "tel-gr-corps tel-decouvrir");
    liens.forEach(function (x) {
      var a = el("a", "tel-nav-lien"); a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICD[x[2]] || "") + "</svg>"; a.appendChild(el("span", null, x[0]));
      a.href = x[1]; a.setAttribute("data-sortie", ""); corps.appendChild(a);
    });
    var b = el("button", "tel-gr-t"); b.type = "button"; b.setAttribute("aria-expanded", "false");
    b.insertAdjacentHTML("beforeend", '<svg class="tel-gr-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-1.8 5.4a2 2 0 0 1-1.28 1.28l-5.4 1.8 1.8-5.4a2 2 0 0 1 1.28-1.28z"/></svg>');
    b.appendChild(el("span", null, "Découvrir Fil Roug'Anim"));
    b.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>');
    b.addEventListener("click", function () { var o = b.getAttribute("aria-expanded") !== "true"; b.setAttribute("aria-expanded", o ? "true" : "false"); corps.hidden = !o; });
    corps.hidden = true;
    var moi = nav.querySelector(":scope > .co-moi");
    nav.insertBefore(b, moi); nav.insertBefore(corps, moi);
  }
  function tableauEnTete(v) {
    var nav = v.querySelector(".co-nav"), t = nav && nav.querySelector('.tel-gr-corps [data-onglet-vers="' + accueilDe(v) + '"]'), g = nav && nav.querySelector(".tel-gr-t");
    if (t && g) { var c = t.parentNode; nav.insertBefore(t, g); if (!c.children.length) { c.previousElementSibling.remove(); c.remove(); } }
  }
  var groupeVu = {};
  function ouvrirGroupeCourant(v) {
    var c = v.querySelector(".co-nav .tel-gr-corps [aria-current]"); if (!c) return;
    if (groupeVu[v.id] === c.dataset.ongletVers) return; groupeVu[v.id] = c.dataset.ongletVers;
    var corps = c.closest(".tel-gr-corps"), b = corps.previousElementSibling;
    if (corps.hidden && b) { corps.hidden = false; b.setAttribute("aria-expanded", "true"); }
  }
  /* ---------- pas de doublon avec l'accueil : un bouton d'en-tête qui fait la même chose qu'un bouton de l'accueil est masqué ---------- */
  function sansDoublonEntete(v) {
    var acc = v.querySelector(".tel-esp-accueil"), e = v.querySelector(".co-entete .co-e-actions"); if (!acc || !e) return;
    // seulement sur le tableau de bord (là où les actions de l'accueil sont à l'écran) : ailleurs, les boutons de l'en-tête restent
    if (acc.hidden || !acc.offsetParent) { Array.prototype.forEach.call(e.querySelectorAll(".tel-doublon-acc"), function (b) { b.classList.remove("tel-doublon-acc"); }); return; }
    var hrefs = {}, textes = {};
    Array.prototype.forEach.call(acc.querySelectorAll(".tel-action, .tel-fm-b"), function (b) { if (b.getAttribute("href")) hrefs[b.getAttribute("href")] = 1; textes[b.textContent.trim().toLowerCase()] = 1; });
    Array.prototype.forEach.call(e.children, function (b) {
      if (b.classList.contains("co-e-guide")) return;
      var d = (b.getAttribute("href") && hrefs[b.getAttribute("href")]) || textes[b.textContent.trim().toLowerCase()];
      b.classList.toggle("tel-doublon-acc", !!d);
    });
  }
  // Demandes reçues (structure) : « Comment ça marche » ouvre l'explication du guide de l'espace, dans la fenêtre de lecture
  document.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest("#v-structure .co-entete .co-e-guide");
    if (!a || racine.dataset.espOnglet !== "demandes" || !window.FRA_ESPACE || !window.FRA_ESPACE.ouvrirFiche) return;
    var sec = Array.prototype.filter.call(document.querySelectorAll('#v-structure [data-onglet="guide"] .gd-r'), function (x) { var h = x.querySelector("h3"); return h && /Demandes reçues/.test(h.textContent); })[0];
    if (!sec) return;
    ev.preventDefault(); ev.stopPropagation();
    var page = el("div", "esp-lecture tel-lecture-guide"); var t = el("div", "esp-lecture-tete"); t.appendChild(el("p", "fs-sur", "Comment ça marche")); page.appendChild(t);
    page.appendChild(sec.cloneNode(true)); window.FRA_ESPACE.ouvrirFiche(page);
  }, true);
  // les exemples (page de structure, profil, séjour) : la vraie page du site, dans le même onglet, pour voir exactement ce qu'on voit sur le site
  document.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest("#espace-compte a[href*='exemple']");
    if (!a || ev.button !== 0) return;
    ev.preventDefault(); ev.stopPropagation(); location.href = a.getAttribute("href");
  }, true);
  // Demandes des familles : les filtres seulement quand il y a des demandes
  function familles() {
    var f = document.querySelector("#sj-demandes .sj-filtres"); if (!f) return;
    var t = f.querySelector(".sj-filtre"); f.hidden = !!(t && /·\s*0\s*$/.test(t.textContent));
  }
  /* ---------- l'éditeur de séjour : une barre d'avancement à la place de la frise des 10 étapes ---------- */
  function barreSejour() {
    // les boutons du bas de l'éditeur de séjour : chacun sa place, quelle que soit l'étape (l'en-tête : telephone.js, tel-pas)
    document.querySelectorAll(".sj-editeur .sj-nav > button").forEach(function (x) {
      if (/Précédent/.test(x.textContent)) x.classList.add("tel-sj-prec");
      else if (/brouillon/i.test(x.textContent)) x.classList.add("tel-sj-brouil");
    });
  }
  /* ---------- organisme, « Mes départements » : comment ça marche en 3 étapes, la carte avec le zoom sur l'Île-de-France
     (Paris et la petite couronne sont minuscules sur la France entière), et une fiche quand on touche un département :
     son prix, son état, et le bouton pour l'ajouter. organisme.js redessine la page à chaque choix : on repose tout. ---------- */
  var depVu = null, passe = false;
  function depDe(p) { var t = p.querySelector("title"), m = t && /^(.*) \(([0-9AB]{2,3})\) · (.*)$/.exec(t.textContent); return m ? { nom: m[1], d: m[2], info: m[3], p: p } : null; }
  function cheminDe(d) { var r = null; Array.prototype.forEach.call(document.querySelectorAll("#og-zones .og-carte-boite .og-svg .og-dep"), function (p) { var x = depDe(p); if (x && x.d === d) r = p; }); return r; }
  function ficheDep(box) {
    var f = box.querySelector(".tel-dep"); if (!f) { f = el("div", "tel-dep"); box.appendChild(f); }
    f.textContent = "";
    Array.prototype.forEach.call(document.querySelectorAll("#og-zones .og-dep"), function (q) { var y = depDe(q); q.classList.toggle("tel-dep-vu", !!y && y.d === depVu); });
    var p = depVu && cheminDe(depVu), x = p && depDe(p);
    if (!x) { f.appendChild(el("p", "tel-dep-vide", "Touchez un département sur la carte pour voir son prix.")); return; }
    var choisi = p.classList.contains("og-choisi"), mien = p.classList.contains("og-mien"), pris = p.classList.contains("og-pris");
    var t = el("div", "tel-dep-t"); t.appendChild(el("b", null, x.nom + " (" + x.d + ")"));
    t.appendChild(el("span", "tel-dep-etat tel-dep-" + (mien ? "mien" : pris ? "pris" : choisi ? "choisi" : "libre"), mien ? "Le vôtre" : pris ? "Déjà pris" : choisi ? "Dans votre sélection" : "Libre"));
    f.appendChild(t);
    var m = /^(.*) le clic, plafond (.*) par an/.exec(x.info);
    if (m) {
      var ch = el("div", "tel-dep-ch");
      [[m[1], "par clic compté"], [m[2], "au plus, sur un an"]].forEach(function (c) { var d = el("div"); d.appendChild(el("b", null, c[0])); d.appendChild(el("small", null, c[1])); ch.appendChild(d); });
      f.appendChild(ch);
    }
    if (!mien && !pris) {
      var b = el("button", choisi ? "tel-dep-b tel-dep-retirer" : "tel-dep-b", choisi ? "Retirer de ma sélection" : "Ajouter à ma sélection"); b.type = "button";
      b.addEventListener("click", function () { passe = true; p.dispatchEvent(new MouseEvent("click", { bubbles: true })); passe = false; });
      f.appendChild(b);
    }
  }
  function organismeZones() {
    var c = document.getElementById("og-zones"); if (!c || !c.offsetParent) return;
    var boite = c.querySelector(".og-carte-boite"), svg = boite && boite.querySelector(".og-svg"); if (!svg) return;
    if (boite.dataset.tel === "1" && boite.querySelector(".tel-zoom")) { ficheDep(boite); return; }
    boite.dataset.tel = "1";
    // 1. comment ça marche, en trois étapes (à la place du long paragraphe)
    var tete = c.querySelector(".og-zones-tete");
    if (tete && !tete.querySelector(".tel-og-etapes")) {
      var prix = (/Vous payez ([0-9,]+ €) par clic/.exec(tete.textContent) || [, "0,50 €"])[1];
      var ol = el("ol", "tel-og-etapes");
      [["Vous choisissez vos départements", "Gratuit : rien à payer aujourd'hui, ni carte bancaire à donner. Un seul organisme par département, premier arrivé."],
       ["Un jeune de ce département clique vers vos sessions", prix + " le clic. Une même personne ne compte qu'une fois par jour, les robots jamais."],
       ["Une facture au début de chaque mois", "Pour les clics du mois écoulé, jamais plus que le plafond du département. Moins de 10 € : rien à payer. Arrêt quand vous voulez."]
      ].forEach(function (e, i) { var li = el("li"); li.appendChild(el("i", null, String(i + 1))); var d = el("div"); d.appendChild(el("b", null, e[0])); d.appendChild(el("span", null, e[1])); li.appendChild(d); ol.appendChild(li); });
      tete.insertBefore(el("h3", "tel-og-h", "Comment ça marche"), tete.firstChild);
      tete.insertBefore(ol, tete.children[1]);
    }
    // 2. la légende sous la carte ; la carte se zoome comme Google Maps : deux doigts pour zoomer et déplacer, les boutons + et −
    var lg = boite.querySelector(".og-legende"); if (lg) boite.appendChild(lg);
    var note = Array.prototype.filter.call(boite.querySelectorAll(".og-petit"), function (x) { return /Paris et la petite couronne/.test(x.textContent); })[0]; if (note) note.hidden = true;
    zoomCarte(svg);
    ficheDep(boite);
  }
  // le zoom de la carte des départements (la vue est gardée quand organisme.js redessine la carte après un choix)
  var vue = null, vueBase = null;
  function zoomCarte(svg) {
    var v0 = svg.getAttribute("viewBox").split(/\s+/).map(Number); vueBase = { x: v0[0], y: v0[1], w: v0[2], h: v0[3] };
    if (!vue) vue = { x: vueBase.x, y: vueBase.y, w: vueBase.w, h: vueBase.h };
    var cadre = el("div", "tel-zoom"); svg.parentNode.insertBefore(cadre, svg); cadre.appendChild(svg);
    // les numéros des départements, quand on a zoomé (sinon la carte entière serait illisible)
    var ns = "http://www.w3.org/2000/svg", noms = document.createElementNS(ns, "g"); noms.setAttribute("class", "tel-zoom-n");
    Array.prototype.forEach.call(svg.querySelectorAll(".og-dep"), function (p) {
      var x = depDe(p); if (!x) return; var b = p.getBBox(), t = document.createElementNS(ns, "text");
      t.setAttribute("x", b.x + b.width / 2); t.setAttribute("y", b.y + b.height / 2); t.textContent = x.d;
      if (p.classList.contains("og-choisi")) t.setAttribute("class", "tel-zoom-clair"); noms.appendChild(t);
    });
    svg.appendChild(noms);
    function poser() {
      var min = vueBase.w / 10;
      vue.w = Math.max(min, Math.min(vueBase.w, vue.w)); vue.h = vue.w * vueBase.h / vueBase.w;
      vue.x = Math.max(vueBase.x, Math.min(vueBase.x + vueBase.w - vue.w, vue.x)); vue.y = Math.max(vueBase.y, Math.min(vueBase.y + vueBase.h - vue.h, vue.y));
      svg.setAttribute("viewBox", vue.x + " " + vue.y + " " + vue.w + " " + vue.h);
      cadre.classList.toggle("tel-zoome", vue.w < vueBase.w - 1);
      cadre.classList.toggle("tel-zoom-nums", vue.w < vueBase.w * .5);
      noms.setAttribute("font-size", String(vue.w / 30));
    }
    function zoomer(k, cx, cy) { var nw = vue.w / k; vue.x = cx - (cx - vue.x) * nw / vue.w; vue.y = cy - (cy - vue.y) * nw / vue.w; vue.w = nw; poser(); }
    function point(x, y) { var r = svg.getBoundingClientRect(); return { x: vue.x + (x - r.left) / r.width * vue.w, y: vue.y + (y - r.top) / r.height * vue.h }; }
    var ctl = el("div", "tel-zoom-b");
    [["+", "Zoomer", 1.8], ["−", "Dézoomer", 1 / 1.8]].forEach(function (z) {
      var b = el("button", null, z[0]); b.type = "button"; b.setAttribute("aria-label", z[1]);
      b.addEventListener("click", function () { zoomer(z[2], vue.x + vue.w / 2, vue.y + vue.h / 2); }); ctl.appendChild(b);
    });
    cadre.appendChild(ctl);
    var aide = el("p", "tel-zoom-aide", "Deux doigts pour zoomer"); cadre.appendChild(aide);
    // deux doigts : zoomer et déplacer ; un doigt fait défiler la page (comme une carte Google dans une page)
    var g = null;
    cadre.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 2) return;
      var a = e.touches[0], b = e.touches[1];
      g = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), m: point((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2), v: { x: vue.x, y: vue.y, w: vue.w } };
      aide.classList.add("tel-cache");
    }, { passive: true });
    cadre.addEventListener("touchmove", function (e) {
      if (!g || e.touches.length !== 2) return;
      e.preventDefault();
      var a = e.touches[0], b = e.touches[1], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      var r = svg.getBoundingClientRect(), mx = (a.clientX + b.clientX) / 2, my = (a.clientY + b.clientY) / 2;
      vue.w = g.v.w * g.d / d; vue.h = vue.w * vueBase.h / vueBase.w;
      vue.w = Math.max(vueBase.w / 10, Math.min(vueBase.w, vue.w)); vue.h = vue.w * vueBase.h / vueBase.w;
      vue.x = g.m.x - (mx - r.left) / r.width * vue.w; vue.y = g.m.y - (my - r.top) / r.height * vue.h;
      poser();
    }, { passive: false });
    cadre.addEventListener("touchend", function (e) { if (e.touches.length < 2) g = null; });
    poser();
  }

  // toucher un département (sur la carte ou dans le zoom) : sa fiche d'abord ; on l'ajoute avec le bouton
  document.addEventListener("click", function (e) {
    if (passe || !e.target.closest) return;
    var p = e.target.closest("#og-zones .og-dep"); if (!p) return;
    var x = depDe(p); if (!x) return;
    e.preventDefault(); e.stopPropagation();
    depVu = x.d; Array.prototype.forEach.call(document.querySelectorAll("#og-zones .og-dep"), function (q) { var y = depDe(q); q.classList.toggle("tel-dep-vu", !!y && y.d === depVu); });
    var boite = document.querySelector("#og-zones .og-carte-boite"); if (boite) { ficheDep(boite); var f = boite.querySelector(".tel-dep"); if (f && f.getBoundingClientRect().bottom > window.innerHeight - 90) f.scrollIntoView({ block: "center", behavior: "smooth" }); }
  }, true);

  /* ---------- organisme, « Clics et factures » : chaque chiffre dit ce qu'il est, et le paiement s'explique ---------- */
  function organismeFactures() {
    var c = document.getElementById("og-factures"); if (!c || !c.offsetParent) return;
    Array.prototype.forEach.call(c.querySelectorAll(".ls-table"), function (t) {
      var noms = Array.prototype.map.call(t.querySelectorAll(".ls-entete > span"), function (x) { return x.textContent.trim(); });
      Array.prototype.forEach.call(t.querySelectorAll(".ls-rang:not(.ls-entete)"), function (r) {
        Array.prototype.forEach.call(r.children, function (cel, i) {
          if (!cel.classList.contains("ls-doux") || cel.dataset.tel) return;
          cel.dataset.tel = "1"; var v = cel.textContent; cel.textContent = "";
          cel.appendChild(el("b", null, v)); cel.appendChild(el("small", null, (noms[i] || "").replace("Prix du clic", "le clic").replace("Plafond par an", "plafond par an").replace("Clics comptés", "clics comptés").replace("Montant", "à payer")));
        });
        var a = r.querySelector("a.ls-postuler");
        if (a && !a.dataset.tel) {
          a.dataset.tel = "1";
          var m = r.querySelectorAll(".ls-doux b")[1];
          a.textContent = "Payer " + (m ? m.textContent : "") + " par carte";
          var n = el("p", "tel-paie");
          n.appendChild(el("b", null, "Paiement sécurisé par Stripe"));
          n.appendChild(document.createTextNode(", notre prestataire de paiement : la page s'ouvre dans un nouvel onglet. La même facture vous a été envoyée par e-mail."));
          a.parentNode.appendChild(n);
        }
      });
    });
  }

  function regarder() {
    var v = vueVisible();
    if (!v || !document.body.classList.contains("en-app")) { racine.classList.remove("tel-espace"); var d = document.getElementById("tel-dock-admin"); if (d) d.hidden = true; return; }
    racine.classList.add("tel-espace");
    racine.dataset.espace = v.id;
    construire(v); majPastilles(v); boutonsVides(v); etiqueterTableaux(v); alerteParent(v); tableauAffilae(v); maFiche(v); etapesOffre(); groupesMenu(v); tableauEnTete(v); ouvrirGroupeCourant(v); sansDoublonEntete(v); familles(); barreSejour(); organismeZones(); organismeFactures();
    var cour = v.querySelector(".co-nav [data-onglet-vers][aria-current]");
    racine.dataset.espOnglet = cour ? cour.dataset.ongletVers : "";
    racine.classList.toggle("tel-esp-tableau", !!(cour && cour.dataset.ongletVers === accueilDe(v)));
    dockAdmin(v, cour);
    // la page ouverte n'a pas d'icône dans la barre (ouverte depuis le menu) : c'est le ☰ qui s'allume
    Array.prototype.forEach.call(document.querySelectorAll(".app-dock:not([hidden])"), function (dk) {
      var m = dk.querySelector(".app-dock-menu"); if (!m) return;
      // l'icône de l'onglet ouvert (même pour l'administration, dont le menu marque aussi l'espace ouvert)
      Array.prototype.forEach.call(dk.querySelectorAll("[data-dock]"), function (d) { if (cour && d.dataset.dock === cour.dataset.ongletVers) d.setAttribute("aria-current", "page"); else d.removeAttribute("aria-current"); });
      m.classList.toggle("tel-actif", !dk.querySelector("[data-dock][aria-current]"));
    });
    // l'administrateur dans un autre espace : le retour à l'administration, dans le menu ☰ (à la place du gros bandeau)
    if (document.body.classList.contains("est-admin") && v.id !== "v-admin") {
      var nv = v.querySelector(".co-nav");
      if (nv && !nv.querySelector(".tel-retour-admin")) { var ra = el("a", "tel-retour-admin", "← Revenir à l'administration"); ra.href = "?role=admin"; nv.insertBefore(ra, nv.firstChild); }
    }
    // l'accueil en tuiles suit l'onglet ouvert, même s'il est né après le premier affichage
    var acc = v.querySelector(".tel-esp-accueil");
    if (acc && cour) acc.classList.toggle("hors-onglet", cour.dataset.ongletVers !== accueilDe(v));
    var rb = v.querySelector(".tel-esp-rubriques"); if (rb && cour) rb.classList.toggle("hors-onglet", cour.dataset.ongletVers !== accueilDe(v));
  }
  var dernierY = window.scrollY;
  window.addEventListener("scroll", function () {
    var y = window.scrollY, d = y - dernierY;
    if (Math.abs(d) < 8) return;
    racine.classList.toggle("tel-dock-mini", d > 0 && y > 120 && !document.body.classList.contains("menu-ouvert"));
    dernierY = y;
  }, { passive: true });
  var attente = null;
  new MutationObserver(function () { clearTimeout(attente); attente = setTimeout(regarder, 60); })
    .observe(document.body, { attributes: true, childList: true, subtree: true, attributeFilter: ["hidden", "class"] });
  // l'éditeur de séjour se redessine à chaque étape : la barre suit
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".sj-editeur")) setTimeout(barreSejour, 60); });
  regarder();
})();

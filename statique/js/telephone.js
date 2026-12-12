// Téléphone (≤ 700px) : la barre du haut façon application (recherche en pilule, catégories, compte), la feuille de recherche
// plein écran, la barre d'onglets du bas qui s'efface quand on lit. Sur ordinateur, rien de visible (tout est caché par da.css).
/* les liens du pied de page (masqué sur téléphone), repris dans l'onglet Profil et dans le menu de l'espace */
window.FRA_DECOUVRIR = [
  ["Bons plans partenaires", "/bons-plans/", "gift"],
  ["Le blog", "/blog/", "newspaper"],
  ["Outils gratuits", "/outils/", "wrench"],
  ["Questions fréquentes", "/se-former/questions-frequentes/", "circle-question-mark"],
  ["Le lexique de l'animation", "/lexique/", "book-open"],
  ["Les chiffres du site", "/chiffres/", "chart"],
  ["Qui fait Fil Roug'Anim ?", "/a-propos/", "info"],
  ["Contact", "/contact/", "mail"]
];
(function () {
  "use strict";
  /* -- la recherche qui sort de la barre et y retourne (comme l'application Airbnb) : une carte blanche « fantôme » passe
     de la pilule à la grande carte « Où ? » (ouverture) ou de la grande carte à la pilule (fermeture), en 380ms, pendant que
     le reste glisse et s'efface (telephone.css : tel-cherche-anim, tel-cherche-sort). Partagé par les trois scripts. -- */
  var DUREE = 380, COURBE = "cubic-bezier(.2, 0, 0, 1)";
  window.FRA_MORPH = function (sens, carte, pilule, fini) {
    if (!carte || !pilule || !carte.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { if (fini) fini(); return; }
    var a = pilule.getBoundingClientRect(), b = carte.getBoundingClientRect();
    if (!a.width || !b.width) { if (fini) fini(); return; }
    var f = document.createElement("div"); f.className = "tel-fantome";
    var t = pilule.querySelector("span"); if (t) { var c = t.cloneNode(true); c.className = "tel-fantome-t"; f.appendChild(c); }
    document.body.appendChild(f);
    var petit = { left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px", borderRadius: (a.height / 2) + "px", boxShadow: "0 3px 12px -2px rgba(23,25,29,.14)" };
    var grand = { left: b.left + "px", top: b.top + "px", width: b.width + "px", height: b.height + "px", borderRadius: "32px", boxShadow: "0 8px 24px rgba(0,0,0,.16)" };
    var de = sens === "ouvrir" ? petit : grand, vers = sens === "ouvrir" ? grand : petit;
    carte.classList.add("tel-morph-cache");
    f.animate([de, vers], { duration: DUREE, easing: COURBE, fill: "forwards" });
    if (t) f.firstChild.animate(sens === "ouvrir" ? [{ opacity: 1 }, { opacity: 0, offset: .35 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }], { duration: DUREE, fill: "forwards" });
    setTimeout(function () {
      carte.classList.remove("tel-morph-cache");
      if (sens === "ouvrir" && carte.animate) carte.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "ease-out" });
      f.remove(); if (sens === "fermer" && pilule.blur) pilule.blur(); if (fini) fini();
    }, DUREE);
  };

  var tel = window.matchMedia("(max-width: 700px)");
  var racine = document.documentElement;
  var barre = document.querySelector(".tel-barre");
  var feuille = document.querySelector(".tel-feuille");
  if (!barre || !feuille) return;
  var corps = feuille.querySelector(".tel-feuille-corps");
  var pilule = barre.querySelector(".tel-pilule");
  var lieu = barre.querySelector("[data-tel-lieu]");
  var boutonFiltres = barre.querySelector(".tel-filtres");

  // les pages de sessions (Se former) : copie de la page de résultats d'Airbnb, réglée dans telephone-sessions.js
  // pages de recherche façon Airbnb : sessions (telephone-sessions.js), offres, annuaire des structures, enfants (telephone-annuaires.js)
  var ab = !!document.querySelector("main form.recherche.rv, main #filtres-offres, main #sjc-filtres, main .an2-recherche form");
  if (ab && tel.matches) racine.classList.add("tel-ab");

  // la page Structures (/recruter/) : plus légère à lire (telephone.css, tel-recruter) — mêmes textes, rangés autrement :
  // l'essentiel en tuiles à icônes, les tarifs en trois cartes (le tableau détaillé replié), les questions toutes repliées
  if (tel.matches && /^\/recruter\/$/.test(location.pathname)) (function () {
    racine.classList.add("tel-recruter");
    var dossier = (document.querySelector(".tel-barre") || { dataset: {} }).dataset.icones || "/illus/icones/";
    function im(n) { var i = document.createElement("img"); i.src = dossier + n + ".png"; i.alt = ""; i.width = 28; i.height = 28; return i; }
    var IC = ["tout", "structure", "coin", "budget"];
    Array.prototype.forEach.call(document.querySelectorAll("main .rc2-ruban > li"), function (li, k) { li.insertBefore(im(IC[k] === "coin" ? "benevole" : IC[k]), li.firstChild); });
    var P = ["animateur", "sejours"];
    Array.prototype.forEach.call(document.querySelectorAll("main #usages .fs-porte"), function (c, k) { var t = c.querySelector(".fs-porte-t"); if (t) t.insertBefore(im(P[k] || "structure"), t.firstChild); });
    var tab = document.querySelector("main #tarifs .le-table");
    if (tab && !tab.closest("details")) {
      var d = document.createElement("details"); d.className = "tel-detail";
      var sm = document.createElement("summary"); sm.textContent = "Ce que comprend chaque formule"; d.appendChild(sm);
      tab.parentNode.insertBefore(d, tab); d.appendChild(tab);
      var prix = document.querySelector("main #tarifs .rc2-prix"); if (prix) prix.parentNode.insertBefore(prix, d);
      // « Le détail dans les conditions de vente » : dans le dépliant, en petit et en gris
      var cgv = document.querySelector("main #tarifs .le-tout"); if (cgv) { cgv.classList.add("tel-cgv"); d.appendChild(cgv); }
    }
    Array.prototype.forEach.call(document.querySelectorAll("main #questions details[open]"), function (x) { x.open = false; });
  })();

  // la barre d'onglets du bas, plus fluide : l'onglet touché s'allume tout de suite (avant le chargement de la page, avec le
  // petit rebond de l'icône), et la page visée se précharge dès que le doigt se pose
  (function () {
    var ong = document.querySelector(".tel-onglets"); if (!ong) return;
    var vus = {};
    function precharger(a) {
      if (!a || vus[a.href] || a.href === location.href) return; vus[a.href] = 1;
      var l = document.createElement("link"); l.rel = "prefetch"; l.href = a.href; document.head.appendChild(l);
    }
    ong.addEventListener("touchstart", function (e) { precharger(e.target.closest("a")); }, { passive: true });
    ong.addEventListener("mouseover", function (e) { precharger(e.target.closest("a")); });
    ong.addEventListener("click", function (e) {
      var a = e.target.closest("a"); if (!a) return;
      Array.prototype.forEach.call(ong.querySelectorAll("a"), function (x) { x.removeAttribute("aria-current"); x.classList.remove("tel-pop"); });
      a.setAttribute("aria-current", "page"); void a.offsetWidth; a.classList.add("tel-pop");
    });
  })();

  // le style « lumière » (telephone.css) : des lumières floues derrière le haut de chaque page
  if (tel.matches && !document.querySelector(".tel-lumieres")) {
    var lum = document.createElement("div"); lum.className = "tel-lumieres"; lum.setAttribute("aria-hidden", "true");
    ["a", "b", "c"].forEach(function (k) { var x = document.createElement("span"); x.className = "tel-lum tel-lum-" + k; lum.appendChild(x); });
    document.body.insertBefore(lum, document.body.firstChild);
  }

  // une page qui a déjà sa barre d'action en bas (fiche séjour : « Demander une place ») garde la sienne
  if (document.querySelector(".sjf-barre")) racine.classList.add("tel-sans-onglets");

  /* -- la catégorie en cours (les liens avec ?type= se reconnaissent ici), placée en vue dans sa rangée -- */
  var ici = location.pathname + location.search;
  var cats = Array.prototype.slice.call(barre.querySelectorAll(".tel-cats a"));
  var exacte = cats.filter(function (a) { return a.dataset.cat === ici; })[0];
  // sinon, la catégorie la plus précise qui contient la page (ex. /se-former/sessions/yvelines/ → « Toutes »)
  if (!exacte && !barre.querySelector(".tel-cats [aria-current]")) exacte = cats.filter(function (a) { var c = a.dataset.cat; return c.indexOf("?") < 0 && c.indexOf("#") < 0 && location.pathname.indexOf(c) === 0; })
    .sort(function (a, b) { return b.dataset.cat.length - a.dataset.cat.length; })[0];
  if (exacte) cats.forEach(function (a) { if (a === exacte) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  var cour = barre.querySelector(".tel-cats [aria-current]");
  if (cour && cour.parentNode.scrollTo) cour.parentNode.scrollLeft = Math.max(0, cour.offsetLeft - 24);

  /* -- la recherche de la page : son formulaire passe dans la feuille, la pilule l'ouvre -- */
  var SELECTEURS = [".ac-hero-d .ac-carte", "form.recherche.rv", "#filtres-offres", "#sjc-filtres", ".an2-recherche form", ".hb-cherche"];
  var bloc = null, place = null;
  for (var i = 0; i < SELECTEURS.length && !bloc; i++) if (!ab) bloc = document.querySelector("main " + SELECTEURS[i]);
  function champ() { return bloc && bloc.querySelector('input[type="search"], input[type="text"], input:not([type])'); }
  function majLieu() {
    var c = champ();
    if (lieu && c && c.value.trim()) { lieu.textContent = c.value.trim(); lieu.classList.add("tel-lieu-plein"); }
  }
  function ranger() {
    if (!bloc) return;
    if (tel.matches && bloc.parentNode !== corps) {
      place = document.createComment("recherche"); bloc.parentNode.insertBefore(place, bloc); corps.appendChild(bloc);
      racine.classList.add("tel-a-recherche");
    } else if (!tel.matches && place) {
      place.parentNode.insertBefore(bloc, place); place.remove(); place = null; fermer();
      racine.classList.remove("tel-a-recherche");
    }
  }
  function ouvrir() {
    racine.classList.add("tel-cherche");
    window.FRA_MORPH("ouvrir", corps.firstElementChild, pilule);
  }
  var sortie = false;
  function fermer() {
    if (!racine.classList.contains("tel-cherche") || sortie) return;
    sortie = true; racine.classList.add("tel-cherche-sort");
    window.FRA_MORPH("fermer", corps.firstElementChild, pilule, function () {
      feuille.style.transition = "none"; racine.classList.remove("tel-cherche", "tel-cherche-sort"); void feuille.offsetWidth; feuille.style.transition = "";
      sortie = false; majLieu();
    });
  }
  if (bloc) {
    ranger();
    majLieu();
    pilule.addEventListener("click", function (e) { if (!tel.matches || !racine.classList.contains("tel-a-recherche")) return; e.preventDefault(); ouvrir(); });
    feuille.querySelector(".tel-feuille-fermer").addEventListener("click", fermer);
    // chercher ferme la feuille (le formulaire fait ensuite son travail, comme avant)
    var form = bloc.tagName === "FORM" ? bloc : bloc.querySelector("form");
    Array.prototype.forEach.call(bloc.querySelectorAll("form"), function (f) { f.addEventListener("submit", function () { setTimeout(fermer, 0); }); });
    if (form) form.addEventListener("submit", function () { setTimeout(fermer, 0); });
    // une ville choisie dans la liste : on revient aux résultats
    if (!bloc.matches(".ac-carte")) bloc.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".villes-choix, [role=option]")) setTimeout(fermer, 120); });
    // les filtres de la page, depuis le rond à côté de la pilule
    var f = Array.prototype.filter.call(bloc.querySelectorAll("button"), function (b) { return /filtres/i.test(b.className) || /Filtres/.test(b.textContent); })[0];
    // (la feuille s'ouvre d'abord : les filtres de la page sont dedans ; elle se referme avec eux)
    if (f && boutonFiltres) {
      boutonFiltres.hidden = false;
      var parFiltres = false;
      boutonFiltres.addEventListener("click", function () { racine.classList.add("tel-cherche"); setTimeout(function () { f.click(); parFiltres = true; }, 30); });
      new MutationObserver(function () {
        var ouverts = racine.classList.contains("ff-ouverte") || !!bloc.querySelector(".tp-voile:not([hidden]), .ff-voile:not([hidden])");
        if (parFiltres && !ouverts) { parFiltres = false; fermer(); }
      }).observe(racine, { attributes: true, attributeFilter: ["class"] });
    }
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && racine.classList.contains("tel-cherche")) fermer(); });
  }
  tel.addEventListener("change", function () { ranger(); racine.classList.remove("tel-cache", "tel-compact"); mesurer(); });

  /* -- en descendant : la barre du haut se resserre (les icônes des catégories s'effacent), les onglets du bas se cachent -- */
  function mesurer() { racine.style.setProperty("--tel-barre-h", (tel.matches ? barre.offsetHeight : 0) + "px"); }
  var dernier = window.scrollY, attente = false;
  function defiler() {
    attente = false;
    var y = window.scrollY, d = y - dernier;
    racine.classList.toggle("tel-defile", y > 4);
    var compact = y > 40;
    if (compact !== racine.classList.contains("tel-compact")) { racine.classList.toggle("tel-compact", compact); setTimeout(mesurer, 260); }
    // (pages de sessions : comme chez Airbnb, les onglets du bas restent là pendant qu'on fait défiler la liste)
    if (!tel.matches || ab || racine.classList.contains("ff-ouverte") || racine.classList.contains("tel-cherche")) { racine.classList.remove("tel-cache"); dernier = y; return; }
    if (y < 120) racine.classList.remove("tel-cache");
    else if (d > 6) racine.classList.add("tel-cache");
    else if (d < -6) racine.classList.remove("tel-cache");
    if (Math.abs(d) > 6) dernier = y;
  }
  window.addEventListener("scroll", function () { if (!attente) { attente = true; requestAnimationFrame(defiler); } }, { passive: true });
  window.addEventListener("resize", mesurer);
  mesurer(); defiler();
})();

// Téléphone, la barre du bas : le bouton « Connexion » (à droite) devient « Mon espace » avec l'initiale quand la
// personne est connectée (la session Supabase est gardée dans ce navigateur : on la lit sans charger Supabase)
(function () {
  "use strict";
  if (!window.matchMedia("(max-width: 700px)").matches) return;
  var a = document.querySelector(".tel-onglet-compte"); if (!a) return;
  var u = null;
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (/^sb-.+-auth-token$/.test(k)) { var j = JSON.parse(localStorage.getItem(k) || "null"); if (j && j.refresh_token && j.user) u = j.user; break; }
    }
  } catch (e) {}
  if (!u) return;
  var m = u.user_metadata || {}, nom = (m.full_name || m.name || u.email || "").trim();
  var i2 = document.createElement("i"); i2.className = "tel-initiale"; i2.textContent = (nom.charAt(0) || "•").toUpperCase();
  var svg = a.querySelector("svg"); if (svg) a.replaceChild(i2, svg); else a.insertBefore(i2, a.firstChild);
  a.querySelector("span").textContent = "Mon espace";
  a.classList.add("tel-connecte"); a.setAttribute("aria-label", "Mon espace");
})();

// Téléphone, « Comment ça marche » : les quatre pastilles deviennent des onglets, un seul parcours à la fois
// (ses trois étapes en une ligne chacune, un bouton), pour une page simple à lire. Le lien #structure… ouvre le bon.
(function () {
  "use strict";
  if (!window.matchMedia("(max-width: 700px)").matches) return;
  var choix = document.querySelector(".ccm-choix"); if (!choix) return;
  var R = document.documentElement; R.classList.add("tel-ccm");
  var parcours = Array.prototype.slice.call(document.querySelectorAll(".ccm-parcours"));
  var pastilles = Array.prototype.slice.call(choix.querySelectorAll(".ccm-pastille"));
  function montrer(id, defiler) {
    if (!parcours.some(function (p) { return p.id === id; })) id = parcours[0] && parcours[0].id;
    parcours.forEach(function (p) { p.hidden = p.id !== id; });
    pastilles.forEach(function (a) { if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    if (defiler) window.scrollTo({ top: 0, behavior: "smooth" });
  }
  pastilles.forEach(function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); var id = a.getAttribute("href").slice(1); history.replaceState(null, "", "#" + id); montrer(id, true); });
  });
  montrer((location.hash || "").slice(1), false);
  window.scrollTo(0, 0);
})();

// Téléphone, les guides : sans la pastille « Mis à jour le… » en haut de page
(function () {
  "use strict";
  if (!window.matchMedia("(max-width: 700px)").matches) return;
  Array.prototype.forEach.call(document.querySelectorAll("main header li, main .fs-haut li"), function (li) {
    if (/^\s*mis à jour/i.test(li.textContent)) li.hidden = true;
  });
})();

// Téléphone : pas deux fois la même redirection sur une page. Un bouton ou une carte qui mène là où un lien plus haut
// mène déjà est masqué (les liens dans le texte et ceux des listes de résultats restent). Une rubrique vidée l'est aussi.
(function () {
  "use strict";
  if (!window.matchMedia("(max-width: 700px)").matches) return;
  if (document.body.classList.contains("en-app")) return;
  function bloc(a) {
    if (/btn|bouton|cta|carte|calc|porte/.test(a.className || "")) return true;
    if (a.closest(".le-cartes, .fs-portes")) return true;
    var d = getComputedStyle(a).display;
    return (d === "block" || d === "flex" || d === "grid") && a.getBoundingClientRect().width > 150;
  }
  function cle(a) {
    var h = a.getAttribute("href"); if (!h || h.charAt(0) === "#" || /^(mailto|tel):/.test(h)) return null;
    try { var x = new URL(h, location.href); if (x.origin !== location.origin || x.pathname === location.pathname) return null; return x.pathname + x.search; } catch (e) { return null; }
  }
  function trier() {
    var vus = {}, masques = [];
    // les cartes « Tous les diplômes » (faites pour le téléphone) passent avant la liste d'origine de la page
    Array.prototype.forEach.call(document.querySelectorAll(".tel-dips a[href]"), function (a) { var k = cle(a); if (k) vus[k] = true; });
    Array.prototype.forEach.call(document.querySelectorAll("main a[href]"), function (a) {
      if (a.closest(".tel-dips")) return;
      // dans une petite note (« Classement par date… Chercher avec les filtres ») : le lien en double s'efface, la phrase reste
      var kk = cle(a);
      if (kk && vus[kk] && a.parentNode && a.parentNode.matches && a.parentNode.matches("p.petit, p.fp-note") && a.offsetParent) { a.hidden = true; a.classList.add("tel-doublon"); return; }
      if (!a.offsetParent || a.closest(".tel-onglets, .fil-ariane, .fs-ariane, .le-sommaire, nav.le-sommaire, .tel-rail, .tel-anim-groupe, #annuaire, #liste-offres-publiques, .sjc-grille, .tc, form")) return;
      // dans une liste de sessions, seul le « Voir les 108 avec les filtres » du bas compte (pas les organismes de chaque ligne)
      if (a.closest(".sessions") && !/^\s*Voir les \d+/.test(a.textContent)) return;
      var k = cle(a); if (!k) return;
      // le lien seul dans son paragraphe ou sa ligne de liste (« Chercher avec les filtres », « Voir aussi : … ») compte comme un bouton
      var p = a.parentNode, seul = p && /^(P|LI)$/.test(p.tagName) && p.querySelectorAll("a[href]").length === 1 && a.textContent.trim().length >= p.textContent.trim().length * 0.5;
      if (vus[k] && (bloc(a) || seul || /^\s*Voir les \d+/.test(a.textContent))) {
        var cont = seul ? p : a.closest("li") && a.closest("li").querySelectorAll("a[href]").length === 1 ? a.closest("li") : a;
        cont.hidden = true; cont.classList.add("tel-doublon"); masques.push(cont);
      } else vus[k] = true;
    });
    // une rubrique dont tous les liens sont masqués (« Les guides », « À lire aussi »…) disparaît avec son titre
    Array.prototype.forEach.call(document.querySelectorAll("main section, main .le-suite"), function (s) {
      var l = s.querySelectorAll("a[href]"); if (!l.length) return;
      var reste = Array.prototype.some.call(l, function (a) { return !a.closest(".tel-doublon") && a.offsetParent; });
      if (!reste && masques.some(function (m) { return s.contains(m); })) s.hidden = true;
    });
  }
  // un peu après l'affichage (les cartes ajoutées pour le téléphone sont alors en place), puis encore une fois au chargement complet
  setTimeout(trier, 500);
  window.addEventListener("load", function () { setTimeout(trier, 50); });
})();

// Téléphone, onglets Parents (/enfants/) et Structures (/recruter/) : la fin de page devient une seule carte de lignes à
// déplier (« Comment ça marche », « Les aides »…). Le contenu est celui de la page, simplement rangé dans chaque ligne.
(function () {
  "use strict";
  if (!window.matchMedia("(max-width: 700px)").matches) return;
  var dossier = (document.querySelector(".tel-barre") || { dataset: {} }).dataset.icones || "/illus/icones/";
  var PAGES = {
    "/enfants/": [[".en2 .le-suite", "fiche", "Les guides des parents"], ["#questions", "bulle", "Les questions des parents"]],
    "/recruter/": [["#guides .le-suite", "fiche", "Les guides des structures"], ["#questions", "bulle", "Vos questions"]]
  };
  var liste = PAGES[location.pathname]; if (!liste) return;
  // Parents : les aides en une carte (maquette A) : les noms des aides cochés, puis le calculateur en bouton
  var aides = document.querySelector("main #aides .en2-aides");
  if (aides && !document.querySelector(".tel-aides-a")) {
    var k = document.createElement("div"); k.className = "tel-aides-a";
    k.innerHTML = '<div class="tel-aides-a-t"><img src="' + dossier + 'argent.png" alt="" width="34" height="34"><div><b>Elles se déduisent du prix</b><small>Pass Colo, CAF, CSE</small></div></div>';
    Array.prototype.forEach.call(aides.querySelectorAll(".fs-carte:not(.en2-calc) .fs-sur"), function (x) {
      var l = document.createElement("p"); l.className = "tel-ok"; l.innerHTML = "<i>✓</i>"; l.appendChild(document.createTextNode(x.textContent.trim())); k.appendChild(l);
    });
    var calc = aides.querySelector(".en2-calc");
    if (calc) { var a = document.createElement("a"); a.className = "tel-aides-a-b"; a.href = calc.getAttribute("href"); var q = calc.querySelector("b"); a.textContent = (q ? q.textContent.trim() : "Calculer") + " →"; k.appendChild(a); }
    aides.parentNode.insertBefore(k, aides); aides.hidden = true;
  }
  var secs = liste.map(function (x) { return [document.querySelector("main " + x[0]), x[1], x[2]]; }).filter(function (x) { return x[0]; });
  if (!secs.length) return;
  var carte = document.createElement("div"); carte.className = "tel-deplier";
  secs[0][0].parentNode.insertBefore(carte, secs[0][0]);
  secs.forEach(function (x) {
    var d = document.createElement("details"), s = document.createElement("summary"), i = document.createElement("img"), t = document.createElement("span"), corps = document.createElement("div");
    i.src = dossier + x[1] + ".png"; i.alt = ""; i.width = 28; i.height = 28; t.textContent = x[2];
    s.appendChild(i); s.appendChild(t); d.appendChild(s); corps.className = "tel-deplier-in";
    var tt = x[0].querySelector(".fs-tt"); if (tt) tt.hidden = true;     // le titre est déjà celui de la ligne
    corps.appendChild(x[0]); d.appendChild(corps); carte.appendChild(d);
  });
  document.documentElement.classList.add("tel-a-deplier");
})();

// Téléphone, les fiches séjour et structure (maquettes validées) : l'essentiel d'abord, moins de texte à la fois.
(function () {
  "use strict";
  if (!window.matchMedia("(max-width: 700px)").matches) return;
  var R = document.documentElement;
  var dossier = (document.querySelector(".tel-barre") || { dataset: {} }).dataset.icones || "/illus/icones/";
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function txt(sel, racine) { var e = (racine || document).querySelector(sel); return e ? e.textContent.trim() : ""; }
  function couper(t, lignes) {
    if (!t || t.dataset.telCoupe) return; t.dataset.telCoupe = "1";
    t.style.setProperty("--l", lignes); t.classList.add("tel-coupe");
    requestAnimationFrame(function () {
      if (t.scrollHeight <= t.clientHeight + 4) { t.classList.remove("tel-coupe"); return; }
      var b = el("button", "tel-suite", "Lire la suite"); b.type = "button";
      b.addEventListener("click", function () { t.classList.remove("tel-coupe"); b.remove(); });
      t.parentNode.insertBefore(b, t.nextSibling);
    });
  }

  /* ---------- la fiche d'un séjour ---------- */
  var sj = document.querySelector("main .sjf");
  if (sj) {
    R.classList.add("tel-fiche-sj");
    var ruban = sj.querySelectorAll(".sjf-ruban li");
    function rub(nom) { var r = null; Array.prototype.forEach.call(ruban, function (li) { if (txt("small", li) === nom) r = li; }); return r; }
    // une ligne de pastilles : âges, durée, prix (à la place de la grille de 5 cases)
    var p = el("div", "tel-sj-puces"), ages = rub("Âges"), prix = rub("Prix");
    var duree = null; Array.prototype.forEach.call(sj.querySelectorAll(".fs-puces li"), function (li) { if (/jours$/.test(li.textContent.trim())) { duree = li.textContent.trim(); li.hidden = true; } else if (/ans$/.test(li.textContent.trim())) li.hidden = true; });
    if (ages) p.appendChild(el("span", null, txt("b", ages)));
    if (duree) p.appendChild(el("span", null, duree));
    if (prix) p.appendChild(el("span", null, txt("b", prix)));
    var qui = sj.querySelector(".sjf-qui"); if (qui && p.children.length) qui.parentNode.insertBefore(p, qui.nextSibling);
    // « En confiance » : la vérification, l'encadrement et l'équipe ensemble (dans la section de l'équipe)
    var eq = sj.querySelector("#equipe .fs-carte"), enc = rub("Encadrement");
    var lignes = [];
    var verif = Array.prototype.map.call(sj.querySelectorAll(".sjf-qui .fs-verifiee"), function (v) { return v.textContent.trim(); });
    if (verif.length) lignes.push(verif.join(" · "));
    if (enc) lignes.push(txt("b", enc) + (txt("em", enc) ? " · " + txt("em", enc) : ""));
    if (lignes.length) {
      var conf = el("div", "tel-confiance");
      lignes.forEach(function (l) { var x = el("p", "tel-ok"); x.appendChild(el("i", null, "✓")); x.appendChild(el("span", null, l)); conf.appendChild(x); });
      if (eq) { eq.insertBefore(conf, eq.firstChild); var h = sj.querySelector("#t-sj-equipe"); if (h) h.textContent = "En confiance"; }
      else { var sp = sj.querySelector("#prix"); if (sp) { var s2 = el("section", "fs-s tel-confiance-s"); s2.appendChild(el("h2", null, "En confiance")); var c2 = el("div", "fs-carte"); c2.appendChild(conf); s2.appendChild(c2); sp.parentNode.insertBefore(s2, sp.nextSibling); } }
    }
    if (eq) couper(eq.querySelector(".fs-texte"), 3);
    couper(sj.querySelector("#le-sejour .fs-texte"), 4);
    couper(sj.querySelector("#prix .fs-texte"), 3);
  }

  /* ---------- la fiche d'une structure ---------- */
  var tr = document.querySelector("main #travailler"), pres = document.querySelector("main #presentation");
  if (tr && pres) {
    R.classList.add("tel-fiche-st");
    // juste sous le nom : les deux portes, en grandes cartes
    var portes = el("div", "tel-portes");
    [["#travailler", "animateur"], ["#familles", "enfant"]].forEach(function (x) {
      var a = document.querySelector("main " + x[0]); if (!a) return;
      var c = el("a", "tel-porte"); c.href = x[0];
      var i = el("img"); i.src = dossier + x[1] + ".png"; i.alt = ""; i.width = 34; i.height = 34; c.appendChild(i);
      c.appendChild(el("b", null, txt(".fs-porte-t h3", a))); c.appendChild(el("small", null, txt(".fs-porte-t small", a)));
      c.addEventListener("click", function (e) { e.preventDefault(); window.scrollTo({ top: a.getBoundingClientRect().top + window.scrollY - 16, behavior: "smooth" }); });
      portes.appendChild(c);
    });
    var haut = document.querySelector("main .fs-haut");
    if (haut && portes.children.length) haut.parentNode.insertBefore(portes, haut.nextSibling);
    // « Qui nous sommes » : 3 lignes, et ses repères en pastilles
    couper(pres.querySelector(".fs-texte"), 3);
    var dl = pres.querySelector("dl.fs-bref");
    if (dl) {
      var pu = el("div", "tel-sj-puces tel-st-puces");
      Array.prototype.forEach.call(dl.querySelectorAll("dd"), function (dd) {
        dd.textContent.split(/,\s*(?![^(]*\))/).forEach(function (x) { if (x.trim()) pu.appendChild(el("span", null, x.trim())); });
      });
      dl.parentNode.insertBefore(pu, dl); dl.hidden = true;
    }
  }
})();

// Téléphone, la page « Les chiffres » (/chiffres/) : remise d'aplomb (textes lisibles sur fond clair, fil des demandes en
// lignes, listes longues raccourcies avec « Voir plus ») ; et dans l'onglet Structures, une case qui y mène.
(function () {
  "use strict";
  if (!window.matchMedia("(max-width: 700px)").matches) return;
  var R = document.documentElement, dossier = (document.querySelector(".tel-barre") || { dataset: {} }).dataset.icones || "/illus/icones/";
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  if (document.querySelector("main .cj-tete")) {
    R.classList.add("tel-cj");
    // la liste est redessinée par la page (filtres par poste) : on remet le masquage à chaque fois
    var ouvertes = {};
    function raccourcir(liste, n, mot) {
      if (!liste) return;
      var items = Array.prototype.filter.call(liste.children, function (x) { return x.querySelector(".cj-f-t, span, b") || x.tagName === "LI"; });
      var b = liste.nextElementSibling && liste.nextElementSibling.classList.contains("tel-plus") ? liste.nextElementSibling : null;
      if (ouvertes[liste.id] || items.length <= n) { Array.prototype.forEach.call(liste.children, function (x) { x.classList.remove("tel-cache-plus"); }); if (b) b.remove(); return; }
      items.forEach(function (x, i) { x.classList.toggle("tel-cache-plus", i >= n); });
      if (!b) {
        b = el("button", "tel-plus"); b.type = "button";
        b.addEventListener("click", function () { ouvertes[liste.id] = true; raccourcir(liste, n, mot); });
        liste.parentNode.insertBefore(b, liste.nextSibling);
      }
      b.textContent = "Voir les " + items.length + " " + mot;
    }
    function regarder() { raccourcir(document.getElementById("cj-fil"), 3, "demandes"); raccourcir(document.getElementById("cj-villes"), 5, "villes"); }
    ["cj-fil", "cj-villes"].forEach(function (id) {
      var l = document.getElementById(id); if (l) new MutationObserver(function () { clearTimeout(l._t); l._t = setTimeout(regarder, 30); }).observe(l, { childList: true });
    });
    setTimeout(regarder, 300); setTimeout(regarder, 1500);
  }
  // l'onglet Structures (/recruter/) : la case « Les chiffres du site », juste sous les 4 repères
  var rub = document.querySelector("main .rc2-ruban");
  if (rub && !document.querySelector(".tel-vers-chiffres")) {
    var a = el("a", "tel-vers-chiffres"); a.href = "/chiffres/";
    var i = el("img"); i.src = dossier + "stats.png"; i.alt = ""; i.width = 36; i.height = 36; a.appendChild(i);
    var t = el("span"); t.appendChild(el("b", null, "Les chiffres du site, en direct")); t.appendChild(el("small", null, "Visites, Google, demandes d'animateurs : ce que votre page peut recevoir.")); a.appendChild(t);
    a.appendChild(el("em", null, "→"));
    rub.parentNode.insertBefore(a, rub.nextSibling);
  }
})();

/* Téléphone : tous les formulaires en étapes ont le même en-tête (telephone.css, tel-pas) — « Étape n sur N », le nom de
   l'étape en grand, une barre en segments, et « Toutes les étapes » pour revenir d'un toucher à n'importe quelle étape déjà
   faite. Il se pose sur les assistants du site (profil, fiche structure, demande d'animateur), l'éditeur de séjour, les
   formulaires d'offre et de centre, et la demande des parents (mise en étapes ici). Sur ordinateur : rien. */
(function () {
  "use strict";
  if (!window.matchMedia("(max-width: 700px)").matches) return;
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function tab(l) { return Array.prototype.slice.call(l || []); }
  function vu(x) { return !!(x && x.offsetParent); }

  // l'en-tête : cle = un nom par formulaire ; titres ; ici (index) ; ok(i) = peut-on y aller ; aller(i)
  function pas(hote, avant, cle, titres, ici, ok, aller, mot) {
    var p = hote.querySelector(':scope > .tel-pas[data-cle="' + cle + '"]');
    var etat = titres.join("|") + "#" + ici + "#" + titres.map(function (t, i) { return ok(i) ? 1 : 0; }).join("");
    if (p && p.dataset.etat === etat) return;
    if (!p) { p = el("div", "tel-pas"); p.dataset.cle = cle; hote.insertBefore(p, avant || null); }
    p.dataset.etat = etat; p.textContent = "";
    // comme les parcours d'Airbnb : une barre fine, « Étape n sur N » qui ouvre la liste dans une feuille, le titre
    var barre = el("div", "tel-pas-barre"), plein = el("span"); plein.style.width = Math.round(100 * (ici + 1) / titres.length) + "%";
    barre.appendChild(plein); p.appendChild(barre);
    var n = el("button", "tel-pas-n"); n.type = "button"; n.setAttribute("aria-haspopup", "dialog");
    n.appendChild(el("span", null, (mot || "Étape") + " " + (ici + 1) + " sur " + titres.length));
    n.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>');
    p.appendChild(n);
    p.appendChild(el("p", "tel-pas-t", titres[ici]));
    n.addEventListener("click", function () { feuille(titres, ici, ok, aller, mot); });
  }
  // la liste des étapes, dans une feuille qui monte du bas (on ne la voit que si on la demande)
  function feuille(titres, ici, ok, aller, mot) {
    var voile = el("div", "tel-pas-voile"), f = el("div", "tel-pas-feuille");
    f.setAttribute("role", "dialog"); f.setAttribute("aria-modal", "true"); f.setAttribute("aria-label", "Les étapes");
    var h = el("div", "tel-pas-fh"); h.appendChild(el("p", null, mot === "Partie" ? "Aller à une partie" : "Revenir à une étape"));
    var x = el("button", "tel-pas-x"); x.type = "button"; x.setAttribute("aria-label", "Fermer");
    x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'; h.appendChild(x); f.appendChild(h);
    var ol = el("ol", "tel-pas-liste");
    function fermer() { f.classList.remove("tel-on"); voile.classList.remove("tel-on"); setTimeout(function () { f.remove(); voile.remove(); }, 220); }
    titres.forEach(function (t, i) {
      var li = el("li", i < ici ? "tel-fait" : i === ici ? "tel-ici" : ""), b = el("button"); b.type = "button"; b.disabled = i !== ici && !ok(i);
      b.appendChild(el("i", null, String(i + 1))); b.appendChild(el("span", null, t));
      if (i < ici) b.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>');
      b.addEventListener("click", function () { fermer(); if (i !== ici) { aller(i); setTimeout(tous, 80); } });
      li.appendChild(b); ol.appendChild(li);
    });
    f.appendChild(ol);
    voile.addEventListener("click", fermer); x.addEventListener("click", fermer);
    document.body.appendChild(voile); document.body.appendChild(f);
    requestAnimationFrame(function () { voile.classList.add("tel-on"); f.classList.add("tel-on"); });
  }

  // un formulaire en blocs (fieldsets) devient un formulaire en étapes, avec Retour / Continuer en bas
  window.FRA_ETAPES = function (f, blocs, pied, titreDe, annuler) {
    if (!f || f.dataset.telEtapes || blocs.length < 2) return;
    f.dataset.telEtapes = "1"; f.classList.add("tel-etapes");
    var n = 0, nav = el("div", "tel-etapes-nav"), ret = el("button", "tel-et-retour", "Retour"), cont = el("button", "tel-et-suite", "Continuer");
    ret.type = cont.type = "button"; nav.appendChild(ret); nav.appendChild(cont);
    var premierPied = pied[0];
    (premierPied ? premierPied.parentNode : f).insertBefore(nav, premierPied || null);
    function valide() {
      var ok = true;
      tab(blocs[n].querySelectorAll("input, select, textarea")).forEach(function (c) { if (ok && c.willValidate && !c.checkValidity()) { c.reportValidity(); ok = false; } });
      return ok;
    }
    var loin = 0;
    function aller(i) {
      n = i; loin = Math.max(loin, n);
      blocs.forEach(function (b, k) { b.hidden = k !== n; });
      var dernier = n === blocs.length - 1;
      ret.textContent = n === 0 ? "Annuler" : "Retour"; ret.hidden = n === 0 && !annuler; cont.hidden = dernier;
      pied.forEach(function (x) { x.hidden = !dernier; });
      nav.classList.toggle("tel-et-seul", ret.hidden);
      var r = f.getBoundingClientRect(); if (r.top < 0) window.scrollTo({ top: window.scrollY + r.top - 80, behavior: "smooth" });
      tous();
    }
    ret.addEventListener("click", function () { if (n === 0) { if (annuler) annuler.click(); } else aller(n - 1); });
    cont.addEventListener("click", function () { if (valide()) aller(n + 1); });
    f._telPas = { titres: blocs.map(titreDe), ici: function () { return n; }, ok: function (i) { return i <= loin || (i === n + 1); }, aller: function (i) { if (i <= n || valide()) aller(i); } };
    // à chaque ouverture du formulaire (nouvelle offre, modifier) : on repart de la première étape
    new MutationObserver(function () { if (!f.hidden) { loin = 0; aller(0); } }).observe(f, { attributes: true, attributeFilter: ["hidden"] });
    aller(0);
  };

  function tous() {
    // 1. les assistants du site (profil, fiche structure, demande d'animateur)
    tab(document.querySelectorAll(".as-tete")).forEach(function (tete, k) {
      var bloc = tete.parentNode, form = bloc.querySelector("form"); if (!form || !vu(tete.parentNode)) return;
      var et = tab(form.querySelectorAll(".etape")); if (et.length < 2) return;
      var ici = et.findIndex(function (x) { return !x.hidden; }); if (ici < 0) return;
      var plan = tab(bloc.querySelectorAll(".as-plan-etapes button")), ong = tab(bloc.querySelectorAll(".as-onglets button")), retour = bloc.querySelector(".as-retour");
      var edition = ong.length && !bloc.querySelector(".as-onglets").hidden;
      pas(bloc, tete, "as" + k, et.map(function (x) { return x.dataset.titre; }), ici,
        function (i) { return i < ici || edition || (plan[i] && !plan[i].disabled); },
        function (i) { if (edition && ong[i]) ong[i].click(); else if (plan[i] && !plan[i].disabled) plan[i].click(); else if (retour) for (var j = ici; j > i; j--) retour.click(); },
        edition ? "Partie" : "Étape");
    });
    // 2. l'éditeur de séjour
    var sj = document.querySelector(".sj-editeur .sj-plan");
    if (sj && vu(sj)) {
      var bs = tab(sj.querySelectorAll(".sj-fil button")), ici = bs.findIndex(function (b) { return b.closest(".sj-ici"); });
      if (ici >= 0) pas(sj, null, "sj", bs.map(function (b) { return b.textContent.replace(/^\s*\d+\s*/, "").trim(); }), ici, function (i) { return !bs[i].disabled; }, function (i) { bs[i].click(); });
    }
    // 3. les formulaires mis en étapes ici (offre, centre, demande des parents)
    tab(document.querySelectorAll("form.tel-etapes")).forEach(function (f, k) {
      var d = f._telPas; if (!d || f.hidden) return;
      pas(f, f.firstChild, "fe", d.titres, d.ici(), d.ok, d.aller);
    });
  }
  // la demande des parents (/enfants/demande/ et l'espace parent) : une question par écran
  var enf = document.getElementById("enf-form");
  if (enf) window.FRA_ETAPES(enf, tab(enf.querySelectorAll(":scope > fieldset.sjc-q")), tab(enf.querySelectorAll(":scope > .enf-envoyer")),
    function (b) { var lg = b.querySelector("legend"); return lg ? lg.textContent.replace(/^\s*\d+/, "").trim() : ""; }, null);
  var t;
  new MutationObserver(function () { clearTimeout(t); t = setTimeout(tous, 40); }).observe(document.body, { attributes: true, childList: true, subtree: true, attributeFilter: ["hidden", "class", "disabled"] });
  document.addEventListener("click", function () { setTimeout(tous, 60); });
  setTimeout(tous, 300);
})();

/* Téléphone, dans l'application installée : la barre d'état (l'heure, la batterie) prend la couleur du haut de la page —
   le rose pâle du dégradé presque partout, le blanc quand la page commence par une barre blanche (recherche, sessions). */
(function () {
  "use strict";
  if (!window.matchMedia("(max-width: 700px)").matches) return;
  var meta = document.querySelector('meta[name="theme-color"][media]'); if (!meta) return;
  function couleur() {
    var x = document.elementFromPoint(window.innerWidth / 2, 2), c = "#f3e4e1";
    if (x && x.closest(".leaflet-container")) c = "#ffffff";  // une carte en haut de page : blanc
    else while (x) {
      var s = getComputedStyle(x), m = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/.exec(s.backgroundColor);
      if (m && (m[4] === undefined || +m[4] > .5)) { c = "#" + [m[1], m[2], m[3]].map(function (n) { return ("0" + (+n).toString(16)).slice(-2); }).join(""); break; }
      if (s.backgroundImage && s.backgroundImage !== "none") break;
      x = x.parentElement;
    }
    // le fond beige des pages porte en haut un dégradé rose pâle (dessiné par-dessus, invisible ici) : tant qu'on est en haut, ce rose
    if (c === "#f6f4ef" && window.scrollY < 200) c = "#f3e4e1";
    if (meta.content !== c) meta.content = c;
  }
  var t; window.addEventListener("scroll", function () { clearTimeout(t); t = setTimeout(couleur, 120); }, { passive: true });
  setTimeout(couleur, 300); setTimeout(couleur, 1500);
})();

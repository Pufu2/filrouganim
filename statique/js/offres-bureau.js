/* Animateurs (/trouver-un-poste/offres/) sur ordinateur et tablette : la même présentation que sur le téléphone
   (telephone-annuaires.js) : les animateurs rangés par poste (stage pratique BAFA, animateurs, direction), en cartes de
   couleur, une rangée par poste ; « Tout voir » déplie la rangée, les cartes arrivent en cascade. Les cartes d'origine
   (animateurs.js) restent dans la page, cachées : « Voir le profil » ouvre leur fiche, et les filtres continuent de les
   masquer (on redessine à chaque changement). */
(function () {
  "use strict";
  var racine = document.documentElement;
  if (racine.classList.contains("tel-ab") || window.matchMedia("(max-width: 700px)").matches) return;  // le téléphone a sa propre version
  var ul = document.getElementById("animateurs-of");
  if (!ul) return;

  function el(tag, classe, texte) { var e = document.createElement(tag); if (classe) e.className = classe; if (texte != null) e.textContent = texte; return e; }
  function sans(t) { return (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim(); }
  var CADENAS = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  var TEINTES = ["rose", "lavande", "ciel", "peche", "menthe", "sable"];
  var MOIS = { janvier: "janv.", fevrier: "févr.", mars: "mars", avril: "avr.", mai: "mai", juin: "juin", juillet: "juil.", aout: "août",
    septembre: "sept.", octobre: "oct.", novembre: "nov.", decembre: "déc." };
  var ORDRE = ["Stage pratique BAFA", "Animateurs", "Direction"];
  var PHRASES = { "Stage pratique BAFA": "Ils ont fait la formation générale et cherchent leur stage.",
    "Animateurs": "Diplômés du BAFA ou d'un équivalent, disponibles pour vos accueils.",
    "Direction": "Titulaires ou stagiaires du BAFD, pour diriger ou seconder." };
  var ouverts = {};

  function lire(li) {
    var n = li.querySelector("h2"), lieu = (li.querySelector(".tp-carte-lieu") || {}).textContent || "", det = (li.querySelector(".tp-carte-detail") || {}).textContent || "";
    var parts = det.split(" · "), dispo = parts.filter(function (x) { return /^disponible/i.test(x.trim()); })[0] || "";
    var dips = parts.filter(function (x) { return x && !/^disponible/i.test(x.trim()); });
    var m = lieu.match(/^(.*?)\s*\((\w{2,3})\)/), poste = lieu.split(" · ").slice(1).join(" · ");
    var d = sans(dispo).match(/du (\d+)(?:er)? ([a-z]+)/), tag = d ? "Dès le " + (d[1] === "1" ? "1er" : d[1]) + " " + (MOIS[d[2]] || d[2]) : "";
    var tout = sans(det + " " + poste), groupe = /bafd|direct/.test(tout) ? "Direction" : /stagiaire bafa|stage pratique/.test(tout) ? "Stage pratique BAFA" : "Animateurs";
    return { nom: n ? n.textContent.trim() : "", lieu: m ? m[1] + " · " + m[2] : lieu.split(" · ")[0], poste: poste, dips: dips.slice(0, 3), tag: tag, groupe: groupe,
      exemple: li.classList.contains("tp-carte-exemple"), lien: li.querySelector("h2 a"), voir: li.querySelector(".an-voir") };
  }

  var vue = el("div", "ob-vue");
  ul.parentNode.insertBefore(vue, ul);
  racine.classList.add("ob-actif");

  function carte(x, k) {
    var c = el("article", "ob-pc ob-t-" + TEINTES[k % TEINTES.length]);
    var hd = el("div", "ob-pc-h"); hd.appendChild(el("span", "ob-pc-tag", x.exemple ? "Exemple de profil" : (x.tag || "Inscrit sur le site"))); c.appendChild(hd);
    c.appendChild(el("span", "ob-pc-av", (x.nom || "?").charAt(0).toUpperCase()));
    var co = el("div", "ob-pc-c");
    co.appendChild(el("b", null, x.nom));
    co.appendChild(el("span", "ob-pc-l", x.lieu));
    if (x.poste) co.appendChild(el("span", "ob-pc-p", x.poste));
    var ch = el("div", "ob-pc-chips");
    x.dips.forEach(function (d0, i) { ch.appendChild(el("span", "ob-chip" + (i === 0 ? " ob-chip-r" : ""), d0.replace(/^stagiaire /i, "Stagiaire "))); });
    co.appendChild(ch);
    var bt = el("div", "ob-pc-bt"), v = el(x.exemple ? "a" : "button", "ob-pc-voir", "Voir le profil →");
    if (x.exemple && x.lien) v.href = x.lien.href; else { v.type = "button"; v.addEventListener("click", function () { if (x.voir) x.voir.click(); }); }
    bt.appendChild(v);
    var cad = el("span", "ob-pc-cad"); cad.innerHTML = CADENAS; cad.appendChild(document.createTextNode(x.exemple ? "ce que voit un abonné" : "abonnés")); bt.appendChild(cad);
    co.appendChild(bt); c.appendChild(co);
    return c;
  }

  function parLigne() { var w = vue.clientWidth || 1100; return w > 1000 ? 4 : w > 720 ? 3 : 2; }

  function dessiner() {
    var lis = Array.prototype.filter.call(ul.children, function (li) { return li.matches(".an-carte, .tp-carte-exemple") && !li.hidden; });
    var groupes = {}; ORDRE.forEach(function (g) { groupes[g] = []; });
    lis.forEach(function (li) { var x = lire(li); groupes[x.groupe].push(x); });
    vue.textContent = "";
    var k = 0, n = parLigne();
    ORDRE.forEach(function (g) {
      var liste = groupes[g]; if (!liste.length) return;
      var sec = el("section", "ob-groupe"), ht = el("div", "ob-gt"), gauche = el("div");
      var h3 = el("h3", null, g); h3.appendChild(el("small", null, String(liste.length))); gauche.appendChild(h3);
      gauche.appendChild(el("p", null, PHRASES[g])); ht.appendChild(gauche);
      var grille = el("div", "ob-grille");
      liste.forEach(function (x, i) {
        var c = carte(x, k++);
        if (i >= n) { c.classList.add("ob-plus"); c.style.setProperty("--i", i - n); }
        grille.appendChild(c);
      });
      if (liste.length > n) {
        var tv = el("button", "ob-tout"); tv.type = "button"; tv.setAttribute("aria-expanded", "false");
        tv.innerHTML = '<span>Tout voir</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
        tv.addEventListener("click", function () { basculer(sec, tv, g); });
        ht.appendChild(tv);
        if (ouverts[g]) { sec.classList.add("ob-ouvert", "ob-sans-anim"); tv.setAttribute("aria-expanded", "true"); tv.querySelector("span").textContent = "Moins"; }
      }
      sec.appendChild(ht); sec.appendChild(grille); vue.appendChild(sec);
    });
  }

  function basculer(sec, tv, g) {
    var o = !sec.classList.contains("ob-ouvert");
    sec.classList.remove("ob-sans-anim");
    ouverts[g] = o;
    tv.setAttribute("aria-expanded", String(o));
    tv.querySelector("span").textContent = o ? "Moins" : "Tout voir";
    if (o) {
      sec.classList.add("ob-ouvert");
    } else {
      sec.classList.add("ob-ferme");
      setTimeout(function () { sec.classList.remove("ob-ouvert", "ob-ferme"); }, 260);
      var haut = sec.getBoundingClientRect().top;
      if (haut < 80) window.scrollBy({ top: haut - 100, behavior: "smooth" });
    }
  }

  // la fin « Vous recrutez ? Ils sont prêts. », comme sur le téléphone, avec les initiales des animateurs
  var avant = document.querySelector(".tp-sans-offre"), fin = null;
  function majFin() {
    if (!avant) return;
    if (!fin) { fin = el("section", "ob-fin"); avant.parentNode.insertBefore(fin, avant.nextSibling); }
    var noms = Array.prototype.filter.call(ul.children, function (li) { return li.matches(".an-carte") && !li.hidden; })
      .map(function (li) { return lire(li).nom; });
    fin.textContent = "";
    var g = el("div", "ob-fin-g"), pile = el("div", "ob-pile");
    noms.slice(0, 5).forEach(function (nm, i) { pile.appendChild(el("span", "ob-pile-av ob-t-" + TEINTES[i % TEINTES.length], (nm || "?").charAt(0).toUpperCase())); });
    if (noms.length > 5) pile.appendChild(el("span", "ob-pile-plus", "+" + (noms.length - 5)));
    g.appendChild(pile);
    var h3 = el("h3", null, "Vous recrutez ? "); h3.appendChild(el("em", null, "Ils sont prêts.")); g.appendChild(h3);
    g.appendChild(el("p", null, "Chaque animateur en résumé : la fiche complète, le CV et l'e-mail sont réservés aux structures vérifiées et abonnées."));
    fin.appendChild(g);
    var bts = el("div", "ob-fin-b"), lien = avant.querySelector("a");
    var a1 = el("a", "fs-btn fs-btn-r", "Voir l'offre fondateurs"); a1.href = lien ? lien.href : "/recruter/";
    var a2 = el("a", "fs-btn fs-btn-b", "En savoir plus"); a2.href = "/comment-ca-marche/#structure";
    bts.appendChild(a1); bts.appendChild(a2); fin.appendChild(bts);
  }
  var dessinerVue = dessiner;
  dessiner = function () { dessinerVue(); majFin(); };

  dessiner();
  var t = null;
  new MutationObserver(function () { clearTimeout(t); t = setTimeout(dessiner, 80); }).observe(ul, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
  var largeur = parLigne();
  window.addEventListener("resize", function () { if (parLigne() !== largeur) { largeur = parLigne(); dessiner(); } });
})();

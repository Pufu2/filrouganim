/* Le carnet de stage pratique BAFA (/outils/carnet-de-stage-bafa/, gabarits/carnet-stage.html).
   Tout reste dans ce navigateur (localStorage « fra-carnet-stage ») ; on peut le télécharger en JSON et le rouvrir.
   Une journée = une date : le compteur montre les jours notés sur les 14 du stage pratique. */
(function () {
  "use strict";
  var R = document.getElementById("cs");
  if (!R) return;
  var CLE = "fra-carnet-stage", AXES = JSON.parse(document.getElementById("cs-axes").textContent);
  var HUMEURS = { 1: "Dure", 2: "Moyenne", 3: "Bonne", 4: "Super" };
  var C = lire();
  function $(i) { return document.getElementById(i); }
  function vide() { return { v: 1, stage: {}, objectifs: [{}, {}, {}], jours: [], retenir: "" }; }
  function lire() {
    try { var x = JSON.parse(localStorage.getItem(CLE)); if (x && x.jours) return x; } catch (e) {}
    return vide();
  }
  function garder() { try { localStorage.setItem(CLE, JSON.stringify(C)); } catch (e) {} }
  function auj() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function dateFr(j, long) {
    if (!j) return "";
    var d = new Date(j + "T12:00:00");
    return d.toLocaleDateString("fr-FR", long ? { weekday: "long", day: "numeric", month: "long" } : { day: "numeric", month: "long", year: "numeric" });
  }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function tries() { return C.jours.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }); }

  /* -- les onglets -- */
  var onglets = [].slice.call(R.querySelectorAll('[role="tab"]'));
  function choisir(o, focus) {
    onglets.forEach(function (x) { var on = x === o; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1; $(x.getAttribute("aria-controls")).hidden = !on; });
    if (focus) o.focus();
    if (o.id === "cs-o-bilan") bilan();
    try { history.replaceState(null, "", "#" + o.id.slice(5)); } catch (e) {}
  }
  onglets.forEach(function (o, i) {
    o.addEventListener("click", function () { choisir(o); });
    o.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (d) { e.preventDefault(); choisir(onglets[(i + d + onglets.length) % onglets.length], true); }
    });
  });

  /* -- le compteur et la liste des journées -- */
  function compteur() {
    var n = C.jours.length, arc = $("cs-arc"), L = 2 * Math.PI * 50;
    $("cs-nb").textContent = n;
    arc.style.strokeDasharray = L; arc.style.strokeDashoffset = L * (1 - Math.min(n, 14) / 14);
    var dejaAuj = C.jours.some(function (j) { return j.date === auj(); });
    $("cs-nb-aide").textContent = n === 0 ? "Ajoutez votre première journée ce soir." : n >= 14 ? "Vos 14 jours sont notés : votre bilan est prêt." :
      "Encore " + (14 - n) + " jour" + (14 - n > 1 ? "s" : "") + (dejaAuj ? ". Aujourd'hui est noté." : ". Pensez à noter la journée d'aujourd'hui.");
    $("cs-ajouter").textContent = dejaAuj ? "＋ Ajouter une autre journée" : "＋ Ma journée d'aujourd'hui";
  }
  function liste() {
    var ol = $("cs-jours"); ol.textContent = "";
    var t = tries();
    $("cs-vide").hidden = t.length > 0;
    t.slice().reverse().forEach(function (j) {
      var li = el("li", "fs-carte cs-jour"), n = t.indexOf(j) + 1;
      var h = el("div", "cs-jour-tete");
      h.appendChild(el("b", "cs-jour-n", "Jour " + n));
      h.appendChild(el("span", "cs-jour-d", dateFr(j.date, true) + (j.groupe ? " · " + j.groupe : "")));
      if (j.humeur) h.appendChild(el("span", "cs-hum cs-hum-" + j.humeur, HUMEURS[j.humeur]));
      var b = el("button", "cs-modif", "Modifier"); b.type = "button"; b.addEventListener("click", function () { ouvrir(j); });
      h.appendChild(b); li.appendChild(h);
      [["activite", "Animé"], ["marche", "Ce qui a marché"], ["difficile", "Difficile"], ["idee", "Idée piquée"], ["retour", "Retour reçu"]].forEach(function (x) {
        if (!j[x[0]]) return; var p = el("p", "cs-jour-l"); p.appendChild(el("span", null, x[1])); p.appendChild(document.createTextNode(j[x[0]])); li.appendChild(p);
      });
      if ((j.axes || []).length) { var u = el("p", "cs-jour-axes"); j.axes.forEach(function (a) { u.appendChild(el("span", null, AXES[a] || a)); }); li.appendChild(u); }
      ol.appendChild(li);
    });
    compteur();
  }

  /* -- le formulaire d'une journée -- */
  var F = $("cs-jour-f"), enCours = null;
  function ouvrir(j) {
    enCours = j || null; F.reset();
    var d = j || { date: auj() };
    if (!j && C.jours.some(function (x) { return x.date === d.date; })) {
      // aujourd'hui est déjà noté : on propose le lendemain du dernier jour noté
      var der = tries().pop().date, x = new Date(der + "T12:00:00"); x.setDate(x.getDate() + 1); d = { date: x.toISOString().slice(0, 10) };
    }
    ["date", "groupe", "activite", "marche", "difficile", "idee", "retour"].forEach(function (k) { F[k].value = d[k] || ""; });
    if (!j && C.jours.length) F.groupe.value = tries().pop().groupe || "";
    F.querySelectorAll('[name="axes"]').forEach(function (c) { c.checked = (d.axes || []).indexOf(c.value) >= 0; });
    F.querySelectorAll('[name="humeur"]').forEach(function (r) { r.checked = String(d.humeur) === r.value; });
    $("cs-f-titre").textContent = j ? "Ma journée du " + dateFr(j.date, true) : "Ma journée";
    $("cs-suppr").hidden = !j; F.hidden = false;
    F.scrollIntoView({ block: "start", behavior: "smooth" });
    setTimeout(function () { F.activite.focus({ preventScroll: true }); }, 350);
  }
  function fermer() { F.hidden = true; enCours = null; }
  $("cs-ajouter").addEventListener("click", function () { ouvrir(null); });
  $("cs-fermer").addEventListener("click", fermer);
  $("cs-suppr").addEventListener("click", function () {
    if (!enCours || !confirm("Supprimer cette journée de votre carnet ?")) return;
    C.jours = C.jours.filter(function (x) { return x !== enCours; }); garder(); fermer(); liste();
  });
  F.addEventListener("submit", function (e) {
    e.preventDefault();
    var j = enCours || {};
    ["date", "groupe", "activite", "marche", "difficile", "idee", "retour"].forEach(function (k) { j[k] = F[k].value.trim(); });
    j.axes = [].slice.call(F.querySelectorAll('[name="axes"]:checked')).map(function (c) { return c.value; });
    var h = F.querySelector('[name="humeur"]:checked'); j.humeur = h ? +h.value : null;
    // une journée par date : enregistrer sur une date déjà notée remplace la fiche de ce jour
    C.jours = C.jours.filter(function (x) { return x === j || x.date !== j.date; });
    if (!enCours) C.jours.push(j);
    garder(); fermer(); liste();
    var b = $("cs-ajouter"); b.classList.add("cs-flash"); setTimeout(function () { b.classList.remove("cs-flash"); }, 900);
  });

  /* -- le stage et les objectifs (enregistrés à chaque frappe) -- */
  var S = $("cs-stage-f"), okT;
  function remplirStage() {
    ["structure", "ville", "type", "directeur", "debut", "fin"].forEach(function (k) { S[k].value = C.stage[k] || ""; });
    for (var i = 0; i < 3; i++) { var o = C.objectifs[i] || {}; S["obj" + i].value = o.t || ""; S["etat" + i].value = o.etat || ""; }
  }
  S.addEventListener("input", function () {
    ["structure", "ville", "type", "directeur", "debut", "fin"].forEach(function (k) { C.stage[k] = S[k].value.trim(); });
    C.objectifs = [0, 1, 2].map(function (i) { return { t: S["obj" + i].value.trim(), etat: S["etat" + i].value }; });
    garder(); var ok = $("cs-stage-ok"); ok.classList.add("cs-ok-on"); clearTimeout(okT); okT = setTimeout(function () { ok.classList.remove("cs-ok-on"); }, 1200);
  });
  S.addEventListener("submit", function (e) { e.preventDefault(); });

  /* -- télécharger et rouvrir -- */
  $("cs-export").addEventListener("click", function () {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(C, null, 1)], { type: "application/json" }));
    a.download = "carnet-de-stage-bafa-" + auj() + ".json"; document.body.appendChild(a); a.click(); a.remove();
  });
  $("cs-import").addEventListener("change", function () {
    var f = this.files[0]; if (!f) return;
    f.text().then(function (t) {
      var x = JSON.parse(t); if (!x || !Array.isArray(x.jours)) throw 0;
      if (C.jours.length && !confirm("Remplacer le carnet de cet appareil par celui-ci ?")) return;
      C = Object.assign(vide(), x); garder(); remplirStage(); liste(); $("cs-retenir").value = C.retenir || "";
      alert("Votre carnet est rouvert : " + C.jours.length + " journée" + (C.jours.length > 1 ? "s" : "") + ".");
    }).catch(function () { alert("Ce fichier n'est pas un carnet de stage Fil Roug'Anim."); });
    this.value = "";
  });

  /* -- le bilan, tiré des journées -- */
  function bilan() {
    var B = $("cs-bilan"), t = tries(), s = C.stage; B.textContent = "";
    var tete = el("header", "cs-b-tete");
    tete.appendChild(el("p", "cs-b-sur", "Bilan de stage pratique BAFA"));
    tete.appendChild(el("h2", null, s.structure || "Mon stage pratique"));
    var info = [s.type, s.ville, s.debut ? "du " + dateFr(s.debut) + (s.fin ? " au " + dateFr(s.fin) : "") : "", s.directeur ? "direction : " + s.directeur : ""].filter(Boolean).join(" · ");
    if (info) tete.appendChild(el("p", "cs-b-info", info));
    B.appendChild(tete);
    var ch = el("ul", "cs-b-chiffres");
    [[t.length, "jour" + (t.length > 1 ? "s" : "") + " noté" + (t.length > 1 ? "s" : "")],
     [t.filter(function (j) { return j.activite; }).length, "activités menées"],
     [t.filter(function (j) { return j.idee; }).length, "idées gardées"],
     [t.filter(function (j) { return j.humeur >= 3; }).length, "bonnes journées"]].forEach(function (x) { var li = el("li"); li.appendChild(el("b", null, x[0])); li.appendChild(el("span", null, x[1])); ch.appendChild(li); });
    B.appendChild(ch);
    if (!t.length) { B.appendChild(el("p", "cs-b-vide", "Notez vos journées dans l'onglet « Mes journées » : votre bilan se remplit tout seul.")); }
    var obj = (C.objectifs || []).filter(function (o) { return o.t; });
    if (obj.length) {
      B.appendChild(el("h3", null, "Mes objectifs"));
      var u = el("ul", "cs-b-obj");
      obj.forEach(function (o) { var li = el("li", "cs-b-obj-" + (o.etat || "non")); li.appendChild(el("span", null, o.t)); li.appendChild(el("b", null, o.etat === "atteint" ? "Atteint" : o.etat === "cours" ? "En cours" : "Pas encore travaillé")); u.appendChild(li); });
      B.appendChild(u);
    }
    var parAxe = Object.keys(AXES).map(function (k) { return { k: k, j: t.filter(function (j) { return (j.axes || []).indexOf(k) >= 0; }) }; }).filter(function (x) { return x.j.length; });
    if (parAxe.length) {
      B.appendChild(el("h3", null, "Ce que mes journées montrent"));
      parAxe.forEach(function (x) {
        var d = el("div", "cs-b-axe"); d.appendChild(el("h4", null, AXES[x.k] + " · " + x.j.length + " jour" + (x.j.length > 1 ? "s" : "")));
        var u = el("ul");
        x.j.forEach(function (j) { var txt = j.activite || j.marche || j.difficile; if (txt) u.appendChild(el("li", null, "Jour " + (t.indexOf(j) + 1) + " : " + txt)); });
        d.appendChild(u); B.appendChild(d);
      });
    }
    function bloc(titre, cle) {
      var l = t.filter(function (j) { return j[cle]; }); if (!l.length) return;
      B.appendChild(el("h3", null, titre)); var u = el("ul", "cs-b-liste");
      l.forEach(function (j) { u.appendChild(el("li", null, "Jour " + (t.indexOf(j) + 1) + " : " + j[cle])); }); B.appendChild(u);
    }
    bloc("Les activités que j'ai menées", "activite");
    bloc("Les moments difficiles et ce que j'ai fait", "difficile");
    bloc("Les retours reçus", "retour");
    bloc("Ma banque d'idées", "idee");
    if (C.retenir) { B.appendChild(el("h3", null, "Ce que je retiens")); B.appendChild(el("p", "cs-b-retenir", C.retenir)); }
    B.appendChild(el("p", "cs-b-pied", "Carnet tenu avec l'outil gratuit de Fil Roug'Anim · filrouganim.fr"));
  }
  $("cs-retenir").addEventListener("input", function () { C.retenir = this.value; garder(); });
  $("cs-retenir").addEventListener("change", bilan);
  // l'impression : une copie du bilan seule dans la page (le reste est masqué par da.css)
  function preparerImpression() {
    bilan(); var x = $("cs-print"); if (x) x.remove();
    x = $("cs-bilan").cloneNode(true); x.id = "cs-print"; x.className = "cs-bilan"; document.body.appendChild(x);
    document.documentElement.classList.add("cs-impression");
  }
  $("cs-imprimer").addEventListener("click", function () { preparerImpression(); window.print(); });
  window.addEventListener("afterprint", function () { document.documentElement.classList.remove("cs-impression"); });
  window.FRA_CARNET_IMPRESSION = preparerImpression;
  $("cs-copier").addEventListener("click", function () {
    bilan(); var b = this, txt = $("cs-bilan").innerText;
    var fini = function () { var a = b.textContent; b.textContent = "Copié ✓"; setTimeout(function () { b.textContent = a; }, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(fini, fini); else fini();
  });

  remplirStage(); $("cs-retenir").value = C.retenir || ""; liste();
  var h = location.hash.slice(1), o = onglets.filter(function (x) { return x.id === "cs-o-" + h; })[0];
  if (o) choisir(o);
})();

/* La page à partager d'un profil (gabarits/profil-public.html).
   - Sur /profil/?c=<clé> (profil arrivé depuis la dernière fabrication du site) : lit le résumé public dans la base
     (fonction profil_public) et remplit la carte. Tout ce qui vient de la personne est écrit avec textContent.
   - Le bouton « Partager ce profil » (partage du téléphone, sinon copie du lien). */
(function () {
  "use strict";
  var R = document.getElementById("pp");
  if (!R) return;
  var MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  function dateFr(j, an) { var d = new Date(j + "T12:00:00"); return (d.getDate() === 1 ? "1er" : d.getDate()) + " " + MOIS[d.getMonth()] + (an ? " " + d.getFullYear() : ""); }
  function dispo(p) {
    if (!p.dispo_debut) return "";
    var auj = new Date().toISOString().slice(0, 10);
    if (p.dispo_fin && p.dispo_fin < auj) return "";
    if (p.dispo_fin) return "Disponible du " + dateFr(p.dispo_debut, p.dispo_debut.slice(0, 4) !== p.dispo_fin.slice(0, 4)) + " au " + dateFr(p.dispo_fin, true);
    return p.dispo_debut <= auj ? "Disponible dès maintenant" : "Disponible dès le " + dateFr(p.dispo_debut, true);
  }
  function remplir(p, L) {
    function tous(k, f) { R.querySelectorAll('[data-pp="' + k + '"]').forEach(f); }
    tous("prenom", function (e) { e.textContent = p.prenom || "Animateur"; });
    tous("initiale", function (e) { e.textContent = (p.prenom || "A").slice(0, 1).toUpperCase(); });
    tous("poste", function (e) { e.textContent = p.poste_recherche || "Animation"; });
    tous("secteur", function (e) { e.textContent = (L.deps[p.departement] || p.departement || "") + (p.departement ? " (" + p.departement + ")" : ""); });
    var ds = dispo(p); tous("dispo", function (e) { e.textContent = ds; }); R.querySelector('[data-pp-bloc="dispo"]').hidden = !ds;
    var rc = (p.recherche || []).map(function (k) { return L.recherche[k] || k; }).join(" · ");
    tous("recherche", function (e) { e.textContent = rc; }); R.querySelector('[data-pp-bloc="recherche"]').hidden = !rc;
    var ul = R.querySelector('[data-pp="diplomes"]'); ul.textContent = "";
    (p.diplomes || []).filter(function (d) { return d !== "autre"; }).forEach(function (d) { var li = document.createElement("li"); li.textContent = L.diplomes[d] || d; ul.appendChild(li); });
    var b = R.querySelector('[data-pp="badges"]'); b.textContent = "";
    function badge(t) { var s = document.createElement("span"); s.textContent = t; b.appendChild(s); }
    if (p.cv) badge("CV disponible");
    if (p.qualifs) badge(p.qualifs + " qualification" + (p.qualifs > 1 ? "s" : ""));
    var f = R.querySelector('[data-pp-lien="fiche"]'); f.href = f.href.replace(/&profil=[^&]*/, "") + "&profil=" + encodeURIComponent(p.id);
    document.title = (p.prenom || "Profil") + " · " + (p.poste_recherche || "Animation") + " | Fil Roug'Anim";
    document.getElementById("pp-carte").hidden = false; document.getElementById("pp-absent").hidden = true;
  }

  var lib = document.getElementById("pp-libelles");
  if (lib) {
    var c = (new URLSearchParams(location.search).get("c") || "").toLowerCase();
    var k = (c.match(/([0-9a-f]{8})$/) || [])[1];
    if (k) {
      fetch(R.dataset.url + "/rest/v1/rpc/profil_public", { method: "POST",
        headers: { "Content-Type": "application/json", apikey: R.dataset.cle }, body: JSON.stringify({ cle: k }) })
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (l) { if (l && l[0]) remplir(l[0], JSON.parse(lib.textContent)); })
        .catch(function () {});
    }
  }

  var b = document.getElementById("pp-partager");
  b.hidden = false;
  b.addEventListener("click", function () {
    var url = location.href.split("#")[0], t = document.title;
    if (navigator.share) { navigator.share({ title: t, url: url }).catch(function () {}); return; }
    var fini = function () { b.textContent = "Lien copié ✓"; setTimeout(function () { b.textContent = "Partager ce profil"; }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(fini, fini); else fini();
  });
})();

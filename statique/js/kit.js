/* Le kit des relais (/relayer/) : le nom du relais devient un code de suivi (utm_campaign) ajouté à tous les liens,
   aux textes à copier, aux affiches et au code du bouton. Les onglets par public, et les boutons « Copier ». */
(function () {
  var K = document.getElementById("kit");
  if (!K) return;
  var D = JSON.parse(document.getElementById("kit-donnees").textContent), SITE = K.dataset.site;
  var nom = document.getElementById("kit-nom"), codeAff = document.querySelector("#kit-code b");
  var publicActif = "organisme";

  function code() {
    var n = nom.value.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
    return n;
  }
  function lien(c, quoi) {
    var ch = D.cibles[c].chemin, k = code();
    return SITE + ch + (ch.indexOf("?") < 0 ? "?" : "&") + "utm_source=kit&utm_campaign=" + (k || publicActif) + (quoi ? "-" + quoi : "");
  }
  function remplir(t, quoi) { return t.replace(/\[([a-z_]+)\]/g, function (m, c) { return D.cibles[c] ? lien(c, quoi) : m; }); }

  function bouton() {
    var c = (K.querySelector('input[name="kit-b"]:checked') || {}).value || "demande", t = D.cibles[c];
    var html = '<a href="' + lien(c, "bouton") + '" style="display:inline-flex;align-items:center;gap:10px;padding:12px 20px;border-radius:999px;background:#d7263d;color:#fff;font:700 16px/1.2 system-ui,sans-serif;text-decoration:none">'
      + t.titre + ' <span aria-hidden="true">→</span></a>\n<p style="margin:6px 0 0;font:13px system-ui,sans-serif;color:#5b524b">Gratuit, avec <a href="' + SITE + '/" style="color:inherit">Fil Roug\'Anim</a></p>';
    document.getElementById("kit-rendu").innerHTML = html;
    document.getElementById("kit-code-html").value = html;
  }

  function maj() {
    var k = code();
    codeAff.textContent = k || "kit";
    K.querySelectorAll("[data-kit-lien]").forEach(function (a) { a.href = lien(a.dataset.kitLien, "lien"); });
    K.querySelectorAll("[data-modele]").forEach(function (t) { t.value = remplir(t.dataset.modele, t.rows > 6 ? "mail" : "post"); });
    K.querySelectorAll("[data-kit-affiche]").forEach(function (a) {
      var p = new URLSearchParams({ a: a.dataset.kitAffiche });
      if (k) { p.set("c", k); p.set("n", nom.value.trim()); }
      a.href = "/relayer/affiche/?" + p.toString();
    });
    bouton();
    try { localStorage.setItem("fra-kit-nom", nom.value.trim()); } catch (e) {}
  }

  // les mini-QR des aperçus d'affiches
  function minis() {
    if (!window.qrcode) return setTimeout(minis, 150);
    K.querySelectorAll("[data-qr-mini]").forEach(function (i) {
      var q = qrcode(0, "L"); q.addData(SITE + D.affiches[i.dataset.qrMini].chemin); q.make();
      i.innerHTML = q.createSvgTag({ cellSize: 2, margin: 0, scalable: true });
    });
  }

  // les onglets (flèches gauche/droite au clavier)
  var onglets = [].slice.call(K.querySelectorAll('[role="tab"]'));
  function choisir(o, focus) {
    onglets.forEach(function (x) {
      var on = x === o;
      x.setAttribute("aria-selected", on ? "true" : "false"); x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
    });
    publicActif = o.dataset.public; if (focus) o.focus(); maj();
  }
  onglets.forEach(function (o, i) {
    o.addEventListener("click", function () { choisir(o); });
    o.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (d) { e.preventDefault(); choisir(onglets[(i + d + onglets.length) % onglets.length], true); }
    });
  });

  // copier : un lien, ou le texte du champ voisin
  function copier(t, b) {
    var fini = function () { var a = b.textContent; b.textContent = "Copié ✓"; b.classList.add("kit-ok"); setTimeout(function () { b.textContent = a; b.classList.remove("kit-ok"); }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(fini, fini);
    else { var x = document.createElement("textarea"); x.value = t; document.body.appendChild(x); x.select(); try { document.execCommand("copy"); } catch (e) {} x.remove(); fini(); }
  }
  K.addEventListener("click", function (e) {
    var b = e.target.closest(".kit-copier"); if (!b) return;
    if (b.dataset.copierLien) return copier(lien(b.dataset.copierLien, "lien"), b);
    var t = b.parentNode.querySelector("textarea"); if (t) copier(t.value, b);
  });
  K.querySelectorAll('input[name="kit-b"]').forEach(function (r) { r.addEventListener("change", bouton); });
  nom.addEventListener("input", maj);
  try { nom.value = localStorage.getItem("fra-kit-nom") || ""; } catch (e) {}
  var o = new URLSearchParams(location.search).get("pour");
  var depart = onglets.filter(function (x) { return x.dataset.public === o; })[0];
  if (depart) choisir(depart); else maj();
  minis();
})();

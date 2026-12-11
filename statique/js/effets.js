/* Fil Roug'Anim : les effets (voir effets.css). Chaque effet a un nom ; FX dit lesquels sont actifs.
   Pour essayer : ?fx=tous, ?fx=aucun, ou ?fx=nom1,nom2 (le choix reste pour la visite, dans sessionStorage).
   Rien ne bouge si la personne a demandé moins d'animations. */
(function () {
  "use strict";
  var TOUS = ["transitions", "progression", "entete", "lumieres", "hautdepage", "ancres", "apparition", "soulignement", "motamot", "compteurs",
    "courbe", "flottement", "renard", "images", "survol", "halo", "inclinaison", "fleches", "zoom", "reflet", "magnetique", "appui", "liens",
    "pulsation", "champs", "faq", "menus", "ecriture", "finitions", "espace-cascade", "espace-indicateur", "espace-progres", "espace-confettis",
    "espace-cloche", "espace-lignes", "espace-sparkline", "espace-messages", "tel-barre", "tel-appui"];
  // les effets retenus pour le site (35 sur 39 ; flottement, inclinaison, magnetique et pulsation restent de côté, à essayer avec ?fx=)
  var FX = ["transitions", "progression", "entete", "lumieres", "hautdepage", "ancres", "apparition", "soulignement", "motamot", "compteurs",
    "courbe", "renard", "images", "survol", "halo", "fleches", "zoom", "reflet", "appui", "liens", "champs", "faq", "menus", "ecriture",
    "finitions", "espace-cascade", "espace-indicateur", "espace-progres", "espace-confettis", "espace-cloche", "espace-lignes",
    "espace-sparkline", "espace-messages", "tel-barre", "tel-appui"];
  // les effets retenus pour le site (les 30 recommandés ; les autres restent prêts, à essayer avec ?fx=)
  var FX = ["transitions", "progression", "entete", "hautdepage", "ancres", "apparition", "soulignement", "compteurs", "courbe", "renard",
    "images", "survol", "fleches", "zoom", "reflet", "appui", "champs", "faq", "menus", "finitions", "espace-cascade", "espace-indicateur",
    "espace-progres", "espace-confettis", "espace-cloche", "espace-lignes", "espace-sparkline", "espace-messages", "tel-barre", "tel-appui"];
  var html = document.documentElement;
  var demande = new URLSearchParams(location.search).get("fx");
  try { if (demande) sessionStorage.setItem("fra-fx", demande); else demande = sessionStorage.getItem("fra-fx"); } catch (e) {}
  if (demande) FX = demande === "tous" ? TOUS : demande === "aucun" ? [] : demande.split(",");
  FX.forEach(function (n) { html.classList.add("fx-" + n); });
  function on(n) { return FX.indexOf(n) >= 0; }
  var calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var souris = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var espace = document.body.classList.contains("en-app") || !!document.getElementById("espace-compte");
  function tous(sel, racine) { return Array.prototype.slice.call((racine || document).querySelectorAll(sel)); }
  var CARTES = "a.fs-carte, .tp-carte, .article-carte, article.session, a.ac-b, .bp-carte, a.sjc-carte, a.ccm-pastille, .ccm-parcours, a.en3-type, .cj-cartes > li, a.mm-une, .tb-tuile, .tb2-chiffre";

  // un seul observateur pour « quand ça entre à l'écran »
  var vus = new Map();
  var obs = "IntersectionObserver" in window ? new IntersectionObserver(function (entrees) {
    entrees.forEach(function (e) { if (!e.isIntersecting) return; var f = vus.get(e.target); obs.unobserve(e.target); vus.delete(e.target); if (f) f(e.target); });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }) : null;
  function quandVu(el, f) { if (!obs || calme) { f(el); return; } vus.set(el, f); obs.observe(el); }

  /* 2 et 5 : la barre de lecture et le bouton « haut de page » */
  if ((on("progression") || on("hautdepage")) && !espace) {
    var barre = document.createElement("div"); barre.className = "fx-barre-lecture"; barre.setAttribute("aria-hidden", "true"); document.body.appendChild(barre);
    var haut = document.createElement("button"); haut.type = "button"; haut.className = "fx-haut"; haut.setAttribute("aria-label", "Revenir en haut de la page");
    haut.innerHTML = '<svg viewBox="0 0 36 36" aria-hidden="true"><circle class="fx-haut-fond" cx="18" cy="18" r="16" pathLength="100"/><circle class="fx-haut-anneau" cx="18" cy="18" r="16" pathLength="100"/></svg><b aria-hidden="true">↑</b>';
    haut.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: calme ? "auto" : "smooth" }); });
    document.body.appendChild(haut);
    var prevu = false;
    var majLecture = function () {
      prevu = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      html.style.setProperty("--fx-lu", max > 0 ? Math.min(1, window.scrollY / max).toFixed(4) : 0);
      haut.classList.toggle("fx-montre", window.scrollY > window.innerHeight * 1.2);
    };
    window.addEventListener("scroll", function () { if (!prevu) { prevu = true; requestAnimationFrame(majLecture); } }, { passive: true });
    majLecture();
  }

  /* 4 : les lumières du fond suivent la souris */
  if (on("lumieres") && souris && !calme) {
    var lp = false, mx = 0, my = 0;
    window.addEventListener("pointermove", function (e) {
      mx = e.clientX / window.innerWidth * 2 - 1; my = e.clientY / window.innerHeight * 2 - 1;
      if (lp) return; lp = true;
      requestAnimationFrame(function () { lp = false; html.style.setProperty("--fx-mx", mx.toFixed(3)); html.style.setProperty("--fx-my", my.toFixed(3)); });
    }, { passive: true });
  }

  /* 7 : les blocs qui apparaissent au défilement, en cascade (seulement ceux sous la ligne de flottaison) */
  if (on("apparition") && !calme && !espace && obs) {
    var choix = tous("main " + CARTES.split(",").join(", main ") + ", main :is(h2, .cj-h2), main section .cadre > :is(p, ul, ol, table, .faq, details, form, figure, .fs-carte, .cj-boite, .rc-atouts, .bp-liste)");
    var garde = choix.filter(function (el) {
      for (var p = el.parentElement; p && p !== document.body; p = p.parentElement) if (choix.indexOf(p) >= 0) return false;
      return el.getBoundingClientRect().top > window.innerHeight * 0.92 && !el.closest(".pied, footer, .tel-barre, [hidden]");
    });
    var parParent = new Map();
    garde.forEach(function (el) {
      var i = parParent.get(el.parentElement) || 0; parParent.set(el.parentElement, i + 1);
      el.style.setProperty("--fx-i", Math.min(i, 6)); el.classList.add("fx-r");
      quandVu(el, function (x) { x.classList.add("fx-vu"); setTimeout(function () { x.classList.remove("fx-r", "fx-vu"); x.style.removeProperty("--fx-i"); }, 1600); });
    });
  }

  /* 8 : le trait de feutre sous le mot en rouge */
  if (on("soulignement")) tous("main h1 em, main h2 em").forEach(function (em) { quandVu(em, function (x) { x.classList.add("fx-trait"); }); });

  /* 9 : le grand titre mot à mot */
  if (on("motamot") && !calme && !espace) {
    var h1 = document.querySelector("main h1");
    if (h1 && h1.getBoundingClientRect().top < window.innerHeight) {
      var i9 = 0;
      (function couper(noeud) {
        Array.prototype.slice.call(noeud.childNodes).forEach(function (n) {
          if (n.nodeType === 3) {
            var morceaux = n.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
            morceaux.forEach(function (m) {
              if (!m) return;
              if (/^\s+$/.test(m)) { frag.appendChild(document.createTextNode(m)); return; }
              var s = document.createElement("span"); s.className = "fx-mot"; s.style.setProperty("--fx-i", i9++); s.textContent = m; frag.appendChild(s);
            });
            n.parentNode.replaceChild(frag, n);
          } else if (n.nodeType === 1 && !/^(BR|SVG|IMG)$/i.test(n.tagName)) couper(n);
        });
      })(h1);
    }
  }

  /* 10 : les chiffres qui comptent jusqu'à leur valeur */
  var comptes = new WeakSet();
  var MOTIF = /^([×x+]?\s?)(\d{1,3}(?:[\s  ]\d{3})*|\d+)(,\d+)?(\s?(?:%|€|\+))?$/;
  function compter(el, immediat) {
    if (comptes.has(el)) return;
    var t = el.textContent.trim(), m = t.match(MOTIF); if (!m) return;
    var sep = (m[2].match(/[\s  ]/) || [" "])[0];
    var cible = parseFloat(m[2].replace(/[\s  ]/g, "") + (m[3] ? "." + m[3].slice(1) : ""));
    var dec = m[3] ? m[3].length - 1 : 0;
    if (!(cible >= 10 || dec)) return;
    comptes.add(el); el.classList.add("fx-compte");
    if (calme) return;
    function ecrire(v) {
      var e = Math.floor(v), s = String(e).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
      if (dec) s += "," + v.toFixed(dec).split(".")[1];
      el.textContent = m[1] + s + (m[4] || "");
    }
    if (immediat) ecrire(0);
    quandVu(el, function () {
      ecrire(0);
      var t0 = performance.now(), d = Math.min(2000, 900 + String(Math.round(cible)).length * 160);
      (function pas(t) {
        var k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 4);
        ecrire(k < 1 ? cible * e : cible); if (k < 1) requestAnimationFrame(pas); else el.textContent = m[1] + m[2] + (m[3] || "") + (m[4] || "");
      })(t0);
    });
  }
  function chercherChiffres(racine, immediat) {
    tous("b, strong, span, p, em, dd, td", racine).forEach(function (el) {
      if (el.children.length || comptes.has(el) || el.closest("header, .pied, footer, .cj-courbe, input, select, option, .tel-barre, [contenteditable], time, [class*='date'], [class*='prix']")) return;
      var t = el.textContent.trim(); if (t.length > 12 || !MOTIF.test(t)) return;
      if (parseFloat(getComputedStyle(el).fontSize) < 22) return;
      compter(el, immediat);
    });
  }
  if (on("compteurs")) {
    var main = document.querySelector("main") || document.body;
    chercherChiffres(main);
  }
  // le tableau de bord écrit ses chiffres et ses courbes après coup : on les attrape avant qu'ils ne s'affichent
  if (espace && "MutationObserver" in window) {
    new MutationObserver(function (ms) {
      ms.forEach(function (mu) {
        Array.prototype.forEach.call(mu.addedNodes, function (n) {
          if (n.nodeType !== 1) return;
          if (on("compteurs")) chercherChiffres(n.parentNode || n, true);
          dessinerMinis(n.parentNode || n);
        });
      });
    }).observe(document.querySelector("main") || document.body, { childList: true, subtree: true });
  }
  function dessinerMinis(racine) {
    tous("[data-serie]", racine).forEach(function (d) {
      if (d.querySelector(".fx-mini")) return;
      var sv = window.fraMiniCourbe(d.dataset.serie.split(",").map(Number));
      var sous = d.querySelector(".tb2-s"); d.insertBefore(sv, sous || null);
    });
  }

  /* 11 : la courbe des chiffres qui se dessine, les points qui apparaissent quand le trait les atteint */
  if (on("courbe")) tous(".cj-courbe").forEach(function (f) {
    tous(".cj-pt, .cj-mois", f).forEach(function (p) { var x = parseFloat(p.style.getPropertyValue("--x") || p.style.left) || 0; p.style.setProperty("--fx-i", (x / 100).toFixed(3)); });
    quandVu(f, function (x) { x.classList.add("fx-vu"); });
  });

  /* 12 et 13 : les illustrations du haut flottent, le renard salue */
  if (on("flottement")) tous("main section.tete img, main .fs-haut img, main .ac-hero-d img, main .tete-illus, main .tp-tete img").forEach(function (im) {
    if (/renard|logo/i.test(im.getAttribute("src") || "") || im.closest(".fil-ariane, .bp-logo")) return;
    if ((im.width || im.getBoundingClientRect().width) >= 110) im.classList.add("fx-flotte");
  });
  if (on("renard")) tous("img[src*='renard']").forEach(function (im) { im.classList.add("fx-renard"); quandVu(im, function (x) { x.classList.add("fx-vu"); }); });

  /* 14 : les images arrivent en fondu */
  if (on("images") && !calme) tous("main img").forEach(function (im) {
    if (im.complete && im.naturalWidth) return;
    im.classList.add("fx-img");
    var fin = function () { im.classList.add("fx-charge"); };
    im.addEventListener("load", fin, { once: true }); im.addEventListener("error", fin, { once: true });
  });

  /* 16 et 17 : le halo qui suit la souris, l'inclinaison des grandes cartes */
  if (souris && !calme) {
    if (on("halo")) tous(CARTES).forEach(function (c) { c.classList.add("fx-halo"); });
    if (on("inclinaison")) tous(".bp-carte, a.ac-b, a.sjc-carte, .ccm-parcours, .cj-cartes > li, a.en3-type, .tb2-chiffre, a.mm-une").forEach(function (c) { c.classList.add("fx-incline"); });
    var survolee = null;
    document.addEventListener("pointermove", function (e) {
      var c = e.target.closest && e.target.closest(".fx-halo, .fx-incline");
      if (survolee && survolee !== c) { survolee.classList.remove("fx-sur"); survolee.style.removeProperty("--fx-rx"); survolee.style.removeProperty("--fx-ry"); survolee.style.removeProperty("--fx-ty"); survolee = null; }
      if (!c) return;
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty("--fx-hx", (x * 100).toFixed(1) + "%"); c.style.setProperty("--fx-hy", (y * 100).toFixed(1) + "%");
      if (c.classList.contains("fx-incline")) {
        survolee = c; c.classList.add("fx-sur");
        c.style.setProperty("--fx-rx", ((0.5 - y) * 7).toFixed(2) + "deg"); c.style.setProperty("--fx-ry", ((x - 0.5) * 9).toFixed(2) + "deg"); c.style.setProperty("--fx-ty", "-4px");
      }
    }, { passive: true });
  }

  /* 18 : les flèches « → » des liens avancent au survol */
  function envelopperFleches(racine) {
    tous("a, button, .tb-fleche, .tb2-lien", racine).forEach(function (a) {
      if (a.querySelector(".fx-fl")) return;
      var marcheur = document.createTreeWalker(a, NodeFilter.SHOW_TEXT), n, aFaire = [];
      while ((n = marcheur.nextNode())) if (/[→›]/.test(n.textContent) && !n.parentNode.classList.contains("fx-fl")) aFaire.push(n);
      aFaire.forEach(function (t) {
        if (t.parentNode.childNodes.length === 1 && t.textContent.trim().length === 1 && t.parentNode !== a) { t.parentNode.classList.add("fx-fl"); return; }
        var bouts = t.textContent.split(/([→›])/), frag = document.createDocumentFragment();
        bouts.forEach(function (b) { if (!b) return; if (/[→›]/.test(b)) { var s = document.createElement("span"); s.className = "fx-fl"; s.setAttribute("aria-hidden", "true"); s.textContent = b; frag.appendChild(s); } else frag.appendChild(document.createTextNode(b)); });
        t.parentNode.replaceChild(frag, t);
      });
    });
  }
  if (on("fleches")) {
    envelopperFleches(document);
    if (espace) setTimeout(function () { envelopperFleches(document); }, 2500);
  }

  /* 21 : les boutons principaux aimantés */
  if (on("magnetique") && souris && !calme) tous("header .bouton-commencer, main :is(.bouton-r, .fs-btn-r, .bp-bouton-fort, .ac-st-bouton), .co-e-actions .bouton-r").filter(function (b) { return b.closest("header, .co-e-actions, .ac-st") || b.getBoundingClientRect().top < window.innerHeight; }).forEach(function (b) {
    b.classList.add("fx-aimant");
    b.addEventListener("pointermove", function (e) { var r = b.getBoundingClientRect(); b.style.setProperty("--fx-ax", ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + "px"); b.style.setProperty("--fx-ay", ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + "px"); });
    b.addEventListener("pointerleave", function () { b.style.removeProperty("--fx-ax"); b.style.removeProperty("--fx-ay"); });
  });

  /* 22 : l'onde au clic sur les boutons rouges */
  if (on("appui") && !calme) document.addEventListener("pointerdown", function (e) {
    var b = e.target.closest && e.target.closest(".bouton-r, .fs-btn-r, .bouton-commencer, .bp-bouton-fort, .ac-st-bouton");
    if (!b) return;
    var r = b.getBoundingClientRect(), t = Math.max(r.width, r.height) * 2.2, o = document.createElement("span");
    o.className = "fx-onde"; o.style.width = o.style.height = t + "px"; o.style.left = (e.clientX - r.left) + "px"; o.style.top = (e.clientY - r.top) + "px";
    b.classList.add("fx-onde-hote"); b.appendChild(o); setTimeout(function () { o.remove(); }, 700);
  });

  /* 28 : la recherche du haut de page qui s'écrit toute seule (des villes, en exemple) */
  if (on("ecriture") && !calme) {
    var champ = tous("main section.tete input[type='search'], main section.tete input[type='text'], main .fs-haut input[type='search'], main .fs-haut input[type='text'], main .ac-carte input[type='text'], main .ac-carte input[type='search']").filter(function (c) { return c.placeholder && c.offsetParent; })[0];
    if (champ) {
      var villes = ["Rennes", "Lyon", "Marseille", "Toulouse", "Bordeaux", "Lille", "Nantes"];
      try { var vp = JSON.parse(document.getElementById("villes-populaires").textContent); if (vp.length > 4) villes = vp.slice(0, 8).map(function (v) { return v.nom; }); } catch (e) {}
      var origine = champ.placeholder, iv = 0, ic = 0, efface = false, arret = false;
      var tic = function () {
        if (arret) return;
        if (champ.value || document.activeElement === champ) { champ.placeholder = origine; setTimeout(tic, 1200); return; }
        var v = villes[iv % villes.length];
        if (!efface) { ic++; champ.placeholder = "Ex. : " + v.slice(0, ic); if (ic >= v.length) { efface = true; setTimeout(tic, 1500); return; } setTimeout(tic, 90); }
        else { ic--; champ.placeholder = "Ex. : " + v.slice(0, ic); if (ic <= 0) { efface = false; iv++; setTimeout(tic, 350); return; } setTimeout(tic, 40); }
      };
      champ.addEventListener("focus", function () { champ.placeholder = origine; });
      setTimeout(tic, 1800);
    }
  }

  /* ========== Mon espace ========== */
  if (espace) {
    /* 31 : le repère du menu qui glisse */
    if (on("espace-indicateur")) {
      var placer = function () {
        tous(".co-nav").forEach(function (nav) {
          if (!nav.offsetParent) return;
          var cur = nav.querySelector("[data-onglet-vers][aria-current]");
          var pil = nav.querySelector(".fx-pilule");
          if (!pil) { pil = document.createElement("span"); pil.className = "fx-pilule"; pil.setAttribute("aria-hidden", "true"); nav.insertBefore(pil, nav.firstChild); nav.classList.add("fx-a-pilule"); }
          if (!cur) { pil.style.opacity = 0; return; }
          var rn = nav.getBoundingClientRect(), rc = cur.getBoundingClientRect();
          pil.style.opacity = 1;
          pil.style.setProperty("--fx-py", (rc.top - rn.top + nav.scrollTop) + "px"); pil.style.setProperty("--fx-ph", rc.height + "px");
          pil.style.setProperty("--fx-px", (rc.left - rn.left) + "px"); pil.style.setProperty("--fx-pw", rc.width + "px");
        });
      };
      new MutationObserver(placer).observe(document.body, { attributes: true, subtree: true, attributeFilter: ["aria-current", "hidden"] });
      window.addEventListener("resize", placer); setTimeout(placer, 300);
    }
    /* 33 : les confettis aux grands moments (candidature envoyée, offre ou fiche enregistrée, paiement) */
    var msg = document.getElementById("message");
    if (on("espace-confettis") && msg) new MutationObserver(function () {
      if (msg.hidden || msg.classList.contains("erreur")) return;
      if (/^(Candidature envoyée|Offre enregistrée|Merci ! Votre paiement|Fiche enregistrée\. Nous vérifions)/.test(msg.textContent)) window.fraConfettis();
    }).observe(msg, { childList: true, attributes: true, attributeFilter: ["hidden"] });
    /* 34 : la cloche sonne s'il y a du nouveau */
    if (on("espace-cloche")) setTimeout(function () {
      tous(".app-cloche").forEach(function (c) { if (/\d/.test(c.textContent)) c.classList.add("fx-sonne"); });
    }, 1200);
  }

  /* 33 : les confettis (aussi appelables à la main : window.fraConfettis()) */
  window.fraConfettis = function () {
    if (calme || !on("espace-confettis")) return;
    var cv = document.createElement("canvas"); cv.className = "fx-confettis"; document.body.appendChild(cv);
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.width = innerWidth * dpr, H = cv.height = innerHeight * dpr, ctx = cv.getContext("2d");
    var couleurs = ["#d61f35", "#ee8a2f", "#ff6b7d", "#f5c04a", "#17191d", "#ffffff"], bouts = [];
    for (var i = 0; i < 160; i++) {
      var cote = i % 2 ? 1 : -1;
      bouts.push({ x: W / 2 + cote * W * 0.18, y: H * 0.62, vx: cote * -(2 + Math.random() * 9) * dpr + (Math.random() - 0.5) * 6 * dpr, vy: -(9 + Math.random() * 12) * dpr,
        r: (4 + Math.random() * 5) * dpr, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4, c: couleurs[i % couleurs.length], f: Math.random() < 0.5 });
    }
    var t0 = performance.now();
    (function dessiner(t) {
      var k = (t - t0) / 2600; ctx.clearRect(0, 0, W, H);
      bouts.forEach(function (b) {
        b.vy += 0.32 * dpr; b.vx *= 0.985; b.x += b.vx; b.y += b.vy; b.a += b.va;
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - k * k); ctx.translate(b.x, b.y); ctx.rotate(b.a); ctx.fillStyle = b.c;
        if (b.f) ctx.fillRect(-b.r / 2, -b.r / 4, b.r, b.r / 2); else { ctx.beginPath(); ctx.arc(0, 0, b.r / 2.6, 0, 6.3); ctx.fill(); }
        ctx.restore();
      });
      if (k < 1) requestAnimationFrame(dessiner); else cv.remove();
    })(t0);
  };

  /* 36 : la petite courbe des chiffres du tableau de bord (appelée par compte.js) */
  window.fraMiniCourbe = function (serie) {
    var ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "fx-mini"); svg.setAttribute("viewBox", "0 0 100 30"); svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("aria-hidden", "true");
    var max = Math.max.apply(null, serie.concat([1])), n = serie.length;
    // une moyenne glissante sur 3 jours, pour un trait lisible
    var lisse = serie.map(function (v, i) { var a = serie.slice(Math.max(0, i - 1), i + 2); return a.reduce(function (s, x) { return s + x; }, 0) / a.length; });
    var pts = lisse.map(function (v, i) { return [(n > 1 ? i / (n - 1) : 0.5) * 100, 27 - v / max * 24]; });
    var d = pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(2) + " " + p[1].toFixed(2); }).join(" ");
    svg.innerHTML = '<defs><linearGradient id="fx-mini-degrade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#d61f35" stop-opacity=".18"/><stop offset="1" stop-color="#d61f35" stop-opacity="0"/></linearGradient></defs>' +
      '<path class="fx-mini-aire" d="' + d + ' L100 30 L0 30Z"/><path d="' + d + '"/>';
    return svg;
  };
  if (espace) dessinerMinis(document);
})();

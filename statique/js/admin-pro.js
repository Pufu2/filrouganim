/* Fil Roug'Anim : les pages « pro » de l'administration, sur le modèle des tableaux de bord des applis pros :
   la vue d'ensemble, le QG des demandes, l'état de santé et les ventes. Elles complètent les listes et les
   statistiques d'admin.js, avec les mêmes données (admin_donnees) et l'état de santé (admin_sante).
   Ce qui vient des personnes est toujours écrit avec textContent. */
(function () {
  "use strict";
  var D = null, A = null, S = null, E = null;
  var DEPOT = "Pufu2/filrouganim";
  function $(id) { return document.getElementById(id); }
  function el(tag, classe, texte) { var e = document.createElement(tag); if (classe) e.className = classe; if (texte != null) e.textContent = texte; return e; }
  var auj = new Date(); auj.setHours(12, 0, 0, 0);
  var AUJ = auj.toISOString().slice(0, 10);
  function joursAvant(n) { var d = new Date(auj); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); }
  function iso(x) { return (x || "").slice(0, 10); }
  function fr(n) { return Number(n || 0).toLocaleString("fr-FR"); }
  function euros(n, sansCentimes) { return Number(n || 0).toLocaleString("fr-FR", { minimumFractionDigits: sansCentimes ? 0 : 2, maximumFractionDigits: sansCentimes ? 0 : 2 }) + " €"; }
  function pct(a, b) { return b ? String(Math.round(a / b * 1000) / 10).replace(".", ",") + " %" : "–"; }
  function compte(l, f) { return l.filter(f).length; }
  function lib(liste, v) { try { return E.libelle(liste, v); } catch (e) { return v; } }
  function nomDep(c) { try { return E.nomDep(c); } catch (e) { return c; } }
  function paye(s) { return !!(s.abonnement_fin && s.abonnement_fin >= AUJ); }
  function prixAn(s) { var b = s.fondatrice ? 39.5 : 79; return b + Math.max(0, (s.centres_payes || 1) - 1) * b / 2; }
  function depuis(x) {
    if (!x) return "";
    var j = Math.round((auj - new Date(iso(x) + "T12:00:00")) / 864e5);
    return j <= 0 ? "aujourd'hui" : j === 1 ? "hier" : j < 31 ? "il y a " + j + " j" : "il y a " + Math.round(j / 30) + " mois";
  }
  function heure(x) { return new Date(x).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
  var ICO = {
    euro: '<path d="M17 6.5A6.5 6.5 0 1 0 17 17.5M4 10.5h9M4 13.5h9"/>', courbe: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    pct: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>', personne: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.9-3.8 3.6-5.6 7-5.6s6.1 1.8 7 5.6"/>',
    boite: '<path d="M3 13l3-8h12l3 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M3 13h5l1.5 2.5h5L16 13h5"/>', coeur: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
    maison: '<path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/>', groupe: '<circle cx="9" cy="8" r="3"/><path d="M3 20c.8-3.4 3.2-5 6-5s5.2 1.6 6 5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 15c2.4 0 4.2 1.3 5 4"/>',
    offre: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/>', avion: '<path d="M4 12l16-8-6 16-2-6z"/>',
    livre: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>', oeil: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    loupe: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>', coche: '<path d="M5 12l5 5 9-10"/>', alerte: '<path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
    lien: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    base: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', photo: '<rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l2-3h4l2 3"/>',
    horloge: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', google: '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 5v4h-4"/>'
  };
  function ic(nom, classe) { var s = el("span", "ap-ic" + (classe ? " " + classe : "")); s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICO[nom] || ICO.coche) + "</svg>"; return s; }
  function vers(onglet) { var b = el("button", "ap-vers"); b.type = "button"; b.dataset.ongletVers = onglet; return b; }

  /* ---------- briques ---------- */
  function hero(c, sur, titre, em, texte, actions, cote) {
    var h = el("div", "ap-hero"), g = el("div", "ap-hero-t");
    var k = el("p", "ap-sur"); k.appendChild(ic("coeur", "ap-ic-mini")); k.appendChild(el("span", "ap-sur-pre", "Administration · ")); k.appendChild(document.createTextNode(sur)); g.appendChild(k);
    var t = el("h2"); t.appendChild(document.createTextNode(titre)); t.appendChild(el("em", null, em)); g.appendChild(t);
    if (texte) g.appendChild(el("p", "ap-hero-p", texte));
    if (actions && actions.length) { var a = el("div", "ap-hero-actions"); actions.forEach(function (x) { a.appendChild(x); }); g.appendChild(a); }
    h.appendChild(g); if (cote) h.appendChild(cote); c.appendChild(h);
  }
  function bouton(texte, onglet, plein, icone) {
    var b = vers(onglet); b.className = plein ? "ap-bouton" : "ap-lien"; if (icone) b.appendChild(ic(icone, "ap-ic-mini")); b.appendChild(document.createTextNode(texte)); return b;
  }
  function carte(c, titre, sous, classe) {
    var k = el("section", "ap-carte" + (classe ? " " + classe : ""));
    if (titre) { var h = el("div", "ap-carte-h"); h.appendChild(el("h3", null, titre)); if (sous) h.appendChild(el("span", "ap-carte-sous", sous)); k.appendChild(h); }
    c.appendChild(k); return k;
  }
  function grille(c, classe) { var g = el("div", "ap-grille " + (classe || "")); c.appendChild(g); return g; }
  function kpi(c, icone, titre, valeur, sous, ton) {
    var k = el("div", "ap-kpi" + (ton ? " ap-kpi-" + ton : "")); k.appendChild(ic(icone));
    var t = el("div"); t.appendChild(el("small", null, titre)); t.appendChild(el("b", null, valeur)); if (sous) t.appendChild(el("span", null, sous));
    k.appendChild(t); c.appendChild(k); return k;
  }
  function evol(n, avant) {
    if (!avant && !n) return ["stable", ""];
    if (!avant) return ["nouveau", "ap-hausse"];
    var v = Math.round((n - avant) / avant * 100);
    return [(v > 0 ? "+" : "") + v + " % vs période d'avant", v > 0 ? "ap-hausse" : v < 0 ? "ap-baisse" : ""];
  }
  function barresH(c, lignes, total) {
    var ul = el("ul", "ap-barres"), max = Math.max.apply(null, lignes.map(function (l) { return l[1]; }).concat([1]));
    lignes.forEach(function (l, i) {
      var li = el("li"); li.appendChild(el("span", "ap-b-nom", l[0]));
      var b = el("span", "ap-b-barre"), r = el("i"); r.style.width = Math.max(2, l[1] / max * 100) + "%"; if (l[2]) r.style.background = l[2]; b.appendChild(r); li.appendChild(b);
      li.appendChild(el("b", null, fr(l[1]))); ul.appendChild(li);
    });
    if (!lignes.length) ul.appendChild(el("li", "ap-vide", "Rien pour l'instant."));
    c.appendChild(ul);
  }
  // une courbe en SVG : series = [{points: [n…], classe, nom}], etiquettes = [texte…]
  function courbe(c, series, etiquettes, hauteur) {
    var W = 600, H = hauteur || 150, n = etiquettes.length, max = 1;
    series.forEach(function (s) { s.points.forEach(function (v) { max = Math.max(max, v); }); });
    var x = function (i) { return n > 1 ? 8 + i * (W - 16) / (n - 1) : W / 2; }, y = function (v) { return H - 18 - v / max * (H - 34); };
    var svg = '<svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" class="ap-svg" role="img" aria-label="' + series.map(function (s) { return s.nom; }).join(", ") + '">';
    for (var g = 0; g <= 3; g++) { var gy = 16 + g * (H - 34) / 3; svg += '<line x1="0" x2="' + W + '" y1="' + gy + '" y2="' + gy + '" class="ap-grid"/>'; }
    series.forEach(function (s) {
      var d = s.points.map(function (v, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1); }).join(" ");
      if (s.aire) svg += '<path class="ap-aire" d="' + d + " L" + x(s.points.length - 1).toFixed(1) + " " + (H - 18) + " L" + x(0) + " " + (H - 18) + 'Z"/>';
      svg += '<path class="' + s.classe + '" d="' + d + '"/>';
      if (s.points_visibles) s.points.forEach(function (v, i) { svg += '<circle class="ap-pt" cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="3.5"><title>' + etiquettes[i] + " : " + v + "</title></circle>"; });
    });
    svg += "</svg>";
    var f = el("div", "ap-courbe"); f.innerHTML = svg;
    var ax = el("div", "ap-axe"), pas = Math.max(1, Math.ceil(n / 7));
    etiquettes.forEach(function (t, i) { if (i % pas === 0 || i === n - 1) { var s = el("span", null, t); s.style.left = (x(i) / W * 100) + "%"; ax.appendChild(s); } });
    f.appendChild(ax); c.appendChild(f);
  }
  function legende(c, items) { var p = el("p", "ap-legende"); items.forEach(function (x) { var s = el("span"); var i = el("i", x[1]); s.appendChild(i); s.appendChild(document.createTextNode(x[0])); p.appendChild(s); }); c.appendChild(p); }
  function etiquette(texte, ton) { return el("span", "ap-etiq" + (ton ? " ap-etiq-" + ton : ""), texte); }

  /* ---------- données communes ---------- */
  function types() {
    var pr = {}, st = {};
    D.profils.forEach(function (p) { pr[p.id] = p; }); D.structures.forEach(function (s) { st[s.id] = s; });
    return D.comptes.filter(function (c) { return D.admins.indexOf(c.id) < 0; }).map(function (c) {
      return { c: c, p: pr[c.id], s: st[c.id], type: st[c.id] ? "structure" : pr[c.id] ? "animateur" : "aucun" };
    });
  }
  function nomDe(t) { return t.s ? t.s.nom || "Structure sans nom" : t.p ? t.p.prenom || "Animateur" : (t.c.email || "").replace(/@.*/, "@…"); }
  function aTraiter() {
    var l = [];
    var dem = compte(D.demandes, function (d) { return (d.suivi || "a_traiter") === "a_traiter"; });
    var verif = compte(D.structures, function (s) { return !s.verifiee; });
    var cand = compte(D.candidatures, function (x) { return x.statut === "envoyee" && iso(x.cree_le) <= joursAvant(3); });
    if (dem) l.push([dem, dem > 1 ? "demandes d'animateurs à traiter" : "demande d'animateur à traiter", "qg"]);
    if (verif) l.push([verif, verif > 1 ? "structures à vérifier" : "structure à vérifier", "afaire"]);
    var fiches = aVerifierProfils().length;
    if (fiches) l.push([fiches, fiches > 1 ? "fiches d'animateurs à vérifier" : "fiche d'animateur à vérifier", "animateurs"]);
    if (cand) l.push([cand, cand > 1 ? "candidatures sans réponse depuis 3 jours" : "candidature sans réponse depuis 3 jours", "afaire"]);
    if (S && S.emails && S.emails.en_attente && S.emails.plus_ancien && (Date.now() - new Date(S.emails.plus_ancien)) > 12 * 3600e3) l.push([S.emails.en_attente, "e-mails d'alerte pas encore partis", "sante"]);
    if (S && S.offres_expirees_publiees) l.push([S.offres_expirees_publiees, "offres expirées encore publiées", "offres"]);
    return l;
  }
  function aVerifierProfils() { return D.profils.filter(function (p) { return p.publie && !p.verifie && D.admins.indexOf(p.id) < 0; }); }
  async function verifierProfil(p, ok) {
    var q = await E.sb.rpc("admin_verifier_profil", { pid: p.id, ok: ok });
    if (q.error) return E.message(E.erreur(q.error), true);
    p.verifie = ok; E.message(ok ? (p.prenom || "Le profil") + " est vérifié : sa fiche apparaît sur le site." : "Profil retiré du site.");
    accueil(); enteteAnimateurs(); QG(); pastillesAdmin();
  }
  // la carte « Fiches à vérifier » : chaque animateur ou directeur inscrit attend votre accord avant d'apparaître
  function fichesAVerifier(c) {
    var l = aVerifierProfils(); if (!l.length) return;
    var k = carte(c, "Fiches d'animateurs à vérifier", "elles n'apparaissent sur le site qu'après votre accord", "ap-verif");
    l.slice(0, 12).forEach(function (p) {
      var r = el("div", "ap-verif-l");
      r.appendChild(cellule((p.prenom || "Sans prénom") + (p.annee_naissance ? ", " + (new Date().getFullYear() - p.annee_naissance) + " ans" : ""),
        [p.poste_recherche, (p.ville || nomDep(p.departement)) + (p.departement ? " (" + p.departement + ")" : ""), (p.diplomes || []).map(function (x) { return lib("diplomes", x); }).join(", ")].filter(Boolean).join(" · ")));
      r.appendChild(actions([["✓ Accepter", function () { verifierProfil(p, true); }, null, "ap-fort"], ["Voir la fiche", function () { E.ouvrirFiche(E.ficheProfil(p, { cvId: p.cv_nom ? p.id : null })); }], ["Cacher", function () { A.modifier("profils", p.id, { publie: false }); }]]));
      k.appendChild(r);
    });
    if (l.length > 12) { var v = vers("animateurs"); v.className = "ap-lien-b"; v.textContent = "Les " + l.length + " fiches →"; k.appendChild(v); }
  }
  function boiteATraiter(titre) {
    var b = el("div", "ap-hero-cote"); b.appendChild(el("p", "ap-cote-t", titre || "À traiter"));
    var l = aTraiter();
    if (!l.length) { var ok = el("p", "ap-ok"); ok.appendChild(ic("coche", "ap-ic-ok")); ok.appendChild(document.createTextNode("Rien en attente, tout est à jour.")); b.appendChild(ok); }
    l.forEach(function (x) { var r = vers(x[2]); r.className = "ap-cote-ligne"; r.appendChild(el("span", null, x[1])); r.appendChild(el("b", null, String(x[0]))); r.appendChild(el("i", null, "→")); b.appendChild(r); });
    return b;
  }

  /* ---------- 1. la vue d'ensemble ---------- */
  var periode = 7, filtreMembres = "tous";
  function accueil() {
    var c = $("ad-accueil"); if (!c) return; c.textContent = "";
    var T = types(), st = D.structures, payees = st.filter(paye);
    var an = payees.reduce(function (a, s) { return a + prixAn(s); }, 0);
    var debutMois = AUJ.slice(0, 8) + "01", ceMois = compte(T, function (t) { return iso(t.c.cree_le) >= debutMois; });
    var date = auj.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
    var nAt = compte(D.demandes, function (d) { return (d.suivi || "a_traiter") === "a_traiter"; });
    hero(c, date, "Bonjour, ", nAt ? nAt + " demande" + (nAt > 1 ? "s" : "") + " à traiter" : "tout est à jour",
      fr(D.comptes.length) + " comptes (le vôtre compris) : " + compte(T, function (t) { return t.type === "animateur"; }) + " animateurs, " + st.length + " structures dont " + payees.length + " payée" + (payees.length > 1 ? "s" : "") + ", +" + ceMois + " ce mois-ci.",
      [bouton("Ouvrir le QG demandes", "qg", true, "boite"), bouton("Structures", "structures"), bouton("Ventes", "ventes")], boiteATraiter());
    // les fiches à vérifier sont dans « À accepter », avec les structures et les organismes
    // les revenus
    var g = grille(c, "ap-g4");
    kpi(g, "euro", "Revenu mensuel", euros(an / 12), payees.length + " abonnement" + (payees.length > 1 ? "s" : "") + " · " + compte(payees, function (s) { return s.fondatrice; }) + " au tarif fondateur");
    kpi(g, "courbe", "Revenu annuel", euros(an), "abonnements en cours, centres compris");
    kpi(g, "pct", "Conversion", pct(payees.length, st.length), payees.length + " payante" + (payees.length > 1 ? "s" : "") + " sur " + st.length + " structure" + (st.length > 1 ? "s" : "") + " inscrite" + (st.length > 1 ? "s" : ""));
    kpi(g, "personne", "Par abonné", payees.length ? euros(an / 12 / payees.length) : "–", "par mois");
    // le dernier relevé des visites
    var au = S && S.audience && S.audience.donnees || {}, maj = S && S.audience && S.audience.maj;
    var r = carte(c, null, null, "ap-releve");
    var rh = el("div", "ap-releve-h"); var pt = el("span", "ap-point"); rh.appendChild(pt);
    rh.appendChild(el("b", null, "Sur filrouganim.fr")); rh.appendChild(el("span", null, maj ? "au dernier relevé, " + heure(maj) + " · toutes les 6 heures" : "le détail arrive avec le prochain relevé des chiffres"));
    r.appendChild(rh);
    var trois = el("div", "ap-releve-3"); r.appendChild(trois);
    var c1 = el("div"); c1.appendChild(el("p", "ap-mini-t", "Ce qu'ils lisent")); var ol = el("ol", "ap-mini-liste");
    (au.pages_lues || []).slice(0, 6).forEach(function (x) { var li = el("li"); li.appendChild(el("b", null, fr(x[2]))); li.appendChild(el("span", null, x[1] || x[0])); ol.appendChild(li); });
    if (!ol.children.length) ol.appendChild(el("li", "ap-vide", "Pas encore de détail."));
    c1.appendChild(ol); trois.appendChild(c1);
    // à accepter : les inscriptions qui attendent votre accord pour apparaître (la provenance est déjà dans « Audience du site »)
    var c2 = el("div", "ap-accepter"); c2.appendChild(el("p", "ap-mini-t", "À accepter"));
    var att = [];
    aVerifierProfils().forEach(function (p) { att.push({ t: "Animateur", n: p.prenom || "Sans prénom", s: [p.ville || nomDep(p.departement), (p.diplomes || []).map(function (x) { return lib("diplomes", x); }).join(", ")].filter(Boolean).join(" · "), d: p.cree_le,
      ok: function () { verifierProfil(p, true); }, voir: "animateurs" }); });
    D.structures.filter(function (x) { return !x.verifiee; }).forEach(function (x) { att.push({ t: x.type === "ehpad" ? "EHPAD" : "Structure", n: x.nom || "Sans nom", s: [x.ville, x.identifiant ? "n° " + x.identifiant : "n° non donné"].filter(Boolean).join(" · "), d: x.cree_le,
      ok: async function () { await A.modifier("structures", x.id, { verifiee: true }); }, voir: "structures" }); });
    (COMPTES_ORG || []).filter(function (x) { return !x.verifie; }).forEach(function (x) { att.push({ t: "Organisme", n: x.nom || "Sans nom", s: x.email_contact || "", d: x.cree_le, ok: null, voir: "organismes" }); });
    att.sort(function (a, b) { return (b.d || "").localeCompare(a.d || ""); });
    var ol2 = el("ul", "ap-acc-liste");
    att.slice(0, 6).forEach(function (x) {
      var li = el("li"), t = el("div", "ap-acc-t"); t.appendChild(etiquette(x.t, x.t === "Animateur" ? "neutre" : x.t === "Organisme" ? "jaune" : "ok"));
      t.appendChild(el("b", null, x.n)); t.appendChild(el("small", null, [x.s, depuis(x.d)].filter(Boolean).join(" · "))); li.appendChild(t);
      var bs = el("div", "ap-acc-b");
      if (x.ok) { var b = el("button", "ap-lien-b ap-fort", "✓ Accepter"); b.type = "button"; b.addEventListener("click", async function () { b.disabled = true; await x.ok(); }); bs.appendChild(b); }
      var v = el("button", "ap-lien-b", x.ok ? "Voir" : "Relier et vérifier"); v.type = "button"; v.addEventListener("click", function () { E.montrerOnglet("v-admin", x.voir); }); bs.appendChild(v);
      li.appendChild(bs); ol2.appendChild(li);
    });
    if (!att.length) ol2.appendChild(el("li", "ap-vide", "Rien à accepter : tout le monde est vérifié."));
    c2.appendChild(ol2);
    if (att.length > 6) { var plus = el("p", "ap-petit", "+ " + (att.length - 6) + " autre" + (att.length - 6 > 1 ? "s" : "") + " dans « À vérifier et relancer »."); c2.appendChild(plus); }
    trois.appendChild(c2);
    var c3 = el("div"); c3.appendChild(el("p", "ap-mini-t", "La journée"));
    var pj = au.visiteurs_par_jour || [], vAuj = (pj.filter(function (x) { return x[0] === AUJ; })[0] || [0, 0])[1], vHier = (pj.filter(function (x) { return x[0] === joursAvant(1); })[0] || [0, 0])[1];
    var big = el("p", "ap-jour"); big.appendChild(el("b", null, fr(vAuj))); big.appendChild(document.createTextNode(" visiteurs aujourd'hui")); c3.appendChild(big);
    c3.appendChild(el("p", "ap-petit", "Hier, journée entière : " + fr(vHier) + " visiteurs. La journée n'est pas finie : c'est un repère, pas une comparaison."));
    c3.appendChild(el("p", "ap-petit", "Inscriptions : " + compte(T, function (t) { return iso(t.c.cree_le) === AUJ; }) + " aujourd'hui, " + compte(T, function (t) { return iso(t.c.cree_le) === joursAvant(1); }) + " hier."));
    trois.appendChild(c3);
    // pas de grille d'accès rapides : le menu à gauche fait déjà ce travail
    clicsParPublic(c);
    audience(c, T);
    membres(c, T);
  }
  // les clics des 30 derniers jours, par public : animateurs et directeurs, structures, familles, organismes
  async function clicsParPublic(c) {
    var k = carte(c, "Les clics des 30 jours, par public", "ce que chaque public fait sur le site", "ap-clics"); var g = el("div", "ap-clics-g"); k.appendChild(g);
    var d30 = joursAvant(29), som = function (l, f) { return l.filter(f).reduce(function (a, v) { return a + (v.n || 1); }, 0); };
    var vues = D.vues.filter(function (v) { return v.jour >= d30; });
    var r = await Promise.all([E.sb.from("stats_sejours").select("type,n").gte("jour", d30), E.sb.from("besoins_familles").select("id").gte("cree_le", d30),
      E.sb.from("candidatures_sejour").select("id").gte("cree_le", d30), E.sb.from("demandes_sejour").select("id").gte("cree_le", d30)]).catch(function () { return [{}, {}, {}, {}]; });
    var ss = (r[0] && r[0].data) || [];
    var org = 0; Object.keys(SORG || {}).forEach(function (o) { org += clicsOrg(o); });
    [["Animateurs et directeurs", [["clics « Postuler » sur les offres", som(vues, function (v) { return v.type === "clic_candidater"; })],
        ["candidatures aux offres", compte(D.candidatures, function (x) { return iso(x.cree_le) >= d30; })], ["candidatures pour encadrer un séjour", ((r[2] && r[2].data) || []).length],
        ["demandes « Décrire ce que je cherche »", compte(D.demandes, function (x) { return iso(x.cree_le) >= d30; })]]],
     ["Structures", [["vues des pages structures", som(vues, function (v) { return v.type === "page"; })], ["vues des offres", som(vues, function (v) { return v.type === "offre"; })],
        ["clics vers leur site", som(vues, function (v) { return v.type === "clic_site"; })], ["clics « e-mail »", som(vues, function (v) { return v.type === "clic_email"; })]]],
     ["Familles (Inscrire mon enfant)", [["vues des fiches", som(ss, function (v) { return v.type === "vue"; })], ["demandes de place", ((r[3] && r[3].data) || []).length],
        ["besoins décrits", ((r[1] && r[1].data) || []).length], ["partages", som(ss, function (v) { return v.type === "partage"; })], ["séjours envoyés par alerte", som(ss, function (v) { return v.type === "alerte"; })]]],
     ["Organismes de formation", [["clics vers leurs sessions et leur site", org]]]].forEach(function (b) {
      var bl = el("div", "ap-clics-b"); bl.appendChild(el("p", "ap-mini-t", b[0]));
      b[1].forEach(function (x) { var l = el("p", "ap-cote-l"); l.appendChild(el("span", null, x[0])); l.appendChild(el("b", null, fr(x[1]))); bl.appendChild(l); });
      g.appendChild(bl);
    });
  }
  function audience(c, T) {
    var k = carte(c, "Audience du site", null, "ap-audience");
    var per = el("div", "ap-periodes");
    [[7, "7 jours"], [30, "30 jours"]].forEach(function (p) {
      var b = el("button", null, p[1]); b.type = "button"; b.setAttribute("aria-pressed", periode === p[0] ? "true" : "false");
      b.addEventListener("click", function () { periode = p[0]; accueil(); }); per.appendChild(b);
    });
    k.querySelector(".ap-carte-h").appendChild(per);
    var au = S && S.audience && S.audience.donnees || {}, pj = {};
    (au.visiteurs_par_jour || []).forEach(function (x) { pj[x[0]] = x[1]; });
    var jours = [], avant = []; for (var i = periode - 1; i >= 0; i--) { jours.push(joursAvant(i)); avant.push(joursAvant(i + periode)); }
    var somme = function (l, f) { return l.reduce(function (a, j) { return a + f(j); }, 0); };
    var vis = somme(jours, function (j) { return pj[j] || 0; }), visA = somme(avant, function (j) { return pj[j] || 0; });
    var insc = compte(T, function (t) { return iso(t.c.cree_le) >= jours[0]; }), inscA = compte(T, function (t) { var d = iso(t.c.cree_le); return d >= avant[0] && d < jours[0]; });
    var cli = compte(D.structures, function (s) { return paye(s) && iso(s.cree_le) >= jours[0]; }), cliA = compte(D.structures, function (s) { var d = iso(s.cree_le); return paye(s) && d >= avant[0] && d < jours[0]; });
    var vues = function (debut, fin) { return D.vues.filter(function (v) { return v.jour >= debut && v.jour <= fin && (v.type === "page" || v.type === "offre"); }).reduce(function (a, v) { return a + v.n; }, 0); };
    var vu = vues(jours[0], AUJ), vuA = vues(avant[0], avant[avant.length - 1]);
    var g = el("div", "ap-aud-kpi"); k.appendChild(g);
    [["Visiteurs", vis, visA, (au.visiteurs_par_jour || []).length ? "" : "dès le prochain relevé"], ["Inscriptions", insc, inscA, vis ? pct(insc, vis) + " des visiteurs" : ""],
     ["Devenues clientes", cli, cliA, insc ? pct(cli, insc) + " des inscrits" : "structures payées"], ["Vues des pages structures", vu, vuA, "pages et offres des structures"]].forEach(function (x, i) {
      var e = evol(x[1], x[2]), d = el("div", i === 3 ? "ap-aud-une" : null);
      d.appendChild(el("small", null, x[0])); d.appendChild(el("b", null, fr(x[1]))); d.appendChild(el("span", e[1], e[0])); if (x[3]) d.appendChild(el("span", "ap-petit", x[3]));
      g.appendChild(d);
    });
    k.appendChild(el("p", "ap-mini-t", "Visiteurs par jour, " + periode + " jours"));
    courbe(k, [{ nom: "période d'avant", classe: "ap-l-avant", points: avant.map(function (j) { return pj[j] || 0; }) },
               { nom: "visiteurs", classe: "ap-l-vis", aire: true, points_visibles: true, points: jours.map(function (j) { return pj[j] || 0; }) },
               { nom: "inscriptions", classe: "ap-l-insc", points_visibles: true, points: jours.map(function (j) { return compte(T, function (t) { return iso(t.c.cree_le) === j; }); }) }],
      jours.map(function (j) { return new Date(j + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" }); }), 170);
    legende(k, [["Visiteurs", "ap-c-vis"], ["Inscriptions", "ap-c-insc"], [periode + " jours d'avant", "ap-c-avant"]]);
    var deux = el("div", "ap-deux"); k.appendChild(deux);
    var g1 = el("div"); g1.appendChild(el("p", "ap-mini-t", "D'où ils viennent · 30 jours"));
    var couleurs = ["#a8162a", "#d61f35", "#e76f7c", "#d6a400", "#4f6b54", "#7d6f69"];
    barresH(g1, (au.provenances || []).slice(0, 7).map(function (x, i) { return [x[0], x[1], couleurs[i % couleurs.length]]; }));
    deux.appendChild(g1);
    var g2 = el("div"); g2.appendChild(el("p", "ap-mini-t", "Ce qu'ils lisent · 30 jours"));
    var ol = el("ol", "ap-lus"), max = Math.max.apply(null, (au.pages_lues || []).map(function (x) { return x[2]; }).concat([1]));
    (au.pages_lues || []).slice(0, 7).forEach(function (x, i) {
      var li = el("li"); li.appendChild(el("span", "ap-lus-n", String(i + 1)));
      var t = el("span", "ap-lus-t"); var a = el("a", null, x[1] || x[0]); a.href = x[0]; a.target = "_blank"; a.rel = "noopener"; t.appendChild(a);
      var bar = el("i"); bar.style.width = (x[2] / max * 100) + "%"; t.appendChild(bar); li.appendChild(t); li.appendChild(el("b", null, fr(x[2]))); ol.appendChild(li);
    });
    if (!ol.children.length) ol.appendChild(el("li", "ap-vide", "Pas encore de détail : il arrive avec le prochain relevé des chiffres."));
    g2.appendChild(ol); deux.appendChild(g2);
  }
  function membres(c, T) {
    var k = carte(c, "Membres", null, "ap-membres");
    var h = k.querySelector(".ap-carte-h"); var tous = vers("comptes"); tous.className = "ap-lien"; tous.textContent = "Tous les membres →"; h.appendChild(tous);
    var F = { tous: ["Tous", function () { return true; }], animateur: ["Animateurs", function (t) { return t.type === "animateur"; }],
              structure: ["Structures", function (t) { return t.type === "structure"; }], aucun: ["Sans fiche", function (t) { return t.type === "aucun"; }] };
    var puces = el("div", "ap-puces"); k.appendChild(puces);
    Object.keys(F).forEach(function (cle) {
      var b = el("button", null, F[cle][0] + " " + compte(T, F[cle][1])); b.type = "button"; b.setAttribute("aria-pressed", filtreMembres === cle ? "true" : "false");
      b.addEventListener("click", function () { filtreMembres = cle; accueil(); }); puces.appendChild(b);
    });
    var L = T.filter(F[filtreMembres][1]);
    var corps = el("div", "ap-m-corps"); k.appendChild(corps);
    var g = el("div", "ap-m-g");
    g.appendChild(el("b", "ap-m-n", fr(L.length)));
    g.appendChild(el("p", "ap-hausse", "+" + compte(L, function (t) { return iso(t.c.cree_le) >= AUJ.slice(0, 8) + "01"; }) + " ce mois-ci · +" + compte(L, function (t) { return iso(t.c.cree_le) >= joursAvant(365); }) + " en 12 mois"));
    var segs = [["Animateurs", compte(T, function (t) { return t.type === "animateur"; }), "ap-s1"], ["Structures payantes", compte(T, function (t) { return t.s && paye(t.s); }), "ap-s2"],
                ["Structures sans abonnement", compte(T, function (t) { return t.s && !paye(t.s); }), "ap-s3"], ["Sans fiche", compte(T, function (t) { return t.type === "aucun"; }), "ap-s4"]];
    var barre = el("div", "ap-seg"), tot = T.length || 1;
    segs.forEach(function (s) { if (!s[1]) return; var i = el("i", s[2]); i.style.width = (s[1] / tot * 100) + "%"; i.title = s[0] + " : " + s[1]; barre.appendChild(i); });
    g.appendChild(barre); legende(g, segs.map(function (s) { return [s[0] + " " + s[1], s[2]]; }));
    corps.appendChild(g);
    // la croissance, mois par mois (12 mois, en cumul)
    var mois = [], noms = []; for (var i = 11; i >= 0; i--) { var d = new Date(auj.getFullYear(), auj.getMonth() - i, 1); mois.push(d.toISOString().slice(0, 7)); noms.push(d.toLocaleDateString("fr-FR", { month: "short" })); }
    var cumul = mois.map(function (m) { return compte(L, function (t) { return iso(t.c.cree_le).slice(0, 7) <= m; }); });
    var cg = el("div", "ap-m-courbe"); courbe(cg, [{ nom: "comptes en cumul", classe: "ap-l-vis", aire: true, points: cumul }], noms, 120); corps.appendChild(cg);
    k.appendChild(el("p", "ap-mini-t", "Derniers inscrits"));
    var der = el("div", "ap-derniers"); k.appendChild(der);
    L.slice().sort(function (a, b) { return (b.c.cree_le || "").localeCompare(a.c.cree_le || ""); }).slice(0, 6).forEach(function (t) {
      var b = el("button", "ap-inscrit"); b.type = "button";
      if (t.s) b.addEventListener("click", function () { location.href = "/compte/?role=structure&compte=" + encodeURIComponent(t.c.id); });
      else if (t.p) b.addEventListener("click", function () { location.href = "/compte/?role=candidat&compte=" + encodeURIComponent(t.c.id); });
      else b.dataset.ongletVers = "comptes";
      var nom = nomDe(t); b.appendChild(el("span", "ap-av", (nom[0] || "?").toUpperCase()));
      var tx = el("span"); tx.appendChild(el("b", null, nom)); tx.appendChild(el("small", null, ({ structure: "Structure", animateur: "Animateur", aucun: "Sans fiche" })[t.type] + " · " + depuis(t.c.cree_le))); b.appendChild(tx);
      der.appendChild(b);
    });
    if (!der.children.length) der.appendChild(el("p", "ap-vide", "Personne pour l'instant."));
  }

  /* ---------- 2. le QG des demandes ---------- */
  var qg = { onglet: "anim", filtre: "a_traiter", sel: null, q: "", ton: "vous" };
  var PERIODES = { "ete": "l'été", "petites-vacances": "les petites vacances", "mercredis": "les mercredis", "periscolaire": "le périscolaire", "annee": "toute l'année", "stage-pratique": "un stage pratique" };
  var POSTES = { "animateur-stagiaire": "Stage pratique BAFA", "animateur": "Animateur", "directeur": "Direction", "directeur-adjoint": "Direction adjointe", "surveillant-baignade": "Surveillant de baignade", "coordinateur": "Coordination", "autre": "Autre poste" };
  function lieuDe(d) { return d.ville ? d.ville + " (" + d.departement + ")" : nomDep(d.departement) || "Lieu non précisé"; }
  // les besoins des familles (annuaire inversé des parents), chargés à part : ils ne sont pas dans admin_donnees()
  var QF = null;
  async function chargerFamilles() {
    var r = await Promise.all([E.sb.from("besoins_familles").select("*").order("cree_le", { ascending: false }).limit(500),
                               E.sb.from("besoins_destinataires").select("besoin_id,structure_id,ouverte,statut,cree_le").limit(5000)]);
    QF = { besoins: (r[0] && r[0].data) || [], dest: (r[1] && r[1].data) || [] };
  }
  function destDe(b) { return QF ? QF.dest.filter(function (x) { return x.besoin_id === b.id; }) : []; }
  function compteurs(liste, nbDest) {
    return { a_traiter: compte(liste, function (d) { return (d.suivi || "a_traiter") === "a_traiter"; }), sans: compte(liste, function (d) { return !nbDest(d) && d.suivi !== "traitee"; }),
             en_cours: compte(liste, function (d) { return d.suivi === "en_cours"; }), traitee: compte(liste, function (d) { return d.suivi === "traitee"; }), toutes: liste.length };
  }
  function QG() {
    var c = $("ad-qg"); if (!c) return;
    if (!QF) { chargerFamilles().then(QG); }
    c.textContent = "";
    var dem = D.demandes, fam = QF ? QF.besoins : [];
    var nbA = compteurs(dem, function (d) { return (d.destinataires || []).length; }), nbF = compteurs(fam, function (b) { return destDe(b).length; });
    var nbStruct = compte(D.structures, function (s) { return !s.verifiee; }), nbCand = compte(D.candidatures, function (x) { return x.statut === "envoyee" && iso(x.cree_le) <= joursAvant(3); });
    // pas de liste à droite : les quatre boîtes juste en dessous disent déjà ce qui attend
    hero(c, "QG demandes", "Tout ce qui attend ", "votre réponse",
      "Demandes des animateurs, besoins des familles, structures à vérifier et candidatures : une boîte de réception, une fiche par demande.", [], null);
    // les quatre boîtes, en ligne
    var boites = el("div", "ap-qg-boites"); c.appendChild(boites);
    [["anim", "Demandes d'animateurs", "Postes cherchés près des structures", nbA.a_traiter, "avion"], ["fam", "Besoins des familles", "Une place pour leur enfant", QF ? nbF.a_traiter : 0, "personne"],
     ["afaire", "Structures à vérifier", "Fiches pas encore en ligne", nbStruct, "maison"], ["afaire", "Candidatures", "Sans réponse depuis 3 jours", nbCand, "offre"]].forEach(function (x, i) {
      var interne = i < 2, b = interne ? el("button") : vers(x[0]); b.type = "button"; b.className = "ap-boite" + (interne && qg.onglet === x[0] ? " on" : "");
      if (interne) b.addEventListener("click", function () { qg.onglet = x[0]; qg.sel = null; qg.filtre = "a_traiter"; QG(); });
      b.appendChild(ic(x[4])); var t = el("span"); t.appendChild(el("b", null, x[1])); t.appendChild(el("small", null, x[2])); b.appendChild(t); b.appendChild(el("i", x[3] ? "ap-pastille" : "ap-pastille ap-zero", String(x[3])));
      boites.appendChild(b);
    });
    var anim = qg.onglet !== "fam", L = anim ? dem : fam, nb = anim ? nbA : nbF;
    var tete = el("div", "ap-qg-entete"); c.appendChild(tete);
    var tt = el("div"); tt.appendChild(el("h3", null, anim ? "Demandes d'animateurs" : "Besoins des familles"));
    tt.appendChild(el("p", "ap-petit", anim ? "Chaque poste décrit sur « Décrire ce que je cherche » : à qui il est parti, et ce que vous pouvez en faire."
                                            : "Chaque besoin décrit sur « Décrire mon besoin » : les structures prévenues, et ce que vous pouvez en faire."));
    tete.appendChild(tt);
    var outils = el("div", "ap-qg-outils"); tete.appendChild(outils);
    var f = el("div", "ap-puces");
    [["a_traiter", "À traiter"], ["sans", "Sans structure"], ["en_cours", "En cours"], ["traitee", "Traitées"], ["toutes", "Toutes"]].forEach(function (x) {
      var b = el("button", null, x[1] + " " + nb[x[0]]); b.type = "button"; b.setAttribute("aria-pressed", qg.filtre === x[0] ? "true" : "false");
      b.addEventListener("click", function () { qg.filtre = x[0]; qg.sel = null; QG(); }); f.appendChild(b);
    });
    outils.appendChild(f);
    var q = el("input", "ap-recherche"); q.type = "search"; q.placeholder = "Ville, nom, e-mail…"; q.value = qg.q; outils.appendChild(q);
    var corps = el("div", "ap-qg"); c.appendChild(corps);
    var liste = el("div", "ap-qg-items"); corps.appendChild(liste);
    var detail = el("div", "ap-qg-detail"); corps.appendChild(detail);
    var TY = { accueils: "Accueil de loisirs", periscolaire: "Périscolaire", sejours: "Séjour" };
    function nbDest(d) { return anim ? (d.destinataires || []).length : destDe(d).length; }
    function filtre(d) {
      var s = d.suivi || "a_traiter";
      if (qg.filtre === "a_traiter" && s !== "a_traiter") return false;
      if (qg.filtre === "en_cours" && s !== "en_cours") return false;
      if (qg.filtre === "traitee" && s !== "traitee") return false;
      if (qg.filtre === "sans" && (nbDest(d) || s === "traitee")) return false;
      var m = qg.q.trim().toLowerCase(); if (!m) return true;
      return (anim ? [d.prenom, d.ville, d.departement, nomDep(d.departement), d.email_contact, POSTES[d.poste]]
                   : [d.parent_nom, d.ville, d.departement, nomDep(d.departement), d.email, d.telephone]).join(" ").toLowerCase().indexOf(m) >= 0;
    }
    function remplir() {
      liste.textContent = "";
      if (!anim && !QF) { liste.appendChild(el("p", "ap-vide", "Chargement…")); return; }
      var l = L.filter(filtre);
      if (!l.length) { liste.appendChild(el("p", "ap-vide", "Rien ici.")); detail.textContent = ""; detail.appendChild(el("p", "ap-vide ap-qg-rien", "Rien à afficher avec ce filtre.")); return; }
      if (!qg.sel || !l.some(function (d) { return d.id === qg.sel; })) qg.sel = l[0].id;
      l.forEach(function (d) {
        var b = el("button", "ap-qg-item" + (d.id === qg.sel ? " on" : "")); b.type = "button";
        b.appendChild(ic(anim ? "avion" : "personne"));
        var t = el("span"), n = nbDest(d);
        var titre = anim ? (POSTES[d.poste] || d.poste) + " · " + lieuDe(d) : ((d.types || []).map(function (x) { return TY[x] || x; }).join(", ") || "Besoin") + " · " + (d.ville || nomDep(d.departement) || "?");
        var hd = el("span", "ap-qg-it-h"); hd.appendChild(el("b", null, titre)); hd.appendChild(el("small", null, depuis(d.cree_le))); t.appendChild(hd);
        t.appendChild(el("small", null, anim ? ((d.periodes || []).map(function (p) { return PERIODES[p] || p; }).join(", ") || "Période non précisée") + " · " + (d.prenom || "?")
                                             : ((d.ages || []).length ? d.ages.join(", ") + " ans" : "Âge non précisé") + (d.quand ? " · " + d.quand : "") + " · " + (d.parent_nom || "?")));
        var bad = el("span", "ap-qg-badges"); bad.appendChild(etiquette(n ? n + " structure" + (n > 1 ? "s" : "") : "Sans structure", n ? "ok" : "rouge")); t.appendChild(bad);
        b.appendChild(t);
        b.addEventListener("click", function () { qg.sel = d.id; remplir(); });
        liste.appendChild(b);
      });
      var sel = l.filter(function (d) { return d.id === qg.sel; })[0];
      if (anim) ficheDemande(detail, sel); else ficheBesoin(detail, sel);
    }
    q.addEventListener("input", function () { qg.q = q.value; remplir(); });
    remplir();
  }
  async function modifierBesoin(b, champs) {
    var r = await E.sb.rpc("admin_modifier", { t: "besoins_familles", cle: String(b.id), champs: champs });
    if (r.error) { E.message(E.erreur(r.error), true); return; }
    E.message("Enregistré."); await chargerFamilles(); QG();
  }
  function texteFamille(b, tu) {
    var TYm = { accueils: "un accueil de loisirs", periscolaire: "un accueil périscolaire", sejours: "un séjour" };
    var quoi = (b.types || []).map(function (x) { return TYm[x] || x; }).join(" ou ") || "un accueil";
    var lieu = b.ville ? "à " + b.ville : "dans " + (nomDep(b.departement) || "votre secteur");
    var ages = (b.ages || []).length ? " pour " + ((b.ages.length > 1 ? "des enfants de " : "un enfant de ") + b.ages.join(", ") + " ans") : "";
    return "Bonjour,\n\nUne famille cherche " + quoi + " " + lieu + ages + (b.quand ? ", " + b.quand : "") + ".\n\n" +
      (tu ? "Si tu as de la place, crée la page de ta structure sur Fil Roug'Anim : les demandes des familles de ton secteur arrivent directement chez toi, sans commission.\n"
          : "Si vous avez de la place, créez la page de votre structure sur Fil Roug'Anim : les demandes des familles de votre secteur arrivent directement chez vous, sans commission.\n") +
      "https://filrouganim.fr/recruter/sejours/\n\n" + (tu ? "À bientôt,\n" : "Bonne journée,\n") + "Fil Roug'Anim";
  }
  function ficheBesoin(c, b) {
    c.textContent = ""; if (!b) return;
    var TY = { accueils: "Accueil de loisirs", periscolaire: "Périscolaire", sejours: "Séjour" }, ds = destDe(b), n = ds.length;
    var noms = {}; D.structures.forEach(function (st) { noms[st.id] = st; });
    var h = el("div", "ap-carte ap-qg-tete");
    var t = el("div"); t.appendChild(el("p", "ap-sur", "Besoin d'une famille · reçu " + depuis(b.cree_le)));
    t.appendChild(el("h3", null, ((b.types || []).map(function (x) { return TY[x] || x; }).join(", ") || "Besoin") + " · " + (b.ville || nomDep(b.departement) || "lieu non précisé")));
    var bad = el("p", "ap-qg-badges");
    bad.appendChild(etiquette(n ? "Transmis à " + n + " structure" + (n > 1 ? "s" : "") : "Sans structure", n ? "ok" : "rouge"));
    bad.appendChild(etiquette(({ a_traiter: "À traiter", en_cours: "En cours", traitee: "Traité" })[b.suivi || "a_traiter"]));
    t.appendChild(bad); h.appendChild(t);
    var acts = el("div", "ap-qg-actions");
    function suivi(v, texte, plein) { var bt = el("button", plein ? "ap-bouton" : "ap-lien-b", texte); bt.type = "button"; bt.addEventListener("click", function () { modifierBesoin(b, { suivi: v }); }); acts.appendChild(bt); }
    if ((b.suivi || "a_traiter") === "a_traiter") suivi("en_cours", "Je m'en occupe");
    if (b.suivi !== "traitee") suivi("traitee", "✓ Marquer traité", true); else suivi("a_traiter", "Rouvrir");
    h.appendChild(acts); c.appendChild(h);
    var g = el("div", "ap-qg-g"); c.appendChild(g);
    var gauche = el("div", "ap-col"), droite = el("div", "ap-col"); g.appendChild(gauche); g.appendChild(droite);
    var be = carte(gauche, "Le besoin"); var tb = el("dl", "ap-dl");
    var ligne = function (k, v) { if (!v) return; tb.appendChild(el("dt", null, k)); tb.appendChild(el("dd", null, v)); };
    ligne("Cherche", (b.types || []).map(function (x) { return TY[x] || x; }).join(", "));
    ligne("Âges", (b.ages || []).length ? b.ages.join(", ") + " ans" : "");
    ligne("Quand", b.quand);
    ligne("Lieu", (b.ville ? b.ville + " · " : "") + (nomDep(b.departement) || b.departement || ""));
    be.appendChild(tb);
    if (b.message) be.appendChild(el("blockquote", "ap-message", b.message));
    var fa = carte(gauche, "La famille"); fa.appendChild(el("p", "ap-nom", b.parent_nom || "Nom non donné"));
    fa.appendChild(el("p", "ap-petit", [b.email, b.telephone].filter(Boolean).join(" · ")));
    var bts0 = el("div", "ap-boutons");
    if (b.email) { var ecr = el("a", "ap-lien-b", "✉ Écrire"); ecr.href = "mailto:" + b.email + "?subject=" + encodeURIComponent("Votre demande sur Fil Roug'Anim"); bts0.appendChild(ecr); }
    if (b.telephone) { var tel = el("a", "ap-lien-b", "✆ Appeler"); tel.href = "tel:" + String(b.telephone).replace(/[^0-9+]/g, ""); bts0.appendChild(tel); }
    fa.appendChild(bts0);
    var so = carte(gauche, "Structures sollicitées");
    if (!n) so.appendChild(el("p", "ap-petit", "Aucune structure vérifiée dans son secteur pour l'instant. Transmettez-le à une structure ci-contre, ou partagez le besoin."));
    ds.forEach(function (x) {
      var st = noms[x.structure_id], p = el("p", "ap-sollicitee"); p.appendChild(el("b", null, st ? st.nom : "Structure supprimée"));
      p.appendChild(etiquette(({ nouvelle: x.ouverte ? "ouvert" : "pas encore ouvert", en_cours: "en cours", acceptee: "acceptée", refusee: "refusée" })[x.statut] || x.statut, x.statut === "acceptee" ? "ok" : x.statut === "refusee" ? "rouge" : null));
      so.appendChild(p);
    });
    var tr = carte(droite, "Transmettre à une structure de l'annuaire");
    tr.appendChild(el("p", "ap-petit", "La structure le voit dans « Demandes des familles » de son espace, avec les coordonnées de la famille."));
    var champ = el("input", "ap-recherche"); champ.type = "search"; champ.placeholder = "Nom ou ville de la structure…"; tr.appendChild(champ);
    var res = el("div", "ap-resultats"); tr.appendChild(res);
    function chercher() {
      res.textContent = "";
      var m = champ.value.trim().toLowerCase(), deja = ds.map(function (x) { return x.structure_id; });
      var l = D.structures.filter(function (x) { return deja.indexOf(x.id) < 0; })
        .filter(function (x) { return !m || [x.nom, x.ville, x.departement].join(" ").toLowerCase().indexOf(m) >= 0; })
        .sort(function (a2, b2) { return (b2.departement === b.departement) - (a2.departement === b.departement) || (b2.verifiee ? 1 : 0) - (a2.verifiee ? 1 : 0); }).slice(0, 6);
      if (!l.length) { res.appendChild(el("p", "ap-vide", D.structures.length ? "Aucune structure ne correspond." : "Aucune structure dans l'annuaire pour l'instant.")); return; }
      l.forEach(function (x) {
        var r = el("div", "ap-res"); var tx = el("span"); tx.appendChild(el("b", null, x.nom || "Sans nom")); tx.appendChild(el("small", null, (x.ville || "") + " (" + (x.departement || "?") + ")" + (x.verifiee ? " · vérifiée" : " · pas encore vérifiée"))); r.appendChild(tx);
        var bt = el("button", "ap-lien-b", "Envoyer"); bt.type = "button";
        bt.addEventListener("click", async function () {
          if (!confirm("Transmettre ce besoin à « " + x.nom + " » ?")) return;
          var rr = await E.sb.rpc("admin_transmettre_besoin", { besoin: b.id, structure: x.id });
          if (rr.error) { E.message(E.erreur(rr.error), true); return; }
          E.message("Transmis."); await chargerFamilles(); QG();
        });
        r.appendChild(bt); res.appendChild(r);
      });
    }
    champ.addEventListener("input", chercher); chercher();
    var pa = carte(droite, "Partager le besoin, sans les coordonnées");
    pa.appendChild(el("p", "ap-petit", "Pour une structure qui n'est pas encore sur le site, ou un groupe de directeurs : ni le nom, ni le téléphone, ni le message de la famille."));
    var tons = el("div", "ap-puces");
    [["vous", "Vouvoiement"], ["tu", "Tutoiement"]].forEach(function (x) { var bt = el("button", null, x[1]); bt.type = "button"; bt.setAttribute("aria-pressed", qg.ton === x[0] ? "true" : "false"); bt.addEventListener("click", function () { qg.ton = x[0]; ficheBesoin(c, b); }); tons.appendChild(bt); });
    pa.appendChild(tons);
    var ta = el("textarea", "ap-texte"); ta.rows = 8; ta.value = texteFamille(b, qg.ton === "tu"); pa.appendChild(ta);
    var bts = el("div", "ap-boutons");
    var cp = el("button", "ap-bouton", "Copier"); cp.type = "button"; cp.addEventListener("click", function () { if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(function () { cp.textContent = "Copié"; setTimeout(function () { cp.textContent = "Copier"; }, 1500); }); }); bts.appendChild(cp);
    var ml = el("a", "ap-lien-b", "E-mail"), wa = el("a", "ap-lien-b", "WhatsApp"); wa.target = "_blank"; wa.rel = "noopener";
    function liens() { ml.href = "mailto:?subject=" + encodeURIComponent("Une famille cherche une place près de chez vous") + "&body=" + encodeURIComponent(ta.value); wa.href = "https://wa.me/?text=" + encodeURIComponent(ta.value); }
    liens(); ta.addEventListener("input", liens); bts.appendChild(ml); bts.appendChild(wa); pa.appendChild(bts);
    var no = carte(droite, "Note interne");
    var tn = el("textarea", "ap-texte"); tn.rows = 3; tn.maxLength = 2000; tn.placeholder = "Ce qui a été fait, à qui vous avez écrit, à relancer le… (visible par l'administration seulement)"; tn.value = b.note_admin || ""; no.appendChild(tn);
    var en = el("button", "ap-lien-b", "Enregistrer la note"); en.type = "button"; en.addEventListener("click", function () { modifierBesoin(b, { note_admin: tn.value.trim() || null }); }); no.appendChild(en);
  }
  function texteBesoin(d, tu) {
    var lieu = d.ville ? "à " + d.ville : "dans " + (nomDep(d.departement) || "votre secteur");
    var quand = (d.periodes || []).map(function (p) { return PERIODES[p] || p; }).join(", ");
    var dispo = d.dispo_debut ? " (disponible " + (d.dispo_fin ? "du " + E.dateFr(d.dispo_debut) + " au " + E.dateFr(d.dispo_fin) : "à partir du " + E.dateFr(d.dispo_debut)) + ")" : "";
    var dip = (d.diplomes || []).length ? "\nDiplômes : " + d.diplomes.map(function (x) { return lib("diplomes", x); }).join(", ") + "." : "";
    return "Bonjour,\n\n" + "Un animateur cherche un poste " + (POSTES[d.poste] || "").toLowerCase().replace(/^stage pratique bafa$/, "de stage pratique BAFA").replace(/^animateur$/, "d'animateur").replace(/^direction/, "de direction") + " " + lieu + (quand ? ", pour " + quand : "") + dispo + "." + dip + "\n\n" +
      (tu ? "Si tu recrutes, crée la page de ta structure sur Fil Roug'Anim : les demandes des animateurs de ton secteur arrivent directement chez toi, sans commission.\n"
          : "Si vous recrutez, créez la page de votre structure sur Fil Roug'Anim : les demandes des animateurs de votre secteur arrivent directement chez vous, sans commission.\n") +
      "https://filrouganim.fr/recruter/\n\n" + (tu ? "À bientôt,\n" : "Bonne journée,\n") + "Fil Roug'Anim";
  }
  function ficheDemande(c, d) {
    c.textContent = ""; if (!d) return;
    var h = el("div", "ap-carte ap-qg-tete");
    var t = el("div"); t.appendChild(el("p", "ap-sur", "Demande d'animateur · reçue " + depuis(d.cree_le)));
    t.appendChild(el("h3", null, (POSTES[d.poste] || d.poste) + " · " + lieuDe(d)));
    var bad = el("p", "ap-qg-badges"); var n = (d.destinataires || []).length;
    bad.appendChild(etiquette(n ? "Transmise à " + n + " structure" + (n > 1 ? "s" : "") : "Sans structure", n ? "ok" : "rouge"));
    bad.appendChild(etiquette(({ a_traiter: "À traiter", en_cours: "En cours", traitee: "Traitée" })[d.suivi || "a_traiter"]));
    t.appendChild(bad); h.appendChild(t);
    var acts = el("div", "ap-qg-actions");
    function suivi(v, texte, plein) { var b = el("button", plein ? "ap-bouton" : "ap-lien-b", texte); b.type = "button"; b.addEventListener("click", function () { A.modifier("demandes", d.id, { suivi: v }); }); acts.appendChild(b); }
    if ((d.suivi || "a_traiter") !== "en_cours" && d.suivi !== "traitee") suivi("en_cours", "Je m'en occupe");
    if (d.suivi !== "traitee") suivi("traitee", "✓ Marquer traitée", true); else suivi("a_traiter", "Rouvrir");
    h.appendChild(acts); c.appendChild(h);
    var g = el("div", "ap-qg-g"); c.appendChild(g);
    var gauche = el("div", "ap-col"), droite = el("div", "ap-col"); g.appendChild(gauche); g.appendChild(droite);
    // le besoin
    var b = carte(gauche, "Le besoin"); var tb = el("dl", "ap-dl");
    var ligne = function (k, v) { if (!v) return; tb.appendChild(el("dt", null, k)); tb.appendChild(el("dd", null, v)); };
    ligne("Poste", POSTES[d.poste] || d.poste);
    ligne("Lieu", lieuDe(d));
    ligne("Zone", d.partout ? "Partout en France" : (d.zone || []).map(nomDep).join(", "));
    ligne("Quand", (d.periodes || []).map(function (p) { return PERIODES[p] || p; }).join(", "));
    ligne("Disponible", d.dispo_debut ? (d.dispo_fin ? "du " + E.dateFr(d.dispo_debut) + " au " + E.dateFr(d.dispo_fin) : "à partir du " + E.dateFr(d.dispo_debut)) : "");
    ligne("Diplômes", (d.diplomes || []).map(function (x) { return lib("diplomes", x); }).join(", "));
    ligne("Expériences", (d.experiences || []).map(function (x) { return lib("experiences", x); }).join(", "));
    ligne("Âge", d.annee_naissance ? (auj.getFullYear() - d.annee_naissance) + " ans" : "");
    b.appendChild(tb);
    if (d.message) b.appendChild(el("blockquote", "ap-message", d.message));
    // l'animateur
    var a = carte(gauche, "L'animateur"); a.appendChild(el("p", "ap-nom", d.prenom || "Prénom non donné"));
    if (d.email_contact) {
      a.appendChild(el("p", "ap-petit", d.email_contact));
      var ecr = el("a", "ap-lien-b", "✉ Écrire"); ecr.href = "mailto:" + d.email_contact + "?subject=" + encodeURIComponent("Votre demande sur Fil Roug'Anim"); a.appendChild(ecr);
    }
    // les structures sollicitées
    var s = carte(gauche, "Structures sollicitées");
    if (!n) s.appendChild(el("p", "ap-petit", "Aucune structure abonnée dans sa zone pour l'instant. Transmettez-la à une structure ci-contre, ou partagez le besoin."));
    (d.destinataires || []).forEach(function (id) {
      var st = D.structures.filter(function (x) { return x.id === id; })[0], p = el("p", "ap-sollicitee");
      p.appendChild(el("b", null, st ? st.nom : "Structure supprimée"));
      p.appendChild(etiquette((d.notifiees || []).indexOf(id) >= 0 ? "prévenue par e-mail" : "e-mail au prochain envoi", (d.notifiees || []).indexOf(id) >= 0 ? "ok" : null));
      s.appendChild(p);
    });
    // transmettre
    var tr = carte(droite, "Transmettre à une structure de l'annuaire");
    tr.appendChild(el("p", "ap-petit", "La structure la voit dans « Demandes reçues » (si elle est vérifiée) et reçoit un e-mail au prochain envoi, dans le quart d'heure."));
    var champ = el("input", "ap-recherche"); champ.type = "search"; champ.placeholder = "Nom ou ville de la structure…"; tr.appendChild(champ);
    var res = el("div", "ap-resultats"); tr.appendChild(res);
    function chercher() {
      res.textContent = "";
      var m = champ.value.trim().toLowerCase();
      var l = D.structures.filter(function (x) { return (d.destinataires || []).indexOf(x.id) < 0; })
        .filter(function (x) { return !m || [x.nom, x.ville, x.departement].join(" ").toLowerCase().indexOf(m) >= 0; })
        .sort(function (a2, b2) { return (b2.departement === d.departement) - (a2.departement === d.departement) || (b2.verifiee ? 1 : 0) - (a2.verifiee ? 1 : 0); }).slice(0, 5);
      if (!l.length) { res.appendChild(el("p", "ap-vide", D.structures.length ? "Aucune structure ne correspond." : "Aucune structure dans l'annuaire pour l'instant.")); return; }
      l.forEach(function (x) {
        var r = el("div", "ap-res"); var tx = el("span"); tx.appendChild(el("b", null, x.nom || "Sans nom")); tx.appendChild(el("small", null, (x.ville || "") + " (" + (x.departement || "?") + ")" + (x.verifiee && paye(x) ? " · en ligne" : " · pas encore en ligne"))); r.appendChild(tx);
        var bt = el("button", "ap-lien-b", "Transmettre"); bt.type = "button";
        bt.addEventListener("click", function () { if (confirm("Transmettre cette demande à « " + x.nom + " » ?")) A.modifier("demandes", d.id, { destinataires: (d.destinataires || []).concat([x.id]), suivi: "en_cours" }); });
        r.appendChild(bt); res.appendChild(r);
      });
    }
    champ.addEventListener("input", chercher); chercher();
    // partager sans les coordonnées
    var pa = carte(droite, "Partager le besoin, sans les coordonnées");
    pa.appendChild(el("p", "ap-petit", "Pour une structure qui n'est pas encore sur le site, ou un groupe d'animation : ni le prénom, ni l'e-mail, ni le message de l'animateur."));
    var tons = el("div", "ap-puces");
    [["vous", "Vouvoiement"], ["tu", "Tutoiement"]].forEach(function (x) { var bt = el("button", null, x[1]); bt.type = "button"; bt.setAttribute("aria-pressed", qg.ton === x[0] ? "true" : "false"); bt.addEventListener("click", function () { qg.ton = x[0]; ficheDemande(c, d); }); tons.appendChild(bt); });
    pa.appendChild(tons);
    var ta = el("textarea", "ap-texte"); ta.rows = 9; ta.value = texteBesoin(d, qg.ton === "tu"); pa.appendChild(ta);
    var bts = el("div", "ap-boutons");
    var cp = el("button", "ap-bouton", "Copier"); cp.type = "button"; cp.addEventListener("click", function () { if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(function () { cp.textContent = "Copié"; setTimeout(function () { cp.textContent = "Copier"; }, 1500); }); }); bts.appendChild(cp);
    var ml = el("a", "ap-lien-b", "E-mail"); ml.href = "mailto:?subject=" + encodeURIComponent("Un animateur cherche un poste près de chez vous") + "&body=" + encodeURIComponent(ta.value); bts.appendChild(ml);
    var wa = el("a", "ap-lien-b", "WhatsApp"); wa.href = "https://wa.me/?text=" + encodeURIComponent(ta.value); wa.target = "_blank"; wa.rel = "noopener"; bts.appendChild(wa);
    ta.addEventListener("input", function () { ml.href = "mailto:?subject=" + encodeURIComponent("Un animateur cherche un poste près de chez vous") + "&body=" + encodeURIComponent(ta.value); wa.href = "https://wa.me/?text=" + encodeURIComponent(ta.value); });
    pa.appendChild(bts);
    // la note interne
    var no = carte(droite, "Note interne");
    var tn = el("textarea", "ap-texte"); tn.rows = 3; tn.maxLength = 2000; tn.placeholder = "Ce qui a été fait, à qui vous avez écrit… (visible par l'administration seulement)"; tn.value = d.note_admin || ""; no.appendChild(tn);
    var en = el("button", "ap-lien-b", "Enregistrer la note"); en.type = "button"; en.addEventListener("click", function () { A.modifier("demandes", d.id, { note_admin: tn.value.trim() || null }); }); no.appendChild(en);
  }

  /* ---------- 3. l'état de santé ---------- */
  var ACTIONS = [["publier.yml", "Publication du site", "toutes les heures, de 6 h à 23 h", 3], ["relever.yml", "Relevé des sessions", "chaque nuit", 30],
                 ["chiffres.yml", "Relevé des chiffres (Google, visites)", "toutes les 6 heures", 9], ["abonnements.yml", "Paiements Stripe et e-mails des demandes", "plusieurs fois par jour (GitHub espace les passages)", 12],
                 ["alertes.yml", "Alertes du lundi aux animateurs", "chaque lundi", 24 * 8]];
  var gh = null, verifieA = null;
  async function lireGithub() {
    gh = {};
    await Promise.all(ACTIONS.map(async function (a) {
      try {
        var r = await fetch("https://api.github.com/repos/" + DEPOT + "/actions/workflows/" + a[0] + "/runs?per_page=1&exclude_pull_requests=true");
        if (!r.ok) throw new Error(r.status);
        var j = await r.json(); gh[a[0]] = (j.workflow_runs || [])[0] || null;
      } catch (e) { gh[a[0]] = { erreur: String(e.message || e) }; }
    }));
  }
  function bloc(c, icone, titre, etat, texte, lignes, lien) {
    var k = el("section", "ap-carte ap-sante-c ap-etat-" + etat[0]);
    var h = el("div", "ap-carte-h"); var t = el("h3"); t.appendChild(ic(icone, "ap-ic-mini")); t.appendChild(document.createTextNode(titre)); h.appendChild(t);
    h.appendChild(etiquette(etat[1], etat[0] === "ok" ? "ok" : etat[0] === "panne" ? "rouge" : "jaune")); k.appendChild(h);
    if (texte) k.appendChild(el("p", "ap-petit", texte));
    (lignes || []).forEach(function (l) { var p = el("p", "ap-sante-l"); p.appendChild(el("i", "ap-dot ap-dot-" + (l[2] || "ok"))); var s = el("span"); s.appendChild(el("b", null, l[0])); if (l[1]) s.appendChild(el("small", null, l[1])); p.appendChild(s); k.appendChild(p); });
    if (lien) { var a = el("a", "ap-lien", lien[0] + " ↗"); a.href = lien[1]; a.target = "_blank"; a.rel = "noopener"; k.appendChild(a); }
    c.appendChild(k); return etat[0];
  }
  function sante() {
    var c = $("ad-sante"); if (!c) return; c.textContent = "";
    var g = el("div", "ap-sante-g"), etats = [];
    // les tâches automatiques (GitHub Actions)
    var lignes = [], pire = "ok";
    ACTIONS.forEach(function (a) {
      var r = gh && gh[a[0]];
      if (!gh) { lignes.push([a[1], "lecture en cours…", "neutre"]); return; }
      if (!r || r.erreur) { lignes.push([a[1], r && r.erreur ? "GitHub ne répond pas (" + r.erreur + ")" : "jamais lancée", "neutre"]); return; }
      var h = (Date.now() - new Date(r.updated_at || r.created_at)) / 3600e3, e = "ok", txt;
      if (r.status !== "completed") { txt = "en cours, lancée " + heure(r.created_at); e = "neutre"; }
      else if (r.conclusion !== "success") { txt = "échec le " + heure(r.updated_at); e = "panne"; }
      else { txt = "réussie " + heure(r.updated_at) + " · " + a[2]; if (h > a[3]) e = "surveiller", txt = "dernière réussite " + heure(r.updated_at) + " : en retard (" + a[2] + ")"; }
      if (e === "panne") pire = "panne"; else if (e === "surveiller" && pire === "ok") pire = "surveiller";
      lignes.push([a[1], txt, e]);
    });
    etats.push(bloc(g, "horloge", "Tâches automatiques", [pire, pire === "ok" ? "OK" : pire === "panne" ? "En panne" : "À surveiller"],
      "Les relevés et la publication tournent tout seuls sur GitHub.", lignes, ["Ouvrir GitHub Actions", "https://github.com/" + DEPOT + "/actions"]));
    // les chiffres Google et les visites
    var au = S.audience, h2 = au ? (Date.now() - new Date(au.maj)) / 3600e3 : null;
    etats.push(bloc(g, "google", "Chiffres Google et visites", !au ? ["surveiller", "À surveiller"] : h2 > 13 ? ["surveiller", "À surveiller"] : ["ok", "OK"],
      au ? "Dernier relevé détaillé : " + heure(au.maj) + "." : "Pas encore de relevé détaillé : il arrive au prochain passage (toutes les 6 heures).",
      au ? [["Visiteurs jour par jour", (au.donnees.visiteurs_par_jour || []).length + " jours"], ["Pages lues", (au.donnees.pages_lues || []).length + " pages suivies"], ["Provenances", (au.donnees.provenances || []).length + " sources"]] : []));
    // les e-mails d'alerte à l'administration
    var em = S.emails || {}, retard = em.plus_ancien ? (Date.now() - new Date(em.plus_ancien)) / 3600e3 : 0;
    etats.push(bloc(g, "mail", "E-mails à l'administration", retard > 12 ? ["surveiller", "À surveiller"] : ["ok", "OK"],
      "Chaque nouvelle fiche, structure, paiement ou demande vous est envoyé par e-mail (Brevo), au passage suivant de la tâche automatique.",
      [[em.en_attente ? em.en_attente + " pas encore parti" + (em.en_attente > 1 ? "s" : "") : "Aucun en attente", em.plus_ancien ? "le plus ancien : " + heure(em.plus_ancien) : "", em.en_attente && retard > 12 ? "surveiller" : "ok"],
       ["Dernier envoi", em.dernier_envoi ? heure(em.dernier_envoi) : "aucun pour l'instant"], ["Sur 30 jours", fr(em.total_30j) + " événements"]]));
    // la base et le stockage (offre gratuite de Supabase : 500 Mo de base, 1 Go de fichiers)
    var mo = (S.base_octets || 0) / 1048576, sto = (S.stockage || []).reduce(function (a, x) { return a + (x.octets || 0); }, 0) / 1048576;
    etats.push(bloc(g, "base", "Base de données", mo > 400 ? ["surveiller", "À surveiller"] : ["ok", "OK"], "Supabase, offre gratuite : 500 Mo pour la base.",
      [["Taille de la base", mo.toFixed(1).replace(".", ",") + " Mo sur 500 Mo (" + Math.round(mo / 5) + " %)"], ["Comptes non confirmés", fr(S.comptes_non_confirmes)]], ["Ouvrir Supabase", "https://supabase.com/dashboard/project/abjimkhwbuhsfdnhweyy"]));
    etats.push(bloc(g, "photo", "Photos et CV", sto > 800 ? ["surveiller", "À surveiller"] : ["ok", "OK"], "Supabase, offre gratuite : 1 Go pour les fichiers.",
      (S.stockage || []).map(function (x) { return [x.bucket === "structures" ? "Photos et logos des structures" : x.bucket === "cv" ? "CV des animateurs" : x.bucket, fr(x.fichiers) + " fichiers · " + (x.octets / 1048576).toFixed(1).replace(".", ",") + " Mo"]; })
        .concat([["Total", sto.toFixed(1).replace(".", ",") + " Mo sur 1 024 Mo"]])));
    // les demandes, les structures, les offres
    // une demande sans structure, c'est du travail (QG demandes), pas une panne : pas d'alerte ici
    etats.push(bloc(g, "avion", "Demandes des animateurs", ["ok", "OK"], "Une demande sans structure depuis 48 heures attend votre coup de main (QG demandes).",
      [["À traiter", fr(S.demandes_a_traiter)], ["Sans structure depuis 48 h", fr(S.demandes_sans_structure_48h), S.demandes_sans_structure_48h ? "surveiller" : "ok"]]));
    etats.push(bloc(g, "maison", "Structures et abonnements", S.structures_payees_non_verifiees ? ["surveiller", "À surveiller"] : ["ok", "OK"], null,
      [["Payées, pas encore vérifiées", fr(S.structures_payees_non_verifiees), S.structures_payees_non_verifiees ? "surveiller" : "ok"], ["Abonnements à renouveler dans 30 jours", fr(S.abonnements_30j)]]));
    etats.push(bloc(g, "offre", "Offres", S.offres_expirees_publiees ? ["surveiller", "À surveiller"] : ["ok", "OK"], null,
      [["Expirées mais encore marquées publiées", fr(S.offres_expirees_publiees), S.offres_expirees_publiees ? "surveiller" : "ok"], ["En ligne", fr(compte(D.offres, function (o) { return o.publiee && o.expire_le >= AUJ; }))]]));
    // les derniers événements
    var ev = el("section", "ap-carte ap-sante-c ap-evts"); var eh = el("div", "ap-carte-h"); var et = el("h3"); et.appendChild(ic("coche", "ap-ic-mini")); et.appendChild(document.createTextNode("Derniers événements")); eh.appendChild(et); ev.appendChild(eh);
    (S.evenements || []).slice(0, 8).forEach(function (x) { var p = el("p", "ap-sante-l"); p.appendChild(el("i", "ap-dot ap-dot-" + (x.envoye ? "ok" : "neutre"))); var s = el("span"); s.appendChild(el("b", null, ({ profil: "Profil", structure: "Structure", paiement: "Paiement", demande: "Demande" })[x.type] || x.type)); s.appendChild(el("small", null, (x.resume || "").replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "(e-mail)") + " · " + heure(x.cree_le))); p.appendChild(s); ev.appendChild(p); });
    if (!(S.evenements || []).length) ev.appendChild(el("p", "ap-vide", "Aucun événement pour l'instant."));
    g.appendChild(ev);
    var nb = etats.filter(function (e) { return e !== "ok"; }).length;
    var cote = el("div", "ap-hero-cote"); cote.appendChild(el("p", "ap-mini-t", "En ce moment"));
    cote.appendChild(el("p", nb ? "ap-cote-gros ap-jaune" : "ap-cote-gros ap-vert", nb ? nb + " point" + (nb > 1 ? "s" : "") + " à surveiller" : "Tout va bien"));
    cote.appendChild(el("p", "ap-petit", etats.length + " blocs sur " + etats.length + " vérifiés · " + (verifieA ? "à " + verifieA.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : "")));
    var rev = el("button", "ap-lien-b", "↻ Revérifier"); rev.type = "button";
    rev.addEventListener("click", async function () { rev.disabled = true; await toutLire(); sante(); });
    hero(c, "État de santé", "Tout ce qui doit marcher, ", "au même endroit",
      "Publication, relevés, chiffres, e-mails, base et fichiers : chaque bloc dit ce qui se passe et quoi faire.", [rev], cote);
    c.appendChild(g);
    var p = document.querySelector('[data-pastille-admin="sante"]'); if (p) { p.hidden = !nb; p.textContent = nb; }
  }

  /* ---------- 4. les ventes ---------- */
  // nos dépenses (table admin_depenses), saisies dans la page Ventes
  var DEP = null;
  async function lireDepenses() { var r = await E.sb.from("admin_depenses").select("*").order("ordre").order("id"); DEP = (r && r.data) || []; }
  function ventes() {
    var c = $("ad-ventes"); if (!c) return;
    if (DEP === null) { DEP = []; lireDepenses().then(ventes); }
    c.textContent = "";
    var st = D.structures, payees = st.filter(paye), an = payees.reduce(function (a, s) { return a + prixAn(s); }, 0);
    var net = Math.max(0, an * 0.985 - payees.length * 0.25), fond = compte(payees, function (s) { return s.fondatrice; });
    var totalDep = DEP.reduce(function (a, d) { return a + Number(d.montant_an || 0); }, 0);
    // en haut à droite : ce que ça rapporte par an, et la part de nos dépenses couverte
    var cote = el("div", "ap-hero-cote"); cote.appendChild(el("p", "ap-mini-t", "Par an aujourd'hui"));
    cote.appendChild(el("p", "ap-cote-gros", euros(an)));
    cote.appendChild(el("p", "ap-petit", payees.length + " abonnement" + (payees.length > 1 ? "s" : "") + " · environ " + euros(net) + " net après les frais Stripe"));
    var j = el("div", "ap-jauge"); var ji = el("i"); ji.style.width = (totalDep ? Math.min(100, net / totalDep * 100) : 0) + "%"; j.appendChild(ji); cote.appendChild(j);
    cote.appendChild(el("p", "ap-petit", totalDep ? pct(Math.min(net, totalDep), totalDep) + " de nos dépenses (" + euros(totalDep, true) + " par an)" : "Ajoutez vos dépenses plus bas pour voir ce qui est couvert"));
    hero(c, "Ventes", "Ce que rapportent vos abonnements, ", "semaine après semaine",
      "Où vous en êtes par rapport à nos dépenses, à quelle étape les structures s'arrêtent, ce que donne la prospection, et à qui écrire cette semaine.", [], cote);
    // nos dépenses couvertes, palier par palier (en cumulant dans l'ordre de la liste)
    var g0 = grille(c, "ap-g2"), cumul = 0;
    var PF = 39.5, PS = 79, PC = 19.75, netDe = function (p) { return p * 0.985 - 0.25; };
    DEP.forEach(function (d, k) {
      cumul += Number(d.montant_an || 0);
      var noms = DEP.slice(0, k + 1).map(function (x) { return x.nom; }).join(" + ");
      var part = cumul ? Math.min(1, net / cumul) : 1;
      var kk = carte(g0, noms, pct(Math.min(net, cumul), cumul), "ap-dep-c");
      kk.appendChild(el("p", "ap-petit", euros(cumul) + " par an" + (d.note ? " · " + d.note : "")));
      var jj = el("div", "ap-jauge"); var ii = el("i"); ii.style.width = (part * 100) + "%"; jj.appendChild(ii); kk.appendChild(jj);
      if (part >= 1) kk.appendChild(el("p", "ap-petit ap-ok", "Couvert : les abonnements paient ce palier."));
      else {
        var manque = cumul - net; kk.appendChild(el("p", "ap-petit", "Il manque environ " + euros(manque, true) + " net par an, soit au choix :"));
        var pu = el("div", "ap-puces");
        [[Math.ceil(manque / netDe(PF)), "abonnements fondateurs à 39,50 €"], [Math.ceil(manque / netDe(PS)), "abonnements à 79 €"], [Math.ceil(manque / netDe(PC)), "centres en plus à 19,75 €"]].forEach(function (x) { pu.appendChild(el("span", "ap-etiq", x[0] + " " + x[1])); });
        kk.appendChild(pu);
      }
    });
    if (!DEP.length) { var vide = carte(g0, "Nos dépenses couvertes"); vide.appendChild(el("p", "ap-petit", "Ajoutez nos dépenses ci-dessous (nom de domaine, Supabase Pro le jour où il le faudra, Brevo payant…) : vous verrez, palier par palier, ce que les abonnements couvrent et ce qu'il manque.")); }
    c.appendChild(el("p", "ap-petit ap-note-ventes", "Net estimé : prix payé moins les frais Stripe (1,5 % + 0,25 € par paiement), avant impôts et cotisations. Prix fondateurs 39,50 € par an, sinon 79 €, chaque centre en plus moitié prix."));
    // la liste des dépenses, modifiable
    var dc = carte(c, "Nos dépenses", euros(totalDep) + " par an");
    dc.appendChild(el("p", "ap-petit", "Dans l'ordre où vous voulez les couvrir : chaque ligne devient un palier ci-dessus. Les montants sont par an (un abonnement mensuel × 12)."));
    DEP.forEach(function (d) {
      var r = el("div", "ap-res"); var tx = el("span"); tx.appendChild(el("b", null, d.nom)); tx.appendChild(el("small", null, euros(d.montant_an) + " par an" + (d.note ? " · " + d.note : ""))); r.appendChild(tx);
      r.appendChild(actions([["Modifier", function () { var m = prompt("Montant par an (€) pour « " + d.nom + " »", String(d.montant_an).replace(".", ",")); if (m == null) return; var v = parseFloat(m.replace(",", ".")); if (isNaN(v)) return; E.sb.from("admin_depenses").update({ montant_an: v }).eq("id", d.id).then(function (q) { if (q.error) return E.message(E.erreur(q.error), true); lireDepenses().then(ventes); }); }],
                             ["Supprimer", function () { if (!confirm("Supprimer « " + d.nom + " » ?")) return; E.sb.from("admin_depenses").delete().eq("id", d.id).then(function (q) { if (q.error) return E.message(E.erreur(q.error), true); lireDepenses().then(ventes); }); }, null, "ap-danger"]]));
      dc.appendChild(r);
    });
    var f = el("form", "ap-dep-form");
    var iN = el("input", "ap-recherche"); iN.placeholder = "Nom (ex. nom de domaine)"; iN.required = true; iN.maxLength = 120;
    var iM = el("input", "ap-recherche"); iM.placeholder = "€ par an"; iM.inputMode = "decimal"; iM.required = true;
    var iT = el("input", "ap-recherche"); iT.placeholder = "Note (facultatif)"; iT.maxLength = 300;
    var ok = el("button", "ap-bouton", "Ajouter"); ok.type = "submit";
    [iN, iM, iT, ok].forEach(function (x) { f.appendChild(x); });
    f.addEventListener("submit", async function (e) { e.preventDefault(); var v = parseFloat(iM.value.replace(",", ".")); if (isNaN(v)) return;
      var q = await E.sb.from("admin_depenses").insert({ nom: iN.value.trim(), montant_an: v, note: iT.value.trim() || null, ordre: DEP.length + 1 });
      if (q.error) return E.message(E.erreur(q.error), true); await lireDepenses(); ventes(); });
    dc.appendChild(f);
    var g = grille(c, "ap-g2");
    // l'entonnoir des structures : où elles s'arrêtent
    var e = carte(g, "Structures : où elles s'arrêtent");
    var avecOffre = {}; D.offres.forEach(function (o) { if (o.publiee && o.expire_le >= AUJ) avecOffre[o.structure_id] = 1; });
    var remplie = function (s) { return [s.nom, s.ville, s.presentation, s.projet, (s.photos || []).length, s.logo, (s.accueils || []).length || s.type, s.age_min != null || (s.publics || []).length, s.email_contact, s.identifiant].filter(Boolean).length >= 7; };
    var etapes = [["Fiche créée", st.length], ["Fiche bien remplie", compte(st, remplie)], ["Vérifiée, en ligne", compte(st, function (s) { return s.verifiee; })],
                  ["Avec une offre en ligne", Object.keys(avecOffre).length], ["Abonnement payé", payees.length]];
    var ul = el("ul", "ap-entonnoir");
    etapes.forEach(function (x, i) { var li = el("li"); li.appendChild(el("span", null, x[0])); var b = el("span", "ap-b-barre"), r = el("i"); r.style.width = (st.length ? Math.max(2, x[1] / st.length * 100) : 2) + "%"; b.appendChild(r); li.appendChild(b); li.appendChild(el("b", null, x[1] + (i ? " · " + pct(x[1], st.length) : ""))); ul.appendChild(li); });
    e.appendChild(ul);
    var pire = null; etapes.forEach(function (x, i) { if (i && etapes[i - 1][1]) { var perte = 1 - x[1] / etapes[i - 1][1]; if (!pire || perte > pire[1]) pire = [x[0], perte]; } });
    if (pire && pire[1] > 0) e.appendChild(el("p", "ap-petit", "Le plus gros écart : avant « " + pire[0] + " » (" + Math.round(pire[1] * 100) + " % s'arrêtent là)."));
    // la prospection : de la liste au client, par type
    var pr = carte(g, "Pros : de la prospection à la page payée");
    var TYPESP = [["organisateur", "Organisateurs et mairies"], ["structure", "Structures inscrites"], ["organisme", "Organismes de formation"]];
    TYPESP.forEach(function (tp) {
      var l = (PROS || []).filter(function (x) { return x.type === tp[0]; });
      var bloc = el("div", "ap-pros-bloc"); bloc.appendChild(el("p", "ap-mini-t", tp[1]));
      var cases = el("div", "ap-pros-cases");
      [["À contacter", compte(l, function (x) { return x.statut === "a_contacter"; })], ["Contactés", compte(l, function (x) { return x.statut !== "a_contacter"; })],
       ["Ont répondu", compte(l, function (x) { return ["repondu", "interesse", "client"].indexOf(x.statut) >= 0; })], ["Intéressés", compte(l, function (x) { return ["interesse", "client"].indexOf(x.statut) >= 0; })],
       ["Clients", compte(l, function (x) { return x.statut === "client"; })]].forEach(function (k) { var d = el("div"); d.appendChild(el("b", null, String(k[1]))); d.appendChild(el("span", null, k[0])); cases.appendChild(d); });
      bloc.appendChild(cases); pr.appendChild(bloc);
    });
    var vp = pr.appendChild(vers("prospection")); vp.textContent = "Ouvrir la prospection →"; vp.className = "ap-lien-b";
    // les inscriptions par semaine
    var T = types();
    var s = carte(c, "Inscriptions par semaine", "8 dernières semaines");
    var sem = [], noms = []; for (var i = 7; i >= 0; i--) { var d = new Date(auj); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - i * 7); sem.push(d.toISOString().slice(0, 10)); noms.push(d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })); }
    var dans = function (t, k) { var x = iso(t.c.cree_le); return x >= sem[k] && (k === 7 || x < sem[k + 1]); };
    var cols = el("div", "ap-colonnes"), mx = 1;
    var vals = sem.map(function (_, k) { var an2 = compte(T, function (t) { return dans(t, k) && t.type !== "structure"; }), st2 = compte(T, function (t) { return dans(t, k) && t.type === "structure"; }); mx = Math.max(mx, an2 + st2); return [an2, st2]; });
    vals.forEach(function (v, k) { var col = el("div", "ap-col-s"); col.appendChild(el("b", null, String(v[0] + v[1]))); var pile = el("div", "ap-pile"); var a1 = el("i", "ap-s1"); a1.style.height = (v[0] / mx * 100) + "%"; var a2 = el("i", "ap-s2"); a2.style.height = (v[1] / mx * 100) + "%"; pile.appendChild(a2); pile.appendChild(a1); col.appendChild(pile); col.appendChild(el("small", null, noms[k])); cols.appendChild(col); });
    s.appendChild(cols); legende(s, [["Animateurs, parents et comptes sans fiche", "ap-s1"], ["Structures", "ap-s2"]]);
    // un e-mail aux membres gratuits : les adresses en copie cachée, le message prêt
    var em = carte(c, "Un e-mail à vos membres gratuits");
    em.appendChild(el("p", "ap-petit", "Une seule fois, depuis votre boîte : les adresses partent en copie cachée, les réponses arrivent chez vous."));
    var SEG = [["sans", "Structures sans abonnement", st.filter(function (x) { return !paye(x) && x.email_contact; }).map(function (x) { return x.email_contact; }),
                "Votre page sur Fil Roug'Anim", "Bonjour,\n\nMerci d'avoir créé la page de votre structure sur Fil Roug'Anim. L'abonnement ajoute les demandes des animateurs et des familles de votre secteur, leurs profils complets et les offres illimitées" + (compte(st, function (y) { return y.fondatrice && paye(y); }) < 10 ? " : 39,50 € par an, à vie, pour les 10 premières structures." : " : 79 € par an.") + "\n\nVotre espace : https://filrouganim.fr/compte/\n\nBonne journée,\nFil Roug'Anim"],
               ["vide", "Comptes sans fiche", T.filter(function (t) { return t.type === "aucun" && t.c.email; }).map(function (t) { return t.c.email; }),
                "Votre espace Fil Roug'Anim", "Bonjour,\n\nVous avez créé un compte sur Fil Roug'Anim sans encore remplir votre fiche. Animateur ou directeur : décrivez ce que vous cherchez, les structures de votre secteur vous écrivent. Structure : votre page et une offre sont gratuites.\n\nVotre espace : https://filrouganim.fr/compte/\n\nBonne journée,\nFil Roug'Anim"]];
    var choix = el("div", "ap-puces"), zone = el("div"); em.appendChild(choix); em.appendChild(zone);
    function montrer(k) {
      Array.prototype.forEach.call(choix.children, function (b, n) { b.setAttribute("aria-pressed", n === k ? "true" : "false"); });
      zone.textContent = ""; var sg = SEG[k];
      var ta = el("textarea", "ap-texte"); ta.rows = 7; ta.value = sg[4]; zone.appendChild(ta);
      var bs = el("div", "ap-boutons");
      var m = el("a", "ap-bouton", "✉ Écrire aux " + sg[2].length); m.href = "mailto:?bcc=" + encodeURIComponent(sg[2].join(",")) + "&subject=" + encodeURIComponent(sg[3]) + "&body=" + encodeURIComponent(ta.value);
      ta.addEventListener("input", function () { m.href = "mailto:?bcc=" + encodeURIComponent(sg[2].join(",")) + "&subject=" + encodeURIComponent(sg[3]) + "&body=" + encodeURIComponent(ta.value); });
      var cp = el("button", "ap-lien-b", "Copier les adresses"); cp.type = "button"; cp.addEventListener("click", function () { if (navigator.clipboard) navigator.clipboard.writeText(sg[2].join(", ")).then(function () { cp.textContent = "Copiées"; }); });
      if (sg[2].length) bs.appendChild(m); bs.appendChild(cp); zone.appendChild(bs);
      if (!sg[2].length) zone.appendChild(el("p", "ap-vide", "Personne dans ce groupe pour l'instant."));
    }
    SEG.forEach(function (sg, k) { var b = el("button", null, sg[1] + " · " + sg[2].length); b.type = "button"; b.addEventListener("click", function () { montrer(k); }); choix.appendChild(b); });
    montrer(0);
    // à qui écrire, une par une
    var g2 = grille(c, "ap-g2");
    function listeRelance(titre, sous, l, objet, corps, fiche) {
      var k = carte(g2, titre, String(l.length)); k.appendChild(el("p", "ap-petit", sous));
      l.slice(0, 12).forEach(function (x) {
        var r = el("div", "ap-res"); var tx = el("span"); tx.appendChild(el("b", null, x.nom || "Sans nom")); tx.appendChild(el("small", null, x.sous)); r.appendChild(tx);
        var bs = el("span", "ap-boutons");
        if (x.email) { var m = el("a", "ap-bouton", "✉ Écrire"); m.href = "mailto:" + x.email + "?subject=" + encodeURIComponent(objet) + "&body=" + encodeURIComponent(corps(x)); bs.appendChild(m); }
        if (fiche) { var f2 = el("button", "ap-lien-b", "Fiche"); f2.type = "button"; f2.addEventListener("click", function () { fiche(x); }); bs.appendChild(f2); }
        r.appendChild(bs); k.appendChild(r);
      });
      if (!l.length) k.appendChild(el("p", "ap-vide", "Personne pour l'instant."));
    }
    listeRelance("Elles utilisent le site, en gratuit", "Page et offre gratuites, sans abonnement : le bon moment pour leur parler des demandes de leur secteur.",
      st.filter(function (x) { return !paye(x); }).map(function (x) { return { id: x.id, nom: x.nom, email: x.email_contact, sous: (x.ville || "") + (x.departement ? " (" + x.departement + ")" : "") + " · inscrite " + depuis(x.cree_le) + (x.verifiee ? " · en ligne" : " · à vérifier") }; }),
      "Votre page sur Fil Roug'Anim", function (x) { return "Bonjour,\n\nMerci d'avoir créé la page de " + (x.nom || "votre structure") + " sur Fil Roug'Anim. L'abonnement ajoute les demandes des animateurs et des familles de votre secteur, leurs profils complets et les offres illimitées.\n\nVotre espace : https://filrouganim.fr/compte/\n\nBonne journée,\nFil Roug'Anim"; },
      function (x) { location.href = "/compte/?role=structure&compte=" + encodeURIComponent(x.id); });
    listeRelance("Inscrits sans fiche", "Ils ont créé un compte sans rien remplir : un mot pour les aider à démarrer.",
      T.filter(function (t) { return t.type === "aucun"; }).sort(function (a, b) { return (b.c.cree_le || "").localeCompare(a.c.cree_le || ""); }).map(function (t) { return { nom: nomDe(t), email: t.c.email, sous: "inscrit " + depuis(t.c.cree_le) }; }),
      "Votre espace Fil Roug'Anim", function (x) { return "Bonjour,\n\nVous avez créé un compte sur Fil Roug'Anim sans encore remplir votre fiche. Il ne faut que quelques minutes : https://filrouganim.fr/compte/\n\nBonne journée,\nFil Roug'Anim"; }, null);
    listeRelance("Abonnements à renouveler", "Ils se terminent dans les 60 jours : prévenez avant la coupure.",
      st.filter(function (x) { return x.abonnement_fin && x.abonnement_fin >= AUJ && x.abonnement_fin <= new Date(auj.getTime() + 60 * 864e5).toISOString().slice(0, 10); }).map(function (x) { return { id: x.id, nom: x.nom, email: x.email_contact, fin: x.abonnement_fin, sous: "abonnement jusqu'au " + E.dateFr(x.abonnement_fin) }; }),
      "Votre abonnement Fil Roug'Anim", function (x) { return "Bonjour,\n\nL'abonnement de " + (x.nom || "votre structure") + " se termine le " + E.dateFr(x.fin) + ". Pour garder vos demandes et vos offres, pensez à le renouveler depuis votre espace.\n\nBonne journée,\nFil Roug'Anim"; },
      function (x) { location.href = "/compte/?role=structure&compte=" + encodeURIComponent(x.id); });
  }


  /* ====================================================================================
     Partie 2 : membres, annuaires (structures, animateurs, organismes), visibilité,
     provenance et prospection
     ==================================================================================== */
  var G = null, ORG = null, PROS = null, SORG = {}, CORG = [], COMPTES_ORG = [], PARTS = [];
  function slugOrg(t) { return (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
  function statsOrg(cle) { return SORG[cle] || { vue_page: 0, clic_session: 0, clic_site: 0 }; }
  function clicsOrg(cle) { var x = statsOrg(cle); return x.clic_session + x.clic_site; }
  function rapportOrg(nom, cle, email) {
    var x = statsOrg(cle);
    var corps = "Bonjour,\n\nVoici ce que vos sessions ont reçu sur Fil Roug'Anim (filrouganim.fr) ces 30 derniers jours :\n\n"
      + "- " + x.clic_session + " clics vers vos pages de sessions\n- " + x.clic_site + " clics vers votre site\n- " + x.vue_page + " vues de votre page organisme\n\n"
      + "Ces visiteurs sont des jeunes qui comparent les sessions BAFA, BAFD et PSC près de chez eux. La formule partenaire met vos sessions en avant dans vos régions et vous envoie ces chiffres chaque mois.\n\n"
      + "Le détail : https://filrouganim.fr/organismes-partenaires/\n\nBonne journée,\nRafael · Fil Roug'Anim";
    return "mailto:" + (email || "") + "?subject=" + encodeURIComponent(nom + " sur Fil Roug'Anim : vos chiffres du mois") + "&body=" + encodeURIComponent(corps);
  }   // Google (chiffres/google.json), organismes (compte/organismes.json), prospects
  function tableau(c, entetes, lignes) {
    var t = el("table", "ap-table"), th = el("thead"), tr = el("tr");
    entetes.forEach(function (h) { tr.appendChild(el("th", null, h)); }); th.appendChild(tr); t.appendChild(th);
    var tb = el("tbody"); lignes.forEach(function (l) { var r = el("tr"); l.forEach(function (x) { var td = el("td"); if (x && x.nodeType) td.appendChild(x); else td.textContent = x == null ? "" : x; r.appendChild(td); }); tb.appendChild(r); });
    t.appendChild(tb); var w = el("div", "ap-table-boite"); w.appendChild(t); c.appendChild(w);
    if (!lignes.length) w.appendChild(el("p", "ap-vide ap-table-vide", "Rien ici pour l'instant."));
  }
  function cellule(titre, sous) { var d = el("div", "ap-cel"); d.appendChild(el("b", null, titre || "–")); if (sous) d.appendChild(el("small", null, sous)); return d; }
  function actions(liste) { var d = el("div", "ap-boutons ap-boutons-fin"); liste.forEach(function (a) { if (!a) return; var b;
      if (a[2]) { b = el("a", "ap-lien-b", a[0]); b.href = a[2]; if (!/^mailto:/.test(a[2])) { b.target = "_blank"; b.rel = "noopener"; } if (a[1]) b.addEventListener("click", a[1]); }
      else { b = el("button", "ap-lien-b" + (a[3] ? " " + a[3] : ""), a[0]); b.type = "button"; b.addEventListener("click", a[1]); }
      d.appendChild(b); }); return d; }
  function ouvrirEspace(role, id) { location.href = "/compte/?role=" + role + "&compte=" + encodeURIComponent(id); }
  function chiffres(c, liste) { var g = el("div", "ap-chiffres"); liste.forEach(function (x) { var d = el("div", x[2] ? "ap-chiffre-" + x[2] : null); d.appendChild(el("b", null, x[0])); d.appendChild(el("span", null, x[1])); g.appendChild(d); }); c.appendChild(g); }
  function vues30(id) { var v = 0, k = 0; D.vues_structures && D.vues_structures.forEach(function (x) { if (x.structure_id === id && x.jour >= joursAvant(29)) { if (x.type === "page" || x.type === "offre") v += x.n; else if (x.type.indexOf("clic_") === 0) k += x.n; } }); return [v, k]; }

  /* ---------- Membres ---------- */
  var mb = { f: "tous", q: "", tri: "recent", vue: "grille" };
  function derniereAction(t) {
    var l = [];
    if (t.p && t.p.maj_le) l.push([t.p.maj_le, "a mis à jour son profil"]);
    if (t.s && t.s.maj_le) l.push([t.s.maj_le, "a mis à jour sa page"]);
    D.candidatures.forEach(function (x) { if (x.candidat_id === t.c.id) l.push([x.cree_le, "a postulé à une offre"]); });
    D.demandes.forEach(function (x) { if (x.candidat_id === t.c.id) l.push([x.cree_le, "a envoyé une demande"]); });
    D.offres.forEach(function (x) { if (x.structure_id === t.c.id) l.push([x.cree_le, "a publié une offre"]); });
    l.sort(function (a, b) { return (b[0] || "").localeCompare(a[0] || ""); });
    return l[0] ? l[0][1] + " · " + E.dateFr(iso(l[0][0])) : "Rien dans l'espace pour l'instant";
  }
  // supprimer un compte entier (compte, fiche, offres, séjours, demandes, photos, CV) : après confirmation en tapant SUPPRIMER
  async function supprimerCompte(t) {
    var nom = nomDe(t), qui = nom + (t.c.email ? " (" + t.c.email + ")" : "");
    var v = prompt("Supprimer définitivement le compte de " + qui + " ?\n\nTout part avec : sa fiche, ses offres, ses séjours, ses demandes, ses photos et son CV. C'est irréversible.\n\nPour confirmer, tapez SUPPRIMER :");
    if (v === null) return;
    if (v.trim().toUpperCase() !== "SUPPRIMER") { E.message("Rien n'est supprimé : il fallait taper SUPPRIMER.", true); return; }
    // ses fichiers d'abord (CV, photos, logo), par l'API de stockage : la base ne peut pas les effacer elle-même
    try {
      var id = t.c.id, f = await Promise.all([E.sb.storage.from("cv").list(id), E.sb.storage.from("structures").list(id, { limit: 100 }), E.sb.storage.from("sejours").list(id, { limit: 200 })]);
      var noms = function (x) { return ((x && x.data) || []).map(function (y) { return id + "/" + y.name; }); };
      if (noms(f[0]).length) await E.sb.storage.from("cv").remove(noms(f[0]));
      if (noms(f[1]).length) await E.sb.storage.from("structures").remove(noms(f[1]));
      if (noms(f[2]).length) await E.sb.storage.from("sejours").remove(noms(f[2]));
    } catch (e) { /* le compte est supprimé quand même */ }
    var r = await E.sb.rpc("admin_supprimer_compte", { uid: t.c.id });
    if (r.error) { E.message(E.erreur(r.error), true); return; }
    E.message("Le compte de " + qui + " est supprimé, avec toutes ses données.");
    if (A && A.recharger) A.recharger();
  }
  function membresPage() {
    var c = $("ad-comptes"); if (!c) return; c.textContent = "";
    var T = types(), adm = D.comptes.filter(function (x) { return D.admins.indexOf(x.id) >= 0; });
    var an = D.structures.filter(paye).reduce(function (a, s) { return a + prixAn(s); }, 0);
    hero(c, "Membres", "Tous vos membres, ", "au même endroit",
      fr(D.comptes.length) + " comptes, dont " + compte(T, function (t) { return t.type === "animateur"; }) + " animateurs et " + compte(T, function (t) { return t.type === "structure"; }) + " structures. Cliquez sur un membre pour ouvrir son espace.", []);
    var k = el("div", "ap-carte"); c.appendChild(k);
    chiffres(k, [[fr(T.length), "membres"], [fr(compte(T, function (t) { return t.type === "animateur"; })), "animateurs"], [fr(compte(T, function (t) { return t.s && paye(t.s); })), "structures payantes", "rouge"],
                 [fr(compte(T, function (t) { return t.s && !paye(t.s); })), "structures sans abonnement"], [fr(compte(T, function (t) { return t.type === "aucun"; })), "sans fiche"],
                 [fr(compte(T, function (t) { return (t.p && t.p.provenance) || (t.s && t.s.provenance); })), "provenance connue"], [euros(an / 12), "par mois", "rouge"]]);
    // la barre d'outils
    var barre = el("div", "ap-barre-outils"); c.appendChild(barre);
    var csv = el("button", "ap-lien-b", "⇩ Exporter CSV"); csv.type = "button"; barre.appendChild(csv);
    var q = el("input", "ap-recherche"); q.type = "search"; q.placeholder = "Nom ou e-mail…"; q.value = mb.q; barre.appendChild(q);
    var F = { tous: ["Tous", function () { return true; }], animateur: ["Animateurs", function (t) { return t.type === "animateur"; }], payante: ["Structures payantes", function (t) { return t.s && paye(t.s); }],
              gratuite: ["Structures sans abonnement", function (t) { return t.s && !paye(t.s); }], aucun: ["Sans fiche", function (t) { return t.type === "aucun"; }], inactif: ["Jamais revenus", function (t) { return !t.c.derniere || iso(t.c.derniere) === iso(t.c.cree_le); }] };
    var puces = el("div", "ap-puces"); barre.appendChild(puces);
    Object.keys(F).forEach(function (cle) { var b = el("button", null, F[cle][0] + " " + compte(T, F[cle][1])); b.type = "button"; b.setAttribute("aria-pressed", mb.f === cle ? "true" : "false"); b.addEventListener("click", function () { mb.f = cle; membresPage(); }); puces.appendChild(b); });
    var tri = el("select", "ap-select"); [["recent", "Inscription la plus récente"], ["ancien", "Inscription la plus ancienne"], ["visite", "Dernière visite"], ["nom", "Nom"]].forEach(function (x) { var o = el("option", null, x[1]); o.value = x[0]; if (mb.tri === x[0]) o.selected = true; tri.appendChild(o); });
    tri.addEventListener("change", function () { mb.tri = tri.value; membresPage(); }); barre.appendChild(tri);
    var vue = el("div", "ap-periodes"); [["grille", "▦"], ["liste", "☰"]].forEach(function (x) { var b = el("button", null, x[1]); b.type = "button"; b.title = x[0] === "grille" ? "En cartes" : "En liste"; b.setAttribute("aria-pressed", mb.vue === x[0] ? "true" : "false"); b.addEventListener("click", function () { mb.vue = x[0]; membresPage(); }); vue.appendChild(b); }); barre.appendChild(vue);
    var zone = el("div", mb.vue === "grille" ? "ap-cartes-m" : "ap-liste-m"); c.appendChild(zone);
    function liste() {
      var m = mb.q.trim().toLowerCase();
      var L = T.filter(F[mb.f][1]).filter(function (t) { return !m || (nomDe(t) + " " + (t.c.email || "")).toLowerCase().indexOf(m) >= 0; });
      L.sort(function (a, b) {
        if (mb.tri === "ancien") return (a.c.cree_le || "").localeCompare(b.c.cree_le || "");
        if (mb.tri === "visite") return (b.c.derniere || "").localeCompare(a.c.derniere || "");
        if (mb.tri === "nom") return nomDe(a).localeCompare(nomDe(b));
        return (b.c.cree_le || "").localeCompare(a.c.cree_le || "");
      });
      return L;
    }
    function remplir() {
      zone.textContent = "";
      var L = liste();
      L.slice(0, 120).forEach(function (t) {
        var k2 = el("article", "ap-membre"), nom = nomDe(t);
        var h = el("div", "ap-membre-h"); h.appendChild(el("span", "ap-av", nom.split(/\s+/).map(function (x) { return x[0]; }).join("").slice(0, 2).toUpperCase()));
        var tx = el("div", "ap-membre-t"); tx.appendChild(el("b", null, nom)); tx.appendChild(el("small", null, t.c.email || "")); h.appendChild(tx);
        h.appendChild(etiquette(t.type === "structure" ? (paye(t.s) ? (t.s.fondatrice ? "Fondatrice" : "Abonnée") : "Structure") : t.type === "animateur" ? "Animateur" : "Sans fiche", t.s && paye(t.s) ? "ok" : t.type === "aucun" ? "jaune" : null));
        k2.appendChild(h);
        var info = el("div", "ap-membre-i");
        var bloc2 = function (titre, valeur, pastille) { var d = el("div"); d.appendChild(el("small", null, titre)); if (pastille) d.appendChild(etiquette(valeur, pastille)); else d.appendChild(el("b", null, valeur)); info.appendChild(d); };
        bloc2("Inscrit", E.dateFr(iso(t.c.cree_le)));
        var dv = t.c.derniere && iso(t.c.derniere) !== iso(t.c.cree_le) ? depuis(t.c.derniere) : "Jamais revenu";
        bloc2("Dernière visite", dv.charAt(0).toUpperCase() + dv.slice(1), dv === "aujourd'hui" ? "ok" : dv === "Jamais revenu" ? "jaune" : "neutre");
        var da = el("div", "ap-membre-a"); da.appendChild(el("small", null, "Dernière action")); da.appendChild(el("span", null, derniereAction(t))); info.appendChild(da);
        k2.appendChild(info);
        var tags = el("p", "ap-membre-tags");
        if (t.p) (t.p.diplomes || []).slice(0, 3).forEach(function (x) { tags.appendChild(etiquette(lib("diplomes", x))); });
        if (t.s) { (t.s.accueils || []).slice(0, 2).forEach(function (x) { tags.appendChild(etiquette(lib("accueils_st", x))); }); if (t.s.ville) tags.appendChild(etiquette(t.s.ville)); }
        if (t.p && t.p.departement) tags.appendChild(etiquette(nomDep(t.p.departement)));
        var prov = (t.p && t.p.provenance) || (t.s && t.s.provenance);
        if (prov) tags.appendChild(etiquette("via " + canal(prov), "rose"));
        if (tags.children.length) k2.appendChild(tags);
        k2.appendChild(actions([t.s ? ["Espace", function () { ouvrirEspace("structure", t.c.id); }] : t.p ? ["Espace", function () { ouvrirEspace("candidat", t.c.id); }] : null,
          t.c.email ? ["✉ Écrire", null, "mailto:" + t.c.email] : null, t.p ? ["Fiche", function () { E.ouvrirFiche(E.ficheProfil(t.p, { cvId: t.p.cv_nom ? t.p.id : null })); }] : null,
          D.admins.indexOf(t.c.id) < 0 ? ["Supprimer le compte", function () { supprimerCompte(t); }, null, "ap-danger"] : null]));
        zone.appendChild(k2);
      });
      if (!L.length) zone.appendChild(el("p", "ap-vide", "Personne ici."));
    }
    q.addEventListener("input", function () { mb.q = q.value; remplir(); });
    csv.addEventListener("click", function () {
      var lignes = [["nom", "email", "type", "inscrit", "derniere_visite", "departement", "abonnement_fin", "provenance"]].concat(liste().map(function (t) {
        return [nomDe(t), t.c.email || "", t.type, iso(t.c.cree_le), iso(t.c.derniere), (t.p && t.p.departement) || (t.s && t.s.departement) || "", (t.s && t.s.abonnement_fin) || "", (t.p && t.p.provenance) || (t.s && t.s.provenance) || ""];
      }));
      var txt = lignes.map(function (l) { return l.map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(";"); }).join("\n");
      var a = el("a"); a.href = URL.createObjectURL(new Blob(["﻿" + txt], { type: "text/csv;charset=utf-8" })); a.download = "membres-filrouganim-" + AUJ + ".csv"; document.body.appendChild(a); a.click(); a.remove();
    });
    remplir();
  }

  /* ---------- en-têtes des annuaires : structures et animateurs ---------- */
  function enteteStructures() {
    var c = $("ad-structures"); if (!c) return;
    var w = el("div", "ap-entete-annuaire"), st = D.structures;
    var enLigne = st.filter(function (s) { return s.verifiee; }), aVerif = st.filter(function (s) { return !s.verifiee; }), abonnees = enLigne.filter(paye);
    enLigne.sort(function (a, b) { return paye(b) - paye(a); });
    hero(w, "Annuaire des structures", "Les structures ", "de l'annuaire",
      "Une structure remplit sa fiche, vous la vérifiez, elle est en ligne gratuitement (sa page et une offre). L'abonnement ajoute les demandes, les profils et les offres illimitées. Ici : celles à vérifier, celles en ligne, et les abonnées.", []);
    chiffres(w, [[String(aVerif.length), "à vérifier", aVerif.length ? "rouge" : null], [String(enLigne.length), "en ligne"], [String(abonnees.length), "abonnées"],
                 [compte(st, function (s) { return s.fondatrice && paye(s); }) + "/10", "fondatrices"], [String(compte(enLigne, function (s) { return !s.page_publique; })), "pages cachées"]]);
    var s2 = el("p", "ap-titre-s"); s2.appendChild(el("i", "ap-dot ap-dot-surveiller")); s2.appendChild(document.createTextNode("À vérifier · " + aVerif.length)); w.appendChild(s2);
    w.appendChild(el("p", "ap-petit", "Vérifiez le SIRET, le RNA ou la déclaration d'accueil, puis mettez en ligne : la page et l'offre paraissent à la publication suivante. Une fiche vide ou douteuse : écrivez à la structure avant."));
    tableau(w, ["Structure", "Ville", "Identifiant", "Inscrite", ""], aVerif.map(function (s) {
      return [cellule(s.nom || "Sans nom", s.email_contact), cellule(s.ville, s.departement), cellule(s.identifiant || "non donné", s.site || ""), cellule(depuis(s.cree_le), paye(s) ? "abonnée jusqu'au " + E.dateFr(s.abonnement_fin) : "formule gratuite"),
        actions([["✓ Vérifier", function () { A.modifier("structures", s.id, { verifiee: true }); }, null, "ap-fort"], ["Espace", function () { ouvrirEspace("structure", s.id); }],
                 s.email_contact ? ["✉ Écrire", null, "mailto:" + s.email_contact + "?subject=" + encodeURIComponent("Votre page sur Fil Roug'Anim")] : null,
                 s.email_contact ? ["Il manque une information", async function () {
                   var motif = prompt("Qu'est-ce qui manque ou bloque ? (la phrase part telle quelle à " + s.email_contact + ")", "le numéro SIRET ne correspond pas à la structure indiquée");
                   if (!motif) return;
                   var r = await E.sb.rpc("admin_info_manquante", { sid: s.id, motif: motif });
                   if (r.error) return E.message(E.erreur(r.error), true);
                   E.message("C'est envoyé à " + s.email_contact + ".");
                 }] : null,
                 ["Supprimer", function () { A.supprimer("structures", s.id, s.nom); }, null, "ap-danger"]])];
    }));
    var s1 = el("p", "ap-titre-s"); s1.appendChild(el("i", "ap-dot")); s1.appendChild(document.createTextNode("En ligne dans l'annuaire · " + enLigne.length + " dont " + abonnees.length + " abonnée" + (abonnees.length > 1 ? "s" : ""))); w.appendChild(s1);
    tableau(w, ["Structure", "Ville", "Accueils · âges", "Stats 30 jours", ""], enLigne.map(function (s) {
      var v = vues30(s.id);
      return [cellule((s.fondatrice ? "★ " : "") + s.nom, s.email_contact), cellule(s.ville, s.departement ? nomDep(s.departement) : ""),
        cellule((s.accueils || []).map(function (x) { return lib("accueils_st", x); }).join(", ") || lib("types", s.type), s.age_min != null ? s.age_min + " à " + s.age_max + " ans" : ""),
        cellule("👁 " + v[0] + " · ↗ " + v[1], paye(s) ? "abonnée jusqu'au " + E.dateFr(s.abonnement_fin) : "formule gratuite"),
        actions([["Espace", function () { ouvrirEspace("structure", s.id); }], s.slug && s.page_publique ? ["Page", null, "/trouver-un-poste/structures/" + s.slug + "/"] : null,
                 [s.page_publique ? "Masquer" : "Afficher", function () { A.modifier("structures", s.id, { page_publique: !s.page_publique }); }]])];
    }));
    w.appendChild(el("p", "ap-titre-s", "Toutes les fiches, pour les modifier"));
    // une seule fois : à chaque mise à jour (fiche acceptée, cachée…), l'ancien en-tête est remplacé, pas doublé
    Array.prototype.forEach.call(c.querySelectorAll(":scope > ." + w.className.split(" ")[0]), function (x) { x.remove(); });
    c.insertBefore(w, c.firstChild);
  }
  function enteteAnimateurs() {
    var c = $("ad-animateurs"); if (!c) return;
    var w = el("div", "ap-entete-annuaire"), P = D.profils.filter(function (p) { return D.admins.indexOf(p.id) < 0; });
    var post = {}; D.candidatures.forEach(function (x) { post[x.candidat_id] = (post[x.candidat_id] || 0) + 1; });
    var dem = {}; D.demandes.forEach(function (x) { if (x.candidat_id) dem[x.candidat_id] = (dem[x.candidat_id] || 0) + 1; });
    hero(w, "Annuaire des animateurs", "Les animateurs ", "de l'annuaire",
      "Inscription libre et gratuite. Un profil n'apparaît sur le site qu'après votre vérification (« ✓ Vérifier ») : relisez le prénom, la présentation et les diplômes.", []);
    chiffres(w, [[String(P.length), "profils"], [String(compte(P, function (p) { return p.publie && !p.verifie; })), "à vérifier", "rouge"], [String(compte(P, function (p) { return p.publie && p.verifie; })), "visibles"], [String(compte(P, function (p) { return p.cv_nom; })), "avec CV"],
                 [String(Object.keys(post).length), "ont postulé"], [String(Object.keys(dem).length), "ont envoyé une demande"], [String(compte(P, function (p) { return p.annee_naissance && auj.getFullYear() - p.annee_naissance < 18; })), "mineurs"]]);
    var s1 = el("p", "ap-titre-s"); s1.appendChild(el("i", "ap-dot")); s1.appendChild(document.createTextNode("Les derniers profils · " + Math.min(P.length, 25) + " sur " + P.length)); w.appendChild(s1);
    tableau(w, ["Animateur", "Lieu", "Diplômes", "Activité", ""], P.slice().sort(function (a, b) { return ((a.publie && !a.verifie) ? 0 : 1) - ((b.publie && !b.verifie) ? 0 : 1) || (b.maj_le || "").localeCompare(a.maj_le || ""); }).slice(0, 25).map(function (p) {
      return [cellule(p.prenom + (p.annee_naissance ? ", " + (auj.getFullYear() - p.annee_naissance) + " ans" : ""), p.email_contact), cellule(p.ville || nomDep(p.departement), p.departement),
        cellule((p.diplomes || []).map(function (x) { return lib("diplomes", x); }).join(", ") || "–", p.poste_recherche || ""),
        cellule((post[p.id] || 0) + " candidature" + ((post[p.id] || 0) > 1 ? "s" : "") + " · " + (dem[p.id] || 0) + " demande" + ((dem[p.id] || 0) > 1 ? "s" : ""), (p.publie ? "visible" : "caché") + " · maj " + depuis(p.maj_le)),
        actions([[p.verifie ? "Retirer du site" : "✓ Accepter", function () { verifierProfil(p, !p.verifie); }, null, p.verifie ? "" : "ap-fort"],
          ["Espace", function () { ouvrirEspace("candidat", p.id); }], ["Fiche", function () { E.ouvrirFiche(E.ficheProfil(p, { cvId: p.cv_nom ? p.id : null })); }], [p.publie ? "Cacher" : "Afficher", function () { A.modifier("profils", p.id, { publie: !p.publie }); }]])];
    }));
    w.appendChild(el("p", "ap-titre-s", "Tous les profils, pour les modifier"));
    // une seule fois : à chaque mise à jour (fiche acceptée, cachée…), l'ancien en-tête est remplacé, pas doublé
    Array.prototype.forEach.call(c.querySelectorAll(":scope > ." + w.className.split(" ")[0]), function (x) { x.remove(); });
    c.insertBefore(w, c.firstChild);
  }

  /* ---------- Organismes de formation (les futurs clients) ---------- */
  var STATUTS_P = { a_contacter: ["À contacter", null], contacte: ["Contacté", "jaune"], repondu: ["A répondu", "rose"], interesse: ["Intéressé", "ok"], client: ["Client", "ok"], pas_interesse: ["Pas intéressé", "neutre"] };
  function prospect(cle) { return (PROS || []).filter(function (x) { return x.cle === cle; })[0] || null; }
  async function enregistrerProspect(x) {
    // seulement les colonnes de la table (les fiches affichées portent aussi des infos calculées)
    var p = { cle: x.cle, type: x.type, nom: x.nom || null, email: x.email || null, ville: x.ville || null, statut: x.statut || "a_contacter", etapes: x.etapes || [], note: x.note || null };
    p.maj = new Date().toISOString();
    var r = await E.sb.from("admin_prospects").upsert(p);
    if (r && r.error) { E.message(E.erreur(r.error), true); return; }
    var i = (PROS || []).findIndex(function (x) { return x.cle === p.cle; }); if (i >= 0) PROS[i] = p; else (PROS = PROS || []).push(p);
    E.message("Enregistré."); organismes(); prospection();
  }
  function selectStatut(p) {
    var s2 = el("select", "ap-select"); Object.keys(STATUTS_P).forEach(function (k) { var o = el("option", null, STATUTS_P[k][0]); o.value = k; if ((p.statut || "a_contacter") === k) o.selected = true; s2.appendChild(o); });
    s2.addEventListener("change", function () { enregistrerProspect(Object.assign({}, p, { statut: s2.value })); }); return s2;
  }
  function organismes() {
    var c = $("ad-organismes"); if (!c) return; c.textContent = "";
    var o = ORG || { suivis: [], autres: [] };
    var sessions = o.suivis.reduce(function (a, x) { return a + x.n; }, 0);
    var clients = compte(PROS || [], function (p) { return p.type === "organisme" && p.statut === "client"; });
    hero(c, "Organismes de formation", "Les organismes, ", "vos futurs clients",
      "Les organismes du BAFA, du BAFD, du BSB et du PSC dont le site compare les sessions. Le projet : une formule payante pour eux (mise en avant, page soignée, statistiques). Suivez ici qui vous avez contacté.", [bouton("Prospection", "prospection", true, "avion")]);
    var totalClics = Object.keys(SORG).reduce(function (a, k) { return a + clicsOrg(k); }, 0);
    chiffres(c, [[fr(totalClics), "clics envoyés · 30 j", "rouge"], [String(CORG.length), "demandes reçues"], [String(o.suivis.length), "organismes suivis"], [fr(sessions), "sessions comparées"], [String(o.autres.length), "autres repérés"],
                 [String(compte(PROS || [], function (p) { return p.type === "organisme" && p.statut !== "a_contacter"; })), "contactés"], [String(clients), "clients", "rouge"]]);
    // les comptes organismes : les relier à un organisme du site, les vérifier, suivre leurs départements
    var s9 = el("p", "ap-titre-s"); s9.appendChild(el("i", "ap-dot")); s9.appendChild(document.createTextNode("Comptes organismes · " + COMPTES_ORG.length)); c.appendChild(s9);
    c.appendChild(el("p", "ap-petit", "Reliez chaque compte à son organisme du site (ses sessions), puis vérifiez-le : sa fiche, ses statistiques et ses départements s'activent. Il paie au clic (clics protégés : une personne par jour, sans robots, pics écartés), facturé chaque début de mois par le relevé ; un pic écarté apparaît dans le QG."));
    var opts = (o.suivis || []).map(function (x) { return [x.id, x.nom]; });
    tableau(c, ["Organisme", "Relié à", "Départements", "État", ""], COMPTES_ORG.map(function (x) {
      var sel = el("select", "ap-select"); var vide = el("option", null, "— choisir —"); vide.value = ""; sel.appendChild(vide);
      opts.forEach(function (op) { var e = el("option", null, op[1]); e.value = op[0]; if (x.organisme_id === op[0]) e.selected = true; sel.appendChild(e); });
      var ps = PARTS.filter(function (p) { return p.compte === x.id && p.statut !== "annule"; });
      var dz = el("div", "ap-cel"); ps.forEach(function (p) { var l = el("small", null, p.departement + " · " + String(p.prix_clic || 1).replace(".", ",") + " €/clic, plafond " + p.prix + " € · " + p.statut + (p.fin ? " → " + E.dateFr(p.fin) : ""));
        if (p.statut === "facture" || p.statut === "reserve") { var bA = el("button", "ap-lien-b", "Activer"); bA.type = "button"; bA.title = "Activer un an sans attendre la vérification"; bA.addEventListener("click", async function () { var q = await E.sb.rpc("admin_partenariat", { pid: p.id, st: "actif" }); if (q.error) return E.message(E.erreur(q.error), true); E.message("Activé pour un an."); await toutLire(); organismes(); }); l.appendChild(bA); }
        dz.appendChild(l); });
      if (!ps.length) dz.appendChild(el("small", null, "aucun"));
      return [cellule(x.nom, [x.email_contact, x.telephone].filter(Boolean).join(" · ")), sel, dz, etiquette(x.verifie ? "vérifié" : "à vérifier", x.verifie ? "ok" : "jaune"),
        actions([[x.verifie ? "Retirer" : "✓ Vérifier", async function () { var q = await E.sb.rpc("admin_organisme", { cid: x.id, oid: sel.value, ok: !x.verifie }); if (q.error) return E.message(E.erreur(q.error), true); E.message(x.verifie ? "Vérification retirée." : "Compte vérifié."); await toutLire(); organismes(); }, null, x.verifie ? "" : "ap-fort"],
                 ["Espace", function () { ouvrirEspace("organisme", x.id); }]])];
    }));
    if (CORG.length) {
      var s0 = el("p", "ap-titre-s"); s0.appendChild(el("i", "ap-dot")); s0.appendChild(document.createTextNode("Demandes reçues par la page « Organismes partenaires » · " + CORG.length)); c.appendChild(s0);
      tableau(c, ["Organisme", "Contact", "Message", "Reçue", ""], CORG.map(function (x) {
        var cle = SORG[x.organisme.toLowerCase()] ? x.organisme.toLowerCase() : "x-" + slugOrg(x.organisme);
        var connu = (o.suivis || []).filter(function (y) { return slugOrg(y.nom) === slugOrg(x.organisme); })[0];
        if (connu) cle = connu.id;
        return [cellule(x.organisme), cellule(x.nom || "–", [x.email, x.telephone].filter(Boolean).join(" · ")), cellule((x.message || "–").slice(0, 140)), cellule(depuis(x.cree_le)),
          actions([["✉ Envoyer ses chiffres", null, rapportOrg(x.organisme, cle, x.email)]])];
      }));
    }
    var s1 = el("p", "ap-titre-s"); s1.appendChild(el("i", "ap-dot")); s1.appendChild(document.createTextNode("Organismes avec leur page sur le site · " + o.suivis.length + " · triés par clics reçus")); c.appendChild(s1);
    c.appendChild(el("p", "ap-petit", "Les clics comptent depuis la mise en place du compteur. « Ses chiffres » prépare un e-mail avec ses vues et ses clics des 30 derniers jours : votre meilleur argument pour la formule partenaire."));
    var tri = o.suivis.slice().sort(function (a, b) { return clicsOrg(b.id) - clicsOrg(a.id) || b.n - a.n; });
    tableau(c, ["Organisme", "Sessions", "30 jours", "Prix dès", "Prospection", ""], tri.map(function (x) {
      var cle = "org:" + x.id, p = prospect(cle) || { cle: cle, type: "organisme", nom: x.nom, statut: "a_contacter", etapes: [] }, st = statsOrg(x.id);
      return [cellule(x.nom, (x.habilitation ? "habilitation " + x.habilitation : "")), cellule(fr(x.n), x.villes + " villes · " + x.diplomes.join(", ")),
        cellule(fr(st.clic_session + st.clic_site) + " clics", fr(st.vue_page) + " vues de sa page"), cellule(x.prix_min ? x.prix_min + " €" : "–"),
        selectStatut(p), actions([["✉ Ses chiffres", null, rapportOrg(x.nom, x.id, p.email)], x.page ? ["Sa page", null, x.page] : null, x.site ? ["Son site", null, x.site] : null])];
    }));
    var s2 = el("p", "ap-titre-s"); s2.appendChild(el("i", "ap-dot ap-dot-neutre")); s2.appendChild(document.createTextNode("Autres organismes repérés dans les sessions · " + o.autres.length)); c.appendChild(s2);
    c.appendChild(el("p", "ap-petit", "Ils ont des sessions sur le site sans page à eux : des clients possibles aussi."));
    tableau(c, ["Organisme", "Sessions", "30 jours", "Prospection", ""], o.autres.slice(0, 60).map(function (x) {
      var cle = "org-autre:" + x.nom.toLowerCase().replace(/[^a-z0-9]+/g, "-"), p = prospect(cle) || { cle: cle, type: "organisme", nom: x.nom, statut: "a_contacter", etapes: [] }, k = ("x-" + slugOrg(x.nom)).slice(0, 80);
      return [cellule(x.nom), cellule(fr(x.n)), cellule(fr(clicsOrg(k)) + " clics"), selectStatut(p), actions([["✉ Ses chiffres", null, rapportOrg(x.nom, k, p.email)]])];
    }));
  }

  /* ---------- Visibilité (Google, page par page) ---------- */
  var IA = [["ChatGPT", /chatgpt|openai/i], ["Perplexity", /perplexity/i], ["Gemini", /gemini|bard/i], ["Copilot", /copilot|bing\.com\/chat/i], ["Claude", /claude/i], ["Mistral", /mistral|lechat/i]];
  function visibilite() {
    var c = $("ad-visibilite"); if (!c) return; c.textContent = "";
    var g = G || {}, P = g.pages || [];
    var cote = el("div", "ap-hero-cote"); cote.appendChild(el("p", "ap-mini-t", "Clics depuis Google · 28 j"));
    cote.appendChild(el("p", "ap-cote-gros", fr(g.clics_28j))); cote.appendChild(el("p", "ap-petit", fr(g.impressions_28j) + " affichages" + (g.gsc_du ? " du " + E.dateFr(g.gsc_du) + " au " + E.dateFr(g.gsc_au) : "")));
    cote.appendChild(el("p", "ap-mini-t", "Visiteurs du site · 30 j")); cote.appendChild(el("p", "ap-cote-gros", fr(g.visiteurs_30j)));
    hero(c, "Visibilité", "Où l'on vous trouve, ", "recherche par recherche",
      "Ce que Google montre de chaque page, sa place, et les pages qui sont à deux doigts de la première page : c'est là qu'un peu de travail rapporte le plus.", [], cote);
    var g4 = grille(c, "ap-g4");
    var prem = P.filter(function (x) { return x[4] && x[4] <= 10; });
    kpi(g4, "google", "Clics depuis Google", fr(g.clics_28j), g.clics_evolution != null ? (g.clics_evolution > 0 ? "+" : "") + g.clics_evolution + " % vs 28 j d'avant" : "premier mois mesuré");
    kpi(g4, "loupe", "Pages en première page", fr(prem.length), "sur " + fr(P.length) + " pages vues dans Google");
    kpi(g4, "coche", "Recherches en première page", fr(g.recherches_premiere_page), "sur " + fr(g.recherches_total) + " recherches");
    kpi(g4, "personne", "Visiteurs du site", fr(g.visiteurs_30j), g.visiteurs_evolution != null ? (g.visiteurs_evolution > 0 ? "+" : "") + g.visiteurs_evolution + " % vs 30 j d'avant" : "sur 30 jours");
    // Google jour par jour
    var k = carte(c, "Google, sur 28 jours", "clics et affichages par jour");
    var pj = (g.par_jour || []).slice(-28);
    if (pj.length > 1) {
      courbe(k, [{ nom: "affichages", classe: "ap-l-avant", points: pj.map(function (x) { return x[1]; }) }], pj.map(function (x) { return new Date(x[0] + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" }); }), 130);
      courbe(k, [{ nom: "clics", classe: "ap-l-vis", aire: true, points_visibles: true, points: pj.map(function (x) { return x[2]; }) }], pj.map(function (x) { return new Date(x[0] + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" }); }), 110);
      legende(k, [["Affichages (en haut)", "ap-c-avant"], ["Clics (en bas)", "ap-c-vis"]]);
    } else k.appendChild(el("p", "ap-vide", "Le détail jour par jour arrive avec le prochain relevé des chiffres."));
    // où sont nos pages
    var tr = [["1 à 3", function (p) { return p <= 3; }, "ap-s2"], ["4 à 10", function (p) { return p > 3 && p <= 10; }, "ap-s1"], ["11 à 20", function (p) { return p > 10 && p <= 20; }, "ap-s3"], ["21 à 50", function (p) { return p > 20 && p <= 50; }, "ap-s4"], ["Au-delà", function (p) { return p > 50; }, "ap-s5"]];
    var avecPlace = P.filter(function (x) { return x[4]; });
    var seg = el("div", "ap-seg ap-seg-gros"); tr.forEach(function (t) { var n = compte(avecPlace, function (x) { return t[1](x[4]); }); if (!n) return; var i = el("i", t[2]); i.style.width = (n / (avecPlace.length || 1) * 100) + "%"; i.title = t[0] + " : " + n; seg.appendChild(i); });
    var kp = carte(c, "Où sont nos pages dans Google", "place moyenne sur 28 jours");
    kp.appendChild(seg); legende(kp, tr.map(function (t) { return [t[0] + " : " + compte(avecPlace, function (x) { return t[1](x[4]); }), t[2]]; }));
    kp.appendChild(el("p", "ap-petit", pct(prem.length, avecPlace.length) + " des pages vues dans Google sont en première page."));
    // formation par formation
    var fams = [["bafa", "BAFA"], ["bafd", "BAFD"], ["bsb", "BSB"], ["psc", "PSC"], ["ecoles", "Écoles pros"], ["conseils", "Guides et blog"]];
    tableau(kp, ["Formation", "Pages vues", "En 1re page", "Affichages", "Clics"], fams.map(function (f) {
      var l = P.filter(function (x) { return x[5] === f[0]; });
      return [f[1], fr(l.length), fr(compte(l, function (x) { return x[4] && x[4] <= 10; })), fr(l.reduce(function (a, x) { return a + x[2]; }, 0)), fr(l.reduce(function (a, x) { return a + x[3]; }, 0))];
    }));
    // en tête, et à un pas de la première page
    var deux = grille(c, "ap-g2");
    function listePages(titre, sous, l, ton) {
      var k3 = carte(deux, titre); k3.appendChild(el("p", "ap-petit", sous)); var ol = el("ol", "ap-pages-g");
      l.slice(0, 12).forEach(function (x) { var li = el("li"); li.appendChild(el("span", "ap-place " + ton, String(x[4]).replace(".", ","))); var t = el("span", "ap-lus-t"); var a = el("a", null, x[1]); a.href = x[0]; a.target = "_blank"; a.rel = "noopener"; t.appendChild(a); t.appendChild(el("small", null, x[0])); li.appendChild(t); li.appendChild(el("b", null, fr(x[2]) + " aff." + (x[3] ? " · " + x[3] + " clic" + (x[3] > 1 ? "s" : "") : ""))); ol.appendChild(li); });
      if (!l.length) ol.appendChild(el("li", "ap-vide", "Aucune pour l'instant."));
      k3.appendChild(ol);
    }
    listePages("Nos pages en tête", "Places 1 à 3 : les plus vues d'abord.", P.filter(function (x) { return x[4] && x[4] <= 3; }).sort(function (a, b) { return b[2] - a[2]; }), "ap-place-top");
    listePages("À un pas de la première page", "Places 11 à 20, les plus vues d'abord : un lien depuis une autre page ou un texte plus complet peut les faire passer en page 1.", P.filter(function (x) { return x[4] > 10 && x[4] <= 20; }).sort(function (a, b) { return b[2] - a[2]; }), "ap-place-pas");
    // les recherches
    var kr = carte(c, "Recherches en première page", fr((g.recherches || []).length) + " suivies");
    tableau(kr, ["Recherche dans Google", "Place", "Affichages", "Clics"], (g.recherches || []).slice(0, 30).map(function (r) { return [r.recherche, String(r.place).replace(".", ","), fr(r.impressions), fr(r.clics)]; }));
    // les IA
    var ki = carte(c, "Les visiteurs envoyés par une IA", "30 jours");
    var prov = (S && S.audience && S.audience.donnees && S.audience.donnees.provenances) || [];
    var gi = el("div", "ap-ia"); IA.forEach(function (x) { var n = prov.filter(function (p) { return x[1].test(p[0]); }).reduce(function (a, p) { return a + p[1]; }, 0); var d = el("div", n ? "on" : null); d.appendChild(el("small", null, x[0])); d.appendChild(el("b", null, fr(n))); gi.appendChild(d); });
    ki.appendChild(gi); ki.appendChild(el("p", "ap-petit", "Quand ChatGPT, Perplexity ou Gemini citent une page du site et qu'on clique dessus. Encore rare, mais ça monte vite."));
  }

  /* ---------- Provenance (d'où viennent les visiteurs et les inscrits) ---------- */
  function canal(s) {
    s = (s || "").toLowerCase();
    if (!s || /^direct|^\(direct\)|accès direct/.test(s)) return "Accès direct";
    if (/^lien:/.test(s)) return "Liens suivis";
    if (/chatgpt|openai|perplexity|gemini|copilot|claude|mistral/.test(s)) return "IA";
    if (/google|bing|qwant|duckduckgo|ecosia|yahoo|search|lilo/.test(s)) return "Moteurs de recherche";
    if (/facebook|fb\.|messenger/.test(s)) return "Facebook";
    if (/instagram/.test(s)) return "Instagram";
    if (/tiktok|linkedin|t\.co|twitter|x\.com|youtube|snapchat|pinterest|whatsapp/.test(s)) return "Autres réseaux";
    if (/mail|outlook|gmail|brevo|sendinblue|laposte|orange\.fr|free\.fr|yahoo/.test(s)) return "E-mails";
    return "Autres sites";
  }
  var CANAUX = ["Moteurs de recherche", "Facebook", "Instagram", "Autres réseaux", "IA", "Liens suivis", "E-mails", "Autres sites", "Accès direct"];
  function provenance() {
    var c = $("ad-provenance"); if (!c) return; c.textContent = "";
    var au = (S && S.audience && S.audience.donnees) || {}, prov = au.provenances || [];
    var T = types(), insc = T.filter(function (t) { return (t.p && t.p.provenance) || (t.s && t.s.provenance); });
    var cote = el("div", "ap-hero-cote"); cote.appendChild(el("p", "ap-mini-t", "Inscriptions · 30 jours"));
    var i30 = compte(T, function (t) { return iso(t.c.cree_le) >= joursAvant(29); }); cote.appendChild(el("p", "ap-cote-gros", String(i30)));
    var parCanal = {}; insc.forEach(function (t) { var k2 = canal((t.p && t.p.provenance) || (t.s && t.s.provenance)); parCanal[k2] = (parCanal[k2] || 0) + 1; });
    var premier = Object.keys(parCanal).sort(function (a, b) { return parCanal[b] - parCanal[a]; })[0];
    cote.appendChild(el("p", "ap-petit", premier ? "Premier canal des inscrits : " + premier : "Le canal des inscrits est noté depuis cette mise à jour."));
    hero(c, "Provenance", "D'où viennent ", "vos visiteurs et vos inscrits",
      "Google, les réseaux, les e-mails, les IA, vos liens : jugé sur les inscriptions et les structures clientes, pas seulement sur les clics.", [], cote);
    // par canal
    var k = carte(c, "Par canal", "visiteurs (30 jours), inscriptions et clientes de chaque canal");
    var g = el("div", "ap-canaux"); k.appendChild(g);
    CANAUX.forEach(function (nom) {
      var vis = prov.filter(function (p) { return canal(p[0]) === nom; }).reduce(function (a, p) { return a + p[1]; }, 0);
      var ins = compte(insc, function (t) { return canal((t.p && t.p.provenance) || (t.s && t.s.provenance)) === nom; });
      var cli = compte(insc, function (t) { return t.s && paye(t.s) && canal(t.s.provenance) === nom; });
      var d = el("div", "ap-canal"); var h = el("p", "ap-canal-n"); h.appendChild(el("i", "ap-dot")); h.appendChild(document.createTextNode(nom)); d.appendChild(h);
      var tr = el("div", "ap-canal-3"); [[vis, "visiteurs"], [ins, ins > 1 ? "inscriptions" : "inscription"], [cli, cli > 1 ? "clientes" : "cliente"]].forEach(function (x) { var e = el("div"); e.appendChild(el("b", null, fr(x[0]))); e.appendChild(el("small", null, x[1])); tr.appendChild(e); });
      d.appendChild(tr);
      var noms = prov.filter(function (p) { return canal(p[0]) === nom; }).slice(0, 3).map(function (p) { return p[0] + " " + p[1]; }).join(" · ");
      if (noms) d.appendChild(el("p", "ap-petit", noms));
      g.appendChild(d);
    });
    k.appendChild(el("p", "ap-petit", "Le canal d'une inscription est celui du premier passage de la personne sur le site, noté depuis cette mise à jour : les comptes plus anciens n'en ont pas."));
    // les liens suivis (campagnes)
    var deux = grille(c, "ap-g2");
    var kc = carte(deux, "Vos liens suivis", "30 jours");
    barresH(kc, (au.campagnes || []).map(function (x) { return [x[0], x[1]]; }));
    kc.appendChild(el("p", "ap-petit", "Pour suivre un lien partagé sur Facebook, Instagram ou par e-mail, ajoutez-lui ?utm_source=facebook&utm_campaign=nom-du-post. Exemple :"));
    var ex = el("code", "ap-code", "https://filrouganim.fr/trouver-un-poste/?utm_source=instagram&utm_campaign=stage-ete"); kc.appendChild(ex);
    // les dernières inscriptions et leur canal
    var kd = carte(deux, "Les dernières inscriptions et leur canal");
    var ol = el("ol", "ap-mini-liste ap-insc");
    insc.sort(function (a, b) { return (b.c.cree_le || "").localeCompare(a.c.cree_le || ""); }).slice(0, 10).forEach(function (t) {
      var pv = (t.p && t.p.provenance) || (t.s && t.s.provenance), li = el("li");
      li.appendChild(etiquette(canal(pv), "rose")); var tx = el("span"); tx.appendChild(el("b", null, nomDe(t))); tx.appendChild(el("small", null, " · " + pv.split(" · ")[0] + " · arrivée sur " + (pv.split(" · ")[1] || "/") + " · " + depuis(t.c.cree_le))); li.appendChild(tx); ol.appendChild(li);
    });
    if (!ol.children.length) ol.appendChild(el("li", "ap-vide", "Les prochaines inscriptions s'afficheront ici avec leur canal."));
    kd.appendChild(ol);
  }

  /* ---------- Prospection ---------- */
  var pr = { onglet: "organisme", q: "" };
  var MODELES = {
    organisme: [["Premier contact", "Vos sessions BAFA sur Fil Roug'Anim",
      "Bonjour,\n\nJe suis Rafael, de Fil Roug'Anim (filrouganim.fr), le comparateur des sessions BAFA, BAFD et PSC. Vos sessions y sont déjà, avec un lien vers votre site : {sessions} sessions en ce moment.\n\nLe site reçoit chaque mois des milliers de jeunes qui cherchent leur formation près de chez eux. Je prépare une formule pour les organismes : votre page mise en avant, vos sessions en tête dans votre région, et vos statistiques (vues, clics vers votre site).\n\nEst-ce que ça vous intéresserait d'en parler 10 minutes ?\n\nBonne journée,\nRafael · Fil Roug'Anim"],
      ["Relance (7 jours)", "Re : vos sessions BAFA sur Fil Roug'Anim",
      "Bonjour,\n\nJe me permets de revenir vers vous au sujet de vos sessions sur Fil Roug'Anim. Voici votre page : {page}\n\nUn retour, même court, m'aiderait beaucoup à construire la formule organismes.\n\nBonne journée,\nRafael"],
      ["Dernière relance (14 jours)", "Dernière question",
      "Bonjour,\n\nDernier message de ma part : souhaitez-vous que je vous tienne au courant de la formule organismes quand elle sera prête ? Un simple oui ou non me suffit.\n\nMerci et bonne journée,\nRafael"]],
    structure: [["Premier contact", "Votre page sur Fil Roug'Anim",
      "Bonjour,\n\nMerci d'avoir créé la page de {nom} sur Fil Roug'Anim. Elle est en ligne gratuitement, avec une offre à la fois.\n\nSi vous recrutez pour les vacances, l'abonnement vous envoie directement les demandes des animateurs de votre secteur (ils décrivent le poste qu'ils cherchent), vous ouvre leurs profils complets et rend vos offres illimitées : 39,50 € par an au tarif fondateur, à vie, sans commission.\n\nUne question ? Répondez simplement à ce message.\n\nBonne journée,\nRafael · Fil Roug'Anim"],
      ["Relance (7 jours)", "Des animateurs cherchent dans votre secteur",
      "Bonjour,\n\nDes animateurs de votre secteur décrivent chaque semaine le poste qu'ils cherchent sur Fil Roug'Anim. Avec l'abonnement, leurs demandes arrivent directement chez {nom}.\n\nJe peux vous montrer comment ça marche en 5 minutes si vous voulez.\n\nBonne journée,\nRafael"],
      ["Dernière relance (14 jours)", "On garde votre place de fondateur ?",
      "Bonjour,\n\nIl reste quelques places au tarif fondateur (39,50 € par an, à vie). Voulez-vous que je vous en garde une ? Votre page reste gratuite dans tous les cas.\n\nBonne journée,\nRafael"]],
    organisateur: [["Premier contact", "Vos séjours sur Fil Roug'Anim, gratuitement",
      "Bonjour,\n\nJe suis Rafael, de Fil Roug'Anim (filrouganim.fr). Le site ouvre « Inscrire mon enfant » : les familles cherchent une colo ou un accueil de loisirs par âge, période et envies, et demandent une place en ligne.\n\nVous pouvez y publier vos séjours gratuitement, avec photos, dates, places et aides acceptées (Pass Colo, VACAF). Vos 2 premières demandes de familles sont complètes sans rien payer.\n\nComment ça marche : https://filrouganim.fr/recruter/sejours/\nUne fiche d'exemple : https://filrouganim.fr/enfants/exemple/\n\nVoulez-vous que je vous aide à publier le premier ?\n\nBonne journée,\nRafael · Fil Roug'Anim"],
      ["Relance (7 jours)", "Re : vos séjours sur Fil Roug'Anim",
      "Bonjour,\n\nJe reviens vers vous : publier un séjour prend une dizaine de minutes, et « Dupliquer » sert pour les suivants. Les familles qui cherchent dans votre secteur le trouvent ensuite par âge et par période, et Google aussi.\n\nPour commencer : https://filrouganim.fr/compte/?inscription=1&role=structure\n\nBonne journée,\nRafael"],
      ["Dernière relance (14 jours)", "Dernière question",
      "Bonjour,\n\nDernier message de ma part : préférez-vous que je publie votre premier séjour pour vous, à partir de votre brochure ou de votre site ? Il suffit de me répondre avec le lien.\n\nBonne journée,\nRafael"]],
    mairie: [["Premier contact", "Les accueils de loisirs de votre ville, visibles par les familles",
      "Bonjour,\n\nJe suis Rafael, de Fil Roug'Anim (filrouganim.fr), le site de l'animation : formations BAFA, offres d'emploi pour les animateurs, et maintenant « Inscrire mon enfant » pour les familles.\n\nLes parents y cherchent un accueil de loisirs pour les vacances ou les mercredis, et une colo pour l'été, par âge et par période. Le service enfance de votre ville peut y présenter gratuitement ses accueils de loisirs (horaires, tarifs au quotient, inscriptions) et ses séjours : chaque ville a sa page « Accueils de loisirs à … », lisible par Google.\n\nLes familles vous demandent une place en ligne ; l'inscription reste chez vous, sans commission. Vous pouvez aussi y publier vos offres pour recruter vos animateurs et vos stagiaires BAFA.\n\nComment ça marche : https://filrouganim.fr/recruter/sejours/\n\nPuis-je vous aider à mettre en ligne votre premier accueil ? Il me suffit de votre brochure de l'été.\n\nBien cordialement,\nRafael · Fil Roug'Anim"],
      ["Relance (7 jours)", "Re : vos accueils de loisirs sur Fil Roug'Anim",
      "Bonjour,\n\nJe me permets de revenir vers vous. Pour préparer les inscriptions de l'été et des mercredis, Fil Roug'Anim peut présenter gratuitement vos accueils de loisirs et vos séjours aux familles de la ville.\n\nSi c'est plus simple, envoyez-moi votre brochure (le PDF suffit) : je prépare la fiche, vous la relisez et la validez avant toute mise en ligne.\n\nBien cordialement,\nRafael · Fil Roug'Anim"],
      ["Dernière relance (14 jours)", "Dernière question",
      "Bonjour,\n\nDernier message de ma part : à qui puis-je m'adresser, dans vos services, pour les accueils de loisirs et les séjours de vacances ? Je transmettrai directement.\n\nBien cordialement,\nRafael · Fil Roug'Anim"]],
    contact: [["Premier contact", "Fil Roug'Anim : vos recrutements d'animateurs",
      "Bonjour,\n\nJe suis Rafael, de Fil Roug'Anim (filrouganim.fr) : les animateurs et les stagiaires BAFA de votre secteur y décrivent le poste qu'ils cherchent, et leur demande arrive chez les structures les plus proches.\n\nCréer la page de {nom} prend 6 minutes et c'est gratuit (la page et une offre) : https://filrouganim.fr/recruter/\n\nBonne journée,\nRafael · Fil Roug'Anim"],
      ["Relance (7 jours)", "Re : vos recrutements d'animateurs", "Bonjour,\n\nJe reviens vers vous : avez-vous pu jeter un œil ? Je peux créer la page avec vous au téléphone si c'est plus simple.\n\nBonne journée,\nRafael"],
      ["Dernière relance (14 jours)", "Dernière question", "Bonjour,\n\nDernier message : est-ce que vos recrutements de l'été sont déjà bouclés ? Un oui ou un non me suffit.\n\nMerci,\nRafael"]]
  };
  function contactsDe(type) {
    if (type === "organisme") return ((ORG && ORG.suivis) || []).map(function (x) { var p = prospect("org:" + x.id); return Object.assign({ cle: "org:" + x.id, type: "organisme", nom: x.nom, statut: "a_contacter", etapes: [], infos: x.n + " sessions · " + x.villes + " villes", sessions: x.n, page: "https://filrouganim.fr" + (x.page || "/se-former/sessions/organismes/"), site: x.site }, p || {}); })
      .concat(((ORG && ORG.autres) || []).slice(0, 40).map(function (x) { var cle = "org-autre:" + x.nom.toLowerCase().replace(/[^a-z0-9]+/g, "-"), p = prospect(cle); return Object.assign({ cle: cle, type: "organisme", nom: x.nom, statut: "a_contacter", etapes: [], infos: x.n + " sessions (sans page)", sessions: x.n, page: "https://filrouganim.fr/se-former/sessions/" }, p || {}); }));
    if (type === "structure") return D.structures.filter(function (s) { return !paye(s); }).map(function (s) { var cle = "st:" + s.id, p = prospect(cle); return Object.assign({ cle: cle, type: "structure", nom: s.nom || "Sans nom", email: s.email_contact, ville: s.ville, statut: "a_contacter", etapes: [], infos: (s.ville || "") + " · inscrite " + depuis(s.cree_le) }, p || {}); });
    if (type === "organisateur") return D.structures.filter(function (s) { return s.type === "sejours" || (s.accueils || []).indexOf("sejours") >= 0; }).map(function (s) { var cle = "orga:" + s.id, p = prospect(cle); return Object.assign({ cle: cle, type: "organisateur", nom: s.nom || "Sans nom", email: s.email_contact, ville: s.ville, statut: "a_contacter", etapes: [], infos: (s.ville || "") + " · inscrite, organise des séjours" }, p || {}); })
      .concat((PROS || []).filter(function (p) { return p.type === "organisateur"; }).map(function (p) { return Object.assign({ infos: [p.ville, p.note].filter(Boolean).join(" · ") }, p); }));
    return (PROS || []).filter(function (p) { return p.type === "contact"; }).map(function (p) { return Object.assign({ infos: p.ville || "" }, p); });
  }
  function aRelancer(p) { var e = p.etapes || []; return p.statut === "contacte" && e.length && e.length < 3 && (Date.now() - new Date(e[e.length - 1].date)) > 7 * 864e5; }
  function prospection() {
    var c = $("ad-prospection"); if (!c) return; c.textContent = "";
    var tous = contactsDe("organisme").concat(contactsDe("structure"), contactsDe("contact"), contactsDe("organisateur"));
    var cote = el("div", "ap-hero-cote"); cote.appendChild(el("p", "ap-mini-t", "À relancer"));
    cote.appendChild(el("p", "ap-cote-gros", String(compte(tous, aRelancer))));
    [["Contactés", compte(tous, function (p) { return p.statut !== "a_contacter"; })], ["Ont répondu", compte(tous, function (p) { return ["repondu", "interesse", "client"].indexOf(p.statut) >= 0; })], ["Clients", compte(tous, function (p) { return p.statut === "client"; })]].forEach(function (x) {
      var r = el("p", "ap-cote-l"); r.appendChild(el("span", null, x[0])); r.appendChild(el("b", null, String(x[1]))); cote.appendChild(r); });
    hero(c, "Prospection", "Trouvez vos clients, ", "écrivez-leur au bon moment",
      "Les organismes de formation, les structures qui n'ont pas payé, et les contacts que vous ajoutez. Trois messages prêts par type (premier contact, relance à 7 jours, dernière relance) : un clic ouvre votre messagerie, et l'étape est notée.", [], cote);
    var on = el("div", "ap-puces ap-onglets-p"); c.appendChild(on);
    [["organisme", "Organismes de formation"], ["structure", "Structures sans abonnement"], ["organisateur", "Organisateurs de séjours"], ["contact", "Contacts ajoutés"]].forEach(function (x) {
      var b = el("button", null, x[1] + " " + contactsDe(x[0]).length); b.type = "button"; b.setAttribute("aria-pressed", pr.onglet === x[0] ? "true" : "false"); b.addEventListener("click", function () { pr.onglet = x[0]; prospection(); }); on.appendChild(b); });
    var g = el("div", "ap-pros"); c.appendChild(g);
    // à gauche : la séquence de messages
    var seq = carte(g, "La séquence", "3 messages");
    MODELES[pr.onglet].forEach(function (m, i) { var d = el("div", "ap-etape-m"); d.appendChild(el("span", "ap-pastille ap-zero", String(i + 1))); var t = el("div"); t.appendChild(el("b", null, m[0])); t.appendChild(el("small", null, m[1])); d.appendChild(t); seq.appendChild(d); });
    if (pr.onglet === "organisateur") seq.appendChild(el("p", "ap-petit", "Les mairies reçoivent leur propre séquence, centrée sur leurs accueils de loisirs : « " + MODELES.mairie.map(function (m) { return m[1]; }).join(" », « ") + " »."));
    seq.appendChild(el("p", "ap-petit", "{nom}, {sessions} et {page} se remplacent tout seuls. Vous pouvez retoucher le message dans votre messagerie avant de l'envoyer."));
    // à droite : les contacts
    var droite = el("div", "ap-col"); g.appendChild(droite);
    if (pr.onglet === "contact" || pr.onglet === "organisateur") {
      var ajout = carte(droite, "Ajouter un contact", "une structure repérée, un accueil de loisirs, une mairie…");
      var f = el("form", "ap-form"); [["nom", "Nom de la structure"], ["email", "E-mail"], ["ville", "Ville"]].forEach(function (x) { var i = el("input", "ap-recherche"); i.name = x[0]; i.placeholder = x[1]; if (x[0] === "email") i.type = "email"; f.appendChild(i); });
      var bt = el("button", "ap-bouton", "Ajouter"); bt.type = "submit"; f.appendChild(bt);
      f.addEventListener("submit", function (e) { e.preventDefault(); if (!f.nom.value.trim()) return; enregistrerProspect({ cle: pr.onglet + ":" + Date.now(), type: pr.onglet, nom: f.nom.value.trim(), email: f.email.value.trim() || null, ville: f.ville.value.trim() || null, statut: "a_contacter", etapes: [] }); });
      ajout.appendChild(f);
    }
    var lc = carte(droite, pr.onglet === "organisateur" ? "Organisateurs de séjours" : pr.onglet === "organisme" ? "Organismes de formation" : pr.onglet === "structure" ? "Structures sans abonnement" : "Vos contacts");
    var q = el("input", "ap-recherche"); q.type = "search"; q.placeholder = "Chercher…"; q.value = pr.q; lc.appendChild(q);
    var zone = el("div", "ap-pros-l"); lc.appendChild(zone);
    function remplir() {
      zone.textContent = "";
      var m = pr.q.trim().toLowerCase();
      var l = contactsDe(pr.onglet).filter(function (p) { return !m || (p.nom + " " + (p.email || "") + " " + (p.ville || "")).toLowerCase().indexOf(m) >= 0; });
      l.sort(function (a, b) { return aRelancer(b) - aRelancer(a) || (a.statut === "a_contacter") - (b.statut === "a_contacter"); });
      l.slice(0, 80).forEach(function (p) {
        var r = el("div", "ap-pro"); var t = el("div", "ap-pro-t"); t.appendChild(el("b", null, p.nom));
        var e = p.etapes || [];
        t.appendChild(el("small", null, [p.infos, p.email, e.length ? "étape " + e.length + " le " + E.dateFr(iso(e[e.length - 1].date)) : "jamais contacté"].filter(Boolean).join(" · ")));
        if (aRelancer(p)) t.appendChild(etiquette("à relancer", "jaune"));
        r.appendChild(t);
        r.appendChild(selectStatut(p));
        var mail = el("input", "ap-recherche ap-mail"); mail.type = "email"; mail.placeholder = "E-mail"; mail.value = p.email || "";
        mail.addEventListener("change", function () { enregistrerProspect(Object.assign({}, p, { email: mail.value.trim() || null })); });
        r.appendChild(mail);
        var n = Math.min(e.length, 2), mod = (pr.onglet === "organisateur" && /^orga:mairie-/.test(p.cle) ? MODELES.mairie : MODELES[pr.onglet])[n];
        var corps = mod[2].replace(/\{nom\}/g, p.nom).replace(/\{sessions\}/g, p.sessions || "").replace(/\{page\}/g, p.page || "https://filrouganim.fr");
        var ecrire = el("a", "ap-bouton", "✉ " + mod[0]); ecrire.href = "mailto:" + (p.email || "") + "?subject=" + encodeURIComponent(mod[1]) + "&body=" + encodeURIComponent(corps);
        ecrire.addEventListener("click", function () {
          var propre = { cle: p.cle, type: p.type, nom: p.nom, email: p.email || null, ville: p.ville || null, note: p.note || null, statut: p.statut === "a_contacter" ? "contacte" : p.statut, etapes: e.concat([{ n: n + 1, date: new Date().toISOString() }]) };
          setTimeout(function () { enregistrerProspect(propre); }, 300);
        });
        var cp = el("button", "ap-lien-b", "Copier"); cp.type = "button"; cp.addEventListener("click", function () { if (navigator.clipboard) navigator.clipboard.writeText(corps).then(function () { cp.textContent = "Copié"; }); });
        var bs = el("div", "ap-boutons"); bs.appendChild(ecrire); bs.appendChild(cp); if (p.site) { var si = el("a", "ap-lien-b", "Site"); si.href = p.site; si.target = "_blank"; si.rel = "noopener"; bs.appendChild(si); }
        r.appendChild(bs);
        zone.appendChild(r);
      });
      if (!l.length) zone.appendChild(el("p", "ap-vide", pr.onglet === "contact" ? "Ajoutez votre premier contact ci-dessus." : "Personne ici."));
    }
    q.addEventListener("input", function () { pr.q = q.value; remplir(); });
    remplir();
  }

  /* ---------- Indexation (Google page par page) ---------- */
  var IDX = null, PLAN = null, CONT = null, POSTS = null, PUB = null, ACT = null;
  var ix = { f: "a_soumettre", q: "", rub: "" };
  var COUV = [[/submitted and indexed/i, "Indexée"], [/indexed, not submitted/i, "Indexée (hors plan du site)"], [/discovered/i, "Découverte, pas encore explorée"],
              [/crawled/i, "Explorée, pas encore indexée"], [/unknown/i, "Inconnue de Google"], [/duplicate|canonical/i, "Doublon d'une autre page"],
              [/noindex/i, "Exclue (noindex)"], [/redirect/i, "Redirection"], [/not found|404/i, "Introuvable (404)"], [/soft 404/i, "Page jugée vide"], [/blocked/i, "Bloquée"]];
  function couv(x) { if (!x) return "Pas encore vérifiée"; for (var i = 0; i < COUV.length; i++) if (COUV[i][0].test(x)) return COUV[i][1]; return x; }
  function indexee(r) { return !!(r && r.couverture && /indexed|indexée/i.test(r.couverture) && !/not indexed|currently|non indexée/i.test(r.couverture)); }
  function rubrique(u) { var p = u.replace(/^https:\/\/[^/]+/, "").split("/").filter(Boolean); if (!p.length) return "Accueil"; if (p[0] === "se-former" && p[1] === "sessions") return "Sessions"; if (p[0] === "se-former" && p[1] === "ecoles") return "Écoles"; return { "se-former": "Se former", "trouver-un-poste": "Postes et structures", blog: "Blog", lexique: "Lexique", chiffres: "Chiffres" }[p[0]] || "Autres pages"; }
  // « Inspecter » : ce que Google sait déjà de la page (relevé par outils/indexation.py), puis la Search Console ouverte avec le
  // bon compte Google (authuser) : la page d'erreur venait d'un autre compte Google connecté en premier dans le navigateur
  function compteGoogle() { try { return localStorage.getItem("fra-gsc-compte") || "0"; } catch (e) { return "0"; } }
  function inspecter(u) {
    var r = (IDX || []).filter(function (x) { return x.url === u; })[0] || {};
    var f = el("div", "ap-inspect");
    f.appendChild(el("p", "ap-sur", "Inspection de l'URL"));
    f.appendChild(el("h2", null, u.replace(/^https?:\/\/[^/]+/, "") || "/"));
    var dl = el("dl", "ap-dl");
    [["Dans Google", r.couverture ? couv(r.couverture) : "pas encore vérifiée"], ["Verdict", r.etat === "PASS" ? "valide" : r.etat === "NEUTRAL" ? "exclue ou pas encore indexée" : r.etat === "FAIL" ? "erreur" : "–"],
     ["Dernier passage de Google", r.dernier_passage ? E.dateFr(iso(r.dernier_passage)) : "–"], ["Vérifiée par le site", r.verifie_le ? depuis(r.verifie_le) : "jamais"],
     ["Indexation demandée", r.demandee_le ? depuis(r.demandee_le) : "non"]].forEach(function (x) { dl.appendChild(el("dt", null, x[0])); dl.appendChild(el("dd", null, x[1])); });
    f.appendChild(dl);
    var et = el("ol", "ap-etapes-gsc");
    ["Cliquez sur « Copier l'adresse et ouvrir la Search Console ».", "En haut de la Search Console, cliquez dans la barre « Inspecter n'importe quelle URL de filrouganim.fr » et collez (Ctrl+V), puis Entrée.",
     "Cliquez sur « Demander une indexation », puis revenez ici et cliquez sur « C'est demandé »."].forEach(function (t) { et.appendChild(el("li", null, t)); });
    f.appendChild(et);
    f.appendChild(el("p", "ap-petit", "Si Google affiche « Vous n'avez pas accès » ou une erreur, choisissez un autre compte Google ci-dessous : l'ordre est celui des comptes connectés dans votre navigateur."));
    var ch = el("label", "ap-compte-g"); ch.appendChild(document.createTextNode("Compte Google "));
    var sel = el("select"); ["1er compte", "2e compte", "3e compte", "4e compte"].forEach(function (t, i) { var o = el("option", null, t); o.value = String(i); sel.appendChild(o); });
    sel.value = compteGoogle(); ch.appendChild(sel); f.appendChild(ch);
    var bs = el("div", "ap-boutons");
    var ouv = el("a", "ap-bouton", "Copier l'adresse et ouvrir la Search Console ↗"); ouv.target = "_blank"; ouv.rel = "noopener";
    ouv.addEventListener("click", function () { try { navigator.clipboard.writeText(u); } catch (e) {} });
    function maj() { ouv.href = lienGsc(u, sel.value); try { localStorage.setItem("fra-gsc-compte", sel.value); } catch (e) {} }
    sel.addEventListener("change", maj); maj();
    var cp = el("button", "ap-lien-b", "Copier l'adresse"); cp.type = "button";
    cp.addEventListener("click", function () { if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { cp.textContent = "Copiée !"; }); });
    var fait = el("button", "ap-lien-b", "C'est demandé"); fait.type = "button"; fait.addEventListener("click", function () { demandee(u); E.fermerFiche(); });
    bs.appendChild(ouv); bs.appendChild(cp); if (!indexee(r)) bs.appendChild(fait); f.appendChild(bs);
    E.ouvrirFiche(f);
  }
  // Google n'accepte pas l'adresse de la page dans le lien d'inspection (son « id » est un code interne, sinon : 404) :
  // on ouvre l'accueil de la propriété, et l'adresse copiée se colle dans la barre « Inspecter n'importe quelle URL »
  function lienGsc(u, compte) { return "https://search.google.com/search-console?resource_id=" + encodeURIComponent("sc-domain:filrouganim.fr") + "&authuser=" + (compte || compteGoogle()); }
  // « Inspecter » en un clic : le lien d'inspection de Google (relevé par outils/indexation.py) ouvert avec le bon compte ;
  // sans ce lien (page pas encore relevée), la Search Console s'ouvre et l'adresse est déjà copiée, prête à coller
  function avecCompte(l) { return l.replace(/([?&])authuser=\d+/, "$1").replace(/[?&]$/, "") + (l.indexOf("?") < 0 ? "?" : "&") + "authuser=" + compteGoogle(); }
  function lienInspecter(x) {
    return ["Inspecter", function (e) { var a = e.currentTarget; a.href = x.lien ? avecCompte(x.lien) : lienGsc(x.url); if (!x.lien) { try { navigator.clipboard.writeText(x.url); } catch (er) {} } },
            x.lien ? avecCompte(x.lien) : lienGsc(x.url)];
  }
  function choixCompte(c) {
    var ch = el("label", "ap-compte-g"); ch.appendChild(document.createTextNode("Votre compte Google de la Search Console "));
    var sel = el("select"); ["1er compte connecté", "2e compte connecté", "3e compte connecté", "4e compte connecté"].forEach(function (t, i) { var o = el("option", null, t); o.value = String(i); sel.appendChild(o); });
    sel.value = compteGoogle(); sel.addEventListener("change", function () { try { localStorage.setItem("fra-gsc-compte", sel.value); } catch (e) {} });
    ch.appendChild(sel); c.appendChild(ch);
    c.appendChild(el("p", "ap-petit", "À régler une seule fois : si Google répond « Vous n'avez pas accès », choisissez le compte suivant. Ensuite, « Inspecter » ouvre directement la page dans la Search Console."));
  }
  function indexation() {
    var c = $("ad-indexation"); if (!c) return; c.textContent = "";
    var parUrl = {}; (IDX || []).forEach(function (r) { parUrl[r.url] = r; });
    var urls = (PLAN && PLAN.length ? PLAN : Object.keys(parUrl));
    var L = urls.map(function (u) { var r = parUrl[u] || { url: u }; return Object.assign({ etatIx: !r.verifie_le ? "jamais" : indexee(r) ? "indexee" : r.demandee_le ? "demandee" : "a_soumettre" }, r, { url: u }); });
    var n = function (k) { return compte(L, function (x) { return x.etatIx === k; }); };
    var verifiees = L.length - n("jamais");
    var cote = el("div", "ap-hero-cote"); cote.appendChild(el("p", "ap-mini-t", "Pages indexées"));
    cote.appendChild(el("p", "ap-cote-gros", verifiees ? pct(n("indexee"), verifiees) : "–"));
    [["Vérifiées", fr(verifiees) + " / " + fr(L.length)], ["Dernière vérification", IDX && IDX.length ? depuis(IDX.reduce(function (a, r) { return r.verifie_le > a ? r.verifie_le : a; }, "")) : "pas encore"]].forEach(function (x) {
      var r = el("p", "ap-cote-l"); r.appendChild(el("span", null, x[0])); r.appendChild(el("b", null, x[1])); cote.appendChild(r); });
    hero(c, "Indexation", "Vos pages ", "dans Google",
      "Une page qui n'est pas indexée ne sort jamais dans Google. Toutes les 6 heures, les pages du plan du site sont vérifiées auprès de Google (2 000 par jour au plus). Pour une page pas encore indexée : « Inspecter » ouvre la Search Console, cliquez sur « Demander l'indexation » (une dizaine par jour), puis « C'est fait » ici.",
      [bouton("Visibilité", "visibilite", true, "loupe")], cote);
    // 3 chiffres, sans redire ceux du haut
    var g = grille(c, "ap-g3");
    kpi(g, "coche", "Indexées", fr(n("indexee")), "sur " + fr(L.length) + " pages du plan du site", "ok");
    kpi(g, "alerte", "À demander", fr(n("a_soumettre")), "pas dans Google, jamais demandées", n("a_soumettre") ? "jaune" : null);
    kpi(g, "horloge", "En attente chez Google", fr(n("demandee")), "demandées, pas encore indexées" + (n("jamais") ? " · " + fr(n("jamais")) + " pages pas encore vérifiées" : ""));
    if (!IDX || !IDX.length) {
      var v = carte(c, "Premier relevé à venir");
      v.appendChild(el("p", "ap-petit", "La vérification se fait dans « Relever les chiffres » (toutes les 6 heures), avec la même clé Search Console que vos chiffres. Les premiers résultats arrivent au prochain relevé ; tout le plan du site est vu en 2 à 3 jours."));
    }
    var imp = {}; ((G && G.pages) || []).forEach(function (p) { imp["https://filrouganim.fr" + p[0]] = p[2]; });
    var parImportance = function (a, b) { return (imp[b.url] || 0) - (imp[a.url] || 0) || a.url.length - b.url.length; };
    var chemin = function (u) { return u.replace("https://filrouganim.fr", "") || "/"; };
    var ligne = function (x, info, boutons) {
      var d = el("div", "ap-ix-l"); var t = el("div", "ap-ix-t"); var a = el("a", null, chemin(x.url)); a.href = x.url; a.target = "_blank"; a.rel = "noopener"; t.appendChild(a);
      t.appendChild(el("small", null, info)); d.appendChild(t); d.appendChild(actions(boutons)); return d;
    };
    // 5. à revoir : demandées il y a 7 jours ou plus, revues par Google, toujours pas indexées
    var revoir = L.filter(function (x) { return x.etatIx === "demandee" && x.verifie_le && x.verifie_le > x.demandee_le && (Date.now() - new Date(x.demandee_le)) / 864e5 >= 7; }).sort(parImportance);
    if (revoir.length) {
      var kr = carte(c, "À revoir", revoir.length + " page" + (revoir.length > 1 ? "s" : "") + " toujours absente" + (revoir.length > 1 ? "s" : "") + " 7 jours après la demande", "ap-a-toi");
      kr.appendChild(el("p", "ap-petit", "Quand Google n'indexe pas une page malgré la demande, la cause est souvent sur la page : contenu trop court, trop proche d'une autre page, ou peu de liens vers elle. Voici ce que Google en dit."));
      var plus = null;
      revoir.slice(0, 30).forEach(function (x, j) {
        var att = Math.round((Date.now() - new Date(x.demandee_le)) / 864e5);
        if (j === 5) { plus = el("details", "ap-journal-d"); plus.appendChild(el("summary", null, "Voir les " + (Math.min(30, revoir.length) - 5) + " autres")); kr.appendChild(plus); }
        (plus || kr).appendChild(ligne(x, "Google : " + couv(x.couverture) + " · demandée il y a " + att + " j", [lienInspecter(x), ["Redemandée", function () { demandee(x.url); }], ["Voir", null, x.url]]));
      });
      if (revoir.length > 30) kr.appendChild(el("p", "ap-petit", "Et " + (revoir.length - 30) + " autres dans la liste, filtre « Demandées »."));
    }
    // 1. à faire aujourd'hui : 10 demandes par jour, les pages qui comptent d'abord
    var aujIx = iso(new Date().toISOString());
    var faitesAuj = compte(L, function (x) { return x.demandee_le && iso(x.demandee_le) === aujIx; });
    var restent = Math.max(0, 10 - faitesAuj);
    var kf = carte(c, "À faire aujourd'hui", faitesAuj + " / 10 demandes faites aujourd'hui");
    if (!n("a_soumettre")) kf.appendChild(el("p", "ap-compte-rien", "Rien à demander : toutes les pages vérifiées sont indexées ou déjà demandées."));
    else if (!restent) kf.appendChild(el("p", "ap-compte-rien", "C'est bon pour aujourd'hui : Google n'accepte qu'une dizaine de demandes par jour. La suite demain."));
    else {
      kf.appendChild(el("p", "ap-petit", "Pour chaque page : « Inspecter » ouvre la Search Console, cliquez sur « Demander une indexation », puis « C'est fait » ici. Les pages les plus vues dans Google passent en premier."));
      L.filter(function (x) { return x.etatIx === "a_soumettre"; }).sort(parImportance).slice(0, restent).forEach(function (x) {
        kf.appendChild(ligne(x, rubrique(x.url) + " · " + couv(x.couverture) + (imp[x.url] ? " · " + fr(imp[x.url]) + " affichages" : ""), [lienInspecter(x), ["C'est fait", function () { demandee(x.url); }]]));
      });
    }
    journalIndexation(c, L);
    // 4. par rubrique : une barre par rubrique
    var rubs = {}; L.forEach(function (x) { var k = rubrique(x.url); rubs[k] = rubs[k] || [0, 0, 0]; rubs[k][0]++; if (x.etatIx === "indexee") rubs[k][1]++; if (x.etatIx !== "jamais") rubs[k][2]++; });
    var cr = carte(c, "Par rubrique", "pages indexées");
    Object.keys(rubs).sort(function (a, b) { return rubs[b][0] - rubs[a][0]; }).forEach(function (k) {
      var x = rubs[k], part = x[0] ? x[1] / x[0] : 0;
      var d = el("div", "ap-ix-rub"); d.appendChild(el("span", null, k));
      var pr = el("div", "ap-prog" + (part >= .8 ? " ap-prog-ok" : "")); var bar = el("span"); var i = el("i"); i.style.width = Math.round(part * 100) + "%"; bar.appendChild(i); pr.appendChild(bar);
      pr.appendChild(el("b", null, fr(x[1]) + " / " + fr(x[0]))); d.appendChild(pr); cr.appendChild(d);
    });
    // la liste
    var lc = carte(c, "Les pages");
    var on = el("div", "ap-puces"); lc.appendChild(on);
    [["a_soumettre", "À soumettre"], ["demandee", "Demandées"], ["jamais", "Pas encore vérifiées"], ["indexee", "Indexées"], ["toutes", "Toutes"]].forEach(function (x) {
      var b = el("button", null, x[1] + " " + fr(x[0] === "toutes" ? L.length : n(x[0]))); b.type = "button"; b.setAttribute("aria-pressed", ix.f === x[0] ? "true" : "false");
      b.addEventListener("click", function () { ix.f = x[0]; indexation(); }); on.appendChild(b); });
    var outils = el("div", "ap-barre-outils"); lc.appendChild(outils);
    var q = el("input", "ap-recherche"); q.type = "search"; q.placeholder = "Chercher une adresse…"; q.value = ix.q; outils.appendChild(q);
    var sr = el("select", "ap-select"); [""].concat(Object.keys(rubs).sort()).forEach(function (k) { var o = el("option", null, k || "Toutes les rubriques"); o.value = k; if (ix.rub === k) o.selected = true; sr.appendChild(o); }); outils.appendChild(sr);
    var zone = el("div"); lc.appendChild(zone);
    function remplir() {
      zone.textContent = "";
      var m = ix.q.trim().toLowerCase();
      var l = L.filter(function (x) { return (ix.f === "toutes" || x.etatIx === ix.f) && (!ix.rub || rubrique(x.url) === ix.rub) && (!m || x.url.toLowerCase().indexOf(m) >= 0); });
      // d'abord les pages qui comptent : celles que Google montre déjà, puis les plus courtes (les pages mères)
      var imp = {}; ((G && G.pages) || []).forEach(function (p) { imp["https://filrouganim.fr" + p[0]] = p[2]; });
      l.sort(function (a, b) { return (imp[b.url] || 0) - (imp[a.url] || 0) || a.url.length - b.url.length; });
      tableau(zone, ["Page", "Dans Google", "Dernier passage de Google", ""], l.slice(0, 150).map(function (x) {
        var chemin = x.url.replace("https://filrouganim.fr", "") || "/";
        var t = x.etatIx === "indexee" ? "ok" : x.etatIx === "jamais" ? "neutre" : x.etatIx === "demandee" ? "rose" : "jaune";
        var d = el("div"); d.appendChild(etiquette(couv(x.couverture), t)); if (x.demandee_le && x.etatIx !== "indexee") d.appendChild(el("small", "ap-petit", " demandée " + depuis(x.demandee_le)));
        return [cellule(chemin, rubrique(x.url) + (imp[x.url] ? " · " + fr(imp[x.url]) + " affichages" : "")), d,
          cellule(x.dernier_passage ? E.dateFr(iso(x.dernier_passage)) : "–", x.verifie_le ? "vérifiée " + depuis(x.verifie_le) : null),
          actions([lienInspecter(x), x.etatIx !== "indexee" ? ["C'est fait", function () { demandee(x.url); }] : null, ["Voir", null, x.url]])];
      }));
      if (l.length > 150) zone.appendChild(el("p", "ap-petit", "Les 150 premières sur " + fr(l.length) + " : affinez avec la recherche ou la rubrique."));
    }
    q.addEventListener("input", function () { ix.q = q.value; remplir(); });
    sr.addEventListener("change", function () { ix.rub = sr.value; remplir(); });
    remplir();
    var rg = el("details", "ap-journal-d"); rg.appendChild(el("summary", null, "Réglage : votre compte Google de la Search Console")); choixCompte(rg); lc.appendChild(rg);
    var p = document.querySelector('[data-pastille-admin="indexation"]'); if (p) { p.hidden = !n("a_soumettre"); p.textContent = n("a_soumettre") > 99 ? "99+" : n("a_soumettre"); }
  }
  /* Le journal de l'indexation, jour par jour : ce que vous avez demandé à Google (« C'est demandé ») et ce qu'il en a fait,
     puis les pages que Google a indexées chaque jour. Le relevé revoit chaque jour les pages demandées (outils/indexation.py). */
  function journalIndexation(c, L) {
    var jour = function (x) { return iso(x); }, aujIso = iso(new Date().toISOString());
    var jours14 = []; for (var i = 0; i < 14; i++) jours14.push(iso(new Date(Date.now() - i * 864e5).toISOString()));
    var libJour = function (d) { return d === aujIso ? "Aujourd'hui" : d === jours14[1] ? "Hier" : new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }); };
    var chemin = function (u) { return u.replace("https://filrouganim.fr", "") || "/"; };
    var duo = grille(c, "ap-g2 ap-journal");
    // 1. vos demandes, et la réponse de Google
    var dem = L.filter(function (x) { return x.demandee_le && jour(x.demandee_le) >= jours14[13]; });
    var nOk = compte(dem, function (x) { return x.etatIx === "indexee"; });
    var k1 = carte(duo, "Vos demandes d'indexation", dem.length ? nOk + " indexée" + (nOk > 1 ? "s" : "") + " sur " + dem.length + " demandée" + (dem.length > 1 ? "s" : "") + " en 14 jours" : "14 derniers jours");
    if (!dem.length) k1.appendChild(el("p", "ap-petit", "Quand vous demandez l'indexation d'une page dans la Search Console, cliquez sur « C'est demandé » (dans « Inspecter » ou dans la liste) : la page apparaît ici, jour par jour, et le relevé vous dit chaque jour si Google l'a indexée."));
    // les 2 derniers jours de demandes en clair, les précédents repliés
    var avant = null, nJours = 0;
    jours14.forEach(function (d) {
      var l = dem.filter(function (x) { return jour(x.demandee_le) === d; }); if (!l.length) return;
      var ou = k1;
      if (++nJours > 2) { if (!avant) { avant = el("details", "ap-journal-d"); avant.appendChild(el("summary", null, "Voir les jours précédents")); k1.appendChild(avant); } ou = avant; }
      ou.appendChild(el("p", "ap-journal-j", libJour(d) + " · " + l.length + " page" + (l.length > 1 ? "s" : "")));
      var ul = el("ul", "ap-journal-l"); ou.appendChild(ul);
      l.forEach(function (x) {
        var li = el("li"), a = el("a", null, chemin(x.url)); a.href = x.url; a.target = "_blank"; a.rel = "noopener"; li.appendChild(a);
        var attente = Math.round((Date.now() - new Date(x.demandee_le)) / 864e5);
        if (x.etatIx === "indexee") li.appendChild(etiquette("Indexée" + (x.indexee_le ? " le " + E.dateFr(iso(x.indexee_le)) : ""), "ok"));
        else if (x.verifie_le && x.verifie_le > x.demandee_le && attente >= 7) li.appendChild(etiquette("Toujours pas indexée après " + attente + " j : à revoir", "rose"));
        else li.appendChild(etiquette(x.verifie_le && x.verifie_le > x.demandee_le ? "Pas encore · revue " + depuis(x.verifie_le) : "En attente du prochain relevé", "jaune"));
        ul.appendChild(li);
      });
    });
    // 2. ce que Google a indexé chaque jour
    var nv = L.filter(function (x) { return x.etatIx === "indexee" && x.indexee_le && jour(x.indexee_le) >= jours14[13]; });
    var k2 = carte(duo, "Indexées par Google, jour par jour", nv.length + " page" + (nv.length > 1 ? "s" : "") + " en 14 jours");
    var barres = el("div", "ap-journal-barres"); k2.appendChild(barres);
    var max = 1; var parJour = jours14.map(function (d) { var n = compte(nv, function (x) { return jour(x.indexee_le) === d; }); if (n > max) max = n; return [d, n]; });
    parJour.slice().reverse().forEach(function (x) { var b = el("span", null); b.style.height = Math.max(4, Math.round(x[1] / max * 56)) + "px"; b.title = libJour(x[0]) + " : " + x[1]; if (x[1]) b.className = "on"; barres.appendChild(b); });
    parJour.forEach(function (x) {
      if (!x[1]) return;
      var dt = el("details", "ap-journal-d"), sm = el("summary"); sm.appendChild(el("b", null, libJour(x[0]))); sm.appendChild(etiquette("+ " + x[1], "ok")); dt.appendChild(sm);
      var ul = el("ul", "ap-journal-l");
      nv.filter(function (y) { return jour(y.indexee_le) === x[0]; }).slice(0, 80).forEach(function (y) { var li = el("li"), a = el("a", null, chemin(y.url)); a.href = y.url; a.target = "_blank"; a.rel = "noopener"; li.appendChild(a); if (y.demandee_le) li.appendChild(etiquette("demandée", "neutre")); ul.appendChild(li); });
      dt.appendChild(ul); k2.appendChild(dt);
    });
    if (!nv.length) k2.appendChild(el("p", "ap-petit", "Rien de neuf ces 14 derniers jours."));
    k2.appendChild(el("p", "ap-petit", "Pour les pages indexées avant le 25 novembre 2026, la date est celle du dernier passage de Google."));
  }
  async function demandee(u) {
    // par la fonction de la base (la table n'accepte pas la création directe d'une ligne depuis le navigateur)
    var r = await E.sb.rpc("indexation_demandee", { u: u });
    if (r && r.error) { E.message(E.erreur(r.error), true); return; }
    var maintenant = r.data || new Date().toISOString();
    var x = (IDX || []).filter(function (y) { return y.url === u; })[0]; if (x) x.demandee_le = maintenant; else (IDX = IDX || []).push({ url: u, demandee_le: maintenant });
    E.message("Noté : Google repassera dans les jours qui viennent."); indexation();
  }

  /* ---------- Actualités du secteur ---------- */
  var CATS_ACT = ["Réglementation", "BAFA et BAFD", "Emploi et recrutement", "Aides et financement", "Vie du site"];
  var act = { edition: null };
  function actualites() {
    var c = $("ad-actualites"); if (!c) return; c.textContent = "";
    var l = ACT || [];
    hero(c, "Actualités", "Les actualités ", "du secteur",
      "Ce que vous publiez ici apparaît dans l'espace des membres connectés (animateurs, structures, ou les deux), dans une carte « Actualités du secteur ». Rien n'est écrit tout seul : ajoutez une nouvelle à partir d'une source sûre, avec son lien.",
      []);
    chiffres(c, [[String(compte(l, function (a) { return a.publie; })), "publiées"], [String(compte(l, function (a) { return !a.publie; })), "brouillons"],
                 [String(compte(l, function (a) { return a.publie && iso(a.date) >= joursAvant(30); })), "ce mois-ci", "rouge"]]);
    var g = el("div", "ap-pros"); c.appendChild(g);
    var x = act.edition || { titre: "", resume: "", categorie: CATS_ACT[0], lien: "", source: "", pour: ["animateurs", "structures"], publie: true, date: AUJ };
    var fc = carte(g, x.id ? "Modifier l'actualité" : "Nouvelle actualité");
    var f = el("form", "ap-form-v");
    function champ(nom, titre, type, val) { var lb = el("label", "ap-champ"); lb.appendChild(el("span", null, titre)); var i = el(type === "texte" ? "textarea" : "input", "ap-recherche"); if (type === "texte") i.rows = 5; else i.type = type || "text"; i.name = nom; i.value = val || ""; lb.appendChild(i); f.appendChild(lb); return i; }
    var it = champ("titre", "Titre", "text", x.titre); it.required = true; it.maxLength = 160;
    champ("resume", "En deux ou trois phrases", "texte", x.resume).maxLength = 1200;
    var lc = el("label", "ap-champ"); lc.appendChild(el("span", null, "Catégorie")); var sc = el("select", "ap-select"); sc.name = "categorie";
    CATS_ACT.forEach(function (k) { var o = el("option", null, k); o.value = k; if (x.categorie === k) o.selected = true; sc.appendChild(o); }); lc.appendChild(sc); f.appendChild(lc);
    var il = champ("lien", "Lien vers la source (https://…)", "url", x.lien); il.pattern = "https://.*";
    champ("source", "Nom de la source (ex. jeunes.gouv.fr)", "text", x.source);
    champ("date", "Date", "date", iso(x.date));
    var pr2 = el("div", "ap-cases"); [["animateurs", "Animateurs"], ["structures", "Structures"]].forEach(function (k) { var lb = el("label"); var i = el("input"); i.type = "checkbox"; i.name = "pour"; i.value = k[0]; i.checked = (x.pour || []).indexOf(k[0]) >= 0; lb.appendChild(i); lb.appendChild(document.createTextNode(" " + k[1])); pr2.appendChild(lb); });
    var lp = el("label"); var ip = el("input"); ip.type = "checkbox"; ip.name = "publie"; ip.checked = !!x.publie; lp.appendChild(ip); lp.appendChild(document.createTextNode(" Publiée")); pr2.appendChild(lp);
    f.appendChild(pr2);
    var bs = el("div", "ap-boutons"); var ok = el("button", "ap-bouton", x.id ? "Enregistrer" : "Ajouter"); ok.type = "submit"; bs.appendChild(ok);
    if (x.id) { var an = el("button", "ap-lien-b", "Annuler"); an.type = "button"; an.addEventListener("click", function () { act.edition = null; actualites(); }); bs.appendChild(an); }
    f.appendChild(bs);
    f.addEventListener("submit", async function (e) {
      e.preventDefault();
      var pour = Array.prototype.filter.call(f.querySelectorAll('[name="pour"]'), function (i) { return i.checked; }).map(function (i) { return i.value; });
      if (!pour.length) { E.message("Choisissez au moins un public (animateurs ou structures).", true); return; }
      var v = { titre: f.titre.value.trim(), resume: f.resume.value.trim() || null, categorie: sc.value, lien: f.lien.value.trim() || null, source: f.source.value.trim() || null, date: f.date.value || AUJ, pour: pour, publie: ip.checked };
      ok.disabled = true;
      var r = x.id ? await E.sb.from("actualites").update(v).eq("id", x.id) : await E.sb.from("actualites").insert(v);
      ok.disabled = false;
      if (r.error) { E.message(E.erreur(r.error), true); return; }
      act.edition = null; await lireActualites(); E.message("Enregistré."); actualites();
    });
    fc.appendChild(f);
    var srcs = el("p", "ap-petit"); srcs.appendChild(document.createTextNode("Sources sûres : "));
    [["jeunes.gouv.fr (BAFA, BAFD)", "https://www.jeunes.gouv.fr/bafa-bafd"], ["service-public.fr", "https://www.service-public.fr/particuliers/vosdroits/F2135"], ["Légifrance", "https://www.legifrance.gouv.fr/"]].forEach(function (s, i) {
      if (i) srcs.appendChild(document.createTextNode(" · ")); var a = el("a", null, s[0]); a.href = s[1]; a.target = "_blank"; a.rel = "noopener"; srcs.appendChild(a); });
    fc.appendChild(srcs);
    var droite = el("div", "ap-col"); g.appendChild(droite);
    var lst = carte(droite, "Toutes les actualités", l.length + " au total");
    if (!l.length) lst.appendChild(el("p", "ap-vide", "Aucune actualité pour l'instant. Les membres ne voient pas la carte tant qu'il n'y en a pas."));
    l.forEach(function (a) {
      var r = el("div", "ap-act"); var t = el("div");
      var h = el("p", "ap-act-sur"); h.appendChild(etiquette(a.categorie || "Actualité", "neutre")); h.appendChild(document.createTextNode(" " + E.dateFr(iso(a.date)) + " · pour les " + (a.pour || []).join(" et "))); t.appendChild(h);
      t.appendChild(el("b", null, a.titre)); if (a.resume) t.appendChild(el("p", "ap-petit", a.resume));
      if (a.lien) { var s = el("a", "ap-petit", "Source : " + (a.source || a.lien.replace(/^https:\/\/(www\.)?/, "").split("/")[0])); s.href = a.lien; s.target = "_blank"; s.rel = "noopener"; t.appendChild(s); }
      r.appendChild(t);
      var d = el("div", "ap-col-fin"); d.appendChild(etiquette(a.publie ? "publiée" : "brouillon", a.publie ? "ok" : "jaune"));
      d.appendChild(actions([[a.publie ? "Dépublier" : "Publier", async function () { var q = await E.sb.from("actualites").update({ publie: !a.publie }).eq("id", a.id); if (q.error) return E.message(E.erreur(q.error), true); await lireActualites(); actualites(); }],
        ["Modifier", function () { act.edition = a; actualites(); window.scrollTo(0, 0); }],
        ["Supprimer", async function () { if (!window.confirm("Supprimer « " + a.titre + " » ?")) return; var q = await E.sb.from("actualites").delete().eq("id", a.id); if (q.error) return E.message(E.erreur(q.error), true); await lireActualites(); actualites(); }, null, "ap-danger"]]));
      r.appendChild(d); lst.appendChild(r);
    });
  }
  async function lireActualites() { var r = await E.sb.from("actualites").select("*").order("date", { ascending: false }).order("id", { ascending: false }); ACT = (r && !r.error && r.data) || []; }

  /* ---------- Contenus du site (articles, guides, fiches) ---------- */
  var ct = { f: "tous", tri: "impressions" };
  function contenusSite() {
    var c = $("ad-site"); if (!c) return; c.textContent = "";
    var l = CONT || [];
    var tot = l.reduce(function (a, x) { return a + (x.impressions || 0); }, 0), clics = l.reduce(function (a, x) { return a + (x.clics || 0); }, 0);
    hero(c, "Contenus du site", "Vos articles ", "et vos guides",
      "Chaque article, guide et fiche formation du site public, avec ce que Google en montre sur 28 jours. Les textes sont dans le dépôt (dossier contenu/) : « Modifier » ouvre le fichier sur GitHub. Les guides réservés aux structures abonnées sont à part, dans « Guides et conseils ».",
      [bouton("Guides et conseils (structures)", "contenus", true, "livre")]);
    var g = grille(c, "ap-g4");
    kpi(g, "livre", "Articles du blog", String(compte(l, function (x) { return x.type === "Article"; })), "dans contenu/blog");
    kpi(g, "offre", "Guides et fiches", String(compte(l, function (x) { return x.type !== "Article"; })), "guides et fiches formations");
    kpi(g, "oeil", "Affichages dans Google", fr(tot), "sur 28 jours, ces pages seules");
    kpi(g, "lien", "Clics depuis Google", fr(clics), pct(clics, tot) + " des affichages", "ok");
    var on = el("div", "ap-puces"); c.appendChild(on);
    [["tous", "Tout"], ["Article", "Articles"], ["Guide", "Guides"], ["Fiche formation", "Fiches formations"], ["vieux", "À rafraîchir (plus de 6 mois)"], ["zero", "Pas encore vus dans Google"]].forEach(function (x) {
      var b = el("button", null, x[1]); b.type = "button"; b.setAttribute("aria-pressed", ct.f === x[0] ? "true" : "false"); b.addEventListener("click", function () { ct.f = x[0]; contenusSite(); }); on.appendChild(b); });
    var six = joursAvant(183);
    var v = l.filter(function (x) { return ct.f === "tous" || x.type === ct.f || (ct.f === "vieux" && x.date && x.date < six) || (ct.f === "zero" && !x.impressions); });
    v.sort(function (a, b) { return (b.impressions || 0) - (a.impressions || 0) || (b.date || "").localeCompare(a.date || ""); });
    tableau(c, ["Contenu", "Date", "Affichages", "Clics", "Place moyenne", ""], v.map(function (x) {
      return [cellule(x.titre, x.type + (x.categorie ? " · " + x.categorie : "") + " · " + fr(x.mots) + " mots"), cellule(x.date ? E.dateFr(x.date) : "–", x.date && x.date < six ? "à rafraîchir" : null),
        cellule(fr(x.impressions)), cellule(fr(x.clics)), cellule(x.place ? String(Math.round(x.place * 10) / 10).replace(".", ",") : "–", x.place && x.place <= 10 ? "1re page" : x.place && x.place <= 20 ? "2e page" : null),
        actions([["Voir", null, x.url], ["Modifier", null, "https://github.com/" + DEPOT + "/edit/main/" + x.fichier]])];
    }));
    // des idées de sujets : les recherches où le site sort, mais loin
    var cs = carte(c, "Des sujets à creuser", "recherches où le site apparaît après la 1re page");
    var R = ((G && G.recherches) || []).filter(function (r) { return r.place > 10; }).sort(function (a, b) { return b.impressions - a.impressions; }).slice(0, 12);
    tableau(cs, ["Recherche", "Affichages", "Place"], R.map(function (r) { return [cellule(r.recherche), cellule(fr(r.impressions)), cellule(String(Math.round(r.place * 10) / 10).replace(".", ","))]; }));
    cs.appendChild(el("p", "ap-petit", "Un article ou une section de guide qui répond exactement à l'une de ces recherches peut faire passer le site en première page."));
  }

  /* ---------- Réseaux sociaux : nos comptes, objectifs et actions ---------- */
  var PROG = null, progLu = false;
  var ADMIN_META = "https://business.facebook.com/latest/home", ADMIN_LI = "https://www.linkedin.com/company/147095019/admin/dashboard/";
  // auto : ce que je publie et fais seul ; cible : publications automatiques visées par semaine ;
  // taches : ce que vous faites à la main, pas à pas, en une séance par semaine (programme.json « seance » : le lundi, ou le dimanche avant une semaine de vacances)
  // f : "semaine" ; n : combien dans la semaine ; copie : texte à copier ; lien/bouton : où le faire
  var INBOX = "https://business.facebook.com/latest/inbox";
  var COMPTES = [
    { k: "facebook", nom: "Facebook", url: "https://www.facebook.com/filrouganim", gerer: ["Meta Business Suite", ADMIN_META], cible: 6, objectif: "+20 abonnés par semaine",
      auto: ["Un post chaque jour à 12h15, du lundi au samedi", "La story du post, en même temps", "Le Reel, 3 jours après le post", "Les réponses aux commentaires"],
      taches: [{ id: "groupe", f: "semaine", groupe: true, t: "Poster dans les groupes de la semaine", pourquoi: "Un message écrit pour chaque groupe, pas un copier-coller du post : c'est ce qui fait réagir dans les groupes.",
                 etapes: ["Pour chaque groupe ci-dessous, copiez son message : il est écrit pour ce groupe-là.", "Ouvrez le groupe en tant que Page Fil Roug'Anim, créez une publication, collez le message et ajoutez l'image (bouton « Télécharger l'image »).", "Publiez, puis cliquez sur « Posté » ici. Repassez dans la journée répondre aux commentaires."],
                 bouton: "Ouvrir le groupe" },
               { id: "notre-groupe", f: "semaine", notre: true, t: "Programmer les posts de notre groupe", pourquoi: "Facebook ne laisse aucun outil publier dans un groupe : vous programmez les posts de la semaine en une fois, et le groupe vit seul jusqu'à la séance suivante.",
                 etapes: ["Ouvrez notre groupe (bouton en bas) en tant que Page Fil Roug'Anim.", "Pour chaque post : cliquez sur « Écrire quelque chose », collez le texte (bouton « Copier ») et ajoutez l'image (bouton « Télécharger l'image »).", "Cliquez sur l'icône calendrier (« Programmer ») à côté de « Publier », choisissez le jour et l'heure indiqués, puis validez. Recommencez pour les autres posts."],
                 bouton: "Ouvrir notre groupe" },
               { id: "abonnements", f: "semaine", abo: true, t: "Suivre des pages du secteur", pourquoi: "Une Page qui ne suit personne fait vide. En suivant les fédérations et les organismes, la Page a un fil d'actualité à partager, et ces pages voient passer Fil Roug'Anim.",
                 etapes: ["En haut à droite de Facebook, passez sur la Page Fil Roug'Anim (cliquez sur votre photo, puis sur la Page).", "Cliquez sur « Ouvrir » à côté d'une page : c'est son adresse officielle.", "Cliquez sur « Suivre » (ou « J'aime »), puis revenez ici et cliquez sur « Abonné » : la page suivante apparaît."] },
               { id: "rejoindre", f: "semaine", n: 1, abo: true, liste: "facebook_groupes", t: "Rejoindre un groupe de plus", pourquoi: "Chaque nouveau groupe, c'est un public de plus pour les messages de la semaine.",
                 etapes: ["Passez sur la Page Fil Roug'Anim, puis cliquez sur « Ouvrir » : la recherche Facebook du groupe s'ouvre.", "Demandez à rejoindre le groupe en tant que Page et répondez aux questions d'entrée.", "Les groupes acceptent en général sous 1 à 3 jours : je vous demanderai ses règles à la séance suivante, ici même."] },
               { id: "regles", f: "semaine", regles: true, quandTxt: "Dès qu'un groupe a accepté la Page", t: "M'envoyer les règles d'un groupe", pourquoi: "Chaque groupe a ses règles (liens interdits, jours de promotion, délai avant de publier). Je les lis pour écrire des messages que les admins laissent passer.",
                 etapes: ["Ouvrez le groupe (bouton en bas), en tant que Page Fil Roug'Anim.", "Allez dans l'onglet « À propos » et faites défiler jusqu'aux règles.", "Envoyez-moi une capture (ou plusieurs) dans notre conversation, puis cliquez sur « Envoyé ». Si le groupe n'a pas encore accepté la Page, ce sera pour la séance suivante."],
                 bouton: "Ouvrir le groupe" },
               { id: "messages", f: "semaine", t: "Répondre aux messages privés", pourquoi: "Je réponds aux commentaires, pas aux messages privés : Meta ne donne pas encore cet accès à mon outil. Cette boîte regroupe Facebook et Instagram.",
                 etapes: ["Ouvrez la boîte de réception de Meta Business Suite.", "Lisez les nouveaux messages (Facebook et Instagram sont au même endroit).", "Répondez en vouvoyant. Une question sur une offre ou une inscription : donnez le lien de la page du site."],
                 lien: INBOX, bouton: "Ouvrir la boîte de réception" }] },
    { k: "instagram", nom: "Instagram", url: "https://www.instagram.com/filrouganim/", gerer: ["Meta Business Suite", ADMIN_META], cible: 6, objectif: "+15 abonnés par semaine",
      auto: ["Un post chaque jour à 12h15, du lundi au samedi", "La story du post, en même temps", "Le Reel, 3 jours après le post", "Les réponses aux commentaires"],
      note: "Les messages privés Instagram arrivent dans la même boîte que ceux de Facebook : ils sont dans la fiche Facebook.", taches: [{ id: "abonnements", f: "semaine", abo: true, t: "S'abonner à des comptes du secteur", pourquoi: "Les comptes qu'on suit regardent souvent qui les suit, et reviennent vers nous. Ce sont aussi eux qui partageront nos posts.", etapes: ["Cliquez sur « Ouvrir » à côté d'un compte : son profil s'ouvre (ou une recherche, si je n'ai pas pu vérifier son adresse exacte).", "Abonnez-vous depuis le compte Fil Roug'Anim, pas depuis votre compte perso.", "Revenez ici et cliquez sur « Abonné » : le compte suivant apparaît."] }] },
    { k: "threads", nom: "Threads", url: "https://www.threads.com/@filrouganim", cible: 6, objectif: "+10 abonnés par semaine",
      auto: ["Un post chaque jour à 12h15, du lundi au samedi", "Les réponses aux commentaires"],
      taches: [{ id: "abonnements", f: "semaine", abo: true, t: "S'abonner à des comptes du secteur", pourquoi: "Les comptes qu'on suit regardent souvent qui les suit, et reviennent vers nous. Ce sont aussi eux qui partageront nos posts.", etapes: ["Cliquez sur « Ouvrir » à côté d'un compte : son profil s'ouvre (ou une recherche, si je n'ai pas pu vérifier son adresse exacte).", "Abonnez-vous depuis le compte Fil Roug'Anim, pas depuis votre compte perso.", "Revenez ici et cliquez sur « Abonné » : le compte suivant apparaît."] },
               { id: "echanges", f: "semaine", n: 6, abo: true, liste: "commenter_threads", t: "Répondre à 6 posts", pourquoi: "Sur Threads, on se fait connaître en répondant aux autres, pas seulement en publiant.",
                 etapes: ["Je choisis chaque semaine des posts récents d'animateurs, de parents ou de structures, avec une réponse écrite pour chacun.", "Cliquez sur « Copier le commentaire », puis sur « Ouvrir » : le post s'ouvre. Répondez depuis le compte @filrouganim en collant le texte.", "Revenez ici et cliquez sur « Commenté » : le suivant apparaît."] }] },
    { k: "linkedin", nom: "LinkedIn", url: "https://www.linkedin.com/company/147095019/", gerer: ["Administrer la Page", ADMIN_LI], cible: 6, objectif: "+15 abonnés à la Page par semaine",
      auto: ["Un post chaque jour sur la Page, du lundi au samedi", "Un post par semaine sur votre profil perso, écrit pour l'occasion, avec le lien d'un post de la Page"],
      taches: [{ id: "abonnements", f: "semaine", abo: true, t: "S'abonner à des comptes du secteur", pourquoi: "Les comptes qu'on suit regardent souvent qui les suit, et reviennent vers nous. Ce sont aussi eux qui partageront nos posts.", etapes: ["Cliquez sur « Ouvrir » à côté d'une page : c'est son adresse officielle (ou une recherche, si je ne l'ai pas trouvée).", "Cliquez sur « Suivre » avec votre profil perso : sur LinkedIn, une Page ne peut pas suivre d'autres pages, et c'est votre profil qui publie chaque mercredi.", "Revenez ici et cliquez sur « Abonné » : la page suivante apparaît."] },
               { id: "invitations", f: "semaine", t: "Inviter 20 relations à suivre la Page", pourquoi: "LinkedIn donne des invitations gratuites chaque mois : ce sont les abonnés les plus faciles à gagner.",
                 etapes: ["Ouvrez l'administration de la Page.", "Cliquez sur « Développer la Page », puis « Inviter à suivre ».", "Cochez 20 relations du secteur (animation, jeunesse, collectivités, éducation) et envoyez."],
                 lien: ADMIN_LI, bouton: "Administrer la Page" },
               { id: "reponses", f: "semaine", t: "Répondre aux commentaires", pourquoi: "LinkedIn ne me laisse pas répondre à votre place.",
                 etapes: ["Ouvrez les posts publiés de la Page.", "Ouvrez ceux qui ont des commentaires.", "Vérifiez que vous répondez bien en tant que « Fil Roug'Anim » (photo en bas du commentaire), puis répondez en vouvoyant."],
                 lien: "https://www.linkedin.com/company/147095019/admin/page-posts/published/", bouton: "Voir les posts publiés" }] },
    { k: "pinterest", nom: "Pinterest", url: "https://www.pinterest.com/filrouganim/", gerer: ["Statistiques", "https://analytics.pinterest.com/"], cible: 6, objectif: "1 000 affichages par semaine",
      auto: ["Une épingle chaque jour, avec le lien vers le site"], taches: [] },
    { k: "youtube", nom: "YouTube", url: "https://www.youtube.com/@filrouganim", gerer: ["YouTube Studio", "https://studio.youtube.com/"], cible: 1, objectif: "+5 abonnés par semaine",
      auto: ["Chaque vidéo en Short", "Les réponses aux commentaires"], taches: [] },
    { k: "tiktok", nom: "TikTok", url: "https://www.tiktok.com/@filrouganim", gerer: ["Buffer", "https://publish.buffer.com/"], cible: 2, objectif: "+20 abonnés par semaine",
      auto: ["Chaque vidéo (Reels et vidéos du renard)"],
      taches: [{ id: "reponses", f: "semaine", t: "Répondre aux commentaires", pourquoi: "TikTok ne permet pas de répondre automatiquement.",
                 etapes: ["Ouvrez l'appli TikTok sur le compte @filrouganim.", "Allez dans « Boîte de réception », puis « Activité » et « Commentaires ».", "Répondez simplement. Si une question revient souvent, répondez en vidéo (icône caméra sur le commentaire)."],
                 lien: "https://www.tiktok.com/@filrouganim", bouton: "Ouvrir TikTok" },
               { id: "abonnements", f: "semaine", abo: true, t: "S'abonner à des comptes du secteur", pourquoi: "Les comptes qu'on suit regardent souvent qui les suit, et reviennent vers nous. Ce sont aussi eux qui partageront nos posts.", etapes: ["Cliquez sur « Ouvrir » à côté d'un compte : son profil s'ouvre (ou une recherche, si je n'ai pas pu vérifier son adresse exacte).", "Abonnez-vous depuis le compte Fil Roug'Anim, pas depuis votre compte perso.", "Revenez ici et cliquez sur « Abonné » : le compte suivant apparaît."] },
               { id: "commentaires", f: "semaine", n: 5, abo: true, liste: "commenter_tiktok", t: "Commenter 5 vidéos", pourquoi: "Commenter des vidéos du milieu fait venir des abonnés. TikTok n'a pas d'outil pour le faire automatiquement, et des commentaires automatiques seraient vus comme du spam : cinq par semaine suffisent.",
                 etapes: ["Je choisis chaque semaine 5 vidéos récentes de créateurs du milieu, avec un commentaire écrit pour chacune.", "Cliquez sur « Copier le commentaire », puis sur « Ouvrir » : la vidéo s'ouvre. Collez le commentaire depuis le compte @filrouganim et publiez.", "Revenez ici et cliquez sur « Commenté » : la suivante apparaît."] }] },
    { k: "bluesky", nom: "Bluesky", url: "https://bsky.app/profile/filrouganim.bsky.social", gerer: ["Buffer", "https://publish.buffer.com/"], cible: 6, objectif: "+5 abonnés par semaine",
      auto: ["Un post chaque jour à 12h15, du lundi au samedi", "Les réponses aux commentaires", "Les abonnements aux comptes du secteur (Francas, UFCV, INJEP…), 2 par jour"], taches: [] },
    { k: "x", nom: "X", url: "https://x.com/filrouganim", gerer: ["Buffer", "https://publish.buffer.com/"], cible: 6, objectif: "+5 abonnés par semaine",
      auto: ["Un post chaque jour à 12h15, du lundi au samedi"],
      taches: [{ id: "abonnements", f: "semaine", abo: true, t: "S'abonner à des comptes du secteur", pourquoi: "Les comptes qu'on suit regardent souvent qui les suit, et reviennent vers nous. Ce sont aussi eux qui partageront nos posts.", etapes: ["Cliquez sur « Ouvrir » à côté d'un compte : son profil s'ouvre (ou une recherche, si je n'ai pas pu vérifier son adresse exacte).", "Abonnez-vous depuis le compte Fil Roug'Anim, pas depuis votre compte perso.", "Revenez ici et cliquez sur « Abonné » : le compte suivant apparaît."] },
               { id: "reponses", f: "semaine", t: "Répondre aux commentaires et aux mentions", pourquoi: "X ne me laisse pas répondre automatiquement.",
                 etapes: ["Ouvrez les notifications de @filrouganim.", "Répondez aux commentaires et aux mentions, en vouvoyant.", "Bloquez le spam sans y répondre."],
                 lien: "https://x.com/notifications", bouton: "Ouvrir les notifications" }] },
    { k: "telegram", nom: "Telegram", url: "https://t.me/filrouganim", cible: 6, objectif: "+10 abonnés par semaine",
      auto: ["Un post chaque jour à 12h15, du lundi au samedi"],
      note: "Telegram, c'est une chaîne : comme une newsletter dans l'appli Telegram. Les abonnés reçoivent nos posts en notification. Je publie tout seul : rien à faire pour vous.", taches: [] }
  ];
  // logos des applis (Simple Icons, CC0) : [couleur de fond, identifiant, tracé SVG 24×24]
  var LOGOS = {
    facebook: ["#0866FF", "/filrouganim", "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"],
    instagram: ["linear-gradient(45deg,#f9a825,#e1306c 45%,#833ab4)", "@filrouganim", "M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405c0 .795-.646 1.44-1.44 1.44-.795 0-1.44-.646-1.44-1.44 0-.794.646-1.439 1.44-1.439.793-.001 1.44.645 1.44 1.439z"],
    threads: ["#101010", "@filrouganim", "M18.263 11.097c-.03-3.486-1.92-5.586-5.111-5.586-2.13 0-3.922.963-4.863 2.499l2.062 1.438c.535-.843 1.272-1.543 2.628-1.543 1.528 0 2.318.85 2.544 2.431a15 15 0 0 0-2.236-.173c-4.125 0-6.068 1.867-6.068 4.336s1.943 3.99 4.804 3.99c3.139 0 5.013-2.115 5.781-4.735.798.361 1.348 1.204 1.348 2.47 0 3.387-3.907 5.232-7.22 5.232-4.885 0-8.077-3.207-8.077-8.424 0-6.392 4.223-10.487 9.9-10.487 3.808 0 5.69 1.671 6.97 3.914l2.108-1.475C21.44 2.078 18.331 0 13.663 0 6.227 0 1.168 5.277 1.168 12.934c0 7 4.953 11.066 10.856 11.066 4.878 0 9.809-2.846 9.809-7.716 0-2.545-1.46-4.231-3.569-5.187m-6.33 4.855c-1.077 0-2.026-.512-2.026-1.453 0-1.483 1.822-1.934 3.606-1.934.678 0 1.34.045 1.927.173-.422 1.927-1.671 3.215-3.508 3.214Z"],
    linkedin: ["#0A66C2", "Page entreprise", "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"],
    pinterest: ["#E60023", "@filrouganim", "M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z"],
    youtube: ["#FF0000", "@filrouganim", "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"],
    tiktok: ["#101010", "@filrouganim", "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"],
    bluesky: ["#1185FE", "@filrouganim.bsky.social", "M5.202 2.857C7.954 4.922 10.913 9.11 12 11.358c1.087-2.247 4.046-6.436 6.798-8.501C20.783 1.366 24 .213 24 3.883c0 .732-.42 6.156-.667 7.037-.856 3.061-3.978 3.842-6.755 3.37 4.854.826 6.089 3.562 3.422 6.299-5.065 5.196-7.28-1.304-7.847-2.97-.104-.305-.152-.448-.153-.327 0-.121-.05.022-.153.327-.568 1.666-2.782 8.166-7.847 2.97-2.667-2.737-1.432-5.473 3.422-6.3-2.777.473-5.899-.308-6.755-3.369C.42 10.04 0 4.615 0 3.883c0-3.67 3.217-2.517 5.202-1.026"],
    x: ["#101010", "@filrouganim", "M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z"],
    telegram: ["#26A5E4", "t.me/filrouganim", "M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"]
  };
  function logo(k, classe) {
    var l = LOGOS[k], s = el("span", "ap-logo" + (classe ? " " + classe : "")); if (!l) return s;
    s.style.background = l[0]; s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + l[2] + '"/></svg>'; return s;
  }
  function lireProgramme() {
    return fetch("https://raw.githubusercontent.com/" + DEPOT + "/annuaire-inverse/outils/reseaux/programme.json?t=" + Date.now())
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (d) { PROG = d || { posts: [], faites: [] }; });
  }
  function lundi() { var d = new Date(auj); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.toISOString().slice(0, 10); }
  function postDuJour() {
    var l = ((PROG && PROG.posts) || []).filter(function (p) { return p.date <= AUJ; });
    return l.length ? l[l.length - 1] : null;
  }
  function texteACopier(t, p) {
    if (t.copie === "telegram") return "Les missions, les colos et les conseils d'animation de Fil Roug'Anim arrivent aussi sur Telegram 👉 https://t.me/filrouganim";
    if (!p) return null;
    if (t.copie === "groupes") return p.groupes;
    if (t.copie === "perso") return p.perso;
    if (t.copie === "story") return p.lien + "?utm_source=instagram-story&utm_medium=social&utm_campaign=" + encodeURIComponent(p.cle);
    return null;
  }
  function boutonCopier(texte, libelle) {
    var b = el("button", "ap-lien-b", libelle || "Copier"); b.type = "button";
    b.addEventListener("click", function () { if (navigator.clipboard) navigator.clipboard.writeText(texte).then(function () { var a = b.textContent; b.textContent = "Copié ✓"; setTimeout(function () { b.textContent = a; }, 2000); }); });
    return b;
  }
  function boutonImage(url) {
    var bi = el("button", "ap-lien-b", "Télécharger l'image"); bi.type = "button";
    bi.addEventListener("click", function () { fetch(url).then(function (r) { return r.blob(); }).then(function (b) {
      var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = url.split("/").pop(); document.body.appendChild(a); a.click(); a.remove();
    }).catch(function () { window.open(url, "_blank", "noopener"); }); });
    return bi;
  }
  var rsSel = null;
  try { rsSel = localStorage.getItem("ad-reseau"); } catch (e) { rsSel = null; }
  function comptesReseaux(c, taches) {
    if (!progLu) { progLu = true; lireProgramme().then(reseaux); }
    var l1 = lundi(), faites = (PROG && PROG.faites) || [], p = postDuJour();
    var fait = {}; taches.forEach(function (x) { fait[x.cle] = x; });
    var G = (PROG && PROG.groupe) || null;
    // le message de groupe est rattaché à sa date prévue : « C'est fait » compte même s'il est posté en avance
    // la séance de la semaine (publier.py) : le lundi, ou le dimanche avant une semaine de vacances ; les tâches valent pour toute la semaine
    var SE = (PROG && PROG.seance) || { semaine: l1, date: l1 };
    var GS = (PROG && PROG.groupes_semaine) || (G ? [G] : []);
    var cleGroupe = function (x) { return "tache:facebook:groupe:" + x.date + (GS.length > 1 ? ":" + x.groupe : ""); };
    var cleTache = function (k, t) { return "tache:" + k + ":" + t.id + ":" + (t.f === "jour" ? AUJ : SE.semaine); };
    // abonnements : la liste du réseau (programme.json), ceux déjà suivis (admin_posts « suivi:… »), l'objectif du jour ou de la semaine
    var AB = (PROG && PROG.abonnements) || {}, suivis = (PUB || []).filter(function (x) { return /^suivi:/.test(x.cle); });
    var aboEtat = function (r, t) {
      var k = t.liste || r.k, liste = AB[k] || [], deja = {}; suivis.forEach(function (x) { deja[x.cle] = x; });
      var depuisQuand = t.f === "jour" ? AUJ : SE.date, n = t.n || (t.f === "jour" ? ((AB.par_jour || {})[k] || 3) : ((AB.par_semaine || {})[k] || 10));
      var faitsP = compte(suivis, function (x) { return x.cle.indexOf("suivi:" + k + ":") === 0 && iso(x.publie_le) >= depuisQuand; });
      var restants = liste.filter(function (x) { return !x.fait && !deja["suivi:" + k + ":" + x.id]; });
      return { k: k, n: n, faits: faitsP, restants: restants, fini: faitsP >= n || !restants.length };
    };
    // règles à m'envoyer : un groupe rejoint depuis au moins 3 jours, sans fiche (groupes.yml, a_suivre) ni capture déjà envoyée
    var reglesDe = function () {
      var sansFiche = (PROG && PROG.groupes_sans_fiche) || [], envoye = {}; (PUB || []).forEach(function (x) { envoye[x.cle] = 1; });
      var limite = joursAvant(3);
      return suivis.filter(function (x) { var nom = x.cle.slice("suivi:facebook_groupes:".length);
        return x.cle.indexOf("suivi:facebook_groupes:") === 0 && iso(x.publie_le) <= limite && sansFiche.indexOf(nom) >= 0 && !envoye["regles:" + nom]; })
        .sort(function (a, b) { return a.publie_le.localeCompare(b.publie_le); })
        .map(function (x) { var nom = x.cle.slice("suivi:facebook_groupes:".length);
          var it = ((AB.facebook_groupes || []).filter(function (g) { return g.id === nom; })[0]) || {};
          return { nom: nom, lien: it.url || it.lien || "https://www.facebook.com/search/groups/?q=" + encodeURIComponent(nom) }; })[0] || null;
    };
    var groupeFait = function (x) { return !!fait[cleGroupe(x)]; };
    var faitVraiment = function (r, t) { return t.groupe ? GS.every(groupeFait) : !!fait[cleTache(r.k, t)]; };
    var estFait = function (r, t) { return t.abo ? aboEtat(r, t).fini : faitVraiment(r, t); };
    var JN = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"], jAuj = new Date(AUJ + "T12:00:00").getDay();
    var duJour = function (t) { return t.regles ? !!reglesDe() : !t.jours || t.jours.indexOf(jAuj) >= 0; };
    var dateSeance = (SE.date === AUJ ? "aujourd'hui, " : "") + JN[new Date(SE.date + "T12:00:00").getDay()] + " " + E.dateFr(SE.date);
    var quand = function (t) { return t.quandTxt ? t.quandTxt : t.f === "semaine" ? "Séance de la semaine" : !t.jours ? "Chaque jour" : t.jours.length === 5 && t.jours.indexOf(0) < 0 && t.jours.indexOf(6) < 0 ? "Du lundi au vendredi" : "Le " + t.jours.map(function (x) { return JN[x]; }).join(", le ").replace(/, le ([a-z]+)$/, " et le $1"); };
    var reste = function (r) { return r.taches.filter(function (t) { return duJour(t) && !estFait(r, t); }).length; };
    var nReste = 0; COMPTES.forEach(function (r) { nReste += reste(r); });
    if (!COMPTES.some(function (r) { return r.k === rsSel; })) rsSel = (COMPTES.filter(function (r) { return reste(r); })[0] || COMPTES[0]).k;
    // les applis : un clic ouvre la fiche
    var k = carte(c, nReste ? nReste + " action" + (nReste > 1 ? "s" : "") + " pour vous" : "Tout est fait ✓", "cliquez sur une appli pour voir quoi faire et comment");
    var grille = el("div", "ap-applis"); k.appendChild(grille);
    COMPTES.forEach(function (r) {
      var n = reste(r), b = el("button", "ap-appli"); b.type = "button"; b.setAttribute("aria-pressed", r.k === rsSel ? "true" : "false");
      b.appendChild(logo(r.k, "ap-logo-grand")); b.appendChild(el("span", "ap-appli-n", r.nom));
      b.appendChild(el("span", "ap-appli-e" + (n ? " ap-appli-a" : ""), n ? n + " à faire" : r.taches.some(duJour) ? "fait ✓" : r.taches.length ? "rien cette semaine" : "automatique"));
      b.addEventListener("click", function () { rsSel = r.k; try { localStorage.setItem("ad-reseau", r.k); } catch (e) { /* rien */ } reseaux(); });
      grille.appendChild(b);
    });
    // commentaires que je n'ai pas voulu traiter seul
    var aToi = (PROG && PROG.commentaires_pour_toi) || [];
    if (aToi.length) {
      var ct = carte(c, "Commentaires à voir par vous", aToi.length + " en attente", "ap-a-toi");
      ct.appendChild(el("p", "ap-petit", "Je n'y ai pas répondu (critique, sujet sensible ou données personnelles) : à vous de juger."));
      aToi.forEach(function (x) {
        var d = el("div", "ap-tache"); d.appendChild(logo(x.reseau));
        var t = el("div", "ap-tache-t"); t.appendChild(el("span", null, "« " + (x.texte || "") + " »"));
        t.appendChild(el("small", null, (x.auteur || "?") + " · " + (x.raison || "") + (x.le ? " · " + depuis(x.le) : "")));
        var ou = x.lien || (x.reseau === "facebook" ? INBOX : null);
        if (ou) { var bt = el("div", "ap-boutons"); var a = el("a", "ap-lien-b", "Y répondre"); a.href = ou; a.target = "_blank"; a.rel = "noopener"; bt.appendChild(a); t.appendChild(bt); }
        d.appendChild(t); ct.appendChild(d);
      });
    }
    // la fiche de l'appli choisie
    var r = COMPTES.filter(function (x) { return x.k === rsSel; })[0];
    var n = compte(faites, function (f) { return f.reseau === r.k && f.le >= l1; });
    var dernier = faites.filter(function (f) { return f.reseau === r.k && f.lien; }).sort(function (a, b) { return b.le.localeCompare(a.le); })[0];
    var s = el("section", "ap-carte ap-fiche");
    var h = el("div", "ap-fiche-h"); h.appendChild(logo(r.k, "ap-logo-grand"));
    var nm = el("div"); nm.appendChild(el("h3", null, r.nom)); nm.appendChild(el("small", null, LOGOS[r.k] ? LOGOS[r.k][1] : "")); h.appendChild(nm);
    h.appendChild(actions([["Ouvrir " + r.nom, null, r.url], r.gerer ? [r.gerer[0], null, r.gerer[1]] : null, dernier ? ["Dernier post", null, dernier.lien] : null]));
    s.appendChild(h);
    var moi = el("div", "ap-fiche-moi");
    moi.appendChild(el("p", "ap-compte-sous", "Ce que je fais seul"));
    var ul = el("ul", "ap-auto"); r.auto.forEach(function (a) { ul.appendChild(el("li", null, a)); }); moi.appendChild(ul);
    var pr = el("div", "ap-prog" + (n >= r.cible ? " ap-prog-ok" : "")); var bar = el("span"); var i = el("i"); i.style.width = Math.min(100, n / r.cible * 100) + "%"; bar.appendChild(i); pr.appendChild(bar);
    pr.appendChild(el("b", null, n + " / " + r.cible + " publications")); moi.appendChild(pr);
    moi.appendChild(el("p", "ap-petit", "Objectif : " + r.objectif + "."));
    s.appendChild(moi);
    var tAuj = r.taches.filter(duJour), tPlusTard = r.taches.filter(function (t) { return !duJour(t); });
    s.appendChild(el("p", "ap-compte-sous", r.taches.length ? "Votre séance de la semaine · " + dateSeance + (SE.vacances ? " (vacances)" : "") : "Pour vous"));
    if (r.note) s.appendChild(el("p", "ap-compte-rien", r.note));
    else if (r.taches.length && !tAuj.length) s.appendChild(el("p", "ap-compte-rien", "Rien à faire cette semaine sur " + r.nom + "."));
    else if (!r.taches.length) s.appendChild(el("p", "ap-compte-rien", "Rien à faire : tout part seul. Passez voir de temps en temps."));
    tAuj.forEach(function (t, j) {
      var cle = cleTache(r.k, t), ab = t.abo ? aboEtat(r, t) : null, ok = t.abo ? estFait(r, t) : faitVraiment(r, t);
      var g = el("div", "ap-guide" + (ok ? " ap-guide-ok" : ""));
      var gh = el("div", "ap-guide-h"); gh.appendChild(el("span", "ap-guide-num", ok ? "✓" : String(j + 1)));
      var gt = el("div"); gt.appendChild(el("h4", null, t.t)); gt.appendChild(el("small", null, quand(t) + (ok ? " · fait" : ""))); gh.appendChild(gt); g.appendChild(gh);
      if (ab) gt.lastChild.textContent = quand(t) + " · " + Math.min(ab.faits, ab.n) + " / " + ab.n + (ab.restants.length ? "" : " · liste terminée, la suite arrive avec la prochaine mise à jour");
      if (ok && ab) { s.appendChild(g); return; }
      if (ok) { var defaire = el("button", "ap-lien-b", "Annuler"); defaire.type = "button"; gh.appendChild(defaire);
        defaire.addEventListener("click", async function () { var q = await E.sb.from("admin_posts").delete().eq("cle", cle); if (q.error) return E.message(E.erreur(q.error), true); await lirePosts(); reseaux(); });
        s.appendChild(g); return; }
      g.appendChild(el("p", "ap-guide-pq", t.pourquoi));
      var ol = el("ol", "ap-etapes"); t.etapes.forEach(function (e) { ol.appendChild(el("li", null, e)); }); g.appendChild(ol);
      if (ab) {
        ab.restants.slice(0, Math.max(1, ab.n - ab.faits)).forEach(function (x) {
          var d = el("div", "ap-ix-l"); var tt = el("div", "ap-ix-t"); tt.appendChild(el("b", null, x.nom));
          var grp = ab.k === "facebook_groupes";
          tt.appendChild(el("small", null, x.commentaire ? (x.sujet || "vidéo à commenter") : x.compte ? "@" + x.compte : grp ? "recherche Facebook : choisissez le groupe qui porte ce nom" : x.recherche ? "recherche : choisissez le compte officiel" : "page officielle")); d.appendChild(tt);
          d.appendChild(actions([["Ouvrir", null, x.lien], [grp ? "Demande envoyée ✓" : x.commentaire ? "Commenté ✓" : "Abonné ✓", async function () {
            var q = await E.sb.from("admin_posts").upsert({ cle: "suivi:" + ab.k + ":" + x.id, reseau: r.nom, titre: "Abonnement : " + x.nom, texte: x.lien, publie_le: new Date().toISOString() });
            if (q.error) return E.message(E.erreur(q.error), true); await lirePosts(); reseaux(); }]]));
          g.appendChild(d);
          if (x.commentaire) { var cpc = el("div", "ap-copie"); cpc.appendChild(el("p", null, x.commentaire)); cpc.appendChild(boutonCopier(x.commentaire, "Copier le commentaire")); g.appendChild(cpc); }
        });
        s.appendChild(g); return;
      }
      if (t.regles) {
        var RG = reglesDe(); gt.firstChild.textContent = "M'envoyer les règles de « " + RG.nom + " »";
        var br = el("div", "ap-boutons"); var ar = el("a", "ap-lien-b", t.bouton); ar.href = RG.lien; ar.target = "_blank"; ar.rel = "noopener"; br.appendChild(ar);
        var env = el("button", "ap-bouton", "Envoyé"); env.type = "button"; br.appendChild(env);
        env.addEventListener("click", async function () {
          var q = await E.sb.from("admin_posts").upsert({ cle: "regles:" + RG.nom, reseau: r.nom, titre: "Règles envoyées : " + RG.nom, texte: RG.lien, publie_le: new Date().toISOString() });
          if (q.error) return E.message(E.erreur(q.error), true); await lirePosts(); reseaux(); });
        g.appendChild(br); s.appendChild(g); return;
      }
      if (t.groupe) {
        if (!GS.length) { g.appendChild(el("p", "ap-petit", "Pas de message de groupe prévu cette semaine : je les écris pour la séance.")); s.appendChild(g); return; }
        gt.firstChild.textContent = GS.length > 1 ? "Poster dans " + GS.length + " groupes" : "Poster dans « " + GS[0].groupe + " »";
        GS.forEach(function (x) {
          var okx = groupeFait(x), bloc = el("div", "ap-copie" + (okx ? " ap-guide-ok" : ""));
          bloc.appendChild(el("p", "ap-mini-t", (okx ? "✓ " : "") + x.groupe));
          if (okx) { var an = el("button", "ap-lien-b", "Annuler"); an.type = "button"; bloc.appendChild(an);
            an.addEventListener("click", async function () { var q = await E.sb.from("admin_posts").delete().eq("cle", cleGroupe(x)); if (q.error) return E.message(E.erreur(q.error), true); await lirePosts(); reseaux(); });
            g.appendChild(bloc); return; }
          if (x.conseil) bloc.appendChild(el("p", "ap-compte-rien", x.conseil));
          bloc.appendChild(el("p", null, x.message));
          if (x.image) { var vi = el("img"); vi.src = x.image; vi.alt = "Image à joindre au message"; vi.loading = "lazy"; vi.style.cssText = "display:block;max-width:180px;width:100%;border-radius:10px;margin:8px 0"; bloc.appendChild(vi); }
          var bb = el("div", "ap-boutons"); bb.appendChild(boutonCopier(x.message, "Copier")); if (x.image) bb.appendChild(boutonImage(x.image));
          var ag = el("a", "ap-lien-b", "Ouvrir le groupe"); ag.href = x.url || "https://www.facebook.com/search/groups/?q=" + encodeURIComponent(x.groupe); ag.target = "_blank"; ag.rel = "noopener"; bb.appendChild(ag);
          var po = el("button", "ap-bouton", "Posté"); po.type = "button"; bb.appendChild(po);
          po.addEventListener("click", async function () {
            var q = await E.sb.from("admin_posts").upsert({ cle: cleGroupe(x), reseau: r.nom, titre: "Groupe : " + x.groupe, texte: x.groupe, publie_le: new Date().toISOString() });
            if (q.error) return E.message(E.erreur(q.error), true); await lirePosts(); reseaux(); });
          bloc.appendChild(bb); g.appendChild(bloc);
        });
        s.appendChild(g); return;
      }
      var NG = t.notre ? (PROG && PROG.notre_groupe) : null;
      if (t.notre) {
        if (!NG || !NG.posts || !NG.posts.length) { g.appendChild(el("p", "ap-petit", "Les posts de la semaine arrivent avant la séance.")); s.appendChild(g); return; }
        gt.firstChild.textContent = "Programmer les " + NG.posts.length + " posts de « " + NG.nom + " »";
        NG.posts.forEach(function (x) {
          var bloc = el("div", "ap-copie"); bloc.appendChild(el("p", "ap-mini-t", x.quand)); bloc.appendChild(el("p", null, x.message));
          if (x.image) { var vi = el("img"); vi.src = x.image; vi.alt = "Image à joindre"; vi.loading = "lazy"; vi.style.cssText = "display:block;max-width:180px;width:100%;border-radius:10px;margin:8px 0"; bloc.appendChild(vi); }
          var bb = el("div", "ap-boutons"); bb.appendChild(boutonCopier(x.message, "Copier")); if (x.image) bb.appendChild(boutonImage(x.image));
          bloc.appendChild(bb); g.appendChild(bloc);
        });
      }
      var txt = texteACopier(t, p);
      if (txt) { var cp = el("div", "ap-copie"); cp.appendChild(el("p", null, txt)); cp.appendChild(boutonCopier(txt, "Copier")); g.appendChild(cp); }
      else if (t.copie) g.appendChild(el("p", "ap-petit", "Le texte du jour arrive avec le prochain post."));
      var bt = el("div", "ap-boutons");
      if (t.image && p) { var im = el("a", "ap-lien-b", "Image du post"); im.href = p.image; im.target = "_blank"; im.rel = "noopener"; im.setAttribute("download", ""); bt.appendChild(im); }
      var ouLien = NG ? (NG.url || "https://www.facebook.com/groups/joins/") : t.lien;
      if (ouLien) { var a = el("a", "ap-lien-b", t.bouton || "Y aller"); a.href = ouLien; a.target = "_blank"; a.rel = "noopener"; bt.appendChild(a); }
      var fin = el("button", "ap-bouton", "C'est fait"); fin.type = "button"; bt.appendChild(fin);
      fin.addEventListener("click", async function () {
        var q = await E.sb.from("admin_posts").upsert({ cle: cle, reseau: r.nom, titre: t.t, texte: t.t, publie_le: new Date().toISOString() });
        if (q.error) return E.message(E.erreur(q.error), true); await lirePosts(); reseaux(); });
      g.appendChild(bt); s.appendChild(g);
    });
    if (tPlusTard.length) { var pt = el("p", "ap-petit ap-autres-jours", "Les autres jours : " + tPlusTard.map(function (t) { return t.t.charAt(0).toLowerCase() + t.t.slice(1) + " (" + quand(t).toLowerCase() + ")"; }).join(" · ") + "."); s.appendChild(pt); }
    c.appendChild(s);
  }

  /* ---------- Réseaux sociaux ---------- */
  function reseaux() {
    var c = $("ad-reseaux"); if (!c) return; c.textContent = "";
    var taches = (PUB || []).filter(function (p) { return /^tache:/.test(p.cle); });
    var auto = (PROG && PROG.faites) || [], p = postDuJour();
    var dernier = auto.reduce(function (a, f) { return f.le > a ? f.le : a; }, "");
    var venus = D.structures.concat(D.profils).filter(function (x) { var k = canal(x.provenance); return k === "Facebook" || k === "Instagram" || k === "Autres réseaux"; }).length;
    var cote = el("div", "ap-hero-cote"); cote.appendChild(el("p", "ap-mini-t", "Post du jour"));
    cote.appendChild(el("p", "ap-cote-gros", p ? p.titre : "–"));
    [["Publications sur 30 jours", String(compte(auto, function (f) { return f.le >= joursAvant(29); }))], ["Inscrits venus des réseaux", String(venus)], ["Dernière publication", dernier ? depuis(dernier) : "–"]].forEach(function (x) {
      var r = el("p", "ap-cote-l"); r.appendChild(el("span", null, x[0])); r.appendChild(el("b", null, x[1])); cote.appendChild(r); });
    hero(c, "Réseaux sociaux", "Présents partout, ", "chaque jour",
      "Je publie seul chaque jour à 12h15 sur les 10 réseaux et je réponds aux commentaires quand c'est possible. Ce qui reste pour vous tient en une séance par semaine, le lundi (le dimanche avant une semaine de vacances) : cliquez sur une appli, tout y est expliqué pas à pas.",
      [bouton("Provenance", "provenance", true, "lien")], cote);
    comptesReseaux(c, taches);
  }
  async function lirePosts() { var r = await E.sb.from("admin_posts").select("*").order("publie_le", { ascending: false }); PUB = (r && !r.error && r.data) || []; }

  /* ---------- Guides et conseils : en créer un ---------- */
  function enteteGuides() {
    var c = $("ad-contenus"); if (!c || c.querySelector(".ap-nouveau-guide")) return;
    var d = el("details", "ap-carte ap-nouveau-guide"); var s = el("summary", null, "+ Nouveau guide ou conseil"); d.appendChild(s);
    var f = el("form", "ap-form-v");
    [["titre", "Titre"], ["slug", "Adresse courte (ex. aides-embauche), sans espace"], ["court", "Titre court (facultatif)"]].forEach(function (x) { var lb = el("label", "ap-champ"); lb.appendChild(el("span", null, x[1])); var i = el("input", "ap-recherche"); i.name = x[0]; if (x[0] !== "court") i.required = true; if (x[0] === "slug") i.pattern = "[a-z0-9-]+"; lb.appendChild(i); f.appendChild(lb); });
    var lt = el("label", "ap-champ"); lt.appendChild(el("span", null, "Type")); var st = el("select", "ap-select"); st.name = "type"; [["guide", "Guide (une page complète)"], ["conseil", "Conseil (une phrase ou deux)"]].forEach(function (o) { var op = el("option", null, o[1]); op.value = o[0]; st.appendChild(op); }); lt.appendChild(st); f.appendChild(lt);
    var lh = el("label", "ap-champ"); lh.appendChild(el("span", null, "Texte (HTML simple : <p>, <h2>, <ul><li>, <a>)")); var th = el("textarea", "ap-recherche ad-code"); th.rows = 8; th.name = "html"; th.required = true; lh.appendChild(th); f.appendChild(lh);
    var ok = el("button", "ap-bouton", "Créer"); ok.type = "submit"; f.appendChild(ok);
    f.addEventListener("submit", async function (e) {
      e.preventDefault(); ok.disabled = true;
      var r = await E.sb.from("ressources_structures").insert({ slug: f.slug.value.trim(), titre: f.titre.value.trim(), court: f.court.value.trim() || null, type: st.value, html: th.value, ordre: 9, maj: AUJ });
      ok.disabled = false;
      if (r.error) return E.message(E.erreur(r.error), true);
      E.message("Créé : les structures abonnées le voient tout de suite."); A.recharger();
    });
    d.appendChild(f); c.insertBefore(d, c.children[1] || null);
  }

  /* ---------- chargement ---------- */
  async function toutLire() {
    var lireJson = function (u) { return fetch(u).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); };
    var r = await Promise.all([E.sb.rpc("admin_sante"), lireGithub(), lireJson("/chiffres/google.json"), lireJson("/compte/organismes.json"),
                               E.sb.from("admin_prospects").select("*"), lireIndexation(), lireJson("/compte/contenus.json"), lireJson("/compte/posts.json"),
                               lirePosts(), lireActualites(), E.sb.from("stats_organismes").select("organisme,type,n,jour").gte("jour", joursAvant(29)).limit(5000),
                               E.sb.from("contacts_organismes").select("*").order("cree_le", { ascending: false }), fetch("/sitemap.xml").then(function (r) { return r.ok ? r.text() : ""; }).catch(function () { return ""; }),
                               E.sb.from("comptes_organismes").select("*").order("cree_le", { ascending: false }), E.sb.from("partenariats").select("*").order("cree_le", { ascending: false })]);
    S = (r[0] && !r[0].error && r[0].data) || {};
    G = r[2] || {}; ORG = r[3] || { suivis: [], autres: [] }; PROS = (r[4] && !r[4].error && r[4].data) || [];
    CONT = r[6] || []; POSTS = r[7] || { idees: [] };
    SORG = {}; ((r[10] && !r[10].error && r[10].data) || []).forEach(function (x) { var o = SORG[x.organisme] = SORG[x.organisme] || { vue_page: 0, clic_session: 0, clic_site: 0 }; o[x.type] = (o[x.type] || 0) + x.n; });
    CORG = (r[11] && !r[11].error && r[11].data) || [];
    COMPTES_ORG = (r[13] && !r[13].error && r[13].data) || []; PARTS = (r[14] && !r[14].error && r[14].data) || [];
    PLAN = (r[12] || "").match(/<loc>[^<]+<\/loc>/g); PLAN = (PLAN || []).map(function (x) { return x.slice(5, -6); });
    verifieA = new Date();
  }
  async function lireIndexation() {
    var tout = [];
    for (var i = 0; i < 20; i++) {
      var r = await E.sb.from("admin_indexation").select("*").order("url").range(i * 1000, i * 1000 + 999);
      if (!r || r.error || !r.data) break;
      tout = tout.concat(r.data); if (r.data.length < 1000) break;
    }
    IDX = tout;
  }
  /* ---------- l'étape par étape : pour chaque étape du formulaire, ce que les gens choisissent ---------- */
  function etapes(c, liste, defs) {
    var k = carte(c, "Étape par étape", liste.length + " réponse" + (liste.length > 1 ? "s" : "") + " · ce que choisissent les gens à chaque étape", "ap-etapes");
    var g = el("div", "ap-etapes-g"); k.appendChild(g);
    defs.forEach(function (d) {
      var cpt = {}; liste.forEach(function (x) { d[2](x).forEach(function (v) { cpt[v] = (cpt[v] || 0) + 1; }); });
      var b = el("div", "ap-etape"); b.appendChild(el("p", "ap-etape-t", d[0])); b.appendChild(el("p", "ap-etape-q", d[1]));
      var cles = Object.keys(cpt).sort(function (a, z) { return cpt[z] - cpt[a]; }), max = cles.length ? cpt[cles[0]] : 1;
      if (!cles.length) b.appendChild(el("p", "ap-petit", "Pas encore de réponse."));
      cles.slice(0, 8).forEach(function (v) {
        var l = el("div", "ap-barre-l"); l.appendChild(el("span", null, v));
        var t = el("i"); var r = el("b"); r.style.width = Math.max(4, Math.round(cpt[v] / max * 100)) + "%"; t.appendChild(r); l.appendChild(t);
        l.appendChild(el("em", null, cpt[v] + " · " + Math.round(cpt[v] / liste.length * 100) + " %")); b.appendChild(l);
      });
      g.appendChild(b);
    });
  }
  var CHAMPS_DEM = [["prenom", "Prénom", "texte"], ["poste", "Poste (animateur-stagiaire, animateur, directeur, directeur-adjoint…)", "texte"], ["departement", "Département (code)", "texte"], ["ville", "Ville", "texte"],
    ["periodes", "Périodes (séparées par des virgules)", "liste"], ["diplomes", "Diplômes (séparés par des virgules)", "liste"], ["experiences", "Expériences (séparées par des virgules)", "liste"],
    ["dispo_debut", "Disponible à partir du (AAAA-MM-JJ)", "texte"], ["dispo_fin", "Jusqu'au (AAAA-MM-JJ)", "texte"], ["message", "Message", "long"], ["note_admin", "Note de l'administration (privée)", "long"]];
  var CHAMPS_BES = [["parent_nom", "Nom du parent", "texte"], ["telephone", "Téléphone", "texte"], ["ville", "Ville", "texte"], ["departement", "Département (code)", "texte"],
    ["ages", "Âges (séparés par des virgules)", "nombres"], ["types", "Types : accueils, periscolaire, sejours (séparés par des virgules)", "liste"], ["quand", "Quand", "texte"], ["message", "Message", "long"]];
  // corriger une demande : un formulaire avec les champs prévus, enregistré par admin_corriger_demande (la base vérifie les colonnes)
  function corriger(table, x, champs) {
    var f = el("form", "ap-corriger"); f.appendChild(el("p", "ap-sur", table === "demandes" ? "Demande d'animateur" : "Besoin d'une famille"));
    f.appendChild(el("h2", null, "Corriger la demande")); f.appendChild(el("p", "ap-petit", "Seuls les champs ci-dessous peuvent être modifiés. Les structures déjà prévenues ne reçoivent pas de nouvel e-mail."));
    champs.forEach(function (c) {
      var l = el("label", "ap-champ"); l.appendChild(el("span", null, c[1]));
      var v = x[c[0]]; var i = el(c[2] === "long" ? "textarea" : "input"); i.name = c[0];
      i.value = Array.isArray(v) ? v.join(", ") : (v == null ? "" : String(v)); if (c[2] === "long") i.rows = 4;
      l.appendChild(i); f.appendChild(l);
    });
    var b = el("button", "ap-bouton", "Enregistrer"); b.type = "submit"; f.appendChild(b);
    f.addEventListener("submit", async function (e) {
      e.preventDefault(); var mod = {};
      champs.forEach(function (c) {
        var brut = f.elements[c[0]].value.trim(), avant = x[c[0]];
        var val = c[2] === "liste" ? (brut ? brut.split(",").map(function (s) { return s.trim(); }).filter(Boolean) : [])
          : c[2] === "nombres" ? (brut ? brut.split(",").map(function (s) { return parseInt(s, 10); }).filter(function (n) { return !isNaN(n); }) : [])
          : (brut || null);
        if (JSON.stringify(val) !== JSON.stringify(Array.isArray(avant) ? avant : (avant == null || avant === "" ? (c[2] === "liste" || c[2] === "nombres" ? [] : null) : avant))) mod[c[0]] = val;
      });
      if (!Object.keys(mod).length) { E.fermerFiche(); return; }
      b.disabled = true;
      var r = await E.sb.rpc("admin_corriger_demande", { t: table, id: x.id, champs: mod });
      b.disabled = false; if (r.error) return E.message(E.erreur(r.error), true);
      Object.assign(x, mod); E.fermerFiche(); E.message("Demande corrigée."); annuaires(); if (table === "demandes") QG();
    });
    E.ouvrirFiche(f);
  }

  /* ---------- les parents : comptes, enfants, demandes de place, besoins décrits ---------- */
  var PAR = null;
  async function parentsAdmin(recharger) {
    var c = $("ad-parents"); if (!c) return;
    if (!PAR || recharger) {
      var r = await Promise.all([E.sb.from("comptes_parents").select("*").order("cree_le", { ascending: false }),
        E.sb.from("enfants").select("id,parent_id,prenom,annee_naissance"),
        E.sb.from("demandes_sejour").select("id,parent_id,statut,cree_le,sejour_id").not("parent_id", "is", null).limit(2000),
        E.sb.from("besoins_familles").select("id,parent_id,cree_le").not("parent_id", "is", null).limit(2000)]);
      PAR = { comptes: (r[0] && r[0].data) || [], enfants: (r[1] && r[1].data) || [], demandes: (r[2] && r[2].data) || [], besoins: (r[3] && r[3].data) || [] };
    }
    c.textContent = "";
    var mails = {}; D.comptes.forEach(function (x) { mails[x.id] = x.email; });
    var par = function (l, id) { return l.filter(function (x) { return x.parent_id === id; }); };
    hero(c, "Parents", "Les familles ", "et leurs enfants",
      "Les comptes parents : leurs enfants, leurs demandes de place sur les séjours et accueils, et leurs besoins décrits. Le carnet de séjour leur arrive par e-mail quand une place est confirmée.",
      [bouton("Annuaires inversés", "annuaires")]);
    var d30 = joursAvant(29), auj = new Date();
    chiffres(c, [[String(PAR.comptes.length), "comptes parents"], [String(compte(PAR.comptes, function (x) { return iso(x.cree_le) >= d30; })), "sur 30 jours"],
                 [String(PAR.enfants.length), "enfants"], [String(PAR.demandes.length), "demandes de place"], [String(compte(PAR.demandes, function (x) { return x.statut === "acceptee"; })), "places confirmées"],
                 [String(PAR.besoins.length), "besoins décrits"]]);
    if (!PAR.comptes.length) { c.appendChild(el("p", "ap-vide", "Aucun compte parent pour l'instant.")); return; }
    tableau(c, ["Parent", "Enfants", "Demandes de place", "Besoins", ""], PAR.comptes.map(function (p) {
      var en = par(PAR.enfants, p.id), dm = par(PAR.demandes, p.id), bs = par(PAR.besoins, p.id);
      return [cellule(p.nom || "Sans nom", [mails[p.id], p.telephone, (p.ville || "") + (p.departement ? " (" + p.departement + ")" : ""), "inscrit " + depuis(p.cree_le)].filter(Boolean).join(" · ")),
        cellule(en.length ? en.map(function (x) { return x.prenom + (x.annee_naissance ? " (" + (auj.getFullYear() - x.annee_naissance) + " ans)" : ""); }).join(", ") : "–"),
        cellule(dm.length ? dm.length + " demande" + (dm.length > 1 ? "s" : "") : "–", compte(dm, function (x) { return x.statut === "acceptee"; }) ? compte(dm, function (x) { return x.statut === "acceptee"; }) + " confirmée(s)" : ""),
        cellule(bs.length ? String(bs.length) : "–"),
        actions([mails[p.id] ? ["✉ Écrire", null, "mailto:" + mails[p.id]] : null, ["Espace", function () { ouvrirEspace("parent", p.id); }]])];
    }));
  }

  /* ---------- Les deux annuaires inversés : animateurs → structures, familles → structures ---------- */
  var ANN = null, annVue = "anim";
  async function annuaires(recharger) {
    var c = $("ad-annuaires"); if (!c) return;
    if (!ANN || recharger) {
      var r = await Promise.all([E.sb.from("besoins_familles").select("*").order("cree_le", { ascending: false }).limit(500),
                                 E.sb.from("besoins_destinataires").select("besoin_id,structure_id,ouverte,statut,cree_le").limit(5000)]);
      ANN = { besoins: (r[0] && r[0].data) || [], dest: (r[1] && r[1].data) || [] };
    }
    c.textContent = "";
    var noms = {}; D.structures.forEach(function (st) { noms[st.id] = st.nom; });
    var d30 = joursAvant(29), B = ANN.besoins, De = D.demandes;
    var dests = {}; ANN.dest.forEach(function (x) { (dests[x.besoin_id] = dests[x.besoin_id] || []).push(x); });
    hero(c, "Annuaires inversés", "Ceux qui cherchent, ", "les structures qui répondent",
      "Deux annuaires inversés : les animateurs et directeurs décrivent le poste qu'ils cherchent, les parents décrivent ce qu'il leur faut pour leur enfant. Chaque demande part chez les structures vérifiées les plus proches.",
      [bouton("Ouvrir le QG", "qg")]);
    chiffres(c, [[String(De.length), "demandes d'animateurs"], [String(compte(De, function (d) { return iso(d.cree_le) >= d30; })), "sur 30 jours"],
                 [String(B.length), "besoins de familles"], [String(compte(B, function (b) { return iso(b.cree_le) >= d30; })), "sur 30 jours"],
                 [String(compte(B, function (b) { return !(dests[b.id] || []).length; })), "familles sans structure", compte(B, function (b) { return !(dests[b.id] || []).length; }) ? "rouge" : null]]);
    var pu = el("div", "ap-puces");
    [["anim", "Animateurs et directeurs · " + De.length], ["fam", "Familles · " + B.length]].forEach(function (x) {
      var b = el("button", null, x[1]); b.type = "button"; b.setAttribute("aria-pressed", annVue === x[0] ? "true" : "false");
      b.addEventListener("click", function () { annVue = x[0]; annuaires(); }); pu.appendChild(b); });
    c.appendChild(pu);
    if (annVue === "anim") {
      c.appendChild(el("p", "ap-petit", "« Décrire ce que je cherche » (/trouver-un-poste/demande/) : ce que les animateurs choisissent à chaque étape du formulaire, puis chaque demande, que vous pouvez corriger."));
      etapes(c, De, [
        ["1 · Le poste", "Vous cherchez quoi ?", function (d) { return [POSTES[d.poste] || d.poste || "non précisé"]; }],
        ["2 · Où", "Où voulez-vous travailler ?", function (d) { return [nomDep(d.departement) || "non précisé"]; }],
        ["2 bis · Jusqu'où", "Mon département, ma région ou partout", function (d) { return [d.partout ? "Partout en France" : (d.zone || []).length > 1 ? "Toute ma région" : "Mon département"]; }],
        ["3 · Quand", "Quand êtes-vous disponible ?", function (d) { return (d.periodes || []).length ? d.periodes.map(function (p) { return PERIODES[p] || p; }) : ["non précisé"]; }],
        ["4 · Diplômes", "Vos diplômes", function (d) { return (d.diplomes || []).length ? d.diplomes.map(function (x) { return lib("diplomes", x); }) : ["aucun coché"]; }],
        ["5 · Expérience", "Votre expérience", function (d) { return (d.experiences || []).length ? d.experiences.map(function (x) { return lib("experiences", x); }) : ["aucune cochée"]; }],
        ["6 · Le message", "Quelques mots pour les structures", function (d) { return [d.message ? "avec un message" : "sans message"]; }],
        ["7 · Qui la reçoit", "Votre demande partira chez…", function (d) { var n = (d.destinataires || []).length; return [n ? n + " structure" + (n > 1 ? "s" : "") : "aucune structure"]; }]]);
      if (!De.length) { c.appendChild(el("p", "ap-vide", "Aucune demande pour l'instant.")); return; }
      tableau(c, ["Animateur", "Poste et période", "Lieu", "Structures", ""], De.slice(0, 100).map(function (d) {
        var n = (d.destinataires || []).length;
        return [cellule(d.prenom || "Sans prénom", depuis(d.cree_le)), cellule(POSTES[d.poste] || d.poste || "–", (d.periodes || []).map(function (p) { return PERIODES[p] || p; }).join(", ")),
          cellule(lieuDe(d)), etiquette(n ? n + " structure" + (n > 1 ? "s" : "") : "aucune", n ? "ok" : "rouge"),
          actions([["Ouvrir", function () { qg.onglet = "anim"; qg.filtre = "toutes"; qg.sel = d.id; QG(); E.montrerOnglet("v-admin", "qg", true); }, null, "ap-fort"], ["Modifier", function () { corriger("demandes", d, CHAMPS_DEM); }]])];
      }));
    } else {
      c.appendChild(el("p", "ap-petit", "« Décrire mon besoin » (/enfants/demande/) : ce que les familles choisissent à chaque étape, puis chaque besoin, que vous pouvez corriger. Les coordonnées sont celles que la famille a données."));
      var TY = { accueils: "accueil de loisirs", periscolaire: "périscolaire", sejours: "séjour" };
      etapes(c, B, [
        ["1 · Pour quel âge ?", "Un ou plusieurs enfants", function (b) { return (b.ages || []).length ? b.ages.map(function (a) { return a + " ans"; }) : ["non précisé"]; }],
        ["2 · Vous cherchez…", "Accueil de loisirs, périscolaire, séjour", function (b) { return (b.types || []).length ? b.types.map(function (t) { return TY[t] || t; }) : ["non précisé"]; }],
        ["2 bis · Quand ?", "La période", function (b) { return [b.quand || "je ne sais pas encore"]; }],
        ["3 · Où ?", "Le département", function (b) { return [nomDep(b.departement) || "non précisé"]; }],
        ["4 · Vos coordonnées", "Téléphone donné ou non", function (b) { return [b.telephone ? "avec téléphone" : "e-mail seulement"]; }],
        ["5 · Qui la reçoit", "Les structures prévenues", function (b) { var n = (dests[b.id] || []).length; return [n ? n + " structure" + (n > 1 ? "s" : "") : "aucune structure"]; }]]);
      if (!B.length) { c.appendChild(el("p", "ap-vide", "Aucun besoin décrit pour l'instant.")); return; }
      tableau(c, ["Famille", "Ce qu'elle cherche", "Lieu", "Structures", "Reçue par", ""], B.slice(0, 150).map(function (b) {
        var ds = dests[b.id] || [];
        var st = ds.map(function (x) { return (noms[x.structure_id] || "structure") + (x.statut && x.statut !== "nouvelle" ? " (" + x.statut + ")" : ""); }).join(", ");
        return [cellule(b.parent_nom || "Sans nom", [b.email, b.telephone, depuis(b.cree_le)].filter(Boolean).join(" · ")),
          cellule((b.types || []).map(function (t) { return TY[t] || t; }).join(", ") || "–", [(b.ages || []).length ? (b.ages || []).join(", ") + " ans" : "", b.quand, b.message ? "« " + String(b.message).slice(0, 120) + " »" : ""].filter(Boolean).join(" · ")),
          cellule(b.ville || nomDep(b.departement), b.departement), etiquette(ds.length ? ds.length + " structure" + (ds.length > 1 ? "s" : "") : "aucune", ds.length ? "ok" : "rouge"),
          cellule(st || "–"), actions([["Ouvrir", function () { qg.onglet = "fam"; qg.filtre = "toutes"; qg.sel = b.id; QG(); E.montrerOnglet("v-admin", "qg", true); }, null, "ap-fort"], ["Modifier", function () { corriger("besoins_familles", b, CHAMPS_BES); }]])];
      }));
    }
  }
  function pastillesAdmin() {
    var p = document.querySelector('[data-pastille-admin="animateurs"]'), n = aVerifierProfils().length;
    if (p) { p.hidden = !n; p.textContent = n; }
  }

  /* ---------- Séjours : ce que publient les structures, les demandes des familles, les alertes ---------- */
  var SJ = null;
  async function sejoursAdmin(recharger) {
    var c = $("ad-sejours"); if (!c) return;
    if (!SJ || recharger) {
      var d30 = new Date(); d30.setDate(d30.getDate() - 30); var j30 = d30.toISOString().slice(0, 10);
      var r = await Promise.all([E.sb.from("sejours").select("id,structure_id,slug,titre,type,age_min,age_max,statut,ville,departement,pays,cree_le,photos").order("cree_le", { ascending: false }),
        E.sb.from("sejours_dates").select("sejour_id,debut,fin,places_restantes,complet").gte("fin", new Date().toISOString().slice(0, 10)).order("debut"),
        E.sb.from("demandes_sejour").select("id,sejour_id,structure_id,statut,ouverte,cree_le,relance_famille_le").order("cree_le", { ascending: false }).limit(1000),
        E.sb.from("alertes_sejour").select("id,confirme_le,dernier_envoi,criteres").limit(5000),
        E.sb.from("stats_sejours").select("sejour_id,type,n").gte("jour", j30),
        E.sb.from("besoins_familles").select("id,departement,ages,types,quand,cree_le").order("cree_le", { ascending: false }).limit(1000),
        E.sb.from("besoins_destinataires").select("besoin_id,structure_id,ouverte,statut").limit(5000)]);
      SJ = { sejours: r[0].data || [], dates: r[1].data || [], demandes: r[2].data || [], alertes: r[3].data || [], stats: r[4].data || [], besoins: r[5].data || [], dest: r[6].data || [] };
    }
    c.textContent = "";
    var noms = {}; (D.structures || []).forEach(function (st) { noms[st.id] = st; });
    var auj = new Date().toISOString().slice(0, 10), d30 = new Date(Date.now() - 30 * 864e5).toISOString();
    var enLigne = SJ.sejours.filter(function (x) { return x.statut === "publie" && SJ.dates.some(function (d) { return d.sejour_id === x.id; }); });
    var dem30 = SJ.demandes.filter(function (d) { return d.cree_le >= d30; });
    var masquees = SJ.demandes.filter(function (d) { return !d.ouverte; });
    var sansReponse = SJ.demandes.filter(function (d) { return d.statut === "nouvelle" && (Date.now() - new Date(d.cree_le)) > 5 * 864e5; });
    var confirmees = SJ.alertes.filter(function (a) { return a.confirme_le; });
    var st30 = {}; SJ.stats.forEach(function (x) { var o = st30[x.sejour_id] = st30[x.sejour_id] || {}; o[x.type] = (o[x.type] || 0) + x.n; });
    hero(c, "Séjours", "Les séjours, ", "côté familles",
      "Ce que publient les structures (colos, mini-séjours, accueils de loisirs), les demandes de place des familles (sans leurs coordonnées) et les alertes. Les e-mails partent tout seuls : accusé de réception, nouvelle demande, alerte du jeudi, relance à 5 jours, rappel du lundi aux structures qui ont des demandes masquées.",
      [bouton("Prospection : organisateurs", "prospection", true, "avion")]);
    chiffres(c, [[fr(enLigne.length), "séjours en ligne", "rouge"], [fr(SJ.sejours.filter(function (x) { return x.statut === "brouillon"; }).length), "brouillons"],
                 [fr(dem30.length), "demandes · 30 j"], [fr(masquees.length), "demandes masquées", masquees.length ? "rouge" : null], [fr(sansReponse.length), "sans réponse depuis 5 j"],
                 [fr(SJ.besoins.length), "besoins de familles", "rouge"], [fr(SJ.besoins.filter(function (b) { return !SJ.dest.some(function (d) { return d.besoin_id === b.id; }); }).length), "besoins sans structure"],
                 [fr(confirmees.length), "alertes confirmées"], [fr(SJ.alertes.length - confirmees.length), "alertes à confirmer"]]);
    // les structures qui ont des demandes masquées : de futures clientes
    var parSt = {}; masquees.forEach(function (d) { parSt[d.structure_id] = (parSt[d.structure_id] || 0) + 1; });
    var ids = Object.keys(parSt).sort(function (a, b) { return parSt[b] - parSt[a]; });
    if (ids.length) {
      var s1 = el("p", "ap-titre-s"); s1.appendChild(el("i", "ap-dot")); s1.appendChild(document.createTextNode("Structures avec des demandes masquées · " + ids.length)); c.appendChild(s1);
      c.appendChild(el("p", "ap-petit", "Elles ont utilisé leur demande gratuite : le rappel du lundi leur propose l'abonnement ou le Pass. Un petit mot de vous en plus fait souvent la différence."));
      tableau(c, ["Structure", "Masquées", ""], ids.map(function (id) { var st = noms[id] || {};
        return [cellule(st.nom || id, [st.ville, st.email_contact].filter(Boolean).join(" · ")), String(parSt[id]),
          actions([st.email_contact ? ["Écrire", null, "mailto:" + st.email_contact + "?subject=" + encodeURIComponent(parSt[id] + " familles vous attendent sur Fil Roug'Anim")] : null, ["Espace", function () { ouvrirEspace("structure", id); }]])]; }));
    }
    // tous les séjours
    var s2 = el("p", "ap-titre-s"); s2.appendChild(el("i", "ap-dot")); s2.appendChild(document.createTextNode("Tous les séjours · " + SJ.sejours.length)); c.appendChild(s2);
    tableau(c, ["Séjour", "Structure", "Prochaine date", "30 jours", "État", ""], SJ.sejours.map(function (x) {
      var st = noms[x.structure_id] || {}, d = SJ.dates.filter(function (y) { return y.sejour_id === x.id; })[0], o = st30[x.id] || {};
      var nd = SJ.demandes.filter(function (y) { return y.sejour_id === x.id; }).length;
      var url = st.slug ? "/enfants/" + st.slug + "/" + x.slug + "/" : null;
      var etat = x.statut === "publie" ? (d ? (st.verifiee ? ["en ligne", "ok"] : ["structure à vérifier", "jaune"]) : ["sans date à venir", ""]) : x.statut === "pause" ? ["en pause", ""] : ["brouillon", ""];
      return [cellule(x.titre, x.age_min + "-" + x.age_max + " ans · " + (x.ville || x.pays) + (x.photos && x.photos.length ? "" : " · sans photo")), cellule(st.nom || "–", st.ville),
        d ? E.dateFr(d.debut) + (d.complet || d.places_restantes === 0 ? " (complet)" : "") : "–",
        cellule((o.vue || 0) + " vues", (o.demande || 0) + " demandes · " + (o.alerte || 0) + " envois d'alerte · " + nd + " au total"), etiquette(etat[0], etat[1]),
        actions([url && x.statut === "publie" ? ["Voir", null, url] : null,
          x.statut === "brouillon" ? null : [x.statut === "publie" ? "Mettre en pause" : "Remettre en ligne", async function () { var q = await E.sb.from("sejours").update({ statut: x.statut === "publie" ? "pause" : "publie" }).eq("id", x.id); if (q.error) return E.message(E.erreur(q.error), true); E.message("C'est fait. La page publique suit à la prochaine mise à jour du site."); sejoursAdmin(true); }],
          ["Espace", function () { ouvrirEspace("structure", x.structure_id); }]])];
    }));
    // ce que cherchent les parents (les alertes)
    if (SJ.alertes.length) {
      var s3 = el("p", "ap-titre-s"); s3.appendChild(el("i", "ap-dot")); s3.appendChild(document.createTextNode("Ce que cherchent les parents (alertes)")); c.appendChild(s3);
      var cpt = {}; SJ.alertes.forEach(function (a) { var k = a.criteres || {}; (k.age || []).forEach(function (v) { cpt[v + " ans"] = (cpt[v + " ans"] || 0) + 1; }); (k.periode || []).forEach(function (v) { cpt[v] = (cpt[v] || 0) + 1; }); (k.envie || []).forEach(function (v) { cpt[v] = (cpt[v] || 0) + 1; }); if (k.departement) cpt["dép. " + k.departement] = (cpt["dép. " + k.departement] || 0) + 1; });
      var pu = el("div", "ap-puces"); Object.keys(cpt).sort(function (a, b) { return cpt[b] - cpt[a]; }).slice(0, 24).forEach(function (k) { pu.appendChild(el("span", "ap-etiq", k + " · " + cpt[k])); }); c.appendChild(pu);
      c.appendChild(el("p", "ap-petit", "Utile pour la prospection : démarchez en priorité les organisateurs qui proposent ce que les parents attendent."));
    }
  }

  /* ---------- « Pros » : structures, organismes de formation et séjours, sous un même menu, avec des onglets en haut ---------- */
  function barrePros(c, actif) {
    if (!c) return;
    Array.prototype.forEach.call(c.querySelectorAll(":scope > .ap-pros-onglets"), function (x) { x.remove(); });
    var st = D.structures || [];
    var bar = el("div", "ap-pros-onglets"); bar.setAttribute("role", "tablist"); bar.setAttribute("aria-label", "Les pros");
    [["structures", "maison", "Structures", st.length], ["organismes", "livre", "Organismes de formation", ORG && ORG.suivis ? ORG.suivis.length : null],
     ["sejours", "photo", "Séjours et accueils", SJ ? SJ.sejours.length : null]].forEach(function (x) {
      var b = el("button"); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", x[0] === actif ? "true" : "false");
      b.appendChild(ic(x[1])); b.appendChild(el("span", null, x[2])); if (x[3] != null) b.appendChild(el("small", null, String(x[3])));
      b.addEventListener("click", function () { E.montrerOnglet("v-admin", x[0], true); });
      bar.appendChild(b);
    });
    c.insertBefore(bar, c.firstChild);
  }
  var _enteteStructures = enteteStructures; enteteStructures = function () { _enteteStructures(); barrePros($("ad-structures"), "structures"); };
  var _organismes = organismes; organismes = function () { _organismes.apply(null, arguments); barrePros($("ad-organismes"), "organismes"); };
  var _sejoursAdmin = sejoursAdmin; sejoursAdmin = function () { return _sejoursAdmin.apply(null, arguments).then(function (r) { barrePros($("ad-sejours"), "sejours"); return r; }); };

  window.FRA_ADMIN_PRO = {
    rendre: async function (donnees, actions) {
      D = donnees; A = actions; E = window.FRA_ESPACE;
      ["comptes", "structures", "profils", "offres", "demandes", "candidatures", "vues", "ressources", "admins"].forEach(function (k) { D[k] = D[k] || []; });
      if (!S) { S = {}; QG(); ventes(); accueil(); await toutLire(); }
      accueil(); QG(); sante(); ventes();
      membresPage(); enteteStructures(); enteteAnimateurs(); organismes(); visibilite(); provenance(); prospection();
      sejoursAdmin().catch(function (e) { console.error(e); });
      annuaires().catch(function (e) { console.error(e); }); pastillesAdmin();
      parentsAdmin().catch(function (e) { console.error(e); });
      indexation(); actualites(); contenusSite(); reseaux(); enteteGuides();
      var p = document.querySelector('[data-pastille-admin="qg"]'); var n = compte(D.demandes, function (d) { return (d.suivi || "a_traiter") === "a_traiter"; });
      if (p) { p.hidden = !n; p.textContent = n; }
    }
  };
})();

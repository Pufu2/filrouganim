/* Fil Roug'Anim : lire un CV en PDF pour pré-remplir le profil d'animateur (compte.js, « Partir de mon CV »).
   Tout se passe dans le navigateur : le texte est extrait par pdf.js (statique/js/pdfjs-4.10.38, chargé à la demande),
   puis analysé ici avec des règles simples. Rien n'est envoyé pour l'analyse.
   window.FRA_CV.lire(fichier, urlPdfjs) -> Promise(texte) ; window.FRA_CV.analyser(texte) -> { champs, trouves }.
   analyser() ne dépend pas du navigateur : il est testé avec node (module.exports). */
(function (racine) {
  "use strict";

  function sansAccents(t) { return t.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function capitale(m) { return m.charAt(0).toUpperCase() + m.slice(1).toLowerCase(); }

  // les activités et talents qu'on sait reconnaître (le mot cherché, sans accents -> ce qu'on écrit sur le profil)
  var ACTIVITES = [
    ["grands? jeux", "grands jeux"], ["jeux de societe", "jeux de société"], ["guitare", "guitare"], ["piano", "piano"], ["ukulele", "ukulélé"],
    ["batterie", "batterie"], ["chant|chorale", "chant"], ["musique", "musique"], ["theatre|impro", "théâtre"], ["danse|hip.hop|zumba", "danse"],
    ["cirque|jonglage|jongle", "cirque"], ["magie", "magie"], ["dessin|peinture|arts? plastiques?", "arts plastiques"], ["bricolage|activites manuelles|loisirs creatifs", "activités manuelles"],
    ["couture|tricot", "couture"], ["cuisine|patisserie", "cuisine"], ["photo(graphie)?\\b", "photo"], ["video|montage", "vidéo"],
    ["football|foot\\b", "football"], ["basket", "basket"], ["handball|hand\\b", "handball"], ["volley", "volley"], ["rugby", "rugby"],
    ["natation|nage\\b", "natation"], ["escalade", "escalade"], ["randonnee|rando\\b", "randonnée"], ["velo|vtt|cyclisme", "vélo"],
    ["judo|karate|boxe|arts martiaux", "arts martiaux"], ["equitation", "équitation"], ["ski\\b|snowboard", "ski"], ["tennis", "tennis"],
    ["gymnastique|\\bgym\\b", "gymnastique"], ["athletisme", "athlétisme"], ["yoga|relaxation", "relaxation"], ["jardinage|potager", "jardinage"],
    ["nature|environnement", "nature"], ["anglais", "anglais"], ["espagnol", "espagnol"], ["allemand", "allemand"], ["italien", "italien"],
    ["langue des signes|lsf\\b", "langue des signes"], ["informatique|numerique|code\\b", "numérique"], ["lecture|conte", "contes"], ["echecs", "échecs"]
  ];
  var EXPERIENCES = [
    ["petite-enfance", /maternelle|creche|petite enfance|tout.petits|3.6 ans|\b[2-5]\s?(-|a)\s?[5-6] ans|micro.creche|halte.garderie/],
    ["enfants", /accueil de loisirs|centre de loisirs|centre aere|\balsh\b|\bclsh\b|primaire|elementaire|6.1[12] ans|\b[6-8]\s?(-|a)\s?1[0-2] ans/],
    ["ados", /\bados?\b|adolescent|preado|1[1-4]\s?(-|a)\s?1[5-8] ans|espace jeunes|accueil (de )?jeunes|point jeunes/],
    ["handicap", /handicap|\bime\b|\bitep\b|\bulis\b|autis|\btsa\b|\bvao\b|sejours? adaptes?|\baesh\b|\bavs\b/],
    ["sejours", /colonie|\bcolos?\b|sejours? de vacances|sejours?\b.{0,30}(enfants|jeunes|ados)|sejours? adaptes|centre de vacances|\bcamp\b|mini.camps?/],
    ["itinerance", /itineran|camping|bivouac|sous tente/],
    ["etranger", /sejours? (a|à) l.etranger|sejour linguistique|au pair/],
    ["periscolaire", /periscolaire|garderie|cantine|pause meridienne|\btap\b|\bnap\b|temps du midi|accueil du soir|aide aux devoirs/],
    ["direction", /directeur|directrice|adjoint de direction|direction (d.un|de) (sejour|accueil|centre)/],
    ["baignade", /surveillant de baignade|surveillance de baignade|maitre.nageur|\bbnssa\b|\bbsb\b/]
  ];
  var QUALIFS = [["bsb", /\bbsb\b|surveillant de baignade/], ["bnssa", /\bbnssa\b/], ["psc1", /\bpsc\s?1\b|prevention et secours civiques/], ["pse1", /\bpse\s?1\b/],
                 ["sst", /\bsst\b|sauveteur secouriste du travail/], ["canoe", /qualification canoe|canoe.kayak/], ["voile", /qualification voile/],
                 ["escalade", /qualification escalade/], ["velo", /qualification (vtt|velo|cyclisme)/]];

  function analyser(brut) {
    var texte = String(brut || "").replace(/ /g, " ").replace(/[ \t]+/g, " ");
    var t = sansAccents(texte).toLowerCase();
    var lignes = texte.split(/\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    var champs = {}, trouves = [], m0;
    function autour(re, n) { var m = re.exec(t); return m ? t.slice(Math.max(0, m.index - (n || 70)), m.index + m[0].length + (n || 70)) : ""; }

    // le prénom : « Prénom : Inès », ou dans les premières lignes « Prénom NOM », « NOM Prénom », « PRÉNOM NOM », ou sur deux lignes (CV en colonnes)
    var PAS_PRENOM = /^(animat|direct|curriculum|vitae|profil|contact|experience|formation|competence|diplome|stagiaire|educat|moniteur|surveillant|coordinat|responsable|etudiant)/i;
    var CAP = /^[A-ZÀ-Ý][a-zà-ÿ']+(-[A-ZÀ-Ý]?[a-zà-ÿ']+)*$/, MAJ = /^[A-ZÀ-Ý][A-ZÀ-Ý'-]+$/;
    var courriel = (/([a-z0-9._%+-]+)@[a-z0-9.-]+\.[a-z]{2,}/i.exec(texte) || [, ""])[1].toLowerCase();
    function bon(m) { return m && !PAS_PRENOM.test(sansAccents(m)); }
    if ((m0 = /(?:^|\n)\s*pr[ée]nom\s*:\s*([A-ZÀ-Ý][A-Za-zÀ-ÿ'-]+)/i.exec(texte)) && bon(m0[1])) champs.prenom = capitale(m0[1]).replace(/-([a-zà-ÿ])/g, function (x, c) { return "-" + c.toUpperCase(); });
    for (var i = 0; i < Math.min(lignes.length, 6) && !champs.prenom; i++) {
      var mots = lignes[i].split(/\s+/);
      if (/\d|@|:|curriculum|\bcv\b/i.test(lignes[i])) continue;
      if (mots.length === 1 && CAP.test(mots[0]) && bon(mots[0]) && lignes[i + 1] && MAJ.test(lignes[i + 1]) && lignes[i + 1].split(/\s+/).length <= 2) { champs.prenom = mots[0]; break; }
      if (mots.length < 2 || mots.length > 5) continue;
      var maj = mots.filter(function (m) { return m.length > 1 && MAJ.test(m); });
      var cap = mots.filter(function (m) { return CAP.test(m); });
      if (maj.length && cap.length && bon(cap[0])) champs.prenom = cap[0];
      else if (cap.length === mots.length && mots.length <= 3 && i < 3 && bon(cap[0])) champs.prenom = cap[0];
      else if (maj.length === mots.length && mots.length <= 3 && i < 3 && bon(mots[0])) {
        // tout en capitales : le mot qui ouvre l'adresse e-mail, sinon le premier
        var choix = mots.filter(function (m) { var s0 = sansAccents(m).toLowerCase(); return s0.length > 1 && courriel.indexOf(s0) === 0; })[0] || mots[0];
        champs.prenom = capitale(choix).replace(/-([a-zà-ÿ])/g, function (x, c) { return "-" + c.toUpperCase(); });
      }
    }
    if (champs.prenom) trouves.push("Prénom");

    // l'âge ou la date de naissance -> l'année de naissance
    var an = new Date().getFullYear(), m;
    var MOIS = "(?:janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre|janv|fevr?|avr|juil|sept|oct|nov|dec)\\.?";
    if ((m = /\bnee? le \d{1,2}[\/. -]\d{1,2}[\/. -]((?:19|20)\d\d)/.exec(t)) || (m = /naissance\s*:?\s*\d{1,2}[\/. -]\d{1,2}[\/. -]((?:19|20)\d\d)/.exec(t))
        || (m = new RegExp("(?:\\bnee? le|naissance\\s*:?)\\s*(?:1er|\\d{1,2})\\s+" + MOIS + "\\s+((?:19|20)\\d\\d)").exec(t)) || (m = /\bnee? en ((?:19|20)\d\d)\b/.exec(t))) {
      champs.annee_naissance = +m[1];
    } else if ((m = /(?:^|\n)\s*(1[6-9]|[2-6]\d) ans\b(?=\s*(?:\n|$|[·•,|–-]))/.exec(t)) || (m = /\b(?:age|j.ai)\s*:?\s*(1[6-9]|[2-6]\d) ans\b/.exec(t)) || (m = /\s[–·|,-]\s+(1[6-9]|[2-6]\d) ans\b(?=\s*(?:\n|$|[·•,|–-]))/.exec(t))) {
      champs.annee_naissance = an - +m[1];
    }
    if (champs.annee_naissance && (champs.annee_naissance < an - 75 || champs.annee_naissance > an - 15)) delete champs.annee_naissance;
    if (champs.annee_naissance) trouves.push("Année de naissance");

    // l'e-mail
    if ((m = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.exec(texte))) { champs.email_contact = m[0].toLowerCase(); trouves.push("E-mail"); }

    // les diplômes de l'animation : en cours (stagiaire) ou obtenus
    var dip = [];
    function encours(re) { return /en cours|stagiaire|formation generale|stage pratique|a venir|approfondissement prevu|en formation|prevu|inscrit/.test(autour(re, 60)); }
    t = t.replace(/brevet d.aptitude aux fonctions d.animat(eur|rice)/g, "bafa").replace(/brevet d.aptitude aux fonctions de direct(eur|rice)/g, "bafd");
    var stagiaire = /stage pratique (a effectuer|a faire|a venir|a realiser|en cours|recherche)|(en cours de|stagiaire) bafa|bafa (en cours|stagiaire)|bafa.{0,20}formation generale|formation generale.{0,20}bafa|je recherche mon stage pratique/.test(t);
    if (/\bbafa\b/.test(t)) dip.push((stagiaire || encours(/\bbafa\b/)) && !/titulaire du bafa|bafa complet|bafa.{0,12}(obtenu|valide\b)|diplome du bafa|bafa \(?(obtenu|valide)/.test(t) ? "stagiaire-bafa" : "bafa");
    if (/\bbafd\b/.test(t)) dip.push(encours(/\bbafd\b/) && !/titulaire du bafd|bafd.{0,30}(obtenu|valide)/.test(t) ? "stagiaire-bafd" : "bafd");
    [["psc1", /\bpsc\s?1\b|prevention et secours civiques/], ["surveillant-baignade", /surveillant de baignade|\bbsb\b|\bsb\b.{0,20}baignade/],
     ["cqp-ap", /cqp\s?(ap|animateur periscolaire)/], ["cpjeps", /\bcpjeps\b/], ["bpjeps", /\bbpjeps\b/], ["dejeps", /\bdejeps\b/], ["desjeps", /\bdesjeps\b/]]
      .forEach(function (x) { if (x[1].test(t)) dip.push(x[0]); });
    if (dip.length) { champs.diplomes = dip; trouves.push("Diplômes"); }
    var q = QUALIFS.filter(function (x) { return x[1].test(t); }).map(function (x) { return { q: x[0] }; });
    if (q.length) { champs.qualifications = q; trouves.push("Qualifications"); }
    if (/permis\s?(de conduire\s?)?b\b|permis de conduire|titulaire du permis/.test(t) && !/permis.{0,15}en cours/.test(t)) { champs.permis_b = true; trouves.push("Permis B"); }
    if (/ehpad|maison de retraite|personnes agees|seniors?\b|residence autonomie/.test(t)) champs.personnes_agees = true;

    // l'expérience : publics et accueils
    var ex = EXPERIENCES.filter(function (x) { return x[1].test(t); }).map(function (x) { return x[0]; });
    if (ex.length) { champs.experiences = ex; trouves.push("Expériences"); }

    // les activités et talents
    var ac = [];
    ACTIVITES.forEach(function (x) { if (ac.length < 10 && new RegExp("\\b(" + x[0] + ")").test(t) && ac.indexOf(x[1]) < 0) ac.push(x[1]); });
    if (ac.length) { champs.activites = ac.join(", "); trouves.push("Activités"); }

    // ce qu'il cherche
    var rech = [];
    if (dip.indexOf("stagiaire-bafa") >= 0) rech.push("stage-pratique");
    if (/ete\b|juillet|aout|grandes vacances/.test(t)) rech.push("ete");
    if (/mercredis?/.test(t)) rech.push("mercredis");
    if (dip.indexOf("bafd") >= 0 || dip.indexOf("stagiaire-bafd") >= 0) rech.push("direction");
    if (/bpjeps|dejeps|cpjeps/.test(t) && /alternance|apprentissage/.test(t)) rech.push("alternance");
    if (rech.length) champs.recherche = rech;
    champs.poste_recherche = dip.indexOf("bafd") >= 0 ? "Direction de séjour ou d'accueil" : dip.indexOf("stagiaire-bafa") >= 0 ? "Stage pratique BAFA"
      : ex.indexOf("sejours") >= 0 ? "Animation en séjour de vacances" : dip.length ? "Animation en accueil de loisirs" : "";
    if (!champs.poste_recherche) delete champs.poste_recherche;

    // la présentation : le paragraphe « Profil » du CV s'il y en a un, sinon un brouillon à partir de ce qu'on a trouvé
    var pres = "";
    for (var j = 0; j < lignes.length; j++) {
      if (/^(profil|a propos|à propos|qui suis.je|presentation|présentation|objectif|mon projet)\s*:?\s*$/i.test(lignes[j])) {
        var bloc = [];
        for (var k = j + 1; k < lignes.length && bloc.join(" ").length < 600; k++) {
          if (/^[A-ZÀ-Ý\s'&-]{4,}$/.test(lignes[k]) || /^(experiences?|expériences?|formations?|diplomes|diplômes|competences|compétences)\b/i.test(lignes[k])) break;
          bloc.push(lignes[k]);
        }
        pres = bloc.join(" ").replace(/\s+/g, " ").trim();
        break;
      }
    }
    if (pres.length < 60) {
      var NOMS_EX = { "petite-enfance": "les moins de 6 ans", "enfants": "les 6-11 ans", "ados": "les ados", "handicap": "des enfants en situation de handicap",
                      "sejours": "en séjour de vacances", "itinerance": "en séjour itinérant", "etranger": "en séjour à l'étranger", "periscolaire": "en périscolaire",
                      "direction": "en poste de direction", "baignade": "en surveillance de baignade" };
      var publics = ex.filter(function (x) { return /enfance|enfants|ados|handicap/.test(x); }).map(function (x) { return NOMS_EX[x]; });
      var lieux = ex.filter(function (x) { return !/enfance|enfants|ados|handicap|baignade/.test(x); }).map(function (x) { return NOMS_EX[x]; });
      var d0 = dip[0] === "stagiaire-bafa" ? "En cours de BAFA" : dip.indexOf("bafd") >= 0 ? "Titulaire du BAFD" : dip.indexOf("bafa") >= 0 ? "Titulaire du BAFA" : "";
      var ph = [];
      if (d0) ph.push(d0 + ".");
      var ou = publics.length ? " avec " + liste(publics) : "";
      if (lieux.length) ou += (ou ? ", " : " ") + liste(lieux);
      if (ou) ph.push("J'ai déjà travaillé" + ou + ".");
      if (ac.length) ph.push("Mes activités préférées : " + ac.slice(0, 5).join(", ") + ".");
      pres = ph.join(" ");
    }
    if (pres) { champs.presentation = pres.slice(0, 1000); trouves.push("Présentation (à relire)"); }
    return { champs: champs, trouves: trouves };
  }
  function liste(l) { return l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " et " + l[l.length - 1]; }

  // le texte d'un PDF, ligne par ligne (pdf.js, sans exécuter le JavaScript ni les polices du document)
  async function lire(fichier, urlPdfjs) {
    var pdfjs = await import(urlPdfjs + "/pdf.min.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = urlPdfjs + "/pdf.worker.min.mjs";
    var doc = await pdfjs.getDocument({ data: new Uint8Array(await fichier.arrayBuffer()), isEvalSupported: false, disableFontFace: true, enableXfa: false }).promise;
    var tout = [];
    for (var n = 1; n <= Math.min(doc.numPages, 4); n++) {
      var page = await doc.getPage(n), c = await page.getTextContent(), y = null, ligne = [];
      c.items.forEach(function (it) {
        var yy = Math.round(it.transform[5]);
        if (y !== null && Math.abs(yy - y) > 3) { tout.push(ligne.join(" ")); ligne = []; }
        if (it.str.trim()) ligne.push(it.str.trim());
        y = yy;
        if (it.hasEOL) { tout.push(ligne.join(" ")); ligne = []; y = null; }
      });
      if (ligne.length) tout.push(ligne.join(" "));
    }
    return tout.join("\n");
  }

  var api = { analyser: analyser, lire: lire };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else racine.FRA_CV = api;
})(typeof window !== "undefined" ? window : this);

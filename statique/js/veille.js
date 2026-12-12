/* La veille des structures (gabarits/morceaux.html, macro veille) :
   1. les chiffres du département, lus avec compteurs_secteur() : des nombres seulement, jamais une demande ;
   2. l'inscription sans compte (inscrire_veille), confirmée par e-mail ;
   3. sur /recruter/veille/ : les liens de l'e-mail (?confirmer=<jeton>, ?arreter=<jeton>). */
(function () {
  function rpc(boite, nom, corps) {
    return fetch(boite.dataset.url + "/rest/v1/rpc/" + nom, { method: "POST", headers: { "Content-Type": "application/json", apikey: boite.dataset.cle },
      body: JSON.stringify(corps) }).then(function (x) { return x.json().then(function (j) { if (!x.ok) throw new Error(j && j.message || "erreur"); return j; }); });
  }
  function pluriel(n, un, plus) { return n > 1 ? plus : un; }

  Array.prototype.forEach.call(document.querySelectorAll("[data-veille]"), function (boite) {
    var ch = boite.querySelector("[data-compteurs]"), f = boite.querySelector("[data-veille-form]");

    function chiffres(dep) {
      if (!ch || !dep) { if (ch) ch.hidden = !dep; return; }
      ch.hidden = false;
      rpc(boite, "compteurs_secteur", { dep: dep }).then(function (c) {
        var total = 0;
        Array.prototype.forEach.call(ch.querySelectorAll("[data-k]"), function (li) {
          var n = c[li.dataset.k] || 0; total += n;
          li.querySelector("b").textContent = n;
          li.classList.toggle("veille-zero", !n);
        });
        var fr = ch.querySelector("[data-france]");
        if (!total && c.france) { fr.hidden = false; fr.textContent = "Rien encore ici ce mois-ci. En France, " + c.france + " " + pluriel(c.france, "demande attend", "demandes attendent") + " une structure en ce moment."; }
        else if (total && !c.structures) { fr.hidden = false; fr.textContent = "Aucune structure n'a encore sa page ici : la première reçoit ces demandes."; }
        else fr.hidden = true;
      }).catch(function () { ch.hidden = true; });
    }
    chiffres(boite.dataset.dep);
    if (!f) return;
    var sel = f.elements.departement;
    if (sel && sel.tagName === "SELECT") sel.addEventListener("change", function () { chiffres(sel.value); });

    var ret = f.querySelector(".veille-retour"), b = f.querySelector("button[type=submit]");
    function dire(t, ko) { ret.hidden = false; ret.textContent = t; ret.className = "veille-retour " + (ko ? "veille-ko" : "veille-ok"); }
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (f.elements.site_web.value) return;
      var email = f.elements.email.value.trim(), dep = f.elements.departement.value;
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { dire("Votre adresse e-mail semble incomplète.", true); f.elements.email.focus(); return; }
      if (!dep) { dire("Choisissez votre département.", true); return; }
      var prov = null; try { prov = localStorage.getItem("fra-provenance"); } catch (er) {}
      b.disabled = true; dire("Envoi…");
      rpc(boite, "inscrire_veille", { email: email, nom: f.elements.nom.value.trim(), type: f.elements.type.value, departement: dep,
                                      provenance: ((prov || "direct") + " · " + (f.dataset.provenance || location.pathname)).slice(0, 160) })
        .then(function (r) {
          if (r === "deja") dire("Vous êtes déjà inscrit : les chiffres de votre secteur arrivent chaque semaine.");
          else { dire("Presque fini : ouvrez l'e-mail envoyé à " + email + " et cliquez sur « Confirmer mon adresse »."); f.elements.email.value = ""; }
        })
        .catch(function (err) { var t = String(err && err.message || ""); dire(/[a-zé]/i.test(t) && t !== "erreur" && !/fetch/i.test(t) ? t : "L'inscription n'a pas marché. Réessayez dans un instant.", true); })
        .then(function () { b.disabled = false; });
    });
  });

  // la page des liens de l'e-mail
  var page = document.getElementById("veille-page");
  if (!page) return;
  var q = new URLSearchParams(location.search), conf = q.get("confirmer"), arr = q.get("arreter"), jeton = conf || arr;
  if (!jeton) return;
  var etat = document.getElementById("veille-etat"), t = document.getElementById("veille-etat-t"), p = document.getElementById("veille-etat-p");
  etat.hidden = false;
  function perdu(titre, texte) { t.textContent = titre; p.textContent = texte; }
  if (!/^[0-9a-f]{20,64}$/.test(jeton)) { perdu("Ce lien n'est pas complet", "Ouvrez-le directement depuis l'e-mail reçu, ou inscrivez-vous de nouveau sur cette page."); return; }
  rpc(page, conf ? "confirmer_veille" : "desinscrire_veille", { j: jeton }).then(function (ok) {
    if (ok === true) {
      t.textContent = conf ? "C'est confirmé !" : "Vous êtes désinscrit";
      p.textContent = conf ? "Le premier e-mail avec les chiffres de votre secteur arrive dans le quart d'heure, puis une fois par semaine. Pour lire les demandes et y répondre, créez la page de votre structure : c'est gratuit, et la première demande de votre secteur vous est offerte."
                           : "Vous ne recevrez plus ces e-mails, et votre adresse est effacée.";
      document.getElementById("veille-suite").hidden = !conf;
    } else perdu(conf ? "Ce lien a expiré" : "Rien à effacer", conf ? "Une inscription non confirmée est effacée au bout de 7 jours. Inscrivez-vous de nouveau ci-dessous." : "Cette adresse n'est déjà plus inscrite.");
  }).catch(function () { perdu("Ça n'a pas marché", "Vérifiez votre connexion et rechargez la page."); });
})();

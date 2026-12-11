/* La lettre d'information : chaque formulaire [data-lettre] (gabarits/morceaux.html, macro lettre) envoie l'adresse
   à inscrire_lettre(). La lettre n'est envoyée qu'après le clic de confirmation reçu par e-mail. */
(function () {
  Array.prototype.forEach.call(document.querySelectorAll("form[data-lettre]"), function (f) {
    var ret = f.querySelector(".lettre-retour"), b = f.querySelector("button[type=submit]");
    function dire(t, ko) { ret.hidden = false; ret.textContent = t; ret.className = "lettre-retour " + (ko ? "lettre-ko" : "lettre-ok"); }
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (f.elements.site_web.value) return;
      var email = f.elements.email.value.trim();
      var publics = Array.prototype.filter.call(f.querySelectorAll("input[name=publics]"), function (c) { return c.checked; }).map(function (c) { return c.value; });
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { dire("Votre adresse e-mail semble incomplète.", true); f.elements.email.focus(); return; }
      if (!publics.length) { dire("Choisissez au moins une lettre : animateurs ou structures.", true); return; }
      b.disabled = true; dire("Envoi…");
      fetch(f.dataset.url + "/rest/v1/rpc/inscrire_lettre", { method: "POST", headers: { "Content-Type": "application/json", apikey: f.dataset.cle },
        body: JSON.stringify({ email: email, publics: publics, provenance: f.dataset.provenance || location.pathname }) })
        .then(function (x) { return x.json().then(function (j) { if (!x.ok) throw new Error(j && j.message || "erreur"); return j; }); })
        .then(function (r) {
          if (r === "deja") dire("Vous êtes déjà inscrit : à très vite dans votre boîte mail.");
          else { dire("Presque fini : ouvrez l'e-mail que nous venons d'envoyer à " + email + " et cliquez sur « Confirmer mon inscription »."); f.elements.email.value = ""; }
        })
        .catch(function (err) { var t = String(err && err.message || ""); dire(/[a-zé]/i.test(t) && t !== "erreur" && !/fetch/i.test(t) ? t : "L'inscription n'a pas marché. Réessayez dans un instant.", true); })
        .then(function () { b.disabled = false; });
    });
  });
})();

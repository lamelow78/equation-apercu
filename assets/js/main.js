/* EQUATION B&C — scripts du site (sans dépendance) */
(function () {
  'use strict';
  document.documentElement.classList.add('js');

  /* ---------- En-tête : toujours présent, sauf pendant que le film se déroule ---------- */
  var entete = document.querySelector('.entete'), film = document.querySelector('[data-film]');
  if (film) {
    var ranger = function () {
      var r = film.getBoundingClientRect();
      entete.classList.toggle('rangee', film.classList.contains('actif') && r.top < -40 && r.bottom > window.innerHeight + 2);
    };
    window.addEventListener('scroll', ranger, { passive: true });
    window.addEventListener('resize', ranger);
    window.addEventListener('load', ranger);
  }
  /* ---------- Menu mobile ---------- */
  var menu = document.getElementById('menu');
  var burger = document.querySelector('.burger');
  if (menu && burger) {
    var fermer = menu.querySelector('.menu__fermer');
    var ouvrir = function (etat) {
      menu.classList.toggle('ouvert', etat);
      menu.setAttribute('aria-hidden', String(!etat));
      menu.inert = !etat;
      burger.setAttribute('aria-expanded', String(etat));
      document.body.style.overflow = etat ? 'hidden' : '';
      document.querySelectorAll('main, footer, .entete').forEach(function (el) { el.inert = etat; });
      (etat ? fermer : burger).focus();
    };
    menu.inert = true;
    burger.addEventListener('click', function () { ouvrir(true); });
    fermer.addEventListener('click', function () { ouvrir(false); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) { ouvrir(false); } });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('ouvert')) { ouvrir(false); }
    });
  }

  /* ---------- Horaires : ouvert / fermé (heure de Paris) ---------- */
  // Lundi à vendredi, 8 h – 18 h. 0 = dimanche.
  var HORAIRES = { 1: [8, 18], 2: [8, 18], 3: [8, 18], 4: [8, 18], 5: [8, 18] };
  var maintenant = (function () {
    try {
      var p = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
      var jours = { 'dim.': 0, 'lun.': 1, 'mar.': 2, 'mer.': 3, 'jeu.': 4, 'ven.': 5, 'sam.': 6 };
      var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
      return { jour: jours[o.weekday], heure: parseInt(o.hour, 10) + parseInt(o.minute, 10) / 60 };
    } catch (e) { var d = new Date(); return { jour: d.getDay(), heure: d.getHours() + d.getMinutes() / 60 }; }
  })();
  var plage = HORAIRES[maintenant.jour];
  var ouvert = !!plage && maintenant.heure >= plage[0] && maintenant.heure < plage[1];
  document.querySelectorAll('[data-statut]').forEach(function (el) {
    el.textContent = ouvert ? 'Ouvert jusqu’à ' + plage[1] + ' h' : 'Fermé actuellement';
    el.classList.toggle('ouvert', ouvert);
  });

  /* ---------- Formulaire de contact ---------- */
  var form = document.querySelector('[data-formulaire]');
  if (form) {
    var debut = form.querySelector('[name="t"]');
    if (debut) { debut.value = String(Math.floor(Date.now() / 1000)); }
    var msg = form.querySelector('.message-form');
    var verifs = {
      nom: function (v) { return v.trim().length >= 2 ? '' : 'Indiquez votre nom.'; },
      telephone: function (v) {
        var n = v.replace(/[\s.\-()]/g, '');
        if (!n) { return ''; }
        return /^(\+33|0033|0)[1-9]\d{8}$/.test(n) ? '' : 'Ce numéro ne semble pas valide (ex. 06 12 34 56 78).';
      },
      email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Indiquez une adresse e-mail valide.'; },
      message: function (v) { return v.trim().length >= 10 ? '' : 'Décrivez votre projet en quelques mots.'; }
    };
    var verifier = function (champ) {
      var f = verifs[champ.name]; if (!f) { return true; }
      var err = f(champ.value);
      var zone = document.getElementById('err-' + champ.name);
      champ.setAttribute('aria-invalid', err ? 'true' : 'false');
      if (zone) { zone.textContent = err; }
      return !err;
    };
    Object.keys(verifs).forEach(function (nom) {
      var c = form.elements[nom]; if (!c) { return; }
      c.addEventListener('blur', function () { if (c.value) { verifier(c); } });
      c.addEventListener('input', function () { if (c.getAttribute('aria-invalid') === 'true') { verifier(c); } });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      msg.textContent = ''; msg.className = 'message-form';
      var premier = null;
      Object.keys(verifs).forEach(function (nom) {
        var c = form.elements[nom];
        if (c && !verifier(c) && !premier) { premier = c; }
      });
      var rgpd = form.elements.consentement;
      var errRgpd = document.getElementById('err-consentement');
      if (rgpd && !rgpd.checked) {
        errRgpd.textContent = 'Merci de cocher cette case pour que nous puissions vous répondre.';
        if (!premier) { premier = rgpd; }
      } else if (errRgpd) { errRgpd.textContent = ''; }
      if (premier) { premier.focus(); return; }

      var bouton = form.querySelector('[type=submit]');
      var texte = bouton.innerHTML;
      bouton.disabled = true; bouton.textContent = 'Envoi en cours…';
      var echec = function (t) {
        msg.className = 'message-form ko';
        msg.textContent = t || 'L’envoi n’a pas abouti. Appelez-nous au 01 80 28 12 47 ou écrivez à contact@equation-bc.fr.';
        bouton.disabled = false; bouton.innerHTML = texte;
      };
      if (form.hasAttribute('data-apercu')) {
        msg.className = 'message-form ko'; msg.style.background = '#eaf3ec'; msg.style.color = '#1e5c37';
        msg.textContent = 'Version d’aperçu : le formulaire fonctionnera une fois le site mis en ligne. Aucune donnée n’a été envoyée.';
        bouton.disabled = false; bouton.innerHTML = texte; return;
      }
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
        .then(function (rep) { if (rep && rep.ok) { window.location.href = 'merci.html'; } else { echec(rep && rep.erreur); } })
        .catch(function () { echec('Connexion impossible. Appelez-nous au 01 80 28 12 47 ou écrivez à contact@equation-bc.fr.'); });
    });
  }

  /* ---------- Année du pied de page ---------- */
  document.querySelectorAll('[data-annee]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();

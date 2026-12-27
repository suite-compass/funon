/* menu.js — l'écran d'ouverture : une carte par jeu, avec une image, un nom et
   une phrase. On touche une carte, le jeu s'ouvre. Rien d'autre à choisir ici.
   Le même menu que dans Meet'On et Read'On.

   Chaque jeu déclare lui-même ce qu'il montre, dans Jeux.<clé> :
   nom, description et image().

   Les images sont dessinées par le code. Paires est le seul jeu qui demande
   ses images à ARASAAC, et seulement quand on l'ouvre : le menu ne doit rien
   demander à sa place. */
(function (global) {
  'use strict';

  const $ = id => document.getElementById(id);
  const L = 480, H = 340;               /* le repère de toutes les images */
  let cles = [], choisir = () => {}, avant = () => {};

  function el(nom, classe, texte) {
    const e = document.createElement(nom);
    if (classe) e.className = classe;
    if (texte !== undefined) e.textContent = texte;
    return e;
  }

  /* Deux façons de dessiner une image, dans le même repère de 480 × 340 :
     un canevas, pour les jeux qui savent déjà peindre leurs pièces, ou un
     SVG. La toile est deux fois plus fine que le repère, pour rester nette. */
  function toile(peindre) {
    const e = el('span', 'illustration'), cv = el('canvas');
    cv.width = L * 2; cv.height = H * 2;
    const c = cv.getContext('2d');
    c.scale(2, 2);
    peindre(c);
    e.append(cv);
    return e;
  }
  function trace(dedans) {
    const e = el('span', 'illustration');
    e.innerHTML = '<svg viewBox="0 0 ' + L + ' ' + H + '" aria-hidden="true" focusable="false">' + dedans + '</svg>';
    return e;
  }

  function carte(cle) {
    const jeu = Jeux[cle], li = el('li', 'menu-carte');
    const b = el('button', 'menu-ouvrir'), image = el('span', 'menu-image'), textes = el('span', 'menu-textes');
    b.type = 'button';
    b.dataset.cle = cle;
    image.append(jeu.image());
    image.setAttribute('aria-hidden', 'true');
    textes.append(el('strong', 'menu-nom', jeu.nom), ' ', el('span', 'menu-phrase', jeu.description));
    b.append(image, textes);
    b.addEventListener('click', () => choisir(cle));

    const h = el('button', 'haut-parleur');
    h.type = 'button';
    h.innerHTML = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z M15.5 9.5a3.6 3.6 0 0 1 0 5 M18.3 6.8a7.4 7.4 0 0 1 0 10.4"/></svg>';
    h.setAttribute('aria-label', 'Écouter : ' + jeu.nom);
    h.addEventListener('click', () => {
      taire();
      li.classList.add('lue');
      /* « true » : on vient de le demander, même si les annonces du métro
         sont réglées sur le carillon. */
      Voix.dire(jeu.nom + '. ' + jeu.description, true, () => li.classList.remove('lue'));
    });
    li.append(b, h);
    return li;
  }

  function taire() {
    Voix.taire();
    document.querySelectorAll('.menu-carte.lue').forEach(e => e.classList.remove('lue'));
  }

  /* Sans voix, « Écouter » s'en va : tout est écrit et dessiné. */
  function majVoix() { $('menu').dataset.voix = Voix.disponible() && !Reglages.courant().coupe ? 'oui' : 'non'; }

  function ouvert() { return !$('menu').hidden; }

  function basculer(oui) {
    taire();
    majVoix();
    $('menu').hidden = !oui;
    $('scene').hidden = oui;
    $('btn-logo').disabled = oui;
    document.body.classList.toggle('au-menu', oui);
  }

  function montrer(reprise) {
    basculer(true);
    if (!$('menu-cartes').children.length) $('menu-cartes').append(...cles.map(carte));
    Reperes.reprise(reprise);
    $('menu').scrollTop = 0;
  }

  function revenir() {
    montrer(avant());
    $('titre-menu').focus({ preventScroll: true });
  }

  function brancher(liste, faire, quitter) {
    cles = liste;
    choisir = faire;
    avant = quitter;
    $('btn-logo').addEventListener('click', revenir);
    Voix.auChangement(majVoix);
    document.addEventListener('visibilitychange', () => { if (document.hidden && ouvert()) taire(); });
  }

  global.Menu = { brancher, montrer, majVoix, fermer: () => basculer(false), ouvert, toile, trace };
})(window);

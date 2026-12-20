(function () {
    'use strict';

    var racine = document.querySelector('[data-guide]');
    if (!racine) { return; }

    var cadre = racine.querySelector('[data-guide-cadre]');
    var piste = racine.querySelector('[data-guide-piste]');
    var barre = racine.querySelector('[data-guide-barre]');
    var essayer = racine.querySelector('[data-guide-ouvrir]');
    var mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)');

    var distance = 0;
    var attente = false;

    /* Bouton « Essayer » : seulement si l'assistant est présent sur la page */
    var boutonAssistant = document.getElementById('assistant-bouton');
    if (essayer && boutonAssistant) {
        essayer.hidden = false;
        essayer.addEventListener('click', function () { boutonAssistant.click(); });
    }

    function mesurer() {
        if (mouvementReduit.matches) {
            racine.classList.remove('guide--pin');
            racine.style.height = '';
            piste.style.transform = '';
            piste.tabIndex = 0;
            piste.setAttribute('aria-label', 'Étapes d\'utilisation de l\'assistant, défilement horizontal');
            return;
        }
        piste.removeAttribute('tabindex');
        piste.removeAttribute('aria-label');
        racine.classList.add('guide--pin');
        distance = Math.max(0, piste.offsetWidth - cadre.clientWidth);
        if (distance === 0) {
            racine.classList.remove('guide--pin');
            racine.style.height = '';
            piste.style.transform = '';
            return;
        }
        racine.style.height = (cadre.offsetHeight + distance) + 'px';
        mettreAJour();
    }

    function mettreAJour() {
        attente = false;
        if (!racine.classList.contains('guide--pin')) { return; }
        var total = racine.offsetHeight - cadre.offsetHeight;
        var haut = racine.getBoundingClientRect().top;
        var progression = total > 0 ? Math.min(1, Math.max(0, -haut / total)) : 0;
        piste.style.transform = 'translate3d(' + (-progression * distance) + 'px,0,0)';
        if (barre) { barre.style.transform = 'scaleX(' + progression + ')'; }
    }

    function auDefilement() {
        if (!attente) {
            attente = true;
            window.requestAnimationFrame(mettreAJour);
        }
    }

    window.addEventListener('scroll', auDefilement, { passive: true });
    window.addEventListener('resize', mesurer);
    window.addEventListener('load', mesurer);
    if (mouvementReduit.addEventListener) {
        mouvementReduit.addEventListener('change', mesurer);
    }
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(mesurer);
    }
    mesurer();
})();
/* static/js/theme.js — bascule sombre / clair, mémorisée dans le navigateur.
   Charger avec <script src="{% static 'js/theme.js' %}" defer></script> */
(function () {
  var racine = document.documentElement;
  var bouton = document.getElementById('theme-toggle');

  function themeActuel() {
    return racine.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }

  function appliquer(theme) {
    racine.setAttribute('data-theme', theme);
    try { localStorage.setItem('theme', theme); } catch (e) {}
    if (bouton) {
      bouton.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
      bouton.setAttribute('aria-label',
        theme === 'light' ? 'Passer au thème sombre' : 'Passer au thème clair');
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#ECE8E3' : '#1E1714');
  }

  appliquer(themeActuel());

  if (bouton) {
    bouton.addEventListener('click', function () {
      appliquer(themeActuel() === 'light' ? 'dark' : 'light');
    });
  }
})();
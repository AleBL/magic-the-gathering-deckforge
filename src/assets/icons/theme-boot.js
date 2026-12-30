// Runs before the first paint, with the choices useDarkMode and deskColor.ts make once the app is up.
// A file of its own because the desktop app's CSP allows no inline script.
(function () {
  var root = document.documentElement;
  var stored = localStorage.getItem('deckforge_dark_mode');
  var isDark = stored === null ? matchMedia('(prefers-color-scheme: dark)').matches : stored === 'true';
  root.classList.toggle('dark', isDark);
  root.dataset.desk = localStorage.getItem('deckforge_desk_color') || 'green';
})();

// Aplica o tema salvo antes da primeira pintura (evita o "flash" de tema errado).
(function () {
  try {
    var stored = localStorage.getItem('bs.theme');
    if (stored === 'light' || stored === 'dark') {
      document.documentElement.dataset.theme = stored;
      document.documentElement.style.colorScheme = stored;
    }
  } catch (error) {
    /* ignore storage access errors */
  }
})();

// MathJax skips every .label, and the theme typesets only the labels of its backdrops, surfaces, and bundles.
// the labels with a formula of the diagram of media/cr3bp-frame.js are typeset here in the same way, once
// theme/beeson.js, loaded before this file, has set window.Beeson, and again in the copies of the slides that
// reveal.js makes for the steps of the print view
(() => {
  const typesetLabels = () => {
    for (const label of document.querySelectorAll('.cr3bp-frame .label')) {
      if (label.textContent.includes('\\(')) window.Beeson?.typesetLabel(label);
    }
  };
  document.addEventListener('DOMContentLoaded', typesetLabels);
  document.querySelector('.reveal')?.addEventListener('pdf-ready', typesetLabels);
})();

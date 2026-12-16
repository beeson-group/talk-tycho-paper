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
  // the scenes of a slide, in the slide and in the frame of the ephemeris
  const scenesOf = slide => [...slide?.querySelectorAll('tycho-viewer, iframe') ?? []].map(el => el.localName === 'iframe' ? el.contentDocument?.querySelector('tycho-viewer') : el).filter(Boolean);
  // a viewer without kiosk or autoplay is paused until Play is clicked, and a click on stage is one more
  // thing to forget. the clock of a scene is thus started once its slide is shown and its arrays are read
  function startClocks(slide) {
    if (Reveal.isPrintView()) return;
    for (const viewer of scenesOf(slide)) {
      const start = () => {
        if (Reveal.getCurrentSlide() !== slide) return;
        if ((viewer.state ?? null) === null) setTimeout(start, 50);
        else viewer.play();
      };
      start();
    }
  }
  function showEphemeris({ currentSlide, previousSlide }) {
    for (const viewer of scenesOf(previousSlide)) viewer.pause();
    startClocks(currentSlide);
    const ephemeris = document.getElementById('ephemeris');
    if (!ephemeris) return;
    const slide = ephemeris.closest('section');
    if (slide === previousSlide) ephemeris.querySelector('iframe')?.blur();
    if (ephemeris.firstElementChild || (slide !== currentSlide && slide.previousElementSibling !== currentSlide && !Reveal.isPrintView())) return;
    const frame = document.createElement('iframe');
    frame.title = 'Solar system ephemeris';
    frame.addEventListener('load', () => {
      const inner = frame.contentDocument;
      const viewer = inner?.querySelector('tycho-viewer');
      if (!viewer) return;
      const theme = () => viewer.setAttribute('theme', document.documentElement.dataset.theme);
      theme();
      startClocks(slide);
      document.addEventListener('beeson:theme', theme);
      inner.addEventListener('keydown', event => {
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (!['ArrowRight', 'ArrowLeft', 'PageDown', 'PageUp'].includes(event.key)) return;
        if (event.composedPath().some(node => node.matches?.('input, select, textarea, [contenteditable], [role="slider"], [role="tablist"], [role="menu"], [role="dialog"]'))) return;
        event.preventDefault();
        event.stopPropagation();
        if (event.key === 'ArrowRight' || event.key === 'PageDown') Reveal.next();
        else Reveal.prev();
      }, { capture: true });
    });
    frame.srcdoc = window.solarEphemeris;
    ephemeris.append(frame);
  }
  Reveal.on('ready', showEphemeris);
  Reveal.on('slidechanged', showEphemeris);
})();

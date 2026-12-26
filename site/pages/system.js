/* The one live control on the design system page. */
(() => {
  'use strict';
  const sample = document.getElementById('sample'), toggle = document.getElementById('toggle'), text = sample.textContent;
  toggle.onclick = () => {
    const shared = sample.dataset.withheld === undefined;
    if (shared) Gina.withhold(sample, 'not sent'); else Gina.reveal(sample, text);
    toggle.textContent = shared ? 'Share the note' : 'Withhold the note';
  };
})();

/* Executive brief. Illustrative story, no customer data. */
(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const slides = [
    {name: 'Inquiry', topic: 'An independent print shop', title: 'Who’s still waiting for a reply?', summary: 'A customer asked for a quote. The message reached the shop, but no one answered.', kind: 'Illustrative request', state: 'waiting', quote: '“Can you print our team shirts by Friday?”', note: 'All it needed was a reply.'},
    {name: 'Handoff', topic: 'A possible explanation', title: 'Where did the request stall?', summary: 'Say the quote needs a price exception. Reminding the sales rep won’t help if the owner holds the decision.', kind: 'Illustrative handoff', state: 'waiting', quote: 'The quote is waiting for a price review.', note: 'The shop manager decides.'},
    {name: 'Review', topic: 'Proposed workflow', title: 'Give the owner one clear decision.', summary: 'Gina would gather the policy and the request, point out what’s missing and prepare a draft.', kind: 'Example draft', state: 'review', quote: '“What quantities and sizes do you need?”', note: 'The owner can edit, approve or decline. Nothing is sent automatically.'},
    {name: 'Control', topic: 'Local approval simulation', title: 'What if access changes after the yes?', summary: 'Before creating the approved task, Gina checks the exact wording and the current permissions again.', kind: 'Simulated outcome', state: 'blocked', quote: 'Permission to create the task was revoked.', note: 'No task was created. An approval can’t restore access.'},
    {name: 'Pilot', topic: 'Workflow audit', title: 'Start with one customer journey.', summary: 'Pick a channel and agree on what counts as a reply. Measure waiting time and false alerts before expanding.', kind: 'Proposed deliverables', state: 'listening', quote: 'A handoff map, documented gaps and a pilot plan.', note: 'You review the scope, timeline and fee before committing.'},
  ];
  let at = 0;
  const tabs = slides.map((s, i) => Object.assign(document.createElement('button'), {type: 'button', textContent: s.name, onclick: () => show(i)}));
  by('chapters').append(...tabs);
  function show(i, focus) {
    at = Math.max(0, Math.min(i, slides.length - 1));
    const slide = slides[at];
    for (const id of ['topic', 'title', 'summary', 'kind', 'quote', 'note']) by(id).textContent = slide[id];
    by('state').dataset.state = slide.state; by('state').textContent = Gina.STATES[slide.state];
    Gina.show(by('face'), slide.state);
    by('count').textContent = `${at + 1} of ${slides.length}`;
    by('prev').disabled = at === 0;
    by('next').textContent = at === slides.length - 1 ? 'See the audit' : 'Next';
    tabs.forEach((tab, n) => n === at ? tab.setAttribute('aria-current', 'step') : tab.removeAttribute('aria-current'));
    if (focus) by('title').focus({preventScroll: true});
  }
  by('prev').onclick = () => show(at - 1, true);
  by('next').onclick = () => at === slides.length - 1 ? location.assign('index.html#audit') : show(at + 1, true);
  addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey || event.target.closest('input,textarea')) return;
    if (event.key === 'ArrowRight') show(at + 1);
    if (event.key === 'ArrowLeft') show(at - 1);
  });
  show(0);
})();

/* Gina's desk. Four fictional requests, no network calls. */
(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const el = (tag, props = {}, ...kids) => { const node = Object.assign(document.createElement(tag), props); node.append(...kids); return node; };
  const NOTE = 'Comparing two suppliers.';
  const requests = [
    {name: 'Orchard Supply call', state: 'listening', line: 'she can read all of it.', from: 'Maya, sales rep', ask: 'What should I know before I call Orchard Supply?', check: 'Checked Maya’s access to 4 fields', title: 'Maya can read these',
      fields: [['Industry', 'Grocery wholesale'], ['Open order', '40 crates, due Friday'], ['Renewal', 'March 12'], ['Private note', NOTE]], access: true},
    {name: 'Friday delivery task', state: 'review', line: 'I wrote a draft. your call.', from: 'Maya, sales rep', ask: 'Remind us to confirm Friday’s delivery.', check: 'Draft ready. Nothing has been created', title: 'Call Orchard Supply to confirm Friday’s delivery.', step: 'draft'},
    {name: 'Riverside discount', state: 'waiting', line: 'still waiting for Theo.', from: 'Maya, sales rep', ask: 'Can we offer Riverside 5% off?', check: 'Sent to Theo, account owner. No answer yet', title: 'Nothing runs until Theo answers.', text: 'Silence isn’t a yes. The draft stays here until he decides or it expires.'},
    {name: 'Price list export', state: 'blocked', line: 'not this one.', from: 'Maya, sales rep', ask: 'Export the full price list for me.', check: 'Maya can’t export price lists', title: 'No file was created.', text: 'Gina couldn’t confirm access, so nothing left the CRM. An admin can change Maya’s access.'},
  ];
  let current = 0;

  function mood({state, line}) {
    Gina.show(by('gina'), state);
    by('state').dataset.state = state; by('state').textContent = Gina.STATES[state];
    by('line').textContent = line;
    const badge = tabs[current].querySelector('.state');
    badge.dataset.state = state; badge.textContent = Gina.STATES[state];
  }
  const tabs = requests.map((item, i) => {
    const badge = el('span', {className: 'state', textContent: Gina.STATES[item.state]});
    badge.dataset.state = item.state;
    return el('button', {type: 'button', onclick: () => open(i)}, el('span', {textContent: item.name}), badge);
  });
  by('queue').append(...tabs);

  function record(item) {
    const list = el('dl', {className: 'fields'}, ...item.fields.map(([name, value]) => el('div', {}, el('dt', {textContent: name}), el('dd', {textContent: value}))));
    const note = list.lastElementChild.lastElementChild;
    const input = el('input', {type: 'checkbox', checked: item.access});
    input.setAttribute('role', 'switch');
    if (!item.access) Gina.withhold(note, 'not sent');
    input.onchange = () => {
      item.access = input.checked;
      if (item.access) Gina.reveal(note, NOTE); else Gina.withhold(note, 'not sent');
      Object.assign(item, item.access ? {state: 'listening', line: 'she can read all of it.'} : {state: 'blocked', line: 'I kept the note out.'});
      by('pane').querySelector('.checked').textContent = item.access ? 'Checked Maya’s access to 4 fields' : 'Checked again. Shared 3 fields, withheld 1';
      mood(item);
    };
    return [list, el('label', {className: 'switch'}, 'Maya can read the private note', input)];
  }
  const steps = {
    draft: {marks: ['now'], text: 'Theo owns the account, so he decides.', actions: [['Approve as Theo', 'approved'], ['Decline', 'declined']]},
    approved: {marks: ['done', 'done', 'now'], state: 'approved', line: 'got it. one last look.', check: 'Approved by Theo. Not created yet', text: 'Theo approved this exact wording. Gina still has to check access once more.', actions: [['Run the last check', 'created']]},
    created: {marks: ['done', 'done', 'done', 'done'], state: 'closed', line: 'all done.', check: 'Access confirmed', text: 'In a live setup, this is when the task would be created, once.', actions: [['Start over', 'draft']]},
    declined: {marks: ['done', 'stop'], state: 'closed', line: 'okay. closed.', check: 'Declined by Theo', text: 'No task was created. A new draft would need its own approval.', actions: [['Start over', 'draft']]},
  };
  function task(item) {
    const step = steps[item.step];
    const ladder = el('ol', {className: 'ladder'}, ...['Draft', 'Approved by Theo', 'Access checked again', 'Task created'].map((name, i) => {
      const li = el('li', {textContent: name}); li.dataset.step = step.marks[i] || ''; return li;
    }));
    const actions = el('div', {className: 'row'}, ...step.actions.map(([name, next], i) => el('button', {type: 'button', className: i || next === 'draft' ? 'btn outline' : 'btn', textContent: name, onclick: () => {
      const to = steps[next];
      Object.assign(item, {step: next, state: to.state || 'review', line: to.line || 'I wrote a draft. your call.', check: to.check || 'Draft ready. Nothing has been created'});
      open(current); by('pane').querySelector('.btn').focus({preventScroll: true});
    }})));
    return [ladder, el('p', {textContent: step.text}), actions];
  }
  function open(i) {
    current = i;
    const item = requests[i];
    tabs.forEach((tab, n) => n === i ? tab.setAttribute('aria-current', 'true') : tab.removeAttribute('aria-current'));
    by('pane').replaceChildren(
      el('p', {className: 'note asked'}, el('small', {textContent: item.from}), item.ask),
      el('p', {className: 'checked', textContent: item.access === false ? 'Checked again. Shared 3 fields, withheld 1' : item.check}),
      el('h3', {textContent: item.title}));
    by('pane').append(...(item.fields ? record(item) : item.step ? task(item) : [el('p', {textContent: item.text})]));
    mood(item);
  }
  open(0);
})();

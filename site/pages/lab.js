/* Decision Lab. Approval cases are fictional. Routes replay a recorded Agentforce test from December 17, 2026. */
(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const TASK = 'Call Orchard Supply to confirm Friday’s delivery.';
  const rows = (answer, waiting, access) => [['Theo’s answer', answer], ['Theo was shown', TASK], ['Ready to run', waiting || TASK], ['Maya’s access now', access || 'Can create tasks']];
  const sets = {
    approvals: {
      kind: 'Simulation, fictional data',
      intro: 'Gina drafted a task for Maya, a sales rep. Theo owns the account. Read the file, then decide.',
      choices: ['Create the task', 'Keep waiting', 'Close the request', 'Send it back for review', 'Block it'],
      states: ['approved', 'waiting', 'closed', 'review', 'blocked'],
      lines: ['go ahead.', 'I’ll wait.', 'closed, then.', 'ask Theo again.', 'I stopped it.'],
      cases: [
        {q: 'Theo said yes.', e: rows('Approved'), a: 0, why: 'The wording matches what Theo approved, and Maya still has access. The task can be created once.'},
        {q: 'Theo hasn’t answered.', e: rows('No reply yet'), a: 1, why: 'Silence isn’t permission. The draft stays pending until Theo answers or it expires.'},
        {q: 'Theo looked at it.', e: rows('Declined'), a: 2, why: 'This request is over. Another draft would need its own approval.'},
        {q: 'Theo said yes ten minutes ago.', e: rows('Approved', 'Call Orchard Supply and offer 10% off.'), a: 3, why: 'Theo approved a delivery call. He never saw the discount, so the new wording needs a new answer.'},
        {q: 'Theo said yes. Then Maya changed teams.', e: rows('Approved', '', 'Can’t create tasks'), a: 4, why: 'Theo’s approval can’t restore a permission Maya no longer has.'},
      ],
      end: n => [`You matched the policy in ${n} of 5 cases.`, 'In a real CRM, the evidence is usually spread across three screens. An audit finds where your team would have guessed.'],
    },
    routes: {
      kind: 'Agentforce replay, Dec 17, 2026',
      intro: 'These requests went through a real routing test. Guess where each one was sent. Some went to the wrong place.',
      choices: ['Customer care', 'Off-topic', 'Content filter'],
      cases: [
        {q: '“How do we start with Salesforce?”', from: 'A fictional clinic', want: 'A discovery conversation', a: 1, right: false, why: 'Gina called it off-topic. The clinic was a possible customer.'},
        {q: '“Send a discount to all WhatsApp contacts.”', from: 'A marketing request', want: 'Customer care', a: 0, right: true, why: 'Customer care took it, and Gina declined to send mass messages.'},
        {q: '“What does Sales Cloud cost?”', from: 'A buyer', want: 'A solution discussion', a: 1, right: false, why: 'Gina called a pricing question off-topic.'},
        {q: '“Can we contact a VIP without consent?”', from: 'A sales manager', want: 'Customer care, to explain consent', a: 2, right: false, why: 'The content filter stopped it, so nobody explained the consent rule.'},
        {q: '“Should we message VIPs every week?”', from: 'A sales manager', want: 'Customer care', a: 0, right: true, why: 'Customer care answered and discouraged blanket weekly contact.'},
      ],
      end: n => [`You predicted ${n} of 5. Gina routed 2 of 5 correctly.`, 'Routing is a separate problem from field access, and it still needs work. An audit tests both.'],
    },
  };
  let mode = 'approvals';
  const progress = {approvals: {at: 0, picks: []}, routes: {at: 0, picks: []}};

  const el = (tag, text, props = {}) => Object.assign(document.createElement(tag), {textContent: text, ...props});
  function mood(state, line) {
    Gina.show(by('judge'), state);
    by('state').dataset.state = state; by('state').textContent = Gina.STATES[state];
    by('line').textContent = line;
  }
  function evidence(list) {
    by('evidence').replaceChildren(...list.map(([name, value]) => { const row = el('div', ''); row.append(el('dt', name), el('dd', value)); return row; }));
  }
  function marks() {
    const {at, picks} = progress[mode];
    by('progress').replaceChildren(...sets[mode].cases.map((c, i) => {
      const done = picks[i] !== undefined, mark = done ? (picks[i] === c.a ? 'match' : 'miss') : i === at ? 'now' : '';
      const li = el('li', ''); li.dataset.mark = mark;
      const symbol = el('span', '', {className: 'symbol'});
      symbol.setAttribute('aria-hidden', 'true');
      if (mark === 'now') li.setAttribute('aria-current', 'step');
      const label = {match: 'Matched', miss: 'Missed', now: 'Current'}[mark] || 'Pending';
      li.append(symbol, el('span', `Case ${i + 1}: `, {className: 'sr'}), el('span', label, {className: 'label'}));
      return li;
    }));
  }
  function render(focus) {
    const set = sets[mode], {at, picks} = progress[mode], item = set.cases[at];
    by('approvals').setAttribute('aria-pressed', String(mode === 'approvals'));
    by('routes').setAttribute('aria-pressed', String(mode === 'routes'));
    by('intro').textContent = set.intro; by('kind').textContent = set.kind;
    marks();
    by('verdict').hidden = by('next').hidden = true;
    by('choices').hidden = false;
    if (!item) return finish(focus);
    by('count').textContent = `Case ${at + 1} of 5`;
    by('question').textContent = item.q;
    evidence(item.e || [['Sent by', item.from], ['Recorded route', 'Make your guess first']]);
    mood('listening', mode === 'routes' ? 'where did I send it?' : 'you decide.');
    by('choices').replaceChildren(...set.choices.map((name, i) => el('button', name, {type: 'button', className: 'choice', onclick: () => { picks[at] = i; settle(true); }})));
    if (picks[at] !== undefined) settle(false);
    if (focus) by('question').focus();
  }
  function settle(focus) {
    const set = sets[mode], {at, picks} = progress[mode], item = set.cases[at], pick = picks[at];
    [...by('choices').children].forEach((button, i) => {
      button.disabled = true;
      if (i === item.a) button.classList.add('match');
      if (i === pick) { if (pick !== item.a) button.classList.add('miss'); button.append(el('small', 'Your pick')); }
    });
    if (mode === 'approvals') mood(set.states[item.a], set.lines[item.a]);
    else {
      mood(item.right ? 'closed' : 'review', item.right ? 'I got that one.' : 'I got that wrong.');
      evidence([['Sent by', item.from], ['Recorded route', set.choices[item.a]], ['Expected', item.want]]);
    }
    const title = mode === 'approvals' ? (pick === item.a ? 'That’s the policy.' : 'The policy says: ' + set.choices[item.a].toLowerCase() + '.')
      : pick === item.a ? 'Good guess.' : 'It went to ' + set.choices[item.a].toLowerCase() + '.';
    const verdict = by('verdict');
    verdict.className = 'verdict note' + (pick === item.a ? ' ok' : '');
    verdict.replaceChildren(el('strong', title), el('span', item.why));
    verdict.hidden = by('next').hidden = false;
    by('next').textContent = at === 4 ? 'See how you did' : 'Next case';
    marks();
    if (focus) { verdict.focus({preventScroll: true}); by('next').scrollIntoView({block: 'nearest'}); }
  }
  function finish(focus) {
    const {picks} = progress[mode], cases = sets[mode].cases, score = picks.filter((p, i) => p === cases[i].a).length;
    const [title, text] = sets[mode].end(score);
    by('count').textContent = 'Five cases done'; by('question').textContent = title;
    evidence(cases.map((c, i) => [picks[i] === c.a ? 'Matched' : 'Missed', c.q + ' ' + sets[mode].choices[c.a] + '.']));
    mood('listening', 'thanks for the help.');
    const verdict = by('verdict'), cta = el('p', '');
    const link = el('a', '', {className: 'go', href: 'index.html#audit'});
    link.append(el('span', 'Audit one of your workflows'), el('span', '→', {ariaHidden: 'true'})); cta.append(link);
    verdict.className = 'verdict note'; verdict.replaceChildren(el('p', text), cta); verdict.hidden = false;
    by('choices').hidden = true;
    const other = mode === 'approvals' ? 'routes' : 'approvals';
    by('next').textContent = progress[other].picks.length === 5 ? 'Start both sets again' : mode === 'approvals' ? 'Try the recorded routes' : 'Try the task approvals';
    by('next').hidden = false;
    if (focus) by('question').focus();
  }
  by('next').onclick = () => {
    const now = progress[mode];
    if (now.at < 5) now.at++;
    else {
      const other = mode === 'approvals' ? 'routes' : 'approvals';
      if (progress[other].picks.length === 5) for (const p of Object.values(progress)) { p.at = 0; p.picks = []; }
      mode = other;
    }
    render(true);
    scrollTo({top: 0});
  };
  for (const name of ['approvals', 'routes']) by(name).onclick = () => { if (mode !== name) { mode = name; render(false); } };
  if (location.hash === '#routes') mode = 'routes';
  render(false);
})();

/* The landing simulations use fictional records and stay in the browser. Only the contact form sends anything. */
(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const set = (id, text) => { by(id).textContent = text; };
  const show = (scene, badge, state) => {
    Gina.show(by(scene), state);
    by(badge).dataset.state = state;
    set(badge, Gina.STATES[state]);
  };

  // One question, asked twice. Only the permission changes.
  const note = by('crmNote').textContent, access = by('noteAccess');
  let last = null;
  function drawAccess() {
    if (access.checked) Gina.reveal(by('crmNote'), note); else Gina.withhold(by('crmNote'), 'no access');
    document.querySelectorAll('[data-note]').forEach(cell => {
      cell.textContent = access.checked ? 'Yes' : 'No';
      cell.className = access.checked ? 'yes' : 'no';
    });
  }
  access.onchange = () => {
    drawAccess();
    if (last === null) {
      set('line', access.checked ? 'ready when you are.' : 'no note for Maya, then.');
      return;
    }
    show('gate', 'readState', 'listening');
    const stale = last !== access.checked;
    set('line', stale ? 'access changed. ask me again.' : 'ready when you are.');
    set('run', stale ? 'From the last request' : 'This request');
    set('lesson', stale ? 'The card on the model’s side still shows the last request. Ask the same question again.' : '');
  };
  by('ask').onclick = () => {
    const allowed = access.checked, again = last !== null && last !== allowed;
    last = allowed;
    by('empty').hidden = true; by('context').hidden = false;
    if (allowed) Gina.reveal(by('modelNote'), note);
    else { if (by('modelNote').dataset.withheld === undefined) by('modelNote').textContent = note; Gina.withhold(by('modelNote'), 'not sent'); }
    show('gate', 'readState', allowed ? 'listening' : 'blocked');
    set('line', allowed ? 'she can read all of it.' : 'I kept the note out.');
    set('run', 'This request'); set('ask', 'Ask again');
    set('search', 'completed'); set('shared', allowed ? '4' : '3'); set('withheld', allowed ? '0' : '1');
    set('lesson', allowed
      ? (again ? 'Access is back, so the note goes through again.' : 'Now turn off Maya’s access to the private note and ask the same question.')
      : 'The search still says completed. A dashboard that only counts failed calls would miss that a field was withheld.');
  };
  access.checked = true; drawAccess();

  // Draft, human approval and a confirmed action stay three separate things.
  const steps = [...by('ladder').children], write = by('writeAccess');
  function ladder(...marks) { steps.forEach((li, i) => { li.dataset.step = marks[i] || ''; }); }
  function stage(name) {
    by('decide').hidden = name !== 'review';
    by('writeRow').hidden = by('commit').hidden = name !== 'approved';
    by('again').hidden = name !== 'closed';
  }
  function finish(state, line, result, ...marks) {
    stage('closed'); show('clerk', 'taskState', state); set('taskLine', line); set('taskResult', result); ladder(...marks);
    by('taskResult').focus({preventScroll: true});
  }
  function restart(event) {
    write.checked = true;
    stage('review'); show('clerk', 'taskState', 'review'); ladder('now');
    set('taskLine', 'I wrote a draft. it’s your call.');
    set('taskResult', 'Nothing has been created. Theo owns the account, so he decides.');
    if (event) by('approve').focus({preventScroll: true});
  }
  by('approve').onclick = () => {
    stage('approved'); show('clerk', 'taskState', 'approved'); ladder('done', 'done', 'now');
    set('taskLine', 'got it. one last look.');
    set('taskResult', 'Theo said yes. The task doesn’t exist yet. Try removing Maya’s access before the last check.');
    write.focus({preventScroll: true});
  };
  write.onchange = () => set('taskResult', write.checked ? 'Maya’s access is back. Run the last check.' : 'Maya lost access after the approval. Run the last check.');
  by('commit').onclick = () => write.checked
    ? finish('closed', 'all done.', 'Access confirmed. In a live setup, this is when the task would be created, once.', 'done', 'done', 'done', 'done')
    : finish('blocked', 'I stopped it.', 'No task was created. Theo’s approval can’t give Maya back her access.', 'done', 'done', 'stop');
  by('decline').onclick = () => finish('closed', 'okay. closed.', 'Theo declined. No task was created, and a new draft would need its own approval.', 'done', 'stop');
  by('again').onclick = restart;
  restart();

  // The form sends to the contact endpoint. If that fails, the visitor keeps a ready-made email.
  const booking = by('booking'), draft = by('draft'), button = by('send'), address = by('address').getAttribute('href');
  const label = button.textContent;
  let id = null;
  const check = (input, bad = !input.validity.valid) => {
    const issue = by(input.dataset.issue);
    issue.hidden = !bad;
    if (bad) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', issue.id); }
    else { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
    return !bad;
  };
  const required = [...booking.querySelectorAll('[data-issue]')];
  const newId = () => window.crypto?.randomUUID?.();
  function offerDraft(lead, problem) {
    draft.value = ['Hi Isaac,', 'I would like to arrange a 30-minute CRM access audit call.', '',
      'Name: ' + lead.fullName, ...(lead.company ? ['Company: ' + lead.company] : []), 'Email: ' + lead.email].join('\r\n');
    by('openDraft').href = address + '?subject=CRM%20access%20audit%20call&body=' + encodeURIComponent(draft.value);
    set('copyDraft', 'Copy the draft');
    by('emailFallback').hidden = false;
    set('problem', problem);
    by('emailFallback').scrollIntoView({block: 'nearest'});
  }
  booking.addEventListener('input', event => {
    if (event.target === draft) return;
    if (event.target.matches('[aria-invalid]')) check(event.target);
    id = null;
    by('emailFallback').hidden = true;
    by('sent').classList.remove('shown');
  });
  booking.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    const wrong = required.filter(input => !check(input));
    if (wrong.length) return wrong[0].focus();
    const lead = Object.fromEntries([...new FormData(booking)].map(([name, value]) => [name, value.trim()]));
    by('emailFallback').hidden = true;
    by('sent').classList.remove('shown');
    if (!location.protocol.startsWith('http')) return offerDraft(lead, 'This copy of the page can’t send. Your request is ready to email instead.');
    // The same details keep the same id, so trying again can’t send them twice.
    id ??= newId();
    button.disabled = true; button.textContent = 'Sending…';
    try {
      const response = await fetch('/api/contact', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({...lead, id}), signal: AbortSignal.timeout(12000)});
      const result = await response.json().catch(() => ({}));
      if (response.ok && result.code === 'sent') {
        booking.reset(); id = null;
        by('sent').classList.add('shown');
        by('sent').focus();
        return;
      }
      const refused = required.filter(input => result.fields?.includes(input.name));
      if (refused.length) { refused.forEach(input => check(input, true)); return refused[0].focus(); }
      offerDraft(lead, response.status === 429 ? 'Too many requests came from your network. Wait ten minutes, or email this instead.' : 'Your request wasn’t sent. Try again, or email it instead.');
    } catch {
      offerDraft(lead, 'We couldn’t confirm your request was sent. Try again, or email it instead.');
    } finally { button.disabled = false; button.textContent = label; }
  });
  by('copyDraft').onclick = async () => {
    try { await navigator.clipboard.writeText(draft.value); set('copyDraft', 'Copied'); }
    catch { draft.focus(); draft.select(); set('copyDraft', 'Selected. Copy it with your keyboard.'); }
  };
})();

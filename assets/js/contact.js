// The visitor sends from their own email app. No form endpoint or stored draft.
(() => {
  const panel = document.querySelector('.mp');
  if (!panel) return;
  const find = selector => panel.querySelector(selector);
  const name = find('[name=name]');
  const message = find('[name=message]');
  const compose = find('.mp-compose');
  const copyText = find('.mp-copy-text');
  const address = find('.mp-addr');
  const chips = [...panel.querySelectorAll('.chip')];
  let trigger;

  function open(event) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    trigger = event.currentTarget;
    panel.hidden = false;
    find('.mp-panel').scrollTop = 0;
    document.documentElement.classList.add('mp-open');
    window.__lenis?.stop();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!trigger) return;
      panel.classList.add('on');
      const title = find('#mp-t');
      title.tabIndex = -1;
      title.focus({preventScroll:true});
    }));
    try { history.pushState({mp:1}, ''); } catch {}
  }
  function hide() {
    if (!trigger) return;
    panel.classList.remove('on');
    document.documentElement.classList.remove('mp-open');
    window.__lenis?.start();
    const opener = trigger;
    trigger = null;
    opener.focus({preventScroll:true});
    setTimeout(() => {
      if (trigger) return;
      // The mobile header finishes its visibility transition while the sheet closes.
      if (panel.contains(document.activeElement)) opener.focus({preventScroll:true});
      panel.hidden = true;
    }, 750);
  }
  const close = () => history.state?.mp ? history.back() : hide();
  document.querySelectorAll('a[data-compose], a.ft-mail, a.mail[href^="mailto:"]').forEach(link => link.addEventListener('click', open));
  find('.mp-x').addEventListener('click', close);
  find('.mp-back').addEventListener('click', close);
  window.addEventListener('popstate', hide);
  window.addEventListener('keydown', event => { if (trigger && event.key === 'Escape') close(); });

  function body() {
    const topics = chips.filter(chip => chip.getAttribute('aria-pressed') === 'true')
      .map(chip => chip.textContent.trim()).join(', ');
    return [topics, message.value.trim(), name.value.trim()].filter(Boolean).join('\n\n');
  }
  function update() {
    copyText.disabled = !body();
  }
  for (const chip of chips) {
    chip.addEventListener('click', () => {
      chip.setAttribute('aria-pressed', String(chip.getAttribute('aria-pressed') !== 'true'));
      update();
    });
  }
  panel.addEventListener('input', update);
  update();

  // Keep the text out of the DOM link until the visitor chooses to open it.
  compose.addEventListener('click', () => {
    const subject = panel.dataset.subject;
    const text = body().replace(/\r?\n/g, '\r\n');
    compose.href = address.href + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text);
    setTimeout(() => { compose.href = address.href; }, 0);
  });

  function copyAction(button, getValue) {
    const label = button.textContent;
    let timer;
    button.addEventListener('click', async () => {
      const value = getValue();
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
      } catch {
        const tmp = document.createElement('textarea');
        tmp.value = value;
        tmp.readOnly = true;
        tmp.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
        panel.append(tmp);
        tmp.select();
        let copied = false;
        try { copied = document.execCommand('copy'); } catch {}
        tmp.remove();
        button.focus({preventScroll:true});
        if (!copied) {
          find('.mp-copy-help').hidden = false;
          return;
        }
      }
      find('.mp-copy-help').hidden = true;
      button.textContent = button.dataset.done;
      clearTimeout(timer);
      timer = setTimeout(() => { button.textContent = label; }, 1800);
    });
  }
  copyAction(copyText, body);
  copyAction(find('.mp-direct .mp-copy'), () => address.textContent.trim());
})();

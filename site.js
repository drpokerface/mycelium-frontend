/* Shared by every page: the join line, its copy button, and the Mac or Windows switch. */
(() => {
  'use strict';
  const cfg = window.MYCELIUM || {};
  const net = cfg.network || 'drpokerface/mycelium-network';
  const raw = 'https://raw.githubusercontent.com/' + net + '/main/';
  const lines = { unix: 'curl -fsSL ' + raw + 'install.sh | bash', win: 'irm ' + raw + 'install.ps1 | iex' };
  document.querySelectorAll('[data-cmd]').forEach(el => {
    const text = lines[el.dataset.cmd];
    if (!text) return;
    el.textContent = text;
    if (el.hasAttribute('aria-label')) el.setAttribute('aria-label', text);
  });
  /* links back to the home page */
  const home = cfg.home || 'index.html';
  document.querySelectorAll('a[data-home]').forEach(a => { a.href = home + a.dataset.home; });
  document.querySelectorAll('[data-terms]').forEach(a => { a.href = 'https://github.com/' + net + '/blob/main/TERMS.md'; });

  const setOS = os => {
    document.querySelectorAll('[data-os]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.os === os)));
    document.querySelectorAll('[data-os-show]').forEach(el => { el.hidden = el.dataset.osShow !== os; });
  };
  document.querySelectorAll('[data-os]').forEach(b => b.addEventListener('click', () => setOS(b.dataset.os)));
  if (/Win/i.test(navigator.platform || navigator.userAgent || '')) setOS('win');

  document.querySelectorAll('[data-copy]').forEach(btn => btn.addEventListener('click', async () => {
    const code = btn.parentNode.querySelector('code');
    const text = code.textContent;
    const done = ok => {
      btn.textContent = ok ? 'Copied' : 'Select and copy';
      btn.classList.toggle('ok', ok);
      setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('ok'); }, 2200);
    };
    try { await navigator.clipboard.writeText(text); done(true); }
    catch (e) {
      const range = document.createRange(); range.selectNodeContents(code);
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
      let ok = false; try { ok = document.execCommand('copy'); } catch (e2) {}
      done(ok);
    }
  }));

  /* a link to a step opens its More info */
  const reveal = () => {
    const el = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    const more = el && el.querySelector && !el.classList.contains('rm-panel') && el.querySelector(':scope > details.more-info');
    if (more) more.open = true;
  };
  window.addEventListener('hashchange', reveal); reveal();
})();

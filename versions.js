// Resolve against this script so nested pages and file:// previews work too.
(() => {
  const script = document.currentScript;
  const current = Number(script.dataset.version);
  const versions = [
    [3, '星环主页', 'index.html'],
    [2, '樱花门户', 'v2/index.html'],
    [1, '初代小站', 'v1/index.html']
  ];
  const menu = document.createElement('details');
  menu.className = 'versions version-' + current;
  menu.innerHTML = `
    <summary aria-label="切换网站版本，当前 ${current}.0" title="切换网站版本">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/></svg>
      <span>${current}.0</span>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>
    </summary>
    <div class="version-list">
      <small>切换版本</small>
      ${versions.map(([id, name, path]) => {
        const label = `<b>${id}.0</b>${name}`;
        return current === id
          ? `<span aria-current="page">${label}<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m3 10 5 5 9-10"/></svg></span>`
          : `<a href="${new URL(path, script.src).href}">${label}</a>`;
      }).join('')}
    </div>`;
  script.before(menu);
  const close = () => { menu.open = false; };
  menu.addEventListener('toggle', () => {
    if (!menu.open) return;
    document.querySelector('.nav-links.open, #nav.open')?.classList.remove('open');
    document.querySelector('#menu')?.setAttribute('aria-expanded','false');
  });
  document.addEventListener('click', e => { if (!menu.contains(e.target)) close(); });
  document.addEventListener('focusin', e => { if (!menu.contains(e.target)) close(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.open) {
      close();
      menu.querySelector('summary').focus();
      e.stopImmediatePropagation();
    }
  });
  window.addEventListener('pagehide', close);
})();

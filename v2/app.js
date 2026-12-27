/* ================================================================
   ROUTER
   ================================================================ */
const router = {
  currentPage: 'search',
  go(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const el = document.getElementById('page-' + page);
    if (el) { el.classList.add('active'); this.currentPage = page; }
    document.querySelectorAll('.nav-links a').forEach(a => {
      a.classList.toggle('active', a.dataset.page === page);
    });
    document.querySelector('.nav-links').classList.remove('open');
    window.location.hash = page;
    window.scrollTo(0, 0);
    // page init hooks
    if (page === 'search') initSearch();
    if (page === 'portal') initPortal();
    if (page === 'home') initHome();
  },
  init() {
    const hash = window.location.hash.slice(1) || 'search';
    this.go(hash);
    window.addEventListener('hashchange', () => {
      this.go(window.location.hash.slice(1) || 'search');
    });
  }
};

/* ================================================================
   HOME PAGE
   ================================================================ */
function initHome() {
  const start = new Date('2022-01-12');
  const now = new Date();
  const diff = now - start;
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  document.getElementById('uptime-days').textContent = days;
  document.getElementById('uptime-hours').textContent = hours;
}

/* ================================================================
   SEARCH PAGE
   ================================================================ */
let currentEngine = 'baidu';
const engines = {
  baidu: 'https://www.baidu.com/s?wd=',
  bing: 'https://www.bing.com/search?q=',
  github: 'https://github.com/search?q='
};

function initSearch() {
  updateClock();
  clearInterval(window._searchClockTimer);
  window._searchClockTimer = setInterval(updateClock, 1000);
  document.getElementById('search-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') doSearch();
  });
  document.querySelectorAll('#search-engines button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#search-engines button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentEngine = btn.dataset.engine;
    });
  });
}

function updateClock() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  const s = String(now.getSeconds()).padStart(2, '0');
  const el = document.getElementById('search-clock');
  if (el) el.textContent = `${h}:${m}:${s}`;
  const hour = now.getHours();
  let greeting = '夜深了，注意休息';
  if (hour >= 5 && hour < 9) greeting = '清晨好，新的一天开始了';
  else if (hour >= 9 && hour < 12) greeting = '上午好，精力充沛';
  else if (hour >= 12 && hour < 14) greeting = '中午好，记得吃饭';
  else if (hour >= 14 && hour < 18) greeting = '下午好，继续加油';
  else if (hour >= 18 && hour < 22) greeting = '晚上好，放松一下';
  const el2 = document.getElementById('search-greeting');
  if (el2) el2.textContent = greeting;
}

function doSearch() {
  const q = document.getElementById('search-input').value.trim();
  if (q) window.open(engines[currentEngine] + encodeURIComponent(q), '_blank');
}

/* ================================================================
   PORTAL PAGE
   ================================================================ */
function initPortal() {
  fetch('https://v1.hitokoto.cn/?c=a&c=b&c=d&c=i&c=k&encode=json')
    .then(r => r.json())
    .then(d => {
      document.getElementById('hitokoto-text').textContent = d.hitokoto;
      document.getElementById('hitokoto-from').textContent = '—— ' + d.from;
    })
    .catch(() => {
      document.getElementById('hitokoto-text').textContent = '生活就像一盒巧克力，你永远不知道下一颗是什么味道。';
      document.getElementById('hitokoto-from').textContent = '—— 阿甘正传';
    });
}

/* ================================================================
   THEME MANAGEMENT
   ================================================================ */
function getPreferredTheme() {
  const stored = localStorage.getItem('v2.theme');
  if (stored) return stored;
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.setAttribute('data-theme', theme);
  const btn = document.getElementById('theme-toggle');
  if (btn) btn.textContent = theme === 'dark' ? '🌙' : '☀️';
  localStorage.setItem('v2.theme', theme);
  // Notify sakura engine of theme change
  if (typeof window._sakuraThemeChange === 'function') window._sakuraThemeChange(theme);
}

function toggleTheme() {
  const current = document.body.getAttribute('data-theme') || 'dark';
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

// Apply theme before DOM renders to prevent flash
applyTheme(getPreferredTheme());

// Listen for system theme changes
window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', e => {
  if (!localStorage.getItem('v2.theme')) {
    applyTheme(e.matches ? 'light' : 'dark');
  }
});

// Global Escape key to go back from games/effects
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    const gameContainer = document.getElementById('game-container');
    if (gameContainer && gameContainer.style.display !== 'none') {
      if (typeof backToGameList === 'function') backToGameList();
      return;
    }
    const effectContainer = document.getElementById('effect-container');
    if (effectContainer && effectContainer.style.display !== 'none') {
      if (typeof backToEffectList === 'function') backToEffectList();
      return;
    }
  }
});

/* ================================================================
   INIT
   ================================================================ */
router.init();


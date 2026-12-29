const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Theme toggle (with circular reveal where supported) ---------- */
const themeButton = document.querySelector('.theme-toggle');
const themeMeta = document.querySelector('meta[name="theme-color"]');
function syncThemeControl() {
  const isLight = root.dataset.theme === 'light';
  themeButton?.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
  if (themeMeta) themeMeta.content = isLight ? '#f1f5fb' : '#0f172a';
}
syncThemeControl();

themeButton?.addEventListener('click', () => {
  const next = root.dataset.theme === 'light' ? 'dark' : 'light';
  const apply = () => {
    root.dataset.theme = next;
    try { localStorage.setItem('portfolio-theme-v2', next); } catch (_) { /* storage unavailable */ }
    syncThemeControl();
  };
  if (!document.startViewTransition || reducedMotion) { apply(); return; }
  const box = themeButton.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(apply).ready.then(() => {
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 600, easing: 'cubic-bezier(.2,.7,.2,1)', pseudoElement: '::view-transition-new(root)' }
    );
  }).catch(() => { /* transition skipped; the theme is already applied */ });
});

/* ---------- Highlight the section being read ---------- */
const navLinks = [...document.querySelectorAll('.nav a')];
const sections = navLinks.map(link => document.querySelector(link.getAttribute('href')));

/* ---------- Pinned app screen: follows the entry being read ---------- */
const stage = document.querySelector('.stage');
const screen = document.querySelector('.stage-screen');
const thumbs = [...document.querySelectorAll('.thumb')];
const markers = [...document.querySelectorAll('[data-stage]')];
let currentShot = 'assets/apps/unfeel-wallet.jpg';
let currentMarker = null;

function showShot(src, app) {
  stage.dataset.app = app;
  thumbs.forEach(t => t.setAttribute('aria-pressed', String(t.dataset.shot === src)));
  if (src === currentShot) return;
  currentShot = src;
  let next;
  if (src === 'chitti') { /* no screenshots yet, so show a title card */
    next = document.createElement('div');
    next.className = 'stage-card enter';
    next.innerHTML = 'Online Chitti<small>In development</small>';
  } else {
    next = new Image();
    next.alt = '';
    next.className = 'enter';
    next.src = src;
  }
  screen.append(next);
  while (screen.children.length > 2) screen.firstElementChild.remove();
}

thumbs.forEach(thumb => thumb.addEventListener('click', () => {
  stage.classList.remove('off');
  showShot(thumb.dataset.shot, thumb.closest('[data-stage]').dataset.stage);
}));

/* On small screens the thumbnails are the screenshots, so they are not controls */
const wide = window.matchMedia('(min-width: 1024px)');
const syncThumbs = () => thumbs.forEach(t => { t.disabled = !wide.matches; });
wide.addEventListener('change', syncThumbs);
syncThumbs();

function onScroll() {
  const line = innerHeight * 0.4;
  let active = 0;
  sections.forEach((section, i) => { if (section.getBoundingClientRect().top <= line) active = i; });
  if (scrollY > 0 && scrollY + innerHeight >= root.scrollHeight - 2) active = sections.length - 1;
  navLinks.forEach((link, i) => {
    link.classList.toggle('active', i === active);
    if (i === active) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
  });

  let marker = markers[0];
  markers.forEach(m => { if (m.getBoundingClientRect().top <= line) marker = m; });
  if (marker === currentMarker) return;
  currentMarker = marker;
  const app = marker.dataset.stage;
  stage.classList.toggle('off', app === 'none');
  if (app !== 'none') showShot(document.querySelector(`.app[data-stage="${app}"] .thumb`)?.dataset.shot || app, app);
}
let ticking = false;
const queueScroll = () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { ticking = false; onScroll(); });
};
addEventListener('scroll', queueScroll, { passive: true });
addEventListener('resize', queueScroll);
onScroll();

/* ---------- Soft light that trails the cursor ---------- */
const glow = document.querySelector('.glow');
if (glow && !reducedMotion) {
  let x = 0, y = 0, toX = 0, toY = 0, moving = false;
  const follow = () => {
    x += (toX - x) * 0.18;
    y += (toY - y) * 0.18;
    glow.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    moving = Math.abs(toX - x) + Math.abs(toY - y) > 0.5;
    if (moving) requestAnimationFrame(follow);
  };
  addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    toX = event.clientX;
    toY = event.clientY;
    if (!glow.classList.contains('on')) { x = toX; y = toY; glow.classList.add('on'); }
    if (!moving) { moving = true; requestAnimationFrame(follow); }
  }, { passive: true });
  root.addEventListener('pointerleave', () => glow.classList.remove('on'));
}

/* ---------- Entries ease in as they arrive ---------- */
const revealItems = document.querySelectorAll('[data-reveal]');
if ('IntersectionObserver' in window && !reducedMotion) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('in');
    observer.unobserve(entry.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  revealItems.forEach(el => observer.observe(el));
} else {
  revealItems.forEach(el => el.classList.add('in'));
}

/* ---------- Copy email ---------- */
const toast = document.querySelector('.toast');
let toastTimer;
function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}
document.querySelectorAll('[data-copy]').forEach(button => {
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      button.textContent = 'Copied';
      showToast('Email copied to clipboard');
      setTimeout(() => { button.textContent = 'Copy'; }, 2000);
    } catch (_) {
      window.location.href = `mailto:${button.dataset.copy}`;
    }
  });
});

/* ---------- Footer year ---------- */
const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();

/* ---------- WhatsApp form ---------- */
const whatsappForm = document.querySelector('#whatsapp-form');
whatsappForm?.addEventListener('submit', event => {
  event.preventDefault();
  if (!whatsappForm.reportValidity()) return;
  const name = whatsappForm.elements.namedItem('name').value.trim();
  const email = whatsappForm.elements.namedItem('email').value.trim();
  const message = whatsappForm.elements.namedItem('message').value.trim();
  if (!name || !message) return;
  const lines = [`Hi Pratik, I'm ${name}.`];
  if (email) lines.push(`My email is ${email}.`);
  lines.push('', message);
  window.location.href = `https://wa.me/919307923973?text=${encodeURIComponent(lines.join('\n'))}`;
});

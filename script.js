const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;

/* ---------- Theme toggle (with circular reveal where supported) ---------- */
const themeButton = document.querySelector('.theme-toggle');
const themeMeta = document.querySelector('meta[name="theme-color"]');

function syncThemeControl() {
  const isDark = root.dataset.theme === 'dark';
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
  themeButton?.setAttribute('aria-label', label);
  themeButton?.setAttribute('title', label);
  themeButton?.setAttribute('aria-pressed', String(isDark));
  if (themeMeta) themeMeta.content = isDark ? '#121110' : '#f5f1e8';
}
syncThemeControl();

themeButton?.addEventListener('click', event => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  const apply = () => {
    root.dataset.theme = next;
    try { localStorage.setItem('portfolio-theme', next); } catch (_) { /* storage unavailable */ }
    syncThemeControl();
  };

  if (!document.startViewTransition || reducedMotion) { apply(); return; }

  const x = event.clientX || window.innerWidth - 40;
  const y = event.clientY || 34;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(apply).ready.then(() => {
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(.2,.7,.2,1)', pseudoElement: '::view-transition-new(root)' }
    );
  });
});

/* ---------- Mobile menu ---------- */
const menuButton = document.querySelector('.menu-toggle');
const menuLinks = document.querySelector('.nav-links');
function setMenu(open) {
  menuButton?.setAttribute('aria-expanded', String(open));
  menuButton?.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  menuLinks?.classList.toggle('open', open);
}
menuButton?.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
menuLinks?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', event => { if (event.key === 'Escape') setMenu(false); });

/* ---------- Header state + scroll progress ---------- */
const header = document.querySelector('.site-header');
let ticking = false;
function onScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  root.style.setProperty('--progress', max > 0 ? (scrollY / max).toFixed(4) : 0);
  header?.classList.toggle('scrolled', scrollY > 8);
  ticking = false;
}
addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
onScroll();

/* ---------- Active nav link ---------- */
const navMap = new Map([...document.querySelectorAll('.nav-links a')].map(a => [a.getAttribute('href').slice(1), a]));
if ('IntersectionObserver' in window) {
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navMap.forEach(a => a.classList.remove('active'));
      navMap.get(entry.target.id)?.classList.add('active');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  navMap.forEach((_, id) => { const el = document.getElementById(id); if (el) sectionObserver.observe(el); });
  const heroSection = document.querySelector('.hero');
  if (heroSection) sectionObserver.observe(heroSection);
}

/* ---------- Hero headline: split into words for the rise animation ---------- */
const split = document.querySelector('.split');
if (split && !reducedMotion) {
  let index = 0;
  const wrapWords = node => {
    [...node.childNodes].forEach(child => {
      if (child.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/([ \t\n]+)/).forEach(part => {
          if (!part) return;
          if (/^[ \t\n]+$/.test(part)) { frag.append(part); return; }
          const word = document.createElement('span');
          word.className = 'word';
          const inner = document.createElement('span');
          inner.style.setProperty('--w', index++);
          inner.textContent = part;
          word.append(inner);
          frag.append(word);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        wrapWords(child);
      }
    });
  };
  wrapWords(split);
} else if (split) {
  split.classList.remove('split');
}

/* Release the poster intro animation so pointer parallax can ease freely */
document.querySelectorAll('.poster').forEach(poster => {
  poster.addEventListener('animationend', event => {
    if (event.animationName !== 'poster-in') return;
    poster.style.animation = 'none';
    poster.style.opacity = '1';
  });
});

/* ---------- Scroll reveal ---------- */
document.querySelectorAll('[data-stagger]').forEach(group => {
  [...group.children].forEach((child, i) => child.style.setProperty('--i', i));
});
const revealItems = document.querySelectorAll('[data-reveal]');
if ('IntersectionObserver' in window && !reducedMotion) {
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  revealItems.forEach(el => revealObserver.observe(el));
} else {
  revealItems.forEach(el => el.classList.add('in'));
}

/* ---------- Marquee: duplicate items for a seamless loop ---------- */
const track = document.querySelector('.marquee-track');
if (track) {
  [...track.children].forEach(item => {
    const clone = item.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.append(clone);
  });
}

/* ---------- Pointer effects (desktop only) ---------- */
if (finePointer && !reducedMotion) {
  const showcase = document.querySelector('.showcase');
  const hero = document.querySelector('.hero');
  hero?.addEventListener('pointermove', event => {
    const r = showcase.getBoundingClientRect();
    const px = ((event.clientX - (r.left + r.width / 2)) / innerWidth).toFixed(3);
    const py = ((event.clientY - (r.top + r.height / 2)) / innerHeight).toFixed(3);
    showcase.querySelectorAll('.poster').forEach(p => { p.style.setProperty('--px', px); p.style.setProperty('--py', py); });
  });
  hero?.addEventListener('pointerleave', () => {
    showcase?.querySelectorAll('.poster').forEach(p => { p.style.setProperty('--px', 0); p.style.setProperty('--py', 0); });
  });

  document.querySelectorAll('.app-stage').forEach(stage => {
    stage.addEventListener('pointermove', event => {
      const r = stage.getBoundingClientRect();
      stage.style.setProperty('--mx', `${event.clientX - r.left}px`);
      stage.style.setProperty('--my', `${event.clientY - r.top}px`);
    });
  });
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

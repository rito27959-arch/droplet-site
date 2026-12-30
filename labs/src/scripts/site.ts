// Ce que toutes les pages partagent : menu, réglage des animations, copie, partage, entrées au défilement. Rien d'indispensable à la lecture.
const html = document.documentElement, menu = document.getElementById('menu') as HTMLDialogElement | null, tete = document.querySelector<HTMLElement>('.tete');
const dire = (b: HTMLElement, s: string) => { const q = b.querySelector<HTMLElement>('[data-dit]') ?? b, a = q.textContent!; if (b.dataset.tenu) return; b.dataset.tenu = '1'; q.textContent = s; setTimeout(() => { q.textContent = a; delete b.dataset.tenu; }, 1800); };
document.addEventListener('click', (e) => {
  const c = e.target as Element, m = c.closest<HTMLElement>('[data-menu]'), b = c.closest<HTMLElement>('[data-action]');
  if (m?.dataset.menu === 'ouvrir') menu?.showModal(); else if (m || c.closest('#menu a')) menu?.close();
  const a = c.closest<HTMLAnchorElement>('a[href]'); if (a && a.origin === location.origin && !a.hash) { const k = e.clientX || e.clientY, r = a.getBoundingClientRect(), x = k ? e.clientX : r.left + r.width / 2, y = k ? e.clientY : r.top + r.height / 2; try { sessionStorage.setItem('onde', JSON.stringify([Math.round((x / innerWidth) * 1000) / 10, Math.round((y / innerHeight) * 1000) / 10, Date.now()])); } catch {} }
  if (b?.dataset.action === 'mouvement') { try { localStorage.setItem('mouvement', html.classList.contains('anime') || (html.classList.contains('fixe') && b.getAttribute('aria-pressed') === 'true') ? 'non' : 'oui'); } catch {} location.reload(); }
  if (b?.dataset.action === 'copier') void navigator.clipboard?.writeText(b.dataset.texte!).then(() => dire(b, b.dataset.fait!)).catch(() => {});
  if (b?.dataset.action === 'passer') { const u = new URL(b.dataset.url!, location.origin).href; if (navigator.share) navigator.share({ title: 'Droplet Labs', url: u }).catch(() => {}); else void navigator.clipboard?.writeText(u).then(() => dire(b, b.dataset.fait!)).catch(() => {}); }
});
document.querySelectorAll('[data-action="mouvement"]').forEach((b) => b.setAttribute('aria-pressed', String(html.classList.contains('anime'))));
let y0 = scrollY; const tenir = () => { if (!tete) return; const y = scrollY, v = html.classList.contains('film') && html.classList.contains('anime') ? y < document.body.scrollHeight - innerHeight * 2 : false; tete.dataset.cachee = String(!v && y > 160 && y > y0 + 2 ? true : y < y0 - 2 || y < 160 || v ? false : tete.dataset.cachee === 'true'); tete.dataset.fond = String(!v && y > innerHeight * 0.6); y0 = y; }; addEventListener('scroll', tenir, { passive: true });

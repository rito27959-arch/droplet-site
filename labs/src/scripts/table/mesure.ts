// Le compteur de la page d'essai, seulement avec ?mesure dans l'adresse.
// Tout reste à l'écran : rien n'est enregistré, rien n'est envoyé.
type Table = { definition: () => { dpr: number; l: number; h: number } };
export function mesurer() {
  const fr = document.documentElement.lang === 'fr', html = document.documentElement, boite = document.createElement('pre'), fenetre = window as unknown as { __table?: Table };
  boite.id = 'mesure'; boite.setAttribute('aria-hidden', 'true');
  // Sur téléphone, dans le ciel sous le titre ; ailleurs, sous le menu.
  boite.style.cssText = `position:fixed;z-index:9;${innerWidth < innerHeight * 0.85 ? 'left:6px;top:33svh' : 'right:6px;top:60px'};margin:0;padding:6px 8px;border-radius:8px;background:rgb(0 0 0/.72);color:#fff;font:11px/1.45 ui-monospace,monospace;pointer-events:none`;
  document.body.append(boite); boite.textContent = '…';
  // Le chargement et la scène se comptent à part. La scène commence à la frappe d'ouverture.
  let avant = 0, charge = 0, n = 0, duree = 0, dansSeconde = 0, seconde = 0, pire = Infinity, longue = 0, maj = 0, saut = true;
  document.addEventListener('visibilitychange', () => { saut = true; });
  const nb = (x: number) => x.toFixed(0), ecrire = () => {
    const d = fenetre.__table?.definition(), def = d ? `${d.l} × ${d.h} (×${d.dpr.toFixed(2)})` : '';
    boite.textContent = html.classList.contains('fixe') ? (fr ? 'image fixe : pas de 3D' : 'still image: no 3D') : !html.classList.contains('vivante') ? (fr ? 'chargement' : 'loading') : [
      `${fr ? 'moyenne' : 'average'} ${duree ? nb((n * 1000) / duree) : '-'} ${fr ? 'img/s' : 'fps'}`,
      `${fr ? 'pire seconde' : 'worst second'} ${Number.isFinite(pire) ? nb(pire) : '-'}`,
      `${fr ? 'image la plus longue' : 'longest frame'} ${nb(longue)} ms`,
      `${fr ? 'au chargement' : 'while loading'} ${nb(charge)} ms`, def, `${nb(duree / 1000)} s`].join('\n'); };
  const tour = (t: number) => {
    requestAnimationFrame(tour); const dt = t - avant; avant = t; if (saut) { saut = false; seconde = dansSeconde = 0; return; }
    if (!html.classList.contains('vivante')) charge = Math.max(charge, dt);
    else { n++; duree += dt; longue = Math.max(longue, dt); dansSeconde++; seconde += dt; if (seconde >= 1000) { pire = Math.min(pire, (dansSeconde * 1000) / seconde); seconde = dansSeconde = 0; } }
    if (t - maj > 500) { maj = t; ecrire(); }
  };
  requestAnimationFrame(tour);
}

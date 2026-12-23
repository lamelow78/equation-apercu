/* EQUATION B&C — accueil : le défilement fait avancer la rénovation.
   Images tirées d'une vidéo Higgsfield : g = écran large (pièce entière),
   m = écran vertical (découpe 774 × 1248 qui suit la caméra).
   Si le visiteur a demandé moins d'animations, le film passe d'une étape à l'autre en images fixes. */
(() => {
  const film = document.querySelector('[data-film]');
  if (!film) return;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const NB = 160, FIN = 0.95;                 // le film occupe 95 % du parcours, puis vient la vraie photo
  const ETAPES = [0, 0.25, 0.312, 0.46, 0.6, 0.78, 1]; // où en est le film à chaque texte
  const PAS = 0.95;                           // hauteur d'écran à défiler entre deux textes
  // Caméra sur écran vertical : [avancement, 0 = gauche de la pièce … 1 = droite]
  const CAMERA = [[0, 0.8], [0.13, 0.45], [0.25, 0.12], [0.312, 0.42], [0.46, 0.7], [0.6, 0.9], [0.78, 0.42], [1, 0.36]];
  const LARGE = 1664, HAUT = 1248, DECOUPE = 774;   // repère commun aux images et à la photo

  const canvas = film.querySelector('canvas'), ctx = canvas.getContext('2d');
  const photo = film.querySelector('.film__photo'), fil = film.querySelector('.film__fil');
  const mots = [...film.querySelectorAll('.film__mots > div')];
  const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const doux = (x) => x * x * (3 - 2 * x);

  const centre = (f) => {
    let c = CAMERA[CAMERA.length - 1][1];
    for (let k = 1; k < CAMERA.length; k++) if (f <= CAMERA[k][0]) {
      const a = CAMERA[k - 1], b = CAMERA[k];
      c = a[1] + (b[1] - a[1]) * doux((f - a[0]) / (b[0] - a[0])); break;
    }
    return 288 + 1088 * c;
  };
  const gauche = (i) => borne(centre(i / (NB - 1) * FIN) - DECOUPE / 2, 0, LARGE - DECOUPE);

  film.classList.add('actif');
  const vertical = matchMedia('(max-aspect-ratio: 1/1)');
  let images = [], serie = 0, cible = 0, q = 0, tourne = false, dessinee = '';

  /* ---------- Chargement : une image sur 16 d'abord, puis on comble ---------- */
  function charger() {
    const s = ++serie, v = vertical.matches, saut = navigator.connection && navigator.connection.saveData ? 2 : 1;
    const tas = images = [], ordre = [];
    tas.vertical = v;
    for (let pas = 16; pas >= saut; pas /= 2) for (let i = 0; i < NB; i += pas) if (!ordre.includes(i)) ordre.push(i);
    if (!ordre.includes(NB - 1)) ordre.push(NB - 1);
    let n = 0;
    const suite = () => {
      if (n >= ordre.length || s !== serie) return;
      const i = ordre[n++], im = new Image();
      const recue = new Promise((ok, non) => { im.onload = ok; im.onerror = non; });
      im.src = `assets/film/${v ? 'm' : 'g'}${String(i).padStart(3, '0')}.webp`;
      // Téléphone : pas de décodage forcé, 160 images d'un coup saturent la mémoire
      (v || !im.decode ? recue : im.decode().catch(() => recue)).then(() => { tas[i] = im; dessinee = ''; relancer(); }).catch(() => {}).finally(suite);
    };
    for (let k = 0; k < 6; k++) suite();
  }

  /* ---------- Dessin ---------- */
  function dessiner(f) {
    const L = canvas.width, H = canvas.height, cle = f.toFixed(4) + L + 'x' + H;
    if (cle === dessinee || !images[0]) return;
    const v = images.vertical;
    const e = v ? Math.max(H / HAUT, L / (DECOUPE - 44)) : Math.max(L / LARGE, H / HAUT);
    const vue = L / e, x0 = v ? borne(centre(f) - vue / 2, 0, LARGE - vue) : (LARGE - vue) / 2;
    const y = (H - HAUT * e) / 2;
    const r = borne(f / FIN) * (NB - 1);
    let a = Math.floor(r), b = Math.ceil(r);
    while (a > 0 && !images[a]) a--;
    while (b < NB - 1 && !images[b]) b++;
    dessinee = cle;
    const poser = (i, alpha) => {
      // Chaque découpe est replacée à sa vraie position dans la pièce : le mouvement reste net
      ctx.globalAlpha = alpha;
      ctx.drawImage(images[i], ((v ? gauche(i) : 0) - x0) * e, y, (v ? DECOUPE : LARGE) * e, HAUT * e);
    };
    poser(a, 1);
    if (images[b] && b > a && b - a <= 2) poser(b, (r - a) / (b - a));
    const fin = borne((f - FIN) / (1 - FIN));
    if (fin > 0 && photo.complete && photo.naturalWidth) { ctx.globalAlpha = fin; ctx.drawImage(photo, -x0 * e, y, LARGE * e, HAUT * e); }
    film.classList.add('pret');
  }

  function image() {
    if (calme) cible = q = Math.round(cible);
    q += (cible - q) * 0.16;
    if (Math.abs(cible - q) < 0.0015) q = cible;
    const k = Math.min(ETAPES.length - 2, Math.floor(q)), t = q - k;
    // Le film ralentit à chaque texte, le temps de lire
    dessiner(ETAPES[k] + (ETAPES[k + 1] - ETAPES[k]) * (t * 0.35 + doux(t) * 0.65));
    fil.style.setProperty('--p', q / (ETAPES.length - 1));
    if (q !== cible) requestAnimationFrame(image); else tourne = false;
  }
  function relancer() {
    const haut = film.querySelector('.film__scene').offsetHeight;
    cible = borne(-film.getBoundingClientRect().top / (haut * PAS), 0, ETAPES.length - 1);
    const n = Math.round(cible);
    mots.forEach((m, i) => m.classList.toggle('la', i === n));
    film.classList.toggle('avance', n > 0);
    if (!tourne) { tourne = true; requestAnimationFrame(image); }
  }
  function cadrer() {
    const d = Math.min(devicePixelRatio || 1, 2);
    const l = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
    if (l !== canvas.width || h !== canvas.height) { canvas.width = l; canvas.height = h; dessinee = ''; }
    relancer();
  }

  const ecran = window.CSS && CSS.supports('height', '100svh') ? '100svh' : '100vh';
  film.style.height = `calc(${ecran} * ${(ETAPES.length - 1) * PAS + 1.35})`;
  addEventListener('scroll', relancer, { passive: true });
  addEventListener('resize', cadrer);
  photo.addEventListener('load', () => { dessinee = ''; relancer(); });
  vertical.addEventListener('change', charger);
  cadrer(); q = cible; charger();
})();

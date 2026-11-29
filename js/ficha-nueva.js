/* Formato de ficha individual (v1.9.21): «Clásica» (la de siempre) o «Nueva» (jugador grande sin fondo, foto del equipo de fondo y escudo arriba).
   Se elige en Ajustes → «Formato de ficha individual» y vale para la pantalla y el PDF. Los colores y todo lo que va debajo de la cabecera no cambian.
   Las fotos se recortan en este dispositivo (se quita el fondo blanco o negro); la foto guardada del jugador no se toca. */
(function () {
  const K = window.K;
  const e = K.esc;

  K.fichaFormato = () => (K.state && K.state.fichaFormato === 'nueva' ? 'nueva' : 'clasica');
  K.FICHA_FORMATOS = [
    ['clasica', 'Clásica', 'La de siempre: banda verde con el nombre y la foto redonda.'],
    ['nueva', 'Nueva', 'El jugador grande y sin fondo a la derecha, la foto del equipo de fondo y el escudo del club arriba.']
  ];
  K.tarjetaFichaFormato = () => {
    const act = K.fichaFormato();
    return `<div class="card"><h2>Formato de ficha individual</h2>
      <p class="sub">Cómo se ve la parte de arriba de la ficha de cada jugador, en la app y en el PDF. Los colores y todo lo de abajo son iguales en los dos.</p>
      <div class="fuentes-op">${K.FICHA_FORMATOS.map((f) => `<button type="button" class="fuente-op${f[0] === act ? ' act' : ''}" data-acc="fichaFormato" data-id="${f[0]}"><span class="fo-t">${f[1]}</span><small>${f[2]}</small></button>`).join('')}</div></div>`;
  };
  Object.assign(K.acciones, {
    fichaFormato(el) {
      K.state.fichaFormato = el.dataset.id === 'nueva' ? 'nueva' : 'clasica';
      K.guardar(); K.render(); K.aviso('Formato de ficha: ' + (K.fichaFormato() === 'nueva' ? 'Nueva' : 'Clásica'));
    }
  });

  /* ---------- Cabecera nueva ---------- */
  K.fichaCabNueva = function (j, t) {
    const corte = K.fotoCorteSync(j.foto);
    const foto = j.foto
      ? `<img class="fc-jug${K.fotoSinCorte(j.foto) ? ' sin-corte' : ''}" src="${e(corte || j.foto)}" alt=""${corte || K.fotoSinCorte(j.foto) ? ' data-ok="1"' : ''} data-corte="1">`
      : `<span class="fc-ini">${e(t.ini)}</span>`;
    return `<div class="f-cab2">
      <div class="fc-fondo"></div>
      <div class="fc-txt"><div class="fc-lbl">FÚTBOL JOVEN · SANTIAGO WANDERERS</div><div class="fc-barra"></div>
        <h2>${e(j.nombre)}</h2><p class="fc-sub">${e(t.sub)}</p><p class="fc-pos">${e(t.pos)}</p>${t.hj ? `<p class="fc-hj">${e(t.hj)}</p>` : ''}</div>
      <div class="fc-foto">${foto}</div>
      <img class="fc-logo" src="img/escudo-sw-blanco.png" alt="">
    </div>`;
  };

  /* ---------- Recorte del fondo de la foto ---------- */
  const cache = new Map(), pend = new Map();
  K.fotoCorteSync = (url) => (url && cache.has(url) && cache.get(url)) || '';
  K.fotoSinCorte = (url) => !!(url && cache.has(url) && !cache.get(url));   // se intentó y no tiene un fondo que se pueda quitar
  const cargar = (url) => new Promise((ok, mal) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => mal(new Error('foto')); im.src = url; });

  // Quita el fondo (blanco o negro) conectado a los bordes y deja la foto con transparencia. Devuelve null si no encuentra un fondo claro.
  function recortar(im) {
    const s = Math.min(1, 440 / Math.max(im.naturalWidth, im.naturalHeight));
    const w = Math.max(1, Math.round(im.naturalWidth * s)), h = Math.max(1, Math.round(im.naturalHeight * s));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const cx = c.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0, w, h);
    const dato = cx.getImageData(0, 0, w, h), px = dato.data, N = w * h;
    // color del fondo: borde de arriba y de los lados (abajo suele estar el cuerpo)
    let r0 = 0, g0 = 0, b0 = 0, n0 = 0; const fr = Math.max(2, Math.round(Math.min(w, h) * 0.03));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!(y < fr || ((x < fr || x >= w - fr) && y < h * 0.7))) continue;
      const i = (y * w + x) * 4; r0 += px[i]; g0 += px[i + 1]; b0 += px[i + 2]; n0++;
    }
    r0 /= n0; g0 /= n0; b0 /= n0;
    const lum = r0 * 0.3 + g0 * 0.59 + b0 * 0.11, negro = lum < 70, blanco = lum > 190;
    if (!negro && !blanco) return null;                       // fondo de otro color: se deja la foto como está
    const tol = negro ? 9 : 50, lim = tol * tol * 3;
    const dist = (i) => { const dr = px[i] - r0, dg = px[i + 1] - g0, db = px[i + 2] - b0; return dr * dr + dg * dg + db * db; };
    const fondo = new Uint8Array(N), cola = new Int32Array(N); let a = 0, z = 0;
    const meter = (p) => { if (fondo[p]) return; if (dist(p * 4) <= lim) { fondo[p] = 1; cola[z++] = p; } };
    for (let x = 0; x < w; x++) { meter(x); meter((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { meter(y * w); meter(y * w + w - 1); }
    while (a < z) { const p = cola[a++], x = p % w, y = (p / w) | 0; if (x > 0) meter(p - 1); if (x < w - 1) meter(p + 1); if (y > 0) meter(p - w); if (y < h - 1) meter(p + w); }
    if (z < N * 0.08) return null;                            // casi no hay fondo: no vale la pena recortar
    // se agranda el fondo 1 px (negro) o 2 px (blanco) para quitar el halo, y se suaviza el borde
    let m = new Float32Array(N); for (let p = 0; p < N; p++) m[p] = fondo[p];
    for (let k = 0; k < (blanco ? 2 : 1); k++) {
      const dil = new Float32Array(N);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let v = m[y * w + x];
        if (v < 1) for (let dy = -1; dy <= 1 && v < 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < w && yy < h && m[yy * w + xx] === 1) { v = 1; break; } }
        dil[y * w + x] = v;
      }
      m = dil;
    }
    const sua = new Float32Array(N);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let t = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < w && yy < h) { t += m[yy * w + xx]; n++; } } sua[y * w + x] = t / n; }
    for (let p = 0; p < N; p++) {
      const al = 1 - sua[p], i = p * 4;
      if (al < 1 && al > 0) { // borde: se saca el color del fondo que quedó mezclado
        px[i] = Math.max(0, Math.min(255, (px[i] - r0 * (1 - al)) / al)); px[i + 1] = Math.max(0, Math.min(255, (px[i + 1] - g0 * (1 - al)) / al)); px[i + 2] = Math.max(0, Math.min(255, (px[i + 2] - b0 * (1 - al)) / al));
      }
      px[i + 3] = Math.round(255 * al);
    }
    cx.putImageData(dato, 0, 0);
    // se encuadra al jugador: sin los bordes vacíos y, si la foto es de cuerpo entero, solo cabeza y pecho
    let x0 = w, x1 = -1, y0 = h, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < x0 || y1 < y0) return null;
    const cw = x1 - x0 + 1, ch = Math.min(y1 - y0 + 1, Math.round(cw * 0.95)), pad = Math.round(cw * 0.05); // un poco de aire arriba, para que el pelo no toque el borde de la banda
    const c2 = document.createElement('canvas'); c2.width = cw; c2.height = ch + pad;
    c2.getContext('2d').drawImage(c, x0, y0, cw, ch, 0, pad, cw, ch);
    let out = ''; try { out = c2.toDataURL('image/webp', 0.9); } catch (x) { out = ''; }
    if (!/^data:image\/webp/.test(out)) out = c2.toDataURL('image/png');
    return out;
  }

  // Promesa con la foto recortada (o la misma foto si no se pudo recortar). Se guarda en memoria para no repetir el trabajo.
  K.fotoCorte = function (url) {
    if (!url) return Promise.resolve('');
    if (cache.has(url)) return Promise.resolve(cache.get(url) || url);
    if (pend.has(url)) return pend.get(url);
    const p = cargar(url).then((im) => recortar(im)).catch(() => null).then((r) => { cache.set(url, r || ''); pend.delete(url); return r || url; });
    pend.set(url, p);
    return p;
  };
  // Recorta las fotos de una parte de la página (pantalla o páginas del PDF).
  K.fotosCorteDOM = async function (raiz) {
    const imgs = Array.from((raiz || document).querySelectorAll('img[data-corte]:not([data-ok])'));
    for (const im of imgs) im.setAttribute('data-ok', '1');
    await Promise.all(imgs.map(async (im) => {
      const orig = im.getAttribute('src'), r = await K.fotoCorte(orig);
      if (r && r !== orig) im.setAttribute('src', r); else im.classList.add('sin-corte');
    }));
  };
  // En pantalla las fotos se recortan solas cuando aparecen.
  let programado = 0;
  const vigilar = () => {
    if (!window.MutationObserver) return;
    new MutationObserver(() => { if (programado) return; programado = setTimeout(() => { programado = 0; K.fotosCorteDOM(document.body); }, 30); })
      .observe(document.body, { childList: true, subtree: true });
  };
  if (document.body) vigilar(); else document.addEventListener('DOMContentLoaded', vigilar);
})();

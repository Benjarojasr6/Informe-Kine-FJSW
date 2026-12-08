/* Jugadores foco (v1.9.41): PDF anual horizontal (16:9) con los jugadores de más lesiones y los de molestias musculares recurrentes.
   Portada, página de lectura (editable), portada de lesiones + una ficha por jugador, portada de molestias + fichas, y despedida.
   Los jugadores se eligen a mano; la app solo sugiere. La composición corporal, la evaluación y el foco del año siguiente se escriben a mano.
   Todo se guarda en K.state.foco (global, se sincroniza con la nube y va en los respaldos). */
(function () {
  const K = window.K;
  const e = K.esc;
  const TAM = { w: 1440, h: 810 };
  const RANGOS_DEF = { m: { v: 52, a: 50 }, a: { v: 19.5, a: 22 }, p: { v: 45, a: 50 }, i: { v: 4.4, a: 4 } };
  const TILES = [['m', '% muscular', 'alto'], ['a', '% adiposo', 'bajo'], ['p', 'Σ pliegues', 'bajo'], ['i', 'IMO', 'alto']];
  const num = (x) => { if (x === '' || x == null) return null; const n = Number(String(x).replace(',', '.').trim()); return isFinite(n) ? n : null; };
  const fmt = (v) => String(v).replace('.', ',');
  const str = (x, n) => (typeof x === 'string' ? x.slice(0, n) : '');

  /* ---------- Datos guardados ---------- */
  const VACIO = { les: [], mol: [], j: {}, t: {} };
  K.foco = () => {
    const s = K.state;
    if (!s.foco || typeof s.foco !== 'object' || Array.isArray(s.foco)) s.foco = {};
    if (!s.foco.rangos) s.foco.rangos = JSON.parse(JSON.stringify(RANGOS_DEF));
    if (!s.foco.anios) s.foco.anios = {};
    return s.foco;
  };
  const leer = (y) => (K.state && K.state.foco && K.state.foco.anios && K.state.foco.anios[String(y)]) || VACIO;
  const escribir = (y) => {
    const f = K.foco(), k = String(y);
    if (!f.anios[k]) f.anios[k] = { les: [], mol: [], j: {}, t: {} };
    const A = f.anios[k]; A.les = A.les || []; A.mol = A.mol || []; A.j = A.j || {}; A.t = A.t || {};
    return A;
  };
  const TOPE = 80;
  // v1.9.49 · Al eliminar un jugador se limpian sus ids y notas de todos los años; al unir dos fichas, las del duplicado pasan al jugador que queda.
  K.focoQuitarJugador = (id, haciaId) => {
    const f = K.state && K.state.foco; if (!f || !f.anios) return;
    Object.keys(f.anios).forEach((y) => {
      const A = f.anios[y]; if (!A) return;
      ['les', 'mol'].forEach((l) => {
        if (!Array.isArray(A[l])) return;
        const tenia = A[l].includes(id); A[l] = A[l].filter((x) => x !== id);
        if (tenia && haciaId && !A[l].includes(haciaId) && A[l].length < TOPE) A[l].push(haciaId);
      });
      if (A.j && A.j[id]) { if (haciaId && !A.j[haciaId]) A.j[haciaId] = A.j[id]; delete A.j[id]; }
    });
  };
  const rangos = () => (K.state && K.state.foco && K.state.foco.rangos) || RANGOS_DEF;

  // Limpia lo que viene de un respaldo o de la nube
  const PAG_TXT = { portada: ['etq', 'tit', 'txt', 'sub'], lec: ['etq', 'tit', 'sub'], pl: ['etq', 'tit', 'txt'], pm: ['etq', 'tit', 'txt'], fin: ['etq', 'tit', 'txt', 'nombres'] };
  K.sanearFoco = function (st) {
    if (!st || st.foco === undefined) return;
    const f = st.foco;
    if (!f || typeof f !== 'object' || Array.isArray(f)) { delete st.foco; return; }
    const out = { rangos: {}, anios: {} };
    Object.keys(RANGOS_DEF).forEach((k) => {
      const r = (f.rangos && f.rangos[k]) || {}, v = num(r.v), a = num(r.a);
      out.rangos[k] = { v: v == null ? RANGOS_DEF[k].v : v, a: a == null ? RANGOS_DEF[k].a : a };
    });
    const ids = (l) => (Array.isArray(l) ? l.filter((x) => typeof x === 'string' && x && x.length <= 40).slice(0, 80) : []);
    Object.keys(f.anios || {}).forEach((y) => {
      if (!/^\d{4}$/.test(y) || !f.anios[y] || typeof f.anios[y] !== 'object') return;
      const A = f.anios[y], o = { les: ids(A.les), mol: ids(A.mol), j: {}, t: {} };
      Object.keys(PAG_TXT).forEach((pg) => {
        const t = A.t && A.t[pg]; if (!t || typeof t !== 'object') return;
        const x = {}; PAG_TXT[pg].forEach((c) => { if (typeof t[c] === 'string') x[c] = t[c].slice(0, 400); });
        if (pg === 'lec' && Array.isArray(t.cards)) x.cards = t.cards.slice(0, 6).map((c) => ({ t: str(c && c.t, 80), d: str(c && c.d, 300) }));
        o.t[pg] = x;
      });
      Object.keys(A.j || {}).forEach((id) => {
        if (!id || id.length > 40 || !A.j[id] || typeof A.j[id] !== 'object') return;
        const s = A.j[id], x = {};
        ['peso', 'm', 'a', 'p', 'i'].forEach((k) => { x[k] = num(s[k]); });
        x.ev = Array.isArray(s.ev) ? s.ev.slice(0, 3).map((v) => str(v, 120)) : null;
        x.foco = str(s.foco, 600); x.nota = str(s.nota, 200);
        x.filas = Array.isArray(s.filas) ? s.filas.slice(0, 3).map((r) => ({ d: str(r && r.d, 90), b: str(r && r.b, 20), t: str(r && r.t, 30) })) : null;
        o.j[id] = x;
      });
      out.anios[y] = o;
    });
    st.foco = out;
  };

  /* ---------- Colores ---------- */
  K.focoColor = (clave, v) => {
    if (v == null) return 'g';
    const r = rangos()[clave] || RANGOS_DEF[clave], alto = clave === 'm' || clave === 'i';
    return alto ? (v >= r.v ? 'v' : v >= r.a ? 'a' : 'r') : (v <= r.v ? 'v' : v <= r.a ? 'a' : 'r');
  };

  /* ---------- Textos de las páginas (se pueden editar) ---------- */
  const CARDS_2026 = [
    ['Edad y maduración', 'Picos de crecimiento y desbalances entre fuerza y longitud muscular: el isquiotibial queda vulnerable.'],
    ['Carga y competencia', 'Más partidos y exigencia en las categorías mayores (Sub 18 concentra el 34%); la fatiga acumulada dispara el desgarro.'],
    ['Déficit de fuerza excéntrica', 'Musculatura posterior sin suficiente trabajo excéntrico ni control de longitud. Base del protocolo 2027.'],
    ['Cargas externas', 'Jugadores que entrenan por fuera suman carga y descansan menos por los traslados: doble exigencia.'],
    ['Recidivas y composición', 'Desgarros mal cerrados que vuelven, y un subgrupo con % adiposo y pliegues altos con más riesgo.'],
    ['A estudiar en 2027', 'Hay factores de descanso y recuperación que todavía no conocemos bien y queremos estudiar a fondo.']
  ];
  const defTextos = (y) => {
    const es26 = Number(y) === 2026;
    return {
      portada: { etq: 'Santiago Wanderers · Fútbol Joven', tit: 'Jugadores foco', txt: 'Jugadores con lesiones y molestias recurrentes, posibles causas y ficha individual de cada uno.', sub: 'Material para cuerpo técnico y preparación física' },
      lec: es26
        ? { etq: 'Lectura · Lesión muscular', tit: '¿Por qué tantas lesiones musculares?', sub: 'Posibles factores, a partir de lo que vemos en el plantel. Varios se cruzan entre sí.', cards: CARDS_2026.map((c) => ({ t: c[0], d: c[1] })) }
        : { etq: 'Lectura del año', tit: 'Lectura del año ' + y, sub: 'Posibles factores, a partir de lo que vemos en el plantel.', cards: [1, 2, 3, 4, 5, 6].map((n) => ({ t: 'Factor ' + n, d: 'Escribe aquí la lectura del año.' })) },
      pl: { etq: 'Jugadores foco · ' + y, tit: 'Jugadores con más lesiones', txt: `Jugadores con lesiones recurrentes o de mayor impacto en ${y}. Son el foco de evaluación específica para ${Number(y) + 1}.` },
      pm: { etq: 'Jugadores foco · ' + y, tit: 'Molestias musculares recurrentes', txt: 'Jugadores con molestias musculares que se repiten. El objetivo es intervenir preventivamente antes de que escalen a lesión.' },
      fin: { etq: 'Área Kinésica · Fútbol Joven', tit: 'Gracias', txt: 'Un área que previene, acompaña y recupera — con dedicación individual a cada jugador y la mirada puesta en seguir creciendo.', nombres: 'Josefa Robert V. · Benjamín Rojas R.' }
    };
  };
  const textos = (y) => {
    const d = defTextos(y), t = leer(y).t || {};
    Object.keys(d).forEach((pg) => {
      const o = t[pg]; if (!o) return;
      Object.keys(o).forEach((c) => { if (c === 'cards') { (o.cards || []).forEach((cd, i) => { if (d[pg].cards[i]) d[pg].cards[i] = { t: cd.t, d: cd.d }; }); } else if (typeof o[c] === 'string') d[pg][c] = o[c]; });
    });
    return d;
  };
  const CAMPOS = {
    portada: ['Portada', [['etq', 'Línea superior', 1], ['tit', 'Título (debajo sale el año solo)', 1], ['txt', 'Descripción', 3], ['sub', 'Texto pequeño', 1]]],
    lec: ['Página «Lectura»', [['etq', 'Línea superior', 1], ['tit', 'Título', 1], ['sub', 'Bajada', 2]]],
    pl: ['Portada «Jugadores con más lesiones»', [['etq', 'Línea superior', 1], ['tit', 'Título', 1], ['txt', 'Descripción', 3]]],
    pm: ['Portada «Molestias musculares recurrentes»', [['etq', 'Línea superior', 1], ['tit', 'Título', 1], ['txt', 'Descripción', 3]]],
    fin: ['Página de despedida', [['etq', 'Línea superior', 1], ['tit', 'Título', 1], ['txt', 'Texto', 3], ['nombres', 'Nombres (abajo)', 1]]]
  };

  /* ---------- Jugadores y sugerencias ---------- */
  const hosts = () => (K.state.informes || []).filter((i) => Array.isArray(i.jugadores) && !i._todas);
  const buscar = (id) => { for (const inf of hosts()) { const j = inf.jugadores.find((x) => x.id === id); if (j) return { inf, j }; } return null; };
  const periodoAnio = (y) => K.resolverPeriodo({ tipo: 'anual', anio: Number(y) });
  const zonaBase = (z) => String(z || '').replace(/-(d|i)$/, '');
  const esMuscular = (c) => (c.tejido ? c.tejido === 'muscular' : /contractura|muscul|desgarro|sobrecarga|fatiga|tension|elongacion|isquio|cuadriceps|gemelo|aductor/.test(K.norm(c.titulo)));
  const EV = [
    [/isquio|muslo posterior|\bbf\b|semiten|semimemb|cadena posterior/, 'Fuerza excéntrica de isquiotibiales y asimetrías'],
    [/cuadriceps|muslo anterior/, 'Fuerza excéntrica de cuádriceps (prevención de recidiva)'],
    [/tobillo|peroneo|astragalo/, 'Rango y estabilidad de tobillo'],
    [/rodilla|lcm|lca|menisc|rotula|pata de ganso/, 'Estabilidad y control de rodilla'],
    [/lumbar|lumbago|columna|disc|\bl[1-5]\b|sacro/, 'Control lumbo-pélvico y fuerza de core'],
    [/aductor|pubis|ingle|pubalg/, 'Fuerza y flexibilidad de aductores'],
    [/psoas|cadera|flexor de cadera/, 'Fuerza de flexores de cadera y control excéntrico'],
    [/gemelo|soleo|aquil|pantorrilla|triceps sural|gastrocnemio/, 'Carga y rigidez de tríceps sural y tendón de Aquiles'],
    [/hombro|clavicula|esternon|costilla/, 'Movilidad y estabilidad de cintura escapular'],
    [/pie|empeine|planta|talon|metatars/, 'Control de carga y movilidad del pie'],
    [/gluteo|piriforme/, 'Fuerza y control de glúteo']
  ];
  function analizar(inf, j, per) {
    const casos = K.casosJugador(inf, per, j).slice().sort((a, b) => (a.inicio || '').localeCompare(b.inicio || ''));
    const les = casos.filter((c) => c.tipo === 'lesion'), mol = casos.filter((c) => c.tipo !== 'lesion');
    const claveL = {}, zonaL = {};
    les.forEach((c) => { const k = K.diagClave(c.titulo); claveL[k] = (claveL[k] || 0) + 1; new Set((c.zonas || []).map(zonaBase)).forEach((z) => { zonaL[z] = (zonaL[z] || 0) + 1; }); });
    const musc = mol.filter(esMuscular), zonaM = {};
    musc.forEach((c) => new Set((c.zonas || []).map(zonaBase)).forEach((z) => { zonaM[z] = (zonaM[z] || 0) + 1; }));
    const zM = Object.keys(zonaM).sort((a, b) => zonaM[b] - zonaM[a])[0];
    let zId = ''; musc.forEach((c) => (c.zonas || []).forEach((z) => { if (!zId && zonaBase(z) === zM) zId = z; }));
    const dias = les.reduce((s, c) => s + K.diasBajaCaso(c, per), 0);
    const recid = Object.keys(claveL).some((k) => claveL[k] > 1) || Object.keys(zonaL).some((z) => zonaL[z] > 1);
    return { casos, les, mol, musc, claveL, zonaM, zMax: zM ? zonaM[zM] : 0, zTop: zM || '', zId, dias, recid, sugLes: les.length >= 2 || recid, sugMol: zM ? zonaM[zM] >= 2 : false };
  }
  function todos(y) {
    const per = periodoAnio(y), out = [];
    hosts().forEach((inf) => inf.jugadores.forEach((j) => {
      if (!K.enInf(j) && !K.casosJugador(inf, per, j).length) return;
      const d = analizar(inf, j, per);
      out.push({ inf, j, d, per });
    }));
    return out;
  }
  const catTxt = (j, y, per) => {
    const edad = K.edadAnios(j.nacimiento, y);
    const base = [j.categoria || '', j.nacimiento ? (K.nacTxt ? K.nacTxt(j, edad) : j.nacimiento) : ''].filter(Boolean).join(' · ');
    let otra = '';
    try { const cj = K.catsJugadas ? K.catsJugadas(j, per) : {}; const ck = Object.keys(cj).filter((c) => Number(c) !== K.catNum(j)).sort((a, b) => b - a); if (ck.length) otra = ' · también juega ' + ck.map((c) => 'Sub ' + c).join(', '); } catch (x) { /* nada */ }
    return base + otra;
  };
  function filasAuto(d, per, ctx) {
    const rec = (c) => (d.claveL[K.diagClave(c.titulo)] || 0) > 1;
    const lesF = d.les.slice().sort((a, b) => K.diasBajaCaso(b, per) - K.diasBajaCaso(a, per)).map((c) => {
      const n = K.diasBajaCaso(c, per);
      return { d: c.titulo || 'Lesión', b: K.casoAbierto(c) ? 'En rehab.' : (n ? String(n) : '—'), t: rec(c) ? 'Lesión recurrente' : 'Lesión' };
    });
    const zonasRep = {}; d.musc.forEach((c) => new Set((c.zonas || []).map(zonaBase)).forEach((z) => { (zonasRep[z] = zonasRep[z] || []).push(c); }));
    const usados = new Set(), molR = [];
    Object.keys(zonasRep).filter((z) => zonasRep[z].length >= 2).sort((a, b) => zonasRep[b].length - zonasRep[a].length).forEach((z) => {
      const l = zonasRep[z].filter((c) => !usados.has(c.id)); if (l.length < 2) return;
      l.forEach((c) => usados.add(c.id));
      const ult = l[l.length - 1], sin = l.reduce((s, c) => s + (K.diasSinEntrenarCaso ? K.diasSinEntrenarCaso(c, per).length : 0), 0);
      molR.push({ d: (ult.titulo || 'Molestia muscular') + ` (×${l.length})`, b: sin ? String(sin) : '—', t: 'Molestia recurrente' });
    });
    const molO = d.mol.filter((c) => !usados.has(c.id)).slice().reverse().map((c) => {
      const sin = K.diasSinEntrenarCaso ? K.diasSinEntrenarCaso(c, per).length : 0;
      return { d: c.titulo || 'Molestia', b: sin ? String(sin) : '—', t: 'Molestia' };
    });
    const todas = ctx === 'mol' ? molR.concat(lesF, molO) : lesF.concat(molR, molO);
    const filas = todas.slice(0, 3), mas = Math.max(0, todas.length - 3);
    if (!filas.length) filas.push({ d: 'Sin lesiones ni molestias registradas', b: '—', t: '—' });
    return { filas, mas };
  }
  function evAuto(d) {
    const txt = K.norm(d.casos.map((c) => c.titulo + ' ' + (c.zonas || []).map((z) => K.nombreZona(z)).join(' ')).join(' | '));
    const puntos = EV.map((x) => [x[1], (txt.match(new RegExp(x[0].source, 'g')) || []).length]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
    if (d.recid) puntos.splice(Math.min(1, puntos.length), 0, 'Criterios de reintegro por etapas (recidiva)');
    ['Pruebas de fuerza y velocidad', 'Evaluación de descanso y hábitos de sueño'].forEach((x) => { if (!puntos.includes(x)) puntos.push(x); });
    return puntos.slice(0, 3);
  }
  const datosJ = (id, y) => (leer(y).j || {})[id] || {};
  function completo(id, y) { const x = datosJ(id, y); return { comp: x.m != null || x.a != null || x.p != null || x.i != null, foco: !!(x.foco && x.foco.trim()) }; }

  /* ---------- Páginas del PDF ---------- */
  const IC = {
    pulse: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    chart: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    tri: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    check: '<polyline points="20 6 9 17 4 12"/>'
  };
  const svg = (k, s, col, w) => `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="${w || 2}" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
  const ICONOS_CARD = ['pulse', 'chart', 'wrench', 'home', 'star', 'search'];
  const br = (s) => e(s).replace(/\n/g, '<br>');
  const PIE = 'Área Kinésica · Fútbol Joven SW';

  function pPortada(y, T) {
    const t = T.portada;
    return `<section class="fo-s"><div style="position:absolute;left:0;top:0;width:975px;height:810px;background:#0b3d2b"></div>
<div class="fo-lbl" style="top:224px;color:#8fd0a8">${e(t.etq)}</div>
<h1 class="fo-h1" style="top:258px;font-size:84px;width:820px">${e(t.tit)}<br>${e(y)}</h1>
<div class="fo-bar" style="top:462px;width:150px"></div>
<p class="fo-p" style="top:490px;width:760px">${br(t.txt)}</p>
<p class="fo-p" style="top:578px;font-size:20px;color:#8fd0a8;width:760px">${br(t.sub)}</p>
<img src="img/escudo-sw-verde.png" alt="" style="position:absolute;left:1068px;top:262px;height:270px"></section>`;
  }
  function pLectura(y, T) {
    const t = T.lec;
    return `<section class="fo-s"><img src="img/escudo-sw-verde.png" alt="" style="position:absolute;right:56px;top:36px;height:56px">
<div class="fo-lbl" style="top:92px;color:#1c7a4d">${e(t.etq)}</div>
<h1 class="fo-h1" style="top:120px;font-size:46px;color:#0b3d2b;white-space:nowrap">${e(t.tit)}</h1>
<div style="position:absolute;left:95px;top:198px;width:1250px;font-size:16px;color:#6b776f;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${e(t.sub)}</div>
${t.cards.map((c, i) => `<div class="fo-card${i === 5 ? ' d' : ''}" style="left:${95 + (i % 3) * 422}px;top:${230 + Math.floor(i / 3) * 203}px">${svg(ICONOS_CARD[i], 26, i === 5 ? '#cfe5d6' : '#0b3d2b', 1.8)}<h4>${e(c.t)}</h4><p>${e(c.d)}</p></div>`).join('')}
<div class="fo-foot">${PIE}</div></section>`;
  }
  function pPortadaLista(t, icono, dosLineas) {
    return `<section class="fo-s dk"><div class="fo-lbl" style="top:298px;color:#8fd0a8">${e(t.etq)}</div>
<h1 class="fo-h1" style="top:${dosLineas ? 330 : 338}px;font-size:66px;width:1000px">${br(t.tit)}</h1>
<div class="fo-bar" style="top:${dosLineas ? 490 : 424}px;width:130px"></div>
<p class="fo-p" style="top:${dosLineas ? 516 : 452}px;width:840px">${br(t.txt)}</p>
<div style="position:absolute;left:1148px;top:330px">${svg(icono, 150, '#3aa66a', 1.6)}</div>
<div class="fo-foot">${PIE}</div></section>`;
  }
  function pFicha(x, y, ctx) {
    const { j, d, inf, per } = x, ds = datosJ(j.id, y), nf = Number(y) + 1;
    const auto = filasAuto(d, per, ctx);
    const filas = Array.isArray(ds.filas) && ds.filas.length ? ds.filas : auto.filas;
    const ev = Array.isArray(ds.ev) && ds.ev.some((v) => v && v.trim()) ? ds.ev.filter((v) => v && v.trim()) : evAuto(d);
    const baja = K.bajaJugador(inf, per, j), asis = K.asistenciaKine(inf, j.id, per);
    const meta = [`${baja.pct}% disponibilidad`, `${d.mol.length} ${d.mol.length === 1 ? 'molestia' : 'molestias'}`, asis && asis.esp ? `${asis.pct}% asistencia kine` : '', auto.mas && !(ds.filas && ds.filas.length) ? `y ${auto.mas} registro${auto.mas === 1 ? '' : 's'} más` : '', ds.nota || ''].filter(Boolean).join(' · ');
    const pos = [j.posicion ? String(j.posicion).toUpperCase() : '', j.pierna ? 'PIERNA DOMINANTE ' + String(j.pierna).toUpperCase() : ''].filter(Boolean).join(' · ');
    const foto = x.foto ? `<img class="jug${x.corte ? '' : ' rd'}" src="${e(x.foto)}" alt="">` : '';
    const vals = { m: ds.m, a: ds.a, p: ds.p, i: ds.i };
    const nombre = j.nombre || '';
    const corto = nombre.split(/\s+/).slice(0, 2).join(' ');
    const fs = nombre.length > 34 ? 34 : nombre.length > 26 ? 40 : 46;
    return `<section class="fo-s"><div class="fo-band"><img class="logo" src="img/escudo-sw-blanco.png" alt=""><div class="t1">FÚTBOL JOVEN · SANTIAGO WANDERERS</div><h2 style="font-size:${fs}px">${e(nombre)}</h2><div class="t2">${e(catTxt(j, y, per).replace(/^(Sub \d+)/, 'Categoría $1'))}</div><div class="t3">${e(pos)}</div>${foto}</div>
<h3 class="fo-h3" style="left:95px;top:250px">Lesiones y molestias ${e(y)}</h3>
<table class="fo-tabla"><tr><th style="width:54%">Diagnóstico</th><th style="width:16%">Días baja</th><th>Tipo</th></tr>${filas.map((r) => `<tr><td>${e(r.d)}</td><td>${e(r.b)}</td><td>${e(r.t)}</td></tr>`).join('')}</table>
<div class="fo-meta">${e(meta)}</div>
<h3 class="fo-h3" style="left:95px;top:530px">Evaluaciones sugeridas</h3>
<div class="fo-ev">${ev.map((v) => `<div>${svg('check', 18, '#0b3d2b', 2.2)}<span>${e(v)}</span></div>`).join('')}</div>
<h3 class="fo-h3" style="left:878px;top:250px">Composición corporal</h3>
<div class="fo-peso">${ds.peso != null ? 'Peso ' + fmt(ds.peso) + ' kg' : 'Peso — · sin datos cargados'}</div>
${TILES.map((tl, k) => { const v = vals[tl[0]]; return `<div class="fo-tl ${K.focoColor(tl[0], v)}" style="left:${878 + (k % 2) * 239}px;top:${317 + Math.floor(k / 2) * 93}px"><b>${v == null ? '—' : fmt(v)}</b><span>${tl[1]}</span></div>`; }).join('')}
<div class="fo-foco">${ds.foco && ds.foco.trim() ? `<b>Foco ${nf}:</b> ${br(ds.foco)}` : `<span class="vacio">Foco ${nf}: (por escribir)</span>`}</div>
<div class="fo-foot">Ficha de jugador · ${e(corto)}</div></section>`;
  }
  function pFin(T) {
    const t = T.fin;
    return `<section class="fo-s dk"><img src="img/escudo-sw-blanco.png" alt="" style="position:absolute;left:118px;top:79px;height:116px">
<div class="fo-lbl" style="top:298px;color:#8fd0a8">${e(t.etq)}</div>
<h1 class="fo-h1" style="top:338px;font-size:66px">${e(t.tit)}</h1><div class="fo-bar" style="top:432px;width:130px"></div>
<p class="fo-p" style="top:458px;width:1000px;font-size:24px">${br(t.txt)}</p>
<p class="fo-p" style="top:546px;font-size:20px;color:#8fd0a8;width:1000px">${e(t.nombres)}</p></section>`;
  }
  const resolver = (ids, y) => { const m = new Map(todos(y).map((x) => [x.j.id, x])); return (ids || []).map((id) => m.get(id)).filter(Boolean); };
  async function conFotos(l) {
    await Promise.all(l.map(async (x) => {
      x.foto = ''; x.corte = false;
      if (!x.j.foto) return;
      try { const c = await K.fotoCorte(x.j.foto); x.foto = c || x.j.foto; x.corte = !!c && c !== x.j.foto; } catch (er) { x.foto = x.j.foto; }
    }));
  }
  K.focoPaginas = async function (y) {
    const A = leer(y), T = textos(y), les = resolver(A.les, y), mol = resolver(A.mol, y);
    await conFotos(les.concat(mol));
    const p = [pPortada(y, T), pLectura(y, T)];
    if (les.length) { p.push(pPortadaLista(T.pl, 'tri', false)); les.forEach((x) => p.push(pFicha(x, y, 'les'))); }
    if (mol.length) { p.push(pPortadaLista(T.pm, 'pulse', (T.pm.tit || '').length > 28)); mol.forEach((x) => p.push(pFicha(x, y, 'mol'))); }
    p.push(pFin(T));
    return p;
  };
  K.focoPDF = async function () {
    const y = K.anioVista(), A = leer(y);
    if (!resolver(A.les, y).length && !resolver(A.mol, y).length) { K.aviso('Elige al menos un jugador para armar el PDF', true); return; }
    const pag = await K.focoPaginas(y);
    return K.pdf.paginas(pag, `Jugadores foco ${y}`, TAM);
  };

  /* ---------- Pantalla ---------- */
  const resumenLes = (x) => `${x.d.les.length} ${x.d.les.length === 1 ? 'lesión' : 'lesiones'} · ${x.d.dias} días de baja`;
  const resumenMol = (x) => `${x.d.musc.length} molestias musculares${x.d.zMax >= 2 ? ' · zona más repetida: ' + K.nombreZona(x.d.zId).replace(/\s*(derecho|izquierdo)\s*$/i, '') + ' (' + x.d.zMax + ')' : ''}`;
  function listaHTML(lista, y, titulo, ayuda) {
    const A = leer(y), sel = A[lista] || [], t = todos(y), mapa = new Map(t.map((x) => [x.j.id, x]));
    const sug = t.filter((x) => (lista === 'les' ? x.d.sugLes : x.d.sugMol)).sort((a, b) => lista === 'les' ? (b.d.les.length - a.d.les.length || b.d.dias - a.d.dias) : (b.d.zMax - a.d.zMax || b.d.musc.length - a.d.musc.length));
    const sugIds = new Set(sug.map((x) => x.j.id));
    const filas = sel.map((id) => mapa.get(id)).filter(Boolean).concat(sug.filter((x) => !sel.includes(x.j.id)));
    const res = lista === 'les' ? resumenLes : resumenMol;
    return `<div class="card"><h2>${e(titulo)}</h2><p class="sub">${e(ayuda)}</p>
      <div class="fo-lista">${filas.length ? filas.map((x) => {
    const on = sel.includes(x.j.id), f = completo(x.j.id, y), i = sel.indexOf(x.j.id);
    return `<div class="fo-fila${on ? ' sel' : ''}"><label class="check"><input type="checkbox" data-foco-sel="${lista}" data-fid="${e(x.j.id)}" ${on ? 'checked' : ''}><span><b>${e(x.j.nombre)}</b><small>${e(x.j.categoria || '')} · ${e(res(x))}</small></span></label>
        ${sugIds.has(x.j.id) ? '<span class="fo-sug">Sugerido</span>' : ''}
        ${on && (!f.comp || !f.foco) ? `<span class="fo-falta">Falta: ${[!f.comp ? 'composición corporal' : '', !f.foco ? 'foco' : ''].filter(Boolean).join(' y ')}</span>` : ''}
        ${on ? `<div class="fo-acc"><button class="btn sec chico" data-acc="focoEditar" data-fid="${e(x.j.id)}" data-fl="${lista}">Editar ficha</button>
          <button class="btn sec chico" data-acc="focoMover" data-fid="${e(x.j.id)}" data-fl="${lista}" data-fd="-1" aria-label="Subir" ${i === 0 ? 'disabled' : ''}>▲</button>
          <button class="btn sec chico" data-acc="focoMover" data-fid="${e(x.j.id)}" data-fl="${lista}" data-fd="1" aria-label="Bajar" ${i === sel.length - 1 ? 'disabled' : ''}>▼</button></div>` : ''}</div>`;
  }).join('') : '<p class="suave" style="margin:6px 0">La app no encontró jugadores que cumplan el criterio este año. Puedes agregar uno a mano.</p>'}</div>
      <div class="fila gap wrap" style="margin-top:10px"><button class="btn sec" data-acc="focoAgregar" data-fl="${lista}">${K.uiIco('mas', 18)} Agregar otro jugador</button>${sug.length ? `<button class="btn sec" data-acc="focoMarcarSug" data-fl="${lista}">Marcar solo los sugeridos</button>` : ''}${sel.length ? `<button class="btn sec" data-acc="focoLimpiar" data-fl="${lista}">Quitar todos</button>` : ''}</div></div>`;
  }
  // Historial: cada año guarda su propia lista, fichas y textos; aquí se revisan y se vuelven a descargar.
  function historialHTML(yAct) {
    const f = K.state.foco || {}, anios = Object.keys(f.anios || {}).sort().reverse().map((y) => ({ y, A: f.anios[y] })).filter(({ A }) => A && ((A.les || []).length || (A.mol || []).length));
    if (!anios.length) return '';
    return `<div class="card"><h2>Años guardados</h2><p class="sub">Cada año guarda sus jugadores, fichas y textos por separado. Ábrelo para revisarlo o descargar de nuevo su PDF.</p>
      <ul class="fo-hist" style="list-style:none;margin:0;padding:0">${anios.map(({ y, A }) => { const nL = (A.les || []).length, nM = (A.mol || []).length, hoy = String(y) === String(yAct);
        return `<li class="fila sb gap wrap" style="padding:8px 0;border-top:1px solid var(--borde,#dde3de)"><span><b>${e(y)}</b>${hoy ? ' <small class="suave">(año en pantalla)</small>' : ''}<small class="suave" style="display:block">${nL} lesiones · ${nM} molestias musculares</small></span>
        <span class="fila gap">${hoy ? '' : `<button class="btn sec chico" data-acc="focoAnio" data-y="${e(y)}">Ver este año</button>`}<button class="btn sec chico" data-acc="focoPdfAnio" data-y="${e(y)}">${K.uiIco('pdf', 16)} PDF</button></span></li>`; }).join('')}</ul></div>`;
  }
  K.pFoco = function () {
    const y = K.anioVista(), A = leer(y), nL = (A.les || []).length, nM = (A.mol || []).length, r = rangos();
    const pags = 3 + (nL ? 1 + nL : 0) + (nM ? 1 + nM : 0) + 0;
    return `<div class="titulo-vista"><div class="fila gap"><button class="btn sec chico" data-acc="volverInforme">${K.uiIco('atras', 16)} Informe</button></div></div>
      <h1 style="font-family:Caladea,serif;color:var(--verde-2);margin:4px 2px 2px">Jugadores foco ${e(y)}</h1>
      <p class="suave" style="margin:0 2px 10px">PDF anual en formato horizontal. Se cambia el año arriba, en el selector de período del informe. La app solo <b>sugiere</b> jugadores: tú eliges quiénes salen.</p>
      <div class="card"><h2>Descargar</h2><p class="sub">${nL + nM ? `Saldrán ${pags} páginas: portada, lectura, ${nL ? `portada y ${nL} ${nL === 1 ? 'ficha' : 'fichas'} de lesiones, ` : ''}${nM ? `portada y ${nM} ${nM === 1 ? 'ficha' : 'fichas'} de molestias musculares, ` : ''}y despedida.` : 'Elige al menos un jugador en las listas de más abajo.'}</p>
        <button class="btn" data-acc="focoPdf" ${nL + nM ? '' : 'disabled'}>${K.uiIco('pdf', 18)} Descargar PDF Jugadores foco ${e(y)}</button></div>
      <div class="card"><h2>Textos de las páginas</h2><p class="sub">Portada, lectura del año, portadas de cada lista y despedida. Todo se puede cambiar.</p>
        <div class="fila gap wrap">${Object.keys(CAMPOS).map((k) => `<button class="btn sec" data-acc="focoTexto" data-fk="${k}">${e(CAMPOS[k][0])}</button>`).join('')}</div></div>
      ${listaHTML('les', y, 'Jugadores con más lesiones', 'La app sugiere a quienes tuvieron 2 o más lesiones, o una lesión repetida en el mismo músculo o zona.')}
      ${listaHTML('mol', y, 'Molestias musculares recurrentes', 'La app sugiere a quienes repitieron molestias musculares en la misma zona 2 o más veces.')}
      ${historialHTML(y)}
      <div class="card"><h2>Colores de la composición corporal</h2><p class="sub">Cada cuadro cambia de color según el valor que escribas en la ficha. Por ahora los rangos se editan a mano.</p>
        <div class="fila gap wrap">${TILES.map((t) => { const g = r[t[0]], alto = t[2] === 'alto'; return `<span class="fo-chip v">${e(t[1])} ${alto ? '≥' : '≤'} ${fmt(g.v)}</span><span class="fo-chip a">${alto ? '≥' : '≤'} ${fmt(g.a)}</span>`; }).join('')}</div>
        <div style="margin-top:10px"><button class="btn sec" data-acc="focoRangos">Cambiar rangos de color</button></div></div>`;
  }

  /* ---------- Ventanas de edición ---------- */
  function campo(id, rot, val, filas, extra) {
    return filas > 1
      ? `<label class="campo"><span>${e(rot)}</span><textarea id="${id}" rows="${filas}" ${extra || ''}>${e(val || '')}</textarea></label>`
      : `<label class="campo"><span>${e(rot)}</span><input type="text" id="${id}" value="${e(val || '')}" autocomplete="off" ${extra || ''}></label>`;
  }
  function editarTextos(k) {
    const y = K.anioVista(), T = textos(y)[k], def = defTextos(y)[k], [nombre, cs] = CAMPOS[k];
    const cards = k === 'lec' ? T.cards : null;
    K.modal({
      titulo: nombre,
      cuerpo: cs.map((c) => campo('fo-t-' + c[0], c[1], T[c[0]], c[2], 'maxlength="400"')).join('') +
        (cards ? cards.map((c, i) => `<div class="card" style="margin:8px 0"><b>Cuadro ${i + 1}${i === 5 ? ' (oscuro)' : ''}</b>${campo('fo-c-t-' + i, 'Título', c.t, 1, 'maxlength="80"')}${campo('fo-c-d-' + i, 'Texto', c.d, 3, 'maxlength="300"')}</div>`).join('') : ''),
      botones: [
        { txt: 'Guardar', fn: (api, h) => {
          const A = escribir(y), o = A.t[k] = A.t[k] || {};
          cs.forEach((c) => { o[c[0]] = h.querySelector('#fo-t-' + c[0]).value; });
          if (cards) o.cards = cards.map((_, i) => ({ t: h.querySelector('#fo-c-t-' + i).value, d: h.querySelector('#fo-c-d-' + i).value }));
          K.guardar(); K.render(); K.aviso('Texto guardado');
        } },
        { txt: 'Volver al texto original', cls: 'sec', fn: () => { const A = escribir(y); delete A.t[k]; K.guardar(); K.render(); K.aviso('Texto restablecido'); } }
      ]
    });
    return def;
  }
  function editarRangos() {
    const r = rangos();
    K.modal({
      titulo: 'Rangos de color',
      cuerpo: `<p class="suave" style="margin-top:0">Verde: valor bueno. Amarillo: intermedio. Rojo: lo que queda fuera. Se escribe con coma o punto.</p>` + TILES.map((t) => {
        const alto = t[2] === 'alto', g = r[t[0]];
        return `<div class="card" style="margin:8px 0"><b>${e(t[1])}</b> <span class="suave">(${alto ? 'más alto es mejor' : 'más bajo es mejor'})</span>
          <div class="fo-grid2">${campo('fo-r-v-' + t[0], 'Verde: ' + (alto ? 'desde' : 'hasta'), fmt(g.v), 1, 'inputmode="decimal"')}${campo('fo-r-a-' + t[0], 'Amarillo: ' + (alto ? 'desde' : 'hasta'), fmt(g.a), 1, 'inputmode="decimal"')}</div></div>`;
      }).join(''),
      botones: [
        { txt: 'Guardar', fn: (api, h) => {
          const f = K.foco(), nuevo = {}; let mal = false;
          TILES.forEach((t) => { const v = num(h.querySelector('#fo-r-v-' + t[0]).value), a = num(h.querySelector('#fo-r-a-' + t[0]).value); if (v == null || a == null) mal = true; nuevo[t[0]] = { v, a }; });
          if (mal) { K.aviso('Revisa los números de los rangos', true); return false; }
          f.rangos = nuevo; K.guardar(); K.render(); K.aviso('Rangos guardados');
        } },
        { txt: 'Volver a los iniciales', cls: 'sec', fn: () => { K.foco().rangos = JSON.parse(JSON.stringify(RANGOS_DEF)); K.guardar(); K.render(); K.aviso('Rangos restablecidos'); } }
      ]
    });
  }
  function editarFicha(id, lista) {
    const y = K.anioVista(), x = todos(y).find((z) => z.j.id === id); if (!x) return;
    const ds = datosJ(id, y), auto = filasAuto(x.d, x.per, lista), eva = evAuto(x.d);
    const filas = Array.isArray(ds.filas) && ds.filas.length ? ds.filas : auto.filas;
    const ev = Array.isArray(ds.ev) && ds.ev.length ? ds.ev : eva;
    const n = (k) => (ds[k] == null ? '' : fmt(ds[k]));
    K.modal({
      titulo: x.j.nombre,
      cuerpo: `<h3 style="margin:0 0 4px">Composición corporal</h3><p class="suave" style="margin:0 0 6px">Se escribe a mano. El color de cada cuadro sale de los rangos.</p>
        <div class="fo-grid2">${campo('fo-peso', 'Peso (kg)', n('peso'), 1, 'inputmode="decimal"')}
        ${TILES.map((t) => `<div>${campo('fo-v-' + t[0], t[1], n(t[0]), 1, 'inputmode="decimal"')}<span class="fo-chip g" id="fo-ch-${t[0]}" style="margin-top:-2px">sin dato</span></div>`).join('')}</div>
        <h3 style="margin:14px 0 4px">Lesiones y molestias ${e(y)}</h3><p class="suave" style="margin:0 0 6px">Salen solas de los registros. Si cambias algo, esta tabla queda fija con lo que escribas.</p>
        ${[0, 1, 2].map((i) => { const r = filas[i] || { d: '', b: '', t: '' }; return `<div class="fo-rowtab">${campo('fo-f-d-' + i, 'Diagnóstico', r.d, 1, 'maxlength="90"')}${campo('fo-f-b-' + i, 'Días baja', r.b, 1, 'maxlength="20"')}${campo('fo-f-t-' + i, 'Tipo', r.t, 1, 'maxlength="30"')}</div>`; }).join('')}
        ${campo('fo-nota', 'Nota bajo la tabla (opcional, por ejemplo una cirugía)', ds.nota, 1, 'maxlength="200"')}
        <h3 style="margin:14px 0 4px">Evaluaciones sugeridas</h3>
        ${[0, 1, 2].map((i) => campo('fo-e-' + i, 'Evaluación ' + (i + 1), ev[i] || '', 1, 'maxlength="120"')).join('')}
        <h3 style="margin:14px 0 4px">Foco ${Number(y) + 1}</h3>
        ${campo('fo-foco', 'Qué se trabajará el próximo año con este jugador', ds.foco, 4, 'maxlength="600"')}`,
      alMontar: (api, h) => {
        const pintar = () => TILES.forEach((t) => { const v = num(h.querySelector('#fo-v-' + t[0]).value), c = K.focoColor(t[0], v), el = h.querySelector('#fo-ch-' + t[0]); el.className = 'fo-chip ' + (c === 'g' ? 'g' : c); el.textContent = v == null ? 'sin dato' : { v: 'en rango', a: 'a vigilar', r: 'fuera de rango' }[c]; });
        h.addEventListener('input', pintar); pintar();
      },
      botones: [
        { txt: 'Guardar', fn: (api, h) => {
          const A = escribir(y), g = (s) => h.querySelector(s).value;
          const o = A.j[id] = A.j[id] || {};
          o.peso = num(g('#fo-peso')); TILES.forEach((t) => { o[t[0]] = num(g('#fo-v-' + t[0])); });
          const fl = [0, 1, 2].map((i) => ({ d: g('#fo-f-d-' + i).trim(), b: g('#fo-f-b-' + i).trim(), t: g('#fo-f-t-' + i).trim() })).filter((r) => r.d || r.b || r.t);
          const igual = JSON.stringify(fl) === JSON.stringify(auto.filas.map((r) => ({ d: r.d, b: r.b, t: r.t })));
          o.filas = igual ? null : fl;
          o.nota = g('#fo-nota').trim();
          const el = [0, 1, 2].map((i) => g('#fo-e-' + i).trim()).filter(Boolean);
          o.ev = JSON.stringify(el) === JSON.stringify(eva) ? null : el;
          o.foco = g('#fo-foco').trim();
          K.guardar(); K.render(); K.aviso('Ficha guardada');
        } }
      ]
    });
  }
  function agregar(lista) {
    const y = K.anioVista(), A = leer(y), ya = new Set(A[lista] || []);
    const t = todos(y).filter((x) => !ya.has(x.j.id)).sort((a, b) => (a.j.nombre || '').localeCompare(b.j.nombre || '', 'es'));
    const fila = (x) => `<button type="button" class="btn sec" style="width:100%;justify-content:flex-start;text-align:left;margin-bottom:6px" data-fadd="${e(x.j.id)}"><span>${e(x.j.nombre)}<small style="display:block;color:#6b776f;font-size:13px">${e(x.j.categoria || '')} · ${x.d.les.length} lesiones · ${x.d.mol.length} molestias</small></span></button>`;
    K.modal({
      titulo: 'Agregar jugador',
      cuerpo: `<label class="campo"><span>Buscar por nombre</span><input type="search" id="fo-busca" autocomplete="off"></label><div id="fo-res" style="max-height:55vh;overflow:auto">${t.map(fila).join('')}</div>`,
      alMontar: (api, h) => {
        const res = h.querySelector('#fo-res');
        h.querySelector('#fo-busca').addEventListener('input', (ev) => { const q = K.norm(ev.target.value); res.innerHTML = t.filter((x) => !q || K.norm(x.j.nombre).includes(q)).map(fila).join('') || '<p class="suave">Sin resultados.</p>'; });
        res.addEventListener('click', (ev) => {
          const b = ev.target.closest('[data-fadd]'); if (!b) return;
          const Y = escribir(y); if (Y[lista].length >= TOPE) { K.aviso('La lista ya tiene el máximo de ' + TOPE + ' jugadores', true); return; } if (!Y[lista].includes(b.dataset.fadd)) Y[lista].push(b.dataset.fadd);
          K.guardar(); api.cerrar(); K.render(); K.aviso('Jugador agregado');
        });
      }
    });
  }

  Object.assign(K.acciones, {
    abrirFoco() { K.ui.pantalla = 'foco'; K.render(); window.scrollTo(0, 0); },
    focoPdf() { K.focoPDF(); },
    focoAnio(el) { const y = Number(el.dataset.y); if (!y) return; K.state.periodo = Object.assign({}, K.state.periodo, { tipo: 'anual', anio: y, fijado: true }); K.guardar(); K.render(); window.scrollTo(0, 0); },
    async focoPdfAnio(el) { const y = Number(el.dataset.y), A = leer(y); if (!y || !((A.les || []).length || (A.mol || []).length)) return; K.pdf.paginas(await K.focoPaginas(y), `Jugadores foco ${y}`, TAM); },
    focoTexto(el) { editarTextos(el.dataset.fk); },
    focoRangos() { editarRangos(); },
    focoEditar(el) { editarFicha(el.dataset.fid, el.dataset.fl); },
    focoAgregar(el) { agregar(el.dataset.fl); },
    focoMover(el) {
      const A = escribir(K.anioVista()), l = A[el.dataset.fl], i = l.indexOf(el.dataset.fid), k = i + Number(el.dataset.fd);
      if (i < 0 || k < 0 || k >= l.length) return;
      const t = l[i]; l[i] = l[k]; l[k] = t; K.guardar(); K.render();
    },
    focoMarcarSug(el) {
      const y = K.anioVista(), lista = el.dataset.fl, A = escribir(y);
      const sug = todos(y).filter((x) => (lista === 'les' ? x.d.sugLes : x.d.sugMol)).sort((a, b) => lista === 'les' ? (b.d.les.length - a.d.les.length || b.d.dias - a.d.dias) : (b.d.zMax - a.d.zMax || b.d.musc.length - a.d.musc.length));
      A[lista] = sug.map((x) => x.j.id).slice(0, TOPE); K.guardar(); K.render();
      if (sug.length > TOPE) K.aviso('Se marcaron los primeros ' + TOPE + ' (es el máximo de la lista)', true);
    },
    focoLimpiar(el) { K.confirmarEscribiendo('quitar', '¿Quitar a todos los jugadores de esta lista? Lo que escribiste en sus fichas se conserva.', 'Quitar', () => { escribir(K.anioVista())[el.dataset.fl] = []; K.guardar(); K.render(); }); }
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target; if (!t || !t.matches || !t.matches('input[data-foco-sel]')) return;
    const A = escribir(K.anioVista()), l = A[t.dataset.focoSel], id = t.dataset.fid, i = l.indexOf(id);
    if (t.checked && i < 0 && l.length >= TOPE) { t.checked = false; K.aviso('La lista ya tiene el máximo de ' + TOPE + ' jugadores', true); return; }
    if (t.checked && i < 0) l.push(id); else if (!t.checked && i >= 0) l.splice(i, 1);
    K.guardar(); K.render();
  });
})();

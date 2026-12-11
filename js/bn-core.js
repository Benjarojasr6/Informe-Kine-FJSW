/* Bienestar · núcleo de cálculo (v1.9.58). Sin pantalla ni conexión: solo reglas y fórmulas, para poder probarlas solas.
   Wellness (5 ítems 1–5 + TQR 0–10), RPE (0–10), carga interna (UA = RPE × minutos), semanas lunes–domingo, índice agudo : crónico (ACWR). */
(function () {
  const K = window.K;
  const C = (K.bnc = {});

  /* ---------- Fechas (ISO aaaa-mm-dd, sin horas: no dependen de la zona horaria) ---------- */
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const pad = (n) => String(n).padStart(2, '0');
  const aUTC = (iso) => new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10), 12));
  const deUTC = (d) => d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  C.esFecha = (s) => typeof s === 'string' && ISO.test(s) && deUTC(aUTC(s)) === s;
  C.suma = (iso, n) => { const d = aUTC(iso); d.setUTCDate(d.getUTCDate() + n); return deUTC(d); };
  C.dow = (iso) => (aUTC(iso).getUTCDay() + 6) % 7;          // 0 = lunes … 6 = domingo
  C.lunes = (iso) => C.suma(iso, -C.dow(iso));
  C.dias = (a, b) => Math.round((aUTC(b) - aUTC(a)) / 864e5);
  const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  C.nomDia = (iso) => DIAS[C.dow(iso)];
  C.fmt = (iso) => (C.esFecha(iso) ? iso.slice(8, 10) + '-' + iso.slice(5, 7) + '-' + iso.slice(0, 4) : '');
  C.fmtCorto = (iso) => (C.esFecha(iso) ? iso.slice(8, 10) + '-' + iso.slice(5, 7) : '');
  C.fmtLargo = (iso) => (C.esFecha(iso) ? C.nomDia(iso) + ' ' + C.fmt(iso) : '');
  C.fmtRango = (a, b) => `${a.slice(8, 10)}-${b.slice(8, 10)} ${MESES[+b.slice(5, 7) - 1]}`;      // 12-18 oct
  C.fmtRangoLargo = (a, b) => `${a.slice(8, 10)}-${b.slice(8, 10)} ${MESES[+b.slice(5, 7) - 1].toUpperCase()} ${b.slice(0, 4)}`;
  C.hoy = () => K.hoy();

  /* ---------- RUT ---------- */
  C.rutCuerpo = (s) => String(s || '').replace(/[^0-9kK]/g, '').toUpperCase();
  C.rutDV = (cuerpo) => { let m = 2, s = 0; for (let i = cuerpo.length - 1; i >= 0; i--) { s += +cuerpo[i] * m; m = m === 7 ? 2 : m + 1; } const r = 11 - (s % 11); return r === 11 ? '0' : r === 10 ? 'K' : String(r); };
  C.rutValido = (s) => { const t = C.rutCuerpo(s); if (t.length < 8 || t.length > 9) return false; const b = t.slice(0, -1); return /^\d+$/.test(b) && C.rutDV(b) === t.slice(-1); };
  C.rutFormato = (s) => { const t = C.rutCuerpo(s); if (t.length < 2) return t; const b = t.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return b + '-' + t.slice(-1); };
  // Huella (SHA-256) del RUT: así la lista de accesos de los jugadores no guarda los RUT escritos.
  C.hashRut = async (s) => {
    const t = 'kine-sw|' + C.rutCuerpo(s), bytes = new TextEncoder().encode(t);
    const buf = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  };

  /* ---------- Criterios (editables en Opciones) ---------- */
  C.CRIT0 = {
    score: [21, 18, 15, 12],      // ÓPTIMO, ACEPTABLE, LEVE, MODERADA (menos = EXTREMA)
    tqr: [8, 7, 6, 5],
    acwr: { baja: 0.8, alta: 1.3, riesgo: 1.5 },
    horaWellness: '15:30',        // horarios por defecto; cada categoría puede tener los suyos (cfg.hor[cat] = { w, r, m })
    horaRpe: '17:00',             // el RPE se espera desde esta hora
    horaMadrugada: '10:00',       // un RPE contestado antes de esta hora queda «por revisar» (probablemente es de ayer)
    incluir: { promovido: false, retirado: false, liberado: false, cedido: false },
    hastaSalida: true,            // si se incluye, solo hasta su fecha de salida
    caja100: true                 // mostrar el recuadro «respondieron el 100 %» en el informe de carga
  };
  C.crit = () => {
    const c = (K.bn && K.bn.cfg) || {};
    return Object.assign({}, C.CRIT0, c, { fueraJ: c.fueraJ || {}, acwr: Object.assign({}, C.CRIT0.acwr, c.acwr || {}), incluir: Object.assign({}, C.CRIT0.incluir, c.incluir || {}) });
  };

  /* ---------- Wellness: score y estado ---------- */
  const ITEMS = [['s', 'Sueño'], ['f', 'Fatiga'], ['d', 'Dolor musc.'], ['e', 'Estrés'], ['a', 'Ánimo']];
  C.ITEMS = ITEMS;
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  C.ESTADOS = [
    { k: 'optimo', t: 'ÓPTIMO', col: '#a8d5a2', tx: '#14401f' },
    { k: 'aceptable', t: 'ACEPTABLE', col: '#d7ecc2', tx: '#2b4a14' },
    { k: 'leve', t: 'FATIGA LEVE', col: '#fff0a8', tx: '#5a4a00' },
    { k: 'moderada', t: 'FATIGA MODERADA', col: '#ffc98a', tx: '#6a3500' },
    { k: 'extrema', t: 'FATIGA EXTREMA', col: '#f28b82', tx: '#5a0f0a' }
  ];
  C.ESTADO_INC = { k: 'incierto', t: 'Incierto', col: '#e3e6e4', tx: '#6b7785' };
  C.ESTADO_PAR = { k: 'incompleto', t: 'INCOMPLETO', col: '#eceff1', tx: '#6b7785' };
  C.score = (r) => {
    let n = 0, t = 0; ITEMS.forEach(([k]) => { const v = num(r && r[k]); if (v != null) { n++; t += v; } });
    return { n, total: n === 5 ? t : null };
  };
  const nivelDe = (v, lim) => (v >= lim[0] ? 0 : v >= lim[1] ? 1 : v >= lim[2] ? 2 : v >= lim[3] ? 3 : 4);
  C.estadoW = (r) => {
    const cr = C.crit(), sc = C.score(r), tqr = num(r && r.tqr);
    if (!sc.n && tqr == null) return { est: C.ESTADO_INC, nivel: null, motivo: '-', score: null };
    if (sc.n < 5) return { est: C.ESTADO_PAR, nivel: null, motivo: tqr != null ? `TQR ${tqr}` : '-', score: null };
    const claves = ['s', 'f', 'd'].map((k) => r[k]), c1 = claves.filter((v) => v === 1).length, c2 = claves.filter((v) => v === 2).length, c3 = claves.filter((v) => v === 3).length, cb = claves.filter((v) => v <= 2).length;
    const nk = c1 > 0 || cb >= 2 ? 4 : c2 > 0 ? 3 : c3 >= 2 ? 2 : c3 === 1 ? 1 : 0;
    const ns = nivelDe(sc.total, cr.score), nt = tqr != null ? nivelDe(tqr, cr.tqr) : 0;
    const nivel = Math.max(nk, ns, nt), partes = [];
    ITEMS.forEach(([k, t]) => { const v = r[k]; if (((k === 's' || k === 'f' || k === 'd') && v <= 3) || ((k === 'e' || k === 'a') && v <= 2)) partes.push(`${t.replace(' musc.', '')} ${v}`); });
    if (tqr != null && tqr < cr.tqr[0]) partes.push('TQR ' + tqr);
    if (sc.total < cr.score[0]) partes.push('Score ' + sc.total);
    return { est: C.ESTADOS[nivel], nivel, motivo: partes.length ? partes.join(' · ') : '—', score: sc.total };
  };
  C.tieneMolestia = (obs) => { const t = String(obs || '').trim().toUpperCase(); return !!t && t !== 'NADA' && t !== '-' && t !== '—'; };

  /* ---------- Carga ---------- */
  C.ua = (rpe, min) => (num(rpe) != null && num(min) != null ? Math.round(rpe * min) : null);
  const redond = (x) => Math.round(x);
  C.num = redond;

  /* ---------- Orden y nombres de la tabla ---------- */
  const sinT = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
  C.sinT = sinT;
  C.nombreBase = (j) => {
    const ini = ((j.nombres || (j.nombre || '').split(' ')[0] || '?').trim()[0] || '?').toUpperCase();
    let ap = (j.apellido1 || '').trim();
    if (!ap) { const w = String(j.nombre || '').trim().split(/\s+/); ap = w.length >= 3 ? w[w.length - 2] : w[w.length - 1] || ''; }
    return `${ini}. ${ap}`.toUpperCase();
  };
  C.nombresTabla = (lista) => {
    const base = new Map(); lista.forEach((j) => base.set(j.id, C.nombreBase(j)));
    const cuenta = {}; base.forEach((b) => { cuenta[b] = (cuenta[b] || 0) + 1; });
    const out = {};
    lista.forEach((j) => { const b = base.get(j.id); out[j.id] = cuenta[b] > 1 ? `${b} ${((j.apellido2 || '?').trim()[0] || '?').toUpperCase()}` : b; });
    return out;
  };

  /* ---------- Jugadores y planteles ---------- */
  C.todosJ = () => { const out = []; ((K.state && K.state.informes) || []).forEach((inf) => (inf.jugadores || []).forEach((j) => out.push(j))); return out; };
  C.jug = (id) => { const g = K.jugadorGlobal ? K.jugadorGlobal(id) : null; return g ? g.j : null; };
  C.nombreJ = (id) => { const j = C.jug(id); return j ? C.nombreBase(j) : '(jugador borrado)'; };
  const estadoJ = (j) => j.estado || 'inscrito';
  // ¿Entra este jugador en el análisis de la categoría `cat` ese día? (sin contar lo que haya respondido)
  C.cuentaEn = (j, cat, fecha, cfg) => {
    cfg = cfg || C.crit();
    if (cfg.fueraJ && cfg.fueraJ[j.id]) return false;        // sacado a mano del análisis (Opciones)
    if (j.ingreso && j.ingreso > fecha) return false;
    const n = K.catEn ? K.catEn(j, fecha) : K.catNum(j);
    if (Number(n) !== Number(cat)) return false;
    const est = estadoJ(j), inscrito = est === 'inscrito' && j.activo !== false;
    if (inscrito) return true;
    const clave = est === 'inscrito' ? 'retirado' : est;     // archivado sin estado de salida se trata como retirado
    if (!cfg.incluir[clave]) return false;
    const sal = (K.salidaDe && K.salidaDe(j)) || j.salida || '';
    return cfg.hastaSalida && sal ? fecha <= sal : true;
  };
  // Jugadores de la categoría en la fecha (incluye a quien contestó ese día eligiendo esa categoría).
  C.plantel = (cat, fecha, datos, cfg) => {
    cfg = cfg || C.crit();
    const out = [], vistos = new Set(), dia = datos && datos[fecha];
    C.todosJ().forEach((j) => { if (C.cuentaEn(j, cat, fecha, cfg)) { out.push(j); vistos.add(j.id); } });
    if (dia) Object.keys(dia.ju || {}).forEach((id) => { const r = dia.ju[id]; if (!vistos.has(id) && Number(r.cat) === Number(cat)) { const j = C.jug(id); if (j) { out.push(j); vistos.add(id); } } });
    const ord = (j) => (Number.isFinite(j._o) ? j._o : 1e15);
    return out.sort((a, b) => ord(a) - ord(b) || sinT(a.apellido1 || a.nombre).localeCompare(sinT(b.apellido1 || b.nombre)));
  };
  // Jugadores de la categoría en cualquiera de las fechas del rango (para los informes semanales).
  C.plantelRango = (cat, desde, hasta, datos, cfg) => {
    const m = new Map();
    for (let f = desde; f <= hasta; f = C.suma(f, 1)) C.plantel(cat, f, datos, cfg).forEach((j) => { if (!m.has(j.id)) m.set(j.id, j); });
    const ord = (j) => (Number.isFinite(j._o) ? j._o : 1e15);
    return Array.from(m.values()).sort((a, b) => ord(a) - ord(b) || sinT(a.apellido1 || a.nombre).localeCompare(sinT(b.apellido1 || b.nombre)));
  };

  /* ---------- Datos del día (jugador-día) ---------- */
  C.reg = (datos, fecha, jid) => ((datos[fecha] || {}).ju || {})[jid] || null;
  C.minutosDe = (datos, fecha, jid, cat) => {
    const d = datos[fecha]; if (!d) return null;
    const r = (d.ju || {})[jid];
    if (r && num(r.min) != null) return r.min;
    const m = d.min && (d.min[cat != null ? cat : r && r.cat]);
    return num(m);
  };
  C.uaDe = (datos, fecha, jid, cat) => { const r = C.reg(datos, fecha, jid); return r ? C.ua(r.rpe, C.minutosDe(datos, fecha, jid, cat != null ? cat : r.cat)) : null; };
  // Un día cuenta como entrenamiento de la categoría si alguien de ella contestó el RPE (regla del informe actual).
  C.hayEntreno = (datos, fecha, cat) => {
    const d = datos[fecha]; if (!d) return false;
    return Object.keys(d.ju || {}).some((id) => { const r = d.ju[id]; return num(r.rpe) != null && (r.cat == null || Number(r.cat) === Number(cat) || (C.jug(id) && Number(K.catEn(C.jug(id), fecha)) === Number(cat))); });
  };

  /* ---------- Semanas, carga y ACWR ---------- */
  C.cargaSemana = (datos, jid, lun, cat, hasta) => {
    let t = 0, n = 0;
    for (let k = 0; k < 7; k++) { const f = C.suma(lun, k); if (hasta && f > hasta) break; const u = C.uaDe(datos, f, jid, cat); if (u != null) { t += u; n++; } }
    return { ua: t, dias: n };
  };
  // Días de entrenamiento de la categoría en la semana en que este jugador no tiene RPE.
  C.diasSinRPE = (datos, jid, lun, cat, hasta) => {
    const out = [];
    for (let k = 0; k < 7; k++) { const f = C.suma(lun, k); if (hasta && f > hasta) break; if (C.hayEntreno(datos, f, cat)) { const r = C.reg(datos, f, jid); if (!r || num(r.rpe) == null) out.push(f); } }
    return out;
  };
  C.diasEntreno = (datos, lun, cat, hasta) => { let n = 0; for (let k = 0; k < 7; k++) { const f = C.suma(lun, k); if (hasta && f > hasta) break; if (C.hayEntreno(datos, f, cat)) n++; } return n; };
  C.estadoAcwr = (v, cr) => {
    cr = cr || C.crit().acwr;
    if (v == null) return { k: 'sin', t: 'SIN CRÓNICA', col: '#e3e6e4', tx: '#6b7785' };
    if (v > cr.riesgo) return { k: 'riesgo', t: 'RIESGO', col: '#f28b82', tx: '#5a0f0a' };
    if (v > cr.alta) return { k: 'alta', t: 'ALTA', col: '#ffc98a', tx: '#6a3500' };
    if (v < cr.baja) return { k: 'baja', t: 'BAJA', col: '#bcdcf7', tx: '#0f3a63' };
    return { k: 'optima', t: 'ÓPTIMA', col: '#a8d5a2', tx: '#14401f' };
  };
  // Una fila del informe de carga para un jugador. lunAguda = lunes de la semana que se evalúa; hasta = último día con datos (semana en curso).
  C.filaCarga = (datos, j, lunAguda, cat, hasta) => {
    const sem = [];
    for (let k = 4; k >= 1; k--) { const lun = C.suma(lunAguda, -7 * k); sem.push({ lun, ua: C.cargaSemana(datos, j.id, lun, cat).ua }); }
    const act = C.cargaSemana(datos, j.id, lunAguda, cat, hasta);
    const pos = sem.filter((x) => x.ua > 0), cronica = pos.length ? pos.reduce((a, x) => a + x.ua, 0) / pos.length : null;
    const acwr = cronica ? act.ua / cronica : null;
    const faltan = C.diasSinRPE(datos, j.id, lunAguda, cat, hasta);
    return { j, sem, aguda: act.ua, diasReg: act.dias, cronica, nCron: pos.length, excluidas: pos.length < 4 && pos.length > 0, acwr, est: C.estadoAcwr(acwr), faltan };
  };

  /* ---------- Etiquetas de microciclo ---------- */
  C.ETIQ = ['MD', 'MD+1', 'MD+2', 'MD+3', 'MD-1', 'MD-2', 'MD-3', 'MD-4', 'MD-5', 'LIBRE', 'SIN SESIÓN'];
  // Sugiere la etiqueta de un día a partir de los partidos del calendario: [{fecha, rival}]
  C.sugerirEtiqueta = (fecha, partidos) => {
    const fs = partidos.filter((p) => C.esFecha(p.fecha)).sort((a, b) => a.fecha.localeCompare(b.fecha));
    const hit = fs.find((p) => p.fecha === fecha); if (hit) return { label: 'MD', rival: hit.rival || '' };
    const pasado = fs.filter((p) => p.fecha < fecha).pop(), prox = fs.find((p) => p.fecha > fecha);
    const dp = pasado ? C.dias(pasado.fecha, fecha) : 99, dn = prox ? C.dias(fecha, prox.fecha) : 99;
    if (dp <= 3 && dp <= dn) return { label: 'MD+' + dp, rival: '' };
    if (dn <= 5) return { label: 'MD-' + dn, rival: '' };
    if (dp <= 3) return { label: 'MD+' + dp, rival: '' };
    return { label: '', rival: '' };
  };
  // Etiqueta del día de UNA categoría (cat = 15, 16, 18 o 20). Si no tiene la suya, usa la del grupo (datos viejos) y luego la general.
  C.etq = (d, cat) => {
    if (!d) return { label: '', rival: '' };
    const k = String(cat), g = (K.grupoDe(Number(k)) || {}).id, L = d.lab || {}, R = d.riv || {};
    const pick = (o, general) => (o[k] !== undefined ? o[k] : g && o[g] !== undefined ? o[g] : general) || '';
    return { label: pick(L, d.label), rival: pick(R, d.rival) };
  };
  C.etiquetaTxt = (d, cat) => { const x = C.etq(d, cat); return x.label ? x.label + (x.label === 'MD' && x.rival ? ' VS ' + String(x.rival).toUpperCase() : '') : ''; };

  /* ---------- Hora de la respuesta: ¿en horario? ---------- */
  const minDe = (hhmm) => { const m = /^(\d{1,2}):(\d{2})/.exec(hhmm || ''); return m ? +m[1] * 60 + +m[2] : null; };
  C.horaMin = minDe;
  // Horarios de una categoría: los suyos si los tiene y, si no, los generales.
  C.horario = (cat, cfg) => {
    cfg = cfg || C.crit(); const h = (cfg.hor && cfg.hor[cat]) || {};
    return { w: h.w || cfg.horaWellness, r: h.r || cfg.horaRpe, m: h.m || cfg.horaMadrugada };
  };
  // Devuelve { fuera, motivo, fa } para una respuesta nueva (hora local «HH:MM», fecha de hoy y categoría).
  C.clasificar = (tipo, hoyISO, hhmm, cfg, cat) => {
    cfg = cfg || C.crit(); const m = minDe(hhmm), h = C.horario(cat, cfg);
    if (m == null) return { fuera: 0, motivo: '', fa: hoyISO };
    if (tipo === 'w') return m > minDe(h.w) ? { fuera: 1, motivo: 'tarde', fa: hoyISO } : { fuera: 0, motivo: '', fa: hoyISO };
    if (m < minDe(h.m)) return { fuera: 1, motivo: 'madrugada', fa: C.suma(hoyISO, -1) };
    return { fuera: 0, motivo: '', fa: hoyISO };
  };

  /* ---------- Texto «hace…» ---------- */
  C.hace = (ms, ahora) => {
    if (!ms) return 'nunca';
    const s = Math.max(0, Math.round(((ahora || Date.now()) - ms) / 1000));
    if (s < 90) return 'recién';
    if (s < 3600) return `hace ${Math.round(s / 60)} min`;
    if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
    const d = Math.round(s / 86400); return d === 1 ? 'ayer' : `hace ${d} días`;
  };
})();

/* Bienestar · conexión con la nube (v1.9.60). Colecciones nuevas, todas con prefijo «bn_», que no tocan nada de lo anterior:
   bn_resp (respuestas de los jugadores) · bn_dia (calendario, minutos y correcciones) · bn_visto (último ingreso) · bn_aviso (aviso para la app)
   bn_cfg (criterios y accesos publicados; «privado» solo lo leen administradores y técnicos) · bn_ctl (reactivaciones)
   bn_indice y bn_ok (acceso por RUT, solo lo lee la página del jugador) · bn_sem (semanas «congeladas»: resumen de cada semana ya cerrada).
   Lecturas: solo se escuchan las respuestas de la semana pasada y la actual; lo anterior se lee de bn_sem (1 documento por semana). */
(function () {
  const K = window.K, C = K.bnc;
  const B = (K.bn = {
    cfg: {}, datos: {}, visto: {}, aviso: null, resp: new Map(), diasDoc: new Map(), ctl: new Map(), sem: new Map(), _priv: {}, _gen: {},
    listo: false, sinNube: false, error: '', _subs: [], _api: null, desdeISO: '', _srv: { resp: false, dia: false }, _rev: new Set(), _pend: new Set()
  });
  const api = () => B._api || (K.nube && K.nube.bnApi ? K.nube.bnApi() : null);
  const puedeEscribir = () => K.rol === 'admin' || !!B._api;
  B.puedeEscribir = puedeEscribir;
  const avisarCambio = () => { clearTimeout(B._t); B._t = setTimeout(() => { if (B.alCambiar) B.alCambiar(); if (B.alertasCambio) B.alertasCambio(); }, 120); };
  const idCampo = () => { const A = api(); return A && A.FP ? A.FP.documentId() : '__name__'; };
  // Primer día que se escucha en vivo: el lunes de la semana pasada. Todo lo anterior vive en bn_sem.
  B.semInicio = () => C.lunes(C.suma(C.hoy(), -7));

  /* ---------- Contador de lecturas de este equipo (solo orientativo: el total real está en Firebase › Firestore › Uso) ---------- */
  const LSL = 'bn_lecturas';
  B.leer = (n) => {
    if (!n) return;
    try { const hoy = C.hoy(); let x = JSON.parse(localStorage.getItem(LSL) || 'null'); if (!x || x.f !== hoy) x = { f: hoy, n: 0 }; x.n += n; localStorage.setItem(LSL, JSON.stringify(x)); B._lect = x; } catch (e) { B._lect = { f: C.hoy(), n: (B._lect && B._lect.n || 0) + n }; }
  };
  B.lecturasHoy = () => { try { const x = JSON.parse(localStorage.getItem(LSL) || 'null'); return x && x.f === C.hoy() ? x.n : 0; } catch (e) { return B._lect && B._lect.f === C.hoy() ? B._lect.n : 0; } };
  const contar = (snap, primera) => { let n; try { n = snap.docChanges ? snap.docChanges().length : (primera ? snap.docs.length : 0); } catch (e) { n = primera ? snap.docs.length : 0; } B.leer(n); };
  const deServidor = (snap) => !(snap && snap.metadata && snap.metadata.fromCache);

  /* ---------- Consolidar: semanas congeladas + respuestas + días oficiales → B.datos[fecha] ---------- */
  const ITEMS = ['s', 'f', 'd', 'e', 'a'];
  const mapResp = (docs) => { const m = new Map(); docs.forEach((d) => { const x = d.data(); const ts = x.ts && x.ts.toMillis ? x.ts.toMillis() : (typeof x.ts === 'number' ? x.ts : Date.now()); m.set(d.id, Object.assign({}, x, { ts })); }); return m; };
  function armar(datos, respMap, diasMap) {
    const dia = (f) => datos[f] || (datos[f] = { label: '', rival: '', lab: {}, riv: {}, min: {}, ju: {}, nota: '', ses: null });
    respMap.forEach((r, id) => {
      if (!r || !r.jid || !C.esFecha(r.f)) return;
      const f = r.t === 'r' ? (C.esFecha(r.fa) ? r.fa : r.f) : r.f, d = dia(f), x = d.ju[r.jid] || (d.ju[r.jid] = {});
      if (r.cat) x.cat = Number(r.cat);
      const meta = { id, ts: r.ts || 0, fuera: r.fuera ? 1 : 0, mot: r.mot || '', hh: r.hh || '', pr: r.pr ? 1 : 0, f: r.f, fa: f, rv: r.rv || 1 };
      if (r.t === 'w') { ITEMS.forEach((k, i) => { x[k] = Array.isArray(r.v) && typeof r.v[i] === 'number' ? r.v[i] : null; }); x.tqr = typeof r.tqr === 'number' ? r.tqr : null; x.obs = r.mol || ''; x.w = meta; }
      else if (r.t === 'r') { x.rpe = typeof r.rpe === 'number' ? r.rpe : null; x.rObs = r.mol || ''; x.r = meta; }
    });
    diasMap.forEach((dd, f) => {
      if (!C.esFecha(f)) return;
      const d = dia(f); d.label = dd.label || ''; d.rival = dd.rival || ''; d.lab = dd.lab && typeof dd.lab === 'object' ? dd.lab : {}; d.riv = dd.riv && typeof dd.riv === 'object' ? dd.riv : {}; d.min = dd.min && typeof dd.min === 'object' ? dd.min : {}; d.nota = dd.nota || ''; d.ses = dd.ses || null;
      Object.keys(dd.ju || {}).forEach((jid) => { const o = dd.ju[jid]; if (!o || typeof o !== 'object') return; const x = d.ju[jid] || (d.ju[jid] = {}); Object.keys(o).forEach((k) => { if (o[k] !== null && o[k] !== undefined) x[k] = o[k]; }); x.man = true; });
    });
  }
  // Un día de una semana congelada → la misma forma que tiene un día consolidado.
  function rehidratar(f, sd) {
    const d = { label: sd.label || '', rival: sd.rival || '', lab: sd.lab || {}, riv: sd.riv || {}, min: sd.min || {}, ju: {}, nota: sd.nota || '', ses: sd.ses || null };
    Object.keys(sd.ju || {}).forEach((jid) => {
      const x = Object.assign({}, sd.ju[jid]);
      ['w', 'r'].forEach((t) => { if (x[t] && typeof x[t] === 'object') { const m = x[t]; x[t] = { id: `${m.f || f}_${jid}_${t}`, ts: m.ts || 0, fuera: m.fuera ? 1 : 0, mot: '', hh: m.hh || '', pr: m.pr ? 1 : 0, f: m.f || f, fa: f, rv: m.rv || 1 }; } });
      d.ju[jid] = x;
    });
    return d;
  }
  function consolidar() {
    const datos = {};
    B.sem.forEach((s) => { if (!s || !s.dias) return; Object.keys(s.dias).forEach((f) => { if (C.esFecha(f) && f < B.desdeISO) datos[f] = rehidratar(f, s.dias[f]); }); });
    armar(datos, B.resp, B.diasDoc);
    B.datos = datos;
    avisarCambio(); congelarPronto();
  }
  B.consolidar = consolidar;

  /* ---------- Congelar semanas: resumen de cada semana cerrada (así no hay que releer todas las respuestas) ---------- */
  const estable = (v) => (v && typeof v === 'object' ? (Array.isArray(v) ? '[' + v.map(estable).join(',') + ']' : '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + estable(v[k])).join(',') + '}') : JSON.stringify(v));
  const huella = (v) => { const t = estable(v); let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + '-' + t.length; };
  function snapDia(d) {
    const o = {};
    ['label', 'rival', 'nota'].forEach((k) => { if (d[k]) o[k] = d[k]; });
    ['lab', 'riv', 'min'].forEach((k) => { if (d[k] && Object.keys(d[k]).length) o[k] = d[k]; });
    if (d.ses) o.ses = d.ses;
    const ju = {};
    Object.keys(d.ju || {}).forEach((jid) => {
      const x = d.ju[jid], y = {};
      Object.keys(x).forEach((k) => {
        if (k === 'w' || k === 'r') { const m = x[k]; y[k] = { hh: m.hh || '', fuera: m.fuera ? 1 : 0, f: m.f || '', ts: m.ts || 0, rv: m.rv || 1, pr: m.pr ? 1 : 0 }; }
        else if (x[k] !== undefined && x[k] !== null) y[k] = x[k];
      });
      if (Object.keys(y).length) ju[jid] = y;
    });
    if (Object.keys(ju).length) o.ju = ju;
    return o;
  }
  B.armarSemana = (datos, lun) => {
    const dias = {};
    for (let k = 0; k < 7; k++) { const f = C.suma(lun, k), d = datos[f]; if (d) { const s = snapDia(d); if (Object.keys(s).length) dias[f] = s; } }
    const s = { lunes: lun, dias, vacio: !Object.keys(dias).length, v: 1 };
    s.h = huella({ d: dias, e: s.vacio });
    return s;
  };
  function congelarPronto() {
    if (!puedeEscribir() || !B._iniciado) return;
    clearTimeout(B._tc); B._tc = setTimeout(congelar, 3000);
  }
  async function congelar() {
    // Solo con lo que ya llegó desde el servidor (la copia del teléfono podría estar incompleta y pisaría el resumen bueno).
    if (!B.listo || !B._srv.resp || !B._srv.dia || !puedeEscribir()) return;
    const A = api(); if (!A) return;
    const lunHoy = C.lunes(C.hoy());
    for (let lun = B.desdeISO; lun < lunHoy; lun = C.suma(lun, 7)) {
      const s = B.armarSemana(B.datos, lun), ex = B.sem.get(lun);
      if (ex && ex.h === s.h) continue;
      if (!ex && s.vacio && B._rev.has(lun)) continue;
      try { await A.db.collection('bn_sem').doc(lun).set(s); } catch (x) { return; }
    }
    rellenar();
  }
  // Semanas más viejas que la ventana que nadie congeló (por ejemplo, si no se abrió la app en una semana): se arman una vez desde el servidor.
  async function rellenar() {
    if (B._rellenando) return; B._rellenando = true;
    try {
      for (let k = 1; k <= 8; k++) {
        const lun = C.suma(B.desdeISO, -7 * k);
        if (B.sem.has(lun) || B._rev.has(lun)) continue;
        B._rev.add(lun);
        await B.recalcularSemana(lun, puedeEscribir());
      }
    } catch (x) { /* se reintenta en la próxima apertura */ }
    B._rellenando = false;
  }
  // Lee de nuevo una semana completa desde el servidor, la consolida y guarda su resumen (o la deja en memoria si no se puede escribir).
  B.recalcularSemana = async (lun, escribir) => {
    const A = api(); if (!A) throw new Error('sin-nube'); const { db } = A, S = { source: 'server' }, fin = C.suma(lun, 6), sig = C.suma(lun, 7);
    const [r, d] = await Promise.all([db.collection('bn_resp').where('f', '>=', lun).where('f', '<=', sig).get(S), db.collection('bn_dia').where(idCampo(), '>=', lun).where(idCampo(), '<=', fin).get(S)]);
    B.leer(r.docs.length + d.docs.length);
    const dm = new Map(); d.docs.forEach((x) => dm.set(x.id, x.data()));
    const datos = {}; armar(datos, mapResp(r.docs), dm);
    const s = B.armarSemana(datos, lun);
    if (escribir) await db.collection('bn_sem').doc(lun).set(s); else { B.sem.set(lun, s); consolidar(); }
    return s;
  };
  // Después de cambiar algo en un día que ya no se escucha en vivo, se vuelve a armar el resumen de esa semana.
  B.tocar = (fecha) => {
    if (!fecha || !C.esFecha(fecha) || fecha >= B.desdeISO) return;
    B._pend.add(C.lunes(fecha)); clearTimeout(B._tt);
    B._tt = setTimeout(async () => { const l = Array.from(B._pend); B._pend.clear(); for (const lun of l) { try { await B.recalcularSemana(lun, true); } catch (x) { /* nada */ } } }, 800);
  };

  /* ---------- Escuchar ---------- */
  B.detener = () => { B._subs.forEach((u) => { try { u(); } catch (x) { /* nada */ } }); B._subs = []; B.listo = false; B._srv = { resp: false, dia: false }; };
  B.iniciar = (opt) => {
    opt = opt || {};
    if (B._iniciado && !opt.forzar) return B.listo;
    const A = api();
    if (!A) { B.sinNube = true; B.error = ''; return false; }
    B.sinNube = false; B._iniciado = true; B.detener();
    const { db } = A, id = idCampo();
    B.desdeISO = opt.desde || B.semInicio();
    const mal = (x) => { B.error = (x && x.code === 'permission-denied') ? 'permisos' : 'red'; B.listo = false; avisarCambio(); };
    const ok = () => { B.error = ''; };
    let pend = 5;
    const listo = () => { if (--pend <= 0) { B.listo = true; avisarCambio(); congelarPronto(); } };
    const AP = B._ap = {
      resp: (snap) => { ok(); B.resp = mapResp(snap.docs); if (deServidor(snap)) B._srv.resp = true; consolidar(); },
      dia: (snap) => { ok(); const m = new Map(); snap.docs.forEach((d) => m.set(d.id, d.data())); B.diasDoc = m; if (deServidor(snap)) B._srv.dia = true; consolidar(); },
      sem: (snap) => { const m = new Map(); snap.docs.forEach((d) => { const x = d.data(); if (x && C.esFecha(d.id)) m.set(d.id, x); }); B.sem = m; consolidar(); },
      visto: (snap) => { const v = {}; snap.docs.forEach((d) => { const x = d.data(); v[d.id] = { ts: x.ts && x.ts.toMillis ? x.ts.toMillis() : (typeof x.ts === 'number' ? x.ts : 0), cat: x.cat || null, dev: typeof x.dev === 'number' ? x.dev : null }; }); B.visto = v; avisarCambio(); },
      cfg: (snap) => {
        let g = {}, p = {}; snap.docs.forEach((d) => { if (d.id === 'general') g = d.data() || {}; else if (d.id === 'privado') p = d.data() || {}; });
        B._gen = g; B._priv = p; B.cfg = Object.assign({}, g, { fueraJ: Object.assign({}, g.fueraJ || {}, p.fueraJ || {}) });
        migrarFuera(g); avisarCambio();
      },
      ctl: (snap) => { const m = new Map(); snap.docs.forEach((d) => m.set(d.id, d.data())); B.ctl = m; avisarCambio(); },
      indice: (d) => { B.indice = d.exists ? d.data() : {}; avisarCambio(); },
      aviso: (d) => { B.aviso = d.exists ? d.data() : null; avisarCambio(); }
    };
    B._q = {
      resp: (desde) => db.collection('bn_resp').where('f', '>=', desde || B.desdeISO),
      dia: (desde) => db.collection('bn_dia').where(id, '>=', desde || B.desdeISO),
      sem: () => db.collection('bn_sem').where(id, '>=', C.suma(C.hoy(), -400)),
      ctl: () => db.collection('bn_ctl').where('ts', '>=', Date.parse(B.desdeISO))
    };
    let p1 = true, p2 = true, p3 = true, p4 = true;
    B._subs.push(B._q.resp().onSnapshot((snap) => { contar(snap, p1); p1 = false; AP.resp(snap); if (pend > 0) listo(); }, mal));
    B._subs.push(B._q.dia().onSnapshot((snap) => { contar(snap, p2); p2 = false; AP.dia(snap); if (pend > 0) listo(); }, mal));
    B._subs.push(db.collection('bn_visto').onSnapshot((snap) => { contar(snap, p3); p3 = false; AP.visto(snap); if (pend > 0) listo(); }, mal));
    B._subs.push(db.collection('bn_cfg').onSnapshot((snap) => { contar(snap, p4); p4 = false; AP.cfg(snap); if (pend > 0) listo(); }, mal));
    let p5 = true;
    B._subs.push(B._q.sem().onSnapshot((snap) => { contar(snap, p5); p5 = false; AP.sem(snap); if (pend > 0) listo(); }, mal));
    let p6 = true, p7 = true, p8 = true;
    B._subs.push(db.collection('bn_meta').doc('indice').onSnapshot((d) => { if (p6) B.leer(1); p6 = false; AP.indice(d); }, () => {}));
    B._subs.push(db.collection('bn_aviso').doc('actual').onSnapshot((d) => { if (p7) B.leer(1); p7 = false; AP.aviso(d); }, () => {}));
    B._subs.push(B._q.ctl().onSnapshot((snap) => { contar(snap, p8); p8 = false; AP.ctl(snap); }, () => {}));
    B.actualizado = Date.now();
    return true;
  };

  // «fueraJ» (jugadores fuera del análisis + su motivo) antes estaba en el documento general, que leen los jugadores: se pasa al documento privado.
  async function migrarFuera(g) {
    if (B._migrado || !puedeEscribir() || !g.fueraJ || !Object.keys(g.fueraJ).length) return;
    B._migrado = true;
    try { const { db, FV } = api(); const lote = db.batch(); lote.set(db.collection('bn_cfg').doc('privado'), { fueraJ: g.fueraJ }, { merge: true }); lote.set(db.collection('bn_cfg').doc('general'), { fueraJ: FV.delete() }, { merge: true }); await lote.commit(); } catch (x) { B._migrado = false; }
  }

  // Botón «Actualizar»: vuelve a pedir al servidor solo lo último (3 días), no todo el período.
  B.refrescar = async () => {
    const A = api(); if (!A || !B._ap) throw new Error('sin-nube');
    const { db } = A, S = { source: 'server' }, AP = B._ap, corte = C.suma(C.hoy(), -3) > B.desdeISO ? C.suma(C.hoy(), -3) : B.desdeISO;
    const [r, d, v, c, k] = await Promise.all([B._q.resp(corte).get(S), B._q.dia(corte).get(S), db.collection('bn_visto').get(S), db.collection('bn_cfg').get(S), B._q.ctl().get(S).catch(() => null)]);
    B.leer(r.docs.length + d.docs.length + v.docs.length + c.docs.length + (k ? k.docs.length : 0));
    const nr = new Map(); B.resp.forEach((x, i) => { if (!(x.f >= corte)) nr.set(i, x); }); mapResp(r.docs).forEach((x, i) => nr.set(i, x)); B.resp = nr;
    const nd = new Map(); B.diasDoc.forEach((x, f) => { if (f < corte) nd.set(f, x); }); d.docs.forEach((x) => nd.set(x.id, x.data())); B.diasDoc = nd;
    B._srv.resp = B._srv.dia = true; consolidar();
    AP.visto(v); AP.cfg(c); if (k) AP.ctl(k);
    try { AP.aviso(await db.collection('bn_aviso').doc('actual').get(S)); B.leer(1); } catch (x) { /* nada */ }
    B.actualizado = Date.now(); B.error = ''; B.listo = true; avisarCambio();
  };

  /* ---------- Escribir (solo administradores) ---------- */
  const exige = () => { const A = api(); if (!A) throw new Error('sin-nube'); if (!puedeEscribir()) throw new Error('solo-admin'); return A; };
  const limpiarNull = (o) => { const out = {}; Object.keys(o).forEach((k) => { if (o[k] !== undefined) out[k] = o[k]; }); return out; };
  // Los jugadores fuera del análisis (y su motivo) van en un documento privado: los jugadores no pueden leerlo.
  B.ponerFuera = async (jid, motivo) => { const { db } = exige(); await db.collection('bn_cfg').doc('privado').set({ fueraJ: { [jid]: String(motivo || 'Fuera del análisis').slice(0, 80) } }, { merge: true }); };
  B.quitarFuera = async (jid) => { const { db, FV } = exige(); await db.collection('bn_cfg').doc('privado').set({ fueraJ: { [jid]: FV.delete() } }, { merge: true }); if (B._gen && B._gen.fueraJ && B._gen.fueraJ[jid]) await db.collection('bn_cfg').doc('general').set({ fueraJ: { [jid]: FV.delete() } }, { merge: true }); };
  B.guardarCfg = async (patch) => { const { db } = exige(); await db.collection('bn_cfg').doc('general').set(patch, { merge: true }); };
  // Día: etiqueta (MD, MD-1…), rival, minutos por categoría y nota.
  B.guardarDia = async (fecha, patch) => { const { db } = exige(); await db.collection('bn_dia').doc(fecha).set(limpiarNull(patch), { merge: true }); B.tocar(fecha); };
  // Corrección o ingreso manual de un jugador en un día (campos sueltos). null borra el campo.
  B.guardarJug = async (fecha, jid, campos) => { const { db } = exige(); await db.collection('bn_dia').doc(fecha).set({ ju: { [jid]: limpiarNull(campos) } }, { merge: true }); B.tocar(fecha); };
  B.quitarJug = async (fecha, jid) => { const { db, FV } = exige(); await db.collection('bn_dia').doc(fecha).update({ ['ju.' + jid]: FV.delete() }); B.tocar(fecha); };
  // Decide a qué día pertenece una respuesta de RPE contestada «fuera de horario».
  B.asignarRpe = async (idResp, fa) => { const { db } = exige(); await db.collection('bn_resp').doc(idResp).update({ fa, pr: 0 }); B.tocar(fa); B.tocar(idResp.slice(0, 10)); };
  B.borrarResp = async (idResp) => { const { db } = exige(); await db.collection('bn_resp').doc(idResp).delete(); B.tocar(idResp.slice(0, 10)); };
  // Borra el wellness o el RPE de un jugador en un día, y lo que el administrador había corregido a mano: queda como si no hubiese respondido.
  B.borrarRegistro = async (fecha, jid, tipo, idResp) => {
    const { db, FV } = exige(), lote = db.batch();
    if (idResp) { lote.delete(db.collection('bn_resp').doc(idResp)); lote.delete(db.collection('bn_ctl').doc(idResp)); }
    const campos = tipo === 'w' ? ['s', 'f', 'd', 'e', 'a', 'tqr', 'obs'] : ['rpe', 'min'], o = {};
    campos.forEach((k) => { o[k] = FV.delete(); });
    lote.set(db.collection('bn_dia').doc(fecha), { ju: { [jid]: o } }, { merge: true });
    await lote.commit(); B.tocar(fecha); if (idResp) B.tocar(idResp.slice(0, 10));
  };
  // Deja que el jugador responda de nuevo una encuesta ya contestada. También limpia lo que el administrador había corregido a mano
  // de ese bloque (si no, la corrección taparía la respuesta nueva). item: { id (de la respuesta), fecha (día donde se cuenta), jid, t, rv }.
  B.reactivar = async (items) => {
    const { db, FV } = exige(); const lote = db.batch();
    items.forEach(({ id, fecha, jid, t, rv }) => {
      lote.set(db.collection('bn_ctl').doc(id || `${fecha}_${jid}_${t}`), { rv: (rv || 1) + 1, ts: Date.now() });
      const o = {}; (t === 'w' ? ['s', 'f', 'd', 'e', 'a', 'tqr', 'obs'] : ['rpe', 'min']).forEach((k) => { o[k] = FV.delete(); });
      lote.set(db.collection('bn_dia').doc(fecha), { ju: { [jid]: o } }, { merge: true });
    });
    await lote.commit(); items.forEach((x) => { B.tocar(x.fecha); if (x.id) B.tocar(x.id.slice(0, 10)); });
  };
  B.enviarAviso = async (o) => {
    const { db } = exige();
    const x = { id: K.uid(), texto: String(o.texto || '').slice(0, 200), tipo: o.tipo || 'libre', fecha: o.fecha || C.hoy(), ts: Date.now(), cats: Array.isArray(o.cats) ? o.cats : [] };
    await db.collection('bn_aviso').doc('actual').set(x); return x;
  };
  B.quitarAviso = async () => { const { db } = exige(); await db.collection('bn_aviso').doc('actual').delete(); };

  /* ---------- Accesos de los jugadores (RUT → huella) ---------- */
  // Jugadores con RUT válido en sus antecedentes (solo el administrador los ve).
  B.jugadoresConRut = () => {
    const out = [], sin = [];
    ((K.state && K.state.informes) || []).forEach((inf) => (inf.jugadores || []).forEach((j) => {
      if (j.activo === false || (j.estado && j.estado !== 'inscrito')) return;
      const a = K.antecedentesDe ? K.antecedentesDe(inf, j.id) : null;
      if (a && C.rutValido(a.rut)) out.push({ j, rut: a.rut }); else sin.push({ j, inf, rut: a ? a.rut || '' : '' });
    }));
    return { con: out, sin };
  };
  B.publicarAccesos = async () => {
    const { db } = exige(), { con } = B.jugadoresConRut();
    const nuevo = {}, ok = [];
    for (const { j, rut } of con) {
      const h = await C.hashRut(rut), n = K.catEn ? K.catEn(j, C.hoy()) : K.catNum(j), nom = (j.nombres || String(j.nombre || '').split(' ')[0] || '').split(/\s+/)[0];
      nuevo[h] = { jid: j.id, n: nom, c: n || 0 }; ok.push(j.id);
    }
    const previos = (B.indice && Array.isArray(B.indice.hashes)) ? B.indice.hashes : [];
    let ops = [];
    Object.keys(nuevo).forEach((h) => { ops.push(['set', db.collection('bn_indice').doc(h), nuevo[h]]); ops.push(['set', db.collection('bn_ok').doc(nuevo[h].jid), { ok: true }]); });
    previos.filter((h) => !nuevo[h]).forEach((h) => ops.push(['del', db.collection('bn_indice').doc(h)]));
    for (let i = 0; i < ops.length; i += 400) {
      const lote = db.batch(); ops.slice(i, i + 400).forEach(([k, ref, v]) => (k === 'set' ? lote.set(ref, v) : lote.delete(ref))); await lote.commit();
    }
    await db.collection('bn_meta').doc('indice').set({ hashes: Object.keys(nuevo), n: ok.length, ts: Date.now() });
    return ok.length;
  };
  B.guardarRut = (jid, rut) => {
    const g = K.jugadorGlobal(jid); if (!g) return false;
    const inf = g.inf, txt = K.formatoRut ? K.formatoRut(rut) : rut;
    inf.antecedentes = inf.antecedentes || [];
    const ya = K.antecedentesDe(inf, jid);
    if (ya) ya.rut = txt; else inf.antecedentes.push({ id: K.uid(), jugadorId: jid, rut: txt });
    K.guardar(); return true;
  };

  /* ---------- Importar el historial (JSON generado desde el Excel) ---------- */
  // plan: { dias:[{fecha,label,rival,ju:{ 'CAT|NOMBRE': {s,f,d,e,a,tqr,obs,rpe,min} }}], mapa:{ 'CAT|NOMBRE': jid|null } }
  B.importar = async (plan, mapa, alAvance) => {
    const { db } = exige(); let n = 0, saltados = 0;
    const dias = plan.dias || [];
    for (let i = 0; i < dias.length; i++) {
      const d = dias[i]; if (!C.esFecha(d.fecha)) continue;
      const ju = {};
      Object.keys(d.ju || {}).forEach((k) => {
        const jid = mapa[k]; if (!jid || !K.jugadorGlobal(jid)) { saltados++; return; }
        const r = d.ju[k], cat = Number(String(k).split('|')[0].replace(/\D/g, '')) || null;
        const o = { cat };
        ['s', 'f', 'd', 'e', 'a', 'tqr', 'rpe', 'min'].forEach((c) => { if (typeof r[c] === 'number') o[c] = r[c]; });
        if (r.obs && r.obs !== '-') o.obs = String(r.obs).slice(0, 300);
        if (Object.keys(o).length > 1) { ju[jid] = o; n++; }
      });
      const lab = {}, riv = {};
      Array.from(new Set(Object.keys(d.ju || {}).map((k) => Number(String(k).split('|')[0].replace(/\D/g, ''))).filter((c) => [15, 16, 18, 20].includes(c)))).forEach((c) => { if (d.label) lab[c] = d.label; if (d.rival) riv[c] = d.rival; });
      const doc = { lab, riv, ju };
      await db.collection('bn_dia').doc(d.fecha).set(doc, { merge: true }); B.tocar(d.fecha);
      if (alAvance) alAvance(i + 1, dias.length);
    }
    return { registros: n, saltados };
  };

  /* ---------- Respaldo de Bienestar ---------- */
  // Todo lo de Bienestar que está en pantalla: respuestas de la ventana en vivo + semanas congeladas + criterios. No incluye RUT ni accesos.
  B.respaldoDatos = () => ({
    tipo: 'bienestar', v: 1, app: K.version, fecha: C.hoy(), desde: B.desdeISO,
    resp: Array.from(B.resp.entries()).map(([id, r]) => Object.assign({ id }, r)),
    dias: Array.from(B.diasDoc.entries()).map(([f, d]) => ({ f, d })),
    sem: Array.from(B.sem.values()),
    cfg: B._gen || {}, priv: B._priv || {}
  });
  B.respaldoArchivo = () => {
    if (!B.listo) throw new Error('aun-no');
    const blob = new Blob([JSON.stringify(B.respaldoDatos())], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `respaldo-bienestar-${C.hoy()}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    try { localStorage.setItem('bn_ult_respaldo', C.hoy()); } catch (e) { /* nada */ }
  };
  B.diasSinRespaldo = () => { try { const f = localStorage.getItem('bn_ult_respaldo'); return f && C.esFecha(f) ? C.dias(f, C.hoy()) : null; } catch (e) { return null; } };
  // Acepta el archivo de respaldo de Bienestar o un respaldo general que lo traiga. Escribe por tandas; las respuestas conservan su id (no se duplican).
  B.restaurar = async (obj, alAvance) => {
    const { db, TS } = exige(); const d = obj && obj.tipo === 'todo' && obj.bienestar ? obj.bienestar : obj;
    if (!d || d.tipo !== 'bienestar') throw new Error('formato');
    const ops = [];
    (d.resp || []).forEach((r) => { if (!r || !r.id || !/^\d{4}-\d{2}-\d{2}_[\w-]+_[wr]$/.test(r.id)) return; const x = Object.assign({}, r); delete x.id; x.ts = TS.fromMillis(typeof x.ts === 'number' ? x.ts : Date.now()); ops.push([db.collection('bn_resp').doc(r.id), x]); });
    (d.dias || []).forEach((x) => { if (x && C.esFecha(x.f) && x.d) ops.push([db.collection('bn_dia').doc(x.f), x.d]); });
    (d.sem || []).forEach((x) => { if (x && C.esFecha(x.lunes)) ops.push([db.collection('bn_sem').doc(x.lunes), x]); });
    ops.push([db.collection('bn_cfg').doc('general'), d.cfg || {}, { merge: true }]);
    if (d.priv && Object.keys(d.priv).length) ops.push([db.collection('bn_cfg').doc('privado'), d.priv, { merge: true }]);
    for (let i = 0; i < ops.length; i += 400) {
      const lote = db.batch(); ops.slice(i, i + 400).forEach(([ref, v, o]) => lote.set(ref, v, o || {})); await lote.commit();
      if (alAvance) alAvance(Math.min(i + 400, ops.length), ops.length);
    }
    return { documentos: ops.length, respuestas: (d.resp || []).length, semanas: (d.sem || []).length };
  };

  /* ---------- Avisos para el administrador (punto rojo en la barra y franja en «Hoy») ---------- */
  // Días de entrenamiento o partido con RPE pero sin minutos (la carga UA no se puede calcular).
  B.minutosFaltan = () => {
    const out = [], hoy = C.hoy();
    [15, 16, 18, 20].forEach((cat) => {
      const dias = [];
      for (let f = B.desdeISO; f <= hoy; f = C.suma(f, 1)) {
        const d = B.datos[f]; if (!d) continue;
        const et = C.etq(d, cat).label; if (et === 'LIBRE' || et === 'SIN SESIÓN') continue;
        const falta = Object.keys(d.ju || {}).some((jid) => { const r = d.ju[jid]; return typeof r.rpe === 'number' && Number(r.cat || 0) === cat && C.minutosDe(B.datos, f, jid, cat) == null; });
        if (falta) dias.push(f);
      }
      if (dias.length) out.push({ cat, dias });
    });
    return out;
  };
  // Teléfonos con la fecha u hora corridas más de 6 horas (el jugador avisa su hora con cada ingreso).
  B.relojesMalos = () => {
    const out = [], lim = 6 * 3600e3, hoy = Date.now();
    Object.keys(B.visto).forEach((jid) => { const v = B.visto[jid]; if (v && v.ts && v.dev != null && hoy - v.ts < 2 * 864e5 && Math.abs(v.dev - v.ts) > lim) out.push({ jid, dif: v.dev - v.ts, ts: v.ts }); });
    return out;
  };
  B.alertas = () => {
    if (!B.listo) return { n: 0, minutos: [], relojes: [], rev: 0 };
    const minutos = B.minutosFaltan(), relojes = B.relojesMalos(), rev = B.porRevisar().length;
    return { n: minutos.length + relojes.length + (rev ? 1 : 0), minutos, relojes, rev };
  };
  // Enciende o apaga el puntito rojo de la pestaña Bienestar sin repintar la pantalla.
  B.alertasCambio = () => {
    const b = document.querySelector('#nav [data-nav="bienestar"]'); if (!b) return;
    const hay = K.rol === 'admin' && B.alertas().n > 0;
    b.classList.toggle('con-punto', hay); b.setAttribute('aria-label', hay ? 'Bienestar, hay algo por hacer' : 'Bienestar');
  };

  /* ---------- Accesos sin publicar ---------- */
  const cacheHash = new Map();
  B.contarSinPublicar = async () => {
    const { con } = B.jugadoresConRut(), pub = new Set((B.indice && B.indice.hashes) || []); let falta = 0;
    for (const { rut } of con) { let h = cacheHash.get(rut); if (!h) { h = await C.hashRut(rut); cacheHash.set(rut, h); } if (!pub.has(h)) falta++; }
    const sobran = (B.indice && B.indice.hashes ? B.indice.hashes : []).filter((h) => !new Set(con.map(({ rut }) => cacheHash.get(rut))).has(h)).length;
    const n = falta + sobran; if (B.sinPublicar !== n) { B.sinPublicar = n; avisarCambio(); }
    return n;
  };

  /* ---------- Lecturas útiles para las pantallas ---------- */
  B.registro = (fecha, jid) => C.reg(B.datos, fecha, jid);
  B.respuestasDe = (fecha) => { const d = B.datos[fecha]; return d ? d.ju : {}; };
  B.porRevisar = () => {
    const out = []; B.resp.forEach((r, id) => { if (r.pr) out.push(Object.assign({ id }, r)); });
    return out.sort((a, b) => (a.ts || 0) - (b.ts || 0));
  };
  B.ctlAbierto = (fecha, jid, t, rv) => { const c = B.ctl.get(`${fecha}_${jid}_${t}`); return !!(c && c.rv > (rv || 1)); };
})();

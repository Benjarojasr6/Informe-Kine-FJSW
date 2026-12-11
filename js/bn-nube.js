/* Bienestar · conexión con la nube (v1.9.58). Colecciones nuevas, todas con prefijo «bn_», que no tocan nada de lo anterior:
   bn_resp (respuestas de los jugadores) · bn_dia (calendario, minutos y correcciones) · bn_visto (último ingreso) · bn_aviso (aviso para la app)
   bn_cfg (criterios y accesos publicados) · bn_ctl (reactivaciones) · bn_indice y bn_ok (acceso por RUT, solo lo lee la página del jugador). */
(function () {
  const K = window.K, C = K.bnc;
  const B = (K.bn = {
    cfg: {}, datos: {}, visto: {}, aviso: null, resp: new Map(), diasDoc: new Map(), ctl: new Map(),
    listo: false, sinNube: false, error: '', _subs: [], _api: null, desdeISO: ''
  });
  const api = () => B._api || (K.nube && K.nube.bnApi ? K.nube.bnApi() : null);
  const puedeEscribir = () => K.rol === 'admin' || !!B._api;
  B.puedeEscribir = puedeEscribir;
  const avisarCambio = () => { clearTimeout(B._t); B._t = setTimeout(() => { if (B.alCambiar) B.alCambiar(); }, 120); };

  /* ---------- Consolidar: respuestas + días oficiales → B.datos[fecha] ---------- */
  const ITEMS = ['s', 'f', 'd', 'e', 'a'];
  function consolidar() {
    const datos = {}, dia = (f) => datos[f] || (datos[f] = { label: '', rival: '', lab: {}, riv: {}, min: {}, ju: {}, nota: '', ses: null });
    B.resp.forEach((r, id) => {
      if (!r || !r.jid || !C.esFecha(r.f)) return;
      const f = r.t === 'r' ? (C.esFecha(r.fa) ? r.fa : r.f) : r.f, d = dia(f), x = d.ju[r.jid] || (d.ju[r.jid] = {});
      if (r.cat) x.cat = Number(r.cat);
      const meta = { id, ts: r.ts || 0, fuera: r.fuera ? 1 : 0, mot: r.mot || '', hh: r.hh || '', pr: r.pr ? 1 : 0, f: r.f, fa: f, rv: r.rv || 1 };
      if (r.t === 'w') { ITEMS.forEach((k, i) => { x[k] = Array.isArray(r.v) && typeof r.v[i] === 'number' ? r.v[i] : null; }); x.tqr = typeof r.tqr === 'number' ? r.tqr : null; x.obs = r.mol || ''; x.w = meta; }
      else if (r.t === 'r') { x.rpe = typeof r.rpe === 'number' ? r.rpe : null; x.rObs = r.mol || ''; x.r = meta; }
    });
    B.diasDoc.forEach((dd, f) => {
      if (!C.esFecha(f)) return;
      const d = dia(f); d.label = dd.label || ''; d.rival = dd.rival || ''; d.lab = dd.lab && typeof dd.lab === 'object' ? dd.lab : {}; d.riv = dd.riv && typeof dd.riv === 'object' ? dd.riv : {}; d.min = dd.min && typeof dd.min === 'object' ? dd.min : {}; d.nota = dd.nota || ''; d.ses = dd.ses || null;
      Object.keys(dd.ju || {}).forEach((jid) => { const o = dd.ju[jid]; if (!o || typeof o !== 'object') return; const x = d.ju[jid] || (d.ju[jid] = {}); Object.keys(o).forEach((k) => { if (o[k] !== null && o[k] !== undefined) x[k] = o[k]; }); x.man = true; });
    });
    B.datos = datos;
    avisarCambio();
  }
  B.consolidar = consolidar;

  /* ---------- Escuchar ---------- */
  B.detener = () => { B._subs.forEach((u) => { try { u(); } catch (x) { /* nada */ } }); B._subs = []; B.listo = false; };
  B.iniciar = (opt) => {
    opt = opt || {};
    if (B._iniciado && !opt.forzar) return B.listo;
    const A = api();
    if (!A) { B.sinNube = true; B.error = ''; return false; }
    B.sinNube = false; B._iniciado = true; B.detener();
    const { db } = A;
    B.desdeISO = opt.desde || C.suma(C.hoy(), -150);
    const mal = (x) => { B.error = (x && x.code === 'permission-denied') ? 'permisos' : 'red'; B.listo = false; avisarCambio(); };
    const ok = () => { B.error = ''; };
    let pend = 4;
    const listo = () => { if (--pend <= 0) { B.listo = true; avisarCambio(); } };
    const AP = B._ap = {
      resp: (snap) => { ok(); const m = new Map(); snap.docs.forEach((d) => { const x = d.data(); const ts = x.ts && x.ts.toMillis ? x.ts.toMillis() : (typeof x.ts === 'number' ? x.ts : Date.now()); m.set(d.id, Object.assign({}, x, { ts })); }); B.resp = m; consolidar(); },
      dia: (snap) => { ok(); const m = new Map(); snap.docs.forEach((d) => m.set(d.id, d.data())); B.diasDoc = m; consolidar(); },
      visto: (snap) => { const v = {}; snap.docs.forEach((d) => { const x = d.data(); v[d.id] = { ts: x.ts && x.ts.toMillis ? x.ts.toMillis() : (typeof x.ts === 'number' ? x.ts : 0), cat: x.cat || null }; }); B.visto = v; avisarCambio(); },
      cfg: (snap) => { snap.docs.forEach((d) => { if (d.id === 'general') B.cfg = d.data() || {}; }); avisarCambio(); },
      ctl: (snap) => { const m = new Map(); snap.docs.forEach((d) => m.set(d.id, d.data())); B.ctl = m; avisarCambio(); },
      indice: (d) => { B.indice = d.exists ? d.data() : {}; avisarCambio(); },
      aviso: (d) => { B.aviso = d.exists ? d.data() : null; avisarCambio(); }
    };
    const qResp = () => db.collection('bn_resp').where('f', '>=', B.desdeISO);
    B._subs.push(qResp().onSnapshot((snap) => { AP.resp(snap); if (pend > 0) listo(); }, mal));
    B._subs.push(db.collection('bn_dia').onSnapshot((snap) => { AP.dia(snap); if (pend > 0) listo(); }, mal));
    B._subs.push(db.collection('bn_visto').onSnapshot((snap) => { AP.visto(snap); if (pend > 0) listo(); }, mal));
    B._subs.push(db.collection('bn_cfg').onSnapshot((snap) => { AP.cfg(snap); if (pend > 0) listo(); }, mal));
    B._subs.push(db.collection('bn_meta').doc('indice').onSnapshot(AP.indice, () => {}));
    B._subs.push(db.collection('bn_aviso').doc('actual').onSnapshot(AP.aviso, () => {}));
    B._subs.push(db.collection('bn_ctl').onSnapshot(AP.ctl, () => {}));
    B._qResp = qResp;
    B.actualizado = Date.now();
    return true;
  };

  // Botón «Actualizar»: vuelve a pedir todo al servidor (sin recargar la página ni volver a entrar).
  B.refrescar = async () => {
    const A = api(); if (!A || !B._ap) throw new Error('sin-nube');
    const { db } = A, S = { source: 'server' }, AP = B._ap;
    const [r, d, v, c, k] = await Promise.all([B._qResp().get(S), db.collection('bn_dia').get(S), db.collection('bn_visto').get(S), db.collection('bn_cfg').get(S), db.collection('bn_ctl').get(S).catch(() => null)]);
    AP.resp(r); AP.dia(d); AP.visto(v); AP.cfg(c); if (k) AP.ctl(k);
    try { AP.aviso(await db.collection('bn_aviso').doc('actual').get(S)); } catch (x) { /* nada */ }
    B.actualizado = Date.now(); B.error = ''; B.listo = true; avisarCambio();
  };

  /* ---------- Escribir (solo administradores) ---------- */
  const exige = () => { const A = api(); if (!A) throw new Error('sin-nube'); if (!puedeEscribir()) throw new Error('solo-admin'); return A; };
  const limpiarNull = (o) => { const out = {}; Object.keys(o).forEach((k) => { if (o[k] !== undefined) out[k] = o[k]; }); return out; };
  B.ponerFuera = async (jid, motivo) => { const { db } = exige(); await db.collection('bn_cfg').doc('general').set({ fueraJ: { [jid]: String(motivo || 'Fuera del análisis').slice(0, 80) } }, { merge: true }); };
  B.quitarFuera = async (jid) => { const { db, FV } = exige(); await db.collection('bn_cfg').doc('general').update({ ['fueraJ.' + jid]: FV.delete() }); };
  B.guardarCfg = async (patch) => { const { db } = exige(); await db.collection('bn_cfg').doc('general').set(patch, { merge: true }); };
  // Día: etiqueta (MD, MD-1…), rival, minutos por categoría y nota.
  B.guardarDia = async (fecha, patch) => { const { db } = exige(); await db.collection('bn_dia').doc(fecha).set(limpiarNull(patch), { merge: true }); };
  // Corrección o ingreso manual de un jugador en un día (campos sueltos). null borra el campo.
  B.guardarJug = async (fecha, jid, campos) => { const { db } = exige(); await db.collection('bn_dia').doc(fecha).set({ ju: { [jid]: limpiarNull(campos) } }, { merge: true }); };
  B.quitarJug = async (fecha, jid) => { const { db, FV } = exige(); await db.collection('bn_dia').doc(fecha).update({ ['ju.' + jid]: FV.delete() }); };
  // Decide a qué día pertenece una respuesta de RPE contestada «fuera de horario».
  B.asignarRpe = async (idResp, fa) => { const { db } = exige(); await db.collection('bn_resp').doc(idResp).update({ fa, pr: 0 }); };
  B.borrarResp = async (idResp) => { const { db } = exige(); await db.collection('bn_resp').doc(idResp).delete(); };
  // Borra el wellness o el RPE de un jugador en un día, y lo que el administrador había corregido a mano: queda como si no hubiese respondido.
  B.borrarRegistro = async (fecha, jid, tipo, idResp) => {
    const { db, FV } = exige(), lote = db.batch();
    if (idResp) { lote.delete(db.collection('bn_resp').doc(idResp)); lote.delete(db.collection('bn_ctl').doc(idResp)); }
    const campos = tipo === 'w' ? ['s', 'f', 'd', 'e', 'a', 'tqr', 'obs'] : ['rpe', 'min'], o = {};
    campos.forEach((k) => { o[k] = FV.delete(); });
    lote.set(db.collection('bn_dia').doc(fecha), { ju: { [jid]: o } }, { merge: true });
    await lote.commit();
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
    await lote.commit();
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
      await db.collection('bn_dia').doc(d.fecha).set(doc, { merge: true });
      if (alAvance) alAvance(i + 1, dias.length);
    }
    return { registros: n, saltados };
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

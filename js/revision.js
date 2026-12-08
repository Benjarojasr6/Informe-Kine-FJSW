/* v1.9.28 · Dos ayudas para dejar los datos en orden, sin borrar nada por tu cuenta:
   1) Ajustes → «Datos por completar»: lista lo que falta en casos y jugadores y es relevante para la estadística
      (tejido afectado, cómo ocurrió, terreno, gravedad por definir, zonas, diagnóstico, altas, posición, año de nacimiento).
      Cada ítem se completa ahí mismo, se abre su ficha o se marca «Sin dato» (queda vacío y deja de aparecer).
   2) Chequeo de salud → «Revisar y corregir»: cada registro suelto (ligado a algo que ya no existe, fecha ilegible, imagen muy pesada)
      se puede reasignar, desvincular, editar o eliminar desde la misma ventana. */
(function () {
  const K = window.K;
  const e = K.esc;
  const fh = (iso) => (iso ? K.fechaCorta(String(iso).slice(0, 10)) : 'sin fecha');
  const pl = (n, s, p) => n + ' ' + (n === 1 ? s : p);
  const scrollSeguro = (fn) => { const y = window.scrollY; fn(); requestAnimationFrame(() => window.scrollTo(0, y)); };

  /* =============== 1) DATOS POR COMPLETAR =============== */
  const POSICIONES = ['Portero', 'Defensa', 'Volante', 'Delantero'];
  const anios = () => { const y = new Date().getFullYear(), l = []; for (let a = y - 11; a >= y - 22; a--) l.push(String(a)); return l; };
  const dias = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
  const tieneSD = (r, k) => Array.isArray(r.sinDato) && r.sinDato.includes(k);
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const CAMPOS = [
    { id: 'tejido', t: 'caso', tit: 'Tejido afectado', ayuda: 'Se usa en el gráfico de tejidos del informe.', falta: (c) => !K.tejidosDe(c).length, ctl: 'sel', op: () => K.TEJIDOS },
    { id: 'mecanismo', t: 'caso', tit: 'Cómo ocurrió (partido, entrenamiento…)', ayuda: 'Se usa en las estadísticas de mecanismo de lesión.', falta: (c) => !c.mecanismo, ctl: 'sel', op: () => K.MECANISMOS },
    { id: 'terreno', t: 'caso', tit: 'Terreno de juego', ayuda: 'Se pide cuando ocurrió en partido o entrenamiento.', falta: (c) => !c.terreno && ['partido', 'amistoso', 'entrenamiento'].includes(c.mecanismo), ctl: 'sel', op: () => K.TERRENOS.map((x) => [x, x]) },
    { id: 'gravedad', t: 'caso', tit: 'Gravedad por definir', ayuda: 'Cuenta como «por definir» en los gráficos de gravedad.', falta: (c) => c.gravedad === 'pordefinir', ctl: 'sel', op: () => K.GRAV_ORDEN.filter((g) => g !== 'pordefinir').map((g) => [g, K.GRAVEDADES[g]]) },
    { id: 'zonas', t: 'caso', tit: 'Zona del cuerpo', ayuda: 'Se marca en el mapa corporal: abre el caso para elegirla.', falta: (c) => !(c.zonas || []).length, ctl: 'editar' },
    { id: 'titulo', t: 'caso', tit: 'Diagnóstico (nombre de la lesión o molestia)', ayuda: 'Se usa en «lesiones más comunes» y en la ficha.', falta: (c) => !String(c.titulo || '').trim(), ctl: 'texto' },
    { id: 'alta', t: 'caso', tit: 'Lesión abierta hace más de 60 días', ayuda: 'Sin alta ni semanas estimadas, los días de baja siguen sumando hasta hoy. Pon la fecha de alta o marca «Sigue en curso».', falta: (c) => c.tipo === 'lesion' && !c.alta && (c.semanas === '' || c.semanas == null) && ISO.test(c.inicio || '') && dias(c.inicio, K.hoy()) > 60, ctl: 'fecha', sd: 'Sigue en curso' },
    { id: 'seguro', t: 'at', tit: 'Derivaciones al seguro sin motivo', ayuda: 'En «Uso del seguro» salen como «Sin especificar». Elige el motivo desde aquí o ábrela para editarla; si no lo recuerdas, marca «Sin especificar» y queda así en el informe.', falta: (a) => (Number((a.trat || {}).seguro) || 0) > (a.motSeguro || []).length, ctl: 'sel', op: () => K.MOTIVOS_SEGURO, sd: 'Sin especificar' },
    { id: 'posicion', t: 'jug', tit: 'Jugadores sin posición', ayuda: 'Se usa para agrupar por puesto.', falta: (j) => K.enInf(j) && !j.posicion, ctl: 'sel', op: () => POSICIONES.map((x) => [x, x]) },
    { id: 'nacimiento', t: 'jug', tit: 'Jugadores sin año de nacimiento', ayuda: 'Se usa para calcular la edad.', falta: (j) => K.enInf(j) && !j.nacimiento, ctl: 'sel', op: () => anios().map((x) => [x, x]) },
    // v1.9.42: más datos por completar, cada uno con su acceso directo
    { id: 'pierna', t: 'jug', tit: 'Jugadores sin pierna dominante', ayuda: 'Se usa en la ficha y en el informe del jugador.', falta: (j) => K.enInf(j) && !j.pierna, ctl: 'sel', op: () => ['Derecha', 'Izquierda', 'Ambas'].map((x) => [x, x]) },
    { id: 'rango', t: 'jug', tit: 'Jugadores fuera del año de nacimiento de su categoría', ayuda: 'Cada categoría tiene sus años de nacimiento (Sub 15 = 2011, Sub 16 = 2010, Sub 18 = 2008 y 2009, Sub 20 = 2006 y 2007 en 2026). Elige qué es cada uno: jugador excepción (es mayor que su categoría) o jugador de categoría menor (Sub 13 / Sub 14). Si es menor que su categoría y solo juega a veces, lo normal es dejarlo en la categoría de su edad y marcar «También juega en» en Datos y foto. Si está bien así, marca «Está bien así».', falta: (j) => K.fueraDeRango(j), ctl: 'sel', op: () => [['sobre', 'Jugador excepción (mayor que su categoría)'], ['m14', 'Es de categoría menor (Sub 14)'], ['m13', 'Es de categoría menor (Sub 13)']], set: (j, v) => { if (v === 'sobre') { j.excepcion = true; delete j.catMenor; } else if (v === 'm14') { j.catMenor = 14; delete j.excepcion; delete j.excepcionNota; } else if (v === 'm13') { j.catMenor = 13; delete j.excepcion; delete j.excepcionNota; } }, sd: 'Está bien así' },
    { id: 'apellido', t: 'jug', tit: 'Jugadores con el apellido incompleto («.»)', ayuda: 'Quedaron con un punto en vez del segundo apellido. Ábrelos y escribe el nombre completo.', falta: (j) => /(^|\s)\.(\s|$)/.test(String(j.nombre || '')) || j.apellido2 === '.', ctl: 'editar' },
    { id: 'atsincaso', t: 'at', tit: 'Atenciones de molestia sin lesión o molestia asociada', ayuda: 'Una atención de molestia debe ir ligada a lo que se está tratando. Elige aquí a cuál pertenece; si no corresponde a ninguna, marca «Sin lesión asociada».', lista: (inf) => (inf.atenciones || []).filter((a) => a.clase === 'molestia'), falta: (a) => !a.casoId, ctl: 'sel', op: (r, inf) => (inf.casos || []).filter((c) => c.jugadorId === r.jugadorId).sort((x, y) => String(y.inicio || '').localeCompare(String(x.inicio || ''))).map((c) => [c.id, `${fh(c.inicio)} · ${c.titulo || 'sin diagnóstico'}${K.casoPartidoTxt(c)}`]), set: (r, v) => { r.casoId = v; }, sd: 'Sin lesión asociada' },
    { id: 'atsintrat', t: 'at', tit: 'Atenciones sin tratamiento ni intervención', ayuda: 'Toda atención debe dejar al menos una intervención. Si solo evaluaste o no se hizo nada, elige la opción que corresponda.', lista: (inf) => inf.atenciones || [], falta: (a) => !Object.keys(a.trat || {}).some((k) => Number(a.trat[k]) > 0), ctl: 'sel', op: () => [['soloeval', 'Solo evaluación'], ['sinint', 'Sin intervención']], set: (r, v) => { r.trat = Object.assign({}, r.trat || {}, { [v]: 1 }); }, sd: 'Dejar así' },
    { id: 'partsinfecha', t: 'part', tit: 'Partidos sin fecha', ayuda: 'Cada partido necesita fecha para contar en el calendario y en el informe. Ábrelo y ponla.', lista: (inf) => inf.partidos || [], falta: (p) => !p.fecha, ctl: 'editar', sd: 'Dejar así' },
    { id: 'partpend', t: 'part', tit: 'Partidos con fecha pasada que siguen sin cerrar', ayuda: 'Ábrelo y deja el resultado y los minutos, o elimínalo si no se jugó (por ejemplo, si quedó vacío por error).', lista: (inf) => inf.partidos || [], falta: (p) => !!p.fecha && ISO.test(p.fecha) && p.fecha < K.hoy() && !p.jugado && !p.susp, ctl: 'editar', sd: 'Dejar así' },
    { id: 'activacion', t: 'seg', tit: 'Activaciones del seguro sin fecha', ayuda: 'La fecha de activación ordena el uso del seguro y sus derivaciones. Pon la fecha aquí mismo.', lista: (inf) => inf.seguros || [], falta: (s) => !s.activacion, ctl: 'fecha', sd: 'Dejar así' }
  ];
  const lista = (inf, c) => c.lista ? c.lista(inf) : (c.t === 'jug' ? inf.jugadores || [] : c.t === 'at' ? (inf.atenciones || []).filter((a) => Number((a.trat || {}).seguro) > 0) : (inf.casos || []).filter((x) => x.tipo === 'lesion' || x.tipo === 'molestia'));
  const nomJ = (inf, id) => { const j = (inf.jugadores || []).find((x) => x.id === id); return j ? j.nombre : 'Jugador'; };
  K.datosPendientes = (inf) => CAMPOS.map((c) => {
    const todos = lista(inf, c).filter((r) => c.falta(r)), items = todos.filter((r) => !tieneSD(r, c.id));
    const marcados = lista(inf, c).filter((r) => tieneSD(r, c.id)).length;
    items.sort((a, b) => String(b.inicio || b.fecha || '').localeCompare(String(a.inicio || a.fecha || '')) || String(a.nombre || '').localeCompare(String(b.nombre || ''), 'es'));
    return { c, items, marcados };
  });
  const ctlHTML = (c, r) => {
    const base = `data-acc-change="pendSet" data-t="${c.t}" data-id="${r.id}" data-k="${c.id}" aria-label="${e(c.tit)}"`;
    if (c.ctl === 'sel') { const ops = c.op(r, K.inf()); return ops.length ? `<select class="pend-ctl" ${base}><option value="">Elegir…</option>${K.opts(ops, '')}</select>` : '<span class="suave">No tiene casos: ábrela</span>'; }
    if (c.ctl === 'texto') return `<input type="text" class="pend-ctl" ${base} placeholder="Escribe el diagnóstico" maxlength="120" autocomplete="off">`;
    if (c.ctl === 'fecha') return `<input type="date" class="pend-ctl" ${base} min="${e(r.inicio || '')}" max="${e(K.hoy())}">`;
    return '';
  };
  K.tarjetaPendientes = () => {
    const inf = K.inf(); if (!inf) return '';
    const gs = K.datosPendientes(inf), total = gs.reduce((t, g) => t + g.items.length, 0), ab = K.ui.pendAbierto || (K.ui.pendAbierto = {});
    const cab = total ? `<span class="pend-n">${pl(total, 'dato', 'datos')} por revisar</span>` : '<span class="pend-n ok">Todo al día</span>';
    const cuerpo = gs.filter((g) => g.items.length || g.marcados).map((g) => {
      const c = g.c, abierto = !!ab[c.id], hayItems = g.items.length > 0;
      const filas = g.items.map((r) => {
        const quien = c.quien ? c.quien(inf, r) : c.t === 'part' ? `${e(r.rival || 'sin rival')} <span class="suave">· ${fh(r.fecha)}${K.etiquetaCatPartido && K.etiquetaCatPartido(r) ? ' · ' + e(K.etiquetaCatPartido(r)) : ''}</span>` : c.t === 'seg' ? `${e(nomJ(inf, r.jugadorId))} <span class="suave">· ${e(r.diagnostico || 'sin diagnóstico')}</span>` : c.t === 'jug' ? e(r.nombre) : c.id === 'atsincaso' || c.id === 'atsintrat' ? `${e(nomJ(inf, r.jugadorId))} <span class="suave">· ${fh(r.fecha)}${r.notas ? ' · ' + e(String(r.notas).slice(0, 40)) : ''}</span>` : c.t === 'at' ? `${e(nomJ(inf, r.jugadorId))} <span class="suave">· ${fh(r.fecha)} · ${(Number((r.trat || {}).seguro) || 0) - (r.motSeguro || []).length > 1 ? (Number((r.trat || {}).seguro) || 0) - (r.motSeguro || []).length + ' derivaciones' : '1 derivación'}</span>` : `${e(nomJ(inf, r.jugadorId))} <span class="suave">· ${fh(r.inicio)} · ${e(r.titulo || 'sin diagnóstico')}</span>`;
        return `<li class="pend-f"><div class="pend-q">${quien}</div><div class="pend-a">${ctlHTML(c, r)}<button type="button" class="btn sec pend-b" data-acc="pendEditar" data-t="${c.t}" data-id="${r.id}">${c.ctl === 'editar' ? 'Abrir caso' : 'Abrir'}</button><button type="button" class="btn ghost pend-b" data-acc="pendSin" data-t="${c.t}" data-id="${r.id}" data-k="${c.id}">${e(c.sd || 'Sin dato')}</button></div></li>`;
      }).join('');
      return `<div class="pend-g"><button type="button" class="pend-h" data-acc="pendAbrir" data-k="${c.id}" aria-expanded="${abierto}"><b>${e(c.tit)}</b><span class="pend-c${hayItems ? '' : ' ok'}">${hayItems ? g.items.length : '✓'}</span></button>
        ${abierto ? `<div class="pend-cuerpo"><p class="suave" style="margin:0 0 8px">${e(c.ayuda)}</p>
          ${hayItems ? `<ul class="pend-l">${filas}</ul><div class="fila wrap gap"><button type="button" class="btn sec chico" data-acc="pendSinTodos" data-k="${c.id}">Marcar todos como «${e(c.sd || 'sin dato')}»</button></div>` : '<p class="suave" style="margin:0">No queda nada por completar aquí.</p>'}
          ${g.marcados ? `<p class="suave" style="margin:8px 0 0">${pl(g.marcados, 'registro marcado', 'registros marcados')} como «${e(c.sd || 'sin dato')}». <button type="button" class="pend-link" data-acc="pendReset" data-k="${c.id}">Volver a pedirlos</button></p>` : ''}</div>` : ''}</div>`;
    }).join('');
    return `<div class="card pend-card"><div class="fila sb"><h2 style="margin:0">Datos por completar</h2>${cab}</div>
      <p class="sub">Lo que falta en los registros de <b>${e(inf.nombre)}</b> y sirve para las estadísticas. Complétalo aquí mismo, ábrelo para editarlo, o marca «Sin dato» si no lo recuerdas: queda vacío y deja de aparecer. Nada se borra.</p>
      ${cuerpo || '<p class="suave" style="margin:0">No hay nada por completar. Buen trabajo.</p>'}</div>`;
  };
  const buscar = (t, id) => { const inf = K.inf(); return (t === 'jug' ? inf.jugadores : t === 'at' ? inf.atenciones || [] : t === 'part' ? inf.partidos || [] : t === 'seg' ? inf.seguros || [] : inf.casos || []).find((x) => x.id === id); };
  const campo = (k) => CAMPOS.find((c) => c.id === k);
  const fin = (msg) => { K.guardar(); scrollSeguro(() => K.render()); if (msg) K.aviso(msg); };
  const marcar = (r, k) => { r.sinDato = Array.from(new Set((r.sinDato || []).concat(k))); };
  Object.assign(K.acciones, {
    pendAbrir(el) { const a = K.ui.pendAbierto || (K.ui.pendAbierto = {}); a[el.dataset.k] = !a[el.dataset.k]; scrollSeguro(() => K.render()); },
    pendSet(el) {
      const r = buscar(el.dataset.t, el.dataset.id), k = el.dataset.k, v = String(el.value || '').trim(); if (!r || !v) return;
      if (k === 'alta' && r.inicio && v < r.inicio) { K.aviso('El alta no puede ser antes del inicio', true); el.value = ''; return; }
      if (campo(k).set) campo(k).set(r, v); else if (k === 'seguro') { if (!K.MOTIVOS_SEGURO.some((m) => m[0] === v)) return; r.motSeguro = (r.motSeguro || []).concat(v); } else r[k] = v;
      if (Array.isArray(r.sinDato)) r.sinDato = r.sinDato.filter((x) => x !== k);
      fin('Guardado');
    },
    pendSin(el) { const r = buscar(el.dataset.t, el.dataset.id); if (!r) return; marcar(r, el.dataset.k); fin('Quedó sin dato'); },
    pendSinTodos(el) {
      const c = campo(el.dataset.k), inf = K.inf(), g = K.datosPendientes(inf).find((x) => x.c.id === c.id);
      K.confirmar(`¿Marcar ${pl(g.items.length, 'registro', 'registros')} como «${c.sd || 'sin dato'}»? Quedan vacíos y dejan de aparecer aquí; puedes volver a pedirlos cuando quieras.`, 'Marcar', () => { g.items.forEach((r) => marcar(r, c.id)); fin('Marcado'); });
    },
    pendReset(el) { const c = campo(el.dataset.k), inf = K.inf(); lista(inf, c).forEach((r) => { if (tieneSD(r, c.id)) { r.sinDato = r.sinDato.filter((x) => x !== c.id); if (!r.sinDato.length) delete r.sinDato; } }); fin('Listos para completar'); },
    pendEditar(el) { const r = buscar(el.dataset.t, el.dataset.id); if (!r) return; if (el.dataset.t === 'jug') K.formJugador(r); else if (el.dataset.t === 'at') K.formAtencion({ rec: r }); else if (el.dataset.t === 'part') K.acciones.editPartido({ dataset: { id: r.id } }); else if (el.dataset.t === 'seg') K.seguroEditar(r.id); else K.formCaso({ rec: r }); }
  });

  /* =============== 2) CHEQUEO DE SALUD → REVISAR Y CORREGIR =============== */
  const FECHA_OK = /^\d{4}-\d{2}-\d{2}$/;
  const todosJug = () => { const m = new Map(); K.state.informes.forEach((i) => (i.jugadores || []).forEach((j) => m.set(j.id, j))); return m; };
  const nombreDe = (m, id) => (m.get(id) ? m.get(id).nombre : 'jugador que ya no existe');
  const quitar = (arr, rec) => { const i = arr.indexOf(rec); if (i >= 0) arr.splice(i, 1); };
  // Cada grupo: { tit, ayuda, items: [{ q, sub, ops: [{ txt, peligro, sel, opciones, fn }] }], masivo? }
  K.problemasDetalle = () => {
    const J = todosJug(), jopc = () => Array.from(J.values()).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map((j) => [j.id, j.nombre]);
    const G = {}; const g = (k, tit, ayuda) => (G[k] = G[k] || { tit, ayuda, items: [] });
    const conf = (msg, fn) => () => K.confirmarEscribiendo('eliminar', msg, 'Eliminar', fn, true);
    const reasignar = (inf, lista, rec, extra) => ({ txt: 'Asignar a…', sel: true, opciones: jopc(), fn: (v) => { rec.jugadorId = v; if (extra) extra(rec, v); } });
    const elim = (inf, k, rec, txt) => ({ txt: 'Eliminar', peligro: true, conf: txt, fn: () => quitar(inf[k], rec) });
    const nom = K.state.informes.length > 1 ? (inf) => ' · ' + inf.nombre : () => '';
    K.state.informes.forEach((inf) => {
      const casos = new Map((inf.casos || []).map((c) => [c.id, c])), segs = new Map((inf.seguros || []).map((s) => [s.id, s]));
      (inf.casos || []).forEach((c) => { if (!J.has(c.jugadorId)) g('casoJ', 'Casos de un jugador que ya no existe', 'Asígnalos al jugador correcto o elimínalos.').items.push({ q: `${fh(c.inicio)} · ${e(c.titulo || 'sin diagnóstico')}`, sub: nom(inf), ops: [reasignar(inf, 'casos', c), elim(inf, 'casos', c, '¿Eliminar este caso?')] }); });
      (inf.atenciones || []).forEach((a) => {
        if (!J.has(a.jugadorId)) g('atJ', 'Atenciones de un jugador que ya no existe', 'Asígnalas al jugador correcto o elimínalas.').items.push({ q: `${fh(a.fecha)} · ${e(String(a.notas || 'atención').slice(0, 60))}`, sub: nom(inf), ops: [reasignar(inf, 'atenciones', a, (r) => { delete r.casoId; }), elim(inf, 'atenciones', a, '¿Eliminar esta atención?')] });
        else if (a.casoId && !casos.has(a.casoId)) {
          const suyos = (inf.casos || []).filter((c) => c.jugadorId === a.jugadorId).sort((x, y) => String(y.inicio).localeCompare(String(x.inicio))).map((c) => [c.id, `${fh(c.inicio)} · ${c.titulo || 'sin diagnóstico'}`]);
          const ops = [{ txt: 'Quitar el vínculo', fn: () => { delete a.casoId; } }];
          if (suyos.length) ops.push({ txt: 'Asociar a otro caso…', sel: true, opciones: suyos, fn: (v) => { a.casoId = v; } });
          ops.push(elim(inf, 'atenciones', a, '¿Eliminar esta atención?'));
          g('atCaso', 'Atenciones ligadas a un caso que ya no existe', 'El caso se borró y la atención quedó apuntando a él. «Quitar el vínculo» la deja como atención suelta del jugador (no se pierde); también puedes asociarla a otro caso suyo.').items.push({ q: `${e(nombreDe(J, a.jugadorId))} · ${fh(a.fecha)}`, sub: e(String(a.notas || '').slice(0, 70)) + nom(inf), ops });
        }
      });
      (inf.asistencias || []).forEach((x) => { if (!J.has(x.jugadorId)) g('asisJ', 'Asistencias de un jugador que ya no existe', 'Quedaron de un jugador que se eliminó o se importó mal. Asígnalas al jugador correcto o elimínalas.').items.push({ q: `${fh(x.fecha)} · ${e(x.t || 'asistencia')}`, sub: nom(inf), ops: [reasignar(inf, 'asistencias', x), elim(inf, 'asistencias', x, '¿Eliminar esta asistencia?')] }); });
      (inf.seguros || []).forEach((s) => { if (!J.has(s.jugadorId)) g('segJ', 'Activaciones de seguro de un jugador que ya no existe', 'Asígnalas al jugador correcto o elimínalas.').items.push({ q: `${fh(s.activacion)} · ${e(s.diagnostico || 'sin diagnóstico')}`, sub: nom(inf), ops: [reasignar(inf, 'seguros', s), elim(inf, 'seguros', s, '¿Eliminar esta activación y sus eventos?')] }); });
      (inf.segEventos || []).forEach((x) => { if (x.seguroId && !segs.has(x.seguroId)) {
        const suyas = (inf.seguros || []).filter((s) => s.jugadorId === x.jugadorId).map((s) => [s.id, `${fh(s.activacion)} · ${s.diagnostico || 'sin diagnóstico'}`]);
        const ops = []; if (suyas.length) ops.push({ txt: 'Asociar a una activación…', sel: true, opciones: suyas, fn: (v) => { x.seguroId = v; } });
        ops.push(elim(inf, 'segEventos', x, '¿Eliminar este evento del seguro?'));
        g('segEv', 'Eventos de seguro sin su activación', 'Asócialos a otra activación del mismo jugador o elimínalos.').items.push({ q: `${e(nombreDe(J, x.jugadorId))} · ${fh(x.fecha)} · ${e(x.tipo || '')}`, sub: nom(inf), ops });
      } });
      (inf.antecedentes || []).forEach((x) => { if (!J.has(x.jugadorId)) g('ant', 'Antecedentes de un jugador que ya no existe', 'Asígnalos al jugador correcto o elimínalos.').items.push({ q: 'Ficha de antecedentes', sub: nom(inf), ops: [reasignar(inf, 'antecedentes', x), elim(inf, 'antecedentes', x, '¿Eliminar estos antecedentes?')] }); });
      (inf.documentos || []).forEach((x) => {
        if (!J.has(x.jugadorId)) g('docJ', 'Documentos de un jugador que ya no existe', 'Asígnalos al jugador correcto o elimínalos.').items.push({ q: `${fh(x.fecha)} · ${e(x.titulo || 'documento')}`, sub: nom(inf), ops: [reasignar(inf, 'documentos', x), elim(inf, 'documentos', x, '¿Eliminar este documento?')] });
        if (String(x.img || '').length > 950000) g('docGrande', 'Documentos con una imagen demasiado grande para la nube', 'Quita la imagen (el documento queda con su título y fecha) y vuelve a subirla más liviana.').items.push({ q: `${nombreDe(J, x.jugadorId)} · ${fh(x.fecha)} · ${e(x.titulo || 'documento')}`, sub: nom(inf), ops: [{ txt: 'Quitar la imagen', fn: () => { delete x.img; } }] });
      });
      (inf.jugadores || []).forEach((j) => { if (j.foto && String(j.foto).length > 950000) g('foto', 'Fotos demasiado grandes para la nube', 'Quita la foto y vuelve a subirla (la app la reduce al elegirla).').items.push({ q: e(j.nombre), sub: nom(inf), ops: [{ txt: 'Quitar la foto', fn: () => { delete j.foto; } }] }); });
      const ts = new Set((inf.torneos || []).map((t) => t.id));
      (inf.partidos || []).forEach((p) => {
        const par = `${fh(p.fecha)} · ${e(p.rival || 'partido')}`;
        if (p.torneoId && !ts.has(p.torneoId)) g('torneo', 'Partidos ligados a un torneo que ya no existe', 'Quita el vínculo: el partido queda sin torneo.').items.push({ q: par, sub: nom(inf), ops: [{ txt: 'Quitar el vínculo', fn: () => { delete p.torneoId; } }] });
        Object.keys(p.minutos || {}).forEach((id) => { if (!J.has(id)) g('min', 'Minutos de partido de un jugador que ya no existe', 'Se pueden quitar: el jugador ya no está en ningún informe.').items.push({ q: `${par} · ${p.minutos[id]} min`, sub: nom(inf), ops: [{ txt: 'Quitar', peligro: true, fn: () => { delete p.minutos[id]; } }] }); });
        (p.incidencias || []).forEach((i) => { if (!J.has(i.jugadorId)) g('inc', 'Incidencias de partido de un jugador que ya no existe', 'Se pueden quitar: el jugador ya no está en ningún informe.').items.push({ q: `${par} · ${e(i.tipo || i.momento || 'incidencia')}`, sub: nom(inf), ops: [{ txt: 'Quitar', peligro: true, fn: () => { p.incidencias = p.incidencias.filter((x) => x !== i); } }] }); });
        if (p.fecha && !FECHA_OK.test(String(p.fecha).slice(0, 10))) g('fecha', 'Registros con una fecha que no se entiende', 'Ábrelos y corrige la fecha.').items.push({ q: `Partido · ${e(p.rival || '')}`, sub: nom(inf), ops: [{ txt: 'Abrir', abrir: true, fn: () => { const jn = (K.jornadas ? K.jornadas() : []).find((x) => x.id === p.jid); K.formPartido(jn || undefined); } }] });
      });
      (inf.casos || []).forEach((c) => { if (c.inicio && !FECHA_OK.test(String(c.inicio).slice(0, 10))) g('fecha', 'Registros con una fecha que no se entiende', 'Ábrelos y corrige la fecha.').items.push({ q: `Caso · ${e(nombreDe(J, c.jugadorId))} · ${e(c.titulo || '')}`, sub: nom(inf), ops: [{ txt: 'Abrir', abrir: true, fn: () => K.formCaso({ rec: c }) }] }); });
      (inf.atenciones || []).forEach((a) => { if (a.fecha && !FECHA_OK.test(String(a.fecha).slice(0, 10))) g('fecha', 'Registros con una fecha que no se entiende', 'Ábrelos y corrige la fecha.').items.push({ q: `Atención · ${e(nombreDe(J, a.jugadorId))}`, sub: nom(inf), ops: [{ txt: 'Abrir', abrir: true, fn: () => K.formAtencion({ rec: a }) }] }); });
    });
    const masivos = { atCaso: 'Quitar el vínculo de todas', torneo: 'Quitar el vínculo de todos', min: 'Quitar todos', inc: 'Quitar todas' };
    return Object.keys(G).map((k) => Object.assign(G[k], { k, masivo: masivos[k] || '' }));
  };
  const cuerpoRevision = (gs) => {
    if (!gs.length) return '<p style="margin:0"><b>Todo en orden.</b> No quedan registros sueltos.</p>';
    return `<p class="suave" style="margin:0 0 10px">Estos registros no aparecen en el informe. Elige qué hacer con cada uno; no se cambia nada hasta que lo pidas.</p>` + gs.map((g, gi) => `<section class="rv-g"><h3>${e(g.tit)} <span class="pend-c">${g.items.length}</span></h3><p class="suave" style="margin:0 0 6px">${e(g.ayuda)}</p>
      <ul class="pend-l">${g.items.map((it, ii) => `<li class="pend-f"><div class="pend-q">${it.q}${it.sub ? `<span class="suave"> · ${it.sub}</span>` : ''}</div><div class="pend-a">${it.ops.map((o, oi) => o.sel
        ? `<select class="pend-ctl" data-rv-sel data-g="${gi}" data-i="${ii}" data-o="${oi}" aria-label="${e(o.txt)}"><option value="">${e(o.txt)}</option>${K.opts(o.opciones, '')}</select>`
        : `<button type="button" class="btn ${o.peligro ? 'peligro' : 'sec'} pend-b" data-rv data-g="${gi}" data-i="${ii}" data-o="${oi}">${e(o.txt)}</button>`).join('')}</div></li>`).join('')}</ul>
      ${g.masivo ? `<div class="fila wrap gap"><button type="button" class="btn sec chico" data-rv-todos data-g="${gi}">${e(g.masivo)}</button></div>` : ''}</section>`).join('');
  };
  Object.assign(K.acciones, {
    revisarRegistros() {
      let gs = K.problemasDetalle(), api = null;
      const pintar = () => { gs = K.problemasDetalle(); api.cuerpo.innerHTML = cuerpoRevision(gs); };
      const hecho = (fn, msg) => { fn(); K.guardar(); pintar(); K.aviso(msg || 'Listo'); };
      api = K.modal({
        titulo: 'Revisar y corregir', cuerpo: cuerpoRevision(gs), botones: [{ txt: 'Cerrar', cls: 'sec' }],
        alCerrar: () => { try { K.acciones.revisarSalud(null, null, true); } catch (x) { /* nada */ } },
        alMontar: (a, hoja) => {
          hoja.addEventListener('click', (ev) => {
            const b = ev.target.closest('[data-rv]'), t = ev.target.closest('[data-rv-todos]');
            if (b) {
              const o = gs[+b.dataset.g].items[+b.dataset.i].ops[+b.dataset.o];
              if (o.abrir) { a.cerrar(); setTimeout(() => o.fn(), 250); return; }
              if (o.conf || o.peligro) return K.confirmarEscribiendo('eliminar', o.conf || '¿Quitar este registro?', o.txt, () => hecho(o.fn, 'Hecho'), true);
              hecho(o.fn, 'Hecho');
            } else if (t) {
              const g = gs[+t.dataset.g];
              K.confirmarEscribiendo('aplicar', `¿${g.masivo} (${pl(g.items.length, 'registro', 'registros')})?`, 'Sí, hacerlo', () => hecho(() => g.items.forEach((it) => it.ops[0].fn()), 'Hecho'));
            }
          });
          hoja.addEventListener('change', (ev) => {
            const s = ev.target.closest('[data-rv-sel]'); if (!s || !s.value) return;
            const o = gs[+s.dataset.g].items[+s.dataset.i].ops[+s.dataset.o]; hecho(() => o.fn(s.value), 'Hecho');
          });
        }
      });
    }
  });
})();

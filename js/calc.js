/* Períodos y cálculo automático de totales a partir de los registros. */
(function () {
  const K = window.K;

  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const ORD = ['1.er', '2.º', '3.er', '4.º'];

  K.TIPOS_PERIODO = [
    ['anual', 'Anual'],
    ['semestre1', '1.er semestre'],
    ['semestre2', '2.º semestre'],
    ['trimestre1', '1.er trimestre'],
    ['trimestre2', '2.º trimestre'],
    ['trimestre3', '3.er trimestre'],
    ['trimestre4', '4.º trimestre'],
    ['libre', 'Personalizado']
  ];

  K.resolverPeriodo = function (p) {
    const y = Number(p.anio) || new Date().getFullYear();
    const fin = (m) => new Date(y, m, 0).getDate(); // último día del mes m (1-12)
    const iso = (yy, m, d) => `${yy}-${K.pad(m)}-${K.pad(d)}`;
    let desde, hasta, etiqueta, nombre;
    switch (p.tipo) {
      case 'semestre1': desde = iso(y, 1, 1); hasta = iso(y, 6, 30); nombre = 'Informe semestral'; etiqueta = `1.er semestre ${y}`; break;
      case 'semestre2': desde = iso(y, 7, 1); hasta = iso(y, 12, 31); nombre = 'Informe semestral'; etiqueta = `2.º semestre ${y}`; break;
      case 'trimestre1': case 'trimestre2': case 'trimestre3': case 'trimestre4': {
        const q = Number(p.tipo.slice(-1));
        const m1 = (q - 1) * 3 + 1, m2 = q * 3;
        desde = iso(y, m1, 1); hasta = iso(y, m2, fin(m2));
        nombre = 'Informe trimestral'; etiqueta = `${ORD[q - 1]} trimestre ${y}`;
        break;
      }
      case 'libre':
        desde = p.desde || iso(y, 1, 1); hasta = p.hasta || iso(y, 12, 31);
        nombre = 'Informe de período';
        etiqueta = `${K.fechaCorta(desde)} al ${K.fechaCorta(hasta)}`;
        break;
      default:
        desde = iso(y, 1, 1); hasta = iso(y, 12, 31); nombre = 'Informe anual'; etiqueta = String(y);
    }
    return { desde, hasta, nombre, etiqueta, completo: `${nombre} ${etiqueta}`, tipo: p.tipo || 'anual' };
  };

  K.enPeriodo = (fecha, per) => !!fecha && fecha >= per.desde && fecha <= per.hasta;
  // Un partido sin fecha se cuenta solo en su año (p.anio, que el asistente de temporada le pone al cerrar el año) o, si no lo tiene, en el año vigente del informe (inf.anioTexto), hasta que se le asigne fecha.
  K.partidoEnPeriodo = (p, per, inf) => (p.fecha ? K.enPeriodo(p.fecha, per) : p.anio ? K.anioDePeriodo(per) === Number(p.anio) : !inf || !inf.anioTexto || K.anioDePeriodo(per) === Number(inf.anioTexto));

  K.partidosJugados = (inf, per) => inf.partidos.filter((p) => p.jugado && K.partidoEnPeriodo(p, per, inf));

  /* ---------- Índice por jugador (solo mientras se arma el informe: evita recorrer miles de registros por cada ficha) ---------- */
  // K.porJugador(arreglo, id) = arreglo.filter((x) => x.jugadorId === id), en el mismo orden. Con K._idx activo (K.paginas) se calcula una sola vez por arreglo.
  K._idx = null;
  K.porJugador = function (arr, jid) {
    const ix = K._idx;
    if (!ix) return arr.filter((x) => x.jugadorId === jid);
    let m = ix.get(arr);
    if (!m || m.n !== arr.length) { m = new Map(); m.n = arr.length; arr.forEach((x) => { let l = m.get(x.jugadorId); if (!l) m.set(x.jugadorId, l = []); l.push(x); }); ix.set(arr, m); }
    return m.get(jid) || [];
  };

  /* ---------- Totales ---------- */
  // Devuelve { porFuente: {fuente: n}, trat: {id: n} } filtrando por período y, si se pide, por jugador.
  // v1.9.11: exámenes que solo están en el seguro (p. ej. el de la urgencia): también son exámenes del jugador y cuentan una vez.
  // Los que están vinculados a un registro de Kine (evId) ya se cuentan allí. Solo con acceso a datos privados del seguro.
  // Un registro del seguro cuenta solo si no hay en Kine el mismo (mismo jugador, tipo, fecha y nombre): así lo que está en los dos lados cuenta 1.
  const normN = (v) => String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
  K.soloSeguro = (inf, per, jugadorId, tipo) => (!K.verPrivado || !K.verPrivado() ? [] : (inf.segEventos || []).filter((x) => x.tipo === tipo && !x.evId && (!jugadorId || x.jugadorId === jugadorId) && K.enPeriodo(x.fecha, per) && (!x.fecha || x.fecha <= K.hoy())
    && !(inf.eventos || []).some((e) => e.tipo === tipo && e.jugadorId === x.jugadorId && e.fecha === x.fecha && normN(e.nombre) === normN(x.detalle))));
  K.examenesSoloSeguro = (inf, per, jugadorId) => K.soloSeguro(inf, per, jugadorId, 'examen');
  K.contar = function (inf, per, jugadorId) {
    const okJ = (x) => !jugadorId || x.jugadorId === jugadorId;
    const de = (arr) => (jugadorId ? K.porJugador(arr, jugadorId) : arr); // con jugador: solo sus registros (mismo orden)
    const r = { lesiones: 0, molestias: 0, atenciones: 0, intervenciones: 0, controles: 0, examenes: 0, procedimientos: 0, medicamentos: 0, cirugias: 0 };
    const trat = {};
    de(inf.casos).forEach((c) => {
      if (!okJ(c) || !K.enPeriodo(c.inicio, per)) return;
      if (c.tipo === 'lesion') r.lesiones++; else r.molestias++;
    });
    de(inf.atenciones).forEach((a) => {
      if (!okJ(a) || !K.enPeriodo(a.fecha, per)) return;
      r.atenciones++;
      Object.keys(a.trat || {}).forEach((tid) => {
        const n = Number(a.trat[tid]) || 0;
        if (!n) return;
        trat[tid] = (trat[tid] || 0) + n;
        const t = K.trat(inf, tid);
        if (t && t.intervencion) r.intervenciones += n;
      });
    });
    de(inf.eventos).forEach((e) => {
      if (!okJ(e) || !K.enPeriodo(e.fecha, per) || !K.evRealizado(e)) return;
      const n = Number(e.cantidad) || 1;
      if (e.tipo === 'control') r.controles += n;
      else if (e.tipo === 'examen') r.examenes += n;
      else if (e.tipo === 'procedimiento') r.procedimientos += n;
      else if (e.tipo === 'medicamento') r.medicamentos += n;
      else if (e.tipo === 'cirugia') r.cirugias += n;
    });
    [['control', 'controles'], ['examen', 'examenes'], ['procedimiento', 'procedimientos'], ['cirugia', 'cirugias']].forEach(([t, k]) => { r[k] += K.soloSeguro(inf, per, jugadorId, t).length; });
    return { porFuente: r, trat };
  };

  // v1.9.6: derivaciones al seguro por motivo (urgencia, control de continuidad, examen…). Las que no tienen motivo van en «sin»
  K.derivMotivos = function (inf, per, ids) {
    const r = { total: 0, conMotivo: 0, mot: {}, sin: 0 };
    (inf.atenciones || []).forEach((a) => {
      if (!K.enPeriodo(a.fecha, per) || (ids && !ids.has(a.jugadorId))) return;
      const n = Number((a.trat || {}).seguro) || 0; if (!n) return;
      r.total += n;
      const m = (a.motSeguro || []).slice(0, n);
      m.forEach((k) => { r.mot[k] = (r.mot[k] || 0) + 1; }); r.conMotivo += m.length; r.sin += n - m.length;
    });
    return r;
  };

  // Valor de un indicador = calculado + ajustes manuales del período.
  K.valorIndicador = function (inf, per, ind, cont) {
    cont = cont || K.contar(inf, per);
    let calc = 0;
    if (ind.fuente.startsWith('trat:')) calc = cont.trat[ind.fuente.slice(5)] || 0;
    else if (ind.fuente !== 'manual') calc = cont.porFuente[ind.fuente] || 0;
    const manual = inf.manuales
      .filter((m) => m.indId === ind.id && K.enPeriodo(m.fecha, per))
      .reduce((s, m) => s + (Number(m.cantidad) || 0), 0);
    return { calc, manual, total: calc + manual };
  };

  /* ---------- Estadísticas por jugador ---------- */
  K.statsJugador = function (inf, per, j) {
    const jugados = K.partidosJugados(inf, per);
    const conMin = jugados.filter((p) => (Number(p.minutos[j.id]) || 0) > 0);
    const minutos = jugados.reduce((s, p) => s + (Number(p.minutos[j.id]) || 0), 0);
    const maxMin = jugados.reduce((s, p) => s + K.duracionTotal(p), 0);
    return { partidos: conMin.length, totalPartidos: jugados.length, minutos, maxMin };
  };

  /* v1.9.46/48 · datos del partido: duración por tiempo (p.t1, p.t2, ya con sus minutos agregados; p.duracion = t1 + t2), tiempo extra (p.extra, p.te1, p.te2), etapa de playoff (p.etapa), suspendido en el minuto X (p.susp, p.suspMin) y penales (p.pen = «Wanderers-rival»). */
  K.duracionTotal = (p) => {
    if (!p) return 90;
    if (p.susp && Number(p.suspMin) >= 0 && p.suspMin !== '' && p.suspMin != null) return Number(p.suspMin);
    return (Number(p.duracion) || 90) + (Number(p.agregado) || 0) + K.extraMin(p);
  };
  // v1.9.48: minutos de tiempo extra (1.er y 2.º tiempo extra, con sus agregados). Sin datos: 2 × 15.
  K.extraMin = (p) => { if (!p || !p.extra) return 0; const v = (x) => (x === '' || x == null || !(Number(x) >= 0) ? 15 : Number(x)); return v(p.te1) + v(p.te2); };
  // «Playoff · Cuartos de final» (solo en partidos de campeonato sin torneo con ficha).
  K.ETAPAS = ['Octavos de final', 'Cuartos de final', 'Semifinal', 'Final', 'Tercer lugar', 'Otra ronda'];
  K.etapaTxt = (p) => (p && p.etapa ? 'Playoff · ' + p.etapa : '');
  // v1.9.56 · Ronda de eliminación de un partido (de campeonato: p.etapa; de torneo: nombre de su fase). 0 = no es de eliminación.
  K.etapaRank = (n) => { const s = String(n || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    if (/tercer/.test(s)) return 4; if (/semi/.test(s)) return 3; if (/octav/.test(s)) return 1; if (/cuart/.test(s)) return 2; if (/final/.test(s)) return 5; if (/otra ronda/.test(s)) return 6; return 0; };
  K.etapaCorta = (n) => { const r = K.etapaRank(n); return r === 1 ? 'Octavos' : r === 2 ? 'Cuartos' : r === 3 ? 'Semifinal' : r === 4 ? '3.er lugar' : r === 5 ? 'Final' : r === 6 ? 'Otra ronda' : ''; };
  // Cómo le fue a Wanderers: 'V' (ganó), 'D' (perdió), 'E' (empató, sin penales) o '' (sin resultado). El marcador se lee «Wanderers – rival»; si hay penales, deciden.
  K.resultadoWand = (p) => {
    if (!p) return '';
    const pen = /^(\d+)\s*[-–:]\s*(\d+)$/.exec(String(p.pen || '').trim());
    const m = /^(\d+)\s*[-–:]\s*(\d+)/.exec(String(p.res || '').trim());
    if (!m) return '';
    const a = Number(m[1]), b = Number(m[2]);
    if (a !== b) return a > b ? 'V' : 'D';
    if (pen && Number(pen[1]) !== Number(pen[2])) return Number(pen[1]) > Number(pen[2]) ? 'V' : 'D';
    const tx = String(p.res || '').toLowerCase(), riv = String(p.rival || '').toLowerCase().split(' ')[0];
    if (/victoria|gan[oó]/.test(tx)) return riv && tx.includes(riv) ? 'D' : 'V'; // textos antiguos tipo «2-2 (Victoria Coquimbo penales)»
    return 'E';
  };
  // «Camino» de Wanderers en las rondas de eliminación: por torneo (o campeonato) y categoría, en orden de ronda. Solo partidos con ronda.
  K.llavePlayoff = (inf) => {
    const g = {}, anio = K.anioVista ? Number(K.anioVista()) : 0;
    (inf.partidos || []).forEach((p) => {
      const td = K.torneoDePartido && K.torneoDePartido(inf, p), nombre = td ? td.fase || '' : p.etapa || '', rk = K.etapaRank(nombre); if (!rk) return; if (!td && anio) { const pa = p.fecha ? Number(String(p.fecha).slice(0, 4)) : Number(p.anio) || 0; if (pa && pa !== anio) return; } // el playoff del campeonato es de un año
      const clave = (td ? td.t.id : 'camp') + '|' + (p.cat || ''), o = g[clave] = g[clave] || { titulo: td ? td.t.nombre : 'Playoff del campeonato', torneoId: td ? td.t.id : '', cat: p.cat || '', pasos: [] };
      o.pasos.push({ p, rk, ronda: nombre, res: K.resultadoWand(p) });
    });
    return Object.keys(g).map((k) => { const o = g[k]; o.pasos.sort((a, b) => a.rk - b.rk || (a.p.fecha || '').localeCompare(b.p.fecha || '')); const u = o.pasos[o.pasos.length - 1];
      o.estado = !u.res ? 'Sigue en juego' : u.rk === 5 ? (u.res === 'V' ? 'Campeón' : u.res === 'D' ? 'Subcampeón' : 'Final') : u.rk === 4 ? (u.res === 'V' ? 'Tercer lugar' : 'Cuarto lugar') : u.res === 'D' ? 'Eliminado en ' + K.etapaCorta(u.ronda).toLowerCase() : u.res === 'V' ? 'Avanza a la siguiente ronda' : 'Empate: falta definir';
      return o; }).sort((a, b) => (a.torneoId ? 1 : 0) - (b.torneoId ? 1 : 0) || (a.titulo || '').localeCompare(b.titulo || '') || String(b.cat).localeCompare(String(a.cat)));
  };
  // Marcador con su desenlace cuando es solo números: «5-1 (Victoria)», «1-1 (Empate)», «1-4 (Derrota)». Con penales o texto propio queda como está.
  K.resConDesenlace = (p) => { const t = K.resTxt(p); if (!t || (p && p.pen) || !/^\d+\s*[-–:]\s*\d+$/.test(String(p.res || '').trim())) return t; const r = K.resultadoWand(p); return r ? t + ' (' + (r === 'V' ? 'Victoria' : r === 'D' ? 'Derrota' : 'Empate') + ')' : t; };
  // Resultado listo para mostrar: «2-2 · penales 4-3 (ganó Wanderers)». Sin penales es el texto del resultado tal cual.
  K.resTxt = (p) => {
    if (!p) return '';
    const r = String(p.res || '').trim(), pen = String(p.pen || '').trim();
    if (!pen) return r;
    const m = /^(\d+)\s*[-–:]\s*(\d+)$/.exec(pen);
    const gan = m ? (Number(m[1]) > Number(m[2]) ? ' (ganó Wanderers)' : Number(m[1]) < Number(m[2]) ? ' (ganó ' + (p.rival || 'el rival') + ')' : '') : '';
    return (r ? r + ' · ' : '') + 'penales ' + pen + gan;
  };
  // Suspendido / tiempo extra / tiempo agregado, en una línea (vacía si no hay nada).
  K.detalleTxt = (p) => {
    if (!p) return '';
    const l = [];
    if (p.susp) l.push('Suspendido' + (p.suspMin !== '' && p.suspMin != null ? ' en el minuto ' + Number(p.suspMin) : ''));
    if (p.susp) return l.join(' · ');
    if (p.extra) l.push(`Con tiempo extra (${K.extraMin(p)} min)`);
    if (Number(p.agregado) > 0) l.push('Tiempo agregado: ' + Number(p.agregado) + ' min');
    return l.join(' · ');
  };

  // Casos del jugador dentro del período (por fecha de inicio o por estar activos en él).
  K.casosJugador = function (inf, per, j) {
    return K.porJugador(inf.casos, j.id).filter((c) => K.enPeriodo(c.inicio, per));
  };

  K.duracionCaso = function (c) {
    if (c.semanas !== '' && c.semanas != null && !isNaN(Number(c.semanas))) {
      const s = Number(c.semanas);
      return s === 1 ? '1 semana' : `${s} semanas`;
    }
    if (c.inicio && c.alta) {
      const dias = Math.max(1, Math.round((new Date(c.alta) - new Date(c.inicio)) / 86400000));
      // Molestia ya resuelta que no limitó el entrenamiento: se dice claro (p. ej. “1 día sin limitar entrenamiento”)
      const sinLimitar = c.tipo === 'molestia' && c.limita !== 'si' && !K.esMecPartido(c.mecanismo) ? ' sin limitar entrenamiento' : '';
      if (dias < 14) return (dias === 1 ? '1 día' : `${dias} días`) + sinLimitar;
      const s = Math.round(dias / 7);
      return `${s} semanas${sinLimitar}`;
    }
    if (c.inicio && K.casoAbierto(c)) return 'en curso';
    return '';
  };

  // Agrupa controles y exámenes por nombre: [{nombre, n}]
  K.controlesJugador = function (inf, per, j) {
    const m = {};
    K.porJugador(inf.eventos, j.id).forEach((e) => {
      if (e.jugadorId !== j.id || !K.enPeriodo(e.fecha, per) || !K.evRealizado(e)) return;
      if (e.tipo !== 'control' && e.tipo !== 'examen') return;
      const k = (e.nombre || (e.tipo === 'control' ? 'Control médico' : 'Examen')).trim();
      m[k] = (m[k] || 0) + (Number(e.cantidad) || 1);
    });
    return Object.keys(m).map((k) => ({ nombre: k, n: m[k] }));
  };

  // Mapa corporal: zona -> gravedad máxima del jugador en el período.
  K.zonasJugador = function (inf, per, j) {
    const peso = { pordefinir: 0, nolimitante: 0.5, minima: 1, leve: 2, moderada: 3, grave: 4 };
    const z = {};
    K.casosJugador(inf, per, j).forEach((c) => {
      (c.zonas || []).forEach((id) => {
        const g = K.gravClave(c.gravedad);
        if (!z[id] || peso[g] > peso[z[id]]) z[id] = g;
      });
    });
    return z;
  };

  // Intervenciones del jugador por tratamiento (para el gráfico).
  K.intervencionesJugador = function (inf, per, j) {
    const c = K.contar(inf, per, j.id);
    const lista = inf.tratamientos
      .filter((t) => t.intervencion && c.trat[t.id])
      .map((t) => ({ id: t.id, nombre: t.nombre, n: c.trat[t.id] }));
    return { lista, total: c.porFuente.intervenciones, atenciones: c.porFuente.atenciones };
  };


  /* ---------- Disponibilidad, retorno y análisis del equipo ---------- */
  K.TERRENOS = ['Pasto natural', 'Pasto sintético', 'Cemento', 'Tierra', 'Otro'];
  K.MECANISMOS = [['partido', 'Partido'], ['amistoso', 'Partido amistoso'], ['entrenamiento', 'Entrenamiento'], ['gimnasio', 'Gimnasio'], ['otro', 'Otro']];
  K.nombreMecanismo = (v) => (K.MECANISMOS.find((m) => m[0] === v) || [0, ''])[1];
  K.PARTES_LIMITE = [['fisica', 'Solo parte física'], ['tecnica', 'Solo parte técnica'], ['completo', 'Entrenamiento completo']];
  // Molestia que limita el entrenamiento: "1 día · solo parte física" (vacío si no limita).
  // Molestia que terminó siendo lesión: la molestia se conserva y la lesión guarda de cuál viene.
  // v1.9.47: molestia/lesión que nació de una atención en un partido → texto « (partido vs X · min 20')» para listas y selectores
  K.casoPartidoTxt = (c) => (c && c.partidoId ? ` (${c.contexto || 'en un partido'})` : '');
  K.buscarCaso = (id) => { for (const i of K.state.informes) { const c = i.casos.find((x) => x.id === id); if (c) return c; } return null; };
  K.origenCasoTxt = (c) => {
    if (!c) return '';
    if (c.convertidaA) { const l = K.buscarCaso(c.convertidaA); if (l) return `terminó siendo la lesión: ${l.titulo}`; }
    if (c.origenId) { const m = K.buscarCaso(c.origenId); if (m) return `comenzó como molestia: ${m.titulo}`; }
    return K.relacionCasoTxt(c);
  };
  // Molestia relacionada con una lesión que el jugador tuvo o tiene (se elige en el formulario de la molestia)
  K.relacionCasoTxt = (c) => {
    if (!c || c.tipo === 'lesion' || !c.relacionadaA) return '';
    const l = K.buscarCaso(c.relacionadaA);
    if (!l || l.id === c.id || l.tipo !== 'lesion' || l.jugadorId !== c.jugadorId) return '';
    return `relacionada con la lesión: ${l.titulo}${l.inicio ? ' (' + K.fechaCorta(l.inicio) + ')' : ''}`;
  };
  K.origenRotulo = (c) => (c.convertidaA ? 'Evolución' : c.relacionadaA && !c.origenId && K.relacionCasoTxt(c) ? 'Relación' : 'Origen');
  K.FASES_ENTRENO = [['calentamiento', 'Calentamiento'], ['gimnasio', 'Parte física · gimnasio'], ['cancha', 'Parte física · cancha'], ['tecnica', 'Parte técnica']];
  K.MOMENTOS_PARTIDO = [['pre', 'Pre partido'], ['durante', 'Durante el partido'], ['entretiempo', 'Entretiempo'], ['post', 'Post partido']];
  K.esMecPartido = (m) => m === 'partido' || m === 'amistoso';
  // "Entrenamiento · calentamiento" / "Partido · durante el partido · salió del campo"
  K.ocurrioTxt = (c) => {
    if (!c || !c.mecanismo) return '';
    const p = [K.nombreMecanismo(c.mecanismo)], bus = (L, v) => (L.find((x) => x[0] === v) || [0, ''])[1];
    if (c.mecanismo === 'entrenamiento' && c.entFase) p.push(bus(K.FASES_ENTRENO, c.entFase).toLowerCase());
    if (K.esMecPartido(c.mecanismo)) {
      if (c.momento) p.push(bus(K.MOMENTOS_PARTIDO, c.momento).toLowerCase());
      if (c.abandono === 'si') p.push('salió del campo'); else if (c.abandono === 'no' && c.momento === 'durante') p.push('siguió jugando');
    }
    return p.filter(Boolean).join(' · ');
  };
  K.limitaTxt = (c, sinParte) => {
    if (!c || c.tipo === 'lesion' || c.limita !== 'si') return ''; // v1.9.19: también las molestias ocurridas en partido pueden limitar el entrenamiento
    const parte = (K.PARTES_LIMITE.find((p) => p[0] === c.limitaParte) || [0, ''])[1], pt = parte && !sinParte ? ' · ' + parte.charAt(0).toLowerCase() + parte.slice(1) : '';
    if (c.limitaDias === 'indef') return `días aún por definir${pt}`;
    const n = Number(c.limitaDias) || 1;
    return `${n} ${n === 1 ? 'día' : 'días'}${pt}`;
  };
  K.medicamentosJugador = function (inf, per, j) {
    const m = {};
    K.porJugador(inf.eventos, j.id).forEach((e) => {
      if (e.tipo !== 'medicamento' || e.jugadorId !== j.id || !K.enPeriodo(e.fecha, per)) return;
      const k = (e.nombre || 'Medicamento').trim(); m[k] = (m[k] || 0) + (Number(e.cantidad) || 1);
    });
    return Object.keys(m).map((k) => ({ nombre: k, n: m[k] }));
  };
  const D = (iso) => new Date(iso + 'T12:00:00');
  const dif = (a, b) => Math.round((D(b) - D(a)) / 864e5);
  const sumaDias = (iso, n) => { const d = D(iso); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  K.hastaPer = (per) => { const h = K.hoy(); return per.hasta < h ? per.hasta : h; };
  K.diasPeriodo = (per) => Math.max(1, dif(per.desde, K.hastaPer(per)) + 1);
  // Días de baja de una lesión dentro del período (alta real; si no, semanas estimadas; si no, hasta hoy).
  // v1.9.12: una lesión «No limitante» no deja al jugador fuera (0 días) y no lleva fechas de alta: nunca cuenta como «lesionado actual»
  K.casoAbierto = (c) => !!c && c.tipo === 'lesion' && !c.alta && c.gravedad !== 'nolimitante';
  K.diasBajaCaso = (c, per) => {
    if (c.tipo !== 'lesion' || !c.inicio) return 0;
    // v1.9.8: una lesión «No limitante» no hace perder días (0), salvo que haya limitado el mismo día (entonces es 1). Igual queda abierta para darle el alta.
    if (c.gravedad === 'nolimitante') return c.limitoDia && c.inicio >= per.desde && c.inicio <= K.hastaPer(per) ? 1 : 0;
    let fin = c.alta || null;
    if (!fin && c.semanas !== '' && c.semanas != null && !isNaN(Number(c.semanas))) fin = sumaDias(c.inicio, Math.round(Number(c.semanas) * 7));
    if (!fin) fin = K.hoy();
    const ini = c.inicio > per.desde ? c.inicio : per.desde, tope = K.hastaPer(per), f = fin < tope ? fin : tope;
    return f >= ini ? Math.max(1, dif(ini, f)) : 0;
  };
  // v1.9.4: días en que una molestia dejó al jugador SIN ENTRENAR (limitación «Entrenamiento completo»), dentro del período y hasta hoy.
  // Cuentan desde la fecha de la molestia; si ya hay baja por lesión ese día no se vuelve a contar (se pasan los días de baja ya ocupados).
  K.diasSinEntrenarCaso = (c, per) => {
    if (!c || c.tipo === 'lesion' || c.limita !== 'si' || c.limitaParte !== 'completo' || !c.inicio) return [];
    const n = c.limitaDias === 'indef' ? 0 : Math.max(1, Number(c.limitaDias) || 1), tope = K.hastaPer(per), out = [];
    for (let i = 0; i < n; i++) { const d = sumaDias(c.inicio, i); if (d > tope) break; if (d >= per.desde) out.push(d); }
    return out;
  };
  K.diasBajaFechas = (c, per) => {
    const n = K.diasBajaCaso(c, per); if (!n) return [];
    const ini = c.inicio > per.desde ? c.inicio : per.desde, out = [];
    for (let i = 0; i < n; i++) out.push(sumaDias(ini, i));
    return out;
  };
  K.bajaJugador = (inf, per, j) => {
    const casos = K.porJugador(inf.casos, j.id);
    const dias = casos.reduce((s, c) => s + K.diasBajaCaso(c, per), 0);
    const ocupados = new Set(); casos.forEach((c) => K.diasBajaFechas(c, per).forEach((d) => ocupados.add(d)));
    const libres = new Set(); casos.forEach((c) => K.diasSinEntrenarCaso(c, per).forEach((d) => { if (!ocupados.has(d)) libres.add(d); }));
    const sinEntrenar = libres.size, dp = K.diasPeriodo(per);
    return { dias, sinEntrenar, pct: Math.max(0, Math.round(100 * (1 - Math.min(dias + sinEntrenar, dp) / dp))) };
  };
  K.mesesPeriodo = (per) => {
    const out = []; let y = Number(per.desde.slice(0, 4)), m = Number(per.desde.slice(5, 7));
    const yf = Number(per.hasta.slice(0, 4)), mf = Number(per.hasta.slice(5, 7));
    while ((y < yf || (y === yf && m <= mf)) && out.length < 24) { out.push({ y, m, clave: `${y}-${String(m).padStart(2, '0')}` }); m++; if (m > 12) { m = 1; y++; } }
    return out;
  };
  const NOMBRE_MES = ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  K.etiquetaMes = (mm) => NOMBRE_MES[mm.m - 1];
  /* v1.9.29: un mismo diagnóstico escrito de distintas formas se cuenta junto. Se ignoran el lado (derecho/izquierdo/Dº/Iº/bilateral), el grado (GI, GII, 2a…)
     y detalles como UMT; y se unifican los nombres de un mismo músculo: «isquiotibial» = BF (bíceps femoral) = ST = semitendinoso = semimembranoso, etc. */
  const PROPIOS = new Set(['osgood', 'schlatter', 'stener', 'salter', 'harris', 'hallux']);
  K.diagNombre = (t) => {
    let s = ' ' + String(t == null ? '' : t).replace(/\s+/g, ' ').trim() + ' ';
    if (s.trim() === '') return 'Sin diagnóstico';
    s = s.replace(/\s[-·–]\s/g, ' ').replace(/[,;]+/g, ' ');
    s = s.replace(/(?<=\s)(derech[oa]s?|izqu*ierd[oa]s?|bilateral(?:es)?|ambos lados|d[°º]|i{1,3}[°º]|der\.?|izq\.?)(?=[\s.,)]|$)/gi, ' ');   // lado
    s = s.replace(/(?<=\s)(?:g[il]{1,3}|grado\s*[1-3]|[1-3]\s*[ªaº°])(?=[\s.,)]|$)/gi, ' ');                                              // grado
    s = s.replace(/(?<=\s)(umt|bamic)(?=[\s.,)]|$)/gi, ' ');
    s = s.replace(/(?<=\s)(?:isqu[a-záéíóú]*tibial(?:es)?|isquios?|b[ií]ceps\s+femoral|bf|semitendinoso|semimembranoso|st|sm)(?=[\s.,)]|$)/gi, 'isquiotibial').replace(/(isquiotibial\s+)+(?=isquiotibial)/g, '');
    s = s.replace(/(?<=\s)(?:cu[aá]dr[ií]ceps|recto\s+anterior|rf)(?=[\s.,)]|$)/gi, 'cuádriceps').replace(/(?<=\s)(?:gemelos?|gastrocnemios?)(?=[\s.,)]|$)/gi, 'gemelo');
    s = s.replace(/(?<=\s)aductores?(?=[\s.,)]|$)/gi, 'aductor').replace(/(?<=\s)gl[uú]teos?(?=[\s.,)]|$)/gi, 'glúteo');
    if (/cuádriceps|isquiotibial/.test(s)) s = s.replace(/(?<=\s)(distal|proximal)(?=[\s.,)]|$)/gi, ' ');
    s = s.replace(/\s+/g, ' ').trim();
    if (!s) return 'Sin diagnóstico';
    const w = s.split(' ').map((x, i) => (/^[A-ZÁÉÍÓÚ0-9]{2,}$/.test(x) || /^[A-Z]\d+$/.test(x) ? x : PROPIOS.has(K.norm(x)) ? x.charAt(0).toUpperCase() + x.slice(1).toLowerCase() : x.toLowerCase()));
    w[0] = w[0].charAt(0).toUpperCase() + w[0].slice(1);
    return w.join(' ');
  };
  K.diagClave = (t) => K.norm(K.diagNombre(t)).replace(/\b(de|del|la|el|en)\b/g, ' ').replace(/\s+/g, ' ').trim();
  K.estadisticasEquipo = function (inf, per) {
    const casos = inf.casos.filter((c) => K.enPeriodo(c.inicio, per) && inf.jugadores.some((j) => j.id === c.jugadorId));
    const meses = K.mesesPeriodo(per);
    const r = { casos: casos.length, lesiones: 0, molestias: 0, diasBaja: 0, retorno: null, meses, mesLes: meses.map(() => 0), mesMol: meses.map(() => 0),
      grav: { nolimitante: 0, minima: 0, leve: 0, moderada: 0, grave: 0, pordefinir: 0 }, mec: { partido: 0, amistoso: 0, entrenamiento: 0, gimnasio: 0, otro: 0, sin: 0 }, terreno: {}, zonas: {}, top: [], recurrentes: [], limCasos: 0, limDias: 0, meds: [] };
    K.TERRENOS.concat(['sin']).forEach((t) => { r.terreno[t] = 0; });
    r.sep = { grav: { L: {}, M: {} }, mec: { L: {}, M: {} }, tej: { L: {}, M: {} } }; // v1.9.29: lo mismo que arriba, pero separando lesiones (L) de molestias (M)
    const inc = (o, k) => { o[k] = (o[k] || 0) + 1; };
    const dr = [];
    casos.forEach((c) => {
      const les = c.tipo === 'lesion';
      if (les) r.lesiones++; else r.molestias++;
      const i = meses.findIndex((m) => m.clave === c.inicio.slice(0, 7));
      if (i >= 0) (les ? r.mesLes : r.mesMol)[i]++;
      r.grav[K.gravClave(c.gravedad)]++;
      inc(r.sep.grav[les ? 'L' : 'M'], K.gravClave(c.gravedad)); inc(r.sep.mec[les ? 'L' : 'M'], r.mec[c.mecanismo || 'sin'] === undefined ? 'sin' : (c.mecanismo || 'sin'));
      r.mec[r.mec[c.mecanismo || 'sin'] === undefined ? 'sin' : (c.mecanismo || 'sin')]++;
      if (!les && c.limita === 'si') { r.limCasos++; r.limDias += c.limitaDias === 'indef' ? 0 : Number(c.limitaDias) || 1; }
      r.terreno[K.TERRENOS.includes(c.terreno) ? c.terreno : 'sin']++;
      (c.zonas || []).forEach((z) => { r.zonas[z] = (r.zonas[z] || 0) + 1; });
      if (les) { r.diasBaja += K.diasBajaCaso(c, per); if (c.alta) dr.push(dif(c.inicio, c.alta)); else if (c.semanas !== '' && c.semanas != null && !isNaN(Number(c.semanas))) dr.push(Math.round(Number(c.semanas) * 7)); }
    });
    if (dr.length) r.retorno = Math.round(dr.reduce((a, b) => a + b, 0) / dr.length);
    // v1.7.0: lesiones más comunes por categoría, tipo de tejido afectado y casos por semana
    const catDe = (jid) => { const j = inf.jugadores.find((x) => x.id === jid); if (!j) return ''; if (K.tieneHistorial && K.tieneHistorial(j)) { const n = K.catPeriodo(j, per.desde, per.hasta); if (n) return 'Sub ' + n; } return j.categoria || ''; };
    const lunes = (iso) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
    const ini0 = lunes(per.desde), nSem = Math.min(110, Math.max(1, Math.floor(dif(ini0, K.hastaPer(per)) / 7) + 1));
    r.semanas = { desde: ini0, les: new Array(nSem).fill(0), mol: new Array(nSem).fill(0) };
    r.tejidos = {}; r.sinTejido = 0; const porCat = {};
    casos.forEach((c) => {
      const w = Math.floor(dif(ini0, c.inicio) / 7); if (w >= 0 && w < nSem) (c.tipo === 'lesion' ? r.semanas.les : r.semanas.mol)[w]++;
      const tj = K.tejidosDe ? K.tejidosDe(c) : []; if (tj.length) tj.forEach((k) => { r.tejidos[k] = (r.tejidos[k] || 0) + 1; inc(r.sep.tej[c.tipo === 'lesion' ? 'L' : 'M'], k); }); else { r.sinTejido++; inc(r.sep.tej[c.tipo === 'lesion' ? 'L' : 'M'], 'sin'); }
      if (c.tipo !== 'lesion') return;
      const cat = catDe(c.jugadorId) || 'Sin categoría', clave = K.diagClave(c.titulo) || 'sin diagnóstico';
      const o = (porCat[cat] = porCat[cat] || { cat, total: 0, d: {} });
      o.total++; const x = (o.d[clave] = o.d[clave] || { txt: K.diagNombre(c.titulo), n: 0 }); x.n++;
    });
    r.lesPorCat = Object.keys(porCat).map((k) => { const o = porCat[k]; return { cat: o.cat, total: o.total, top: Object.keys(o.d).map((q) => [o.d[q].txt.charAt(0).toUpperCase() + o.d[q].txt.slice(1), o.d[q].n]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es')).slice(0, 5) }; })
      .sort((a, b) => K.numCat(b.cat) - K.numCat(a.cat) || String(a.cat).localeCompare(String(b.cat), 'es'));
    // v1.6.11: disponibilidad del plantel = % de los días del período en que los jugadores NO estuvieron de baja por lesión (v1.9.4: ni sin entrenar por una molestia)
    // (la suma de días de baja de todos los jugadores puede pasar de 365, por eso no se muestra sola).
    const act = inf.jugadores.filter((j) => K.enInf(j)), dp = K.diasPeriodo(per);
    r.disp = act.length ? Math.max(0, Math.min(100, Math.round(100 * (1 - act.reduce((t, j) => { const b = K.bajaJugador(inf, per, j); return t + Math.min(b.dias + b.sinEntrenar, dp); }, 0) / (act.length * dp))))) : null;
    // ranking de zonas (agrupando lado derecho e izquierdo bajo su nombre)
    r.top = Object.keys(r.zonas).map((id) => [K.nombreZona(id), r.zonas[id]]).sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), 'es')).slice(0, 8);
    // medicamentos entregados (total por nombre)
    const md = {};
    inf.eventos.forEach((ev) => { if (ev.tipo === 'medicamento' && K.enPeriodo(ev.fecha, per) && inf.jugadores.some((j) => j.id === ev.jugadorId)) { const k = (ev.nombre || 'Medicamento').trim(); md[k] = (md[k] || 0) + (Number(ev.cantidad) || 1); } });
    r.meds = Object.keys(md).map((k) => [k, md[k]]).sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), 'es')).slice(0, 6);
    // jugadores con más atenciones
    const at = {};
    inf.atenciones.forEach((a) => { if (K.enPeriodo(a.fecha, per)) at[a.jugadorId] = (at[a.jugadorId] || 0) + 1; });
    const porNom = (a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), 'es');
    r.topAt = Object.keys(at).map((id) => [(K.jugador(inf, id) || { nombre: '—' }).nombre, at[id]]).sort(porNom).slice(0, 5);
    // v1.9.30: los 4 con más atenciones de cada categoría (para los informes que reúnen más de una)
    const porCatTop = (filas, tope) => { const m = {}; filas.forEach((f) => { (m[f.cat] = m[f.cat] || []).push(f); }); return Object.keys(m).sort((a, b) => K.numCat(a) - K.numCat(b) || a.localeCompare(b, 'es')).map((cat) => ({ cat, top: m[cat].sort((a, b) => (a.orden || 0) - (b.orden || 0) || b.n - a.n || String(a.fila[0]).localeCompare(String(b.fila[0]), 'es')).slice(0, tope).map((f) => f.fila) })); };
    r.topAtCat = porCatTop(Object.keys(at).map((id) => ({ cat: catDe(id) || 'Sin categoría', n: at[id], fila: [(K.jugador(inf, id) || { nombre: '—' }).nombre, at[id]] })), 4);
    // recurrencias: mismo jugador y misma zona en 2 o más casos
    // v1.9.32: recurrencias = mismo jugador y misma zona con 2 o más casos. Primero las de lesiones, después las de lesión + molestia y al final las de molestias.
    const rec = {};
    casos.forEach((c) => (c.zonas || []).forEach((z) => { const k = c.jugadorId + '|' + z; (rec[k] = rec[k] || { L: 0, M: 0 })[c.tipo === 'lesion' ? 'L' : 'M']++; }));
    const recFilas = Object.keys(rec).filter((k) => rec[k].L + rec[k].M >= 2).map((k) => {
      const [jid, z] = k.split('|'), { L, M } = rec[k];
      const tipo = L >= 2 ? [0, 'lesiones', L] : L === 1 ? [1, 'lesión y molestia', L + M] : [2, 'molestias', M];
      return { cat: catDe(jid) || 'Sin categoría', orden: tipo[0], n: tipo[2], fila: [(K.jugador(inf, jid) || { nombre: '—' }).nombre, K.nombreZona(z), tipo[2], tipo[1]] };
    });
    const ordRec = (a, b) => a.orden - b.orden || b.fila[2] - a.fila[2] || String(a.fila[0]).localeCompare(String(b.fila[0]), 'es');
    r.recurrentes = recFilas.slice().sort(ordRec).map((x) => x.fila).slice(0, 6);
    r.recCat = porCatTop(recFilas, 4);
    return r;
  };
  K.edadAnios = (nac, anio) => (/^\d{4}$/.test(String(nac || '')) ? (anio || new Date().getFullYear()) - Number(nac) : null);

  K.edad = (nac) => (nac ? String(nac).slice(0, 4) : '');

  /* ---------- Asistencia a kinesiología (pestaña Kine) ---------- */
  // Cada registro diario: v 'si' (asistió) o 'no' (no asistió: pauta en casa, descanso o no asiste). Sin registro = no se entrena.
  // Sesiones esperadas = días marcados, sin contar los de descanso.
  // Motivos de "no asistió". Descanso, pauta en casa, las citas en el mismo horario del entrenamiento (control, examen, procedimiento) y la kinesiología externa (particular o por el seguro) no se cuentan como sesión esperada. La enfermedad sí cuenta como no asistida (se informan sus días).
  K.MOTIVOS_NO = [['noasiste', 'No asiste'], ['descanso', 'Descanso'], ['control', 'Control médico · mismo horario del entrenamiento'], ['examen', 'Examen · mismo horario del entrenamiento'], ['procedimiento', 'Procedimiento · mismo horario del entrenamiento'], ['enfermedad', 'Enfermedad (fiebre, virus…)'], ['kineparticular', 'Kinesiología externa particular'], ['kineseguro', 'Kinesiología externa por el seguro'], ['entrenocompleto', 'Entrenamiento completo (sin kine)']];
  K.MOTIVOS_NO_CORTO = { pauta: 'Pauta en casa', noasiste: 'No asiste', descanso: 'Descanso', control: 'Control médico', examen: 'Examen', procedimiento: 'Procedimiento', enfermedad: 'Enfermedad', kineparticular: 'Kine externa particular', kineseguro: 'Kine externa por el seguro', entrenocompleto: 'Entrenamiento completo' };
  K.NO_EXCLUYE = ['descanso', 'control', 'examen', 'procedimiento', 'pauta', 'kineparticular', 'kineseguro', 'entrenocompleto']; // la pauta en casa y el entrenamiento completo no penalizan
  K.asisEsperada = (a) => a.v === 'si' || (a.v === 'no' && !K.NO_EXCLUYE.includes(a.no));
  // Controles, exámenes y cirugías con fecha posterior a hoy todavía no ocurrieron: no cuentan en totales.
  K.evRealizado = (e) => !['control', 'examen', 'procedimiento', 'cirugia'].includes(e.tipo) || !e.fecha || e.fecha <= K.hoy();
  K.asistenciaKine = function (inf, jugadorId, per) {
    const rs = K.porJugador(inf.asistencias || [], jugadorId).filter((a) => !per || K.enPeriodo(a.fecha, per));
    const si = rs.filter((a) => a.v === 'si').length;
    const esp = rs.filter(K.asisEsperada).length;
    const enf = rs.filter((a) => a.v === 'no' && a.no === 'enfermedad').length;
    return { si, esp, pct: esp ? Math.round((100 * si) / esp) : null, dias: rs.length, enf };
  };
  // Historial de lesiones / cirugías de un jugador: histórico, del año del período y del período.
  K.historialJugador = function (inf, j, per) {
    const anio = per.desde.slice(0, 4);
    const lesiones = K.porJugador(inf.casos, j.id).filter((c) => c.tipo === 'lesion').sort((a, b) => (a.inicio || '').localeCompare(b.inicio || ''));
    const cirugias = K.porJugador(inf.eventos, j.id).filter((x) => x.tipo === 'cirugia' && K.evRealizado(x)).sort((a, b) => (a.fecha || '').localeCompare(b.fecha || ''));
    const cuenta = (arr, f) => ({ hist: arr.length, anio: arr.filter((x) => (x[f] || '').slice(0, 4) === anio).length, per: arr.filter((x) => K.enPeriodo(x[f], per)).length, anioTxt: anio, lista: arr });
    return { lesiones: cuenta(lesiones, 'inicio'), cirugias: cuenta(cirugias, 'fecha') };
  };
})();

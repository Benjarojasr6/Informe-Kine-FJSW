/* Bienestar · pantalla de los kinesiólogos y del cuerpo técnico (v1.9.58).
   Vistas: Hoy (quién respondió, último ingreso, aviso) · Calendario (etiquetas MD y minutos) · Carga (informe agudo : crónico) · Opciones.
   El cuerpo técnico ve «Hoy» y «Carga» solo para leer. */
(function () {
  const K = window.K, C = K.bnc, B = K.bn, e = K.esc;
  const CATS = [15, 16, 18, 20];
  const ui = () => {
    const u = (K.ui.bn = K.ui.bn || { vista: 'hoy', fecha: '', cat: null, semana: '', notas: {}, alc: 'cat' });
    if (!u.fecha) u.fecha = C.hoy();
    if (!u.semana) u.semana = C.lunes(C.hoy());
    if (!u.cat) u.cat = CATS.includes(K.ui.cat) ? K.ui.cat : 16;
    return u;
  };
  const esAdmin = () => K.rol !== 'tecnico';
  const horaTxt = (m) => (m && m.hh ? m.hh : '');
  const pill = (t, cls, titulo) => `<span class="bn-pill ${cls || ''}"${titulo ? ` title="${e(titulo)}"` : ''}>${e(t)}</span>`;
  const estChip = (est) => `<span class="bn-est" style="background:${est.col};color:${est.tx}">${e(est.t)}</span>`;
  const DEF_W = 'Recuerda responder el wellness de hoy.', DEF_R = 'Recuerda responder el RPE de la sesión de hoy.';

  // Cuando llegan datos nuevos se repinta, salvo que la persona esté escribiendo.
  B.alCambiar = () => {
    if (K.ui.pantalla !== 'bienestar') return;
    const a = document.activeElement;
    if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && a.closest('#view')) return;
    if (document.querySelector('#modal-root .hoja')) { clearTimeout(B._rt); B._rt = setTimeout(B.alCambiar, 500); return; } // con un cuadro abierto espera y repinta al cerrarse
    K.render();
  };

  const tabsHTML = (u) => {
    const v = esAdmin() ? [['hoy', 'Hoy'], ['cal', 'Calendario'], ['carga', 'Carga'], ['opc', 'Opciones']] : [['hoy', 'Hoy'], ['carga', 'Carga']];
    return `<div class="bn-tabs">${K.seg('bn-vista', v, u.vista)}</div>`;
  };
  const catsHTML = (u) => `<div class="bn-tabs">${K.seg('bn-cat', CATS.map((c) => [c, 'Sub ' + c]), u.cat)}</div>`;

  /* ======================= HOY ======================= */
  function filasDia(u) {
    const f = u.fecha, cat = u.cat, d = B.datos[f] || { ju: {}, min: {}, lab: {}, riv: {} };
    const pl = C.plantel(cat, f, B.datos), nom = C.nombresTabla(pl);
    let nW = 0, nR = 0, nAl = 0, nFuera = 0;
    const filas = pl.map((j) => {
      const r = d.ju[j.id] || {}, sc = C.score(r), tieneW = sc.n > 0 || typeof r.tqr === 'number', tieneR = typeof r.rpe === 'number';
      const w = C.estadoW(r), mol = C.tieneMolestia(r.obs);
      if (tieneW) nW++; if (tieneR) nR++;
      if ((w.nivel != null && w.nivel >= 2) || mol) nAl++;
      if ((r.w && r.w.fuera) || (r.r && r.r.fuera)) nFuera++;
      const v = B.visto[j.id];
      return { j, r, nombre: nom[j.id], tieneW, tieneR, w, mol, visto: v ? v.ts : 0 };
    });
    return { filas, nW, nR, nAl, nFuera, n: pl.length, d };
  }
  function vHoy(u) {
    const ed = esAdmin(), x = filasDia(u), d = x.d, et = C.etq(d, u.cat);
    const nunca = x.filas.filter((r) => !r.visto).length;
    const lista = x.filas.map((r) => {
      const sc = C.score(r.r), wTxt = r.tieneW ? 'Wellness ' + (r.r.w ? horaTxt(r.r.w) : r.r.man ? '(a mano)' : '✓') + (sc.total != null ? ' · Score ' + sc.total : '') : 'Wellness —';
      const rTxt = r.tieneR ? 'RPE ' + r.r.rpe : 'RPE —';
      return `<div class="bn-fila" role="button" tabindex="0" data-acc="bnJug" data-j="${e(r.j.id)}">
        <div class="bn-nom"><b>${e(r.nombre)}</b><small>Última vez en la app: ${e(C.hace(r.visto))}</small></div>
        <div class="bn-chips">${pill(wTxt, r.tieneW ? 'ok' : 'no')}${pill(rTxt, r.tieneR ? 'ok' : 'no')}${r.r.w && r.r.w.fuera ? pill('W fuera de horario', 'av') : ''}${r.r.r && r.r.r.fuera ? pill('RPE fuera de horario', 'av') : ''}${r.mol ? pill('Molestia', 'av') : ''}</div>
        ${estChip(r.w.est)}</div>`;
    }).join('') || '<p class="sub">No hay jugadores en esta categoría para este día.</p>';
    const rev = B.porRevisar();
    const revHTML = rev.length ? `<div class="card"><h2>Por revisar · RPE fuera de horario</h2><p class="sub">Contestaron el RPE muy temprano. Elige a qué día pertenece cada uno.</p>
      ${rev.map((r) => `<div class="bn-rev"><div><b>${e(C.nombreJ(r.jid))}</b> · RPE ${e(r.rpe)}<small>Contestó el ${e(C.fmt(r.f))} a las ${e(r.hh || '')} · ahora cuenta en el ${e(C.fmt(r.fa || r.f))}</small></div>
        ${ed ? `<div class="bn-btns"><button type="button" class="btn sec chico" data-acc="bnAsignar" data-id="${e(r.id)}" data-fa="${e(C.suma(r.f, -1))}">Va el ${e(C.fmtCorto(C.suma(r.f, -1)))}</button><button type="button" class="btn sec chico" data-acc="bnAsignar" data-id="${e(r.id)}" data-fa="${e(r.f)}">Va hoy ${e(C.fmtCorto(r.f))}</button></div>` : ''}</div>`).join('')}</div>` : '';
    const av = B.aviso;
    const avisoHTML = ed ? `<div class="card"><h2>Avisar a los jugadores</h2>
      <p class="sub">El aviso aparece dentro de la app de Bienestar cuando el jugador la abre (por ahora sin notificaciones push). Solo lo ven quienes aún no responden.</p>
      <div class="bn-tabs">${K.seg('bn-alc', [['cat', 'Solo Sub ' + u.cat], ['todas', 'Todas las categorías']], u.alc)}</div>
      <div class="bn-btns"><button type="button" class="btn" data-acc="bnAviso" data-tipo="w">Avisar wellness</button><button type="button" class="btn" data-acc="bnAviso" data-tipo="r">Avisar RPE</button><button type="button" class="btn sec" data-acc="bnAviso" data-tipo="libre">Aviso con mensaje…</button></div>
      ${av ? `<p class="sub" style="margin-top:10px">Aviso activo: «${e(av.texto)}» · ${e(C.hace(av.ts))}${av.cats && av.cats.length ? ' · Sub ' + e(av.cats.join(', ')) : ' · todas'} <button type="button" class="btn ghost chico" data-acc="bnQuitarAviso">Quitar</button></p>` : '<p class="sub" style="margin-top:10px">No hay ningún aviso activo.</p>'}</div>` : '';
    const dia = ed ? `<div class="card"><h2>Este día</h2><div class="bn-dia-cfg">
        <label class="campo"><span>Etiqueta Sub ${u.cat}</span><select data-acc-change="bnDiaLab" data-f="${e(u.fecha)}" data-c="${u.cat}">${K.opts([['', '— sin etiqueta —']].concat(C.ETIQ.map((t) => [t, t])), et.label)}</select></label>
        ${et.label === 'MD' ? `<label class="campo"><span>Rival</span><input type="text" value="${e(et.rival)}" data-acc-change="bnDiaRival" data-f="${e(u.fecha)}" data-c="${u.cat}" placeholder="Ej. Colo-Colo"></label>` : ''}
        <label class="campo"><span>Minutos de la sesión · Sub ${u.cat}</span><input type="number" inputmode="numeric" min="0" max="300" value="${d.min && d.min[u.cat] != null ? e(d.min[u.cat]) : ''}" data-acc-change="bnDiaMin" data-f="${e(u.fecha)}" data-c="${u.cat}" placeholder="Ej. 75"></label></div></div>`
      : `<p class="sub">Día: <b>${e(C.etiquetaTxt(d, u.cat) || 'sin etiqueta')}</b>${d.min && d.min[u.cat] ? ' · ' + e(d.min[u.cat]) + ' min' : ''}</p>`;
    return `<div class="card"><div class="bn-fecha"><button type="button" class="btn sec" data-acc="bnFecha" data-d="-1" aria-label="Día anterior">${K.uiIco('atras', 20)}</button>
        <label class="bn-fin"><span>${e(C.fmtLargo(u.fecha))}${C.etiquetaTxt(d, u.cat) ? ' · ' + e(C.etiquetaTxt(d, u.cat)) : ''}</span><input type="date" value="${e(u.fecha)}" data-acc-change="bnFechaIn" aria-label="Elegir fecha"></label>
        <button type="button" class="btn sec" data-acc="bnFecha" data-d="1" aria-label="Día siguiente"><span style="display:inline-block;transform:rotate(180deg)">${K.uiIco('atras', 20)}</span></button>
        ${u.fecha !== C.hoy() ? '<button type="button" class="btn sec" data-acc="bnFecha" data-d="hoy">Hoy</button>' : ''}
        <button type="button" class="btn sec" data-acc="bnActualizar">${K.uiIco('actualizar', 18)} Actualizar</button>${B.actualizado ? `<span class="sub" data-bn-act>Actualizado ${e(new Date(B.actualizado).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false }))}</span>` : ''}</div>
      <div class="bn-res"><div><b>${x.nW}</b> de ${x.n}<span>Wellness</span></div><div><b>${x.nR}</b> de ${x.n}<span>RPE</span></div><div><b>${x.nAl}</b><span>En alerta</span></div><div><b>${nunca}</b><span>Nunca han entrado</span></div></div>
      ${!x.nW && !x.nR ? `<p class="sub">Nadie de la Sub ${u.cat} tiene datos este día: se asume que no hubo entrenamiento.</p>` : ''}
      ${x.nFuera ? `<p class="sub">${x.nFuera} respuesta${x.nFuera === 1 ? '' : 's'} fuera de horario.</p>` : ''}
      <div class="bn-lista">${lista}</div></div>
      ${revHTML}${avisoHTML}${dia}
      <div class="card"><h2>Informe del día</h2><p class="sub">Wellness y TQR de ${e(C.fmtLargo(u.fecha))} y RPE y minutos del día anterior (${e(C.fmt(C.suma(u.fecha, -1)))}), por categoría.</p>
        <div class="bn-btns"><button type="button" class="btn sec" data-acc="bnDiario" data-fmt="ver">Vista previa</button><button type="button" class="btn" data-acc="bnDiario" data-fmt="jpg">Descargar JPG</button><button type="button" class="btn" data-acc="bnDiario" data-fmt="pdf">Descargar PDF</button></div></div>`;
  }

  /* ======================= CALENDARIO ======================= */
  const partidosDe = (cat) => {
    const out = [], vistos = new Set();
    ((K.state && K.state.informes) || []).forEach((inf) => (inf.partidos || []).forEach((p) => {
      if (!p.fecha || !C.esFecha(p.fecha)) return; if (!K.catsPartido(p).includes(cat)) return;
      const k = p.fecha + '|' + (p.rival || ''); if (vistos.has(k)) return; vistos.add(k); out.push({ fecha: p.fecha, rival: p.rival || '' });
    }));
    return out;
  };
  C.partidosDe = partidosDe;
  function vCal(u) {
    const dias = []; for (let k = 0; k < 7; k++) dias.push(C.suma(u.semana, k));
    const g = K.grupoDe(u.cat), cats = g.cats;
    const card = (f) => {
      const d = B.datos[f] || { min: {}, lab: {}, riv: {} }, ets = cats.map((c) => [c, C.etq(d, c)]);
      return `<div class="card bn-calf"><b>${e(C.fmtLargo(f))}</b>
        <div class="grid2">${ets.map(([c, et]) => `<label class="campo"><span>Etiqueta Sub ${c}</span><select data-acc-change="bnDiaLab" data-f="${e(f)}" data-c="${c}">${K.opts([['', '— ninguna —']].concat(C.ETIQ.map((t) => [t, t])), et.label)}</select></label>`).join('')}</div>
        ${ets.some(([, et]) => et.label === 'MD') ? `<div class="grid2">${ets.map(([c, et]) => et.label === 'MD' ? `<label class="campo"><span>Rival Sub ${c}</span><input type="text" value="${e(et.rival)}" data-acc-change="bnDiaRival" data-f="${e(f)}" data-c="${c}"></label>` : '<span></span>').join('')}</div>` : ''}
        <div class="grid2">${cats.map((c) => `<label class="campo"><span>Minutos Sub ${c}</span><input type="number" inputmode="numeric" min="0" max="300" value="${d.min && d.min[c] != null ? e(d.min[c]) : ''}" data-acc-change="bnDiaMin" data-f="${e(f)}" data-c="${c}"></label>`).join('')}</div></div>`;
    };
    return `<div class="card"><div class="bn-fecha"><button type="button" class="btn sec" data-acc="bnSemana" data-d="-7" aria-label="Semana anterior">${K.uiIco('atras', 20)}</button>
      <div class="bn-fin"><span>Semana ${e(C.fmtRango(u.semana, C.suma(u.semana, 6)))} · ${e(C.fmt(u.semana))}</span></div>
      <button type="button" class="btn sec" data-acc="bnSemana" data-d="7" aria-label="Semana siguiente"><span style="display:inline-block;transform:rotate(180deg)">${K.uiIco('atras', 20)}</span></button></div>
      <p class="sub">Cada categoría tiene su propia etiqueta (MD) y sus minutos, porque a veces juegan en días distintos. Si en un día nadie de la categoría responde, se asume que no hubo entrenamiento.</p>
      <button type="button" class="btn sec" data-acc="bnSugerir">Sugerir etiquetas desde Partidos (solo días sin etiqueta)</button></div>
      ${dias.map(card).join('')}`;
  }

  /* ======================= CARGA ======================= */
  function vCarga(u) {
    const lun = u.semana, dom = C.suma(lun, 6), hoy = C.hoy(), enCurso = hoy >= lun && hoy <= dom;
    const sel = u.cats || (u.cats = [u.cat]);
    const info = K.bnInf ? K.bnInf.resumenSemana(lun, sel) : null;
    return `<div class="card"><h2>Informe de carga · agudo : crónico</h2><div class="bn-fecha"><button type="button" class="btn sec" data-acc="bnSemana" data-d="-7" aria-label="Semana anterior">${K.uiIco('atras', 20)}</button>
      <div class="bn-fin"><span>Semana ${e(C.fmtRango(lun, dom))}${enCurso ? ' · en curso' : ''}</span></div>
      <button type="button" class="btn sec" data-acc="bnSemana" data-d="7" aria-label="Semana siguiente"><span style="display:inline-block;transform:rotate(180deg)">${K.uiIco('atras', 20)}</span></button></div>
      <p class="sub">Carga aguda = UA de esta semana (lunes a domingo). Carga crónica = promedio de las 4 semanas anteriores (solo las que tienen carga). ACWR = aguda ÷ crónica. ${enCurso ? 'Como la semana no ha terminado, se calcula «a la fecha».' : ''}</p>
      <div class="campo"><span class="lbl">Categorías en el informe</span><div class="bn-checks">${CATS.map((c) => `<label class="check"><input type="checkbox" data-acc-change="bnCatInf" data-c="${c}"${sel.includes(c) ? ' checked' : ''}><span>Sub ${c}</span></label>`).join('')}</div></div>
      ${info || ''}
      <div class="bn-btns"><button type="button" class="btn sec" data-acc="bnCarga" data-fmt="ver">Vista previa</button><button type="button" class="btn" data-acc="bnCarga" data-fmt="jpg">Descargar JPG</button><button type="button" class="btn" data-acc="bnCarga" data-fmt="pdf">Descargar PDF</button></div></div>
      ${sel.map((c) => `<div class="card"><h2>Notas de la Sub ${c}</h2><p class="sub">Se agregan al final de la «Lectura general» de la Sub ${c} (por ejemplo un jugador que vuelve de lesión). Una nota por línea.</p>
        <textarea rows="3" data-acc-change="bnNota" data-c="${c}" placeholder="Ej. I. LUNA volvió de lesión: seguimiento cercano.">${e((u.notas && u.notas[c]) || '')}</textarea></div>`).join('')}`;
  }

  /* ======================= OPCIONES ======================= */
  function vOpc(u) {
    const cr = C.crit(), hor = C.horario(u.cat, cr), { con, sin } = B.jugadoresConRut(), pub = (B.indice && B.indice.n) || 0;
    const sw = (n, v) => K.seg('bn-inc-' + n, [['1', 'Incluir'], ['0', 'No incluir']], v ? '1' : '0');
    const url = new URL('bienestar/', location.href).href;
    return `<div class="card"><h2>Acceso de los jugadores</h2>
        <p class="sub">Los jugadores entran con su RUT desde este link (sin clave). Para que un jugador pueda entrar, su RUT debe estar en su ficha (Antecedentes) y debes publicar los accesos. Solo se guarda una huella del RUT, no el número.</p>
        <div class="bn-link"><input type="text" readonly value="${e(url)}" aria-label="Link para los jugadores" onclick="this.select()"><button type="button" class="btn sec chico" data-acc="bnCopiar" data-t="${e(url)}">${K.uiIco('copiar', 16)} Copiar</button></div>
        <p class="sub"><b>${con.length}</b> jugadores inscritos con RUT válido · <b>${sin.length}</b> sin RUT${pub ? ` · publicados: <b>${pub}</b>` : ''}.</p>
        <button type="button" class="btn" data-acc="bnPublicar">Publicar accesos (${con.length})</button>
        ${sin.length ? `<details style="margin-top:12px"><summary class="sub" style="cursor:pointer;min-height:44px;display:flex;align-items:center">Jugadores sin RUT (${sin.length})</summary>${sin.map(({ j, rut }) => `<div class="bn-rut"><span>${e(C.nombreBase(j))} <small>Sub ${e(K.catNum(j) || '?')}</small></span><input type="text" inputmode="text" maxlength="12" value="${e(rut || '')}" placeholder="12.345.678-9" data-acc-change="bnRut" data-j="${e(j.id)}"></div>`).join('')}</details>` : ''}</div>
      <div class="card"><h2>Jugadores que ya no están</h2>
        <p class="sub">Elige si los promovidos, retirados, liberados o cedidos entran en el análisis y los informes.</p>
        ${[['promovido', 'Promovidos al plantel'], ['retirado', 'Retirados'], ['liberado', 'Liberados'], ['cedido', 'Cedidos']].map(([k, t]) => `<div class="bn-opc"><span>${t}</span>${sw(k, cr.incluir[k])}</div>`).join('')}
        <p class="sub" style="margin-top:12px">Cuando se incluyen, ¿hasta cuándo? («Hasta que salió» = hasta que fue promovido, retirado, liberado o cedido)</p>
        <div class="bn-opc">${K.seg('bn-hasta', [['1', 'Hasta que salió'], ['0', 'Todo el período']], cr.hastaSalida ? '1' : '0')}</div></div>
      <div class="card"><h2>Fuera del análisis</h2>
        <p class="sub">Jugadores que no deben contarse (por ejemplo, subió al plantel profesional). Salen de las tablas y de los promedios, y quedan anotados con su motivo.</p>
        ${Object.keys(cr.fueraJ).map((id) => `<div class="bn-rut"><span><b>${e(C.nombreJ(id))}</b> <small>${e(cr.fueraJ[id])}</small></span><button type="button" class="btn sec chico" data-acc="bnQuitarFuera" data-j="${e(id)}">Volver a contar</button></div>`).join('')}
        <label class="campo"><span>Jugador</span><select data-bn-fj><option value="">— elegir —</option>${C.todosJ().filter((j) => !cr.fueraJ[j.id]).sort((a, b) => C.nombreBase(a).localeCompare(C.nombreBase(b), 'es')).map((j) => `<option value="${e(j.id)}">${e(C.nombreBase(j))} · ${e(j.categoria || '')}</option>`).join('')}</select></label>
        <label class="campo"><span>Motivo</span><input type="text" data-bn-fm maxlength="80" value="Promovido al plantel profesional"></label>
        <button type="button" class="btn sec" data-acc="bnPonerFuera">Sacar del análisis</button></div>
      <div class="card"><h2>Horarios · Sub ${u.cat}</h2>
        <p class="sub">Cada categoría tiene sus horarios: lo que cambies aquí vale solo para la categoría elegida.</p>
        <div class="bn-tabs">${K.seg('bn-cat', CATS.map((c) => [c, 'Sub ' + c]), u.cat)}</div>
        <div class="grid2"><label class="campo"><span>Wellness: hasta las</span><input type="time" value="${e(hor.w)}" data-acc-change="bnHora" data-k="w" data-c="${u.cat}"></label>
        <label class="campo"><span>RPE: desde las</span><input type="time" value="${e(hor.r)}" data-acc-change="bnHora" data-k="r" data-c="${u.cat}"></label></div>
        <label class="campo"><span>Un RPE contestado antes de las (al día siguiente) queda «por revisar»</span><input type="time" value="${e(hor.m)}" data-acc-change="bnHora" data-k="m" data-c="${u.cat}"></label></div>
      <div class="card"><h2>Zonas de carga (ACWR)</h2>
        <div class="grid2"><label class="campo"><span>BAJA si es menor que</span><input type="number" step="0.05" value="${e(cr.acwr.baja)}" data-acc-change="bnAcwr" data-k="baja"></label>
        <label class="campo"><span>ALTA si es mayor que</span><input type="number" step="0.05" value="${e(cr.acwr.alta)}" data-acc-change="bnAcwr" data-k="alta"></label></div>
        <label class="campo"><span>RIESGO si es mayor que</span><input type="number" step="0.05" value="${e(cr.acwr.riesgo)}" data-acc-change="bnAcwr" data-k="riesgo"></label></div>
      <div class="card"><h2>Recuadro «respondieron el 100 %»</h2>
        <p class="sub">Al pie del informe de carga puede salir un recuadro con los jugadores que respondieron el RPE todos los días de entrenamiento de la semana. Sirve para reconocer a quienes cumplen; si no lo quieres, ocúltalo.</p>
        <div class="bn-opc">${K.seg('bn-caja100', [['1', 'Mostrar'], ['0', 'Ocultar']], cr.caja100 ? '1' : '0')}</div></div>
      <div class="card"><h2>Importar historial</h2>
        <p class="sub">Carga el archivo de historial (wellness, TQR, RPE y minutos de las hojas diarias del Excel) para que los informes de carga tengan las semanas anteriores. Se puede repetir sin duplicar.</p>
        <label class="btn sec" style="cursor:pointer">${K.uiIco('subir', 18)} Elegir archivo<input type="file" accept="application/json,.json" data-acc-change="bnImportFile" hidden></label></div>`;
  }

  /* ======================= PANTALLA ======================= */
  K.bnPantalla = () => {
    const u = ui(), ok = B.iniciar();
    const cab = `<div class="titulo-vista"><h1>Bienestar</h1></div>`;
    if (B.sinNube || (!ok && !B.listo && !B._iniciado)) {
      return cab + `<div class="card"><h2>Necesita conexión</h2><p class="sub">Bienestar guarda las respuestas de los jugadores en la nube. Abre la app con tu sesión de administrador (modo en línea) para usarlo. Mientras estés sin conexión o en modo local, esta pestaña queda en espera.</p></div>`;
    }
    if (B.error === 'permisos') {
      return cab + `<div class="card"><h2>Falta activar permisos</h2><p class="sub">La base de datos todavía no tiene las reglas de Bienestar. Pega el archivo <b>REGLAS-FIRESTORE-COMPLETAS.txt</b> (viene junto a la versión) en Firebase → Firestore → Reglas, reemplazando todo el texto que hay, y publica.</p></div>`;
    }
    const vista = esAdmin() ? u.vista : (['hoy', 'carga'].includes(u.vista) ? u.vista : 'hoy');
    u.vista = vista;
    const cuerpo = vista === 'hoy' ? vHoy(u) : vista === 'cal' ? vCal(u) : vista === 'carga' ? vCarga(u) : vOpc(u);
    const carga = !B.listo && !B.error ? '<p class="sub">Cargando datos…</p>' : B.error === 'red' ? '<div class="aviso">Sin conexión con la nube: se muestra lo último guardado.</div>' : '';
    return cab + tabsHTML(u) + (vista === 'opc' ? '' : catsHTML(u)) + carga + `<div data-bn-cuerpo>${cuerpo}</div>`;
  };

  /* ======================= ACCIONES ======================= */
  const A = K.acciones;
  const guardando = (p, ok) => Promise.resolve(p).then(() => { if (ok) K.aviso(ok); }).catch((x) => K.aviso(x && x.message === 'solo-admin' ? 'Solo el administrador puede cambiar esto' : 'No se pudo guardar. Revisa tu conexión.', true));
  document.addEventListener('seg', (ev) => {
    const s = ev.target.dataset && ev.target.dataset.seg; if (!s || s.indexOf('bn-') !== 0 || !K.ui.bn) return;
    const u = ui(), v = ev.detail;
    if (s === 'bn-vista') { u.vista = v; K.render(); return; }
    if (s === 'bn-cat') { u.cat = Number(v); u.cats = [u.cat]; K.render(); return; }
    if (s === 'bn-alc') { u.alc = v; return; }
    const m = /^bn-inc-(\w+)$/.exec(s);
    if (m) { guardando(B.guardarCfg({ incluir: { [m[1]]: v === '1' } }), 'Guardado'); return; }
    if (s === 'bn-hasta') { guardando(B.guardarCfg({ hastaSalida: v === '1' }), 'Guardado'); return; }
    if (s === 'bn-caja100') { guardando(B.guardarCfg({ caja100: v === '1' }), 'Guardado'); }
  });
  Object.assign(A, {
    abrirBienestar() {
      const g = K.grupoDe(16), inf = g && K.informeGrupo(g); if (!inf) return;
      K.state.activo = inf.id; K.ui.cat = 16; K.ui.alcance = 'comb'; K.ui.pantalla = 'bienestar'; K.ui.jugadorId = null; K.render(); window.scrollTo(0, 0);
    },
    bnActualizar(el) {
      if (el) { el.disabled = true; }
      Promise.resolve(B.refrescar()).then(() => { K.aviso('Respuestas actualizadas'); K.render(); }, () => { K.aviso('No se pudo actualizar. Revisa tu conexión.', true); if (el) el.disabled = false; });
    },
    bnFecha(el) { const u = ui(), d = el.dataset.d; u.fecha = d === 'hoy' ? C.hoy() : C.suma(u.fecha, Number(d)); K.render(); },
    bnFechaIn(el) { if (C.esFecha(el.value)) { ui().fecha = el.value; K.render(); } },
    bnSemana(el) { const u = ui(); u.semana = C.suma(u.semana, Number(el.dataset.d)); K.render(); },
    bnCatInf(el) { const u = ui(), c = Number(el.dataset.c); u.cats = (u.cats || [u.cat]).filter((x) => x !== c); if (el.checked) u.cats.push(c); u.cats.sort(); if (!u.cats.length) u.cats = [u.cat]; K.render(); },
    bnNota(el) { const u = ui(); u.notas = u.notas || {}; u.notas[el.dataset.c] = el.value; },
    bnCopiar(el) { const t = el.dataset.t; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => K.aviso('Link copiado'), () => K.aviso('Copia el link a mano', true)); },
    bnDiaLab(el) {
      const f = el.dataset.f, c = el.dataset.c || ui().cat, v = el.value;
      guardando(B.guardarDia(f, { lab: { [c]: v }, riv: v === 'MD' ? undefined : { [c]: '' } }));
    },
    bnDiaRival(el) { const c = el.dataset.c || ui().cat; guardando(B.guardarDia(el.dataset.f, { riv: { [c]: el.value.trim().slice(0, 40) } })); },
    bnDiaMin(el) { const v = el.value === '' ? null : Math.max(0, Math.min(300, Math.round(Number(el.value)))); guardando(B.guardarDia(el.dataset.f, { min: { [el.dataset.c]: Number.isFinite(v) ? v : null } })); },
    bnSugerir() {
      const u = ui(), g = K.grupoDe(u.cat); let n = 0; const tareas = [];
      g.cats.forEach((c) => {
        const ps = partidosDe(c);
        for (let k = 0; k < 7; k++) {
          const f = C.suma(u.semana, k), d = B.datos[f] || {}, et = C.etq(d, c); if (et.label) continue;
          const s = C.sugerirEtiqueta(f, ps); if (!s.label) continue;
          n++; tareas.push(B.guardarDia(f, { lab: { [c]: s.label }, riv: { [c]: s.rival || '' } }));
        }
      });
      guardando(Promise.all(tareas), n ? `${n} etiqueta${n === 1 ? '' : 's'} sugerida${n === 1 ? '' : 's'}` : 'No hay nada que sugerir');
    },
    bnAviso(el) {
      const u = ui(), t = el.dataset.tipo, cats = u.alc === 'todas' ? [] : [u.cat];
      const enviar = (texto) => guardando(B.enviarAviso({ tipo: t, texto, fecha: C.hoy(), cats }), 'Aviso enviado a la app');
      if (t === 'w') return enviar(DEF_W);
      if (t === 'r') return enviar(DEF_R);
      K.modal({ titulo: 'Aviso con mensaje', cuerpo: '<label class="campo"><span>Mensaje (máx. 200 letras)</span><textarea name="txt" rows="3" maxlength="200" placeholder="Ej. Mañana el entrenamiento es a las 15:00"></textarea></label>', botones: [{ txt: 'Cancelar', cls: 'sec' }, { txt: 'Enviar aviso', fn: (m, hoja) => { const x = K.datos(hoja).txt.trim(); if (!x) return false; enviar(x); } }] });
    },
    bnQuitarAviso() { guardando(B.quitarAviso(), 'Aviso quitado'); },
    bnAsignar(el) { guardando(B.asignarRpe(el.dataset.id, el.dataset.fa), 'Listo'); },
    bnPonerFuera() { const j = document.querySelector('[data-bn-fj]'), m = document.querySelector('[data-bn-fm]'); if (!j || !j.value) { K.aviso('Elige un jugador', true); return; } guardando(B.ponerFuera(j.value, m ? m.value.trim() : ''), 'Listo'); },
    bnQuitarFuera(el) { guardando(B.quitarFuera(el.dataset.j), 'Listo'); },
    bnHora(el) { if (/^\d{2}:\d{2}$/.test(el.value)) guardando(B.guardarCfg({ hor: { [el.dataset.c]: { [el.dataset.k]: el.value } } }), 'Guardado para la Sub ' + el.dataset.c); },
    bnAcwr(el) { const v = Number(String(el.value).replace(',', '.')); if (Number.isFinite(v) && v > 0 && v < 5) guardando(B.guardarCfg({ acwr: { [el.dataset.k]: v } }), 'Guardado'); },
    bnRut(el) {
      const v = el.value.trim(); if (!v) return;
      if (!C.rutValido(v)) { K.aviso('Ese RUT no es válido (revisa el dígito verificador)', true); return; }
      B.guardarRut(el.dataset.j, v); el.value = K.formatoRut ? K.formatoRut(v) : v; K.aviso('RUT guardado');
    },
    bnPublicar() { guardando(B.publicarAccesos().then((n) => { K.aviso(`${n} accesos publicados`); K.render(); })); },
    bnJug(el) { detalle(el.dataset.j); },
    bnDiario(el) { if (K.bnInf) K.bnInf.diarioAcc(ui().fecha, el.dataset.fmt); },
    bnCarga(el) { const u = ui(); if (K.bnInf) K.bnInf.cargaAcc(u.semana, u.cats || [u.cat], el.dataset.fmt, u.notas || {}); },
    bnImportFile(el) { const f = el.files && el.files[0]; if (!f) return; f.text().then((t) => importarModal(t)); el.value = ''; }
  });

  /* ---------- Detalle de un jugador en el día ---------- */
  function detalle(jid) {
    const u = ui(), f = u.fecha, d = B.datos[f] || { ju: {}, min: {} }, r = d.ju[jid] || {}, j = C.jug(jid); if (!j) return;
    const w = C.estadoW(r), ed = esAdmin(), cat = r.cat || u.cat, min = C.minutosDe(B.datos, f, jid, cat), ua = C.ua(r.rpe, min);
    const v = B.visto[jid];
    const val = (x) => (typeof x === 'number' ? x : '—');
    const cuerpo = `<div class="bn-det">
      <p class="sub">Última vez en la app: <b>${e(C.hace(v ? v.ts : 0))}</b>${v && v.ts ? ' (' + e(new Date(v.ts).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' })) + ')' : ''}</p>
      <h3>Wellness ${r.w ? '· ' + e(r.w.hh || '') + (r.w.fuera ? ' · fuera de horario' : '') : r.man ? '· ingresado a mano' : ''}</h3>
      <table class="bn-tab"><tr>${C.ITEMS.map(([, t]) => `<th>${e(t)}</th>`).join('')}<th>Score</th><th>TQR</th></tr>
      <tr>${C.ITEMS.map(([k]) => `<td>${val(r[k])}</td>`).join('')}<td>${val(C.score(r).total)}</td><td>${val(r.tqr)}</td></tr></table>
      <p>${estChip(w.est)} <span class="sub">${e(w.motivo)}</span></p>
      <p><b>Molestia:</b> ${e(r.obs || '—')}</p>
      <h3>RPE ${r.r ? '· ' + e(r.r.hh || '') + (r.r.fuera ? ' · fuera de horario' : '') : ''}</h3>
      <p>RPE <b>${val(r.rpe)}</b> · minutos <b>${val(min)}</b> · UA <b>${val(ua)}</b></p>${r.rObs ? `<p><b>Comentario:</b> ${e(r.rObs)}</p>` : ''}</div>`;
    const botones = [{ txt: 'Cerrar', cls: 'sec' }];
    if (ed) {
      if (r.r) botones.unshift({ txt: 'Reactivar RPE', cls: 'sec', fn: () => guardando(B.reactivar([{ id: r.r.id, fecha: r.r.fa, jid, t: 'r', rv: r.r.rv }]), 'RPE reactivado: puede responder de nuevo') });
      if (r.w) botones.unshift({ txt: 'Reactivar wellness', cls: 'sec', fn: () => guardando(B.reactivar([{ id: r.w.id, fecha: f, jid, t: 'w', rv: r.w.rv }]), 'Wellness reactivado: puede responder de nuevo') });
      botones.unshift({ txt: 'Editar a mano', fn: () => setTimeout(() => editar(jid), 50) });
    }
    K.modal({ titulo: C.nombreJ(jid) + ' · ' + C.fmt(f), cuerpo, botones });
  }
  function editar(jid) {
    const u = ui(), f = u.fecha, d = B.datos[f] || { ju: {}, min: {} }, r = d.ju[jid] || {};
    const tieneW = C.score(r).n > 0 || typeof r.tqr === 'number' || !!r.obs, tieneR = typeof r.rpe === 'number' || typeof r.min === 'number';
    const sel = (n, v, lo, hi) => `<select name="${n}"><option value="">—</option>${Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((x) => `<option value="${x}"${v === x ? ' selected' : ''}>${x}</option>`).join('')}</select>`;
    K.modal({
      titulo: 'Editar ' + C.nombreJ(jid) + ' · ' + C.fmt(f),
      cuerpo: `<p class="sub">Lo que anotes aquí corrige lo que respondió el jugador. Deja «—» para no tener dato.</p><div class="grid2">${C.ITEMS.map(([k, t]) => `<label class="campo"><span>${e(t)} (1-5)</span>${sel(k, r[k], 1, 5)}</label>`).join('')}
        <label class="campo"><span>TQR (0-10)</span>${sel('tqr', r.tqr, 0, 10)}</label>
        <label class="campo"><span>RPE (0-10)</span>${sel('rpe', r.rpe, 0, 10)}</label>
        <label class="campo"><span>Minutos</span><input type="number" name="min" inputmode="numeric" min="0" max="300" value="${typeof r.min === 'number' ? r.min : ''}"></label></div>
        <label class="campo"><span>Molestia (escribe NADA si no tiene)</span><input type="text" name="obs" maxlength="300" value="${e(r.obs || '')}"></label>
        <label class="campo"><span>Categoría en que cuenta</span><select name="cat">${K.opts(CATS.map((c) => [c, 'Sub ' + c]), r.cat || u.cat)}</select></label>`,
      botones: [].concat(tieneW || tieneR ? [{ txt: 'Borrar un registro…', cls: 'peligro', fn: () => setTimeout(() => borrar(jid), 50) }] : [], [{ txt: 'Cancelar', cls: 'sec' }, {
        txt: 'Guardar', fn: (m, hoja) => {
          const x = K.datos(hoja), o = {}, n = (k) => (x[k] === '' || x[k] == null ? null : Number(x[k]));
          ['s', 'f', 'd', 'e', 'a', 'tqr', 'rpe'].forEach((k) => { o[k] = n(k); }); o.min = n('min'); o.obs = String(x.obs || '').trim() || null; o.cat = Number(x.cat) || u.cat;
          // Solo se guarda lo que cambiaste: lo que dejaste igual sigue siendo lo que respondió el jugador (así una respuesta nueva no queda tapada).
          const cambios = {}; Object.keys(o).forEach((k) => { const antes = k === 'cat' ? (r.cat || u.cat) : (r[k] === undefined || r[k] === '' ? null : r[k]); if (o[k] !== antes) cambios[k] = o[k]; });
          if (!Object.keys(cambios).length) { K.aviso('No cambiaste nada'); return; }
          guardando(B.guardarJug(f, jid, cambios), 'Guardado');
        }
      }])
    });
  }
  // Borra el wellness o el RPE de un jugador en el día (pide escribir ELIMINAR): queda como si no hubiese respondido.
  function borrar(jid) {
    const u = ui(), f = u.fecha, d = B.datos[f] || { ju: {} }, r = d.ju[jid] || {};
    const tieneW = C.score(r).n > 0 || typeof r.tqr === 'number' || !!r.obs, tieneR = typeof r.rpe === 'number' || typeof r.min === 'number';
    const ops = [].concat(tieneW ? [['w', 'Wellness' + (r.w && r.w.hh ? ' de las ' + r.w.hh : '')]] : [], tieneR ? [['r', 'RPE' + (r.r && r.r.hh ? ' de las ' + r.r.hh : '')]] : []);
    if (!ops.length) { K.aviso('Este jugador no tiene registros ese día'); return; }
    K.modal({
      titulo: 'Borrar un registro · ' + C.nombreJ(jid),
      cuerpo: `<p class="sub">${e(C.fmtLargo(f))}. Se borra lo que respondió el jugador y lo que corregiste a mano de ese registro. Queda como si no hubiese respondido, y podrá responder de nuevo. No se puede deshacer.</p>
        <label class="campo"><span>¿Qué registro?</span><select name="t">${K.opts(ops, ops[0][0])}</select></label>
        <label class="campo"><span>Para confirmar, escribe ELIMINAR</span><input type="text" name="conf" autocomplete="off" autocapitalize="characters"></label>`,
      botones: [{ txt: 'Cancelar', cls: 'sec' }, {
        txt: 'Borrar registro', cls: 'peligro', fn: (m, hoja) => {
          const x = K.datos(hoja);
          if (K.norm(x.conf) !== 'eliminar') { K.aviso('Escribe ELIMINAR para confirmar', true); return false; }
          const t = x.t === 'r' ? 'r' : 'w', meta = t === 'w' ? r.w : r.r;
          guardando(B.borrarRegistro(f, jid, t, meta && meta.id), 'Registro borrado');
        }
      }]
    });
  }

  /* ---------- Importar historial ---------- */
  function importarModal(texto) {
    let plan; try { plan = JSON.parse(texto); } catch (x) { K.aviso('El archivo no es válido', true); return; }
    if (!plan || plan.tipo !== 'bn-import' || !Array.isArray(plan.dias)) { K.aviso('Este archivo no es un historial de Bienestar', true); return; }
    const claves = Array.from(new Set([].concat(...plan.dias.map((d) => Object.keys(d.ju || {}))))).sort();
    const mapa = Object.assign({}, plan.mapa || {});
    const todos = C.todosJ().slice().sort((a, b) => C.nombreBase(a).localeCompare(C.nombreBase(b), 'es'));
    const dudosos = claves.filter((k) => !mapa[k] || !K.jugadorGlobal(mapa[k]));
    const regs = plan.dias.reduce((a, d) => a + Object.keys(d.ju || {}).length, 0);
    K.modal({
      titulo: 'Importar historial',
      cuerpo: `<p class="sub">${plan.dias.length} días · ${regs} registros · ${claves.length} jugadores.${dudosos.length ? ` Hay <b>${dudosos.length}</b> que no pude reconocer: elige quién es (o déjalo en «omitir»).` : ' Todos los nombres se reconocieron.'}</p>
        ${dudosos.map((k, i) => `<label class="campo"><span>${e(k.replace('|', ' · '))}</span><select name="m${i}"><option value="">— omitir —</option>${todos.map((j) => `<option value="${e(j.id)}">${e(C.nombreBase(j))} · ${e(j.categoria || '')}</option>`).join('')}</select></label>`).join('')}
        <div class="bn-prog" data-bn-prog></div>`,
      botones: [{ txt: 'Cancelar', cls: 'sec' }, {
        txt: 'Importar', cerrar: false, fn: async (m, hoja) => {
          const x = K.datos(hoja); dudosos.forEach((k, i) => { if (x['m' + i]) mapa[k] = x['m' + i]; });
          const prog = hoja.querySelector('[data-bn-prog]');
          try {
            const r = await B.importar(plan, mapa, (a, b) => { prog.textContent = `Importando ${a} de ${b}…`; });
            prog.textContent = `Listo: ${r.registros} registros importados${r.saltados ? ` (${r.saltados} omitidos)` : ''}.`; K.aviso('Historial importado');
          } catch (err) { prog.textContent = 'No se pudo importar: ' + (err && err.message === 'solo-admin' ? 'solo el administrador puede.' : 'revisa tu conexión y vuelve a intentar.'); }
        }
      }]
    });
  }

  K.PANTALLA_BIENESTAR_LISTA = true;
})();

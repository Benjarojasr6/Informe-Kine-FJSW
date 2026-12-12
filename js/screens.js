/* Pantallas: Informe, Registrar, Jugadores, Partidos y Ajustes. */
(function () {
  const K = window.K;
  const e = K.esc;
  K.ui = { pantalla: 'informe', jugadorId: null, cat: null };
  K.acciones = {};
  const guardar = (msg) => { K.guardar(); if (msg) K.aviso(msg); K.render(); };
  const quitar = (arr, id) => { const i = arr.findIndex((x) => x.id === id); if (i >= 0) arr.splice(i, 1); };
  const mover = (arr, id, d) => {
    const i = arr.findIndex((x) => x.id === id), j = i + d;
    if (i < 0 || j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  };
  /* Una fecha se acepta vacía o con año completo; así no se interrumpe mientras se escribe (ej. 2 → 0002 → … → 2026). */
  const fechaOk = (v) => v === '' || (/^\d{4}-\d{2}-\d{2}$/.test(v) && Number(v.slice(0, 4)) >= 1990);
  const periodo = () => K.resolverPeriodo(K.state.periodo);
  const iniciales = (n) => (n || '?').split(/\s+/).slice(0, 2).map((s) => s[0]).join('').toUpperCase();
  const avatar = (j, c) => `<span class="avatar ${c || ''}">${j.foto ? (c === 'grande' ? `<img src="${e(j.foto)}" alt="">` : K.imgMini(j)) : e(iniciales(j.nombre))}</span>`;

  /* ======================= INFORME ======================= */
  function pInforme() {
    const inf0 = K.inf(), per = periodo(), inf = K.informeVista(inf0, per), p = K.state.periodo, anioV = K.anioDePeriodo(per), anioAct = new Date().getFullYear();
    const cont = K.contar(inf, per);
    const vis = inf.indicadores.filter((i) => i.visible !== false);
    const sinFecha = inf.partidos.filter((x) => !x.fecha).length;
    const dias = K.state.ultimoRespaldo ? Math.floor((Date.now() - new Date(K.state.ultimoRespaldo + 'T12:00:00')) / 864e5) : null;
    const ed = K.puedeEditar();
    const avisoResp = K.rol === 'local' && (K.state.cambios >= 15 && (dias === null || dias > 7)) || (dias !== null && dias > 30)
      ? `<div class="aviso">Tus datos solo viven en este dispositivo. Haz un respaldo en <b>Ajustes → Datos</b>${dias === null ? ' (aún no has hecho ninguno)' : ` (el último fue hace ${dias} días)`}.</div>` : '';
    // Informes grandes (muchos jugadores): la vista previa se arma después de pintar la pantalla, por tramos, con un aviso “Armando informe…”.
    // El resultado es exactamente el mismo HTML; solo cambia cuándo se arma. Con pocos jugadores sigue siendo inmediato.
    const diferir = (inf.jugadores || []).length > K.UMBRAL_DIFERIR && !K._sinDiferir;
    const paginas = diferir ? null : K.paginas(inf, per);
    if (diferir) K._armar = { inf, per }; else K._armar = null;
    return `
      <div class="titulo-vista"><h1>Informe</h1><div class="fila gap wrap">${ed ? `<button class="btn sec" data-acc="abrirBitacora">${K.uiIco('registrar', 20)} Registro clínico completo</button>` : ''}<button class="btn" data-acc="imprimir">${K.uiIco('pdf', 20)} Descargar PDF</button></div></div>
      ${avisoResp}
      <div class="vista-banner"><span>Estás viendo</span><b>${e(K.vistaTexto())}</b></div>
      ${anioV !== anioAct ? `<div class="aviso" data-aviso-anio>Estás viendo el ${anioV}. <a href="#" data-acc="anioActual">Volver al ${anioAct}</a></div>` : ''}
      <div class="card">
        <div class="fila wrap gap">
          ${ed ? K.selectorAlcance() : ''}
          <select data-acc-change="tipoPeriodo" aria-label="Período del informe" style="width:auto;min-width:150px">${K.opts(K.TIPOS_PERIODO, p.tipo)}</select>
          <input type="number" inputmode="numeric" style="width:92px" value="${e(p.anio)}" data-acc-change="anio" aria-label="Año">
          ${p.tipo === 'libre' ? `<input type="date" style="width:auto" value="${e(p.desde || '')}" data-acc-change="desde"><span class="suave">a</span><input type="date" style="width:auto" value="${e(p.hasta || '')}" data-acc-change="hasta">` : ''}
        </div>
        ${inf._unico ? '<p class="suave" style="margin:8px 0 0">Informe único: solo jugadores con la categoría asignada. Los ajustes manuales no se incluyen.</p>' : ''}
        <p class="suave" style="margin:8px 0 0">${e(per.completo)} · ${K.fechaCorta(per.desde)} al ${K.fechaCorta(per.hasta)}</p>
      </div>
      ${ed ? (() => { const pc = K.plantelPorCat(), gi = K.grupoDeInforme(inf), cs = ['Sub 15', 'Sub 16', 'Sub 18', 'Sub 20'].filter((c) => pc[c] && (inf._todas || !gi || gi.cats.includes(Number(c.slice(4))))); if (!cs.length) return ''; return `<div class="card"><h2>Jugadores de plantel</h2>
        <p class="suave" style="margin:0 0 6px">Algunos jugadores de plantel profesional juegan casi siempre en fútbol joven. Elige, por categoría, si salen en este informe. También puedes decidirlo jugador por jugador en su ficha (Datos y foto).</p>
        ${cs.map((c) => `<label class="check"><input type="checkbox" data-acc-change="incluirPlantelCat" data-c="${c}" ${K.enInf({ contrato: true, categoria: c }) ? 'checked' : ''}><span><b>${c}: incluir a los jugadores de plantel en el informe</b> <small class="suave">(${pc[c]} ${pc[c] === 1 ? 'jugador de plantel' : 'jugadores de plantel'})</small></span></label>`).join('')}</div>`; })() : ''}
      ${ed ? K.panelBloques(inf, anioV) : ''}
      ${ed ? `<div class="card"><h2>Textos del informe ${anioV}${inf._todas ? ' general (Sub 15 a 20)' : (K.catTexto() ? ' · ' + K.catTextoNombre().replace(/^./, (x) => x.toUpperCase()) : '')}</h2>
        <p class="sub">Aparecen en la última página del informe (Conclusiones y objetivos). Si el texto es largo, la letra se achica sola para que quepa (≈ 25 líneas por cuadro).${inf._todas ? ' Este texto es solo del informe general.' : (K.catTexto() ? ' Este texto es solo del ' + (K.catTexto() === 'comb' ? K.catTextoNombre() : 'informe de la ' + K.catTextoNombre()) + ': el combinado y cada categoría tienen su propio texto.' : '')}</p>
        <label class="campo"><span>Conclusiones del área kinésica</span><textarea ${inf._todas ? 'data-inf-g="conclusionesTodas"' : 'data-inf-t="conclusiones"'} rows="4">${e(inf.conclusiones || '')}</textarea><small class="cap-aviso" ${K.textoCabe(inf.conclusiones) ? 'hidden' : ''} style="color:#b3261e;margin-top:4px">Este texto es demasiado largo: en el informe se cortará al final. Acórtalo un poco.</small></label>
        <label class="campo"><span>Objetivos y proyecciones para el próximo año</span><textarea ${inf._todas ? 'data-inf-g="objetivosTodas"' : 'data-inf-t="objetivos"'} rows="4">${e(inf.objetivos || '')}</textarea><small class="cap-aviso" ${K.textoCabe(inf.objetivos) ? 'hidden' : ''} style="color:#b3261e;margin-top:4px">Este texto es demasiado largo: en el informe se cortará al final. Acórtalo un poco.</small></label></div>` : ''}
      ${ed ? `<div class="card"><h2>Firma del informe</h2><label class="campo"><span>Quién firma y elabora el informe</span><input type="text" ${inf._todas ? 'data-inf-g="firmanteTodas"' : 'data-inf="firmante"'} value="${e(inf.firmante || '')}" placeholder="${e(K.autorDefecto(inf))}" maxlength="120" autocomplete="off"></label>
        ${inf._todas ? `<label class="campo"><span>Texto al pie de cada página (informe general)</span><input type="text" data-inf-g="pieTodas" value="${e(inf.pie || '')}" placeholder="${e(K.pieDefecto(inf))}" maxlength="160" autocomplete="off"></label>` : ''}
        <p class="suave" style="margin:0">Se escribe tal cual y aparece en la portada («Elaborado por»), sobre la línea de firma de la última página y en el pie de cada página. Para dos personas escribe los dos nombres, por ejemplo <i>Josefa Robert V. y Benjamín Rojas R.</i>. Si lo dejas vacío se usa${K.autorDefecto(inf) ? ': <b>' + e(K.autorDefecto(inf)) + '</b>' : ' ningún nombre'}.${inf._todas ? ' Esto vale solo para el informe general Sub 15 a 20.' : ''}</p></div>` : ''}
      <div class="card"><h2>Descargar PDF</h2><p class="sub">Elige cuál informe quieres descargar. No importa lo que estés viendo arriba.</p>
        <div class="pdf-opc">${(() => { const g = K.grupoDe(K.ui.cat); if (!g) return ''; const b = (alc, t, s) => `<button class="btn sec" data-acc="pdfAlcance" data-alc="${alc}">${K.uiIco('pdf', 18)} <span>${e(t)}<small>${e(s)}</small></span></button>`; return [].concat(...g.cats.map((c) => [b(String(c), 'Informe único Sub ' + c, 'CON FICHAS · solo la Sub ' + c + ' + la ficha de cada jugador'), b(c + 'Res', 'Informe único Sub ' + c, 'RESUMEN · solo la Sub ' + c + ', sin fichas individuales')])).join('') + b('comb', 'Informe combinado ' + g.nombre, 'CON FICHAS · las dos categorías juntas + la ficha de cada jugador') + b('combRes', 'Informe combinado ' + g.nombre, 'RESUMEN · las dos categorías juntas, sin fichas individuales') + b('todas', 'Informe general Sub 15 a 20 · con fichas', 'Resumen de todas las categorías + la ficha de cada jugador (muchas páginas)') + b('todasRes', 'Informe general Sub 15 a 20 · resumen', 'Solo los datos de todas las categorías, sin fichas individuales') + (K.torneos && K.torneos.menuPdfHTML ? K.torneos.menuPdfHTML(K.inf()) : ''); })()}</div>
        <h3 style="margin:14px 0 4px">Solo fichas individuales</h3><p class="sub" style="margin:0 0 8px">Un PDF por categoría con únicamente las fichas de sus jugadores. La numeración de páginas parte en 1 con el primer jugador.</p>
        <div class="pdf-opc">${K.GRUPOS.map((g) => g.cats).reduce((x, y) => x.concat(y), []).map((c) => `<button class="btn sec" data-acc="pdfFichas" data-fcat="${c}">${K.uiIco('pdf', 18)} <span>Fichas Sub ${c}<small>Solo las fichas de la Sub ${c}</small></span></button>`).join('')}</div>
        <p class="suave" style="margin:8px 0 0">El informe de partidos (por jornada, por categoría o general) se descarga en la pestaña <b>Partidos</b>.</p></div>
      ${ed && K.pFoco ? `<div class="card"><div class="fila sb gap"><h2 style="margin:0">Jugadores Foco</h2>${K.focoSelAnio()}</div><p class="sub" style="margin-top:6px">PDF anual en formato horizontal: portada, lectura del año, fichas de los jugadores con más lesiones y de los de molestias musculares recurrentes. Tú eliges los jugadores; la app solo sugiere.</p>
        <div class="fila gap wrap"><button class="btn sec" data-acc="abrirFoco">${K.uiIco('pdf', 18)} Abrir Jugadores foco</button><button class="btn" data-acc="focoPdf">${K.uiIco('pdf', 18)} Descargar PDF</button></div></div>` : ''}
      ${ed && sinFecha ? `<div class="aviso">${sinFecha} partido(s) no tienen fecha: solo se cuentan en el año ${e(K.anioTexto(inf0))}. Asígnales fecha en <b>Partidos</b> para que semestres, trimestres y otros años se calculen bien.</div>` : ''}
      <div class="card">
        <div class="fila sb"><h2 style="margin:0">Totales del período</h2>${inf._unico || !ed ? '' : `<button class="btn sec chico" data-acc="ajusteManual">${K.uiIco('mas', 16)} Ajuste manual</button>`}</div>
        <p class="sub">${ed ? 'Se calculan solos desde tus registros. Toca un número para ver el detalle o sumarle un ajuste manual.' : 'Totales calculados desde los registros del área kinésica.'}</p>
        <div class="kpis">${vis.map((i) => { const v = K.valorIndicador(inf, per, i, cont); return `<div class="kpi"${ed ? ` data-acc="kpi" data-id="${i.id}"` : ''}><span class="mini-ico">${K.ico(i.icono)}</span><div><b>${v.total}</b><span>${e(i.nombre.replace(/^Total de /, ''))}</span>${v.manual ? `<small>incluye ${v.manual > 0 ? '+' : ''}${v.manual} manual</small>` : ''}</div></div>`; }).join('')}</div>
      </div>
      <h2 style="font-family:Caladea,serif;font-size:19px;color:var(--verde-2);margin:16px 2px 8px">Vista previa del informe <span class="suave" style="font-family:Inter;font-weight:400" data-vp-n>${paginas ? `(${paginas.length} páginas, tamaño carta)` : '(tamaño carta)'}</span></h2>
      ${diferir ? '<div class="vp-armando" data-armando role="status" aria-live="polite"><span class="pdf-rueda" aria-hidden="true"></span><span><b>Armando informe…</b> <span data-armando-n>preparando las páginas</span></span></div>' : ''}
      <div class="vista-wrap"><div class="vista-paginas${paginas && paginas.length > 40 ? ' vp-muchas' : ''}"${diferir ? ' data-armando-pag' : ''}>${diferir ? '<section class="vp-esqueleto" aria-hidden="true"></section>' : paginas.join('')}</div></div>`;
  }
  K.UMBRAL_DIFERIR = 24;
  let armadoId = 0, listoRes = null;
  K._listo = null;
  K.informeListo = () => K._listo || Promise.resolve(true); // las pruebas esperan a que termine de armarse la vista previa
  K.armarInforme = function (a) {
    const id = ++armadoId, wrap = document.querySelector('.vista-paginas[data-armando-pag]');
    if (listoRes) { listoRes(false); listoRes = null; }
    if (!wrap) { K._listo = null; return; }
    K._listo = new Promise((ok) => { listoRes = ok; });
    const vivo = () => id === armadoId && wrap.isConnected;
    const fin = (ok) => { if (id === armadoId && listoRes) { listoRes(ok); listoRes = null; } };
    setTimeout(() => { // primero se pinta el aviso; luego se arman las páginas
      if (!vivo()) return fin(false);
      const pag = K.paginas(a.inf, a.per), n = pag.length, ind = document.querySelector('[data-armando]'), txt = ind && ind.querySelector('[data-armando-n]');
      let i = 0;
      const paso = () => {
        if (!vivo()) return fin(false);
        if (i === 0) { wrap.innerHTML = ''; if (n > 40) wrap.classList.add('vp-muchas'); }
        const t0 = performance.now();
        do { wrap.insertAdjacentHTML('beforeend', pag[i++]); } while (i < n && performance.now() - t0 < 10);
        if (txt) txt.textContent = `${i} de ${n} páginas`;
        if (i < n) { setTimeout(paso, 0); return; }
        wrap.removeAttribute('data-armando-pag'); if (ind) ind.remove();
        const c = document.querySelector('[data-vp-n]'); if (c) c.textContent = `(${n} páginas, tamaño carta)`;
        fin(true);
      };
      if (n) paso(); else { wrap.innerHTML = ''; if (ind) ind.remove(); fin(true); }
    }, 30);
  };
  Object.assign(K.acciones, {
    imprimir() { K.imprimir(); },
    pdfAlcance(el) { K.imprimir(el.dataset.alc); },
    pdfFichas(el) { K.imprimirFichas(el.dataset.fcat); },
    opcInf(el) { const host = K.ui.cat && (K.ui.alcance === 'todas' || K.ui.alcance === 'todasRes') ? K.informeGrupo(K.GRUPOS[0]) : K.inf(); K.textosAnio(host, K.anioVista(), true)[el.dataset.opc] = !!el.checked; K.guardar(); K.render(); },
    atenPartidos(el) { const host = K.ui.cat && (K.ui.alcance === 'todas' || K.ui.alcance === 'todasRes') ? K.informeGrupo(K.GRUPOS[0]) : K.inf(); K.textosAnio(host, K.anioVista(), true).atencionesPartidos = !!el.checked; K.guardar(); K.render(); },
    ajusteManual() { K.formManual({}); },
    kpi(el) { if (K.puedeEditar()) kpiDetalle(el.dataset.id); }
  });
  function kpiDetalle(id) {
    const per = periodo(), inf = K.informeVista(K.inf(), per);
    const ind = inf.indicadores.find((i) => i.id === id); if (!ind) return;
    const v = K.valorIndicador(inf, per, ind);
    const man = inf.manuales.filter((m) => m.indId === id && K.enPeriodo(m.fecha, per)).sort((a, b) => b.fecha.localeCompare(a.fecha));
    K.modal({
      titulo: ind.nombre,
      cuerpo: `<div class="fila gap" style="margin-bottom:10px"><span class="mini-ico" style="width:46px;height:46px">${K.ico(ind.icono)}</span><div><b style="font-size:28px">${v.total}</b><div class="suave">${e(per.completo)}</div></div></div>
        <div class="card" style="box-shadow:none;border:1px solid var(--linea)"><div class="fila sb"><span>Calculado desde registros</span><b>${v.calc}</b></div>
        <div class="fila sb" style="margin-top:6px"><span>Ajustes manuales</span><b>${v.manual > 0 ? '+' : ''}${v.manual}</b></div></div>
        ${man.length ? `<div class="lista">${man.map((m) => `<div class="item" data-manual="${m.id}"><div class="txt"><b>${m.cantidad > 0 ? '+' : ''}${m.cantidad} · ${K.fechaCorta(m.fecha)}</b><span>${e(m.nota || 'Sin nota')}</span></div>${K.uiIco('editar', 18)}</div>`).join('')}</div>` : ''}
        ${K.totalEstadHTML ? K.totalEstadHTML(inf, per, ind) : ''}`,
      botones: [{ txt: 'Cerrar', cls: 'sec' }, { txt: 'Agregar ajuste', fn: () => { K.formManual({ indId: id }); } }],
      alMontar: (m, hoja) => hoja.addEventListener('click', (ev) => {
        const it = ev.target.closest('[data-manual]'); if (!it) return;
        const rec = inf.manuales.find((x) => x.id === it.dataset.manual); m.cerrar(); K.formManual({ rec });
      })
    });
  }
  Object.assign(K.acciones, {
    informe(el) { K.state.activo = el.value; K.guardar(); K.render(); },
    alcance(el) { K.ui.alcance = el.value; K.render(); },
    pack(el) { K.state.packIconos = el.value; K.guardar(); K.render(); },
    tipoPeriodo(el) { K.state.periodo.tipo = el.value; K.guardar(); K.render(); },
    anio(el) { K.state.periodo.anio = Number(el.value) || new Date().getFullYear(); K.state.periodo.fijado = true; K.guardar(); K.render(); },
    anioActual(el, ev) { if (ev) ev.preventDefault(); K.state.periodo.anio = new Date().getFullYear(); delete K.state.periodo.fijado; K.guardar(); K.render(); },
    desde(el) { if (!fechaOk(el.value)) return; K.state.periodo.desde = el.value; K.guardar(); K.render(); },
    hasta(el) { if (!fechaOk(el.value)) return; K.state.periodo.hasta = el.value; K.guardar(); K.render(); }
  });

  /* ======================= REGISTRAR ======================= */
  const TIPOS_REG = [['', 'Todos los tipos'], ['atencion', 'Atenciones'], ['lesion', 'Lesiones'], ['molestia', 'Molestias'], ['control', 'Controles médicos'], ['examen', 'Exámenes'], ['procedimiento', 'Procedimientos'], ['medicamento', 'Medicamentos'], ['cirugia', 'Cirugías']];
  function pRegistrar() {
    const inf = K.inf();
    const f = (K.ui.regF = K.ui.regF || { tipo: '', jugador: '', q: '' });
    let regs = K.registros(inf);
    const filtrando = !!(f.tipo || f.jugador || f.q);
    if (f.tipo) regs = regs.filter((r) => r.k === f.tipo);
    if (f.jugador) regs = regs.filter((r) => r.jid === f.jugador);
    const tk = K.norm(f.q || '').split(' ').filter(Boolean); // sin tildes ni mayúsculas, todas las palabras
    if (tk.length) regs = regs.filter((r) => { const h = K.norm([r.t, r.j, r.d, K.fechaCorta(r.fecha)].join(' ')); return tk.every((t) => h.includes(t)); });
    K._regs = regs;
    const js = K.jugadoresCat(inf).slice().sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    return `
      <div class="titulo-vista"><h1>Registrar</h1></div>
      ${!K.vivos(inf).length ? `<div class="aviso">Aún no hay jugadores en este informe. Agrégalos en la pestaña <b>Jugadores</b> y vuelve aquí.</div>` : ''}
      <div class="tiles tiles-reg">
        <button class="tile prin" data-acc="nuevaAtencion"><span class="mini-ico">${K.ico('svg:atenciones')}</span>Registrar atención</button>
        <button class="tile" data-acc="hoyRepetir"><span class="mini-ico">${K.uiIco('copiar', 32)}</span>Repetir última atención</button>
        <button class="tile" data-acc="nuevaMolestia"><span class="mini-ico">${K.ico('svg:molestia')}</span>Registrar molestia</button>
        <button class="tile" data-acc="nuevoCaso"><span class="mini-ico">${K.ico('svg:lesion')}</span>Registrar lesión</button>
        <button class="tile" data-acc="nuevoControl"><span class="mini-ico">${K.ico('svg:control')}</span>Control</button>
        <button class="tile" data-acc="nuevoExamen"><span class="mini-ico">${K.ico('svg:examen')}</span>Examen</button>
        <button class="tile" data-acc="nuevoProcedimiento"><span class="mini-ico">${K.ico('svg:jeringa')}</span>Procedimiento</button>
        <button class="tile" data-acc="nuevaCirugia"><span class="mini-ico">${K.ico('svg:cirugia')}</span>Cirugía</button>
      </div>
      <div class="card"><div class="fila sb"><h2 style="margin:0">Últimos registros</h2><button class="btn sec chico" data-acc="abrirBitacora">Ver registro clínico completo</button></div>
        <div class="filtros-reg">
          <select data-acc-change="regFiltro" data-k="tipo" aria-label="Filtrar por tipo">${K.opts(TIPOS_REG, f.tipo)}</select>
          ${K.selJugador('regJugador', { lista: K.itemsSelJ(js), sel: f.jugador, vacio: 'Todos los jugadores', attrs: 'data-acc-change="regFiltro" data-k="jugador"', etiqueta: 'Filtrar por jugador', reciente: false })}
          <input type="search" value="${e(f.q || '')}" placeholder="Buscar (ej. RNM, ibuprofeno, rodilla…)" data-acc-input="regTexto" aria-label="Buscar en los registros">
        </div>
        ${filtrando ? `<p class="suave" style="margin:6px 2px" data-reg-n>${regs.length} registro${regs.length === 1 ? '' : 's'} · <a href="#" data-acc="regLimpiar">Quitar filtros</a></p>` : ''}
        <div id="reg-lista">${K.listaRegistros(regs, filtrando ? 300 : 30)}</div></div>`;
  }
  Object.assign(K.acciones, {
    nuevaAtencion() { K.formAtencion({ abrirSel: true }); }, nuevoCaso() { K.formCaso({ tipo: 'lesion' }); }, nuevaMolestia() { K.formCaso({ tipo: 'molestia' }); },
    nuevoControl() { K.formEvento('control'); }, nuevoExamen() { K.formEvento('examen'); },
    nuevoMedicamento() { K.formEvento('medicamento'); }, nuevoProcedimiento() { K.formEvento('procedimiento'); }, nuevaCirugia() { K.formEvento('cirugia'); },
    regFiltro(el) { K.ui.regF[el.dataset.k] = el.value; K.render(); },
    regTexto(el) {
      K.ui.regF.q = el.value; clearTimeout(K._regT);
      K._regT = setTimeout(() => { const pos = el.selectionStart; K.render(); const n = document.querySelector('[data-acc-input=regTexto]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) { /* nada */ } } }, 250);
    },
    regLimpiar(el, ev) { if (ev) ev.preventDefault(); K.ui.regF = { tipo: '', jugador: '', q: '' }; K.render(); },
    reg(el) { const r = K._regs[Number(el.dataset.reg)]; r && r.abrir(); }
  });

  /* ======================= JUGADORES ======================= */
  const POSICIONES = ['Portero', 'Defensa', 'Volante', 'Delantero'];
  K.etiquetasJugador = (j) => (j.contrato ? '<i class="chip g-leve etq">Plantel</i>' : '') + (j.catMenor ? `<i class="chip etq" title="Jugador de categoría menor (Sub ${j.catMenor})">S${j.catMenor}</i>` : '');
  // Solo ofrece las categorías de este informe (cambiar a una de la otra pareja dejaría al jugador fuera de vista).
  const selCat = (name, val, todas) => { const gi = todas ? null : K.grupoDeInforme(K.inf()); const l = (gi ? [gi] : K.GRUPOS).reduce((a, g) => a.concat(g.cats.map((c) => 'Sub ' + c)), []); if (val && !l.includes(val)) l.push(val); return `<select name="${name}"><option value="">— elegir —</option>${l.map((c) => `<option${c === val ? ' selected' : ''}>${e(c)}</option>`).join('')}</select>`; };
  const selPos = (val) => { const l = POSICIONES.slice(); if (val && !l.includes(val)) l.push(val); return `<select name="posicion"><option value="">— elegir —</option>${l.map((c) => `<option${c === val ? ' selected' : ''}>${e(c)}</option>`).join('')}</select>`; };
  const selAnio = (val) => { const y = new Date().getFullYear(), l = []; for (let a = y - 11; a >= y - 22; a--) l.push(String(a)); if (val && !l.includes(String(val))) l.push(String(val)); return `<select name="nacimiento"><option value="">— elegir —</option>${l.map((c) => `<option${c === String(val) ? ' selected' : ''}>${e(c)}</option>`).join('')}</select>`; };
  // “Pertenece a: Sub 16 · También juega en: Sub 20” (categoría base y categorías extra, siempre con los mismos nombres)
  K.pertenenciaHTML = (j) => {
    const tb = (j.tambien || []).filter((x) => x && String(x) !== j.categoria).map(String);
    return j.categoria || tb.length ? `<div class="pertenece" data-pertenece>${j.categoria ? `Pertenece a: <b>${e(j.categoria)}</b>` : ''}${tb.length ? `${j.categoria ? ' · ' : ''}También juega en: <b>${e(tb.join(', '))}</b>` : ''}</div>` : '';
  };
  K.formJugador = function (rec, opt) {
    opt = opt || {};
    const inf = K.inf();
    let foto = rec ? rec.foto || '' : '';
    const catSug = (inf.categorias.match(/\d+/g) || []).map((n) => 'Sub ' + n);
    const catDef = rec ? rec.categoria || '' : K.categoriaNueva(inf);
    let esMenor = !!opt.menor || !!(rec && rec.catMenor);
    const viejo = !!rec && K.sinApellidos(rec), nombresVal = rec ? (rec.nombres && !viejo ? rec.nombres : rec.nombre) : '';
    K.modal({
      titulo: rec ? 'Datos del jugador' : opt.menor ? 'Nuevo jugador de categoría menor' : 'Nuevo jugador',
      cuerpo: `
        <div class="fila gap" style="margin-bottom:12px"><span class="avatar" style="width:64px;height:64px" data-prev>${foto ? `<img src="${foto}" alt="">` : e(iniciales(rec ? rec.nombre : '+'))}</span>
          <div><label class="btn sec chico" style="cursor:pointer">${K.uiIco('camara', 16)} Subir foto<input type="file" accept="image/*" hidden data-foto></label>
          <button type="button" class="btn sec chico${foto ? '' : ' oculto'}" data-editfoto>Editar foto</button> <button type="button" class="btn ghost chico${foto ? '' : ' oculto'}" data-sinfoto>Quitar</button><div class="suave">${K.rol === 'admin' ? 'Se guarda en la nube y la ve el otro kinesiólogo.' : 'Se guarda solo en este dispositivo.'}</div></div></div>
        ${viejo ? '<div class="aviso">Este jugador se guardó con el nombre en un solo campo. Completa sus <b>apellidos</b> cuando puedas (por ahora no es obligatorio).</div>' : ''}
        <label class="campo"><span>Nombres</span><input type="text" name="nombres" value="${e(nombresVal)}" autocomplete="off" placeholder="Ej. Juan Carlos"></label>
        <div class="grid2">
          <label class="campo"><span>Primer apellido</span><input type="text" name="apellido1" value="${e(rec ? rec.apellido1 || '' : '')}" autocomplete="off"></label>
          <label class="campo"><span>Segundo apellido</span><input type="text" name="apellido2" value="${e(rec ? rec.apellido2 || '' : '')}" autocomplete="off"></label>
        </div>
        <div class="cat-bloque cat-base${esMenor ? '' : ' oculto'}" data-menor>
          <label class="campo"><span>Categoría a la que pertenece</span><select name="catMenor">${[13, 14].map((n) => `<option value="${n}"${Number(rec && rec.catMenor ? rec.catMenor : 14) === n ? ' selected' : ''}>Sub ${n}</option>`).join('')}</select></label>
          <p class="ayuda-cat">Es su categoría de origen. Lleva la etiqueta <b>S13</b> / <b>S14</b>. No cambia sola al cambiar de temporada: tú decides cuándo promoverlo o si se queda en las categorías más jóvenes.</p>
        </div>
        <div class="cat-bloque cat-base">
          <label class="campo"><span data-cat-rot>${esMenor ? 'En qué categoría juega' : 'Categoría a la que pertenece'}</span>${selCat('categoria', catDef, !rec || esMenor)}</label>
          <p class="ayuda-cat${esMenor ? ' oculto' : ''}" data-ayuda-norm>Es su categoría base: ahí aparece en las listas, en los informes y tiene su ficha. Solo puede tener una. <i>Ejemplo: un Sub 16 que juega algunos partidos en la Sub 20 pertenece a la Sub 16.</i></p>
          ${rec && rec.categoria ? `<p class="ayuda-cat${esMenor ? ' oculto' : ''}" data-ayuda-norm>Para cambiarla desde una fecha (o pasarlo al otro informe) usa <b>Cambiar de categoría</b> en su ficha.</p>` : ''}
          <p class="ayuda-cat${esMenor ? '' : ' oculto'}" data-ayuda-menor>La categoría donde entrena o juega ahora: ahí aparece en sus listas y en los informes. Puedes cambiarla cuando suba por necesidades del equipo (lesiones, selecciones, etc.).</p>
          <button type="button" class="btn ghost chico${esMenor ? ' oculto' : ''}" data-menor-on style="margin-top:2px">＋ Agregar un jugador de Sub 13 o Sub 14</button>
          <button type="button" class="btn ghost chico${esMenor ? '' : ' oculto'}" data-menor-off style="margin-top:2px">Quitar: no es de categoría menor</button>
        </div>
        <label class="campo"><span>Año de nacimiento</span>${selAnio(rec ? rec.nacimiento || '' : '')}</label>
        <div class="campo${esMenor ? ' oculto' : ''}" data-excep><label class="check" style="padding:2px 0"><input type="checkbox" name="excepcion" ${rec && rec.excepcion ? 'checked' : ''}><span>Jugador excepción <small class="suave">(es mayor que la categoría en que juega, por su año de nacimiento)</small></span></label>
          <div class="${rec && rec.excepcion ? '' : 'oculto'}" data-excep-nota><label class="campo" style="margin:6px 0 0"><span>Nota (opcional)</span><input type="text" name="excepcionNota" maxlength="40" placeholder="Ej. un año mayor" value="${e(rec ? rec.excepcionNota || '' : '')}" autocomplete="off"></label></div></div>
        <label class="campo"><span>Fecha de ingreso al equipo</span><input type="date" name="ingreso" value="${e(rec && /^\d{4}-\d{2}-\d{2}$/.test(rec.ingreso || '') ? rec.ingreso : '')}"></label>
        <p class="ayuda-cat" style="margin-top:-6px">${rec ? 'Cámbiala si ingresó antes o después de lo registrado: decide desde cuándo aparece en los informes.' : 'Si la dejas vacía se usa el 01-01 del año del informe.'}</p>
        <div class="grid2">
          <label class="campo"><span>Posición</span>${selPos(rec ? rec.posicion || '' : '')}</label>
          <label class="campo"><span>Pierna dominante</span><select name="pierna"><option value="">— elegir —</option>${K.opts(['Derecha', 'Izquierda', 'Ambas'].map((x) => [x, x]), rec ? rec.pierna || '' : '')}</select></label>
        </div>
        <div class="cat-bloque cat-extra" data-cats><span class="cat-tit">También juega en <small>(solo para partidos)</small></span>
          <div class="fila gap wrap">${[15, 16, 18, 20].map((c) => `<label class="check cat-chk" data-tb-fila="${c}"><input type="checkbox" name="tb${c}" ${(rec && (rec.tambien || []).includes('Sub ' + c)) ? 'checked' : ''}><span>Sub ${c}</span></label>`).join('')}</div>
          <p class="ayuda-cat">Categorías extra donde puede ser convocado, sin cambiar su ficha ni su categoría. Podrás anotarle minutos y atenciones en los partidos de esas categorías. <i>Ejemplo: un Sub 16 que también juega en la Sub 20.</i></p></div>
        <div class="campo"><span style="display:block;font-size:13px;font-weight:600;color:var(--suave);margin-bottom:4px">Etiqueta (opcional)</span>
          <div class="fila gap wrap"><label class="check" style="padding:0"><input type="checkbox" name="contrato" ${rec && rec.contrato ? 'checked' : ''}><span>Jugador de plantel</span></label></div>
          <p class="suave" style="margin:4px 0 0">Los jugadores de plantel entran al informe de jugadores de plantel (general, de uno o varios partidos) y a los informes de partido.</p></div>
        <label class="check ${rec && rec.contrato ? 'oculto' : ''}" data-inc-normal><input type="checkbox" name="activo" ${!rec || rec.activo !== false ? 'checked' : ''}><span>Incluir su ficha en el informe</span></label>
        <label class="campo ${rec && rec.contrato ? '' : 'oculto'}" data-inc-plantel><span>Jugador de plantel en el informe de fútbol joven</span><select name="plantelInf">${K.opts([['', 'Según la opción de su categoría (pestaña Informe)'], ['si', 'Incluirlo siempre'], ['no', 'No incluirlo nunca']], rec ? rec.plantelInf || '' : '')}</select></label>`,
      botones: [
        { txt: 'Cancelar', cls: 'sec' },
        {
          txt: 'Guardar',
          fn: (m, hoja) => {
            const d = K.datos(hoja), lim = (v) => String(v || '').trim().replace(/\s+/g, ' ');
            const nombres = lim(d.nombres), ap1 = lim(d.apellido1), ap2 = lim(d.apellido2);
            const falta = (n) => { K.aviso(n === 'nombres' ? 'Escribe los nombres' : n === 'apellido1' ? 'Escribe el primer apellido' : 'Escribe el segundo apellido', true); const el = hoja.querySelector(`[name=${n}]`); if (el) el.focus(); return false; };
            if (!nombres) return falta('nombres');
            if (!rec && !ap1) return falta('apellido1');
            if (!rec && !ap2) return falta('apellido2');
            const nombreFull = [nombres, ap1, ap2].filter(Boolean).join(' ');
            const propia = d.categoria.trim();
            const nPropia = Number((propia.match(/\d+/) || [])[0]), gi = K.grupoDeInforme(inf);
            if (rec && nPropia && gi && !gi.cats.includes(nPropia) && K.grupoDe(nPropia) && rec.categoria !== propia) {
              K.aviso(`Sub ${nPropia} es del informe ${K.grupoDe(nPropia).nombre}: usa “Cambiar de categoría” en su ficha. Si solo juega ahí a veces, deja su categoría y marca “Sub ${nPropia}” en “También juega en”.`, true); return false;
            }
            // v1.9.42: un jugador nuevo puede guardarse sin año de nacimiento, posición o pierna, pero pide confirmar 3 veces y queda con la etiqueta «faltan datos»
            if (!rec) {
              const falt = [!d.nacimiento && 'año de nacimiento', !String(d.posicion || '').trim() && 'posición', !d.pierna && 'pierna dominante'].filter(Boolean);
              if (falt.length) {
                hoja._sinDatos = (hoja._sinDatos || 0) + 1;
                if (hoja._sinDatos < 3) { K.aviso(`Faltan: ${falt.join(', ')}. Si igual quieres guardarlo, toca Guardar otra vez (${hoja._sinDatos} de 3)`, true); return false; }
              } else hoja._sinDatos = 0;
            }
            const ingNuevo = String(d.ingreso || '').trim();
            if (ingNuevo && !fechaOk(ingNuevo)) { K.aviso('Revisa el año de la fecha de ingreso', true); return false; }
            if (ingNuevo && rec && /^\d{4}-\d{2}-\d{2}$/.test(rec.salida || '') && ingNuevo > rec.salida) { K.aviso('La fecha de ingreso es posterior a su fecha de salida (' + K.fechaCorta(rec.salida) + ')', true); return false; }
            const tambien = [15, 16, 18, 20].filter((c) => d['tb' + c] && 'Sub ' + c !== propia).map((c) => 'Sub ' + c);
            const dup = K.buscarDuplicado(nombreFull, d.nacimiento, rec && rec.id);
            if (dup && dup.bloquea) { K.mostrarDuplicado(hoja, dup); K.aviso('Ese jugador ya existe', true); return false; }
            const par = K.buscarParecido(nombreFull, d.nacimiento, rec && rec.id);
            if (par && !hoja._parecidoOk) { hoja._parecidoOk = true; K.mostrarParecido(hoja, par); K.aviso('Se parece a otro jugador: revisa', true); return false; }
            const campos = { nombre: nombreFull, categoria: rec && rec.categoria && nPropia && rec.categoria !== propia ? rec.categoria : propia, nacimiento: d.nacimiento, posicion: d.posicion.trim(), pierna: d.pierna, foto, activo: d.contrato ? true : !!d.activo, tambien, contrato: !!d.contrato, plantelInf: d.contrato ? d.plantelInf || '' : '' };
            if (esMenor) { campos.catMenor = Number(d.catMenor) || 14; if (rec) { delete rec.excepcion; delete rec.excepcionNota; } } else if (rec) delete rec.catMenor;
            if (rec) delete rec.excepcionTipo;
            if (esMenor) { /* los de categoría menor no llevan excepción */ } else if (d.excepcion) { campos.excepcion = true; const nt = lim(d.excepcionNota); if (nt) campos.excepcionNota = nt; else if (rec) delete rec.excepcionNota; } else if (rec) { delete rec.excepcion; delete rec.excepcionNota; delete rec.excepcionTipo; }
            if (ingNuevo) campos.ingreso = ingNuevo;
            if (!viejo || ap1 || ap2) Object.assign(campos, { nombres, apellido1: ap1, apellido2: ap2 }); // un jugador antiguo sin apellidos sigue con su nombre en un solo campo
            let nuevoEn = '';
            if (rec) {
              Object.assign(rec, campos);
              if (campos.categoria !== propia && nPropia) K.cambiarCategoria(inf, rec, nPropia, K.hoy()); // el cambio de categoría queda con fecha de hoy: los informes de años anteriores no cambian
            } else {
              const gDest = K.grupoDe(nPropia), destino = gDest ? K.informeGrupo(gDest) : inf; // el jugador nuevo se crea en el informe de su categoría
              const nj = K.nuevoJugador(Object.assign({ ingreso: Math.max(new Date().getFullYear(), K.anioTexto(destino)) + '-01-01' }, campos));
              destino.jugadores.push(nj); if (destino === inf) K.ui.jugadorId = nj.id; else nuevoEn = ` en el informe ${gDest.nombre}`;
            }
            guardar((dup ? 'Jugador guardado (ya hay otro con el mismo nombre y distinto año de nacimiento)' : 'Jugador guardado') + nuevoEn);
          }
        }
      ],
      alMontar: (m, hoja) => {
        const prev = hoja.querySelector('[data-prev]');
        const selC = hoja.querySelector('[name=categoria]');
        // la categoría base no se ofrece como “También juega en”: se oculta su casilla y queda sin marcar
        const marcar = () => [15, 16, 18, 20].forEach((c) => { const cb = hoja.querySelector(`[name=tb${c}]`), propia = selC.value === 'Sub ' + c; if (propia) cb.checked = false; cb.disabled = propia; hoja.querySelector(`[data-tb-fila="${c}"]`).classList.toggle('oculto', propia); });
        selC.addEventListener('change', marcar);
        marcar();
        const cbPl = hoja.querySelector('[name=contrato]');
        if (cbPl) cbPl.addEventListener('change', () => { hoja.querySelector('[data-inc-normal]').classList.toggle('oculto', cbPl.checked); hoja.querySelector('[data-inc-plantel]').classList.toggle('oculto', !cbPl.checked); });
        const cbEx = hoja.querySelector('[name=excepcion]'), nEx = hoja.querySelector('[data-excep-nota]');
        cbEx.addEventListener('change', () => { nEx.classList.toggle('oculto', !cbEx.checked); if (cbEx.checked) nEx.querySelector('input').focus(); });
        // «Agregar un jugador de Sub 13 o Sub 14»: el mismo formulario pasa a pedir la categoría a la que pertenece (13/14) y en cuál juega.
        const ponMenor = (v) => {
          esMenor = v;
          hoja.querySelector('[data-menor]').classList.toggle('oculto', !v);
          hoja.querySelector('[data-cat-rot]').textContent = v ? 'En qué categoría juega' : 'Categoría a la que pertenece';
          hoja.querySelectorAll('[data-ayuda-norm]').forEach((x) => x.classList.toggle('oculto', v));
          hoja.querySelector('[data-ayuda-menor]').classList.toggle('oculto', !v);
          hoja.querySelector('[data-menor-on]').classList.toggle('oculto', v);
          hoja.querySelector('[data-menor-off]').classList.toggle('oculto', !v);
          hoja.querySelector('[data-excep]').classList.toggle('oculto', v);
          if (v) { cbEx.checked = false; nEx.classList.add('oculto'); }
        };
        hoja.querySelector('[data-menor-on]').addEventListener('click', () => ponMenor(true));
        hoja.querySelector('[data-menor-off]').addEventListener('click', () => ponMenor(false));
        hoja.querySelector('[data-foto]').addEventListener('change', async (ev) => {
          const f = ev.target.files[0]; if (!f) return;
          ev.target.value = '';
          try { const url = await K.fotoADataURL(f, 900); K.editarFoto(url, (nueva) => { foto = nueva; ponerFoto(); }); } catch (x) { K.aviso('No se pudo leer la imagen', true); }
        });
        const bEdit = hoja.querySelector('[data-editfoto]');
        function ponerFoto() { prev.innerHTML = foto ? `<img src="${foto}" alt="">` : ''; if (!foto) prev.textContent = iniciales(hoja.querySelector('[name=nombre]').value || '+'); bEdit.classList.toggle('oculto', !foto); const bQ = hoja.querySelector('[data-sinfoto]'); if (bQ) bQ.classList.toggle('oculto', !foto); }
        bEdit.addEventListener('click', () => { if (foto) K.editarFoto(foto, (nueva) => { foto = nueva; ponerFoto(); }); });
        hoja.querySelector('[data-sinfoto]').addEventListener('click', () => { foto = ''; ponerFoto(); });
      }
    });
  };
  /* Pegar la lista de jugadores: una línea por jugador → "Nombres Apellido1 Apellido2; año; posición" (posición opcional).
     Antes de guardar se ve cada línea como Nuevo / Duplicado / Faltan apellidos: no se descarta nada en silencio. */
  K.formLista = function (o) {
    o = o || {};
    const inf = K.inf();
    const analizar = (txt, cat) => {
      const vistos = [], filas = [];
      String(txt || '').split(/\r?\n/).forEach((l) => {
        if (!l.trim()) return;
        const partes = l.split(/\t|;/).map((x) => x.trim());
        let anio = '', pos = '';
        const nom = partes.filter((x) => {
          if (!x) return false;
          if (!anio && /^(19|20)\d\d$/.test(x)) { anio = x; return false; }
          const pp = POSICIONES.find((q) => K.norm(q) === K.norm(x)); if (!pos && pp) { pos = pp; return false; }
          return true;
        }).join(' ').replace(/\s+/g, ' ');
        const f = { linea: l.trim(), nombre: nom, anio, pos, estado: 'nuevo', det: '' };
        const pn = K.partirNombre(nom);
        if (!pn) { f.estado = 'faltan'; f.det = nom ? 'Escribe nombres y los dos apellidos' : 'Sin nombre'; filas.push(f); return; }
        Object.assign(f, pn);
        const dup = K.buscarDuplicado(nom, anio);
        const rep = vistos.find((v) => K.norm(v.nombre) === K.norm(nom) && (!v.anio || !anio || v.anio === anio));
        if (dup && dup.bloquea) { f.estado = 'dup'; f.det = dup.archivado ? 'Ya existe, está en el Archivo (se puede volver a inscribir desde su ficha)' : `Ya existe (${dup.j.categoria || 'sin categoría'})`; }
        else if (rep) { f.estado = 'dup'; f.det = 'Repetido en la lista'; }
        else { vistos.push(f); const par = K.buscarParecido(nom, anio); if (dup) f.det = 'Hay otro con el mismo nombre y distinto año de nacimiento'; else if (par) { f.par = true; f.det = `Se parece a ${par.j.nombre} (guardado sin apellidos): revisa que no sea la misma persona`; } }
        filas.push(f);
      });
      return filas;
    };
    const ETQ = { nuevo: 'Nuevo', dup: 'Duplicado', faltan: 'Faltan apellidos' };
    K.modal({
      titulo: 'Cargar lista de jugadores',
      cuerpo: `<p class="suave" style="margin:0 0 8px">Pega la lista, <b>uno por línea</b>: <i>Nombres Apellido1 Apellido2; año de nacimiento</i> (nombre y los dos apellidos). Opcional: <i>; posición</i>. Puedes copiarla directo desde Excel.</p>
        <label class="campo"><span>Categoría (se aplica a todos)</span>${selCat('cat', o.cat || K.categoriaNueva(inf), true)}</label>
        <label class="campo"><span>Lista</span><textarea name="lista" rows="6" placeholder="Juan Carlos Pérez Soto; 2011&#10;Matías Rojas Díaz; 2010; Volante"></textarea></label>
        <div data-prev class="lista-prev"></div>`,
      botones: [{ txt: 'Cancelar', cls: 'sec' }, { txt: 'Agregar jugadores', fn: (m, hoja) => {
        const d = K.datos(hoja), filas = analizar(d.lista, d.cat);
        const n0 = Number((String(d.cat).match(/\d+/) || [])[0]);
        if (!n0) { K.aviso('Elige la categoría', true); return false; }
        if (filas.some((f) => f.estado === 'faltan')) { K.aviso('Hay líneas sin los dos apellidos: corrígelas arriba', true); return false; }
        const nuevos = filas.filter((f) => f.estado === 'nuevo'), omit = filas.length - nuevos.length;
        if (!nuevos.length) { K.aviso(filas.length ? 'No hay jugadores nuevos: todas las líneas ya existen' : 'Pega la lista primero', true); return false; }
        const gDest = K.grupoDe(n0), destino = gDest ? K.informeGrupo(gDest) : inf;
        const ingreso = o.ingreso || Math.max(new Date().getFullYear(), K.anioTexto(destino)) + '-01-01';
        nuevos.forEach((f) => destino.jugadores.push(K.nuevoJugador({ nombre: f.nombre, nombres: f.nombres, apellido1: f.apellido1, apellido2: f.apellido2, categoria: d.cat.trim(), nacimiento: f.anio, posicion: f.pos, ingreso })));
        guardar(nuevos.length + ' jugador(es) agregados' + (destino !== inf ? ` al informe ${gDest.nombre}` : '') + (omit ? ` · ${omit} ya existían (no se repitieron)` : ''));
      } }],
      alMontar: (m, hoja) => {
        const ta = hoja.querySelector('[name=lista]'), prev = hoja.querySelector('[data-prev]'), btn = hoja.querySelector('footer [data-b="1"]');
        const pintar = () => {
          const filas = analizar(ta.value), n = filas.filter((f) => f.estado === 'nuevo').length, fa = filas.filter((f) => f.estado === 'faltan').length, du = filas.filter((f) => f.estado === 'dup').length;
          btn.textContent = n ? `Agregar ${n} jugador${n === 1 ? '' : 'es'}` : 'Agregar jugadores';
          prev.innerHTML = filas.length ? `<div class="lp-res"><b>${n}</b> nuevo${n === 1 ? '' : 's'}${du ? ` · <b>${du}</b> duplicado${du === 1 ? '' : 's'} (no se agregan)` : ''}${fa ? ` · <b>${fa}</b> con apellidos faltantes (corrígelas para poder agregar)` : ''}</div>
            <div class="lp-filas">${filas.map((f) => `<div class="lp-fila ${f.estado}"><i class="chip lp-${f.par ? 'par' : f.estado}">${f.par ? 'Nuevo · revisar' : ETQ[f.estado]}</i><div><b>${e(f.nombre || f.linea)}</b><span>${e([f.anio, f.pos].filter(Boolean).join(' · '))}${f.det ? (f.anio || f.pos ? ' · ' : '') + e(f.det) : ''}</span></div></div>`).join('')}</div>` : '';
        };
        ta.addEventListener('input', pintar); pintar();
        setTimeout(() => { try { ta.focus(); } catch (x) { /* nada */ } }, 60);
      }
    });
  };
  // Mueve un jugador entre los visibles (misma categoría elegida) dentro del orden global.
  function moverJ(id, d) {
    const inf = K.inf();
    if (K.modoOrdenJ(inf) !== 'manual') { inf.jugadores = K.ordenJugadores(inf, inf.jugadores); inf.ordenManual = true; inf.ordenJ = 'manual'; }
    const vis = K.jugadoresCat(inf), i = vis.findIndex((j) => j.id === id), k = i + d;
    if (i < 0 || k < 0 || k >= vis.length) return;
    const a = inf.jugadores.indexOf(vis[i]), b = inf.jugadores.indexOf(vis[k]);
    [inf.jugadores[a], inf.jugadores[b]] = [inf.jugadores[b], inf.jugadores[a]];
    guardar();
  }
  function moverP(jid, d) {
    const inf = K.inf(), js = K.jornadas(inf), i = js.findIndex((j) => j.jid === jid), k = i + d;
    if (i < 0 || k < 0 || k >= js.length) return;
    [js[i], js[k]] = [js[k], js[i]];
    inf.partidos = [].concat(...js.map((j) => j.ps)).concat(inf.partidos.filter((p) => !js.some((j) => j.ps.includes(p))));
    inf.ordenPartidos = true; guardar();
  }
  /* Arrastrar y soltar: se agarra el asa ⠿ de una fila y se suelta en su nuevo lugar (mouse o dedo). */
  const reordenar = {
    jugadores(ids) {
      const inf = K.inf();
      if (K.modoOrdenJ(inf) !== 'manual') { inf.jugadores = K.ordenJugadores(inf, inf.jugadores); inf.ordenManual = true; inf.ordenJ = 'manual'; }
      const set = new Set(ids), slots = [];
      inf.jugadores.forEach((j, i) => { if (set.has(j.id)) slots.push(i); });
      const por = new Map(inf.jugadores.map((j) => [j.id, j]));
      ids.forEach((id, n) => { inf.jugadores[slots[n]] = por.get(id); });
    },
    partidos(ids) {
      const inf = K.inf(), js = K.jornadas(inf), por = new Map(js.map((j) => [j.jid, j]));
      const orden = ids.map((id) => por.get(id)).filter(Boolean), resto = js.filter((j) => !ids.includes(j.jid));
      inf.partidos = [].concat(...orden.concat(resto).map((j) => j.ps)).concat(inf.partidos.filter((p) => !js.some((j) => j.ps.includes(p))));
      inf.ordenPartidos = true;
    }
  };
  document.addEventListener('click', (ev) => { if (ev.target.closest && ev.target.closest('[data-grip]')) { ev.stopPropagation(); ev.preventDefault(); } }, true);
  document.addEventListener('pointerdown', (ev) => {
    const g = ev.target.closest && ev.target.closest('[data-grip]'); if (!g || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    const item = g.closest('[data-arr-item]'), cont = item && item.parentElement; if (!cont || !reordenar[cont.dataset.arr]) return;
    ev.preventDefault(); ev.stopPropagation();
    const antes = [...cont.children].map((x) => x.dataset.id).join(',');
    item.classList.add('arrastrando'); document.body.classList.add('arrastrando');
    let y = ev.clientY, raf = 0;
    const colocar = () => {
      const hermanos = [...cont.children].filter((x) => x !== item);
      for (const h of hermanos) {
        const r = h.getBoundingClientRect(), mid = r.top + r.height / 2;
        if (y < mid) { if (h.previousElementSibling !== item) cont.insertBefore(item, h); return; }
      }
      if (cont.lastElementChild !== item) cont.appendChild(item);
    };
    const bucle = () => { // desplaza la pantalla si se acerca a un borde
      const h = window.innerHeight; if (y < 70) window.scrollBy(0, -12); else if (y > h - 70) window.scrollBy(0, 12);
      colocar(); raf = requestAnimationFrame(bucle);
    };
    raf = requestAnimationFrame(bucle);
    const mov = (e2) => { y = e2.clientY; e2.preventDefault(); };
    const fin = () => {
      cancelAnimationFrame(raf); window.removeEventListener('pointermove', mov); window.removeEventListener('pointerup', fin); window.removeEventListener('pointercancel', fin);
      item.classList.remove('arrastrando'); document.body.classList.remove('arrastrando');
      const ids = [...cont.children].map((x) => x.dataset.id);
      if (ids.join(',') !== antes) { reordenar[cont.dataset.arr](ids); K.guardar(); K.aviso('Orden guardado'); }
      K.render();
    };
    window.addEventListener('pointermove', mov, { passive: false }); window.addEventListener('pointerup', fin); window.addEventListener('pointercancel', fin);
  });
  function pJugadores() {
    const inf = K.inf();
    if (K.ui.jugadorId && K.jugador(inf, K.ui.jugadorId)) return pFicha(K.jugador(inf, K.ui.jugadorId));
    const per = periodo();
    const q = K.norm(K.ui.filtroJ || '');
    const est = K.estadoJugadores ? K.estadoJugadores() : { les: new Map(), ult: new Map() }, lesionado = (j) => !!(K.esLesionado && K.esLesionado(est, j));
    const nLes = K.jugadoresCat(inf).filter(lesionado).length, solo = !!K.ui.soloLes;
    const js = K.ordenJugadores(inf, K.jugadoresCat(inf).filter((j) => (!q || K.norm(j.nombre).includes(q)) && (!solo || lesionado(j))));
    const modoOrden = K.modoOrdenJ(inf), puedeOrdenar = K.puedeEditar() && !q && !solo && js.length > 1, ordenando = puedeOrdenar && !!K.ui.ordenarJ, mueve = ordenando;
    const tabJ = K.ui.jtab === 'archivo' || K.ui.jtab === 'base' ? K.ui.jtab : 'inscritos', archivo = tabJ !== 'inscritos';
    const tb = (v, txt) => `<button type="button" role="tab" data-acc="jtab" data-v="${v}" class="${tabJ === v ? 'act' : ''}">${txt}</button>`;
    const pestanas = `<div class="jtabs-fila"><div class="seg jtabs" role="tablist">${tb('inscritos', `Inscritos (${K.jugadoresCat(inf).length})`)}</div><div class="seg jtabs" role="tablist" aria-label="Registro histórico">${tb('archivo', 'Archivo')}${tb('base', 'Base de datos completa')}</div></div>`;
    if (archivo) return `<div class="titulo-vista"><h1>Jugadores</h1></div><div style="margin-bottom:10px">${pestanas}</div>${K.archivoHTML(tabJ)}`;
    return `
      <div class="titulo-vista"><h1>Jugadores <span class="suave" style="font-family:Inter;font-size:15px;font-weight:400">${K.ui.cat ? 'Sub ' + K.ui.cat + ' · ' : ''}(${K.jugadoresCat(inf).length})</span></h1><div class="fila gap"><button class="btn sec" data-acc="pegarLista">Pegar lista</button><button class="btn" data-acc="nuevoJugador">${K.uiIco('mas', 18)} Agregar</button></div></div>
      <div style="margin-bottom:10px">${pestanas}</div>
      <div class="fila gap wrap" style="margin-bottom:10px"><button type="button" class="th-chip${solo ? ' on' : ''}" data-acc="soloLes" aria-pressed="${solo}">Solo lesionados activos <small>${nLes}</small></button></div>
      ${K.jugadoresCat(inf).length > 6 ? `<input type="search" placeholder="Buscar jugador…" value="${e(K.ui.filtroJ || '')}" data-acc-input="buscarJ" aria-label="Buscar jugador" style="margin-bottom:10px">` : ''}
      ${js.length > 1 && K.puedeEditar() ? `<div class="orden-j" data-orden-j style="margin:0 0 8px"><div class="fila sb wrap gap"><span class="lbl" style="margin:0">Ordenar por</span>${puedeOrdenar || K.ui.ordenarJ ? `<button type="button" class="btn ${ordenando ? '' : 'sec '}chico" data-acc="ordenarJ" aria-pressed="${ordenando}">${ordenando ? 'Listo' : 'Mover a mano'}</button>` : ''}</div>
        <div class="seg" role="group" aria-label="Ordenar jugadores por" style="margin-top:6px">${K.ORDENES_J.map(([k, t]) => `<button type="button" data-acc="ordenJ" data-v="${k}" class="${modoOrden === k ? 'act' : ''}" aria-pressed="${modoOrden === k}">${t}</button>`).join('')}</div>
        <p class="suave" style="margin:6px 2px 0;font-size:13px">${modoOrden === 'manual' ? 'Tu orden manual.' + (ordenando ? ' Arrastra <b>⠿</b> o usa las flechas.' : ' Toca “Mover a mano” para cambiarlo.') : 'Por categoría y ' + (modoOrden === 'apellido' ? 'apellido' : modoOrden === 'posicion' ? 'posición (portero, defensa, volante, delantero)' : 'nombre') + '.'} Las fichas del informe salen en este mismo orden.</p></div>` : ''}
      <div class="card" style="padding:6px 12px">${js.length ? `<div class="lista"${mueve ? ' data-arr="jugadores"' : ''}>${js.map((j) => {
        const c = K.contar(inf, per, j.id).porFuente, z = K.casosJugador(inf, per, j).length;
        const ua = est.ult.get(j.id) || '';
        return `<div class="item" data-acc="abrirJugador" data-id="${j.id}"${mueve ? ' data-arr-item' : ''}>${mueve ? `<button class="grip" data-grip aria-label="Arrastrar para cambiar el orden" title="Arrastra para cambiar el orden">${K.uiIco('arrastrar', 20)}</button>` : ''}${avatar(j)}<div class="txt"><b>${e(K.nombreVisto(inf, j))}${!K.enInf(j) ? ' <span class="suave">(fuera del informe)</span>' : ''} ${lesionado(j) ? '<i class="chip g-grave etq" data-lesionado>Lesionado</i>' : ''}${lesionado(j) && (est.les.get(j.id) || []).some((c) => c.conmocion) ? '<i class="chip g-grave etq" data-conmocion>Conmoción</i>' : ''}${K.etiquetasJugador(j)}${K.enInf(j) && (!j.nacimiento || !j.posicion || !j.pierna) ? '<i class="chip g-leve etq" data-faltan-datos>Faltan datos</i>' : ''}</b><span>${e([j.categoria, j.posicion, K.nacTxt(j)].filter(Boolean).join(' · ') || 'Sin datos')}</span><span class="ult-at">${ua ? 'Últ. atención ' + K.fechaCorta(ua) : 'Sin atenciones'}</span></div>
          <div style="text-align:right;font-size:13px;color:var(--suave)"><b style="color:var(--verde-2);font-size:15px">${c.atenciones}</b> atenc.${z ? `<br>${z} caso(s)` : ''}</div>${mueve ? `<button class="btn ghost chico" data-acc="subirJ" data-id="${j.id}" aria-label="Subir">${K.uiIco('arriba', 18)}</button><button class="btn ghost chico" data-acc="bajarJ" data-id="${j.id}" aria-label="Bajar">${K.uiIco('abajo', 18)}</button>` : ''}</div>`;
      }).join('')}</div>` : `<p class="vacio-msg">${solo && !q ? 'Nadie está lesionado en esta categoría.' : K.vivos(inf).length ? 'Nadie coincide con la búsqueda.' : 'Agrega a tus jugadores para empezar a registrar atenciones y armar sus fichas.'}</p>`}</div>`;
  }
  Object.assign(K.acciones, {
    soloLes() { K.ui.soloLes = !K.ui.soloLes; K.render(); },
    ordenarJ() { K.ui.ordenarJ = !K.ui.ordenarJ; K.render(); },
    nuevoJugador() { K.formJugador(); },
    incluirPlantelCat(el) { const m = (K.state.plantelCat = K.state.plantelCat || {}); m[el.dataset.c] = !!el.checked; K.guardar(); K.render(); },
    nuevoMenor() { K.formJugador(null, { menor: true }); },
    pegarLista() { K.formLista(); },
    abrirJugador(el) { K.ui.jugadorId = el.dataset.id; K.render(); window.scrollTo(0, 0); },
    volverJugadores() { K.ui.jugadorId = null; K.render(); },
    buscarJ(el) { K.ui.filtroJ = el.value; const pos = el.selectionStart; K.render(); const n = document.querySelector('[data-acc-input=buscarJ]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } },
    subirJ(el, ev) { ev.stopPropagation(); moverJ(el.dataset.id, -1); },
    bajarJ(el, ev) { ev.stopPropagation(); moverJ(el.dataset.id, 1); },
    ordenJ(el) {
      const inf = K.inf(), v = el.dataset.v; if (!K.ORDENES_J.some((o) => o[0] === v)) return;
      if (v === 'manual' && !inf.ordenManual) { inf.jugadores = K.ordenJugadores(inf, inf.jugadores); inf.ordenManual = true; } // primera vez: parte del orden que ves ahora
      inf.ordenJ = v; K.ui.ordenarJ = false;
      guardar('Orden: ' + K.ORDENES_J.find((o) => o[0] === v)[1].toLowerCase());
    },
    ordenAZ(el, ev) { if (ev) ev.preventDefault(); K.inf().ordenJ = 'nombre'; guardar('Orden por nombre restablecido'); },
    editarJugador() { K.formJugador(K.jugador(K.inf(), K.ui.jugadorId)); }
  });

  function pFicha(j0) {
    const inf = K.inf(), per = periodo(), anioV = K.anioDePeriodo(per);
    // comentarios y campos adicionales del año que se está viendo (la ficha del informe de otro año muestra los de ese año)
    const tj = K.textosJugador(inf, j0, anioV), j = Object.assign({}, j0, { comentarios: tj.comentarios || '', extras: tj.extras || j0.extras || {} });
    const otrosAnios = []; if (K.anioTextoJ(inf, j0) !== anioV && j0.comentarios) otrosAnios.push([K.anioTextoJ(inf, j0), j0.comentarios]);
    Object.keys(j0.anios || {}).forEach((y) => { if (Number(y) !== anioV && j0.anios[y] && j0.anios[y].comentarios) otrosAnios.push([Number(y), j0.anios[y].comentarios]); });
    otrosAnios.sort((a, b) => b[0] - a[0]);
    const casos = inf.casos.filter((c) => c.jugadorId === j.id).sort((a, b) => (b.inicio || '').localeCompare(a.inicio || ''));
    const extras = inf.camposExtra.map((c) => {
      const v = (j.extras || {})[c.id];
      let ctl;
      if (c.tipo === 'si-no') ctl = `<label class="check"><input type="checkbox" data-extra="${c.id}" ${v === true ? 'checked' : ''}><span>${e(c.titulo)}</span></label>`;
      else if (c.tipo === 'numero') ctl = `<label class="campo"><span>${e(c.titulo)}</span><input type="number" inputmode="decimal" data-extra="${c.id}" value="${e(v == null ? '' : v)}"></label>`;
      else ctl = `<label class="campo"><span>${e(c.titulo)}${c.tipo === 'lista' ? ' (una por línea)' : ''}</span><textarea data-extra="${c.id}">${e(v == null ? '' : v)}</textarea></label>`;
      return ctl;
    }).join('');
    const arch = !K.inscrito(j0);
    return `
      <div class="titulo-vista"><div class="fila gap"><button class="btn sec chico" data-acc="volverJugadores">${K.uiIco('atras', 16)} ${arch ? (K.ui.jtab === 'base' ? 'Base de datos completa' : 'Archivo') : (K.ui.jtab === 'base' ? 'Base de datos completa' : 'Jugadores')}</button></div><div class="fila gap wrap"><button class="btn sec chico" data-acc="editarJugador">${K.uiIco('editar', 16)} Datos y foto</button></div></div>
      ${K.cintilloArchivado(j0)}
      <div class="fila gap" style="margin-bottom:12px">${avatar(j, 'grande')}<div><h1 style="font-family:Caladea,serif;font-size:23px;color:var(--verde-2)">${e(j.nombre)} ${K.etiquetasJugador(j)}</h1><div class="suave">${e([j.posicion, K.nacTxt(j)].filter(Boolean).join(' · '))}</div>${K.pertenenciaHTML(j)}${K.puedeEditar() ? `<div style="margin:6px 0 2px"><button type="button" class="btn sec chico" data-acc="estadoJug" aria-haspopup="dialog">Estado: ${e(K.estadoLargo(arch ? j0.estado : 'inscrito'))} ▾</button></div>` : ''}${(() => { const cj = K.catsJugadas(j, per), ck = Object.keys(cj).sort((a, b) => b - a); return ck.length ? `<div class="suave">Categorías en que ha jugado: ${ck.map((c) => `Sub ${c} (${cj[c]} partido${cj[c] === 1 ? '' : 's'})`).join(', ')}</div>` : ''; })()}</div></div>
      ${(() => { const aj = K.verPrivado && K.verPrivado() && !arch ? K.antecedentesDe(inf, j0.id) : null, p = aj && K.previsionAvisar(aj, j0.id) ? K.previsionEstado(aj) : null; return p && p.vencida ? `<p class="prev-aviso" role="status">${K.uiIco('alerta', 14)} ${e(p.txt)}. <button type="button" class="btn ghost chico" data-acc="prevRevisada" data-id="${j0.id}">Marcar como revisada hoy</button></p>` : ''; })()}
      ${K.fichaResumen ? K.fichaResumen(inf, j0) : ''}
      ${arch ? '' : `<div class="tiles compactos">
        <button class="tile prin" data-acc="jAtencion"><span class="mini-ico">${K.ico('img:atenciones')}</span>Atención</button>
        <button class="tile" data-acc="jMolestia"><span class="mini-ico">${K.ico('svg:molestia')}</span>Molestia</button>
        <button class="tile" data-acc="jCaso"><span class="mini-ico">${K.ico('svg:lesion')}</span>Lesión</button>
        <button class="tile" data-acc="jControl"><span class="mini-ico">${K.ico('svg:control')}</span>Control</button>
        <button class="tile" data-acc="jExamen"><span class="mini-ico">${K.ico('svg:examen')}</span>Examen</button>
        <button class="tile" data-acc="jProc"><span class="mini-ico">${K.ico('svg:jeringa')}</span>Procedimiento</button>
        <button class="tile" data-acc="jMed"><span class="mini-ico">${K.ico('svg:medicamento')}</span>Medicamento</button>
        <button class="tile" data-acc="jCiru"><span class="mini-ico">${K.ico('svg:cirugia')}</span>Cirugía</button>
      </div>`}
      ${arch || !K.ultimaAtencion ? '' : (() => { const u = K.ultimaAtencion(j0.id); return u ? `<button type="button" class="btn sec ficha-repetir" data-acc="jRepetir">${K.uiIco('copiar', 18)} <span>Repetir última atención <small>(${K.fechaCorta(u.fecha)} · ${e(Object.keys(u.trat || {}).map((id) => (K.trat(inf, id) || { nombre: '' }).nombre).filter(Boolean).slice(0, 3).join(', ') || 'sin intervenciones')})</small></span></button>` : ''; })()}
      ${K.kineEstadoHTML && !arch ? K.kineEstadoHTML(inf, j) : ''}
      ${K.fichaClinica.antecedentes(inf, j0)}
      <div class="card"><h2>Ficha en el informe</h2><p class="sub">${e(per.completo)}. Se actualiza sola con cada registro.</p>
        <div class="vista-wrap"><div class="vista-paginas"><section class="pagina p-ficha"><div class="panel">${K.fichaHTML(inf, per, j)}</div></section></div></div></div>
      <div class="card"><h2>Comentarios${anioV !== new Date().getFullYear() ? ' ' + anioV : ''}</h2>
        <label class="campo"><span>Comentarios (aparecen en la ficha)</span><textarea data-campo="comentarios">${e(j.comentarios || '')}</textarea></label>
        ${otrosAnios.length ? `<div class="suave" style="margin-top:8px"><b>Comentarios de años anteriores</b>${otrosAnios.map(([y, c]) => `<p style="margin:4px 0"><b>${y}:</b> ${e(c).replace(/\n/g, '<br>')}</p>`).join('')}</div>` : ''}</div>
      ${extras ? `<div class="card"><h2>Información adicional</h2>${extras}</div>` : ''}
      <div class="card"><h2>Lesiones y molestias</h2>${casos.length ? `<div class="lista">${casos.map((c) => `<div class="item" data-acc="editCaso" data-id="${c.id}"><span class="mini-ico">${K.ico(c.tipo === 'lesion' ? 'svg:lesion' : 'svg:molestia')}</span><div class="txt"><b>${e(c.titulo)}${c.conmocion ? ' <i class="chip g-grave etq" data-conmocion>Conmoción</i>' : ''}</b><span>${c.tipo === 'lesion' ? 'Lesión' : 'Molestia'} · ${K.fechaCorta(c.inicio)}${K.duracionCaso(c) ? ' · ' + K.duracionCaso(c) : ''}${K.relacionCasoTxt(c) ? ' · ' + e(K.relacionCasoTxt(c)) : ''}${c.zonas && c.zonas.length ? ' · ' + e(c.zonas.map(K.nombreZona).join(', ')) : ''}${K.clinico.resumen(c) ? ' · ' + e(K.clinico.resumen(c)) : ''}</span></div><span class="chip g-${c.gravedad || 'leve'}">${K.GRAVEDADES[K.gravClave(c.gravedad)]}</span></div>`).join('')}</div>` : '<p class="vacio-msg">Sin lesiones ni molestias registradas.</p>'}</div>
      ${K.fichaClinica.documentos(inf, j0)}
      ${K.fichaClinica.seguro(inf, j0)}
      ${K.histCard ? K.histCard(inf, j0) : ''}
      `;
  }
  const cj = () => K.ui.jugadorId;
  Object.assign(K.acciones, {
    jAtencion() { K.formAtencion({ jugadorId: cj() }); }, jRepetir() { K.formAtencion({ jugadorId: cj(), repetir: true }); }, jCaso() { K.formCaso({ jugadorId: cj(), tipo: 'lesion' }); }, jMolestia() { K.formCaso({ jugadorId: cj(), tipo: 'molestia' }); },
    jControl() { K.formEvento('control', { jugadorId: cj() }); }, jExamen() { K.formEvento('examen', { jugadorId: cj() }); },
    jProc() { K.formEvento('procedimiento', { jugadorId: cj() }); }, jMed() { K.formEvento('medicamento', { jugadorId: cj() }); }, jCiru() { K.formEvento('cirugia', { jugadorId: cj() }); },
    editCaso(el) { K.formCaso({ rec: K.inf().casos.find((c) => c.id === el.dataset.id) }); }
  });

  /* ======================= CALENDARIO ======================= */
  K.formCargo = function (rec) {
    const inf = K.inf(), ST = () => K.textosAnio(inf, K.anioVista(), true).staff; // el cuerpo técnico es del año que se está viendo
    const filas = (rec ? rec.personas : [{ nombre: '', ocasional: false }]);
    const fila = (p) => `<div class="fila gap" style="margin-bottom:8px" data-persona><input type="text" class="grow" placeholder="Nombre" value="${e(p.nombre)}" data-pn><label class="check" style="padding:0;white-space:nowrap"><input type="checkbox" data-po ${p.ocasional ? 'checked' : ''}><span>Apoyo</span></label><button type="button" class="btn ghost chico" data-quitar aria-label="Quitar">${K.uiIco('cerrar', 16)}</button></div>`;
    K.modal({
      titulo: rec ? 'Editar cargo' : 'Nuevo cargo',
      cuerpo: `<label class="campo"><span>Cargo</span><input type="text" name="cargo" value="${e(rec ? rec.cargo : '')}" placeholder="Ej. Kinesiólogo"></label>
        <p class="suave" style="margin:0 0 6px">Personas en este cargo. Marca <b>Apoyo</b> para quienes ayudaron solo de vez en cuando.</p>
        <div data-personas>${filas.map(fila).join('')}</div>
        <button type="button" class="btn sec chico" data-mas>${K.uiIco('mas', 16)} Agregar persona</button>`,
      botones: [
        rec ? { txt: 'Eliminar', cls: 'peligro', fn: () => { K.confirmarEscribiendo('eliminar', '¿Eliminar este cargo?', 'Eliminar', () => { quitar(ST(), rec.id); guardar('Cargo eliminado'); }); return true; } } : { txt: 'Cancelar', cls: 'sec' },
        {
          txt: 'Guardar',
          fn: (m, hoja) => {
            const cargo = hoja.querySelector('[name=cargo]').value.trim();
            if (!cargo) { K.aviso('Escribe el cargo', true); return false; }
            const personas = Array.from(hoja.querySelectorAll('[data-persona]')).map((r) => ({ nombre: r.querySelector('[data-pn]').value.trim(), ocasional: r.querySelector('[data-po]').checked })).filter((p) => p.nombre);
            if (rec) { rec.cargo = cargo; rec.personas = personas; } else ST().push({ id: K.uid(), cargo, personas });
            guardar('Cuerpo técnico guardado');
          }
        }
      ],
      alMontar: (m, hoja) => {
        const cont = hoja.querySelector('[data-personas]');
        hoja.querySelector('[data-mas]').addEventListener('click', () => { cont.insertAdjacentHTML('beforeend', fila({ nombre: '', ocasional: false })); cont.lastElementChild.querySelector('input').focus(); });
        cont.addEventListener('click', (ev) => { const q = ev.target.closest('[data-quitar]'); if (q) q.closest('[data-persona]').remove(); });
      }
    });
  };
  function pCalendario() {
    const inf = K.inf();
    K.migrarPartidos(inf);
    if (K.ui.partidoId) { const pp = K.partidoPorId(K.ui.partidoId); if (pp && K.pPartidoInforme) return K.pPartidoInforme(pp); K.ui.partidoId = null; }
    if (K.ui.torneoId && K.pTorneoFicha) { const ft = K.pTorneoFicha(); if (ft) return ft; K.ui.torneoId = null; }
    const stAnio = K.textosAnio(inf, K.anioVista()).staff || [];
    if (K.partidosTabsHTML && K.ui.partTab === 'torneos') return `<div class="titulo-vista"><h1>Partidos</h1></div>${K.partidosTabsHTML(inf)}${K.torneosListaHTML(inf)}`;
    return `
      <div class="titulo-vista"><h1>Partidos</h1></div>
      ${K.partidosTabsHTML ? K.partidosTabsHTML(inf) : ''}
      ${K.partidosCalendarioHTML(inf)}
      ${K.llaveBotonHTML ? K.llaveBotonHTML(inf) : ''}
      ${(() => { const per = periodo(), fuera = inf.partidos.filter((x) => !K.partidoEnPeriodo(x, per, inf)); return fuera.length ? `<div class="aviso">${fuera.length} partido(s) tienen fecha fuera del período del informe (<b>${e(per.completo)}</b>), por eso no aparecen en el informe: ${fuera.map((x) => e(x.rival || 'Partido') + ' (' + e(K.fechaCorta(x.fecha)) + ')').join(', ')}. Revisa la fecha o cambia el período en Informe.</div>` : ''; })()}
      ${K.partidosListaHTML(inf)}
      ${K.partidosGeneralHTML()}
      <div class="card"><div class="fila sb"><h2 style="margin:0">Cuerpo técnico</h2><button class="btn sec chico" data-acc="nuevoCargo">${K.uiIco('mas', 16)} Agregar cargo</button></div>
        <p class="sub">Puedes poner varias personas por cargo y marcar a quienes colaboraron solo de vez en cuando. Es el cuerpo técnico de ${K.anioVista()}.</p>
        ${stAnio.length ? `<div class="lista">${stAnio.map((s) => `<div class="item" data-acc="editCargo" data-id="${s.id}"><div class="txt"><b>${e(s.cargo)}</b><span>${s.personas.map((p) => e(p.nombre) + (p.ocasional ? ' (apoyo)' : '')).join(' · ') || 'Sin personas'}</span></div>
          <button class="btn ghost chico" data-acc="subirC" data-id="${s.id}" aria-label="Subir">${K.uiIco('arriba', 18)}</button><button class="btn ghost chico" data-acc="bajarC" data-id="${s.id}" aria-label="Bajar">${K.uiIco('abajo', 18)}</button></div>`).join('')}</div>` : '<p class="vacio-msg">Sin cargos todavía.</p>'}</div>`;
  }
  Object.assign(K.acciones, {
    subirP(el, ev) { ev.stopPropagation(); moverP(el.dataset.id, -1); },
    bajarP(el, ev) { ev.stopPropagation(); moverP(el.dataset.id, 1); },
    ordenFecha(el, ev) { if (ev) ev.preventDefault(); const inf = K.inf(); K.confirmarEscribiendo('orden', 'Se pierde el orden que armaste a mano y el calendario vuelve a ordenarse por fecha.', 'Volver al orden por fecha', () => { const orden = K.jornadas(inf).sort((a, b) => (a.fecha || '9999').localeCompare(b.fecha || '9999')); inf.partidos = [].concat(...orden.map((j) => j.ps)).concat(inf.partidos.filter((p) => !orden.some((j) => j.ps.includes(p)))); inf.ordenPartidos = false; guardar('Orden por fecha restablecido'); }); },
    nuevoCargo() { K.formCargo(); },
    editCargo(el) { K.formCargo(K.textosAnio(K.inf(), K.anioVista(), true).staff.find((s) => s.id === el.dataset.id)); },
    subirC(el, ev) { ev.stopPropagation(); mover(K.textosAnio(K.inf(), K.anioVista(), true).staff, el.dataset.id, -1); guardar(); },
    bajarC(el, ev) { ev.stopPropagation(); mover(K.textosAnio(K.inf(), K.anioVista(), true).staff, el.dataset.id, 1); guardar(); }
  });

  /* ======================= AJUSTES ======================= */
  const botonIcono = (i, sel) => `<span class="ico-opt"><button type="button" class="btn sec chico" data-ico="${e(i)}" style="padding:4px;width:46px;height:46px;${i === sel ? 'border-width:3px' : 'border-color:var(--linea)'}"><span class="mini-ico" style="width:32px;height:32px">${K.ico(i)}</span></button>${i.startsWith('custom:') ? `<button type="button" class="ico-del" data-ico-del="${e(i.slice(7))}" aria-label="Quitar ícono">×</button>` : ''}</span>`;
  const botonesPack = () => K.PACKS.map(([id, t]) => `<button type="button" class="btn chico${K.packIconos() === id ? '' : ' sec'}" data-pack="${id}">${t}</button>`).join('');
  const gridIconos = (sel) => K.iconosPack(K.packIconos()).map((i) => botonIcono(i, sel)).join('');
  const pickerIcono = (sel) => `<div class="campo"><span style="display:block;font-size:13px;font-weight:600;color:var(--suave);margin-bottom:4px">Ícono (<span data-n-iconos>${K.iconosPack(K.packIconos()).length}</span> disponibles en este estilo)</span>
    <div class="fila gap wrap" style="margin-bottom:8px" data-packs><span class="suave" style="font-size:13px">Estilo:</span>${botonesPack()}</div>
    <input type="hidden" data-icono-val value="${e(sel)}"><div class="fila wrap" style="gap:6px" data-iconos>${gridIconos(sel)}</div>
    <label class="btn sec chico" style="cursor:pointer;margin-top:8px">${K.uiIco('subir', 16)} Agregar ícono propio a este estilo<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden data-ico-subir></label>
    <div class="suave" style="font-size:13px;margin-top:4px">Sube una imagen cuadrada (PNG o SVG). Quedará disponible en el estilo que tengas elegido.</div></div>`;
  const bindPicker = (hoja) => {
    const refrescar = () => {
      const sel = hoja.querySelector('[data-icono-val]').value;
      hoja.querySelector('[data-iconos]').innerHTML = gridIconos(sel);
      hoja.querySelector('[data-n-iconos]').textContent = K.iconosPack(K.packIconos()).length;
    };
    hoja.addEventListener('click', (ev) => {
      const pk = ev.target.closest('[data-pack]');
      if (pk) {
        K.state.packIconos = pk.dataset.pack; K.guardar();
        hoja.querySelectorAll('[data-pack]').forEach((x) => x.classList.toggle('sec', x !== pk));
        refrescar(); return;
      }
      const del = ev.target.closest('[data-ico-del]');
      if (del) { K.quitarIconoPropio(del.dataset.icoDel); refrescar(); K.aviso('Ícono quitado'); return; }
      const b = ev.target.closest('[data-ico]'); if (!b) return;
      hoja.querySelector('[data-icono-val]').value = b.dataset.ico;
      hoja.querySelectorAll('[data-ico]').forEach((x) => { x.style.borderWidth = x === b ? '3px' : '1.5px'; x.style.borderColor = x === b ? '' : 'var(--linea)'; });
    });
    hoja.addEventListener('change', async (ev) => {
      const inp = ev.target.closest('[data-ico-subir]'); if (!inp || !inp.files[0]) return;
      const f = inp.files[0];
      try {
        const data = /svg/.test(f.type) ? await new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(f); }) : await K.fotoADataURL(f, 160, true);
        K.agregarIconoPropio(K.packIconos(), f.name.replace(/\.[^.]+$/, ''), data);
        refrescar(); K.aviso('Ícono agregado');
      } catch (x) { K.aviso('No se pudo leer la imagen', true); }
      inp.value = '';
    });
  };
  const valIcono = (hoja) => hoja.querySelector('[data-icono-val]').value;

  K.formIndicador = function (rec) {
    const inf = K.inf();
    const auto = rec && rec.fuente !== 'manual';
    K.modal({
      titulo: rec ? 'Indicador' : 'Nuevo indicador',
      cuerpo: `<label class="campo"><span>Nombre</span><input type="text" name="nombre" value="${e(rec ? rec.nombre : '')}" placeholder="Ej. Total de evaluaciones"></label>
        <div class="campo"><span style="display:block;font-size:13px;font-weight:600;color:var(--suave);margin-bottom:4px">Dónde aparece</span>${K.seg('grupo', [['general', 'Resumen general'], ['tratamiento', 'Tratamientos']], rec ? rec.grupo : 'general')}</div>
        ${pickerIcono(rec ? rec.icono : 'svg:estrella')}
        <p class="aviso">${auto ? 'Este indicador se calcula solo desde tus registros. Puedes sumarle ajustes manuales desde la pestaña Informe.' : 'Este indicador es manual: se llena con “Ajuste manual” (en Informe o Registrar) y suma por fecha, así respeta los períodos.'}</p>
        <label class="check"><input type="checkbox" name="visible" ${!rec || rec.visible !== false ? 'checked' : ''}><span>Mostrar en el informe</span></label>`,
      botones: [
        rec && rec.fuente === 'manual' ? { txt: 'Eliminar', cls: 'peligro', fn: () => { K.confirmarEscribiendo('eliminar', '¿Eliminar este indicador y sus ajustes?', 'Eliminar', () => { quitar(inf.indicadores, rec.id); inf.manuales = inf.manuales.filter((m) => m.indId !== rec.id); guardar('Indicador eliminado'); }); return true; } } : { txt: 'Cancelar', cls: 'sec' },
        {
          txt: 'Guardar',
          fn: (m, hoja) => {
            const d = K.datos(hoja);
            if (!d.nombre.trim()) { K.aviso('Escribe un nombre', true); return false; }
            const campos = { nombre: d.nombre.trim(), grupo: K.segValor(hoja, 'grupo'), icono: valIcono(hoja), visible: d.visible };
            if (rec) Object.assign(rec, campos); else inf.indicadores.push(Object.assign({ id: 'i-' + K.uid(), fuente: 'manual' }, campos));
            guardar('Indicador guardado');
          }
        }
      ],
      alMontar: (m, hoja) => bindPicker(hoja)
    });
  };
  K.formTratamiento = function (rec) {
    const inf = K.inf();
    K.modal({
      titulo: rec ? 'Tratamiento' : 'Nuevo tratamiento',
      cuerpo: `<label class="campo"><span>Nombre</span><input type="text" name="nombre" value="${e(rec ? rec.nombre : '')}" placeholder="Ej. Ultrasonido"></label>
        ${pickerIcono(rec ? rec.icono : 'svg:estrella')}
        <label class="check"><input type="checkbox" name="intervencion" ${!rec || rec.intervencion ? 'checked' : ''}><span>Cuenta como intervención en los totales</span></label>
        <p class="suave">Si lo desmarcas, se registra y se cuenta aparte pero no suma a “Total de intervenciones”.</p>`,
      botones: [
        rec ? { txt: 'Eliminar', cls: 'peligro', fn: () => { K.confirmarEscribiendo('eliminar', '¿Eliminar este tratamiento? Las atenciones ya registradas dejarán de sumarlo.', 'Eliminar', () => { quitar(inf.tratamientos, rec.id); inf.indicadores = inf.indicadores.filter((i) => i.fuente !== 'trat:' + rec.id); guardar('Tratamiento eliminado'); }); return true; } } : { txt: 'Cancelar', cls: 'sec' },
        {
          txt: 'Guardar',
          fn: (m, hoja) => {
            const d = K.datos(hoja);
            if (!d.nombre.trim()) { K.aviso('Escribe un nombre', true); return false; }
            const campos = { nombre: d.nombre.trim(), icono: valIcono(hoja), intervencion: d.intervencion };
            if (rec) {
              Object.assign(rec, campos);
              inf.indicadores.filter((i) => i.fuente === 'trat:' + rec.id).forEach((i) => { i.nombre = campos.nombre; i.icono = campos.icono; });
            } else {
              const id = 't' + K.uid();
              inf.tratamientos.push(Object.assign({ id }, campos));
              inf.indicadores.push({ id: 'i-t-' + id, nombre: campos.nombre, fuente: 'trat:' + id, icono: campos.icono, grupo: 'tratamiento', visible: true });
            }
            guardar('Tratamiento guardado');
          }
        }
      ],
      alMontar: (m, hoja) => bindPicker(hoja)
    });
  };
  K.formCampoExtra = function (rec) {
    const inf = K.inf();
    K.modal({
      titulo: rec ? 'Campo de la ficha' : 'Nuevo campo en la ficha',
      cuerpo: `<p class="suave">Los campos nuevos aparecen en la ficha de cada jugador y, si tienen contenido, en una página adicional del informe.</p>
        <label class="campo"><span>Título</span><input type="text" name="titulo" value="${e(rec ? rec.titulo : '')}" placeholder="Ej. Antecedentes, Rehabilitación, Altura…"></label>
        <label class="campo"><span>Tipo</span><select name="tipo">${K.opts([['texto', 'Texto libre'], ['lista', 'Lista (una por línea)'], ['numero', 'Número'], ['si-no', 'Sí / No']], rec ? rec.tipo : 'texto')}</select></label>`,
      botones: [
        rec ? { txt: 'Eliminar', cls: 'peligro', fn: () => { K.confirmarEscribiendo('eliminar', '¿Eliminar este campo de todas las fichas?', 'Eliminar', () => { quitar(inf.camposExtra, rec.id); inf.jugadores.forEach((j) => { if (j.extras) delete j.extras[rec.id]; }); guardar('Campo eliminado'); }); return true; } } : { txt: 'Cancelar', cls: 'sec' },
        {
          txt: 'Guardar',
          fn: (m, hoja) => {
            const d = K.datos(hoja);
            if (!d.titulo.trim()) { K.aviso('Escribe un título', true); return false; }
            if (rec) { rec.titulo = d.titulo.trim(); rec.tipo = d.tipo; } else inf.camposExtra.push({ id: 'c' + K.uid(), titulo: d.titulo.trim(), tipo: d.tipo });
            guardar('Campo guardado');
          }
        }
      ]
    });
  };

  // v1.9.58 · «Bienestar» reemplaza a la pestaña Manual (el Manual pasó a Ajustes, entre «Cuenta administrador» e «Instalar y versión»)
  function pBienestar() {
    if (K.bnPantalla) return K.bnPantalla();
    return `<div class="titulo-vista"><h1>Bienestar</h1></div><div class="card"><p class="sub">Cargando…</p></div>`;
  }

  function pAjustes() {
    const inf = K.inf();
    const dias = K.state.ultimoRespaldo ? K.fechaCorta(K.state.ultimoRespaldo) : 'nunca';
    const demo = inf.jugadores.some((j) => j.demo);
    const fila = (i, lista, accSubir, accBajar, accEd, ico, tit, sub) => `<div class="item" data-acc="${accEd}" data-id="${i.id}"><span class="mini-ico">${K.ico(ico)}</span><div class="txt"><b>${e(tit)}</b><span>${e(sub)}</span></div>
      <button class="btn ghost chico" data-acc="${accSubir}" data-id="${i.id}" aria-label="Subir">${K.uiIco('arriba', 18)}</button><button class="btn ghost chico" data-acc="${accBajar}" data-id="${i.id}" aria-label="Bajar">${K.uiIco('abajo', 18)}</button></div>`;
    const abiertos = K.ui.ajAbierto = K.ui.ajAbierto || {};
    const grupos = [
      ['informe', 'Este informe y su aspecto', 'Nombre y portada, indicadores del resumen, tipografía, ficha, íconos y campos extra', `
      <div class="card"><h2>Este informe</h2>
        <label class="campo"><span>Nombre (para elegirlo en la app)</span><input type="text" data-inf="nombre" value="${e(inf.nombre)}"></label>
        <label class="campo"><span>Categorías que aparecen en la portada</span><input type="text" data-inf="categorias" value="${e(inf.categorias)}" placeholder="Sub 15-16"></label>
        <label class="campo"><span>Título de la portada</span><input type="text" data-inf="titulo" value="${e(inf.titulo)}"></label>
        <p class="suave" style="margin:0 0 8px">Quién elabora y firma el informe (portada, pie y línea de firma) se escribe en la pestaña <b>Informe → Firma del informe</b>, también para el informe general Sub 15 a 20.</p>
        <label class="campo"><span>Texto al pie de cada página del informe</span><input type="text" data-inf="pie" value="${e(inf.pie || '')}" placeholder="${e(K.pieDefecto(inf))}"></label>
        <p class="suave" style="margin:-4px 0 0">Si lo dejas vacío se usa: <b>${e(K.pieDefecto(inf))}</b>.</p>
      </div>
      <div class="card"><div class="fila sb"><h2 style="margin:0">Indicadores del resumen</h2><button class="btn sec chico" data-acc="nuevoInd">${K.uiIco('mas', 16)} Nuevo</button></div>
        <p class="sub">Qué aparece en las páginas de “Resumen final”, y en qué orden. El ojo oculta o muestra.</p>
        <div class="lista">${inf.indicadores.map((i) => `<div class="item" data-acc="editInd" data-id="${i.id}"><span class="mini-ico" style="${i.visible === false ? 'opacity:.35' : ''}">${K.ico(i.icono)}</span><div class="txt"><b style="${i.visible === false ? 'opacity:.5' : ''}">${e(i.nombre)}</b><span>${i.grupo === 'general' ? 'Resumen general' : 'Tratamientos'} · ${i.fuente === 'manual' ? 'manual' : 'automático'}</span></div>
          <button class="btn ghost chico" data-acc="ojoInd" data-id="${i.id}" aria-label="Mostrar u ocultar">${K.uiIco('ojo', 18)}</button><button class="btn ghost chico" data-acc="subirI" data-id="${i.id}" aria-label="Subir">${K.uiIco('arriba', 18)}</button><button class="btn ghost chico" data-acc="bajarI" data-id="${i.id}" aria-label="Bajar">${K.uiIco('abajo', 18)}</button></div>`).join('')}</div></div>
      <div class="card"><h2>Tipografía</h2>
        <p class="sub">Cambia la letra de toda la app y del informe en PDF. Se guarda para los dos kinesiólogos.</p>
        ${K.selectorFuentes()}</div>
      ${K.tarjetaFichaFormato ? K.tarjetaFichaFormato() : ''}
      <div class="card"><h2>Estilo de íconos</h2>
        <p class="sub">Se aplica en toda la app y en el informe. También puedes cambiarlo al elegir un ícono en “Nuevo”.</p>
        <select data-acc-change="pack" aria-label="Estilo de íconos" style="max-width:260px">${K.opts(K.PACKS, K.packIconos())}</select></div>
      <div class="card"><div class="fila sb"><h2 style="margin:0">Campos adicionales de la ficha</h2><button class="btn sec chico" data-acc="nuevoExtra">${K.uiIco('mas', 16)} Nuevo</button></div>
        <p class="sub">Para cualquier dato extra que quieran sumar a cada jugador (lo iremos definiendo).</p>
        ${inf.camposExtra.length ? `<div class="lista">${inf.camposExtra.map((c) => `<div class="item" data-acc="editExtra" data-id="${c.id}"><div class="txt"><b>${e(c.titulo)}</b><span>${({ texto: 'Texto libre', lista: 'Lista', numero: 'Número', 'si-no': 'Sí / No' })[c.tipo]}</span></div></div>`).join('')}</div>` : '<p class="vacio-msg" style="padding:8px">Aún no hay campos adicionales.</p>'}</div>
      `],
      ['registro', 'Listas para registrar', 'Tratamientos, listas de opciones y equipos rivales con su escudo', `
      <div class="card"><div class="fila sb"><h2 style="margin:0">Tratamientos</h2><button class="btn sec chico" data-acc="nuevoTrat">${K.uiIco('mas', 16)} Nuevo</button></div>
        <p class="sub">Lo que aparece al registrar una atención. Cada uno genera su propio total.</p>
        <div class="lista">${inf.tratamientos.map((t) => `<div class="item" data-acc="editTrat" data-id="${t.id}"><span class="mini-ico">${K.ico(t.icono)}</span><div class="txt"><b>${e(t.nombre)}</b><span>${t.intervencion ? 'Cuenta como intervención' : 'No suma a intervenciones'}</span></div></div>`).join('')}</div></div>
      ${K.tarjetaListas ? K.tarjetaListas() : ''}
      ${K.tarjetaEquipos ? K.tarjetaEquipos() : ''}
      `],
      ['jugadores', 'Jugadores y asistencia', 'Unir o separar jugadores e importar la asistencia', `
      ${K.tarjetaJugadoresHerr ? K.tarjetaJugadoresHerr() : ''}
      ${K.tarjetaImportAsis ? K.tarjetaImportAsis() : ''}
      `],
      ['seguro', 'Seguro y documentos', 'Derivaciones, valores del seguro, repetidos con Kine, avisos de examen y documentos SCAT5', `
      ${K.tarjetaDerivSeguro ? K.tarjetaDerivSeguro() : ''}
      ${K.tarjetaValoresSeguro ? K.tarjetaValoresSeguro() : ''}
      ${K.tarjetaRepetidos ? K.tarjetaRepetidos() : ''}
      ${K.tarjetaAvisos ? K.tarjetaAvisos() : ''}
      ${K.scat5 && K.scat5.tarjetaDocumentos ? K.scat5.tarjetaDocumentos() : ''}
      `],
      ['temporada', 'Nueva temporada', 'Subir de categoría, dar de baja y empezar el año nuevo', `
      ${K.tarjetaTemporada ? K.tarjetaTemporada() : ''}
      `],
      ['acceso', 'Acceso cuerpo técnico', 'El link para que el cuerpo técnico vea el informe', `
      ${K.tarjetaAcceso ? K.tarjetaAcceso() : ''}
      `],
      ['cuenta', 'Cuenta administrador', 'Tu sesión de administrador', `
      ${K.tarjetaCuenta ? K.tarjetaCuenta() : ''}
      `],
      ['manual', 'Manual de uso', 'Cómo usar cada parte de la app y qué cambió en cada versión', `<div data-manual-host>${abiertos.manual ? K.manualHTML() : ''}</div><!-- manual -->`],
      ['app', 'Instalar y versión', 'Cómo instalar la app y qué versión tienes', `
      <div class="card ayuda"><h2>Instalar la app</h2>
        <ol><li>Sube estos archivos a un repositorio de GitHub y activa <b>GitHub Pages</b>.</li><li>Abre la dirección en <b>Chrome</b>.</li><li>Menú ⋮ → <b>Instalar aplicación</b> (o “Agregar a pantalla de inicio”).</li></ol>
        <p style="margin:8px 0 0">Para actualizar: reemplaza los archivos en GitHub y cambia el número de versión en <code>sw.js</code>.</p></div>
      ${K.versionHTML ? K.versionHTML() : ''}
      `],
      ['salud', 'Chequeo de salud', 'Un vistazo a si tus datos están a salvo', `
      ${K.tarjetaSalud ? K.tarjetaSalud() : ''}
      `, 'fijo'],
      ['datos', 'Respaldo', 'Descargar un respaldo, importar y datos de ejemplo', `
      <div class="card"><h2>Datos y respaldo</h2>
        <p class="sub">${K.rol === 'admin' ? 'La información está en la nube y se comparte con el otro kinesiólogo. Descargar un respaldo es opcional (una copia de seguridad en tu equipo).' : 'La información se guarda solo en este dispositivo.'} Respaldo más reciente: <b>${dias}</b>.</p>
        <div class="fila wrap gap"><button class="btn chico" data-acc="exportarTodo">${K.uiIco('descargar', 16)} Respaldo completo</button>
          <button class="btn sec chico" data-acc="exportarInforme">${K.uiIco('descargar', 16)} Solo este informe</button>
          <label class="btn sec chico" style="cursor:pointer">${K.uiIco('subir', 16)} Importar<input type="file" accept="application/json,.json" hidden data-importar></label></div>
        <hr class="sep">
        <div class="fila wrap gap">${demo ? `<button class="btn peligro chico" data-acc="quitarDemo">Quitar datos de ejemplo</button>` : `<button class="btn sec chico" data-acc="cargarDemo">Cargar datos de ejemplo</button>`}</div>
        <p class="suave" style="margin-top:8px">Los datos de ejemplo sirven para ver cómo queda el informe; se pueden quitar con un toque.</p></div>
      `]
    ].filter((x) => x[3].replace(/<!--.*?-->/g, '').trim());
    // Pendientes por grupo: [cantidad, texto]. Se ven como un numerito en la esquina del grupo plegado.
    const nSeg = (f) => { let n = 0; try { (K.state.informes || []).forEach((i) => { n += f(i).length; }); } catch (x) { /* nada */ } return n; };
    const privado = K.puedeEditar && K.puedeEditar() && K.verPrivado && K.verPrivado();
    const pendientes = {
      registro: [[K.nListasParecidos ? K.nListasParecidos() : 0, 'par de nombres parecidos en las listas', 'pares de nombres parecidos en las listas']],
      jugadores: [[K.nPosiblesRepetidos ? K.nPosiblesRepetidos() : 0, 'posible jugador repetido', 'posibles jugadores repetidos'], [K.nSeparar ? K.nSeparar() : 0, 'jugador con nombre y apellidos juntos', 'jugadores con nombre y apellidos juntos']],
      seguro: privado ? [[K.repetidosSeguroKine ? nSeg(K.repetidosSeguroKine) : 0, 'repetido entre Kine y el seguro', 'repetidos entre Kine y el seguro'], [K.derivFaltantes ? nSeg(K.derivFaltantes) : 0, 'derivación por agregar', 'derivaciones por agregar']] : [],
      temporada: [[K.temporadaPendiente && K.temporadaPendiente() ? 1 : 0, 'temporada por iniciar', 'temporada por iniciar']]
    };
    const pend = (id) => (pendientes[id] || []).filter((x) => x[0] > 0).map((x) => [x[0], x[0] === 1 ? x[1] : x[2]]);
    const insignia = (id) => { const l = pend(id); if (!l.length) return ''; const tot = l.reduce((s, x) => s + x[0], 0);
      return `<span class="aj-n" title="${e(l.map((x) => x[0] + ' ' + x[1]).join(' · '))}" aria-label="${tot} pendientes">${tot}</span>`; };
    const detPend = (id) => { const l = pend(id); return l.length ? `<span class="aj-p">Pendiente: ${l.map((x) => x[0] + ' ' + x[1]).join(' · ')}</span>` : ''; };
    const plegables = grupos.filter((x) => x[4] !== 'fijo');
    return `
      <div class="titulo-vista"><h1>Ajustes</h1></div>
      ${K.tarjetaPendientes ? K.tarjetaPendientes() : ''}
      <div class="aj-indice">
        <button type="button" class="aj-chip aj-todo" data-acc="ajTodo">${plegables.every((x) => abiertos[x[0]]) ? 'Cerrar todo' : 'Abrir todo'}</button>
      </div>
      ${grupos.map((x) => x[4] === 'fijo'
        ? `<section class="aj-grupo aj-fijo" data-ajf="${x[0]}"><div class="aj-cab"><span class="aj-t">${x[1]}</span><span class="aj-d">${x[2]}</span></div><div class="aj-cuerpo">${x[3]}</div></section>`
        : `<details class="aj-grupo" data-ajg="${x[0]}"${abiertos[x[0]] ? ' open' : ''}><summary><span class="aj-t">${x[1]}</span><span class="aj-d">${x[2]}</span>${detPend(x[0])}${insignia(x[0])}</summary><div class="aj-cuerpo">${x[3]}</div></details>`).join('')}`;
  }
  // v1.9.53 · Ajustes en grupos plegables: se recuerda qué grupos están abiertos al volver a dibujar la pantalla
  document.addEventListener('toggle', (ev) => {
    const d = ev.target;
    if (d && d.matches && d.matches('details[data-ll-det]')) K.ui.llaveAbierta = d.open;
    if (d && d.matches && d.matches('details[data-ajg="manual"]') && d.open) { const h = d.querySelector('[data-manual-host]'); if (h && !h.firstChild) h.innerHTML = K.manualHTML(); } // el Manual es largo: se dibuja al abrirlo
    if (d && d.matches && d.matches('details[data-ajg]')) { K.ui.ajAbierto = K.ui.ajAbierto || {}; K.ui.ajAbierto[d.dataset.ajg] = d.open; const t = document.querySelector('.aj-todo'); if (t) t.textContent = [...document.querySelectorAll('details[data-ajg]')].every((x) => x.open) ? 'Cerrar todo' : 'Abrir todo'; }
  }, true);
  Object.assign(K.acciones, {
    ajIr(el) { const d = document.querySelector(`details[data-ajg="${el.dataset.id}"]`); if (!d) return; d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
    ajTodo() { const ds = [...document.querySelectorAll('details[data-ajg]')], abrir = !ds.every((x) => x.open); ds.forEach((x) => { x.open = abrir; }); },
    listaCambiar(el) { K.formListaCambiar(el.dataset.campo, el.dataset.v, el.dataset.sug); }, listaQuitar(el) { K.formListaQuitar(el.dataset.campo, el.dataset.v); },
    nuevoInd() { K.formIndicador(); }, editInd(el) { K.formIndicador(K.inf().indicadores.find((i) => i.id === el.dataset.id)); },
    ojoInd(el, ev) { ev.stopPropagation(); const i = K.inf().indicadores.find((x) => x.id === el.dataset.id); i.visible = i.visible === false; guardar(); },
    subirI(el, ev) { ev.stopPropagation(); mover(K.inf().indicadores, el.dataset.id, -1); guardar(); },
    bajarI(el, ev) { ev.stopPropagation(); mover(K.inf().indicadores, el.dataset.id, 1); guardar(); },
    nuevoTrat() { K.formTratamiento(); }, editTrat(el) { K.formTratamiento(K.inf().tratamientos.find((t) => t.id === el.dataset.id)); },
    nuevoExtra() { K.formCampoExtra(); }, editExtra(el) { K.formCampoExtra(K.inf().camposExtra.find((c) => c.id === el.dataset.id)); },
    exportarTodo() { K.exportar(false); K.aviso('Respaldo descargado'); K.render(); },
    exportarInforme() { K.exportar(true); K.aviso('Informe descargado'); K.render(); },
    cargarDemo() { K.cargarDemo(); guardar('Datos de ejemplo cargados'); },
    quitarDemo() { K.quitarDemo(); guardar('Datos de ejemplo quitados'); }
  });

  /* ======================= Enrutador y eventos ======================= */
  K.PANTALLAS = [['informe', 'Informe', pInforme], ['registrar', 'Registrar', pRegistrar], ['jugadores', 'Jugadores', pJugadores], ['calendario', 'Partidos', pCalendario], ['bienestar', 'Bienestar', pBienestar], ['ajustes', 'Ajustes', pAjustes]];
  K.render = function () {
    const inf = K.inf();
    if (!inf) { document.body.classList.remove('inicio'); document.getElementById('top').innerHTML = `<img src="img/insignia-512.png" alt=""><div class="tit"><b>Kinesiología Fútbol Joven SW</b><span>Sin informes</span></div>${K.chipNube ? K.chipNube() : ''}`; document.getElementById('view').innerHTML = '<div class="card"><p class="vacio-msg">Todavía no hay informes publicados.</p></div>'; return; }
    const per = periodo();
    const top = document.getElementById('top');
    document.body.classList.toggle('inicio', !K.ui.cat);
    top.innerHTML = `<img src="img/insignia-512.png" alt=""><div class="tit"><b><span class="t-lg">Kinesiología Fútbol Joven SW</span><span class="t-sm">Kine Fútbol Joven SW</span></b><span>${K.ui.cat ? (K.rol === 'tecnico' ? e(K.vistaTexto()) : '<i class="t-lg">Sub ' + K.ui.cat + ' · informe ' + e(inf.nombre) + ' · ' + e(per.completo) + '</i><i class="t-sm">Sub ' + K.ui.cat + ' · ' + e(String(per.completo).replace(/^Informe /, '').replace(/^./, (c) => c.toUpperCase())) + '</i>') : 'Inicio'}</span></div>${K.chipNube ? K.chipNube() : ''}${K.botonBuscar ? K.botonBuscar() : ''}${K.rol === 'tecnico' ? K.selectorVista() : K.selectorCat()}`;
    document.getElementById('nav').innerHTML = K.PANTALLAS.filter(([id]) => K.puedeEditar() || id === 'informe' || id === 'bienestar').map(([id, t]) => `<button data-nav="${id}" class="${(K.ui.pantalla === 'bitacora' || K.ui.pantalla === 'foco' ? 'informe' : K.ui.pantalla === 'temporada' ? 'ajustes' : K.ui.pantalla) === id ? 'act' : ''}${id === 'bienestar' && K.rol === 'admin' && K.bn && K.bn.alertas && K.bn.alertas().n ? ' con-punto' : ''}" aria-label="${t}">${K.uiIco(id, 24)}<span>${id === 'jugadores' ? '<i class="n-lg">Jugadores</i><i class="n-sm">Plantel</i>' : t}</span></button>`).join('');
    if (!K.puedeEditar() && K.ui.pantalla !== 'bienestar') K.ui.pantalla = 'informe';
    const pant = K.ui.pantalla === 'bitacora' && K.pBitacora ? ['bitacora', 'Registro clínico', K.pBitacora] : K.ui.pantalla === 'foco' && K.pFoco ? ['foco', 'Jugadores foco', K.pFoco] : K.ui.pantalla === 'temporada' && K.pTemporada ? ['temporada', 'Nueva temporada', K.pTemporada] : K.PANTALLAS.find((p) => p[0] === K.ui.pantalla) || K.PANTALLAS[0];
    const y = window.scrollY;
    document.getElementById('view').innerHTML = K.ui.cat ? pant[2]() : K.rol === 'tecnico' ? K.inicioTecnico() : K.inicioHTML();
    K.escalar();
    window.scrollTo(0, y);
    if (K._armar) { const a = K._armar; K._armar = null; K.armarInforme(a); } else if (armadoId && listoRes) { armadoId++; listoRes(false); listoRes = null; } // otra pantalla: se cancela el armado en curso
    if (K.postRender) K.postRender();
  };
  K.refrescar = () => K.render();
  K.escalar = function () {
    document.querySelectorAll('.vista-wrap').forEach((w) => {
      const c = w.querySelector('.vista-paginas');
      const s = Math.min(1, (w.clientWidth - 16) / 816);
      c.style.zoom = s > 0 ? s : 1;
    });
  };
  window.addEventListener('resize', () => K.escalar());

  document.addEventListener('click', (ev) => {
    const nav = ev.target.closest('[data-nav]');
    if (nav) { K.ui.pantalla = nav.dataset.nav; if (K.ui.pantalla !== 'jugadores') K.ui.jugadorId = null; if (K.ui.pantalla !== 'calendario') { K.ui.partidoId = null; K.ui.torneoId = null; } K.render(); window.scrollTo(0, 0); return; }
    const reg = ev.target.closest('[data-reg]');
    if (reg && !ev.target.closest('[data-acc]')) { K.acciones.reg(reg); return; }
    const a = ev.target.closest('#view [data-acc]');
    if (a && K.acciones[a.dataset.acc]) K.acciones[a.dataset.acc](a, ev);
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target;
    if (!K.state || !t.closest('#view')) return;
    if (t.dataset.accChange && K.acciones[t.dataset.accChange]) return K.acciones[t.dataset.accChange](t, ev);
    const inf = K.inf();
    // conclusiones, objetivos y firma se guardan en el año del período que se está viendo
    const destino = (o, c) => (K.CAMPOS_ANIO.includes(c) ? K.textosAnio(o, K.anioVista(), true) : o);
    if (t.dataset.infT) { K.textoCatEscribir(inf, K.anioVista(), t.dataset.infT, K.catTexto(), t.value); K.guardar(); K.render(); return; }
    if (t.dataset.inf) { destino(inf, t.dataset.inf)[t.dataset.inf] = t.value; K.guardar(); K.render(); return; }
    if (t.dataset.infG) { const b = K.informeGrupo(K.GRUPOS[0]); destino(b, t.dataset.infG)[t.dataset.infG] = t.value; K.guardar(); K.render(); return; }
    if (t.dataset.campo) { const j = K.jugador(inf, K.ui.jugadorId); (t.dataset.campo === 'comentarios' ? K.textosJugador(inf, j, K.anioVista(), true) : j)[t.dataset.campo] = t.value; K.guardar(); K.render(); return; }
    if (t.dataset.extra) { const j = K.jugador(inf, K.ui.jugadorId); j.extras = j.extras || {}; j.extras[t.dataset.extra] = t.type === 'checkbox' ? t.checked : t.value; K.guardar(); K.render(); return; }
    if (t.dataset.importar !== undefined && t.files && t.files[0]) {
      const f = t.files[0];
      f.text().then((txt) => K.importarArchivo(txt, (msg) => guardar(msg)));
      t.value = '';
    }
  });
  document.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.matches && t.matches('textarea[data-inf-t="conclusiones"],textarea[data-inf-t="objetivos"],textarea[data-inf-g="conclusionesTodas"],textarea[data-inf-g="objetivosTodas"]')) { const av = t.parentNode.querySelector('.cap-aviso'); if (av) av.hidden = K.textoCabe(t.value); }
    if (t.dataset && t.dataset.accInput && K.acciones[t.dataset.accInput]) K.acciones[t.dataset.accInput](t, ev);
  });
})();

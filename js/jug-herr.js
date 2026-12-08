/* Herramientas de jugadores (v1.9.49): unir dos fichas repetidas, separar nombres y apellidos, y miniaturas livianas para las listas.
   Nada se hace solo: cada herramienta muestra lo que va a cambiar y pide confirmación. */
(function () {
  const K = window.K;
  const e = K.esc;
  const pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;

  /* ======================= MINIATURAS ======================= */
  // La lista de jugadores muestra una copia chica (≈220 px, nítida incluso en pantallas de alta densidad) de la foto; la ficha y el informe siguen usando la foto original, sin recortes ni pérdida de calidad.
  const mini = new Map(), enCola = new Set();
  const llave = (j) => `${j.id}:${String(j.foto || '').length}`;
  K.miniSync = (j) => (j && j.foto && mini.get(llave(j))) || '';
  K.imgMini = (j) => { const m = K.miniSync(j); return m ? `<img src="${e(m)}" alt="">` : `<img data-mid="${e(j.id)}" alt="">`; };
  const hacer = (j) => new Promise((ok) => {
    const im = new Image();
    im.onload = () => {
      try {
        const lado = 220, r = Math.min(1, lado / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.naturalWidth * r)); c.height = Math.max(1, Math.round(im.naturalHeight * r));
        const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        // reducción en dos pasos: se ve más nítida que reducir de golpe
        if (r < 0.5) { const m = document.createElement('canvas'); m.width = Math.round(im.naturalWidth * Math.sqrt(r)); m.height = Math.round(im.naturalHeight * Math.sqrt(r)); const gm = m.getContext('2d'); gm.imageSmoothingQuality = 'high'; gm.drawImage(im, 0, 0, m.width, m.height); g.drawImage(m, 0, 0, c.width, c.height); } else g.drawImage(im, 0, 0, c.width, c.height);
        ok(c.toDataURL('image/jpeg', 0.92));
      } catch (x) { ok(''); }
    };
    im.onerror = () => ok('');
    im.src = j.foto;
  });
  let ocupado = false;
  K.pintarMinis = async function () {
    if (ocupado) return; ocupado = true;
    try {
      for (const im of Array.from(document.querySelectorAll('img[data-mid]'))) {
        const gl = K.jugadorGlobal(im.getAttribute('data-mid')); if (!gl || !gl.j.foto) continue;
        const k = llave(gl.j);
        if (!mini.has(k)) { if (enCola.has(k)) continue; enCola.add(k); const m = await hacer(gl.j); enCola.delete(k); mini.set(k, m || gl.j.foto); }
        if (im.isConnected) { im.src = mini.get(k); im.removeAttribute('data-mid'); }
      }
    } finally { ocupado = false; }
  };
  const r0 = K.render;
  K.render = function () { const o = r0.apply(this, arguments); setTimeout(() => { try { K.pintarMinis(); } catch (x) { /* nada */ } }, 0); return o; };

  /* ======================= UNIR JUGADORES ======================= */
  const NO_TOCAR = ['jugadores', 'partidos', 'torneos'];
  const todos = () => { const out = []; K.state.informes.forEach((inf) => (inf.jugadores || []).forEach((j) => out.push({ j, inf }))); return out.sort((a, b) => (a.j.nombre || '').localeCompare(b.j.nombre || '', 'es')); };
  const rotulo = (j) => `${j.nombre}${K.inscrito(j) ? '' : ' (archivado)'} · ${j.categoria || 'sin categoría'}${j.nacimiento ? ' · ' + j.nacimiento : ''}`;
  const cuenta = (id) => {
    const r = { n: 0, partes: [] };
    K.state.informes.forEach((inf) => {
      Object.keys(inf).forEach((k) => { if (!Array.isArray(inf[k]) || NO_TOCAR.includes(k)) return; const n = inf[k].filter((x) => x && x.jugadorId === id).length; if (n) { r.n += n; r.partes.push(`${n} ${k}`); } });
      (inf.partidos || []).forEach((p) => { if ((p.minutos && p.minutos[id] != null) || (p.citados || []).includes(id) || (p.incidencias || []).some((x) => x.jugadorId === id)) { r.n++; r.partes.push('1 partido'); } });
    });
    return r;
  };
  const RELLENAR = ['nombres', 'apellido1', 'apellido2', 'nacimiento', 'posicion', 'pierna', 'foto', 'ingreso', 'comentarios', 'excepcion', 'excepcionTipo', 'excepcionNota', 'catMenor'];

  // Pasa todo lo del duplicado al jugador que se queda y elimina la ficha repetida. Si algo falla, deja todo como estaba.
  K.unirJugadores = (keepId, dupId) => {
    const a = K.jugadorGlobal(keepId), b = K.jugadorGlobal(dupId);
    if (!a || !b || keepId === dupId) return { ok: false };
    const snap = JSON.stringify(K.state.informes), g0 = K.guardar; K.guardar = () => {};
    const res = { ok: true, movidos: 0, repetidos: 0 };
    try {
      const movidos = [];
      K.state.informes.forEach((inf) => {
        Object.keys(inf).forEach((k) => {
          if (!Array.isArray(inf[k]) || NO_TOCAR.includes(k)) return;
          const mios = inf[k].filter((x) => x && x.jugadorId === keepId);
          inf[k].forEach((x) => {
            if (!x || x.jugadorId !== dupId) return;
            if (k === 'antecedentes' && inf[k].some((y) => y && y !== x && y.jugadorId === keepId)) { const y = inf[k].find((z) => z && z !== x && z.jugadorId === keepId); Object.keys(x).forEach((c) => { if (y[c] === undefined || y[c] === '') y[c] = x[c]; }); x._dup = true; res.repetidos++; return; }
            if (k === 'asistencias' && mios.some((y) => y.fecha === x.fecha && (y.sub || '') === (x.sub || ''))) { x._dup = true; res.repetidos++; return; }
            x.jugadorId = keepId; movidos.push({ inf, k, x }); res.movidos++;
          });
          inf[k] = inf[k].filter((x) => !(x && x._dup));
        });
        (inf.partidos || []).forEach((p) => {
          if (p.minutos && p.minutos[dupId] != null) { if (p.minutos[keepId] == null) p.minutos[keepId] = p.minutos[dupId]; delete p.minutos[dupId]; res.movidos++; }
          if (Array.isArray(p.citados) && p.citados.includes(dupId)) { p.citados = p.citados.filter((x) => x !== dupId); if (!p.citados.includes(keepId)) p.citados.push(keepId); }
          (p.incidencias || []).forEach((x) => { if (x.jugadorId === dupId) { x.jugadorId = keepId; res.movidos++; } });
        });
        (inf.torneos || []).forEach((t) => {
          if (!Array.isArray(t.inscritos)) return;
          const tiene = t.inscritos.some((x) => x.id === keepId);
          t.inscritos = tiene ? t.inscritos.filter((x) => x.id !== dupId) : t.inscritos.map((x) => (x.id === dupId ? Object.assign({}, x, { id: keepId }) : x));
        });
      });
      // lo que estaba en otro informe viaja con el jugador que se queda
      if (a.inf !== b.inf) movidos.forEach(({ inf, k, x }) => { if (inf === a.inf) return; inf[k] = inf[k].filter((y) => y !== x); (a.inf[k] = a.inf[k] || []).push(x); });
      const A = a.j, B = b.j;
      if (K.sinApellidos(A) && !K.sinApellidos(B)) ['nombre', 'nombres', 'apellido1', 'apellido2'].forEach((c) => { if (B[c]) A[c] = B[c]; });
      RELLENAR.forEach((c) => { if ((A[c] === undefined || A[c] === '' || A[c] === null) && B[c] !== undefined && B[c] !== '') A[c] = B[c]; });
      if (!K.inscrito(A) && K.inscrito(B)) { /* el que queda sigue archivado: se avisa en el resumen */ res.avisoArchivo = true; }
      K.quitarJugador(dupId, keepId);
      K.guardar = g0; K.guardar();
      return res;
    } catch (er) {
      K.guardar = g0;
      const ant = JSON.parse(snap); K.state.informes.splice(0, K.state.informes.length, ...ant.map(K.normalizar));
      return { ok: false, error: String(er && er.message || er) };
    }
  };

  // Dos palabras «iguales»: idénticas o con una sola letra distinta (tildes ya ignoradas), por ejemplo «Covarrubia» y «Covarrubias».
  const parecido = (a, b) => {
    if (a === b) return true; if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
    if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
    const [c, l] = a.length < b.length ? [a, b] : [b, a]; return c.slice(i) === l.slice(i + 1);
  };
  const sugeridos = () => {
    const out = [], L = todos(), toks = (x) => K.norm(x).split(' ').filter(Boolean);
    for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) {
      const A = L[i].j, B = L[k].j; if (!A.nacimiento || String(A.nacimiento).slice(0, 4) !== String(B.nacimiento || '').slice(0, 4)) continue;
      const a = toks(A.nombre), b = toks(B.nombre), c = a.length <= b.length ? a : b, l = a.length <= b.length ? b : a;
      if (c.length >= 2 && c.every((t) => l.some((u) => parecido(t, u)))) out.push([A, B]);
    }
    return out;
  };

  const nReg = (j) => cuenta(j.id).n;
  // De cada par, se propone quedarse con el que tiene los apellidos y más registros.
  const paraUnir = () => sugeridos().map(([A, B]) => { const pa = (K.sinApellidos(A) ? 0 : 1000) + nReg(A), pb = (K.sinApellidos(B) ? 0 : 1000) + nReg(B); return pa >= pb ? [A, B] : [B, A]; });
  K.nPosiblesRepetidos = () => (K.state && K.state.informes ? paraUnir().length : 0);
  K.formUnir = function (previo, previoDup) {
    const L = todos(), opts = (sel) => `<option value="">Elegir…</option>${L.map(({ j }) => `<option value="${e(j.id)}"${j.id === sel ? ' selected' : ''}>${e(rotulo(j))}</option>`).join('')}`;
    const sug = sugeridos();
    K.modal({
      titulo: 'Unir jugadores',
      cuerpo: `<p class="suave" style="margin:0 0 10px">Si un jugador quedó dos veces, elige cuál se queda y cuál es el repetido. Todo lo del repetido (lesiones, atenciones, asistencias, seguro, partidos, torneos y Jugadores foco) pasa al que se queda, y la ficha repetida se elimina. Los datos que le falten al que se queda se completan con los del repetido.</p>
        ${sug.length ? `<div class="aviso" style="margin-bottom:10px"><b>Posibles repetidos</b> (mismo año de nacimiento y nombres parecidos):<div class="lista" style="margin-top:6px">${sug.slice(0, 8).map(([A, B], i) => `<button type="button" class="btn sec chico" style="margin:0 6px 6px 0;text-align:left" data-un-sug="${i}">${e(A.nombre)} ⇄ ${e(B.nombre)}</button>`).join('')}</div></div>` : ''}
        <label class="campo"><span>Jugador que se queda</span><select name="keep">${opts(previo)}</select></label>
        <label class="campo"><span>Jugador repetido (se elimina)</span><select name="dup">${opts(previoDup)}</select></label>
        <div data-un-res class="suave" style="margin-top:6px"></div>`,
      alMontar: (m, hoja) => {
        const kS = hoja.querySelector('[name=keep]'), dS = hoja.querySelector('[name=dup]'), res = hoja.querySelector('[data-un-res]');
        const pinta = () => {
          const d = dS.value, k = kS.value; if (!d || !k) { res.textContent = ''; return; }
          if (d === k) { res.textContent = 'Elige dos jugadores distintos.'; return; }
          const c = cuenta(d), A = K.jugadorGlobal(k), B = K.jugadorGlobal(d);
          res.innerHTML = `Pasarán a <b>${e(A.j.nombre)}</b>: ${c.n ? e(c.partes.join(', ')) : 'sin registros'}.${A.inf !== B.inf ? ' Están en informes distintos: los registros viajan con el que se queda.' : ''}`;
        };
        kS.addEventListener('change', pinta); dS.addEventListener('change', pinta);
        pinta();
        hoja.addEventListener('click', (ev) => { const b = ev.target.closest('[data-un-sug]'); if (!b) return; const [A, B] = sug[Number(b.dataset.unSug)]; kS.value = A.id; dS.value = B.id; pinta(); });
      },
      botones: [{ txt: 'Cancelar', cls: 'sec' }, { txt: 'Unir', cls: 'peligro', fn: (m, hoja) => {
        const d = K.datos(hoja);
        if (!d.keep || !d.dup) { K.aviso('Elige los dos jugadores', true); return false; }
        if (d.keep === d.dup) { K.aviso('Elige dos jugadores distintos', true); return false; }
        const A = K.jugadorGlobal(d.keep).j, B = K.jugadorGlobal(d.dup).j, c = cuenta(d.dup);
        setTimeout(() => K.confirmarEscribiendo('unir', `Se unirá «${B.nombre}» con «${A.nombre}»: ${c.n ? 'pasan ' + c.partes.join(', ') + ' y ' : ''}se elimina la ficha de «${B.nombre}». No se puede deshacer.`, 'Unir', () => {
          const r = K.unirJugadores(A.id, B.id);
          if (!r.ok) { K.aviso('No se pudo unir: ' + (r.error || 'revisa los jugadores') + '. No se cambió nada.', true); return; }
          K.ui.jugadorId = null; K.render(); K.aviso(`Listo: ${B.nombre} quedó unido con ${A.nombre}${r.movidos ? ` (${pl(r.movidos, 'registro pasó', 'registros pasaron')})` : ''}`);
        }, true), 50);
      } }]
    });
  };

  /* ======================= SEPARAR NOMBRES Y APELLIDOS ======================= */
  const pendSep = () => todos().filter(({ j }) => K.sinApellidos(j) && String(j.nombre || '').trim().split(/\s+/).length >= 2 && !/(^|\s)\.(\s|$)/.test(j.nombre));
  const sugerir = (nombre) => {
    const w = String(nombre || '').trim().split(/\s+/);
    if (w.length === 2) return { nombres: w[0], apellido1: w[1], apellido2: '' };
    if (w.length === 3) return { nombres: w[0], apellido1: w[1], apellido2: w[2] };
    return { nombres: w.slice(0, w.length - 2).join(' '), apellido1: w[w.length - 2], apellido2: w[w.length - 1] };
  };
  K.nSeparar = () => pendSep().length;
  K.formSeparar = function () {
    const L = pendSep();
    if (!L.length) { K.aviso('Todos los jugadores ya tienen nombres y apellidos separados'); return; }
    const fila = ({ j }, i) => { const s = sugerir(j.nombre); return `<div class="card" style="margin:0 0 8px;padding:8px 10px"><label class="check"><input type="checkbox" data-sep-on="${i}" checked><span><b>${e(j.nombre)}</b> <small class="suave">${e(j.categoria || '')}</small></span></label>
      <div class="grid3" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px;margin-top:6px">
        <label class="campo" style="margin:0"><span>Nombres</span><input type="text" data-sep="${i}" data-c="nombres" value="${e(s.nombres)}" autocomplete="off"></label>
        <label class="campo" style="margin:0"><span>1.er apellido</span><input type="text" data-sep="${i}" data-c="apellido1" value="${e(s.apellido1)}" autocomplete="off"></label>
        <label class="campo" style="margin:0"><span>2.º apellido</span><input type="text" data-sep="${i}" data-c="apellido2" value="${e(s.apellido2)}" autocomplete="off"></label></div></div>`; };
    K.modal({
      titulo: 'Separar nombres y apellidos',
      cuerpo: `<p class="suave" style="margin:0 0 10px">Estos jugadores tienen todo el nombre en un solo campo. La app propone cuál parte son los nombres y cuáles los apellidos (se asumen los <b>dos últimos</b> como apellidos). <b>Revisa y corrige</b>: no cambia nada hasta que toques «Aplicar».</p>${L.map(fila).join('')}`,
      botones: [{ txt: 'Cancelar', cls: 'sec' }, { txt: 'Aplicar', fn: (m, hoja) => {
        let n = 0;
        L.forEach(({ j }, i) => {
          if (!hoja.querySelector(`[data-sep-on="${i}"]`).checked) return;
          const v = (c) => String(hoja.querySelector(`[data-sep="${i}"][data-c="${c}"]`).value || '').trim();
          const nom = K.nombrePropio(v('nombres')), a1 = K.nombrePropio(v('apellido1'), true), a2 = K.nombrePropio(v('apellido2'), true);
          if (!nom || !a1) return;
          Object.assign(j, { nombres: nom, apellido1: a1, apellido2: a2, nombre: [nom, a1, a2].filter(Boolean).join(' ') }); n++;
        });
        if (!n) { K.aviso('No quedó ningún jugador marcado con nombre y primer apellido', true); return false; }
        K.guardar(); K.render(); K.aviso(`Listo: ${pl(n, 'jugador separado', 'jugadores separados')}`);
      } }]
    });
  };

  /* ======================= TARJETA EN AJUSTES ======================= */
  K.tarjetaJugadoresHerr = () => {
    if (!K.puedeEditar || !K.puedeEditar()) return '';
    const n = K.nSeparar();
    return `<div class="card"><h2>Herramientas de jugadores</h2>
      ${(() => { const pares = paraUnir(); return pares.length ? `<div class="aviso" style="margin-bottom:8px"><b>${pl(pares.length, 'posible jugador repetido', 'posibles jugadores repetidos')}</b> (mismo año de nacimiento y nombres parecidos). Revisa cada uno y únelos si son la misma persona:
        ${pares.slice(0, 8).map(([A, B], i) => `<div class="fila sb gap wrap" style="margin-top:6px"><span><b>${e(A.nombre)}</b> ⇄ ${e(B.nombre)} <small class="suave">${e(A.categoria || '')} · ${e(String(A.nacimiento || ''))}</small></span><button type="button" class="btn sec chico" data-acc="unirPar" data-a="${e(A.id)}" data-b="${e(B.id)}">Revisar y unir</button></div>`).join('')}${pares.length > 8 ? `<p class="suave" style="margin:6px 0 0">…y ${pares.length - 8} más (están en «Unir jugadores»).</p>` : ''}</div>` : ''; })()}
      ${n ? `<div class="aviso" style="margin-bottom:8px"><b>${pl(n, 'jugador tiene', 'jugadores tienen')} el nombre y los apellidos juntos.</b> Puedes separarlos con calma, revisando cada uno.</div>` : ''}
      <p class="sub">Unir fichas repetidas y ordenar nombres y apellidos. Siempre muestran qué va a cambiar y piden confirmación.</p>
      <div class="fila gap wrap"><button type="button" class="btn sec" data-acc="unirJug">Unir jugadores</button><button type="button" class="btn sec" data-acc="separarJug">Separar nombres y apellidos${n ? ` (${n})` : ''}</button></div></div>`;
  };
  Object.assign(K.acciones, {
    unirJug() { K.formUnir(); },
    unirPar(el) { K.formUnir(el.dataset.a, el.dataset.b); },
    unirDesdeFicha(el) { K.formUnir(el && el.dataset ? el.dataset.id : ''); },
    separarJug() { K.formSeparar(); }
  });
})();

/* Bienestar · informes (v1.9.58): informe diario (wellness, TQR, RPE) e informe de carga agudo : crónico (ACWR), en PDF y en JPG.
   Se dibujan como páginas HTML con estilos «bnr-*» (css/report.css) y salen por el mismo motor de PDF de la app. */
(function () {
  const K = window.K, C = K.bnc, B = K.bn, e = K.esc;
  const CATS = [15, 16, 18, 20];
  const coma = (x, d) => (x == null || !Number.isFinite(x) ? '-' : Number(x).toFixed(d == null ? 2 : d).replace('.', ','));
  const miles = (n) => (n == null || !Number.isFinite(n) ? '-' : Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'));
  const media = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const cel = (t, st, cls) => `<td${cls ? ` class="${cls}"` : ''}${st ? ` style="${st}"` : ''}>${t}</td>`;
  const nomLista = (a, f) => a.map((x) => `<b>${e(f ? f(x) : x)}</b>`).join(', ');
  const dowTxt = (f) => ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'][C.dow(f)] + ' ' + C.fmtCorto(f);
  const dowLista = (fs) => fs.map(dowTxt).join(', ');

  // Mide cuánto alto ocupa un HTML con el ancho dado (para dimensionar la página).
  function medir(html, w) {
    const d = document.createElement('div'); d.style.cssText = `position:absolute;left:-99999px;top:0;width:${w}px;visibility:hidden`; d.innerHTML = html; document.body.appendChild(d);
    const h = d.firstElementChild ? Math.ceil(d.firstElementChild.getBoundingClientRect().height) : d.offsetHeight; d.remove(); return h;
  }
  // Vista previa en pantalla, ajustada al ancho.
  function vistaPrevia(htmls, w, titulo, bajar) {
    const z = Math.min(1, (Math.min(window.innerWidth, 900) - 60) / w);
    K.modal({
      titulo: titulo,
      cuerpo: `<div class="bn-prev" style="overflow:auto;max-height:68vh;background:#6f7a74;padding:8px;border-radius:10px"><div style="zoom:${z}">${htmls.map((h) => `<div style="width:${w}px;margin:0 auto 12px;background:#fff">${h}</div>`).join('')}</div></div>`,
      botones: [{ txt: 'Cerrar', cls: 'sec' }, { txt: 'Descargar JPG', cls: 'sec', fn: () => bajar('jpg') }, { txt: 'Descargar PDF', fn: () => bajar('pdf') }]
    });
  }
  const salir = (htmls, titulo, tam, fmt) => (fmt === 'jpg' ? K.pdf.imagenes(htmls, titulo, tam) : K.pdf.paginas(htmls, titulo, tam));

  /* ======================= INFORME DIARIO ======================= */
  const col1 = (v) => (v === 3 ? '#fff0a8' : v === 2 ? '#ffc98a' : v === 1 ? '#f28b82' : '');
  const col2 = (v) => (v != null && v <= 2 ? '#ffc98a' : '');
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

  function filasDiarias(fecha, cat) {
    const ayer = C.suma(fecha, -1), pl = C.plantel(cat, fecha, B.datos), nom = C.nombresTabla(pl);
    return pl.map((j, i) => {
      const r = C.reg(B.datos, fecha, j.id) || {}, r1 = C.reg(B.datos, ayer, j.id) || {}, w = C.estadoW(r);
      const min = r1.rpe != null || r1.min != null ? C.minutosDe(B.datos, ayer, j.id, cat) : null, rpe = num(r1.rpe), tqr = num(r.tqr);
      const fh = (r.w && r.w.fuera) || (r1.r && r1.r.fuera);
      return { n: i + 1, j, nombre: nom[j.id], r, w, rpe, min, ua: C.ua(rpe, min), tqr, idx: tqr != null && rpe ? tqr / rpe : null, obsAy: r1.rObs || '', fh, sc: C.score(r) };
    });
  }
  function tablaDiaria(fecha, cat) {
    const filas = filasDiarias(fecha, cat), cr = C.crit();
    const sc = (x) => (x.sc.total == null ? '-' : x.sc.total);
    const nivSc = (v) => (v == null ? -1 : v >= cr.score[0] ? 0 : v >= cr.score[1] ? 1 : v >= cr.score[2] ? 2 : v >= cr.score[3] ? 3 : 4);
    const nivTq = (v) => (v == null ? -1 : v >= cr.tqr[0] ? 0 : v >= cr.tqr[1] ? 1 : v >= cr.tqr[2] ? 2 : v >= cr.tqr[3] ? 3 : 4);
    const colN = (n) => (n >= 0 ? C.ESTADOS[n].col : '');
    const cuerpo = filas.map((x) => {
      const inc = x.w.est.k === 'incierto', r = x.r;
      const f = (k, fn) => cel(num(r[k]) != null ? r[k] : '-', fn(r[k]) ? `background:${fn(r[k])}` : '', 'c');
      const mol = C.tieneMolestia(r.obs);
      return `<tr${inc ? ' class="inc"' : ''}>${cel(x.n, '', 'c')}${cel(`<b>${e(x.nombre)}</b>`, '', 'nom')}${f('s', col1)}${f('f', col1)}${f('d', col1)}${f('e', col2)}${f('a', col2)}
        ${cel(sc(x), nivSc(x.sc.total) >= 0 ? `background:${colN(nivSc(x.sc.total))}` : '', 'c')}${cel(e(r.obs || '-'), mol ? 'background:#ffc98a' : '', 'obs')}${cel(e(x.obsAy || '-'), '', 'obs')}
        ${cel(x.tqr != null ? x.tqr : '-', nivTq(x.tqr) >= 0 ? `background:${colN(nivTq(x.tqr))}` : '', 'c')}${cel(x.rpe != null ? x.rpe : '-', x.rpe != null && x.rpe >= 9 ? 'background:#ffc98a' : '', 'c')}
        ${cel(x.idx != null ? coma(x.idx, 1) : '-', '', 'c')}${cel(x.min != null ? x.min : '-', '', 'c')}${cel(x.ua != null ? x.ua : '-', '', 'c')}
        ${cel(`<b>${e(x.w.est.t)}</b>`, `background:${x.w.est.col};color:${x.w.est.tx}`, 'c est')}${cel(e(x.w.motivo), '', 'mot')}${cel(x.fh ? 'FH' : '', '', 'c')}</tr>`;
    }).join('');
    const resp = filas.filter((x) => x.sc.n > 0 || x.tqr != null), alerta = filas.filter((x) => (x.w.nivel != null && x.w.nivel >= 2) || C.tieneMolestia(x.r.obs));
    const m = (fn) => { const v = filas.map(fn).filter((x) => x != null); return v.length ? media(v) : null; };
    const prom = `<tr class="prom"><td></td><td><b>PROMEDIO</b></td>${['s', 'f', 'd', 'e', 'a'].map((k) => `<td class="c">${coma(m((x) => num(x.r[k])), 1)}</td>`).join('')}<td class="c">${coma(m((x) => x.sc.total), 1)}</td>
      <td colspan="2" class="c"><b>${resp.length} de ${filas.length} respondieron</b></td><td class="c">${coma(m((x) => x.tqr), 1)}</td><td class="c">${coma(m((x) => x.rpe), 1)}</td><td class="c">${coma(m((x) => x.idx), 1)}</td><td class="c">${coma(m((x) => x.min), 0)}</td><td class="c">${coma(m((x) => x.ua), 0)}</td>
      <td colspan="3" class="c"><b>${alerta.length} en alerta</b></td></tr>`;
    return `<div class="bnr-cat"><div class="bnr-cat-t">SUB ${cat}</div><table class="bnr-t bnr-d"><thead><tr><th>Nº</th><th>JUGADOR</th><th>SUEÑO</th><th>FATIGA</th><th>DOLOR MUSC.</th><th>ESTRÉS</th><th>ÁNIMO</th><th>SCORE<br><small>(máx 25)</small></th><th>OBS. HOY</th><th>OBS. AYER</th><th>TQR<br><small>(máx 10)</small></th><th>RPE<br><small>(-1D)</small></th><th>ÍNDICE<br><small>TQR/RPE</small></th><th>MIN</th><th>UA</th><th>ESTADO</th><th>MOTIVO</th><th>MARCA</th></tr></thead><tbody>${cuerpo}${prom}</tbody></table></div>`;
  }
  function paginaDiaria(fecha, cats) {
    const d = B.datos[fecha], ayer = C.suma(fecha, -1), ets = cats.map((c) => C.etiquetaTxt(d, c)), et = ets.every((x) => x === ets[0]) ? ets[0] : cats.map((c, i) => (ets[i] ? 'Sub ' + c + ' ' + ets[i] : '')).filter(Boolean).join(' · ');
    return `<section class="bnr bnr-dia" style="width:1280px"><header class="bnr-h"><h1>${e(C.fmtLargo(fecha))}</h1><p>${et ? `<b>${e(et)}</b> · ` : ''}Wellness y TQR de hoy · RPE y minutos del día anterior (${e(C.fmtCorto(ayer))})</p></header>
      ${cats.map((c) => tablaDiaria(fecha, c)).join('')}
      <p class="bnr-pie">Sueño, fatiga y dolor: amarillo = 3, naranjo = 2, rojo = 1 · Estrés y ánimo: naranjo si es 2 o menos · RPE ≥ 9 en naranjo · FH = respondió fuera de horario · «-» = sin respuesta · Incierto = sin ninguna respuesta del día.</p></section>`;
  }
  function catsDelDia(fecha) {
    const ayer = C.suma(fecha, -1), con = CATS.filter((c) => C.plantel(c, fecha, B.datos).length && ([fecha, ayer].some((f) => { const d = B.datos[f]; return d && Object.keys(d.ju || {}).some((id) => { const r = d.ju[id]; return Number(r.cat) === c || (!r.cat && C.jug(id) && Number(K.catEn(C.jug(id), f)) === c); }); })));
    return con.length ? con : CATS.filter((c) => C.plantel(c, fecha, B.datos).length);
  }
  function diarioAcc(fecha, fmt) {
    const cats = catsDelDia(fecha); if (!cats.length) { K.aviso('No hay jugadores para ese día', true); return; }
    const w = 1280, htmls = [], filas = cats.map((c) => C.plantel(c, fecha, B.datos).length);
    const total = filas.reduce((a, b) => a + b, 0);
    if (total <= 60) htmls.push(paginaDiaria(fecha, cats)); else cats.forEach((c) => htmls.push(paginaDiaria(fecha, [c])));
    const h = Math.max(...htmls.map((x) => medir(x, w))) + 8, titulo = `Informe diario Sub ${cats.join('-')} - ${C.fmt(fecha)}`;
    const pags = htmls.map((x) => x.replace('<section class="bnr bnr-dia" style="width:1280px"', `<section class="bnr bnr-dia" style="width:1280px;min-height:${h}px"`));
    if (fmt === 'ver') return vistaPrevia(pags, w, 'Informe diario', (f) => diarioAcc(fecha, f));
    return salir(pags, titulo, { w, h }, fmt);
  }

  /* ======================= INFORME DE CARGA (ACWR) ======================= */
  function etiquetaSemana(lun, cat) {
    for (let k = 0; k < 7; k++) { const x = C.etq(B.datos[C.suma(lun, k)], cat); if (x.label === 'MD') return x.rival ? 'vs ' + String(x.rival).toUpperCase() : 'con partido'; }
    return '';
  }
  function datosCarga(cat, lun) {
    const dom = C.suma(lun, 6), hoy = C.hoy();
    const enCurso = hoy >= lun && hoy <= dom, hasta = enCurso ? hoy : dom;
    const desde = C.suma(lun, -28), cr = C.crit();
    const plantel = C.plantelRango(cat, lun, dom, B.datos, cr);
    const nom = C.nombresTabla(plantel);
    let filas = plantel.map((j) => C.filaCarga(B.datos, j, lun, cat, hasta));
    // el jugador entra si tiene carga en alguna de las 5 semanas o si hoy está en el plantel de la categoría
    const conRegistro = (id) => { for (let f = desde; f <= dom; f = C.suma(f, 1)) { const d = B.datos[f]; if (d && d.ju && d.ju[id]) return true; } return false; };
    filas = filas.filter((x) => x.aguda > 0 || x.sem.some((s) => s.ua > 0) || conRegistro(x.j.id));
    filas.forEach((x, i) => { x.n = i + 1; x.nombre = nom[x.j.id]; });
    // promovidos / retirados que quedan fuera del análisis pero tenían carga reciente
    const fuera = [];
    C.todosJ().forEach((j) => {
      const est = j.estado || 'inscrito'; if (est === 'inscrito' && j.activo !== false) return;
      if (filas.some((x) => x.j.id === j.id)) return;
      const sal = (K.salidaDe && K.salidaDe(j)) || ''; if (!sal || sal < desde) return;
      const c = K.catEn ? K.catEn(j, sal) : K.catNum(j); if (Number(c) !== cat) return;
      fuera.push({ j, est, sal });
    });
    Object.keys(cr.fueraJ || {}).forEach((id) => { const j = C.jug(id); if (!j || filas.some((x) => x.j.id === id)) return; const c = K.catEn ? K.catEn(j, hasta) : K.catNum(j); if (Number(c) !== cat) return; if (!(conRegistro(id) || C.cargaSemana(B.datos, id, lun, cat).ua > 0 || [1, 2, 3, 4].some((k) => C.cargaSemana(B.datos, id, C.suma(lun, -7 * k), cat).ua > 0))) return; fuera.push({ j, est: 'manual', sal: '', motivo: cr.fueraJ[id] }); });
    const diasEntreno = C.diasEntreno(B.datos, lun, cat, hasta);
    return { cat, lun, dom, hasta, enCurso, filas, fuera, diasEntreno, cr, semRival: etiquetaSemana(lun, cat), sem: [4, 3, 2, 1].map((k) => ({ lun: C.suma(lun, -7 * k), rival: etiquetaSemana(C.suma(lun, -7 * k), cat) })) };
  }
  const tipoSemana = (D) => (D.enCurso ? 'curso' : D.semRival ? 'partido' : 'libre');
  const textoSemana = (D) => (D.enCurso ? 'semana en curso (a la fecha)' : D.semRival ? `semana ${D.semRival}` : 'semana libre de partido');
  const encabSemana = (D) => (D.enCurso ? 'SEMANA EN CURSO' : D.semRival ? 'SEMANA ' + D.semRival.toUpperCase() : 'SEMANA LIBRE DE PARTIDO');

  function tablaCarga(D) {
    const aguCol = tipoSemana(D) === 'curso' ? '#dff3e6' : '#fff4c2';
    const cab = `<thead><tr><th rowspan="2">Nº</th><th rowspan="2">JUGADOR</th><th colspan="4">CARGA SEMANAL (UA)</th><th colspan="3">AGUDA : CRÓNICA</th><th rowspan="2">ESTADO</th></tr>
      <tr>${D.sem.map((s, i) => `<th class="sm">S${i + 1}${s.rival ? ' ' + e(s.rival) : ''}<br>${e(C.fmtRango(s.lun, C.suma(s.lun, 6)))}</th>`).join('')}<th class="sm">AGUDA<br>${e(D.enCurso ? 'a la fecha' : D.semRival ? e(D.semRival) : 'sem. libre')}<br>${e(C.fmtRango(D.lun, D.dom))}</th><th class="sm">CRÓNICA<br>prom. 4 sem.</th><th class="sm">ACWR</th></tr></thead>`;
    const filas = D.filas.map((x) => {
      const marcas = (x.excluidas ? '†' : '') ;
      const ast = x.faltan.length && x.est.k !== 'sin' ? ' *' : '';
      const curso = D.enCurso ? ` · ${x.diasReg}/7` : '';
      return `<tr>${cel(x.n, '', 'c')}${cel(`<b>${e(x.nombre)}</b>${marcas ? `<sup>${marcas}</sup>` : ''}`, '', 'nom')}${x.sem.map((s) => cel(s.ua > 0 ? miles(s.ua) : '-', '', 'n')).join('')}${cel(`<b>${x.aguda > 0 ? miles(x.aguda) : '-'}</b>`, `background:${aguCol}`, 'n')}${cel(x.cronica != null ? miles(x.cronica) : '-', '', 'n')}${cel(`<b>${x.acwr != null ? coma(x.acwr, 2) : '-'}</b>`, `color:${x.est.tx}`, 'c')}${cel(`<b>${e(x.est.t)}${ast}${e(curso)}</b>`, `background:${x.est.col};color:${x.est.tx}`, 'c est')}</tr>`;
    }).join('');
    const col = (fn) => { const v = D.filas.map(fn).filter((q) => q != null && q > 0); return v.length ? media(v) : null; };
    const aw = D.filas.map((x) => x.acwr).filter((v) => v != null), pa = media(aw);
    const prom = `<tr class="prom"><td></td><td><b>PROMEDIO</b></td>${[0, 1, 2, 3].map((i) => `<td class="n"><b>${miles(col((x) => x.sem[i].ua))}</b></td>`).join('')}<td class="n"><b>${miles(col((x) => x.aguda))}</b></td><td class="n"><b>${miles(col((x) => x.cronica))}</b></td><td class="c"><b>${pa != null ? coma(pa, 2) : '-'}</b></td><td></td></tr>`;
    const promo = D.fuera.map((o) => `<tr class="fuera"><td></td><td><b>${e(C.nombreBase(o.j))}</b><sup>◊</sup></td><td colspan="7" class="c">${e(o.est === 'manual' ? o.motivo : (K.nombreEstado ? K.nombreEstado(o.est) : o.est) + ' el ' + C.fmt(o.sal))}</td><td class="c est" style="background:#e3e6e4;color:#6b7785"><b>${o.est === 'promovido' || /promov/i.test(o.motivo || '') ? 'PROMOVIDO PROF.' : 'FUERA'}</b></td></tr>`).join('');
    return `<table class="bnr-t bnr-c">${cab}<tbody>${filas}${promo}${prom}</tbody></table>`;
  }
  function conteos(D) {
    const n = { baja: 0, optima: 0, alta: 0, riesgo: 0, sin: 0 }; D.filas.forEach((x) => { n[x.est.k]++; }); return n;
  }
  function chipsConteo(D) {
    const n = conteos(D), E = C.estadoAcwr;
    return `<div class="bnr-chips"><span style="background:${E(0).col};color:${E(0).tx}">Baja: ${n.baja}</span><span style="background:${E(1).col};color:${E(1).tx}">Óptima: ${n.optima}</span><span style="background:${E(1.4).col};color:${E(1.4).tx}">Alta: ${n.alta}</span><span style="background:${E(2).col};color:${E(2).tx}">Riesgo: ${n.riesgo}</span><span style="background:#e3e6e4;color:#6b7785">Sin ACWR: ${n.sin}</span></div>`;
  }

  /* ---- gráficos ---- */
  function svgAcwr(D, W, H) {
    const rows = D.filas, cr = D.cr.acwr, L = 40, R = 14, T = 26, Bt = 78, pw = W - L - R, ph = H - T - Bt;
    const vmax = Math.max(2.0, Math.ceil(Math.max(0, ...rows.map((x) => x.acwr || 0)) * 5 + 1) / 5), y = (v) => T + ph - (v / vmax) * ph;
    const bw = pw / Math.max(1, rows.length), out = [];
    out.push(`<rect x="${L}" y="${y(cr.alta)}" width="${pw}" height="${y(cr.baja) - y(cr.alta)}" fill="#e3f1e6"/>`);
    for (let g = 0; g <= vmax + 1e-6; g += 0.5) out.push(`<line x1="${L}" x2="${W - R}" y1="${y(g)}" y2="${y(g)}" stroke="#d9dfdb" stroke-width="1"/><text x="${L - 6}" y="${y(g) + 4}" font-size="11" text-anchor="end" fill="#55626a">${coma(g, 1)}</text>`);
    [[cr.baja, '#3b82c4'], [cr.alta, '#d9822b'], [cr.riesgo, '#c0392b']].forEach(([v, c]) => out.push(`<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="${c}" stroke-width="1.4" stroke-dasharray="5 4"/><text x="${W - R - 2}" y="${y(v) - 3}" font-size="11" text-anchor="end" fill="${c}" font-weight="700">${coma(v, 1)}</text>`));
    rows.forEach((x, i) => {
      const cx = L + bw * i + bw / 2, v = x.acwr, bh = v != null ? (v / vmax) * ph : 0, bwid = Math.max(6, bw * 0.66);
      out.push(`<rect x="${cx - bwid / 2}" y="${y(v || 0)}" width="${bwid}" height="${bh}" fill="${x.est.col}" stroke="#55626a" stroke-width="1"/>`);
      out.push(`<text x="${cx}" y="${y(v || 0) - 4}" font-size="10.5" text-anchor="middle" fill="#27322c">${v != null ? coma(v, 2) : 's/d'}</text>`);
      out.push(`<text transform="translate(${cx + 4},${H - Bt + 10}) rotate(-45)" font-size="11" text-anchor="end" fill="#27322c">${e(x.nombre)}</text>`);
    });
    out.push(`<line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" stroke="#55626a"/>`);
    out.push(`<text x="14" y="${T + ph / 2}" font-size="11.5" fill="#55626a" text-anchor="middle" transform="rotate(-90 14 ${T + ph / 2})">ACWR (aguda ÷ crónica)</text>`);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Inter, Arial, sans-serif">${out.join('')}</svg>`;
  }
  const COL_S = ['#d93025', '#f2b01e', '#5bb5e8', '#1a3d8f'];
  function svgSemanal(D, W, H) {
    const rows = D.filas, L = 46, R = 12, T = 34, Bt = 78, pw = W - L - R, ph = H - T - Bt, colA = tipoSemana(D) === 'curso' ? '#2e9e4f' : '#7b3fa0';
    const mx = Math.max(1000, ...rows.map((x) => Math.max(x.aguda, ...x.sem.map((s) => s.ua), x.cronica || 0))), vmax = Math.ceil(mx / 500) * 500, y = (v) => T + ph - (v / vmax) * ph;
    const gw = pw / Math.max(1, rows.length), bw = Math.max(2.5, (gw * 0.82) / 5), out = [];
    for (let g = 0; g <= vmax; g += 500) out.push(`<line x1="${L}" x2="${W - R}" y1="${y(g)}" y2="${y(g)}" stroke="#e1e6e3"/><text x="${L - 6}" y="${y(g) + 4}" font-size="11" text-anchor="end" fill="#55626a">${miles(g)}</text>`);
    rows.forEach((x, i) => {
      const x0 = L + gw * i + (gw - bw * 5) / 2;
      x.sem.concat([{ ua: x.aguda }]).forEach((s, k) => { const c = k < 4 ? COL_S[k] : colA; if (s.ua > 0) out.push(`<rect x="${x0 + bw * k}" y="${y(s.ua)}" width="${bw - 0.6}" height="${y(0) - y(s.ua)}" fill="${c}"/>`); });
      if (x.cronica) out.push(`<line x1="${x0 - 1}" x2="${x0 + bw * 5 + 1}" y1="${y(x.cronica)}" y2="${y(x.cronica)}" stroke="#111" stroke-width="2.6"/>`);
      out.push(`<text transform="translate(${L + gw * i + gw / 2 + 4},${H - Bt + 10}) rotate(-45)" font-size="11" text-anchor="end" fill="#27322c">${e(x.nombre)}</text>`);
    });
    out.push(`<line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" stroke="#55626a"/>`);
    out.push(`<text x="14" y="${T + ph / 2}" font-size="11.5" fill="#55626a" text-anchor="middle" transform="rotate(-90 14 ${T + ph / 2})">UA semanales</text>`);
    const leg = [['#111', 'Crónica (promedio)', 'line'], [COL_S[0], 'S1'], [COL_S[1], 'S2'], [COL_S[2], 'S3'], [COL_S[3], 'S4'], [colA, tipoSemana(D) === 'curso' ? 'Semana en curso' : 'Aguda']];
    let lx = L; leg.forEach(([c, t, k]) => { out.push(k ? `<line x1="${lx}" x2="${lx + 18}" y1="14" y2="14" stroke="${c}" stroke-width="3"/>` : `<rect x="${lx}" y="8" width="12" height="12" fill="${c}"/>`); out.push(`<text x="${lx + (k ? 22 : 16)}" y="18" font-size="11.5" fill="#27322c">${e(t)}</text>`); lx += (k ? 22 : 16) + t.length * 6.4 + 14; });
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Inter, Arial, sans-serif">${out.join('')}</svg>`;
  }

  /* ---- lectura general ---- */
  function lectura(D, notas) {
    const f = D.filas, ts = textoSemana(D), tipo = tipoSemana(D), li = [];
    const conAg = f.filter((x) => x.aguda > 0), conCr = f.filter((x) => x.cronica != null);
    const pAg = media(conAg.map((x) => x.aguda)), pCr = media(conCr.map((x) => x.cronica)), n = conteos(D);
    if (pAg != null && pCr) {
      li.push(`<b>Lectura general:</b> en la ${e(ts)} el grupo cargó en promedio <b>${miles(pAg)} UA</b>, y en las 4 semanas anteriores (carga crónica) el promedio fue <b>${miles(pCr)} UA</b> por semana. Es decir, la ${e(ts)} llegó al <b>${Math.round((pAg / pCr) * 100)} %</b> de la carga semanal habitual (${miles(pAg)} ÷ ${miles(pCr)}). Resultado por jugador: ${n.optima} en zona óptima, ${n.baja} en baja, ${n.alta} en alta y ${n.riesgo} en riesgo.${D.enCurso ? ' Al ser la semana en curso, los valores son «a la fecha» y suben a medida que se cargan los días.' : ''}`);
    } else li.push(`<b>Lectura general:</b> todavía no hay carga suficiente para comparar la ${e(ts)} con las semanas anteriores.`);
    const alt = f.filter((x) => x.est.k === 'alta' || x.est.k === 'riesgo').sort((a, b) => b.acwr - a.acwr);
    if (alt.length) li.push(`<b>Atención (carga alta/riesgo):</b> ${alt.map((x) => `<b>${e(x.nombre)}</b> (${coma(x.acwr, 2)}: ${miles(x.aguda)} vs ${miles(x.cronica)} UA)`).join('; ')}. Tuvieron en la ${e(ts)} más carga que su promedio; conviene cruzar con wellness/TQR y ajustar minutos o intensidad.`);
    const sinC = f.filter((x) => x.aguda === 0 && x.cronica != null);
    if (sinC.length) li.push(`<b>Sin carga en la ${e(ts)}:</b> ${nomLista(sinC, (x) => x.nombre)}. Confirmar si fue ausencia/lesión o falta de respuestas de RPE.`);
    const baj = f.filter((x) => x.est.k === 'baja' && x.aguda > 0);
    if (baj.length) li.push(`<b>Carga baja (ACWR &lt; ${coma(D.cr.acwr.baja, 1)}):</b> ${baj.map((x) => `<b>${e(x.nombre)}</b> (${coma(x.acwr, 2)})`).join(', ')}. ${tipo === 'libre' ? 'Esperable en una semana libre de partido; revisar solo si se busca mantener volumen.' : 'Revisar si corresponde a descarga planificada, lesión o falta de respuestas.'}`);
    const dag = f.filter((x) => x.excluidas);
    if (dag.length) li.push(`<b>† Crónica con semanas en 0 (excluidas del promedio):</b> ${nomLista(dag, (x) => x.nombre)}. Su crónica se calcula con menos semanas, interpretar con cautela.`);
    const sc = f.filter((x) => x.cronica == null);
    if (sc.length) li.push(`<b>Sin crónica:</b> ${nomLista(sc, (x) => x.nombre)} (sin carga en las 4 semanas anteriores).`);
    D.fuera.forEach((o) => li.push(`<b>◊ ${e(C.nombreBase(o.j))}:</b> ${e(o.est === 'manual' ? o.motivo : (K.nombreEstado ? K.nombreEstado(o.est) : o.est).toLowerCase() + ' el ' + C.fmt(o.sal))}. No cuenta como falta de respuesta ni en los promedios.`));
    String((notas && notas[D.cat]) || '').split('\n').map((t) => t.trim()).filter(Boolean).forEach((t) => li.push(`<b>‡</b> ${e(t)}`));
    return li;
  }
  function cajas(D) {
    const f = D.filas.filter((x) => x.sem), faltan = f.filter((x) => x.faltan.length && (x.aguda > 0 || x.cronica != null)), ok = f.filter((x) => !x.faltan.length && D.diasEntreno > 0 && x.aguda > 0);
    const dias = []; for (let k = 0; k < 7; k++) { const d = C.suma(D.lun, k); if (d <= D.hasta && C.hayEntreno(B.datos, d, D.cat)) dias.push(d); }
    let h = '';
    if (faltan.length) {
      h += `<div class="bnr-caja warn"><b>Jugadores sin RPE registrado en la ${e(textoSemana(D))}: ${faltan.length} de ${f.length}</b>
        <p>Días de entrenamiento (al menos un jugador respondió): ${e(dowLista(dias))}. Días en que nadie respondió se consideran sin entrenamiento y no cuentan.</p>
        <ul>${faltan.map((x) => `<li><b>${e(x.nombre)}:</b> ${x.faltan.length} de ${dias.length} días (${e(dowLista(x.faltan))})</li>`).join('')}</ul>
        <p>En estos jugadores la carga aguda está <b>subestimada</b> (faltan las UA de los días sin respuesta), por lo que su ACWR real podría ser mayor al mostrado.</p></div>`;
    }
    if (D.cr.caja100 && ok.length && dias.length) h += `<div class="bnr-caja bien"><b>Respondieron el 100 % de las encuestas de RPE: ${ok.length} de ${f.length}</b><p>Con RPE registrado en todos los días de entrenamiento de la semana (${dias.length} ${dias.length === 1 ? 'día' : 'días'}).</p><ul class="cols">${ok.map((x) => `<li><b>${e(x.nombre)}</b></li>`).join('')}</ul></div>`;
    return h;
  }

  function paginaCarga(D, notas, mesTitulo) {
    const w = 1200, titulo = `CARGA INTERNA · ÍNDICE AGUDO : CRÓNICO — ${encabSemana(D)} (${C.fmtRangoLargo(D.lun, D.dom)})`;
    const E = C.estadoAcwr, cr = D.cr.acwr;
    const sub = `Sub ${D.cat} · Carga crónica = promedio de las 4 semanas anteriores (${C.fmtCorto(C.suma(D.lun, -28))} al ${C.fmtCorto(C.suma(D.lun, -1))}, solo semanas con carga &gt; 0) · Carga aguda = ${e(textoSemana(D))} · ACWR = aguda ÷ crónica · UA = RPE × minutos`;
    const leyenda = `<div class="bnr-chips ley"><span style="background:${E(0).col};color:${E(0).tx}">BAJA &lt; ${coma(cr.baja, 1)}</span><span style="background:${E(1).col};color:${E(1).tx}">ÓPTIMA ${coma(cr.baja, 1)} – ${coma(cr.alta, 1)}</span><span style="background:${E(1.4).col};color:${E(1.4).tx}">ALTA &gt; ${coma(cr.alta, 1)}</span><span style="background:${E(2).col};color:${E(2).tx}">RIESGO &gt; ${coma(cr.riesgo, 1)}</span><span style="background:#e3f0e6;color:#55626a">s/d = sin datos / sin crónica</span></div>`;
    const lec = lectura(D, notas);
    return `<section class="bnr bnr-car" style="width:${w}px"><header class="bnr-h"><h1>${e(titulo)}</h1><p>${sub}</p></header>${leyenda}
      <div class="bnr-sec"><div class="bnr-sec-t">SUB ${D.cat}</div>${chipsConteo(D)}
        <div class="bnr-grid"><div class="bnr-izq">${tablaCarga(D)}</div><div class="bnr-der"><h3>ACWR por jugador · Sub ${D.cat}</h3>${svgAcwr(D, 560, 340)}<h3>Carga semanal por jugador · Sub ${D.cat}</h3>${svgSemanal(D, 560, 340)}</div></div>
        <div class="bnr-lec"><h3>INFORME SUB ${D.cat}</h3><ul>${lec.map((t) => `<li>${t}</li>`).join('')}</ul>${cajas(D)}</div></div>
      <p class="bnr-pie">* algún día sin RPE en la semana (ver recuadro amarillo) · † la crónica excluye semanas con carga 0 · ◊ promovido o fuera del plantel · Semanas lunes a domingo · Zonas editables en Bienestar → Opciones.</p></section>`;
  }
  function cargaPaginas(lun, cats, notas) {
    return cats.map((c) => datosCarga(c, lun)).filter((D) => D.filas.length || D.fuera.length).map((D) => paginaCarga(D, notas));
  }
  async function cargaAcc(lun, cats, fmt, notas) {
    const pags = cargaPaginas(lun, cats, notas);
    if (!pags.length) { K.aviso('No hay jugadores con carga en esa semana', true); return; }
    const w = 1200, h = Math.max(...pags.map((x) => medir(x, w))) + 8;
    const arr = pags.map((x) => x.replace(/<section class="bnr bnr-car" style="width:1200px"/, `<section class="bnr bnr-car" style="width:1200px;min-height:${h}px"`));
    const titulo = `Informe de carga Sub ${cats.join('-')} - semana ${C.fmtRango(lun, C.suma(lun, 6))}`;
    if (fmt === 'ver') return vistaPrevia(arr, w, 'Informe de carga', (f) => cargaAcc(lun, cats, f, notas));
    return salir(arr, titulo, { w, h }, fmt);
  }
  // Resumen corto para la pantalla (conteos por categoría).
  function resumenSemana(lun, cats) {
    return cats.map((c) => { const D = datosCarga(c, lun), n = conteos(D); return `<div class="bn-res2"><b>Sub ${c}</b> <span class="sub">${D.filas.length} jugadores · ${e(textoSemana(D))}</span>${chipsConteo(D)}</div>`; }).join('');
  }

  K.bnInf = { diarioAcc, cargaAcc, resumenSemana, datosCarga, filasDiarias, paginaDiaria, cargaPaginas, lectura, medir };
})();

/* Bienestar SW · página de los jugadores (v1.9.58).
   El jugador entra con su RUT (solo se envía una huella), responde el wellness y el RPE del día. No ve datos de nadie más. */
(function () {
  'use strict';
  var K = window.K, C = K.bnc, CFG = window.K_FIREBASE || {};
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var $app = document.getElementById('app'), $capa = document.getElementById('capa');
  var auth, db, FV, yo = null, estado = null, F = null, timer = null, ultimoVisto = 0, relojMal = false, ultimaLectura = 0;
  var LS = 'bn_jug', LSAV = 'bn_av_ok';
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var lsGet = function (k) { try { return localStorage.getItem(k); } catch (x) { return null; } };
  var lsSet = function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (x) { /* nada */ } };
  var hhmm = function () { var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); }; return p(d.getHours()) + ':' + p(d.getMinutes()); };
  var BORG = ['#2276ad', '#1b6aa3', '#175f93', '#7ab51d', '#58a82a', '#f0b400', '#f2a000', '#f07a1a', '#ee5a1a', '#c62828', '#b71c1c'];
  var BORG_TX = ['#fff', '#fff', '#fff', '#14260f', '#10200b', '#1c1200', '#1c1200', '#1c1200', '#1c1200', '#fff', '#fff'];   // texto oscuro sobre los colores claros: contraste ≥ 4,5
  var BORG_T = ['Reposo', 'Muy muy ligero', 'Muy ligero', 'Ligero', 'Algo pesado', 'Pesado', 'Más pesado', 'Muy pesado', 'Muy muy pesado', 'Máximo', 'Extremo'];
  var ITEMS = [
    ['s', 'Sueño', '¿Cómo dormiste anoche?', 'Muy mal', 'Excelente'],
    ['f', 'Fatiga', '¿Cómo está tu energía? (fatiga general)', 'Muy fatigado', 'Sin fatiga'],
    ['d', 'Dolor muscular', '¿Cuánto dolor muscular tienes?', 'Mucho dolor', 'Nada de dolor'],
    ['e', 'Estrés', '¿Cómo está tu nivel de estrés?', 'Muy estresado', 'Sin estrés'],
    ['a', 'Ánimo', '¿Cómo está tu ánimo?', 'Muy bajo', 'Muy bueno']
  ];
  var LEYENDA = '(especificar comentario, por ejemplo «dolor cuádriceps derecho debido a rodillazo recibido el día del partido»)';

  /* ---------- Firebase ---------- */
  function cargar(src) { return new Promise(function (ok, mal) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { mal(new Error('sdk')); }; document.head.appendChild(s); }); }
  function conectar() {
    if (db) return Promise.resolve();
    if (!CFG.apiKey) return Promise.reject(new Error('config'));
    var pre = (window.firebase && window.firebase.firestore) ? Promise.resolve() : cargar(SDK + 'firebase-app-compat.js').then(function () { return Promise.all([cargar(SDK + 'firebase-auth-compat.js'), cargar(SDK + 'firebase-firestore-compat.js')]); });
    return pre.then(function () {
      var app = (firebase.apps || []).filter(function (a) { return a.name === 'bn'; })[0] || firebase.initializeApp(CFG, 'bn');
      auth = app.auth(); db = app.firestore(); FV = firebase.firestore.FieldValue;
      return auth.currentUser ? null : auth.signInAnonymously();
    });
  }
  var errTxt = function (x) { return x && x.message === 'config' ? 'La app todavía no está conectada a la nube.' : x && x.code === 'permission-denied' ? 'No tienes permiso para hacer esto. Avisa a tu kinesiólogo.' : !navigator.onLine ? 'Sin conexión a internet. Revisa tu señal e inténtalo de nuevo.' : 'No se pudo conectar. Inténtalo de nuevo en un momento.'; };

  /* ---------- Pantallas ---------- */
  function pantallaEntrar(msg) {
    F = null; clearInterval(timer);
    $app.innerHTML = '<h1>Entra con tu RUT</h1><p class="sub">Escribe tu RUT para responder tus encuestas. No necesitas clave.</p>' +
      (msg ? '<div class="err">' + esc(msg) + '</div>' : '') +
      '<div class="card"><label for="rut"><b>Tu RUT</b></label><input id="rut" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" maxlength="12" placeholder="12.345.678-9" aria-label="RUT"><button class="btn" id="entrar" type="button">Entrar</button></div>' +
      '<p class="chico">Tus respuestas solo las ven los kinesiólogos y el cuerpo técnico.</p>';
    var r = document.getElementById('rut');
    r.addEventListener('input', function () { r.value = C.rutFormato(r.value); });
    r.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') entrar(); });
    document.getElementById('entrar').addEventListener('click', entrar);
  }
  function entrar() {
    var r = document.getElementById('rut'), v = r.value;
    if (!C.rutValido(v)) { pantallaEntrar('Revisa tu RUT: no es válido (incluye el dígito verificador).'); return; }
    $app.innerHTML = '<p class="cargando">Buscándote…</p>';
    C.hashRut(v).then(function (h) {
      return conectar().then(function () { return db.collection('bn_indice').doc(h).get(); }).then(function (d) {
        if (!d.exists) { pantallaEntrar('No encontramos ese RUT. Pídele a tu kinesiólogo que te agregue.'); return; }
        var x = d.data(); yo = { h: h, jid: x.jid, n: x.n || '', c: x.c || 0 }; lsSet(LS, JSON.stringify(yo)); inicio();
      });
    }).catch(function (x) { pantallaEntrar(errTxt(x)); });
  }

  // Fecha y hora del teléfono contra la del servidor: si están corridas más de 6 horas, la respuesta se guardaría en otro día.
  function marcarVisto() {
    var ref = db.collection('bn_visto').doc(yo.jid);
    ref.set({ ts: FV.serverTimestamp(), cat: yo.c || null, dev: Date.now() }).then(function () { return ref.get(); }).then(function (d) {
      var x = d && d.exists ? d.data() : null, t = x && x.ts && x.ts.toMillis ? x.ts.toMillis() : 0;
      relojMal = !!t && Math.abs(Date.now() - t) > 6 * 3600e3;
      if (estado && F === null && $capa.hidden) pintarInicio();
    }).catch(function () { /* nada */ });
  }
  // Consulta liviana: solo las 4 respuestas de hoy (wellness y RPE con sus reactivaciones).
  function refrescarHoy() {
    var hoy = K.hoy(), idW = hoy + '_' + yo.jid + '_w', idR = hoy + '_' + yo.jid + '_r';
    if (hoy !== estado.hoy) { inicio(); return; }
    Promise.all([leer(idW, 'bn_resp'), leer(idR, 'bn_resp'), leer(idW, 'bn_ctl'), leer(idR, 'bn_ctl')]).then(function (a) {
      if (F !== null || !$capa.hidden) return;
      estado.w = a[0]; estado.r = a[1]; estado.cw = a[2]; estado.cr = a[3]; pintarInicio();
    });
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && yo && estado && F === null && $capa.hidden && Date.now() - ultimaLectura > 60000) refrescarHoy(); });

  function leer(id, col) { ultimaLectura = Date.now(); return db.collection(col).doc(id).get().then(function (d) { return d.exists ? d.data() : null; }).catch(function () { return null; }); }
  function inicio() {
    clearInterval(timer);
    var hoy = K.hoy(), idW = hoy + '_' + yo.jid + '_w', idR = hoy + '_' + yo.jid + '_r';
    conectar().then(function () {
      return Promise.all([leer(idW, 'bn_resp'), leer(idR, 'bn_resp'), leer(idW, 'bn_ctl'), leer(idR, 'bn_ctl'), leer('actual', 'bn_aviso'), leer('general', 'bn_cfg')]);
    }).then(function (a) {
      estado = { hoy: hoy, w: a[0], r: a[1], cw: a[2], cr: a[3], av: a[4], cfg: a[5] || {} };
      if (estado.cfg) window.K.bn = { cfg: estado.cfg };
      pintarInicio();
      var ahora = Date.now();
      if (ahora - ultimoVisto > 120000) { ultimoVisto = ahora; marcarVisto(); }
      // Solo vuelve a consultar si la pantalla está a la vista (cada 5 min). Si la dejas abierta de fondo no gasta datos ni lecturas.
      timer = setInterval(function () { if (!document.hidden && F === null && $capa.hidden && yo) refrescarHoy(); }, 300000);
    }).catch(function (x) { $app.innerHTML = '<div class="err">' + esc(errTxt(x)) + '</div><button class="btn sec" id="reint" type="button">Reintentar</button>'; document.getElementById('reint').onclick = inicio; });
  }
  var disp = function (resp, ctl) { return !resp || !!(ctl && ctl.rv > (resp.rv || 1)); };
  function pintarInicio() {
    F = null; var s = estado, dW = disp(s.w, s.cw), dR = disp(s.r, s.cr), av = s.av, banner = '';
    if (av && (!av.cats || !av.cats.length || av.cats.indexOf(yo.c) >= 0)) {
      var visible = av.tipo === 'w' ? (av.fecha === s.hoy && dW) : av.tipo === 'r' ? (av.fecha === s.hoy && dR) : lsGet(LSAV) !== av.id;
      if (visible) banner = '<div class="aviso" role="alert">' + esc(av.texto) + (av.tipo === 'libre' ? '<br><button type="button" id="visto">Entendido</button>' : '') + '</div>';
    }
    var hora = function (r) { return r && r.hh ? ' a las ' + r.hh : ''; };
    if (relojMal) banner += '<div class="aviso" role="alert">La fecha u hora de tu teléfono parece incorrecta. Revísala en Ajustes del teléfono (fecha y hora automáticas) para que tu respuesta quede en el día correcto.</div>';
    $app.innerHTML = '<h1>Hola' + (yo.n ? ', ' + esc(yo.n) : '') + '</h1><p><span class="fecha">' + esc(C.fmtLargo(s.hoy)) + '</span></p>' + banner +
      '<p class="sub">Responde con sinceridad: sirve para cuidarte y ajustar los entrenamientos.</p>' +
      '<button class="btn grande" id="bw" type="button"' + (dW ? '' : ' disabled') + '>Wellness de hoy<small>' + (dW ? (s.w ? 'Puedes responder de nuevo' : 'Pendiente · ' + esc(C.fmt(s.hoy))) : 'Ya respondiste' + hora(s.w)) + '</small></button>' + (s.w ? '<button class="btn ghost" id="vw" type="button">Ver mi respuesta de wellness</button>' : '') +
      '<button class="btn grande" id="br" type="button"' + (dR ? '' : ' disabled') + '>RPE de la sesión de hoy<small>' + (dR ? (s.r ? 'Puedes responder de nuevo' : 'Pendiente · ' + esc(C.fmt(s.hoy))) : 'Ya respondiste' + hora(s.r)) + '</small></button>' + (s.r ? '<button class="btn ghost" id="vr" type="button">Ver mi respuesta de RPE</button>' : '') +
      '<button class="btn ghost" id="no" type="button">No soy ' + esc(yo.n || 'yo') + ' · cambiar de jugador</button>';
    document.getElementById('bw').onclick = function () { formulario('w'); };
    document.getElementById('br').onclick = function () { formulario('r'); };
    var vw = document.getElementById('vw'); if (vw) vw.onclick = function () { verResp('w'); };
    var vr = document.getElementById('vr'); if (vr) vr.onclick = function () { verResp('r'); };
    document.getElementById('no').onclick = function () { lsSet(LS, null); yo = null; pantallaEntrar(); };
    var vb = document.getElementById('visto'); if (vb) vb.onclick = function () { lsSet(LSAV, av.id); pintarInicio(); };
  }

  // Revisar la respuesta de hoy (solo lectura: no se puede editar).
  function verResp(t) {
    var r = t === 'w' ? estado.w : estado.r; if (!r) { pintarInicio(); return; }
    var fila = function (a, b) { return '<div class="preg"><b>' + esc(a) + '</b><span>' + esc(b) + '</span></div>'; };
    var h = '<button class="btn ghost" id="volver" type="button" style="justify-content:flex-start">← Volver</button>' +
      '<h1>Tu ' + (t === 'w' ? 'wellness' : 'RPE') + ' de hoy</h1><p><span class="fecha">' + esc(C.fmtLargo(estado.hoy)) + (r.hh ? ' · respondiste a las ' + esc(r.hh) : '') + '</span></p>' +
      '<p class="sub">Esto es lo que enviaste. No se puede cambiar; si te equivocaste, avísale a tu kinesiólogo.</p>' +
      fila('Categoría', 'Sub ' + (r.cat || ''));
    if (t === 'w') {
      ITEMS.forEach(function (it, i) { var v = r.v && r.v[i]; h += fila(it[1], v != null ? v + ' de 5' : '—'); });
      h += fila('Recuperación (TQR)', r.tqr != null ? r.tqr + ' de 10' : '—');
    } else h += fila('Intensidad de la sesión (RPE)', r.rpe != null ? r.rpe + ' · ' + (BORG_T[r.rpe] || '') : '—');
    h += fila(t === 'w' ? 'Molestia o dolor' : 'Comentario o molestia', r.mol && r.mol !== 'NADA' ? r.mol : 'Ninguna');
    $app.innerHTML = h + '<button class="btn" id="vol2" type="button">Volver al inicio</button>';
    document.getElementById('volver').onclick = pintarInicio; document.getElementById('vol2').onclick = pintarInicio;
  }

  /* ---------- Formularios ---------- */
  function botones(id, desde, hasta, sel, borg) {
    var h = '<div class="esc ' + (hasta === 5 ? 'esc5' : 'esc11') + (borg ? ' borg' : '') + '" role="group" data-g="' + id + '">';
    for (var i = desde; i <= hasta; i++) h += '<button type="button" data-g="' + id + '" data-v="' + i + '" aria-pressed="' + (sel === i) + '" class="' + (sel === i ? 'on' : '') + '"' + (borg ? ' style="background:' + BORG[i] + ';color:' + BORG_TX[i] + '"' : '') + '>' + i + '</button>';
    return h + '</div>';
  }
  function formulario(t) {
    var hoy = estado.hoy, hh = hhmm();
    F = { t: t, cat: yo.c || 16, v: {}, tqr: null, rpe: null, mol: null, txt: '' };
    var cl = C.clasificar(t, hoy, hh, undefined, F.cat);
    var aviso = '';
    if (t === 'w' && cl.fuera) aviso = '<div class="cuando">Ya pasó la hora habitual para el wellness: quedará marcado como «fuera de horario».</div>';
    if (t === 'r' && cl.motivo === 'madrugada') aviso = '<div class="cuando">Es temprano: tu respuesta quedará como «fuera de horario» y tu kinesiólogo decidirá si es de ayer o de hoy.</div>';
    F.cl = cl;
    pintarForm(aviso);
  }
  function pintarForm(aviso) {
    var t = F.t, hoy = estado.hoy, h = '';
    h += '<button class="btn ghost" id="volver" type="button" style="justify-content:flex-start">← Volver</button>';
    h += '<h1>' + (t === 'w' ? 'Wellness' : 'RPE · esfuerzo de la sesión') + '</h1><p><span class="fecha">' + esc(t === 'w' ? 'Wellness de hoy · ' : 'RPE de hoy · ') + esc(C.fmtLargo(hoy)) + '</span></p>' + (aviso || '');
    h += '<div class="preg"><b>' + (t === 'w' ? '¿Con qué categoría entrenas hoy?' : '¿Con qué categoría entrenaste o jugaste hoy?') + '</b><div class="cats" role="group">' + [15, 16, 18, 20].map(function (c) { return '<button type="button" data-cat="' + c + '" class="' + (F.cat === c ? 'on' : '') + '">Sub ' + c + '</button>'; }).join('') + '</div></div>';
    if (t === 'w') {
      ITEMS.forEach(function (it) { h += '<div class="preg"><b>' + esc(it[1]) + '</b><span>' + esc(it[2]) + '</span>' + botones(it[0], 1, 5, F.v[it[0]]) + '<div class="pie-esc"><span>1 = ' + esc(it[3]) + '</span><span>5 = ' + esc(it[4]) + '</span></div></div>'; });
      h += '<div class="preg"><b>Recuperación (TQR)</b><span>¿Qué tan recuperado te sientes hoy para entrenar?</span>' + botones('tqr', 0, 10, F.tqr) + '<div class="pie-esc"><span>0 = Nada recuperado</span><span>10 = Totalmente</span></div></div>';
    } else {
      h += '<div class="preg"><b>¿Qué tan intensa fue la sesión?</b><span>Elige el número según la escala de Borg.</span><img class="borg" src="../img/borg.png" alt="Escala de Borg del 0 (reposo) al 10 (extremo)">' + botones('rpe', 0, 10, F.rpe, true) +
        '<div class="pie-esc"><span id="borgt">' + (F.rpe != null ? esc(F.rpe + ' · ' + BORG_T[F.rpe]) : '0 = Reposo') + '</span><span>10 = Extremo</span></div></div>';
    }
    h += '<div class="preg"><b>' + (t === 'w' ? '¿Tienes alguna molestia o dolor?' : '¿Quieres agregar algún comentario o molestia?') + '</b><div class="sn"><button type="button" data-mol="0" class="' + (F.mol === false ? 'on' : '') + '">No</button><button type="button" data-mol="1" class="' + (F.mol === true ? 'on' : '') + '">Sí</button></div>' + (F.mol === true && F.txt ? '<p class="sub">«' + esc(F.txt) + '»</p>' : '') + '</div>';
    var listo = F.mol !== null && (F.mol === false || F.txt.trim()) && (t === 'w' ? ITEMS.every(function (it) { return F.v[it[0]] != null; }) && F.tqr != null : F.rpe != null);
    h += '<button class="btn" id="enviar" type="button"' + (listo ? '' : ' disabled') + '>Enviar respuestas</button><div id="msg"></div>';
    $app.innerHTML = h;
  }
  function ventanaMolestia() {
    $capa.hidden = false;
    $capa.innerHTML = '<div class="hoja" role="dialog" aria-modal="true" aria-label="Molestia"><h2 style="margin-top:0">Cuéntanos qué sientes</h2><p class="sub">' + esc(LEYENDA) + '</p><textarea id="mt" maxlength="300" aria-label="Comentario">' + esc(F.txt) + '</textarea><button class="btn" id="mok" type="button">Listo</button><button class="btn ghost" id="mno" type="button">Cancelar</button></div>';
    var ta = document.getElementById('mt'); ta.focus();
    document.getElementById('mok').onclick = function () { var v = ta.value.trim(); if (!v) { ta.focus(); return; } F.txt = v; F.mol = true; $capa.hidden = true; $capa.innerHTML = ''; pintarForm(); };
    document.getElementById('mno').onclick = function () { $capa.hidden = true; $capa.innerHTML = ''; if (!F.txt) F.mol = null; pintarForm(); };
  }
  function enviar() {
    var t = F.t, hoy = estado.hoy, hh = hhmm(), cl = C.clasificar(t, hoy, hh, undefined, F.cat);
    var previo = t === 'w' ? estado.w : estado.r, ctl = t === 'w' ? estado.cw : estado.cr;
    var d = { f: hoy, jid: yo.jid, t: t, cat: F.cat, mol: F.mol ? F.txt.trim().slice(0, 300) : 'NADA', ts: FV.serverTimestamp(), fuera: cl.fuera ? 1 : 0, mot: cl.motivo || '', fa: cl.fa, pr: t === 'r' && cl.motivo === 'madrugada' ? 1 : 0, hh: hh, rv: previo ? (ctl ? ctl.rv : 1) : 1 };
    if (t === 'w') { d.v = ITEMS.map(function (it) { return F.v[it[0]]; }); d.tqr = F.tqr; } else d.rpe = F.rpe;
    var b = document.getElementById('enviar'); b.disabled = true; b.textContent = 'Enviando…';
    conectar().then(function () { return db.collection('bn_resp').doc(hoy + '_' + yo.jid + '_' + t).set(d); }).then(function () {
      $app.innerHTML = '<div class="ok" role="status">¡Listo! Tu ' + (t === 'w' ? 'wellness' : 'RPE') + ' quedó guardado. Gracias.</div><button class="btn" id="ini" type="button">Volver al inicio</button>';
      document.getElementById('ini').onclick = inicio; F = null;
    }).catch(function (x) { b.disabled = false; b.textContent = 'Enviar respuestas'; document.getElementById('msg').innerHTML = '<div class="err">' + esc(errTxt(x)) + '</div>'; });
  }

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('button'); if (!b || !F) return;
    if (b.id === 'volver') { inicio(); return; }
    if (b.id === 'enviar') { enviar(); return; }
    if (b.dataset.cat) { var cu = $app.querySelector('.cuando'); F.cat = Number(b.dataset.cat); pintarForm(cu ? cu.outerHTML : ''); return; }
    if (b.dataset.g) {
      var v = Number(b.dataset.v), g = b.dataset.g, cuando = $app.querySelector('.cuando') ? $app.querySelector('.cuando').outerHTML : '', y = window.scrollY;
      if (g === 'tqr') F.tqr = v; else if (g === 'rpe') F.rpe = v; else F.v[g] = v;
      pintarForm(cuando); window.scrollTo(0, y); return;
    }
    if (b.dataset.mol !== undefined) {
      var cuando2 = $app.querySelector('.cuando') ? $app.querySelector('.cuando').outerHTML : '';
      if (b.dataset.mol === '0') { F.mol = false; F.txt = ''; pintarForm(cuando2); } else ventanaMolestia();
    }
  });

  /* ---------- Inicio ---------- */
  try { yo = JSON.parse(lsGet(LS) || 'null'); } catch (x) { yo = null; }
  if (yo && yo.jid && yo.h) inicio(); else pantallaEntrar();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(function () { /* sin conexión: sigue igual */ });
})();

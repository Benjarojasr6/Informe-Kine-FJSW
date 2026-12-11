/* v1.9.52 · Equipos rivales: catálogo con escudo y lista desplegable para elegir el rival de un partido.
   Los equipos de este catálogo vienen listos (nombre + escudo). Los que falten se agregan con «Agregar equipo» y quedan en la lista.
   Cada equipo tiene una «clave»: nombres distintos del mismo equipo («Recoleta» y «Deportes Recoleta») comparten clave, así no se repiten. */
(function () {
  const K = window.K;
  const e = K.esc;
  // [nombre, escudo (img/rivales/<escudo>.png), otros nombres con los que se suele escribir]
  K.EQUIPOS_BASE = [
    ['Audax Italiano', 'audax', ['Audax']],
    ['Cobreloa', 'cobreloa'],
    ['Cobresal', 'cobresal'],
    ['Colchagua', 'colchagua', ['Deportes Colchagua']],
    ['Colo-Colo', 'colo-colo'],
    ['Coquimbo Unido', 'coquimbo', ['Coquimbo']],
    ['Curicó Unido', 'curico-unido', ['Curico']],
    ['Deportes Antofagasta', 'antofagasta', ['Antofagasta']],
    ['Deportes Concepción', 'deportes-concepcion', ['D. Concepción', 'Concepción']],
    ['Deportes Copiapó', 'copiapo', ['Copiapó']],
    ['Deportes Iberia', 'iberia', ['Iberia', 'Iberia Los Ángeles']],
    ['Deportes Iquique', 'iquique', ['Iquique']],
    ['Deportes La Serena', 'la-serena', ['La Serena']],
    ['Deportes Limache', 'limache', ['Limache']],
    ['Deportes Puerto Montt', 'puerto-montt', ['Puerto Montt']],
    ['Deportes Recoleta', 'recoleta', ['Recoleta']],
    ['Deportes Rengo', 'rengo', ['Rengo']],
    ['Deportes Santa Cruz', 'santa-cruz', ['Santa Cruz']],
    ['Deportes Temuco', 'temuco', ['Temuco']],
    ['Everton', 'everton', ['Everton de Viña del Mar', 'Everton de Viña']],
    ['General Velásquez', 'general-velasquez', ['Gral. Velásquez']],
    ['Huachipato', 'huachipato'],
    ['Independiente de Cauquenes', 'independiente-cauquenes', ['Cauquenes', 'Independiente Cauquenes']],
    ['Magallanes', 'magallanes'],
    ['Ñublense', 'nublense'],
    ["O'Higgins", 'ohiggins'],
    ['Palestino', 'palestino'],
    ['Quintero Unido', 'quintero-unido'],
    ['Rangers de Talca', 'rangers', ['Rangers']],
    ['Real San Joaquín', 'real-san-joaquin', ['San Joaquín']],
    ['San Luis de Quillota', 'san-luis', ['San Luis']],
    ['San Marcos de Arica', 'san-marcos', ['San Marcos']],
    ['Santiago Morning', 'santiago-morning'],
    ['Santiago Wanderers', 'santiago-wanderers', ['Wanderers', 'SW', 'Wanderers de Valparaíso']],
    ['Selección de Chile', 'chile', ['Selección Chilena', 'Chile']],
    ['Unión Española', 'union-espanola'],
    ['Unión La Calera', 'union-la-calera', ['La Calera']],
    ['Unión San Felipe', 'union-san-felipe', ['San Felipe']],
    ['Universidad Católica', 'u-catolica', ['U. Católica', 'UC']],
    ['Universidad de Chile', 'u-de-chile', ['U. de Chile', 'U de Chile']],
    ['Universidad de Concepción', 'u-de-concepcion', ['U. de Concepción', 'U de Concepción']]
  ];
  const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); // K.norm todavía no existe al cargar este archivo
  const limpia = (s) => norm(s).replace(/['’.]/g, '').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  const ALIAS = new Map();
  K.EQUIPOS_BASE.forEach((x) => { const k = limpia(x[0]); ALIAS.set(k, k); (x[2] || []).forEach((a) => ALIAS.set(limpia(a), k)); });
  K.equipoClave = (nombre) => { const k = limpia(nombre); return ALIAS.get(k) || k; };
  K.equipoEsBase = (nombre) => K.EQUIPOS_BASE.some((x) => limpia(x[0]) === K.equipoClave(nombre));
  K.ESCUDO_GEN = 'img/escudo-generico.png'; // v1.9.58 · escudo para equipos sin escudo
  K.escudoSrc = (x) => (x && x.d ? x.d : x && x.l ? `img/rivales/${x.l}.png` : K.ESCUDO_GEN);

  /* ---------- Selector de equipo con escudo (lista desplegable con buscador) ---------- */
  const ico = (x) => (K.escudoSrc(x) ? `<img src="${e(K.escudoSrc(x))}" alt="">` : '');
  K.eqCombo = {
    html(nombre) {
      return `<div class="campo eq-combo" data-eqc>
        <span class="lbl">Rival</span>
        <input type="hidden" name="rival" value="${e(nombre || '')}"><input type="hidden" name="logo" value="">
        <button type="button" class="eq-btn" data-eq-abrir aria-haspopup="listbox" aria-expanded="false"><span class="mini-ico eq-ico" data-eq-ico></span><span class="eq-nom" data-eq-nom>Elegir equipo…</span><span class="eq-fl" aria-hidden="true">▾</span></button>
        <div class="eq-panel oculto" data-eq-panel>
          <input type="search" data-eq-buscar placeholder="Buscar equipo…" aria-label="Buscar equipo" autocomplete="off">
          <div class="eq-lista" role="listbox" data-eq-lista></div>
          <button type="button" class="btn sec chico eq-nuevo" data-eq-nuevo>＋ Agregar un equipo que no está (con su escudo)</button>
        </div>
      </div>`;
    },
    // alElegir(equipo) se llama al elegir uno de la lista (o al agregar uno nuevo). poner(equipo) lo marca sin llamar a alElegir.
    montar(hoja, alElegir) {
      const raiz = hoja.querySelector('[data-eqc]'), btn = raiz.querySelector('[data-eq-abrir]'), panel = raiz.querySelector('[data-eq-panel]');
      const lista = raiz.querySelector('[data-eq-lista]'), busca = raiz.querySelector('[data-eq-buscar]'), inRival = raiz.querySelector('[name=rival]');
      let equipos = [], actual = null;
      const pintaBoton = () => {
        raiz.querySelector('[data-eq-ico]').innerHTML = actual ? ico(actual) : '';
        const nom = raiz.querySelector('[data-eq-nom]'); nom.textContent = actual ? actual.n : 'Elegir equipo…'; nom.classList.toggle('vacio', !actual);
      };
      const pintaLista = () => {
        const q = K.norm(busca.value);
        const ls = equipos.filter((x) => !q || K.norm(x.n).includes(q) || limpia(x.n).includes(limpia(q)));
        lista.innerHTML = ls.length ? ls.map((x) => `<button type="button" role="option" class="eq-op${actual && K.equipoClave(actual.n) === K.equipoClave(x.n) ? ' sel' : ''}" data-eq-n="${e(x.n)}"><span class="mini-ico">${ico(x)}</span><span class="eq-nom">${e(x.n)}</span></button>`).join('') : `<p class="suave eq-vacio">No hay un equipo con ese nombre. Usa «Agregar un equipo que no está».</p>`;
      };
      const abre = (v) => { panel.classList.toggle('oculto', !v); btn.setAttribute('aria-expanded', v ? 'true' : 'false'); if (v) { equipos = K.equipos(); busca.value = ''; pintaLista(); setTimeout(() => { try { busca.focus({ preventScroll: true }); } catch (x) { /* nada */ } }, 30); } };
      const poner = (x) => { actual = x || null; inRival.value = x ? x.n : ''; pintaBoton(); };
      btn.addEventListener('click', () => abre(panel.classList.contains('oculto')));
      busca.addEventListener('input', pintaLista);
      busca.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); const p = lista.querySelector('.eq-op'); if (p) p.click(); } else if (ev.key === 'Escape' && !panel.classList.contains('oculto')) { ev.stopPropagation(); abre(false); btn.focus(); } });
      lista.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-eq-n]'); if (!b) return;
        const x = equipos.find((q) => q.n === b.dataset.eqN); if (!x) return;
        poner(x); abre(false); btn.focus(); if (alElegir) alElegir(x);
      });
      raiz.querySelector('[data-eq-nuevo]').addEventListener('click', () => {
        K.formEquipo(null, { alGuardar: (x) => { poner(x); abre(false); if (alElegir) alElegir(x); }, nombre: busca.value.trim() });
      });
      pintaBoton();
      return { poner, abre, valor: () => actual };
    }
  };
})();

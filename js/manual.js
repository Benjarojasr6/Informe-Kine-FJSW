/* Manual de uso (v1.9.58: vive en Ajustes → «Manual de uso»): secciones por función, expandibles. La versión de la app va al final. */
(function () {
  const K = window.K;
  const S = [
    ['Primeros pasos', `<p>Al abrir la app ves el <b>Inicio</b> (o, si ya usaste una categoría en este dispositivo, directamente su pestaña <b>Hoy</b>). Elige la categoría con la que trabajas (Sub 15, 16, 18 o 20). Cada categoría tiene sus jugadores y registros, y el informe se presenta <b>combinado por pareja</b> (Sub 15-16 y Sub 18-20).</p>
      <p>Arriba a la derecha el selector cambia de categoría o vuelve al Inicio. Las secciones son: <b>Hoy, Informe, Registrar, Jugadores, Kine, Partidos, Bienestar y Ajustes</b>. Este Manual está en <b>Ajustes → Manual de uso</b>.</p>
      <p>Orden recomendado: 1) cargar los jugadores, 2) cargar los partidos, 3) registrar día a día, 4) al final del período abrir Informe y descargar el PDF.</p>`],

    ['Jugadores', `<ul>
      <li><b>Agregar:</b> botón “Agregar”. Nombres, primer y segundo apellido (obligatorios), categoría a la que pertenece, año de nacimiento y posición, todo eligiendo de listas. Si el jugador ya existe (también en el Archivo) la app no lo repite y ofrece abrir su ficha. Para jugadores de categoría menor usa el botón “＋ Agregar un jugador de Sub 13 o Sub 14” dentro del mismo formulario.</li>
      <li><b>También juega en:</b> marca otras categorías donde puede ser convocado a partidos sin cambiar su ficha. <b>Jugador de plantel:</b> lleva etiqueta verde y puede entrar o no al informe (ver “El informe y el PDF”).</li>
      <li><b>Pegar lista:</b> varios jugadores a la vez, uno por línea: <i>Nombres Apellido1 Apellido2; año</i> (sirve copiar desde Excel). Antes de guardar ves cada línea como Nuevo, Duplicado o Faltan apellidos.</li>
      <li><b>Pestañas:</b> <b>Inscritos</b> (día a día), <b>Archivo</b> (dados de baja) y <b>Base de datos completa</b> (todos los que han estado en la app). Con filtros por categoría y posición, buscador y <b>Solo lesionados</b>. Ordenar por Nombre, Apellido, Posición o Manual (en Manual arrastras ⠿ o usas ↑ ↓); las fichas del informe salen en el mismo orden.</li>
      <li><b>Buscador global:</b> la lupa de la barra superior busca a cualquier jugador (inscrito o archivado) sin importar tildes ni mayúsculas, y abre su ficha.</li>
      <li><b>Estado:</b> en la ficha, el botón “Estado: Inscrito ▾” cambia de categoría, da de baja o vuelve a inscribir (ver “Cambio de año, categorías y archivo”).</li>
      <li><b>Repetidos:</b> Ajustes → Herramientas de jugadores → <b>Unir jugadores</b> pasa todo lo de una ficha repetida a la que se queda; <b>Separar nombres y apellidos</b> propone la división y no cambia nada hasta que tocas Aplicar.</li>
      <li><b>Campos adicionales:</b> en Ajustes puedes crear datos extra para la ficha (texto, lista, número o sí/no).</li>
      <li>Si falta un jugador mientras registras, elige “＋ Agregar jugador nuevo…” en cualquier lista de jugadores.</li></ul>`],

    ['Registrar atenciones y casos', `<ul>
      <li><b>Registrar atención:</b> un solo formulario. 1) origen (con nosotros o fuera del club), 2) período de la temporada, 3) tipo (molestia, enfermedad, primeros auxilios, otras), 4) intervenciones con su cantidad, 5) comentarios. Si marcas farmacología aparece el medicamento y la dosis. Se puede aplicar a varios jugadores a la vez.</li>
      <li><b>Registrar lesión / molestia:</b> título, gravedad según días fuera (mínima 1-3 · leve 4-7 · moderada 8-28 · grave más de 28 · por definir), zona en el mapa corporal, dónde ocurrió, terreno, inicio y alta. Una lesión sin alta aparece sola en Kine. “Más detalles clínicos” guarda tejido, contacto, dolor EVA, alta médica y retornos.</li>
      <li><b>Convertir en lesión:</b> dentro de una molestia, “Convertir en lesión”. La molestia se conserva con la nota “terminó siendo la lesión…” y la gravedad, el alta y los días quedan solo en la lesión.</li>
      <li><b>Recidiva:</b> casilla en la lesión; la app avisa si hay otra en la misma zona.</li>
      <li><b>Control médico, Examen y Cirugía:</b> fecha, jugador, nombre, notas y resultado. Con fecha futura quedan como próximas fechas en Kine.</li>
      <li><b>Últimos registros:</b> filtros por tipo, jugador y texto. Tócalos para editar o eliminar. Ajustes manuales de totales: toca el número en Informe → Totales del período.</li>
      <li>Al poner la fecha de alta (aquí o en Kine) se calculan los días de baja, la disponibilidad y el retorno.</li></ul>`],

    ['Uso diario más rápido', `<ul>
      <li><b>Hoy:</b> botones grandes Registrar lesión y Registrar molestia, y debajo Nueva activación del seguro, Registrar atención y Atención varios jugadores. La app recuerda tu última categoría.</li>
      <li><b>Lesionados activos:</b> zona, día de baja, próximo control y asistencia de hoy con un toque (✓ asistió, ✗ no asistió o en casa; es la misma asistencia de Kine). “Atender” abre la atención con el jugador y su lesión elegidos.</li>
      <li><b>Avisos:</b> controles y exámenes de hoy y vencidos, lesionados sin atención hace más de 5 días, partidos de hoy y mañana, partidos sin cerrar y SCAT5 pendientes.</li>
      <li><b>Elegir jugador:</b> lista con buscador, los 5 recientes y filtro Lesionados.</li>
      <li><b>Repetir y plantillas:</b> “Repetir última atención”, “Guardar y registrar otro”, las 5 intervenciones más usadas y plantillas propias (marcas intervenciones → Guardar como plantilla).</li>
      <li><b>Lesión asociada:</b> si el jugador tiene una lesión o molestia abierta se elige sola. “Más detalles” plegable con lo menos usado.</li>
      <li><b>Deshacer:</b> al eliminar un registro, partido o asistencia aparece 6 segundos el aviso Deshacer.</li>
      <li><b>Botón o gesto atrás:</b> vuelve a la sección anterior o a Hoy sin cerrar la app; con una ventana abierta, la cierra.</li></ul>`],

    ['Kine (lesionados, informe semanal, seguro)', `<p>La pestaña Kine junta a los lesionados de todas las categorías. Tiene cuatro secciones:</p><ul>
      <li><b>Seguimiento:</b> calendario grande con las fechas importantes (el número del día va chico en la esquina): <b>L</b> lesión, <b>R</b> inicio del reintegro deportivo, <b>A</b> alta, y puntos de color para control (morado), examen (naranja), procedimiento (turquesa) y cirugía (negro). El interruptor muestra todo el histórico o solo lo próximo. Abajo, los lesionados del día elegido con su diagnóstico, días de baja y estado (en rehabilitación, reintegro deportivo o en espera).</li>
      <li><b>Asistencia diaria:</b> ✓ vino (SK o RD; en RD, K, K+PF o K+PA), ✗ no vino (no asiste, descanso, control, examen, procedimiento o enfermedad), casita = pauta en casa. Tocar de nuevo el mismo botón lo deja en blanco. El % de asistencia no cuenta descanso, pauta en casa, control, examen ni procedimiento. Semáforo: rojo bajo 80 %, amarillo 80–89 %, verde desde 90 %. El botón “Todos asistieron” marca a quienes no tienen marca ese día.</li>
      <li><b>Ficha del lesionado:</b> toca su nombre para cambiar el estado, escribir un comentario (sale en su ficha del informe), fijar próximo control, examen y procedimiento, semanas estimadas, fecha de reintegro y alta, cirugía y recidiva.</li>
      <li><b>Informe semanal:</b> comentario general, tabla de lesionados con comentario semanal por jugador, y próximos controles y exámenes. Cambias de semana con las flechas, eliges las categorías que salen y descargas el PDF.</li>
      <li><b>Seguro:</b> cada activación (un jugador puede tener varias) con diagnóstico, RUT, comuna, clínica, N.º de asistencia y sus eventos (control, examen, procedimiento, kinesiología, cirugía, hospitalización). Abajo, estadísticas de uso. Datos privados: solo los ven los administradores.</li>
      <li><b>Asistencia anual:</b> calendario del año por jugador con colores y las letras L, R y A.</li></ul>
      <p>Todo lo que anotas en Kine pasa solo al informe: seguimiento kinésico, registro de lesionados, lesionados actuales y uso del seguro (sin datos personales).</p>`],

    ['Partidos', `<ul>
      <li><b>Agregar partido:</b> cada rival es un partido y ahí eliges qué categorías juegan (normalmente Sub 20 y Sub 18, o Sub 16 y Sub 15). Pide rival, local o visita, fecha y categorías.</li>
      <li><b>Equipos rivales:</b> en “Rival” eliges de una lista desplegable con el escudo al lado (41 equipos ya cargados, también se busca por nombre). Si el equipo no está, al final de la lista: “＋ Agregar un equipo que no está (con su escudo)”; queda para siempre. La app avisa si ya existe con otro nombre (por ejemplo Recoleta y Deportes Recoleta). También se administran en Ajustes → Equipos rivales.</li>
      <li><b>Editar el partido:</b> al final del informe de cada partido hay una tarjeta <b>Editar el partido</b> con el botón <b>Editar partido</b>: ahí cambias el rival y su escudo, la fecha, local o visita, resultado, torneo y etapa, tiempos y citados. Un equipo sin escudo muestra un escudo genérico gris con un signo de interrogación hasta que le pongas el suyo.</li>
      <li><b>Duración y etapa:</b> duración de cada tiempo con sus minutos agregados (45 y 45 por defecto; el total se calcula solo). Un bloque plegable permite <b>tiempo extra</b>, <b>suspensión</b> (minuto) y <b>penales</b>. En campeonato puedes marcar la etapa: Playoff (octavos, cuartos, semifinal, final, tercer lugar u otra); sus atenciones quedan con período “Playoff”.</li>
      <li><b>Camino de Wanderers en el playoff:</b> aparece solo cuando hay partidos con una <b>Etapa</b> de playoff (octavos, cuartos, semifinal, final, tercer lugar): bajo el calendario sale un botón pequeño, <b>Camino de Wanderers en el playoff</b>, que se despliega con el recorrido de Wanderers ronda por ronda (rival, marcador y Victoria, Derrota o Empate) y cómo terminó («Eliminado en semifinal», «Campeón»…). Es de la categoría que estás viendo: si en la Sub 15 no hay partidos de playoff, no sale. Si no hay ninguno, el botón no se ve. Se arma con la etapa y el resultado (si hay penales, deciden ellos), una vez por categoría y por año. Lo mismo se ve dentro de la ficha de un torneo con fases de eliminación. Tocar una ronda abre su informe.</li>
      <li><b>Partidos combinados:</b> un partido combinado (por ejemplo Sub 15-16-18-20) se crea en una categoría, pero también aparece en el calendario y la lista de cada categoría que tenga al menos un jugador citado (o que jugó o fue atendido). Ahí dice «Combinado Sub 15-16-18-20» (las categorías que sean): puedes abrir su informe y anotar minutos y atenciones de tus jugadores; el resultado, los citados y la etapa se editan en la categoría donde se creó.</li>
      <li><b>Calendario y lista:</b> arriba, el calendario del año o de cada semestre con los días de partido marcados (tocar un día abre el informe). Debajo, <b>una sola lista</b> con cada partido una vez: escudo, rival, fecha (se cambia ahí mismo), categorías con su resultado, citados, atenciones y los botones <b>Informe</b> y <b>Editar</b>. Con <b>Ordenar</b> arrastras ⠿ para cambiar el orden en el informe. Para eliminar un partido: Editar → Eliminar (pide escribir ELIMINAR y se puede deshacer unos segundos). Un partido con fecha pasada y sin cerrar se avisa arriba y en Hoy.</li>
      <li><b>Citados:</b> en cada categoría eliges primero a los citados (buscador, Marcar todos, Quitar lesionados, Copiar del partido anterior). Con citados, los minutos y el selector de atenciones se centran en ellos; “Agregar jugador que no estaba citado” suma a quien jugó sin estarlo.</li>
      <li><b>Atenciones del partido:</b> si ya existe una igual (mismo jugador, momento, minuto e intervenciones), la app avisa y la guarda solo si tocas Guardar otra vez. Jugador, cuándo (pre, 1.er tiempo con minuto, entretiempo, 2.º tiempo con minuto, post), tipo, mecanismo, zona, intervención y si se retiró. El minuto es del tiempo (el 83' se anota como 38 del 2.º tiempo). Cada atención cuenta también para el jugador. Una atención tipo molestia queda además como molestia del jugador.</li>
      <li><b>Evaluación en cancha rápida:</b> botón grande; jugador, minuto y “Siguió jugando” o “Se retiró”, en 4 toques.</li>
      <li><b>Minutos jugados:</b> se anotan por jugador dentro del informe del partido. Sirven para los informes de partidos.</li>
      <li><b>Jugador de otra categoría:</b> lo que ocurre en un partido va al informe de la categoría donde se juega; en ese informe aparece “Jugadores de otras categorías”. Una lesión se lee “jugador de Sub X (ocurrió en Sub Y)”.</li>
      <li><b>Informes en PDF:</b> de un partido (Sub 20 · Sub 18 · Combinado), de todos los partidos (por categoría o pareja) y de <b>jugadores de plantel</b> (general, de un partido o de los que elijas). Todos dicen “Informe Kinésico” en el título.</li>
      <li><b>Observaciones</b> una por línea (salen como viñetas). “Informe realizado por” y el cuerpo técnico de la portada se editan aquí.</li></ul>`],

    ['Conmoción cerebral (SCAT5)', `<p>Registro de apoyo para dejar anotado lo que hiciste ante un golpe con sospecha de conmoción. No es un diagnóstico, no es el SCAT5 oficial ni lo reemplaza.</p><ul>
      <li><b>Dónde:</b> en el informe del partido, botón <b>Sospecha de conmoción</b>; también dentro de Agregar atención y de la Evaluación en cancha rápida. El botón grande <b>Evaluación SCAT5</b> abre tres tarjetas (Pendiente, Borrador o Hecha), y puedes hacer solo la primera ahora.</li>
      <li><b>1 · En cancha (2–3 min):</b> banderas rojas (si marcas una aparece el aviso de urgencia), signos, 5 preguntas de memoria, Glasgow y cuello, y la decisión (“Retirar del partido” viene marcado).</li>
      <li><b>2 · En camarín (10–15 min):</b> al menos 10 minutos después. Antecedentes, síntomas (22, de 0 a 6), cognitivo (orientación, memoria inmediata, concentración), examen (cuello, coordinación y equilibrio mBESS con reloj), memoria diferida y decisión.</li>
      <li><b>3 · Seguimiento:</b> día siguiente y siguientes, con los síntomas del día viendo lo anterior y una tabla de evolución por fecha. Desde ahí se abre el retorno gradual de seis etapas.</li>
      <li><b>Se guarda solo:</b> puedes salir y volver más tarde. En Hoy aparece el aviso SCAT5 pendiente hasta cumplir las seis etapas o marcar Alta de conmoción.</li>
      <li><b>Qué se crea solo:</b> la atención (“Evaluación en cancha”) y una lesión “Conmoción cerebral (sospecha)” con gravedad por definir. El jugador aparece como Lesionado con insignia Conmoción.</li>
      <li><b>PDF y informes:</b> ficha SCAT5 Carta con el escudo del club (cada evaluación con fecha y hora, puntajes y evolución). Los informes de partido, de plantel, de todos los partidos y del período traen la sección Conmociones cerebrales cuando las hubo; si no hubo, quedan como siempre.</li>
      <li><b>El SCAT5 oficial:</b> puedes descargar el formulario oficial en español (PDF), sin modificar, para imprimirlo.{{SCAT5_OFICIAL}} SCAT5 © Concussion in Sport Group 2017 · para uso de profesionales de la salud. La descarga funciona en la app instalada desde GitHub.</li>
      <li><b>Importante:</b> un resultado normal no descarta una conmoción; la decisión es clínica. Nadie vuelve a jugar el mismo día. Pensado para personas de 13 años o más.</li></ul>`],

    ['El informe y el PDF', `<ul>
      <li><b>Descargar PDF:</b> en Informe hay un botón por cada informe: único Sub 15, único Sub 16, combinado 15-16 (o 18, 20 y 18-20) y el informe general Sub 15 a 20 para el cuerpo técnico. Se abre Compartir / Guardar (funciona en iPhone).</li>
      <li><b>Período:</b> anual, semestres, trimestres o personalizado; los números se recalculan solos. Cambiando el año ves el informe tal como quedó ese año.</li>
      <li><b>Totales y textos:</b> toca un número para ver su detalle o sumarle un ajuste manual. Conclusiones y objetivos salen en la última página.</li>
      <li><b>Datos de partidos en el informe general:</b> casilla bajo Conclusiones que muestra u oculta las páginas de atenciones y detalle por partido (se guarda por año; el asistente de temporada la deja encendida).</li>
      <li><b>Jugadores de plantel:</b> en Informe una casilla por categoría decide si entran al informe; en cada ficha puedes excluir a uno solo (“fuera del informe”, no cuenta en las cifras).</li>
      <li><b>Etapa en los PDF:</b> la etapa del partido («Playoff · Cuartos de final») sale en el encabezado de los informes de partido, en las tablas de partidos y en el calendario del informe.</li>
      <li><b>Ficha de cada jugador en el PDF:</b> edad, molestias y lesiones con su lado, días de baja y % de disponibilidad, historial de lesiones y cirugías, asistencia a kinesiología con semáforo, controles y exámenes, mapa corporal, anillo de intervenciones y comentarios del área kinésica.</li>
      <li><b>Jugadores Foco:</b> páginas de una sola plana por jugador, con máximo 6 filas de lesiones y molestias (lo actual primero, luego lesiones y molestias, de la más nueva a la más antigua), resumen y hasta 4 evaluaciones. Todo se edita en “Editar ficha” (cambiar, quitar, agregar o traer filas desde los registros, volver a lo automático); si algo no cabe en la plana, la app avisa y no guarda hasta que lo ajustes. “Años guardados” permite volver a descargar el PDF de cada año.</li>
      <li><b>Registro clínico completo:</b> todo lo anotado en la app, incluso lo que no sale en el PDF, con resumen visual, filtros (jugador, tipo, período, agrupar por fecha o jugador, texto) y exportación a PDF o Excel (CSV). Botón en Informe y en Registrar.</li></ul>`],

    ['Indicadores y tratamientos', `<ul>
      <li><b>Indicadores del resumen</b> (Ajustes): elige cuáles aparecen en “Resumen final”, su orden y si se ocultan. “Nuevo” crea indicadores propios.</li>
      <li><b>Tratamientos</b> (Ajustes): son los que aparecen al registrar una atención. Puedes crear nuevos, cambiar nombre e ícono y decidir si cuentan como intervención.</li>
      <li><b>Íconos y estilo:</b> Color (el predeterminado), Línea o Insignia, en toda la app y el informe. Puedes subir tus propios íconos (PNG, JPG o SVG).</li></ul>`],

    ['Cambio de año, categorías y archivo', `<ul>
      <li><b>Iniciar temporada</b> (una vez al año; aviso en el Inicio o Ajustes → Nueva temporada): 1) se descarga un respaldo, 2) por cada jugador eliges Sube a Sub X, Se queda o Sale (Liberado, Cedido, Promovido al plantel o Retirado); ya viene preparado (15→16→18→20; los Sub 20 que cumplen 20 se sugieren como Sale) y hay atajos “Todos suben / se quedan / salen”, 3) confirmas el resumen y se aplica todo de una vez. Después te ofrece cargar jugadores nuevos. No se puede iniciar dos veces.</li>
      <li><b>Estados:</b> Inscrito juega o entrena en el club; Liberado, Cedido, Promovido al plantel y Retirado mandan al jugador al <b>Archivo</b>, sin borrar su ficha ni su historial.</li>
      <li><b>Dar de baja o cambiar de categoría:</b> ficha del jugador → botón Estado. Cambiar de categoría cambia la categoría base desde la fecha que elijas; si solo juega a veces en otra, usa “También juega en”. Si pasa del informe Sub 15-16 al Sub 18-20 (o al revés), la app avisa que su historial se mueve con él.</li>
      <li><b>Categoría menor (Sub 13 / Sub 14):</b> no sube solo al cambiar de temporada: lo promueves tú desde su ficha (Estado).</li>
      <li><b>Volver a inscribir:</b> Jugadores → Archivo → el jugador → Estado → Volver a inscribir.</li>
      <li><b>Eliminar definitivamente:</b> solo desde el Archivo; pide escribir ELIMINAR y borra ficha y registros. Úsalo solo si lo creaste por error.</li>
      <li><b>Años anteriores:</b> en Informe cambia el año; ves a los jugadores que estaban entonces, con la categoría que tenían y los textos de ese año.</li></ul>`],

    ['Ficha clínica del jugador', `<ul>
      <li><b>Franja de resumen:</b> insignia “Lesionado · día N” si tiene una lesión sin alta, días perdidos de la temporada y de su carrera, lesiones por zona con aviso de reincidencia y tabla Por temporada.</li>
      <li><b>Antecedentes:</b> grupo sanguíneo, alergias, enfermedades, medicación, lesiones y cirugías previas, apoderado y contacto de emergencia (un toque llama), talla, peso e IMC.</li>
      <li><b>Documentos:</b> fotos de exámenes, informes o consentimientos (la app reduce la foto sola).</li>
      <li><b>Seguro:</b> sus activaciones y eventos, con acceso directo a Kine → Seguro.</li>
      <li><b>Historial completo:</b> cronológico y agrupado por mes (lesiones, altas, atenciones, controles, exámenes, medicamentos, cirugías, partidos, seguro, cambios de categoría). Filtros por tipo, lesión, zona, temporada, período y texto; el lápiz abre el registro para editarlo.</li>
      <li><b>Descargar ficha (PDF):</b> tamaño carta con el escudo: datos, resumen por temporada, lesiones, cirugías y línea de tiempo. Las casillas de antecedentes y seguro vienen desmarcadas. <b>Historial (CSV)</b> abre en Excel.</li>
      <li><b>Privacidad:</b> antecedentes, documentos y seguro son datos sensibles; solo los ven y editan los administradores y no salen en el PDF del informe.</li></ul>`],

    ['Torneos (Copa Libertadores y otros)', `<ul>
      <li><b>Crear:</b> Partidos → pestaña Torneos → Nuevo torneo (nombre, tipo, país, sede, fechas, categorías, fases, inscritos, viaje). El estado (Planificado, En curso, Terminado) se calcula solo con las fechas.</li>
      <li><b>Ficha del torneo:</b> pestañas Resumen, Partidos por fase, Jugadores, Salud y Viaje. “Agregar partido al torneo” trae torneo y fase ya elegidos; también puedes asignar el torneo al crear cualquier partido.</li>
      <li><b>Carga y descanso:</b> se calcula con los minutos de cada partido; alerta de <b>Descanso corto</b> (45 min o más en dos partidos con 2 días o menos) y <b>Carga alta</b>. Son avisos para decidir, no reglas médicas.</li>
      <li><b>Salud:</b> chequeo de inicio y fin (Apto, Limitado o Baja), y solas las lesiones, retornos, conmociones, medicamentos y reemplazos del torneo. Antidopaje en cada partido; la app no trae listas de sustancias: verifica en la lista vigente de la AMA/WADA.</li>
      <li><b>Viaje y seguro en el exterior:</b> altitud, horario, clima, vuelos, hotel; las atenciones de torneos fuera de la ciudad base quedan con origen “En gira”.</li>
      <li><b>Informe PDF del torneo:</b> botón en la ficha del torneo y en Informe → Descargar PDF. La tabla comparativa entre torneos aparece cuando hay 2 o más con partidos.</li>
      <li>Renombrar un torneo actualiza sus partidos; al eliminarlo, los partidos quedan sin torneo (con Deshacer).</li></ul>`],

    ['Bienestar: wellness, RPE y carga', `<p>Los jugadores responden desde su celular, sin instalar nada raro: entran a <b>…/bienestar/</b> (el link está en Bienestar → Opciones, con botón Copiar), escriben su <b>RUT</b> y responden el <b>wellness</b> (sueño, fatiga, dolor muscular, estrés, ánimo del 1 al 5, TQR y si tienen molestia) y el <b>RPE</b> (escala de Borg 0 a 10 y comentario). Cada encuesta se bloquea al responderla y tú puedes <b>reactivarla</b>.</p><p><b>Novedades de la 1.9.60.</b> <b>Punto rojo</b> en la pestaña Bienestar cuando falta algo por hacer (minutos de entrenamiento o partido, RPE por revisar o un teléfono con la fecha corrida), y una franja arriba con el detalle y el botón «Anotar minutos». En «Hoy», los cuatro cuadros de arriba son <b>filtros</b>: toca «Wellness» o «RPE» para ver solo quién falta; «En alerta» y «Nunca han entrado» también filtran. En «Calendario» hay «Copiar minutos de la semana anterior» y «Mismo valor» por categoría. En «Opciones»: aviso de accesos sin publicar, <b>Respaldo de Bienestar</b> (también va dentro del respaldo general de la app) y el contador de lecturas de la nube.</p>
<p><b>Cómo cuida las lecturas de Firebase:</b> solo escucha en vivo la semana pasada y la actual; cuando una semana termina se guarda un <b>resumen de la semana</b> y las semanas anteriores se leen desde esos resúmenes (un documento por semana). Si corriges algo de una semana ya cerrada, el resumen se vuelve a armar solo. «Actualizar» solo vuelve a pedir los últimos 3 días.</p>
      <p><b>Antes de empezar:</b> en <b>Opciones</b> revisa que los jugadores tengan RUT en su ficha (Antecedentes) y toca <b>Publicar accesos</b>. Solo se guarda una huella del RUT.</p>
      <p><b>Hoy:</b> elige día y categoría y verás quién respondió wellness y RPE, la hora, quién tiene molestia o está en alerta, y <b>cuándo entró cada uno a la app por última vez</b>. Junto a la hora de cada wellness sale su <b>score</b>. Toca un jugador para ver el detalle, reactivar, corregir a mano o <b>borrar un registro</b> (pide escribir ELIMINAR; queda como si no hubiese respondido). Con <b>Avisar wellness / Avisar RPE</b> (un toque) el aviso aparece en la app del jugador cuando la abre y solo le sale a quien aún no responde. Por ahora no hay notificaciones push.</p>
      <p><b>RPE fuera de horario:</b> si alguien contesta el RPE muy temprano (antes de la hora que definas), queda «por revisar» y tú decides si va al día anterior o a hoy. El wellness contestado tarde queda marcado «fuera de horario». Los horarios son <b>por categoría</b> (Opciones → Horarios).</p>
      <p><b>Calendario:</b> por semana, etiqueta cada día <b>por categoría</b> (Sub 15 y Sub 16 lado a lado: MD con el rival, MD+1, MD-1…) y anota los minutos de la sesión de cada una. Si nadie de una categoría responde un día, se asume que no hubo entrenamiento. «Sugerir etiquetas» usa los partidos del calendario. UA = RPE × minutos.</p>
      <p><b>Carga:</b> informe agudo : crónico por semana (lunes a domingo) y categoría, con tabla, gráficos, «Lectura general» y notas tuyas. Se descarga en <b>PDF</b> o <b>JPG</b>. El informe del día (wellness, TQR y RPE del día anterior) también sale en PDF o JPG.</p>
      <p><b>Opciones:</b> incluir o no a promovidos, retirados, liberados y cedidos (y si es solo hasta que salieron), sacar jugadores del análisis, horarios (los de la categoría elegida), zonas de ACWR, recuadro «respondieron el 100 %» e importar el historial del Excel. El cuerpo técnico ve «Hoy» y «Carga» solo para leer.</p>`],
    ['Ajustes', `<p>Está ordenado en grupos plegables; la app recuerda cuáles dejaste abiertos y “Abrir todo / Cerrar todo” los maneja de una vez. Si un grupo tiene algo pendiente, lleva un numerito rojo en la esquina y, bajo el título, qué es (por ejemplo “1 repetido entre Kine y el seguro”).</p><ul>
      <li><b>Este informe y su aspecto:</b> datos del informe, indicadores, tipografía (viene Microsoft YaHei Light), formato de ficha (viene Nueva), estilo de íconos (viene Color) y campos adicionales.</li>
      <li><b>Listas para registrar:</b> tratamientos, listas desplegables (médicos y centros) y equipos rivales. En las listas, la app avisa cuando dos nombres son iguales o parecidos («D.Núñez» y «Doctor Núñez») y ofrece unirlos; también avisa mientras escribes un nombre nuevo que ya existe.</li>
      <li><b>Jugadores y asistencia:</b> unir jugadores repetidos, separar nombres y apellidos e importar asistencia.</li>
      <li><b>Seguro y documentos:</b> derivaciones, valores del seguro, repetidos entre Kine y el seguro, avisos de examen y SCAT5 oficial.</li>
      <li><b>Nueva temporada</b>, <b>Acceso cuerpo técnico</b> (el link de invitación), <b>Cuenta administrador</b> (cerrar sesión borra la copia de este dispositivo; los datos siguen en la nube), <b>Manual de uso</b> (este manual) e <b>Instalar y versión</b>.</li>
      <li><b>Chequeo de salud:</b> siempre abierto, casi al final. <b>Respaldo</b> (descargar, importar y datos de ejemplo) va al final de todo.</li></ul>`],

    ['Trabajo en línea y cuerpo técnico', `<ul>
      <li><b>Administradores:</b> ambos kinesiólogos entran con la misma cuenta, incluso al mismo tiempo. Arriba ves “Sincronizado”, “Guardando…” o “Sin conexión”. Sin internet puedes seguir registrando; se sube al volver la conexión.</li>
      <li><b>Cuerpo técnico:</b> Ajustes → Acceso del cuerpo técnico tiene el link de invitación (copiar o compartir por WhatsApp). Ven solo el informe, sin editar, y eligen qué informe ver. El link vence a los 30 días; “Generar link nuevo” invalida el anterior.</li>
      <li><b>¿Olvidaste tu contraseña?</b> En la pantalla de ingreso: escribe tu correo y toca «¿Olvidaste tu contraseña?». Te llega un correo con un enlace para crear una nueva (revisa spam). Sirve para la cuenta de administrador.</li>
      <li><b>Cerrar sesión</b> (Ajustes → Cuenta) borra los datos guardados en ese dispositivo; siguen en la nube. Sin nube, la app funciona solo en este dispositivo.</li></ul>`],

    ['Respaldos, instalación y actualizaciones', `<ul>
      <li><b>Respaldo:</b> “Respaldo completo” o “Solo este informe”. Al importar, la app muestra qué trae y lo compara con lo que ya tienes; puedes agregar o reemplazar (antes de reemplazar descarga una copia de lo actual).</li>
      <li><b>Avisos de respaldo:</b> el último día de cada mes la app pide descargar el respaldo (y desde 2027 el informe del período cumplido); si no abres la app ese día, aparece al abrirla durante los 7 días siguientes.</li>
      <li><b>Chequeo de salud</b> (Ajustes): nube sincronizada, reglas del seguro, último respaldo, registros sueltos y espacio del dispositivo. Solo revisa, no cambia nada.</li>
      <li><b>Datos de ejemplo:</b> se cargan y se quitan con un toque.</li>
      <li><b>Instalar:</b> en Chrome → menú ⋮ → Instalar aplicación. Abre sin conexión.</li>
      <li><b>Actualizar:</b> cuando hay versión nueva aparece un banner; toca Actualizar y los datos no se pierden.</li></ul>`],

    ['Problemas frecuentes', `<ul>
      <li><b>Un partido aparece en todos los períodos:</b> no tiene fecha; asígnala en Partidos.</li>
      <li><b>Un partido no sale en el calendario del informe:</b> su fecha está fuera del período elegido; corrige la fecha o cambia el período.</li>
      <li><b>El PDF sale con colores apagados:</b> en la ventana de impresión elige “Guardar como PDF”, tamaño Carta, márgenes “Ninguno” y activa “Gráficos de fondo”.</li>
      <li><b>Un jugador no aparece en una lista:</b> revisa su categoría o búscalo en Jugadores → Archivo.</li>
      <li><b>“Sin conexión” permanente:</b> revisa tu internet; los cambios se guardan y suben al volver.</li>
      <li><b>El link del cuerpo técnico dejó de funcionar:</b> venció o fue reemplazado; genera uno nuevo en Ajustes.</li></ul>`]
  ];
  K.manualHTML = () => `<div class="card manual">
    <p class="sub" style="margin-top:0">Todo lo que se puede hacer con la aplicación, por función. Toca una sección para abrirla.</p>
    ${S.map(([t, c]) => `<details><summary>${t}</summary><div class="manual-c">${c.replace('{{SCAT5_OFICIAL}}', K.scat5 && K.scat5.enlaceOficialHTML ? ' ' + K.scat5.enlaceOficialHTML('chico') : '')}</div></details>`).join('')}${K.versionHTML()}</div>`;
  K.versionHTML = () => `<div class="version-app"><b>Versión de la app: ${K.version}</b><span>${K.rol === 'admin' ? 'Modo en línea · administrador' : K.rol === 'tecnico' ? 'Modo en línea · cuerpo técnico' : 'Datos solo en este dispositivo'}</span></div>`;
})();

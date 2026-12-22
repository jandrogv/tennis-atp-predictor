# Recarga incremental y edición visible

La diaria y la mensual comparten el mismo scraping. La mensual añade entrenamiento;
no vuelve a descargar los torneos completos. El inicio sigue siendo manual desde
**Actualizar ATP Insight** en el escritorio.

## Chrome durante la recarga

La diaria y la mensual abren Chrome mediante `create_scraping_driver`, en
`src/tennis_pipeline/scraping_functions.py`. La ventana comienza fuera del área
visible y se minimiza antes de visitar ninguna página. Conserva un tamaño de
1280 × 900 para mantener la presentación de escritorio; no utiliza modo headless.
Se mantienen las pausas de acceso y una sesión por página. Los fallos de navegación o análisis también cierran la sesión. Los límites de reintentos figuran más abajo.

El cambio se aplica a las recargas iniciadas después de actualizar el código. No
interrumpe una recarga que ya esté en ejecución. Si necesitas ver una ventana del
scraping mientras sigue abierta, selecciónala con Alt+Tab y pulsa Win+Flecha arriba
para maximizarla en pantalla.

Comprobado en Windows con Chrome 153.0.8010.53 y una página local: ventana
minimizada antes y después de navegar, JavaScript operativo y misma ventana en
primer plano al terminar. Esto no garantiza que Windows nunca produzca un cambio
momentáneo de foco durante el arranque. No se realizó una descarga ATP para esta
prueba ni se modificaron los datos de `data/raw`.

La minimización utiliza la [operación estándar de Selenium](https://www.selenium.dev/documentation/webdriver/browser/windows/#minimize-window).
Las regresiones están en `tests/test_scraping_browser_lifecycle.py`; el navegador
simulado de `tests/test_incremental_scraping.py` incorpora la misma operación.
La comprobación histórica de septiembre incluyó 142 pruebas correctas.

## Resultados, estadísticas y cobertura

El calendario marca `terminado` cuando ha pasado la fecha final. El estado `completado` de `data/raw/tournaments.csv` controla las consultas de resultados. La regla de cierre de la final se mantiene desde el 26/09/2026.

| Valor | Evidencia en el anual | Acción |
| --- | --- | --- |
| 0 | En juego o sin final resuelta | Consultar resultados en la ventana permitida |
| 1 | Final con alguna medición o W/O, o competición de equipos comprobada | Conservar resultados y revisar solo la final parcial cuando corresponda |
| 2 | Final resuelta con ausencia de estadísticas confirmada en la fase decisiva | Reutilizar resultados y mantener nulos los conteos ausentes |

Las pruebas por equipos requieren que los resultados consultados después del final estén cubiertos por el anual. Se conserva un cierre previo con historial. Un libro incompleto no invalida una final consolidada. Los campos `results_saved`, `main_results` y `draw_coverage` indican si hay huecos frente al tamaño esperado. Tener el número previsto no certifica por sí solo todos los cruces.

El libro conserva `stats_status` con los valores `pending`, `available`, `unavailable` y `walkover`. `stats_coverage` distingue cero, parte o los 16 conteos requeridos por el contrato de servicio. Un partido con marcador confirmado puede conservarse sin estadísticas. La elegibilidad del modelo tiene además comprobaciones de coherencia y de contexto. Una retirada tras haber empezado conserva los parciales y el indicador RET, incluso si una vista compacta posterior repite los mismos parciales sin la abreviatura. Un W/O requiere una señal explícita. Una baja sin resultado no da una victoria. Si se contradicen los identificadores de jugador, el estado del encuentro o las fechas verificadas, se revisa el registro antes de continuar.

## Acceso, persistencia y recuperación

- Al leer las estadísticas se comprueban los perfiles de ambos jugadores. Los códigos de ATP permiten reconocer grafías distintas cuando los dos perfiles están presentes en ambas páginas. Si faltan códigos se comprueban los nombres. Una contradicción en el ganador detiene la asociación.
- Un enlace estadístico sin marcador no demuestra que se haya jugado el partido. El registro privado de W/O verificados exige la edición, el código del partido, ambos jugadores en orden y la fuente. Ante un resultado incompatible se detiene la captura.
- Si ATP añade `RET` a los mismos parciales, la preparación conserva la URL publicada cuando coinciden la edición, la ronda, la superficie, los jugadores, el ganador y la posición oficial. Un cambio de parciales o una identificación ambigua sigue bloqueando la sustitución.

- El calendario se lee una vez. En diciembre, si se consulta el año en curso, también se admiten ediciones de la temporada siguiente presentes en esa página que empiecen dentro del horizonte de siete días de la agenda. Sigue siendo obligatorio encontrar la temporada solicitada. Se conserva el nombre recibido, el de ficha, los alias y el Excel anterior por código y temporada. Se conservan las ediciones ausentes de la consulta. Una ficha nueva, modificada, incompleta o pendiente puede volver a consultarse, como máximo una vez en 24 horas tras la última comprobación. Se mantienen los campos útiles ya conocidos.
- Las ventanas siguen siendo de tres días para resultados y siete para cuadros pendientes. Se excluyen resultados, retiradas, bajas, directos, W/O y pases libres antes de abrir un H2H. Un cruce incierto en la lista de resultados no pasa a la agenda únicamente por carecer de enlace de estadísticas. Las abreviaturas del cuadro se contrastan con el nombre del enlace de perfil. Se excluyen cabezas de serie del nombre, plazas por asignar y resultados ya guardados aunque falten en la página actual.
- En una competición por equipos ya cerrada (estado 1 o 2 y fecha final pasada) sin superficie común, el evento `surface_by_match` confirma que cada partido guardado tiene pista conocida y hay al menos dos superficies distintas. No hace falta consultar la ficha solo por ese campo. Si se consulta por otro cambio, una única sede no sustituye las pistas por partido. Los torneos abiertos y las ediciones con evidencia insuficiente mantienen la validación habitual.
- La lectura del CSV anual en captura conserva la precisión de los números guardados para evitar que un cambio en el último decimal provoque otra escritura con las mismas entradas.
- Los rankings se guardan por semana explícita. Cuando la actual carece de fecha se usan las URL históricas fechadas. Se valida el fichero y se elige el último día disponible hasta la apertura de cada edición. Se registra `ranking_date`. Un valor de puntos mal formado de un jugador conocido en una semana guardada queda nulo y genera el aviso `invalid_points`. Para una semana nueva se valida la tabla oficial completa antes de guardar. Se ignoran separadores vacíos y filas de presentación con celdas combinadas sin indicios de jugador. Si falla un registro, el diagnóstico indica semana, fila y causa. La fila se cuenta en el cuerpo HTML, incluidas las filas auxiliares. No equivale al puesto del jugador.
- Se preservan las pausas de 3 y 10 segundos del calendario, 3 de la ficha y del listado de semanas, 10 del ranking, 4 del cuadro y del H2H, y 8 antes de cada intento de estadísticas y otros 8 tras navegar. Las esperas por selectores son adicionales. Un bloqueo detiene la captura. El análisis admite las dos estructuras de estadísticas sobre el mismo documento.
- En los eventos de página, `browser_open` y `navigation` miden apertura y navegación. `pause_seconds` suma las pausas obligatorias dentro de la página. `selector_seconds` mide la espera del selector y `wait_status` registra si se encontró, se agotó el plazo o hubo un error. En cada intento de estadísticas, `pre_request_pause_seconds` mide la pausa anterior a la visita. El tiempo `elapsed` del intento incluye esa pausa y la página. No sumar los intervalos a ese total. El evento del libro mide `write_seconds` por edición.
- Las fichas sin mediciones admiten hasta tres intentos por ventana. Solo tres respuestas explícitamente vacías y un resultado confirmado establecen ausencia. Una final parcial con enlace se revisa como máximo una vez cada 24 horas y tres veces en total, contando la captura inicial. Una respuesta menos informativa conserva la medición anterior. Las discrepancias de identidad o conteos requieren revisión.
- Cada intento terminado se escribe en `data/processed/refresh/capture/statistics/`. Se valida el Excel temporal con el ranking antes de reemplazarlo y se archiva el diario aplicado. Una interrupción permite continuar desde las líneas completas y se preserva el fragmento truncado. Una entrada que no encaje con el partido bloquea la mezcla. Catálogo, anuales y agenda se validan en temporales. Cada sustitución es individual. El conjunto de las fuentes no constituye una transacción.
- La agenda bajo `data/processed/refresh/capture/` se confirma tras guardar y calcular la huella de `atp_matches_test.csv`. Una descarga nueva exige confirmación durante el propio intento. Se comprueban la fase, el estado, la huella, la cabecera, el recuento y los dos participantes de cada cruce. Una incoherencia bloquea la preparación incluso con `--skip-scrape`. Una agenda vacía confirmada permite entregar los resultados sin predicciones ni entrenamiento. Las copias anteriores sin diario siguen siendo legibles.
- Antes de compilar se cotejan las posiciones de la agenda con las variables, la inferencia, las tarjetas y los detalles. Se comprueban los rivales y su orden, la edición, la fecha de referencia, la ronda, la superficie, el ganador previsto, las probabilidades y las señales publicadas. El manifiesto de inferencia vincula las variables y las predicciones mediante sus huellas. Se vuelve a comprobar la procedencia tras compilar. Consulta el [diagnóstico de la entrega](recarga-automatica.md#comprobar-la-vuelta-de-las-predicciones).
- Ante una interrupción conserva el diario y la última versión de los archivos. Revisa el registro, la identidad de la edición y la causa del fallo antes de la siguiente ejecución manual autorizada. No fuerces el cierre editando los estados. Las pruebas deben usar carpetas aisladas, material guardado y dobles de navegador.

### Recuperación desde la aplicación

Al pulsar **Diaria**, el actualizador comprueba los archivos locales de preparación y compilación. Antes de abrir ATP, el capturador valida el catálogo de jugadores. Antes de consultar estadísticas comprueba los destinos de las ediciones, los libros de finales que debe revisar y la correspondencia de los diarios abiertos.

- Ante un fallo transitorio al navegar fuera de las estadísticas, espera 15 segundos y repite la navegación una vez. Mantiene las pausas normales. Un desafío de acceso o una desconexión identificada detienen la captura.
- Una ficha ilegible con marcador confirmado y sin mediciones puede quedar pendiente mientras se descargan otras. Si otra consulta de esa edición aporta mediciones válidas, se vuelve a intentar al final de la edición dentro del límite habitual. Dos fichas ilegibles pendientes, un conflicto de identidad o conteos, o agotar los tres intentos sin respuesta detienen el proceso.
- Si queda una incidencia abierta, consulta `statistics_review.json`, los eventos `statistics_review` del registro y los diarios bajo `capture/statistics/`. Se conservan las demás descargas y el libro anterior de la edición afectada. La entrega queda bloqueada. Al volver a ejecutar la diaria se contrastan los intentos guardados con los resultados actuales. Un límite agotado o un bloqueo reciente requieren respetar la ventana de 24 horas.
- Si falla el procesamiento local tras confirmar la agenda, se puede pulsar **Diaria** otra vez. El actualizador consulta `capture/resume.json` y verifica la entrega anterior. Reutiliza una captura de hasta 15 minutos si coinciden el día local y UTC con los de la captura, la agenda, el inventario de fuentes y código y las huellas de los destinos activos. Cada intento prepara y verifica una entrega nueva. El plazo siempre se cuenta desde la agenda original. Tras una entrega correcta se vuelve a consultar ATP.

## Lista de torneos de la web

Se conserva el último cuadro jugado hasta que la nueva edición tenga resultados.
Si hay pronósticos, también aparece la edición a la que pertenecen. Para incluir
una edición de la temporada siguiente deben coincidir su ID en el catálogo oficial
y en los pronósticos. La partición de estadísticas sigue al último anual con
resultados. Una edición nueva sin predecesora puede figurar como próxima.
La correspondencia por código ATP evita duplicados por cambios de patrocinador.

La temporada prevalece sobre la fecha de inicio: una United Cup de enero puede
comenzar en diciembre del año anterior. Las eliminatorias individuales históricas
de Copa Davis no se convierten en decenas de torneos adicionales del calendario.
Esta selección afecta a los archivos de torneos de la web, no al histórico de
entrenamiento ni a los datos originales.

## Verificación y despliegue local

Validacion final: **110 pruebas Python y 15 pruebas Node pasan**.

Las pruebas cubren estados 0/1/2, semifinales/finales ausentes, páginas vacías frente
a Cloudflare, conservación de resultados sin estadísticas, fusión con igual número
de filas, reutilización de fichas, huecos antiguos y sustitución de ediciones.

En la copia de validación del 25/09/2026, 35 de 52 torneos se pudieron marcar como
completos sin red y 17 siguieron pendientes. La exportación de prueba produjo 46
ediciones de 2026 y 20 de 2025, sin slugs ni IDs duplicados. Las cifras cambiarán
cuando se consoliden los datos que se están descargando.

La carga que ya estaba abierta conserva el código Python importado al arrancar.
La nueva lógica de scraping y la columna `completado` se aplican al próximo inicio;
no se interrumpe un torneo para introducir cambios en memoria. No se ha publicado
la web ni se ha dado por terminada la recarga real en curso.

Archivos modificados: `scraping_functions.py` (descarga y caché), `scraping.py`
(selección y consolidación por temporada), `consolidation.py` (edición visible) y
el nuevo `tournament_sync.py` (estados y fusión). Las pruebas nuevas están en
`test_tournament_sync.py`, `test_incremental_scraping.py` y
`test_rolling_tournament_editions.py` y `test_incremental_annual_consolidation.py`; se retiró la prueba de la recuperación
antigua por fecha en `test_scraping_catchup.py`. El resto de esa prueba de errores
se conserva.


Actualizacion del 26/09/2026: el usuario detuvo la ejecucion antigua. Se completo
la migracion autorizada a `data/raw/` (12 archivos verificados con respaldo). Se
inicio una validacion diaria real con las nuevas rutas y la logica incremental.


La validacion real detecto el caso de una edicion sin Excel pero con estadisticas
ya presentes en su CSV anual. La descarga ahora recupera esas estadisticas por
pareja exacta y unica de jugadores dentro de la misma edicion; conserva valores ya
descargados y no asocia cruces ambiguos. Esto evita repetir consultas por la mera
ausencia del Excel. Tambien se confirmo el alias Younes Lalami -> Younes Lalami
Laaroussi, ID 207794: la ficha ATP
https://www.atptour.com/en/players/younes-lalami/l0ck/overview muestra Marruecos y
18/04/2001, que coinciden con el catalogo local.

Comprobacion adicional del 26/09/2026:
- Pasan las 9 pruebas de migracion, destinos diaria/mensual y recuperacion de
  estadisticas, incluida `test_download_history_integration.py`. Esta ultima
  ejecuta dos veces la descarga en una carpeta temporal: reutiliza el partido
  correcto, excluye otro torneo y otra temporada, y consulta solo el pendiente.
- La funcion real de asignacion de IDs, aplicada en memoria a los 1396 partidos
  del listado recien descargado, deja 0 jugadores sin ID con los alias actuales.
- La prueba diaria real sigue descargando Australian Open. El proceso arranco
  antes de los cambios de recuperacion anual y del alias de Lalami; los cargara
  en el siguiente inicio. La validacion completa de principio a fin sigue
  pendiente. Estas comprobaciones no modificaron archivos de data/raw.

Proteccion adicional de la consolidacion anual (26/09/2026):
- Se reprodujo con una prueba la perdida de un partido ya guardado al recibir
  solo parte de un torneo. `_build_completed_matches` ahora usa
  `merge_annual_matches`: actualiza coincidencias y conserva filas omitidas y
  estadisticas anteriores cuando la descarga trae valores vacios.
- Las parejas que se enfrentan mas de una vez se distinguen por enlace o ID
  oficial; si el historico no permite distinguirlas, se informa del conflicto
  antes de reemplazar el CSV. No se adivina la correspondencia.
- Validacion: `python -m pytest tests -q`: 119 pruebas superadas. Ejecutar pytest
  sin indicar `tests` tambien recorre antiguos resultados bajo `data/Test`,
  algunos con permisos restringidos; por eso se indica la carpeta de pruebas.
- Cambios: `scraping.py`, `tournament_sync.py`, la nueva prueba
  `test_annual_partial_refresh.py` y la expectativa del orden de normalizacion
  en `test_scraping_migration.py`. La ejecucion activa debera reiniciarse para
  cargar esta correccion, respetando el final del torneo o la autorizacion del
  usuario para detenerla antes. Aun no se da por completada la prueba diaria.


Validacion tras la aclaracion del usuario: 121 pruebas Python pasan. En la copia
`data/processed/refresh/validation/final-checkpoint-20260926-094652`, 39 torneos
quedan cerrados y 13 pendientes. Australian Open, Marrakech, Barcelona y Roland
Garros se excluyen. Se corrigio tambien la union de Excel antiguos sin id_num:
el enlace oficial permite conservar las 225 estadisticas de Roland Garros en
238 filas, sin duplicarlas. La ejecucion anterior se detuvo con autorizacion
explicita el 26/09/2026 a las 09:47, conservando un Excel legible y una copia en
`data/processed/refresh/backups/stop-australian-open-20260926-094723`.

Reinicio del 26/09/2026 a las 14:33:
- 122 pruebas Python superadas. La copia de validacion
  `data/processed/refresh/validation/final-checkpoint-20260926-143131`
  reconoce 40 torneos cerrados y 12 pendientes, todos desde julio.
- Las eliminatorias Davis 8096/8097 se cierran cuando la lista de resultados
  consultada despues de finalizar esta cubierta por el historico. No exigen
  una final individual ni estadisticas antiguas que ATP no ofrecia. Se admiten
  los enlaces duplicados de un mismo enfrentamiento individual de una eliminatoria.
  Una lista incompleta o consultada antes del final no cierra el torneo.
- El reinicio real usa las correcciones de finales, reutilizacion anual,
  claves de cache y conservacion de partidos durante la consolidacion. Registro:
  `data/processed/refresh/logs/20260926-143312-daily-validation.log`.
  El resultado completo de esta ejecucion sigue pendiente.

Cierre de la validación del 26/09/2026:
- La recarga iniciada a las 14:33 terminó a las 17:01:14 con status=success
  y error=null en data/processed/refresh/state.json.
- El catálogo queda con 49 torneos completos y 3 pendientes: Chengdu y Hangzhou
  (finalizan el 29/09), y Laver Cup (finaliza el 27/09).
- Se completaron la exportación pública, su verificación y la compilación web.
  La web local muestra Nombre_final, validado también con Chromium.
- Ese cierre del 26/09 se verificó en local. La web se integró posteriormente
  en `main`; la entrega del 30/09 incorpora también sus datos públicos renovados,
  con autorización expresa del usuario.

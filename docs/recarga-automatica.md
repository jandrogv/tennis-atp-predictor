# Recarga de datos desde Windows


## Destino vigente de los datos (26/09/2026)

La recarga diaria y mensual escriben directamente en **`data/raw/`**, que es la
entrada del resto de scripts. La restriccion de ediciones manuales en esa carpeta
no impide que el pipeline autorizado actualice sus CSV y Excel. Las ediciones
manuales adicionales siguen requiriendo permiso explicito del usuario.

Se han migrado 12 archivos nuevos o actualizados desde la antigua copia
`data/processed/refresh/source/`: catalogo de jugadores, catalogo y lista de
partidos, cinco rankings y cuatro Excel de torneos. Cada archivo se ha verificado
byte a byte. Los archivos sustituidos tienen copia previa bajo
`data/processed/refresh/backups/raw-migration-20260926-092032-753912/`.
La copia antigua se conserva como respaldo y no se vuelve a importar tras marcar
la migracion como completa. El marcador esta en
`data/processed/refresh/raw_source_migration.json`.

Torneos y rankings se guardan tras sus fases, y las estadisticas de los partidos
se guardan progresivamente en `data/raw/Torneos/`. Los resultados procesados,
predicciones y modelos mantienen sus carpetas de salida separadas.

## Solución instalada

Abre **Actualizar ATP Insight** en el escritorio. Pulsa **Iniciar recarga diaria**
o **Iniciar recarga mensual**. Se abre una segunda pantalla con la fase, las
etapas, el tiempo y un resumen visual. El registro técnico está disponible con
un botón, sin terminal. Abrir la app no inicia la descarga. Consulta [la guía de la app](recarga-app-escritorio.md).

En la app la recarga comienza al pulsar Iniciar. La antigua tarea de Windows
está retirada. No se ejecuta al iniciar sesión ni a una hora fija.
Reinstalar con `scripts/install_refresh.ps1` mantiene este comportamiento manual.

La aplicación y los lanzadores de consola comparten el bloqueo de la recarga.
Se puede actualizar varias veces en un mismo día.

## Comandos locales de Windows

Estos comandos requieren la instalación local completa, con la carpeta privada
`scripts/`, el entorno `.venv` y las dependencias de la web. Desde la raíz en
PowerShell se puede consultar el modo sin descargar, entrenar ni escribir datos.

```powershell
.\scripts\refresh_web_data_and_build.ps1 -DryRun
.\scripts\full_run_and_build_web.ps1 -DryRun
.\scripts\build_web_only.ps1 -DryRun
```

El diagnóstico muestra la decisión o las rutas previstas. Omite las comprobaciones
de ejecución. Quitar `-DryRun` inicia la operación correspondiente.

| Lanzador | Equivalencia en `launch_refresh.ps1` | Efecto de la ejecución real |
|---|---|---|
| `refresh_web_data_and_build.ps1` | `-Mode daily` | Diaria con el modelo existente. Actualiza entradas y prepara la entrega local. |
| `full_run_and_build_web.ps1` | `-Mode monthly` | Mensual con entrenamiento, evaluación y posible sustitución del modelo si las predicciones están habilitadas. |
| `build_web_only.ps1` | `-Mode build` | Verifica una copia de `web/public/data/` y compila en `data/processed/web-builds/build-…/web/.next/`. |

El tercer comando equivale a `python -m tennis_pipeline.auto_refresh --build-only`
con el entorno activado y `PYTHONPATH=src`. Conserva cada copia en disco, también
si falla. Deja intactos los datos, la compilación activa y el estado de la última
recarga. Si hay una entrega interrumpida, se detiene para revisar el diario.

Los lanzadores resuelven la raíz desde su ubicación y devuelven el código de
Python. El código 2 puede indicar un bloqueo ocupado o argumentos incorrectos.
Con el código 3 consulta `prediction_block_reason` en el estado de la recarga.
Las opciones retiradas de año fijo y publicación automática se rechazan.
La mensual admite únicamente los ajustes operativos `notebook_legacy`,
`standard` y `cpu`. Ningún lanzador ejecuta Git ni despliega.

En diaria o mensual, `-SkipScrape` reutiliza las entradas locales y mantiene
las escrituras posteriores, incluido el posible entrenamiento mensual. El
lanzador común sin modo requiere `-DryRun` o la opción histórica `-Automatic`.
Esta última puede elegir una mensual según la antigüedad del modelo.

### Captura independiente

La sintaxis de la etapa es `python -m tennis_pipeline.pipeline scrape --raw-dir "<directorio preparado>"`.
Añade `--year <año>` para elegir otro calendario. Sin año se usa el de captura.
Es una operación real con acceso a ATP y escritura en el directorio indicado.
La etapa independiente queda fuera del bloqueo de la aplicación. La CLI rechaza
un destino ausente, otro directorio de salida o `--current-year` antes de abrir
el navegador. Para las pruebas usa un navegador simulado y entradas aisladas.

## Comparación de opciones

| Opción | Ventaja | Limitación |
| --- | --- | --- |
| Acceso directo | Un doble clic, con progreso visible | Requiere acordarse |
| Carpeta Inicio | Fácil de configurar | Solo se activa al iniciar sesión, sin reintentos propios |
| Programador de tareas + acceso directo | Automático, con reintentos y ejecución manual | Necesita este PC y sus dependencias |
| Servidor o servicio en la nube | Funciona con el PC apagado | Requiere alojamiento y adaptar Selenium y almacenamiento |

La opcion elegida es el acceso directo, segun la preferencia actual del usuario.
Reutiliza el pipeline Python y añade CustomTkinter para la interfaz. La app recomienda
la mensual cuando el modelo necesita actualizarse, pero el usuario decide el modo.

## Qué ocurre en cada recarga

- Diaria: descarga ATP → features → predicción → consolidación → estadísticas →
  preparación y verificación en copia → compilación de la web local → entrega recuperable.
- Mensual: el mismo flujo, añadiendo entrenamiento y evaluación antes de predecir.
- La mensual sustituye a la diaria ese día: no se descarga ni calcula todo dos veces.
- Para recomendar la mensual se usa un mes natural desde `created_at` del manifiesto de entrenamiento. Por
  ejemplo, un entrenamiento del 31 de enero vence el último día de febrero.
- Si no hay modelo/manifiesto válido o quedó una mensual interrumpida, se recomienda mensual.
- La selección explícita se respeta: diaria conserva el modelo; mensual fuerza
  entrenamiento. El modo automático de la CLI mantiene la decisión por antigüedad.
- Las fechas de éxito solo avanzan al completar todas las fases, incluida la web.
  Los fallos quedan registrados y permiten reintentar. Ante un error controlado de
  entrenamiento o de las fases posteriores, se restauran los archivos del modelo
  anterior. Un apagado forzoso puede dejar salidas parciales; la siguiente mensual
  vuelve a generarlas y nunca interpreta esa ejecución como un éxito.

### Entrega local recuperable

Cada ejecución usa un directorio propio bajo `data/processed/refresh/releases/`. La consolidación y las estadísticas se preparan allí. La temporada procede del anual con datos y del manifiesto. El día real UTC sigue determinando la vigencia de las predicciones. La preparación requiere `ATP_WEB_SOURCE_DIR` y `ATP_WEB_TARGET_DIR` explícitos. Este último debe ser nuevo y estar separado de los datos anteriores. El orquestador fija también `ATP_WEB_PREVIOUS_DIR` para preservar enlaces y reutilizar particiones contrastadas.

Al terminar la captura, `inputs.json` registra en la carpeta privada de la ejecución la hora del inventario, la confirmación de agenda cuando esté disponible y las huellas SHA-256 de los anuales, catálogos, libros, rankings, correcciones, entrada histórica y código de cálculo y entrega. Si esas fuentes cambian antes de terminar la compilación, se bloquea el intercambio. `verified.json` vincula el identificador de ejecución, los contratos del modelo, los dos inventarios de entradas y cobertura y las huellas de salida. La hora del inventario no demuestra cuándo se jugó un partido. No publicar los informes privados.

No se necesita reinstalar Next. La copia de compilación referencia las dependencias locales. El verificador comprueba las tablas, las estadísticas y sus relaciones antes de compilar. Solo tras validar la salida completa y las huellas se mueven `final/`, `pipeline_manifest.json`, `web/public/data/` y `web/.next/`. Hace falta espacio para los dos conjuntos, permisos de escritura y el mismo volumen. Mantener el servidor local de esa carpeta cerrado durante el intercambio.

Cada cambio de nombre es atómico. El conjunto usa un diario y puede haber un intervalo de indisponibilidad entre movimientos. Si falla la preparación o el build queda el conjunto anterior. Ante una interrupción durante el intercambio, el actualizador restaura la versión anterior bajo bloqueo antes del siguiente intento. Para limitar la operación a esa recuperación se puede ejecutar desde la raíz activada `python -m tennis_pipeline.auto_refresh --recover-web`. Si otro escritor ha modificado una copia se conserva el diario y se requiere revisar las huellas. No forzar renombrados ni borrar las copias. El indicador de entrega terminada es `committed.json`. La versión previa está en `previous/` y la recuperación se registra en `recovered.json`.

Este mecanismo abarca los cuatro destinos indicados. El progreso de captura, las variables, los modelos, la evaluación y las predicciones privadas tienen su propio ciclo. No equivale a una copia general del proyecto ni publica datos en Internet.

### Comprobar la vuelta de las predicciones

Desde la raíz, el siguiente diagnóstico local lee el último intento. No inicia una recarga, abre el navegador, carga el modelo ni recupera archivos.

~~~powershell
$env:PYTHONPATH = "src"
.\.venv\Scripts\python.exe -B -m tennis_pipeline.refresh_audit
~~~

El estado y el evento de fin identifican la entrega mediante `delivery_id`. El valor `capture_mode` distingue una consulta nueva (`fresh`), la recuperación de una captura reciente (`resumed`) y la omisión de descarga (`skipped`). El diagnóstico contrasta el registro, el diario de agenda, los tiempos, los manifiestos privados y las huellas de los cuatro destinos. Conserva los archivos privados hasta terminar la comprobación.

| Código del diagnóstico | Interpretación |
|---|---|
| 0 · `confirmed` | Diaria con descarga nueva, agenda no vacía, inferencia acreditada y todas las tarjetas vigentes según el día UTC. La cobertura confirma cero W/O aptos. |
| 3 · `pending` | Falta evidencia de una jornada real con predicciones. Consulta `pending_reasons`. Puede haber datos válidos en una entrega anterior, reanudada, simulada o con predicciones ya caducadas. |
| 1 · `invalid` | Intento fallido o pruebas incompletas o incompatibles. Conserva el registro y revisa la causa antes de otra ejecución. |

Estos códigos describen la comprobación posterior. La recarga conserva su propio código de salida. `scheduled` cuenta los cruces confirmados y `visible_utc` aplica el fin de cada edición a las tarjetas de la entrega. La vigencia local no acredita la hora de juego, la precisión del modelo ni el estado de un despliegue remoto.

Si hubo descarga nueva, `statistics_repeated` cuenta intentos con ordinal mayor que uno, incluidos los que continúan un diario anterior. `statistics_retries_in_run` solo cuenta consultas adicionales al mismo partido dentro de la descarga. Las pausas, la navegación y la espera de selector están incluidas en la duración total. `incomplete_timings` indica mediciones incompletas y `null` señala la ausencia de mediciones para un intervalo.

El bloque `continuity` compara las tarjetas actuales con las de la entrega inmediatamente anterior. Para usar la copia anterior, su huella debe coincidir con la registrada antes del intercambio. Si el estado es `compared`, contrasta `previous_cards` y `current_cards` con `compared`, que cuenta solo los cruces identificados de forma única en ambas entregas. `ambiguous` cuenta los grupos comunes con más de una ficha en alguna de ellas. Con cero cruces comparables no se puede concluir que las fichas sigan iguales.

La comparación usa edición, ronda, superficie y pareja de jugadores en cualquier orden. `order_changes` indica cuántas parejas invirtieron el orden, `url_changes` cuántas cambiaron de enlace y `reassigned_urls` cuántos enlaces anteriores apuntan ahora a otro cruce. `favorite_changes` cuenta cambios de ganador pronosticado. `probability_changes` y `max_delta_pp` se refieren al mismo jugador en ambas fichas. La diferencia máxima se expresa en puntos porcentuales. Revisa las variables de entrada y el modelo antes de atribuir un cambio al orden.

`not_applicable` indica que la entrega actual carece de tarjetas. `no_previous` indica que se registró la ausencia de datos previos, `unverified` que la ruta o la huella no concuerda y `unavailable` que faltan evidencias legibles para la comparación. Este bloque es informativo y no modifica los códigos de salida.

### Datos actualizados sin partidos próximos

Cuando ATP confirma una agenda vacía, la diaria conserva el modelo y actualiza resultados, rankings y web. El registro indica `success_with_warnings` y el proceso devuelve el código 3. La fecha de la entrega se guarda en `last_data_success`. La fecha de la última ejecución con predicciones puede ser anterior. Consulta `prediction_block_reason` antes de interpretar el aviso. Una agenda vacía por sí sola no requiere entrenar.

Si una captura ya terminó y falla una fase posterior, se puede reanudar esa diaria con `--mode daily --skip-scrape` tras comprobar el registro y la vigencia de las entradas. El actualizador comprueba la huella de la agenda. Una captura fallida o sin confirmar requiere resolver el problema de origen.

### Estadísticas corregidas y modelo anterior (05/10/2026)

La diaria del 5 de octubre descargó los datos, pero se detuvo antes de predecir:
72 encuentros de Chengdu, Hangzhou, Beijing y Tokyo incorporaban el contrato
`atp-service-counts-v1`, incompatible con las rutas del modelo activo. No fue un
fallo de descarga ni de nombres. Los avisos de estadísticas ATP vacías eran
incidencias recuperables distintas del error final.

El actualizador comprueba ese contrato antes de generar variables. Cuando encuentra
la versión corregida y el modelo seleccionado todavía no es compatible, actualiza
resultados, cuadros, jugadores, rankings y
estadísticas de presentación sin construir entradas para el modelo ni ejecutar
predicciones. El Elo mostrado se calcula directamente con ganadores, perdedores
y superficies; no consume estadísticas al servicio ni variables antiguas.
Las estadísticas de presentación tampoco se enriquecen con variables del modelo
guardadas antes de la transición. No se borran versiones ni se reproduce el
defecto estadístico para mantener la compatibilidad.

Los artefactos de `models/atp`, `data/predictions` y las variables anteriores
permanecen intactos. Las tablas web de predicción quedan vacías en esta modalidad
para evitar presentar probabilidades anteriores como recién calculadas. El estado
es `success_with_warnings`, con `prediction_status=blocked` y motivo explícito;
la CLI devuelve **3**, que la app interpreta como **Datos actualizados · predicciones
pendientes**. Un fallo real de consolidación, exportación, validación o compilación
sigue siendo `failed`, con salida **1**.

`last_data_success` registra la actualización de datos. `last_success` y
`last_monthly_success` solo avanzan cuando también se han completado las fases
correspondientes del modelo. Mientras el modelo seleccionado carezca de contrato
compatible, una mensual también actualiza únicamente los datos y omite el
entrenamiento. La transición aprobada que se describe a continuación habilita de
nuevo entrenamiento y predicciones; no activa V3.

También se corrigió la compilación local en Windows: Control de aplicaciones
bloquea el módulo nativo SWC de Next.js y Turbopack no puede usar la alternativa
WebAssembly. El actualizador ejecuta `npm run build -- --webpack` en Windows,
conservando la compilación y sus comprobaciones. No modifica las políticas de
seguridad de Windows ni la configuración de compilación de Vercel.

### Transición estadística aprobada y selección mensual

El constructor opcional `--statistics-contract atp-service-counts-v1` reconstruye
los tres splits desde los anuales, sin reutilizar las variables antiguas. Conserva
la metodología operativa `notebook_legacy` y sus 77 variables, pero registra
`feature_contract_version=notebook-service-counts-v1` y el contrato estadístico
en variables, manifiesto de entrenamiento, ganador y artefactos de candidatos.

Antes de incorporar una fila comprueba que los conteos sean números finitos,
enteros y no negativos, y que sean compatibles primeros/segundos servicios,
puntos ganados, aces, dobles faltas y puntos de break. Las filas observadas
incoherentes se excluyen de las entradas del modelo, con un recuento por fichero;
no se inventan denominadores ni se reproducen los errores del extractor anterior.
Los datos sin marcador se someten también a estos controles. La coherencia
aritmética no certifica orientación histórica, procedencia ni disponibilidad UTC.
La transición tampoco corrige manualmente raw ni realiza otra extracción.

Los resultados completos de la web se leen por separado de esas entradas:
un partido excluido del modelo por estadísticas incorrectas conserva su resultado
y su posición en el torneo. Rankings, perfiles y cuadros siguen actualizándose.

**La diaria utiliza el ganador del último entrenamiento mensual.** La mensual
compara de nuevo los candidatos del perfil estándar sobre los mismos splits y
elige el mejor con el criterio existente: compara ROC AUC y, entre candidatos a
una distancia de hasta 0,005 del máximo, prioriza menor Brier y log loss; los desempates usan F1,
accuracy y ROC AUC. Sin métricas de calibración, ordena por ROC AUC, F1 y accuracy. No fija
una familia ni conserva el ganador anterior por conveniencia. El manifiesto
selecciona el artefacto, y predicción/evaluación verifican su nombre y ambos
contratos. Un modelo anterior o una versión desconocida siguen rechazados.

La preparación aprobada usa un candidato aislado, evaluación y predicciones
aisladas, con copia del modelo y derivados anteriores antes de activarlo. El
registro privado de esta transición está en
`data/processed/statistics-transition-20261005-165347/`; los candidatos se guardan
en `models/statistics-transition-20261005-165347/`. La separación histórica/año
actual y las limitaciones de fuga del modo operativo se conservan: no constituye
una validación `strict-pre-match-v3` ni demuestra mejora frente al modelo previo.

Comparación del 05/10/2026, con 98.015 filas de entrenamiento, 1.146 de evaluación
y 77 variables en ambos candidatos:

| Candidato | Accuracy | ROC AUC | Brier | Log loss |
| --- | --- | --- | --- | --- |
| `xgboost` — seleccionado | 0,8342 | 0,9191 | 0,1143 | 0,3624 |
| `xgboost_calibrated_sigmoid` | 0,8255 | 0,9139 | 0,1202 | 0,3819 |

Se excluyeron siete filas históricas y 1.617 del año actual por conteos
incoherentes. Se conservaron los 3.442 resultados de torneos, sus ganadores y
marcadores. El candidato produjo dos predicciones con probabilidades válidas;
su nombre coincide con el ganador calculado a partir de las métricas.

### Compilación Windows sin intentar la DLL bloqueada

Los comandos npm de desarrollo, compilación e inicio pasan por
`web/scripts/next-cli.mjs`. En Windows selecciona Webpack e inicializa el
WebAssembly de la misma instalación de Next.js antes de cargar el compilador,
incluidos los procesos auxiliares, mediante `NODE_OPTIONS --import`. Conserva
las opciones Node preexistentes. En otras plataformas utiliza el comando y el
compilador normales de Next.js; Vercel conserva su bundler predeterminado.

`next-wasm.mjs` exige que el binding devuelto sea WebAssembly. Solo omite el aviso
obsoleto de `experimental.useWasmBinary` que el SDK emite durante esa llamada;
comprueba después el binding y conserva los fallos de carga y restantes errores.
No edita `node_modules` ni usa variables de prueba de Next; tampoco cambia
Control de aplicaciones ni incorpora nuevas dependencias. La versión de
Next.js permanece fijada; las pruebas del runtime deben pasar al actualizarla.

Archivos de esta transición:

| Archivo | Finalidad |
| --- | --- |
| `src/tennis_pipeline/validation.py` | Coherencia de conteos y compatibilidad de entradas/modelos |
| `src/tennis_pipeline/features.py` | Reconstrucción explícita, filtrado y contrato de variables |
| `src/tennis_pipeline/training.py` | Comparación habitual y contratos del ganador/candidatos |
| `src/tennis_pipeline/prediction.py`, `evaluation.py` | Verificación del contrato y ganador seleccionado |
| `src/tennis_pipeline/pipeline.py`, `auto_refresh.py` | Transición explícita y reutilización diaria/mensual automática |
| `src/tennis_pipeline/consolidation.py` | Resultados de presentación independientes del filtrado estadístico |
| `web/package.json`, `web/scripts/next-cli.mjs`, `next-wasm.mjs` | Arranque del compilador y sus procesos en Windows |
| `tests/test_statistics_transition.py`, `test_auto_refresh_execution.py` | Conteos, exclusiones, versiones, ganador dinámico, predicción y orquestación |
| `web/scripts/next-runtime.test.mjs` | CLI instalada y binding WebAssembly en un proceso auxiliar real |

Las protecciones originales de versiones desconocidas y V3 siguen vigentes.
Se validan también los datos exportados, privacidad y la compilación completa.

Activación y recuperación verificadas el 05/10/2026:

- El entrenamiento terminó a las 17:24 y su ganador compatible quedó activo en
  `models/atp`, con referencias operativas en todos sus manifiestos.
- La diaria de comprobación terminó a las 18:59:52 con `success`,
  `prediction_status=updated` y dos predicciones. Usó los datos ya descargados,
  sin scraping; la huella del ganador fue idéntica antes y después de la diaria.
- La exportación y la compilación completa pasan. El registro no contiene el
  bloqueo de predicciones ni el intento de cargar el SWC nativo de Windows.
- Las 102 pruebas Python enfocadas y las nueve pruebas Node de runtime/privacidad
  pasan. La comprobación de privacidad se repitió sobre las salidas nuevas.
- Las 130 huellas protegidas ajenas a la activación siguen iguales. Raw,
  originales y muestras permanecen intactos; se verificaron también las huellas
  del modelo anterior en su copia de reversión.

Copia del modelo anterior: `models/atp-before-service-counts-20261005-185302/`.
Copias de derivados y estado:
`data/processed/statistics-transition-20261005-165347/activation-20261005-185302/backups/`.
Registro: `data/processed/refresh/logs/20261005-185302-monthly-transition.log`.
La evidencia privada de activación está en `activation-validation.json` dentro
de la carpeta de esta transición. El estado registra este entrenamiento validado
como la última mensual; las próximas mensuales vuelven a comparar candidatos.

Revisión de la web local en Chrome sin ventanas visibles, a 1440×1000 y 390×844:
14 comprobaciones de modelo, predicciones/filtros, dos detalles de predicción,
rankings y los torneos de Beijing y Tokyo pasan sin errores de consola ni
superposición de errores de Next.js. Las probabilidades coinciden con la nueva
exportación; las tablas conservan 42 resultados en cada torneo. El cuadro
ampliado de ordenador conserva cuatro rondas, 15 nodos y 14 conexiones rectas;
en móvil se conserva la lista de la ronda seleccionada. El plugin Browser no
estaba disponible, por lo que se utilizó Playwright ya instalado.

Para recuperar una ejecución cuya descarga ya terminó, sin volver a visitar ATP:

```powershell
python -m tennis_pipeline.auto_refresh --mode daily --skip-scrape
```

Este comando reemplaza los derivados de la recarga y la exportación web local;
no modifica manualmente raw. El acceso de escritorio conserva su uso habitual.

Archivos de implementación modificados en esta reparación (privados, respetando
`.gitignore`):

| Archivo | Cambio |
| --- | --- |
| `src/tennis_pipeline/validation.py` | Lectura previa del contrato de las fuentes; rechaza versiones desconocidas |
| `src/tennis_pipeline/pipeline.py` | Ruta de consolidación sin variables ni predicciones incompatibles; manifiesto con bloqueo |
| `src/tennis_pipeline/consolidation.py` | Resultados y Elo desde identidades/metadatos observados, excluyendo estadísticas del modelo y registros sin metadatos web necesarios |
| `src/tennis_pipeline/auto_refresh.py` | Continuación de datos, estado con aviso, fechas de éxito separadas, mensual sin entrenamiento incompatible y reanudación sin scraping |
| `src/tennis_pipeline/refresh_app.py` | Mensaje y etapas de compatibilidad; no muestra éxito de predicción o entrenamiento omitidos |
| `scripts/prepare_match_statistics.py` | Opción para no incorporar contexto de variables anteriores |
| `scripts/launch_refresh.ps1` | Reconoce el código 3 como actualización de datos con aviso, sin tratarlo como un fallo general |
| `tests/test_refresh_statistics_compatibility.py` | Regresión de bloqueo previo, conservación de artefactos, fuentes de resultados y metadatos incompletos |
| `tests/test_auto_refresh.py` | Reanudación y código de salida distinto para datos actualizados con predicción bloqueada |
| `tests/test_auto_refresh_execution.py` | Orquestación diaria/mensual, fallos posteriores y modelo conservado |
| `tests/test_refresh_app.py` | Estado visual de compatibilidad en ambos modos |

Se actualizaron esta guía, `docs/recarga-app-escritorio.md` y la sección de
compatibilidad de `docs/validacion-temporal-estricta.md`. Las 153 pruebas enfocadas
de recarga, interfaz, contratos, extracción, estadísticas y consolidación pasan.
La prueba de la nueva ruta falló antes de implementar la reparación. La salida
aislada real tiene 66 torneos y ranking del 05/10/2026; la validación Node comprueba
20 CSV y 2.807 estadísticas enlazadas, sin errores críticos. Las predicciones
vacías son el resultado esperado del bloqueo, no un nuevo fallo de descarga.

La recuperación operativa del 05/10 terminó a las **13:17:33** sin repetir el
scraping ni entrenar. El estado quedó en `success_with_warnings`, sin error;
`last_data_success` avanzó y las fechas de éxito completo/mensual conservaron el
28/09/2026. Se verificaron por SHA-256 156 archivos protegidos, incluidos raw,
modelos, variables y predicciones anteriores: ninguno cambió. Las salidas
sustituidas tienen respaldo en `data/processed/refresh/backups/recovery-20261005-130442/`.

La validación operativa revisó 21 CSV (incluido el diagnóstico opcional), sin
errores críticos. En Chrome invisible se comprobaron ranking/búsqueda, estado
vacío de predicciones, Table/Draw y enlaces de detalle de Beijing y Tokyo, en
1440×1000 y 390×844. Los dos torneos tienen 40 resultados; el cuadro ampliado de
ordenador conserva cuatro rondas y 14 conexiones rectas, y el móvil conserva
la lista de la ronda seleccionada. No se encontraron errores de consola ni
de ejecución. Se usó el Playwright ya instalado porque el plugin Browser no
estaba disponible. Las siete pruebas de privacidad también pasan.

Las 12 identidades pendientes del ranking más reciente siguen registradas en
`ranking_identity_validation.csv` y se excluyen del ranking público hasta
resolverlas; no fueron la causa del fallo de esta diaria. No se editó el catálogo
de jugadores para esta reparación. Los avisos de ausencia de campeón en eventos
por equipos y de tablas de predicciones vacías no bloquean la actualización.

El scraping existente abre ventanas de Chrome y necesita Internet. El entrenamiento
mensual consume más CPU y tarda más; se conserva `standard`, `notebook_legacy` y
`cpu`. El acceso manual no impone un limite de tiempo al torneo.

## Resultado del análisis del flujo anterior

Los antiguos lanzadores duplicaban las etapas y llamaban a tareas npm ausentes.
Ahora delegan en `tennis_pipeline.auto_refresh`. Durante la recarga, el orquestador
ejecuta `prepare-web-data.mjs` y `verify-web-data.mjs` con Node y reserva
`npm run build` para la compilación de la copia.

La seleccion incremental distingue `terminado` de `completado`: recupera huecos
antiguos, reutiliza las ediciones descargadas y conserva resultados cuyas
estadisticas ATP estan vacias. La web sustituye cada edicion del ano anterior
cuando hay resultados de la nueva. El comportamiento vigente y sus estados se
detallan en [recarga-incremental-torneos.md](recarga-incremental-torneos.md).

El último entrenamiento encontrado al instalar fue del **27/06/2026** y el último
manifiesto de pipeline encontrado terminó el **11/08/2026**. A fecha de la revisión
(25/09/2026), la próxima ejecución corresponde a una recarga mensual.

El modelo actual entrena con años anteriores y evalúa con la temporada actual.
Reentrenar mensualmente no incorpora automáticamente la temporada actual a los
datos de entrenamiento. Además, `notebook_legacy` conserva variables Elo posteriores
al partido: sus métricas no deben interpretarse como validación predictiva sin fuga.
Esta automatización mantiene el procedimiento existente; cambiar el corte temporal
y comparar modelos con features previas al partido es un trabajo de modelado aparte.

## Datos, registros y publicación

### Desconexión durante una ficha de torneo (10/10/2026)

La diaria iniciada a las 20:15 falló al abrir una ficha nueva de torneo, con
`net::ERR_INTERNET_DISCONNECTED`. Windows registró desconexiones de red a las
20:15:44 y 20:15:48, coincidiendo con el fallo. No había rankings nuevos; el
calendario se había leído, pero el catálogo nuevo todavía no se había guardado.
Las fases de variables, modelo, predicciones y exportación web no llegaron a
ejecutarse. La causa observada es pérdida de conexión; no se ha determinado qué
adaptador o equipo de red la originó.

`surface_best` cierra ahora su sesión de Chrome también si falla la navegación o
la lectura del HTML. Ante esa desconexión muestra la ficha afectada y pide
comprobar la conexión y volver a iniciar desde la app. Conserva la excepción
original en el registro y no añade reintentos automáticos. Se mantienen el
navegador normal minimizado, una sesión nueva por ficha y la espera de tres
segundos; las pausas de descarga de estadísticas tampoco cambian.

Si faltan el bloque de detalles o el nombre de la ficha, la recarga se detiene
con un error explícito antes de guardar `tournaments.csv`. Ya no devuelve cuatro
valores a un llamador que espera cinco ni usa un nombre sin inicializar. Los
metadatos que ATP puede omitir conservan su tratamiento anterior. Una página de
verificación sin esos bloques tampoco se interpreta como una ficha válida.
El catálogo anterior se conserva y el intento queda fallido; no avanza las
fechas de éxito. Esto no revierte archivos que otras fases hayan guardado antes
del fallo.

La corrección se verifica con navegadores simulados, incluidos la desconexión,
errores de lectura, fichas sin los bloques requeridos y preservación byte a byte
de un catálogo de prueba después de leer una edición válida. No se ha ejecutado
una recarga real para validar este cambio. Con la conexión estable, el siguiente
intento se inicia pulsando **Diaria** en la app; no requiere comandos.

El pipeline autorizado guarda las descargas en `data/raw/` y reutiliza los datos
ya descargados. La creación de la app no modifica esos archivos. `data/sample`,
los notebooks y los scripts originales permanecen intactos.

| Ruta | Contenido |
| --- | --- |
| `data/raw/` | Entrada compartida y destino de las descargas diarias/mensuales |
| `data/processed/refresh/features/` | Features regeneradas |
| `data/processed/refresh/evaluation/` | Evaluación |
| `data/processed/refresh/final/` | Tablas para la web |
| `models/atp/` | Modelos activos de esta automatización |
| `data/predictions/` | Predicciones actualizadas |
| `data/processed/refresh/state.json` | Último intento, éxito, error y registro |
| `data/processed/refresh/logs/` | Salida de cada ejecución |
| `web/public/data/` | Exportación pública local, reemplazada al actualizar |

La entrada histórica `data/Test/processed_final/final_dataset.csv` sigue leyéndose
por compatibilidad. En la primera ejecución se reutilizan el modelo y la evaluación
existentes como punto de partida. No se hacen commits, push ni despliegues. La web
publicada en Internet no cambia hasta publicar los nuevos datos. La entrega local
se sustituye tras validar y compilar en una carpeta separada. Revisa el diario
de entrega y el estado antes de utilizar las salidas. Las descargas y los
intermedios se guardan por separado y pueden haber avanzado aunque falle la entrega.

## Mantenimiento

Estos comandos son únicamente para reinstalar o diagnosticar; el uso normal es el acceso directo.

```powershell
# Reinstalar si mueves el repositorio a otra carpeta
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install_refresh.ps1

# Consultar la decisión sin descargar, entrenar ni escribir datos
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\launch_refresh.ps1 -Automatic -DryRun

# Quitar la tarea y el acceso directo, conservando los datos
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install_refresh.ps1 -Remove
```

La tarea **ATP Insight - Recarga de datos** se ha retirado. Los scripts y el modulo
Python son locales y estan excluidos de Git por la politica actual del repositorio.

## Verificación realizada

Se han probado selección diaria/mensual (incluido fin de mes), bloqueo de doble
inicio, conservación de originales, registro de fallos, restauración del modelo,
recuperación de torneos tras una pausa y compatibilidad con las pruebas de scraping.
La simulación local selecciona correctamente la mensual. También se han comprobado
la sintaxis de PowerShell y Node y las pruebas de particiones/verificación web.

La revisión de los datos públicos anteriores encontró siete errores de validación:
cuatro columnas ausentes, dos estados de torneos caducados y una partición sin
partidos. Las columnas sí existen en las salidas del consolidador actual; la
regeneración actualiza los estados y la recuperación consulta los torneos omitidos.
La solución no da por reparada la cobertura de ATP hasta terminar una recarga real.
El instalador retira la tarea programada anterior y el acceso del escritorio
llama ahora a `launch_refresh_app.pyw` mediante `pythonw.exe`, sin consola.
La retirada de la tarea no interrumpe una carga ya iniciada.

## Archivos de implementación

- `src/tennis_pipeline/auto_refresh.py`: selección de frecuencia, ejecución, estado,
  bloqueo, registros y rutas protegidas.
- `src/tennis_pipeline/scraping.py`: recuperación de torneos y errores de salida.
- `src/tennis_pipeline/refresh_app.py`: selector diario/mensual y registro en vivo.
- `scripts/launch_refresh_app.pyw`: entrada de escritorio sin terminal.
- `scripts/launch_refresh.ps1` centraliza los modos de consola y el diagnóstico.
- `scripts/install_refresh.ps1`: instalación y retirada de tarea/acceso directo.
- `web/scripts/prepare-web-data.mjs` requiere `ATP_WEB_SOURCE_DIR` y
  `ATP_WEB_TARGET_DIR` explícitos.
- `tests/test_auto_refresh.py`, `tests/test_auto_refresh_execution.py` y
  `tests/test_scraping_catchup.py`: pruebas de decisiones, ejecución y recuperación.
- `docs/recarga-automatica.md`: comparación, uso y límites de la automatización.

## Recarga real del 25/09/2026

Se inicio una recarga diaria explicita, sin reentrenar el modelo. Se descargaron
rankings y partidos, pero la recarga completa NO termino: se detuvo con autorizacion
del usuario al aparecer la verificacion de Cloudflare durante Cincinnati.
Los Excel conservan los partidos descargados y el estado del intento queda como
fallido/interrumpido, sin avanzar la fecha de exito.

Correcciones conservadas:

- `scraping.py`: admite fechas ISO del fichero anual para recuperar solo los
  torneos pendientes desde la ultima fecha real.
- `scraping_functions.py`: alias `JiSung Nam` -> `Ji Sung Nam` (106227) y
  `N.Sriram Balaji` -> `N Sriram Balaji` (105502), comprobados en el catalogo local.
  Hanlei Lu no figura en ese catalogo; no se le asigna un ID de otra persona.
- Se excluyen identificadores de cuadros de dobles MD/QD, conservando MS/QS.
- La columna `match_stats` se convierte a object al reanudar un Excel para poder
  guardar diccionarios con pandas sin errores de tipo.
- `auto_refresh.execute_refresh` admite omitir el scraping al continuar una
  descarga ya completada; la ejecucion normal sigue descargando los datos.

Se revirtio el cambio que reutilizaba Chrome y esperaba solo a encontrar contenido.
La descarga de estadisticas conserva el comportamiento anterior: pausa de ocho
segundos antes de cada intento, Chrome nuevo para cada pagina, ocho segundos tras
abrirla y cierre al terminar, tambien si hay una excepcion. La aparicion de
Cloudflare coincidio con aquel cambio; no se ha demostrado una causa unica ni
verificado aun otra descarga real tras restaurarlo.

Las 25 pruebas seleccionadas de scraping, alias, ciclo del navegador, recuperacion
y automatizacion pasan. Los archivos de pruebas adicionales son
`tests/test_scraping_name_aliases.py` y `tests/test_scraping_browser_lifecycle.py`.
No se han modificado los originales ni los datos de `data/raw/`.

## Identificacion de jugadores

Primero se consulta `atp_players.csv`: nombre y apellidos por separado, nombre
completo en una sola columna, espacios sobrantes e iniciales. `id_players` e
`id_players_2` admiten columnas de nombre vacias sin convertir el nombre en nulo.
No se asigna un ID a nombres completamente vacios.

Si la identidad no queda clara, se contrasta la ficha oficial ATP con el pais y
la fecha de nacimiento del CSV. Solo una identidad confirmada permite incorporar
un alias a `correct_names`; las iniciales no se expanden por parecido de texto.
Si falta la persona en el catalogo, no se reutiliza el ID de un homonimo.
Las correcciones se hacen en produccion; los CSV originales de `data/raw` se
mantienen intactos. No hay una busqueda web automatica por cada partido.


Revision del 25/09/2026: la ficha oficial de
[Hanlei Lu](https://www.atptour.com/en/players/hanlei-lu/l0pl/overview) se consulto
con Chrome y confirma China, nacimiento 12/04/2009, 178 cm y diestro. Se busco
antes en ambas columnas del CSV y despues por pais y fecha. El catalogo local no
contiene Hanlei Lu ni registros con fecha 20090412. `l0pl` es su identificador ATP,
no un ID numerico del catalogo: no se ha sustituido por otro jugador.

Validacion del modo manual y nombres: 30 pruebas pasan. Se comprobaron la ausencia
de la tarea programada y los argumentos del acceso directo. Una carga mensual que
ya habia arrancado antes de retirar la tarea continua sin interrupcion; los cambios
en funciones Python se aplican a las siguientes ejecuciones que importen el modulo.


Alta autorizada posteriormente por el usuario: Hanlei Lu se incorpora al catalogo
activo `data/processed/refresh/source/atp_players.csv` con ID local **214588**, el
siguiente al maximo 214587. Fila: `214588,Hanlei,Lu,R,20090412,CHN,178,`.
Pais, nacimiento, mano y altura se contrastaron en la ficha oficial ATP enlazada
arriba. El ID numerico sigue la secuencia local solicitada y no es el ID oficial
ATP `l0pl`. Se conserva una copia previa bajo `data/processed/refresh/backups/`.
Se verifico que todas las filas anteriores permanecen iguales, que no hay colision
del ID y que los cruces de partidos jugados y futuros ya resuelven Hanlei Lu.
No necesita un alias en `correct_names`, porque la grafia ATP y la del catalogo
coinciden exactamente. Una futura importacion de un catalogo externo debe respetar
este ID local y comprobar colisiones antes de combinar registros.

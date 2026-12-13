# App de recarga de ATP Insight

Abre **Actualizar ATP Insight** desde el escritorio. La primera pantalla muestra
los dos modos; pulsa **Iniciar recarga diaria** o **Iniciar recarga mensual**.
Ese botón inicia el proceso y abre una segunda pantalla dedicada al progreso.
Abrir la app no inicia ninguna descarga.

- **Diaria:** descarga los datos pendientes y genera predicciones con el modelo actual.
- **Mensual:** incluye la diaria y añade entrenamiento y evaluación de los modelos
  configurados. Conserva `notebook_legacy`, perfil `standard` y CPU; la interfaz
  no cambia la metodología ni los años de entrenamiento.

El inicio muestra la última recarga correcta, la fecha del modelo y una recomendación.
Si ha pasado un mes natural, falta el modelo o quedó una mensual pendiente,
recomienda mensual. Los dos botones siguen disponibles: el usuario decide.

## Pantalla de progreso

La fase actual ocupa el área principal, junto al tiempo transcurrido. Una lista
muestra las etapas con su estado escrito. La diaria tiene cuatro etapas; la
mensual añade entrenamiento y evaluación. La animación indica actividad; no es
un porcentaje ni una estimación del tiempo restante.

**Resumen general** muestra estado, identificador, inicio, finalización y duración
cuando están registrados, más el resultado de todas las fases. Puede recorrerse
con scroll y seleccionarse. Pulsa una fase en la columna izquierda para consultar
sus resultados, cantidades, archivos generados y avisos en orden de aparición.
**Resumen general** vuelve a la visión global. Estas consultas siguen disponibles
después de un fallo o cancelación.

Solo se reconoce una fase como completada cuando existe confirmación de su fin.
Llegar a una fase posterior no confirma por sí solo la anterior. Los pasos
dependientes que no se ejecutan muestran el motivo; la ausencia de información
se distingue de una cantidad o duración cero. Una advertencia o error recuperable
en el scraping no convierte por sí solo la ejecución en un fallo terminal.

**Ver registro técnico** muestra la salida completa de la ejecución o de la fase
seleccionada. **Ver resumen** devuelve sus resultados legibles. Los eventos más
antiguos están arriba y los nuevos se añaden al final, conservando el orden de
recepción o del archivo incluso cuando coinciden sus horas. Cambiar de vista
o fase no añade ni duplica eventos.

Los registros largos se consultan en páginas de hasta 1000 entradas mediante
**Anterior** y **Siguiente**. Todas las entradas se conservan; no se eliminan
las primeras ni se abrevian las líneas largas. Con **Seguir el registro** activo,
la vista acompaña los mensajes nuevos solo si se está al final y no hay texto
seleccionado. Al leer mensajes anteriores conserva la posición y la selección;
avisa de mensajes nuevos y permite **Ir al final**. Ctrl+Inicio y Ctrl+Fin llevan
al principio y al final del registro; Ctrl+A selecciona la página visible.

## Diagnóstico de un fallo

Un fallo terminal abre una subpantalla con la fase, operación y estado real del
proceso. Su texto seleccionable incluye el mensaje original, contexto inmediato,
traceback completo cuando existe, códigos de salida del actualizador y de la
operación, tiempos, identificador y versiones disponibles. También diferencia
las fases confirmadas de las omitidas o sin ejecutar. No atribuye una causa raíz
sin evidencias.

**Copiar diagnóstico para Codex** copia un texto organizado con esos datos y una
petición de investigación que recuerda las restricciones del proyecto. El
saneado oculta credenciales, tokens, cookies, argumentos sensibles, parámetros
privados de URLs y representaciones de datasets. Solo copia el fallo de la
ejecución consultada; no envía mensajes a Codex ni a terceros. El registro local
completo permanece en el equipo.

La app confirma la copia. Si falla el portapapeles, selecciona el diagnóstico
completo para copiarlo manualmente; esta vista no pagina ni recorta su contenido.
**Volver al resumen** o Escape regresan al seguimiento, y **Ver diagnóstico**
permite reabrirlo. El foco de teclado pasa al botón de copia y vuelve a una acción
visible al regresar. Los botones responden a Enter y Espacio.

## Consultar una ejecución guardada

En el inicio, **Consultar última ejecución** recupera la ejecución conservada en
la ventana o el registro referenciado por el estado. **Consultar otro registro**
permite elegir un `.log` de `data/processed/refresh/logs/`. Ambas consultas son de
solo lectura: no ejecutan, reanudan ni cancelan una recarga. Se lee una
instantánea del archivo, sin seguir una descarga abierta en otra ventana.

`state.json` conserva el estado más reciente; los archivos de `logs/` conservan
las ejecuciones anteriores. El estado se aplica solo al registro al que
corresponde. Los registros antiguos pueden carecer de hora, código de salida
o confirmación de una fase: se muestran como **Sin información** o
**Sin confirmación**, sin inferirlos de la fecha del archivo. Un fallo histórico
confirmado también permite abrir y copiar su diagnóstico.

**Abrir registros** mantiene el acceso a la carpeta con los archivos completos.

## Ejecución y compatibilidad

**Volver al inicio** se habilita al terminar, para elegir otra recarga o reintentar.
Durante la ejecución, **Minimizar** o la X minimizan la ventana sin interrumpir
el torneo. Puedes recuperarla desde la barra de tareas. Mantén el ordenador
encendido y sin suspensión. La app diferencia éxito, fallo y otra recarga activa;
el bloqueo compartido impide dos cargas del actualizador a la vez.

Desde el 05/10/2026 también diferencia **Datos actualizados · predicciones
pendientes**: resultados, rankings y web se han actualizado, pero las nuevas
estadísticas ATP requieren un modelo compatible. Preparación, entrenamiento y
predicciones aparecen omitidos o bloqueados por compatibilidad; la app no los
marca como completados. El aviso también aparece al volver al inicio. El modelo
y las predicciones guardadas se conservan, y otra mensual no elimina este bloqueo.
Consulta [el comportamiento del contrato estadístico](recarga-automatica.md#estadísticas-corregidas-y-modelo-anterior-05102026).

## Diseño e implementación

La app usa CustomTkinter 5.2.2 sobre Tkinter: superficies redondeadas, tipografía
Segoe UI, colores de ATP Insight, inicio y seguimiento separados y una
subpantalla de diagnóstico. El ancho de
contenido se limita a 1120 unidades lógicas para mantener proporciones al
maximizar. El tamaño inicial es 1040×800 y el mínimo 860×680; Windows puede
aplicar escalado. El inicio y la lista de fases permiten scroll cuando no caben
completos. Los controles de consulta se agrupan para conservar espacio de lectura
en el tamaño mínimo. El icono y el acceso de escritorio se conservan.

- `src/tennis_pipeline/refresh_app.py`: resumen, detalles, diagnóstico, historial
  de solo lectura y vistas seleccionables mediante hilo/cola.
- `src/tennis_pipeline/refresh_tracking.py`: secuencia única de eventos, resultados
  confirmados por fase y preparación y saneado del diagnóstico; no ejecuta procesos.
- `src/tennis_pipeline/auto_refresh.py`: pipeline existente y selección explícita
  `--mode auto|daily|monthly`. Añade metadatos mínimos de inicio, fin y fallo al
  log existente y conserva el traceback terminal. Limpia la fecha final anterior
  al comenzar otra ejecución. Conserva comandos, bloqueo, reintentos y protección
  estadística.
- `tests/test_refresh_app.py`, `tests/test_refresh_tracking.py` y
  `tests/test_auto_refresh.py`: regresiones de interfaz, seguimiento y persistencia
  del fallo.
- `docs/desktop-refresh/PRODUCT.md` y `DESIGN.md`: comportamiento documentado
  de esta superficie, conservando su sistema visual.

El lanzador `scripts/launch_refresh_app.pyw`, el instalador del acceso y las
dependencias no necesitan cambios para estas mejoras. Código, pruebas, logs y
capturas privadas siguen excluidos por las reglas existentes de Git; no se
cambia `.gitignore` ni se requiere desplegar la web.

La ventana ya abierta conserva su versión hasta cerrarla. Los cambios aparecen
al abrir de nuevo el mismo acceso. No hay inicio automático ni reconexión desde
una nueva ventana al proceso de otra ventana; si hay una carga activa, déjala
terminar antes de cambiar a la nueva interfaz.

## Verificación

La validación de esta mejora, el 06/10/2026, pasó **46 pruebas** de interfaz,
seguimiento, orquestación y compatibilidad. Cubren éxito, fallo temprano y tras
fases completadas, avisos recuperables, cancelación, resumen largo, orden estable,
scroll y selección, páginas, copia y fallo del portapapeles, saneado, historial,
doble inicio, minimización y conservación de los bloqueos y artefactos existentes.

Se revisaron siete vistas nativas simuladas en tamaños mínimo y ampliado: inicio,
resumen, detalle de fase al principio y al final, registro con más de 11 000
mensajes, diagnóstico y alternativa al portapapeles. Las capturas corresponden
solo a la ventana propia de prueba, etiquetada como simulación, invisible y sin
activación; no se capturó el escritorio ni otra aplicación. El portapapeles se
simuló. Los controles permanecen dentro de la ventana y el registro y el detalle
mantienen altura de lectura en el tamaño mínimo.

La comparación SHA-256 conserva **264 de 264 archivos protegidos**, sin altas,
bajas ni cambios, en raw, modelos activos, predicciones, originales, notebooks,
datos web y estado operativo. También se comprobó la lectura del último registro
real sin ejecutar nada. Estas comprobaciones no son una recarga real ni un
entrenamiento.

Para repetir las pruebas en PowerShell desde el repositorio, usa `.venv` y una
carpeta temporal aislada nueva:

```powershell
$env:PYTHONPATH = "src"
$qaTemp = "data/Test/desktop-refresh-qa-" + (Get-Date -Format "yyyyMMdd-HHmmss")
./.venv/Scripts/python.exe -m pytest tests/test_refresh_app.py tests/test_refresh_tracking.py tests/test_auto_refresh.py tests/test_auto_refresh_execution.py tests/test_refresh_statistics_compatibility.py -q --basetemp=$qaTemp
```

Referencia de la biblioteca: [documentación oficial de CustomTkinter](https://customtkinter.tomschimansky.com/documentation/widgets/).

## Modelo compatible y compilación Windows (05/10/2026)

La transición aprobada al contrato estadístico corregido mantiene la selección
automática: cada mensual vuelve a comparar los candidatos y la diaria utiliza
su ganador registrado. El aviso de predicciones bloqueadas solo se mantiene
si el modelo seleccionado o sus entradas no cumplen el contrato; la app reconoce
como éxito la actualización completa con un modelo compatible.

El paso de compilación anuncia `Next.js: compilador WebAssembly compatible con
Windows.` y prepara también los procesos auxiliares para evitar cargar la DLL
rechazada por Control de aplicaciones. Los errores reales de compilación siguen
causando fallo; no se desactiva la protección de Windows.

Consulta [la transición y sus controles](recarga-automatica.md#transición-estadística-aprobada-y-selección-mensual).
Después de activar los artefactos validados, cierra y abre de nuevo la app para
leer el estado y fecha del último modelo. El acceso y sus dos modos se conservan.

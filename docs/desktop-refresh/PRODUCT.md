# ATP Insight · Recarga de escritorio

Utilidad personal de Windows para ejecutar el pipeline existente sin manejar una terminal. Su trabajo principal se divide en dos pantallas: elegir una recarga y seguir su progreso.

Inicio presenta Diaria y Mensual, cada una con su botón explícito. Diaria conserva el modelo; Mensual incorpora entrenamiento y evaluación. El historial y la recomendación ayudan a decidir, pero abrir la aplicación nunca inicia trabajo.

Progreso muestra una fase destacada, tiempo transcurrido y etapas numeradas consultables. El resumen general reúne los resultados de todas las fases; cada etapa abre sus hitos, cantidades, salidas y avisos en orden cronológico. El contenido completo permite scroll y selección. El registro técnico conserva todas las entradas mediante páginas; al leer mensajes anteriores mantiene la posición y avisa de nuevos mensajes. No se inventan porcentajes, cantidades ni tiempos restantes, y una fase posterior no confirma por sí sola la anterior. Volver al inicio solo está disponible tras terminar.

Un fallo terminal abre un diagnóstico con la fase, operación, mensaje original, contexto, traceback y resultados confirmados cuando existen. El usuario puede copiarlo para Codex con saneado de credenciales y datasets, confirmación de copia y selección manual si falla el portapapeles. No envía mensajes automáticamente. Puede regresar al resumen y reabrir el diagnóstico. Las ejecuciones guardadas se consultan en solo lectura; los metadatos ausentes siguen siendo desconocidos.

Puede minimizarse durante el trabajo y la X también minimiza mientras hay ejecución. No añade inicio automático. Conserva el backend del pipeline y el icono de ATP Insight.

La dirección pedida es moderna, profesional e intuitiva: controles redondeados en CustomTkinter, Segoe UI y una extensión clara de la paleta existente. La pantalla de progreso debe tener espacio suficiente y mantener la lectura cómoda al maximizar. No se establece una identidad nueva para la web.

Uso y límites: [guía de la app](../recarga-app-escritorio.md). Diseño vigente: [DESIGN.md](DESIGN.md). Este directorio documenta exclusivamente la superficie de escritorio.

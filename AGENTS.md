# MiGui — Contexto de producto y reglas de trabajo

Este documento reúne la visión del producto MiGui y las reglas del Builder Day donde se construirá el prototipo. Está dirigido a agentes de desarrollo y diseño, incluido Claude. Usalo como contexto inicial y mantené alineadas las decisiones con estos objetivos.

## 1. Visión del producto

**MiGui** es una plataforma web de aprendizaje de guitarra pensada para que personas ciegas y con baja visión puedan estudiar de forma independiente, con apoyo accesible y una experiencia útil también para personas videntes.

La primera etapa se enfoca en guitarristas principiantes y en el método de aprendizaje del libro **Suzuki Guitar**. La visión futura puede ampliarse a otros instrumentos y materiales didácticos.

### Problema que resuelve

Los materiales tradicionales de guitarra suelen depender de partituras, diagramas y demostraciones visuales. Una persona ciega puede tener dificultad para saber qué nota sigue, dónde poner los dedos y si su postura o digitación corresponde al ejercicio. MiGui convierte las prácticas en instrucciones auditivas y táctiles/visuales accesibles, y acompaña la ejecución en tiempo real.

### Objetivo de experiencia

La persona debe poder:

1. Abrir MiGui desde el navegador del dispositivo, sin instalar una aplicación nativa como requisito.
2. Cargar un documento del libro Suzuki Guitar que tenga derecho a usar.
3. Dejar que MiGui procese el material, identifique ejercicios y extraiga notas, ritmo, cuerda, traste y digitación cuando los datos del documento lo permitan.
4. Seguir una ruta de aprendizaje organizada por libro, unidad, lección y práctica.
5. Escuchar y seguir cada nota con instrucciones, sonido y animación sincronizados.
6. Practicar a su propio ritmo, recibir confirmación y obtener una guía concreta cuando haya un error.

## 2. Flujo principal

### Ingesta y preparación del material

- La experiencia es web de principio a fin.
- La persona carga el documento desde la interfaz web. El sistema analiza sus páginas y extrae la estructura de las lecciones, los ejercicios y la notación musical.
- Cada práctica se transforma en una secuencia estructurada de eventos musicales: nota, duración/ritmo cuando pueda identificarse, cuerda, traste, dedo recomendado y posición en el ejercicio.
- La extracción debe poder revisarse y corregirse cuando el documento esté escaneado, borroso o sea ambiguo. No presentar una lectura incierta como si fuera segura.
- Organizar el contenido extraído como un plan de estudio progresivo basado en la secuencia pedagógica Suzuki: libro, unidad, práctica, objetivo y progreso.
- La carga de un libro completo solo debe habilitarse para contenido que la persona tenga derecho a usar. Mantener el material privado para la cuenta y sesión salvo que exista consentimiento explícito para compartirlo.

### Práctica guiada

- El dashboard de práctica muestra dos áreas sincronizadas:
  - **Arriba:** animación de la guitarra o del diapasón. Una marca animada avanza nota por nota e indica cuerda, traste y posición.
  - **Abajo:** la partitura o representación musical de la práctica actual, con la nota activa destacada.
- También hay un indicador accesible de la nota que toca y de la siguiente acción.
- La persona puede reproducir, pausar, repetir y cambiar la velocidad de la pista para practicar más lento o más rápido.
- Mientras avanza la reproducción, audio, partitura, instrucciones y animación deben mantenerse sincronizados.
- La animación puede implementarse como un componente separado; Claude puede ayudar a crearla. Debe mostrar de forma clara cómo se ejecuta cada nota en la guitarra, avanzando por nota, cuerda y traste.
- Ofrecer modo accesible sin depender de la vista. El modo visual conserva la misma práctica e información, con animación y controles visibles.

### Seguimiento mediante cámara y retroalimentación

- Con permiso de la persona, la cámara del dispositivo observa la mano y la guitarra para estimar dónde se colocan los dedos y qué cuerda/traste se está preparando o tocando.
- La guía comunica la acción esperada: qué nota tocar, qué cuerda, qué traste y qué dedo colocar.
- Al detectar la ejecución, MiGui muestra y anuncia si coincide con la instrucción. Si detecta una discrepancia, pausa la práctica, explica qué corregir y permite continuar o repetir.
- La retroalimentación debe ser amable, concreta y accionable. Evitar mensajes vagos o culpabilizantes.
- La cámara puede estimar la colocación de los dedos, pero por sí sola no confirma con fiabilidad el tono que realmente sonó. Para comprobar la nota acústica, contemplar el micrófono como señal opcional adicional, con permiso explícito. Si el producto no tiene análisis de audio, describir el resultado como verificación de posición/digitación y no como afinación confirmada.
- Si la cámara no puede ver bien la guitarra o la estimación es incierta, decirlo y ofrecer repetir la calibración, cambiar el encuadre o continuar con instrucciones sin verificación visual.
- Diseñar el análisis en tiempo real para que la persona tenga control sobre iniciar y detenerlo; explicar con claridad cuándo están activos cámara o micrófono y evitar guardar imágenes o audio sin una necesidad explícita.

## 3. Accesibilidad e interacción

- La experiencia debe funcionar con teclado y lectores de pantalla, además de ser compatible con TalkBack en Android y tecnologías equivalentes.
- Comunicar nota actual, acción esperada, cuerda, traste, dedo, estado de reproducción y resultado de la comprobación mediante nombres accesibles y anuncios breves que no interrumpan cada control.
- Usar regiones vivas accesibles para cambios relevantes, con una política de anuncios configurable para evitar que TalkBack repita demasiada información.
- Todo control debe tener etiqueta y estado accesibles; no depender solo del color, la animación, el sonido o la posición visual.
- Proporcionar controles sencillos para repetir, ralentizar, pausar y reanudar.
- La persona vidente puede usar la misma interfaz con TalkBack desactivado y apoyarse en la animación, la partitura y los indicadores visuales.
- No crear dos experiencias de aprendizaje separadas: mantener la misma secuencia, con presentación visual y auditiva ajustable a cada persona.

## 4. Principios de producto

- **Accesible desde el inicio:** la accesibilidad es parte de la arquitectura y de la interfaz, no una adaptación posterior.
- **Acompañamiento, no examen:** corregir con respeto y dar una siguiente acción clara.
- **Transparencia:** indicar cuándo el sistema está seguro y cuándo una lectura o detección es aproximada.
- **Control de la persona:** velocidad, repetición, cámara, micrófono y anuncios deben poder controlarse.
- **Aprendizaje progresivo:** convertir el material en una ruta clara y celebrar el avance por práctica.
- **Sincronización:** audio, partitura, animación, instrucciones y verificación deben referirse al mismo evento musical.
- **Web primero:** diseñar para el navegador y para las capacidades reales del dispositivo utilizado.

## 5. Alcance del primer prototipo

Priorizar una demostración pequeña pero completa:

1. Una práctica de guitarra de muestra, estructurada en notas y digitación.
2. Un panel accesible que anuncie nota, cuerda, traste y dedo recomendado.
3. Una partitura simplificada con la nota actual destacada.
4. Una animación de diapasón que avance sincronizada con la reproducción.
5. Reproducción, pausa, repetición y control de velocidad.
6. Una ruta de estudio que ubique la práctica dentro del plan Suzuki.
7. Una carga web de documento como flujo de producto, indicando el estado de análisis y permitiendo revisar los datos extraídos.

La detección por cámara debe añadirse de forma incremental. Primero validar el flujo de enseñanza y la sincronización; después calibración y detección de mano/guitarra; finalmente, evaluación de la digitación y, si se implementa, análisis opcional del audio. No prometer precisión que el prototipo no haya demostrado.

## 6. Reglas del Builder Day — San Salvador

**Fuentes:** [Reglas oficiales de Supabase](https://supabase.com/builderday/rules) y [Reglas del reto en San Salvador](https://builderday.carolmonroe.com/#reglas).

### Participación y preparación

- Hay que registrarse en la página del evento de la ciudad y completar el check-in en la puerta para poder competir y hacer submit. Se puede votar sin check-in.
- Dejá listas tus cuentas de Supabase, GitHub y Vercel (o plataforma similar), y traé cargador.
- Llegá con una idea, no con un plan. No prepares código, pantallas, tablas, diagramas ni prompts antes del evento. El proyecto se construye desde cero durante el reto.
- No hay tema obligatorio. Se puede usar cualquier herramienta de IA. En San Salvador hay créditos de Codex, pero no son obligatorios.
- Se permiten librerías públicas y bloques de [supabase.com/library](https://supabase.com/library).

### Los 90 minutos

- **Minutos 0–60:** construir, hacer submit y votar. La votación está abierta, pero el ranking permanece oculto.
- **Minutos 60–90:** el marcador aparece en pantalla y se puede seguir construyendo, enviando y votando.
- **Minuto 90:** cierra la votación y se anuncia el top 3 para las presentaciones. En San Salvador la agenda indica que después se muestra el top 10 y luego el top 3.
- Hacer submit no significa dejar de trabajar.

### Construcción

- El reto es individual; no hay equipos y cada persona presenta un proyecto.
- El proyecto debe construirse durante el evento, desde cero.
- Debe usar de forma funcional al menos una función de Supabase: **Database, Auth, Storage, Edge Functions o Realtime**. Agregar el cliente de Supabase al código sin usar una función no cuenta.
- Una combinación sencilla para empezar es Database + Auth. La librería de Supabase ofrece bloques y prompts listos.
- Conviene comenzar con una función principal que trabaje y explicar con claridad para qué sirve el proyecto.
- Hacé commits frecuentes, idealmente por cada función o cambio. Un repositorio con dos o tres commits al terminar 90 minutos puede ser marcado para revisión.
- El proyecto pertenece a quien lo construye y puede seguir desarrollándose, publicarse o venderse después. Durante el evento es público para votar; Supabase podría mostrarlo después con el nombre de su creador.

### Submit

- Enviá el proyecto en [supabase.com/builderday](https://supabase.com/builderday), con tu cuenta de Supabase.
- Entregá: (1) URL pública del proyecto, (2) repositorio público de GitHub y (3) cuenta de Supabase conectada al proyecto utilizado.
- El proyecto debe estar online; localhost no es aceptado. El repositorio debe ser público para que se pueda revisar.
- Hacé submit cuando una función principal ya trabaje y la página explique el propósito. No lo hagás con una página vacía ni esperés al último minuto.
- La plataforma captura una vista previa en video y toma de la página el título, la descripción y el ícono. Prepará estos datos antes; los votantes ven esa vista previa. No se puede subir una imagen propia como vista previa.
- Se puede seguir construyendo hasta el minuto 90. Quien abra el enlace verá la versión actual, aunque la vista previa capturada no cambiará.
- **Sobre volver a enviar:** la página local describe un solo submit. El reglamento oficial general permite borrar la entrada y volver a enviar antes del minuto 90, pero la nueva entrada empieza con cero votos. Tratá el envío como definitivo salvo que necesités corregirlo y aceptés perder los votos acumulados.
- Si el correo de Supabase difiere del registrado en Luma, vinculalos desde la cuenta usando el código de seis dígitos enviado al correo de Luma. Ese correo debe estar registrado en una de las ciudades. Si falla, pedí ayuda a un host.

### Votación y presentaciones

- Hay hasta **10 votos**, con un voto por proyecto. No hay que usarlos todos y no se puede votar por el propio proyecto.
- Cada voto normal vale un punto. Los votos de scouts invitados valen cinco puntos cada uno; no se publica quiénes son.
- Nadie ve el ranking antes del minuto 60. Estar fuera del top 10 al minuto 60 no significa quedar fuera.
- El ranking se determina por puntos, no por cantidad de votos. Los tres proyectos con más puntos pasan a presentar. En caso de empate decide el host.
- Se puede compartir el proyecto, pero no presionar a otras personas para que voten. No está permitido pedir votos mesa por mesa, intercambiar votos ni pedir que alguien muestre por quién votó. Los hosts pueden retirar proyectos por incumplir esta regla.
- Cada finalista tiene **3 minutos para presentar y 2 minutos para preguntas**. Abrí el proyecto en la pantalla grande y mostrá cómo funciona.
- Las slides están permitidas, pero no son necesarias.
- Los jueces no votan en el marcador. Eligen al ganador local con tres preguntas de igual peso: ¿funciona?, ¿se lo mostrarías a un amigo?, ¿se entiende en segundos? Si no se ponen de acuerdo, gana quien tenga más puntos.
- Los tres finalistas locales avanzan a la ronda global.

### Revisión y juego limpio

- Cada proyecto se revisa automáticamente al hacer submit para verificar el uso real de Supabase, que los commits sean del día y si el proyecto existía antes.
- Si el sistema marca un proyecto, se oculta del marcador mientras espera aprobación de un host y no recibe votos durante ese tiempo. Una marca no implica descalificación automática.
- Si te marcan, buscá a un host y mostrá en tu dashboard de Supabase dónde la aplicación lee y escribe datos.
- Incumplir las reglas implica descalificación y no se puede enviar otro proyecto. El host tiene la decisión final y puede retirar proyectos.

### Premios

- En San Salvador, los premios locales incluyen un Meta Quest 3 para el primer lugar y créditos de Supabase y API, además de swag según el puesto. Los créditos de Supabase llegan al día siguiente; la entrega del Quest se coordina después y el swag se envía luego del evento.
- Las 14 ciudades envían a sus tres finalistas, 42 personas en total, a la ronda global. Supabase selecciona los puestos globales y los anuncia al cierre de Launch Week 16.
- El reglamento global anuncia MacBook Pro, Mac mini y MacBook Neo para los tres primeros lugares globales, además de créditos de Supabase y Stripe.

## 7. Checklist del prototipo

- [ ] Experiencia web accesible con teclado y lector de pantalla.
- [ ] Una práctica Suzuki representada como eventos musicales estructurados.
- [ ] Nota activa, cuerda, traste y dedo anunciados claramente.
- [ ] Partitura y animación sincronizadas con el audio.
- [ ] Controles de reproducir, pausar, repetir y cambiar velocidad.
- [ ] Una función de Supabase usada de forma real y demostrable.
- [ ] Repositorio público con commits frecuentes y proyecto desplegado.
- [ ] Cualquier permiso de cámara o micrófono explicado y solicitado cuando se active.

## 8. Fuentes y alcance

- [Supabase Builder Day — Rules](https://supabase.com/builderday/rules): reglas globales de participación, tiempo, construcción, submit, votación, juego limpio y premios.
- [Builder Day San Salvador — Reglas del reto](https://builderday.carolmonroe.com/#reglas): información local del formato y premios en San Salvador.
- La visión, las funciones de MiGui y las prioridades de prototipo de las secciones 1–5 describen el producto solicitado por el usuario; no son reglas oficiales del evento.


# MiGui 🎸

**Aprende guitarra sin depender de la vista.** MiGui guía cada nota con sonido,
voz y una animación del diapasón, pensada desde el inicio para personas ciegas y
con baja visión, y útil también para personas videntes.

Proyecto construido en el Supabase Builder Day de San Salvador (10 de diciembre de 2026).

## Qué puedes hacer

- **Seguir una ruta de estudio** (Libro 1 › Unidad 1) con 5 prácticas progresivas.
- **Escuchar cada nota** con un sonido de cuerda sintetizado en el navegador.
- **Ver dónde va cada dedo** en un diapasón animado que marca cuerda, traste,
  dedo y la siguiente nota.
- **Seguir la partitura simplificada** con la nota activa destacada. También
  puedes tocar cualquier nota para saltar a ella.
- **Practicar a tu ritmo:** reproducir, pausar, ir nota por nota, repetir la nota
  y bajar la velocidad desde 25 % hasta 150 %, sin cambiar el tono.
- **Usarlo con lector de pantalla o con teclado:** anuncios breves en una región
  viva, con tres niveles para que TalkBack no hable de más, y voz guía opcional.
  Atajos: `Espacio`, `←`, `→`, `N` (repetir nota) y `R` (desde el inicio).
- **Canción o libro:** al leer el archivo, MiGui reconoce si es una canción (queda
  entera, para tocarla de corrido) o un libro de estudio (se divide en lecciones).
- **Convertir tus libros en lecciones:** sube un PDF o la foto de una página de un
  libro que tengas derecho a usar. MiGui lee la música página por página y crea
  lecciones con partitura y tablatura, ordenadas por libro y unidad. Se puede
  pausar y seguir otro día, y lo dudoso queda marcado para revisarlo.

## Cómo usa Supabase

| Función | Para qué | Dónde |
| --- | --- | --- |
| **Auth** (sesión anónima) | Cada visitante tiene su propia cuenta sin registrarse | `src/features/progress/progressStore.ts` |
| **Database** + RLS | Guarda cada práctica completada y a qué velocidad (`practice_progress`) y los documentos subidos (`documents`) | `supabase/migrations/` |
| **Database**, material propio | Páginas leídas (`book_pages`) y lecciones (`user_practices`), con RLS | `src/features/practice/userPractices.ts` |
| **Edge Function** `analyze-page` | Lee la música de una página con un modelo de visión, sin exponer la clave | `supabase/functions/analyze-page/` |
| **Storage** (bucket privado `documentos`) | Guarda el material de cada persona en una carpeta con su id; nadie más puede leerlo | `src/features/upload/documentsStore.ts` |

Para preparar un proyecto nuevo, ejecuta en el SQL Editor los archivos de
`supabase/migrations/` en orden y activa *Authentication → Sign In / Providers →
Allow anonymous sign-ins*.

### Activar la lectura de libros

1. Aplica las migraciones y activa las sesiones anónimas (arriba).
2. En *Edge Functions → Secrets*, crea `ANTHROPIC_API_KEY` con tu clave de la
   consola de Claude. Nunca va en el código ni en una variable `VITE_`.
3. Despliega la función: `npx supabase functions deploy analyze-page --project-ref <ref>`.

Cada página leída se cobra a esa clave. Hay un tope de 200 páginas por persona y 300
en total cada 24 horas; se cambia con los secretos `PAGES_PER_PERSON_PER_DAY` y
`PAGES_PER_DAY`. Una página ya leída no se vuelve a pagar.

Límites conocidos: afinación estándar y clave de sol, un solo compás por lección,
las repeticiones se escriben una vez y las voces se juntan en una sola línea.

## Correrlo en tu compu

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # pruebas
npm run build   # build de producción
```

Por defecto se conecta al proyecto MiGui de Supabase. Para otro proyecto, copia
`.env.example` a `.env.local`.

## Estructura

```
src/core/        Modelo musical puro, con pruebas (notas, cuerdas, dedos, tiempos)
src/data/        Prácticas de la ruta de estudio
src/features/    Diapasón, partitura, reproductor, accesibilidad, progreso y carga
supabase/        Migraciones SQL con RLS
docs/PLAN.md     Plan de trabajo y reparto entre Claude, Codex y el dueño
```

## Alcance y derechos

Las prácticas de la demo son melodías tradicionales de dominio público con arreglo
y digitación propios. No reproducen páginas ni ejercicios del libro Suzuki. El libro
solo entra por la carga privada de cada persona.

La lectura de libros es automática y puede equivocarse: por eso marca sus dudas, comprueba
que cada compás sume lo que debe y permite corregir. La cámara solo estima la posición de
los dedos y todavía no se comprueba el sonido con el micrófono.

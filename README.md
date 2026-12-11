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
- **Subir tu propio material** (PDF o foto de una página de un libro que tengas
  derecho a usar) a un espacio privado de tu cuenta.

## Cómo usa Supabase

| Función | Para qué | Dónde |
| --- | --- | --- |
| **Auth** (sesión anónima) | Cada visitante tiene su propia cuenta sin registrarse | `src/features/progress/progressStore.ts` |
| **Database** + RLS | Guarda cada práctica completada y a qué velocidad (`practice_progress`) y los documentos subidos (`documents`) | `supabase/migrations/` |
| **Storage** (bucket privado `documentos`) | Guarda el material de cada persona en una carpeta con su id; nadie más puede leerlo | `src/features/upload/documentsStore.ts` |

Para preparar un proyecto nuevo, ejecuta en el SQL Editor los archivos de
`supabase/migrations/` en orden y activa *Authentication → Sign In / Providers →
Allow anonymous sign-ins*.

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

Todavía no están implementados el análisis automático de las páginas subidas, la
verificación de la digitación con la cámara ni la comprobación del sonido con el
micrófono. Cuando existan, MiGui dirá siempre si una lectura o detección es aproximada.

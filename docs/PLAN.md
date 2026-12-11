# Plan de trabajo — Builder Day (reto de 5:45 a 7:15 pm)

Fuente de verdad del producto: [`CLAUDE.md`](../CLAUDE.md). Este plan reparte el
trabajo para que dos modelos no toquen los mismos archivos a la vez.

Estados: ✅ hecho · 🟡 en curso · ⬜ pendiente

## Reglas rápidas

- Commits atómicos en Conventional Commits, en español. Cada commit pasa
  `npm test && npm run lint && npm run build`.
- Cada modelo trabaja solo en los archivos de su tarea. Los contratos compartidos
  están en `src/core/types.ts`: si hay que cambiarlos, se avisa primero.
- Nada del libro Suzuki va al repo ni a la página pública. El libro solo entra
  por la carga privada de cada persona (bucket `documentos`, RLS por cuenta).

## Hecho

| Tarea | Quién | Archivos |
| --- | --- | --- |
| ✅ Modelo de práctica, nombres accesibles de notas, cuerdas y dedos | Claude | `src/core/` |
| ✅ Ruta de estudio (Libro 1 › Unidad 1) con 5 prácticas de dominio público | Claude | `src/data/`, `src/features/route/` |
| ✅ Diapasón animado con nota actual, dedo y siguiente nota | Claude | `src/features/fretboard/` |
| ✅ Partitura simplificada con la nota activa | Claude | `src/features/score/` |
| ✅ Reproducir, pausar, paso a paso, repetir y velocidad, con atajos | Claude | `src/features/practice/` |
| ✅ Anuncios para lector de pantalla y voz guía, con política configurable | Claude | `src/features/a11y/` |
| ✅ Progreso en Supabase (Auth anónima + Database con RLS) | Claude | `src/features/progress/`, `supabase/migrations/0001_*` |
| ✅ Carga privada del material a Storage | Claude | `src/features/upload/`, `supabase/migrations/0002_*` |
| ✅ Proyecto de Supabase creado y prototipo estático (guardado en la rama `codex/prototipo-estatico`) | Codex | — |
| ✅ README con el uso de Supabase | Claude | `README.md` |

## Ahora

| Tarea | Quién | Archivos | Estado |
| --- | --- | --- | --- |
| Subir commits y activar *anonymous sign-ins* | Tú | — | ⬜ |
| Aplicar las migraciones `0001` y `0002` en el proyecto de Supabase | Codex | `supabase/migrations/` | ⬜ |
| Pasar la vista previa de cámara a la app React, con permiso explícito y aviso de que aún no verifica | Codex | `src/features/camera/` | ⬜ |
| Deploy en Vercel (no necesita variables de entorno) | Tú | — | ⬜ |
| Submit en supabase.com/builderday (antes de las 6:45) | Tú | — | ⬜ |
| Edge Function `analyze-page`: recibe la imagen de una página y devuelve las notas detectadas (`NoteEvent` + `confidence`) usando un modelo con visión. Nunca marcar como segura una lectura dudosa | Codex | `supabase/functions/analyze-page/` | ⬜ (requiere API key) |
| Pantalla de revisión: tabla editable de notas detectadas, resalta las dudosas y guarda como práctica | Claude | `src/features/review/` | ⬜ |
| Convertir páginas del PDF en imágenes en el navegador (pdf.js) para enviarlas a `analyze-page` | Codex | `src/features/upload/pdfPages.ts` | ⬜ |
| Repaso de accesibilidad con TalkBack y teclado; ajustes de celular | Claude | `src/**/*.css`, componentes | ⬜ |

## Después del evento

- Calibración de cámara y estimación de la mano (MediaPipe), con permiso explícito
  y avisando cuando la detección sea aproximada.
- Micrófono opcional para confirmar la nota que sonó.
- Más unidades y libros.

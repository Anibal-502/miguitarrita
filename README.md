# MiGui

MiGui es una plataforma web de práctica de guitarra accesible. Este prototipo presenta una práctica musical original de cuatro notas, sincroniza una guía auditiva con una partitura simplificada y un diapasón, y permite elegir si se usa la vista previa local de la cámara.

## Abrir el prototipo

La app es estática y no requiere Node ni dependencias. Desde esta carpeta, inicia un servidor local, por ejemplo:

```powershell
python -m http.server 4173
```

Después abre `http://localhost:4173`. Servirla desde localhost permite que el navegador solicite permiso de cámara. El contenido de práctica se carga desde Supabase; si no hay conexión, la app usa una secuencia de muestra incluida.

## Funciones incluidas

- Secuencia de muestra: Mi4 al aire, Fa4 en traste 1, Sol4 en traste 3 y La4 en traste 5.
- Tono sintetizado, reproducción, pausa, repetición, navegación por nota y cuatro velocidades.
- Diapasón y partitura simplificada sincronizados con la nota activa.
- Anuncios breves configurables para lectores de pantalla y lectura de la instrucción con la voz del navegador.
- Selección local de PDF o imagen. El archivo no se sube y todavía no se extrae su notación.
- Vista previa opcional de cámara, activada por la persona y detenida al salir de la página. Aún no se detecta digitación.
- Progreso de la práctica guardado solo en el almacenamiento local del navegador.

## Supabase

La secuencia pública de la práctica se lee de `public.practice_notes` en el proyecto MiGui. La tabla tiene RLS habilitado y solo concede lectura a los roles `anon` y `authenticated`; no contiene datos personales. La app usa la publishable key, que es apta para el cliente cuando la tabla está protegida por RLS. Nunca pongas una `service_role` o secret key en el navegador.

El esquema, la semilla y el endurecimiento de permisos están en las migraciones `supabase/migrations/20261211000051_create_migui_practice_notes.sql` y `supabase/migrations/20261211001515_lock_practice_notes_read_only.sql`, con los identificadores registrados por el proyecto. La extracción de partituras, la cámara con visión por computadora, la comprobación acústica y la sincronización de progreso entre dispositivos aún no están implementadas.

## Alcance

El contenido musical que se muestra es original y sirve únicamente como demostración; no reproduce páginas ni ejercicios del libro Suzuki. El plan de estudio futuro deberá basarse en material que la persona tenga derecho a usar.

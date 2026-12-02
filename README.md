# Groomed · App de reservas

App web (PWA) de la barbería **Groomed** (Alaquàs, Valencia). El cliente elige servicio, barbero, día y hora, y la cita se envía por **WhatsApp**.

- `index.html`: la app (portada + reserva). Los datos están en el bloque `CONFIG`: servicios, precios, horario, barberos y número de WhatsApp.
- `manifest.webmanifest` + `icons/`: para instalarla en el móvil con el icono de Groomed.
- `sw.js`: hace que funcione sin conexión una vez instalada.

## Publicar con GitHub Pages
Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)` → Save.

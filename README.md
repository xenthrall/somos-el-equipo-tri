# Tri Conectados · Navidad 2026 ✦

Generador de tarjetas navideñas personalizadas para el equipo **Tri**, construido con **React + Vite**.

Cada compañero ingresa su nombre, visualiza su póster con fondo pixel-art navideño, la frase **"Cuando nos unimos, todo es posible <3"** y las fotos de la celebración, y puede elegir sus 6 fotos favoritas, descargar la imagen en alta resolución (`1600×1260` PNG) o compartir su enlace personalizado.

## Comandos

```bash
npm install      # Instalar dependencias
npm run dev      # Servidor local con recarga en vivo
npm run build    # Compilar para producción en dist/
npm run preview  # Previsualizar la build de producción
```

## Cómo agregar las fotos

1. Descarga las fotos de la celebración (`.jpg`, `.jpeg`, `.png` o `.webp`).
2. Déjalas dentro de la carpeta [`fotos/`](fotos/).
3. Haz `git push` a `main` o `master`.

El plugin de Vite en `vite.config.js` detecta automáticamente todas las imágenes en `fotos/` tanto en `npm run dev` como en `npm run build`, y la acción de GitHub Pages publica `dist/` automáticamente.

> Si hay más de 6 fotos en `fotos/`, cada compañero podrá elegir sus 6 favoritas desde el selector visual, mezclarlas al azar o hacer clic sobre cualquier polaroid para cambiarla.

## Activar GitHub Pages (solo la primera vez)

En tu repositorio de GitHub ve a **Settings → Pages → Build and deployment → Source** y selecciona **GitHub Actions**.

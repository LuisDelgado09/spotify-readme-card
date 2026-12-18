# Roadmap & Plan de Implementación — Spotify README Card

Este documento resume la arquitectura, decisiones técnicas acordadas y el plan modular por ramas para el desarrollo del proyecto.

## Decisiones Técnicas Acordadas
- **Runtime:** Node.js 18+ con ES Modules (`"type": "module"`), desplegable gratis en Vercel Serverless Functions.
- **Dependencias:** Estrictamente **0 dependencias** en Fase 1 (uso de `fetch` nativo, `node:http`, `node:crypto`). Para `theme=adaptive` en Fase 2 se evaluará una librería ligera (ej. `jpeg-js`).
- **Renderizado SVG:** SVG puro (sin `foreignObject` ni fuentes externas bloqueadas por GitHub Camo), fuentes del sistema y soporte de `@media (prefers-color-scheme: dark)` en `theme=transparent`.
- **Textos largos:** Truncado inteligente con elipsis (`…`) en `lib/utils.js` + `<clipPath>` de seguridad en el SVG.
- **Caché:**
  - `/api/spotify`: `Cache-Control: public, max-age=0, s-maxage=30, stale-while-revalidate=60` (revalida en GitHub Camo y protege contra *rate limits* desde Vercel Edge).
  - `/api/open`: `Cache-Control: no-store` para redirigir siempre a la canción actual.
  - `access_token` cacheado en memoria a nivel de módulo para *warm starts*.
- **DX Local (0 dependencias):**
  - `npm run dev` (`scripts/dev.js`) con vista previa en `/` y modo `mock` automático si no hay `.env`.
  - `npm run auth` (`scripts/auth.js`) para generar `SPOTIFY_REFRESH_TOKEN` vía OAuth local (`http://127.0.0.1:8888/callback`).

---

## Estado de Fases y Ramas

### ✅ Fase 1 — Base Funcional (en `main`)
- [x] Estructura del proyecto (`package.json`, `.env.example`, `.gitignore`, `vercel.json`).
- [x] Cliente Spotify (`lib/spotify.js`): OAuth con caché de token, `currently-playing` (tracks + podcasts `episode`), fallback a `recently-played`, selección óptima de portada (~300px) a Base64 y modo `mock`.
- [x] Utilidades (`lib/utils.js`): escape XML, formateo `m:ss` / `h:mm:ss`, truncado, validación de query params, i18n (`es`/`en`), temas (`dark`, `light`, `transparent`).
- [x] Layouts SVG puros: `templates/card.js` y `templates/terminal.js` con barras de ecualizador CSS, barra de progreso animada y fallback offline.
- [x] Endpoints: `api/spotify.js` y `api/open.js`.
- [x] Scripts locales: `scripts/dev.js`, `scripts/auth.js`, `scripts/env.js`.

### 🔜 Fase 2A — Rama `feat/layouts-compact-vinyl`
- [ ] `templates/compact.js`: tarjeta horizontal minimalista de una línea/compacta.
- [ ] `templates/vinyl.js`: portada circular con `<clipPath>`, aspecto de vinilo y rotación CSS (`@keyframes spin`) activa solo cuando `isPlaying === true`.
- [ ] Registrar `compact` y `vinyl` en `lib/utils.js` (`VALID_LAYOUTS`), `templates/index.js` y preview en `scripts/dev.js`.

### 🔜 Fase 2B — Rama `feat/adaptive-theme`
- [ ] Evaluar e integrar extracción de color predominante de la portada (ej. `jpeg-js`).
- [ ] Calcular luminancia relativa y contraste WCAG (AA/AAA) en `lib/utils.js` para elegir texto blanco o negro automáticamente cuando `theme=adaptive`.

### 🔜 Fase 2C — Rama `feat/web-configurator`
- [ ] Crear `public/index.html` (configurador interactivo estático): controles para `layout`, `theme`, `lang`, `radius`, `hide_status`, `hide_progress`, vista previa SVG en vivo y botón para copiar el snippet Markdown con un clic.
- [ ] Actualizar `scripts/dev.js` para servir `public/index.html` en `/` cuando exista.

### 🔜 Fase 3 — Rama `docs/readme-and-tests`
- [ ] Pruebas unitarias con `node --test` (nativo de Node 18+) para `lib/utils.js` y renderizado de plantillas SVG.
- [ ] Completar `README.md` profesional para portafolio: guía paso a paso de Spotify + Vercel, tabla completa de parámetros y galería visual de layouts/temas.

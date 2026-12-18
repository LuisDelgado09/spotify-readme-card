# AGENTS.md — Spotify README Card

Instrucciones de contexto y reglas de desarrollo para agentes que trabajen en este repositorio.

## Resumen del Proyecto
Aplicación serverless en **Node.js 18+ (ES Modules)** desplegable en **Vercel** que genera tarjetas **SVG dinámicas** en tiempo real con la canción o podcast actual (o último reproducido) de Spotify para incrustar en un `README.md` de GitHub.

Consulta [docs/ROADMAP.md](./docs/ROADMAP.md) para ver el estado actual de las fases y la siguiente rama a trabajar.

---

## Arquitectura

- `api/spotify.js` — Handler serverless principal (`GET /api/spotify`). Devuelve `image/svg+xml`.
- `api/open.js` — Handler serverless de redirección (`GET /api/open`). Responde `302` hacia `external_urls.spotify`.
- `lib/spotify.js` — Cliente de Spotify Web API (`fetch` nativo, caché en memoria de `access_token`, soporte para `track` y `episode`, fallback a `recently-played`, portada óptima ~300px a Base64, modo `mock`).
- `lib/utils.js` — Escape XML (`escapeXml`), formateo de tiempo (`formatTime`), truncado visual (`truncateText`), validación de `req.query`, i18n (`es`/`en`) y paletas CSS (`dark`, `light`, `transparent`).
- `templates/` — Generadores de SVG puro por layout (`card.js`, `terminal.js`, y futuros `compact.js`, `vinyl.js`) despachados desde `templates/index.js`.
- `scripts/dev.js` — Servidor local nativo (`node:http`) con vista previa en `/` y compatibilidad con handlers de Vercel.
- `scripts/auth.js` — Asistente OAuth local (`http://127.0.0.1:8888/callback`) para generar `SPOTIFY_REFRESH_TOKEN`.
- `scripts/env.js` — Cargador minimalista de `.env` sin dependencias (compatible con Node 18+).

---

## Reglas Técnicas Obligatorias

1. **Dependencias mínimas:** Mantener **0 dependencias** en producción siempre que sea posible (usar APIs nativas de Node 18+: `fetch`, `node:http`, `node:crypto`, `node:test`). Solo se contempla evaluar una librería ligera (ej. `jpeg-js`) para `theme=adaptive` en Fase 2B.
2. **SVG puro compatible con GitHub Camo:**
   - **No usar** `foreignObject` ni `@import` de fuentes externas (bloqueados por GitHub Camo/CSP). Usar pilas de fuentes del sistema.
   - **No incrustar** URLs externas de imágenes dentro del SVG; toda portada debe ir como Data URI Base64 (`data:image/...;base64,...`).
   - **Escapar siempre** textos dinámicos con `escapeXml()` antes de interpolarlos en el SVG.
   - **Textos largos:** Usar `truncateText()` + `<clipPath>` de seguridad para evitar desbordes.
   - **Temas:** `theme=transparent` debe soportar `@media (prefers-color-scheme: dark)`.
3. **Caché y resiliencia:**
   - `/api/spotify`: `Cache-Control: public, max-age=0, s-maxage=30, stale-while-revalidate=60` (`s-maxage=10` en error/offline; `no-store` en `mock`).
   - `/api/open`: `Cache-Control: no-store`.
   - Nunca responder con imagen rota en `/api/spotify`: ante fallos de red/Spotify o sin historial, renderizar un SVG de fallback limpio con HTTP `200`.
4. **Cumplimiento Spotify y Seguridad:**
   - Incluir atribución oficial de Spotify (ícono oficial en `#1db954` sin deformar) y mantener `/api/open` enlazando al contenido original en Spotify.
   - No almacenar portadas ni metadatos de forma persistente (sin base de datos).
   - **Nunca** commitear `.env`, tokens ni credenciales reales.

---

## Flujo de Git y Ramas

- Usar **Conventional Commits** (`feat:`, `fix:`, `docs:`, `chore:`, `test:`, `refactor:`).
- Desarrollar nuevas funcionalidades en ramas modulares desde `main` siguiendo [docs/ROADMAP.md](./docs/ROADMAP.md):
  - `feat/layouts-compact-vinyl`
  - `feat/adaptive-theme`
  - `feat/web-configurator`
  - `docs/readme-and-tests`
- Verificar `git status` antes de commitear para confirmar que `.env` sigue ignorado.

---

## Comandos de Desarrollo y Verificación

```bash
npm run dev   # Levanta vista previa local en http://127.0.0.1:3000/ (modo mock si no hay .env)
npm run auth  # Flujo OAuth local para obtener SPOTIFY_REFRESH_TOKEN
```

Al modificar plantillas o endpoints, verificar localmente:
- `GET /api/spotify?layout=card&theme=dark&mock=true` → HTTP `200`, `image/svg+xml`, SVG válido (`<svg ... </svg>`).
- `GET /api/spotify?layout=terminal&theme=transparent&lang=en&mock=true` → HTTP `200`, SVG válido.
- `GET /api/spotify?layout=card&mock=false` (sin credenciales) → HTTP `200`, estado offline limpio.
- `GET /api/open?mock=true` → HTTP `302` con header `Location` apuntando a `open.spotify.com`.

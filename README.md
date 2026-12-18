# Spotify README Card

API serverless en **Node.js 18+ (ES Modules)** con **cero dependencias de producción**, desplegable de forma gratuita en **Vercel**, que genera tarjetas **SVG dinámicas** en tiempo real con la canción o podcast actual de Spotify (o la última reproducida) listas para incrustar en un `README.md` de GitHub.

---

## Decisiones de Arquitectura

- **Cero dependencias:** Utiliza `fetch` nativo, `node:http`, `node:crypto` y `node:test`. Sin librerías externas ni paso de compilación.
- **Estrategia de caché híbrida (GitHub Camo + Vercel Edge):**
  - `/api/spotify` responde con `Cache-Control: public, max-age=0, s-maxage=30, stale-while-revalidate=60` para que GitHub Camo revalide la imagen mientras la red Edge de Vercel absorbe el tráfico y evita *rate limits* de Spotify sin base de datos.
  - `/api/open` responde con `Cache-Control: no-store` para redirigir siempre al enlace actual en Spotify.
- **Caché de `access_token` en memoria:** Reutiliza el token OAuth 2.0 entre invocaciones *warm* de Vercel, reduciendo latencia y llamadas a `accounts.spotify.com`.
- **SVG puro compatible con GitHub:** Sin `foreignObject` ni fuentes externas bloqueadas por CSP; portadas optimizadas (~300px) embebidas en Base64, escape estricto XML (`escapeXml`) y truncado visual protegido con `<clipPath>`.
- **Resiliencia:** Soporte nativo para canciones (`track`) y podcasts (`episode`), fallback automático a `recently-played` y renderizado de tarjeta *offline* con HTTP `200` ante errores de red.

---

## Endpoints

### `GET /api/spotify`
Devuelve una imagen `image/svg+xml` dinámica.

| Parámetro | Valores | Default | Descripción |
| :--- | :--- | :--- | :--- |
| `layout` | `card`, `terminal` | `card` | Estilo visual de la tarjeta (`terminal` estilo consola/Neofetch) |
| `theme` | `dark`, `light`, `transparent` | `dark` | `transparent` adapta colores con `prefers-color-scheme` |
| `lang` | `es`, `en` | `es` | Idioma de etiquetas |
| `radius` | `0` – `32` | `12` | Radio de borde en píxeles |
| `hide_status` | `true`, `false` | `false` | Oculta el indicador de estado / ecualizador |
| `hide_progress` | `true`, `false` | `false` | Oculta la barra de progreso y tiempos |
| `mock` | `true`, `false` | `false` | Fuerza datos simulados para previsualización sin credenciales |

### `GET /api/open`
Responde con un **`302 Found`** hacia `external_urls.spotify` de la canción o episodio actual (o `https://open.spotify.com` como fallback), permitiendo que la tarjeta en GitHub sea clicable:

```markdown
[![Spotify](https://tu-app.vercel.app/api/spotify?layout=terminal&theme=dark)](https://tu-app.vercel.app/api/open)
```

---

## Estructura del Proyecto

```text
├── api/
│   ├── spotify.js       # Handler serverless GET /api/spotify
│   └── open.js          # Handler serverless GET /api/open (302 redirect)
├── lib/
│   ├── spotify.js       # Cliente Spotify API (OAuth, token cache, Base64, mock)
│   └── utils.js         # Escape XML, formateo de tiempo, validación y temas
├── templates/
│   ├── card.js          # Plantilla SVG layout "card"
│   ├── terminal.js      # Plantilla SVG layout "terminal"
│   └── index.js         # Despachador de layouts
├── scripts/
│   ├── dev.js           # Servidor local nativo con preview en /
│   ├── auth.js          # Asistente OAuth 2.0 local para generar refresh_token
│   └── env.js           # Cargador .env sin dependencias
└── tests/
    ├── utils.test.js    # Tests unitarios de utilidades (node --test)
    └── templates.test.js # Tests de renderizado SVG y sanitización XML
```

---

## Configuración y Desarrollo Local

### 1. Clonar e iniciar vista previa inmediata (sin credenciales)
```bash
git clone https://github.com/LuisDelgado09/spotify-readme-card.git
cd spotify-readme-card
npm run dev
```
Abre `http://127.0.0.1:3000/` para ver todos los layouts en modo *mock* automático.

### 2. Conectar tu cuenta de Spotify
1. Crea una app en el [Spotify Developer Dashboard](https://developer.spotify.com/dashboard).
2. En **Settings → Redirect URIs**, agrega:
   ```text
   http://127.0.0.1:8888/callback
   ```
3. Copia `.env.example` a `.env` y pega `SPOTIFY_CLIENT_ID` y `SPOTIFY_CLIENT_SECRET`.
4. Ejecuta el asistente OAuth local:
   ```bash
   npm run auth
   ```
5. Autoriza en el navegador, copia el `SPOTIFY_REFRESH_TOKEN` generado dentro de `.env` y reinicia `npm run dev`.

### 3. Ejecutar pruebas
```bash
npm test
# o directamente: node --test
```

---

## Despliegue en Vercel

1. Importa este repositorio en [Vercel](https://vercel.com/new).
2. En **Environment Variables**, configura las 3 variables de tu `.env`:
   - `SPOTIFY_CLIENT_ID`
   - `SPOTIFY_CLIENT_SECRET`
   - `SPOTIFY_REFRESH_TOKEN`
3. Haz clic en **Deploy**. Vercel expondrá automáticamente `/api/spotify` y `/api/open`.

---

## Licencia y Aviso Legal

- **Licencia:** Distribuido bajo la licencia [MIT](./LICENSE).
- **Marcas registradas y atribución:** Este proyecto **no está afiliado, patrocinado ni respaldado por Spotify AB**. *Spotify*, su logotipo, las portadas de álbumes y los metadatos de reproducción son propiedad de **Spotify AB** y de sus respectivos titulares de derechos. Todas las tarjetas enlazan directamente de regreso al contenido original en Spotify (`/api/open`).
- **Privacidad y uso de la API:** Pensado para uso personal y no comercial (cada usuario despliega su propia instancia con sus propias credenciales de Spotify Developer). No almacena información personal, portadas ni metadatos en bases de datos; los datos se procesan al vuelo con caché temporal de corta duración.

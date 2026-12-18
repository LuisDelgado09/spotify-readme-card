# Spotify README Card

Aplicación serverless en **Node.js** (desplegable gratis en **Vercel**) que genera una tarjeta **SVG dinámica** en tiempo real con la canción o podcast que estás escuchando en Spotify —o la última reproducida— lista para incrustar en tu `README.md` de GitHub.

## Uso en GitHub README

```markdown
[![Spotify](https://tu-app.vercel.app/api/spotify?layout=card&theme=dark)](https://tu-app.vercel.app/api/open)
```

## Desarrollo Local

```bash
# 1. Vista previa inmediata (modo mock automático si no hay .env)
npm run dev

# 2. (Opcional) Conectar tu cuenta real de Spotify
cp .env.example .env
# Agrega SPOTIFY_CLIENT_ID y SPOTIFY_CLIENT_SECRET en .env
# Registra http://127.0.0.1:8888/callback como Redirect URI en Spotify Developer Dashboard
npm run auth
```

Abre `http://127.0.0.1:3000/` para ver la vista previa local de los layouts disponibles.

## Parámetros Actuales (`/api/spotify`)

| Parámetro | Valores | Default |
| :--- | :--- | :--- |
| `layout` | `card`, `terminal` | `card` |
| `theme` | `dark`, `light`, `transparent` | `dark` |
| `lang` | `es`, `en` | `es` |
| `radius` | `0` – `32` (px) | `12` |
| `hide_status` | `true`, `false` | `false` |
| `hide_progress` | `true`, `false` | `false` |
| `mock` | `true`, `false` | `false` |

> Consulta [docs/ROADMAP.md](./docs/ROADMAP.md) para ver el plan completo de fases y ramas.

## Licencia y Aviso Legal

- **Licencia:** Distribuido bajo la licencia [MIT](./LICENSE).
- **Marcas registradas y atribución:** Este proyecto **no está afiliado, patrocinado ni respaldado por Spotify AB**. *Spotify*, su logotipo, las portadas de álbumes y los metadatos de reproducción son propiedad de **Spotify AB** y de sus respectivos titulares de derechos. Todas las tarjetas enlazan directamente de regreso al contenido original en Spotify (`/api/open`).
- **Privacidad y uso de la API:** Pensado para uso personal y no comercial (cada usuario despliega su propia instancia con sus propias credenciales de Spotify Developer). No almacena información personal, portadas ni metadatos en bases de datos; los datos se procesan al vuelo con caché temporal de corta duración.


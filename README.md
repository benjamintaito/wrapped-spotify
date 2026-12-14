# Wrapped Spotify

[![CI](https://github.com/benjamintaito/wrapped-spotify/actions/workflows/ci.yml/badge.svg)](https://github.com/benjamintaito/wrapped-spotify/actions/workflows/ci.yml)
[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-green.svg)](LICENSE)

Spotify publica el Wrapped una vez al año. Este dashboard muestra lo mismo cuando quieras: inicias sesión con tu cuenta de Spotify y ves tus canciones y artistas más escuchados, tus géneros, cómo cambió tu top de artistas entre períodos y a qué horas escuchas música. No guarda nada: cada vista se arma en el momento con la API de Spotify y tu propia sesión.

![Resumen del dashboard: saludo, canción y artista número uno, género top, minutos escuchados y los primeros puestos de canciones y artistas](docs/images/home.png)

*Las capturas usan datos de ejemplo: las canciones, los artistas y las portadas son ficticios.*

**Demo:** https://wrapped-spotify.vercel.app

La app de Spotify detrás de la demo está en modo desarrollo (Spotify ahora lo llama nivel *Personal*), así que solo funciona para las cuentas que su dueño agregó a mano (ver [Limitaciones](#limitaciones)). Para probarlo con tu cuenta, lo más directo es correrlo en local con tu propia app de Spotify.

## Qué muestra

- **Resumen:** canción y artista número uno, género más frecuente, artistas distintos y minutos de tus últimas 50 reproducciones.
- **Top canciones y top artistas** en los tres períodos que entrega Spotify: 4 semanas, 6 meses y 1 año.
- **Géneros:** cuántos de tus 20 artistas más escuchados comparten cada género.
- **Evolución:** tu top 5 de artistas en cada período, lado a lado, y una etiqueta por artista (nuevo favorito, subiendo, bajando, constante, clásico, en rotación).
- **Historial reciente:** reproducciones por hora del día y por día de la semana en tu hora local, hora y día pico, y la canción más repetida.

La interfaz está en español, con tema oscuro, barra lateral en escritorio y navegación inferior en móvil.

![Top artistas de los últimos 6 meses, con foto, posición y géneros de cada artista](docs/images/top-artists.png)

![Evolución de gustos: el top 5 de artistas en 4 semanas, 6 meses y 1 año, y una tabla con la tendencia de cada uno](docs/images/evolution.png)

![Historial reciente: minutos, artistas únicos, hora y día pico, canción más repetida y gráficos de actividad por hora y por día](docs/images/history.png)

<p align="center">
  <img src="docs/images/mobile-home.png" width="320" alt="El resumen en un celular, con la navegación inferior">
</p>

## Stack

- [Next.js 16](https://nextjs.org) (App Router) y React 19
- [Auth.js / NextAuth v5](https://authjs.dev) con el proveedor de Spotify
- TypeScript en modo estricto
- [Tailwind CSS 4](https://tailwindcss.com) y componentes [shadcn/ui](https://ui.shadcn.com) sobre Base UI
- [Vitest](https://vitest.dev) para las pruebas
- GitHub Actions para el CI y Vercel para el despliegue

## Cómo funciona

```
Navegador ──> proxy.ts ──> páginas de /dashboard (servidor) ──┐
    │                                                         ├──> lib/spotify.ts ──> api.spotify.com
    └──> /api/spotify/* (rutas internas) ─────────────────────┘
```

**Sesión.** El inicio de sesión usa OAuth con Spotify (authorization code con PKCE) y pide tres permisos de solo lectura: `user-top-read`, `user-read-recently-played` y `user-read-private`. Auth.js guarda el access token y el refresh token dentro de un JWT cifrado en una cookie `HttpOnly`. No hay base de datos.

**El token no llega al navegador.** `lib/auth.ts` crea dos instancias de Auth.js con la misma configuración. La pública atiende `/api/auth/*` y su sesión solo trae nombre, correo y foto. La interna incluye el access token y nunca se expone por HTTP: el código de servidor la lee con `getAccessToken()`.

**Renovación.** El access token de Spotify dura una hora. Cuando está por vencer, el callback `jwt` pide uno nuevo con el refresh token (`lib/token.ts`). `proxy.ts` corre antes de cada página, así que ahí queda guardada la cookie renovada. Si Spotify rechaza el refresh token, la sesión se marca con error y la persona vuelve a la pantalla de inicio para conectar de nuevo.

**Protección de rutas.** `proxy.ts` (la convención que en Next 16 reemplaza a `middleware.ts`) redirige a `/` cualquier visita a `/dashboard` sin sesión válida. El layout del dashboard y cada ruta de la API vuelven a revisar la sesión por su cuenta.

**Datos.** El resumen y la evolución son componentes de servidor que consultan a Spotify directamente. Canciones, artistas, géneros e historial son componentes de cliente, porque cambian de período sin recargar o dependen de la hora local; piden los datos a `/api/spotify/top-tracks`, `/api/spotify/top-artists` y `/api/spotify/recently-played`. Esas rutas validan los parámetros, llaman a Spotify con el token de la sesión y responden con `Cache-Control: private, no-store`.

**Errores.** Las respuestas 401, 403 y 429 de Spotify se convierten en mensajes en español (`lib/errors.ts`). En un 429, la ruta reenvía el encabezado `Retry-After`.

### Estructura

```
app/
  page.tsx                  Pantalla de inicio y login con Spotify
  dashboard/                Resumen, tops, géneros, evolución e historial
  api/auth/[...nextauth]/   Handlers de Auth.js
  api/spotify/              Rutas internas que consultan a Spotify con el token de la sesión
components/                 Tarjetas, navegación, skeletons y componentes de shadcn/ui
lib/
  auth.ts                   Configuración de Auth.js y acceso al token en el servidor
  token.ts                  Vencimiento y renovación del token
  spotify.ts                Cliente tipado de la API de Spotify
  stats.ts                  Géneros y estadísticas del historial
  evolution.ts              Cruce de períodos y tendencia por artista
  errors.ts, api.ts         Traducción de errores y envoltorio de las rutas
  env.ts                    Revisión de variables de entorno
  useApi.ts                 Hook de carga de datos para las páginas de cliente
tests/                      Pruebas de la lógica de lib/
proxy.ts                    Protege /dashboard y renueva la sesión
```

## Puesta en marcha

Requiere Node.js 22.12 o superior (el repositorio trae `.nvmrc` con la versión que usa el CI) y una cuenta de Spotify. Spotify exige que el dueño de una app en modo desarrollo tenga Premium.

### 1. Crea una app en Spotify

1. Entra al [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) y elige **Create app**.
2. Completa nombre y descripción. En **Which API/SDKs are you planning to use?** marca **Web API**.
3. En **Redirect URIs** agrega exactamente:

   ```
   http://127.0.0.1:3000/api/auth/callback/spotify
   ```

   Spotify no acepta `localhost` como Redirect URI; por eso `npm run dev` sirve en `127.0.0.1`.
4. Guarda y copia el **Client ID** y el **Client secret** desde **Settings**.
5. Si quieres que entre otra cuenta además de la tuya, agrégala en **User Management** con su nombre y el correo de su cuenta de Spotify.

### 2. Configura las variables de entorno

```bash
cp .env.example .env.local
npx auth secret
```

`npx auth secret` escribe `AUTH_SECRET` en `.env.local`. Completa las otras dos a mano:

| Variable | Descripción |
| --- | --- |
| `AUTH_SECRET` | Secreto con el que Auth.js cifra la cookie de sesión. |
| `SPOTIFY_CLIENT_ID` | Client ID de tu app de Spotify. |
| `SPOTIFY_CLIENT_SECRET` | Client secret de tu app de Spotify. |
| `AUTH_URL` | Opcional. URL pública de la app, solo si queda detrás de un proxy o dominio que Auth.js no detecta bien. |

Si falta alguna de las tres obligatorias, la pantalla de inicio lo avisa en lugar de mostrar el botón de login.

### 3. Instala y ejecuta

```bash
npm install
npm run dev
```

Abre http://127.0.0.1:3000 (no `localhost`) y conecta tu cuenta.

### Despliegue en Vercel

1. Importa el repositorio en Vercel.
2. Define `AUTH_SECRET`, `SPOTIFY_CLIENT_ID` y `SPOTIFY_CLIENT_SECRET` en las variables de entorno del proyecto.
3. En tu app de Spotify, agrega `https://<tu-dominio>/api/auth/callback/spotify` como Redirect URI.

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo en `127.0.0.1:3000` |
| `npm run build` | Build de producción |
| `npm run start` | Sirve el build de producción |
| `npm run lint` | ESLint |
| `npm run typecheck` | Revisión de tipos con `tsc --noEmit` |
| `npm test` | Pruebas con Vitest |

El CI corre lint, tipos, pruebas y build en cada push a `master` y en cada pull request. El build no necesita credenciales.

## Pruebas

Las pruebas cubren la lógica que no depende de React ni de Next: conteo de géneros, agrupación del historial por hora y día, cruce de períodos y tendencias, validación de parámetros, traducción de errores y renovación del token (con un `fetch` falso, sin llamar a Spotify).

No hay pruebas de extremo a extremo contra Spotify, porque requieren una cuenta real.

## Limitaciones

- **Modo desarrollo de Spotify.** Una app nueva solo admite a su dueño y hasta cinco cuentas más, agregadas a mano en *User Management*. Para las demás cuentas Spotify rechaza las consultas, y el dashboard muestra un mensaje que lo explica cuando recibe ese 403. Abrir la app a cualquier persona exige el nivel *Business* de Spotify, que pide una empresa registrada y una revisión.
- **Períodos fijos.** Spotify solo entrega tops para unas 4 semanas, unos 6 meses y cerca de 1 año. No hay rangos a medida ni un histórico completo.
- **Historial corto.** La API solo expone las últimas 50 reproducciones. Las estadísticas por hora y día y el tiempo de escucha salen de esa muestra, no de todo tu historial. El tiempo es la suma de la duración de esas canciones, no el tiempo que realmente sonaron.
- **Sin conteo de reproducciones.** Spotify entrega los tops ya ordenados, sin decir cuántas veces escuchaste cada canción o artista.
- **Campos que Spotify retiró.** Desde febrero de 2026 la API ya no envía la popularidad de canciones y artistas ni los seguidores de un artista. La interfaz muestra esos datos solo si vienen en la respuesta.
- **Géneros.** Salen del campo `genres` de cada artista, que la referencia actual de la API ya no documenta. Si Spotify no lo envía, la página de géneros lo indica y queda vacía.
- **Sin persistencia.** Como no hay base de datos, no se pueden comparar tus datos de hoy con los de meses anteriores más allá de los tres períodos de Spotify.

## Privacidad

- Los tokens de Spotify viven cifrados en la cookie de sesión. No se guardan en ningún otro lugar y el navegador no puede leerlos.
- Las respuestas de Spotify no se cachean en el servidor (`cache: "no-store"`).
- La app solo lee datos; no pide permisos para modificar tu cuenta ni tu biblioteca.

## Contribuir

Revisa [CONTRIBUTING.md](CONTRIBUTING.md).

## Licencia

[MIT](LICENSE)

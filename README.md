# 🕳️ Ruas de Dourados

Plataforma cívica donde los vecinos de Dourados (MS) reportan baches, huecos y daños en las calles con foto, ubicación y gravedad. El objetivo es crear un registro público y verificable del estado de las calles, medir cuánto tiempo lleva cada problema sin solución y generar presión ciudadana para que la prefeitura actúe.

> Nombre provisorio. La interfaz pública está en **portugués (pt-BR)**; el código, los commits y la documentación técnica pueden estar en inglés o español.
>
> **Estado actual:** Fase 5 completada (sugerencias de "ya lo arreglaron" con foto opcional, cola de sugerencias y cierre de reportes en el panel admin). El resto del MVP está en el roadmap.

---

## ✨ Funcionalidades

### MVP (v1)

- **Crear reporte** sin necesidad de cuenta: foto(s), dirección en texto libre con punto de referencia, **pin en el mapa** (tocando el mapa o con "usar mi ubicación"), barrio y gravedad (leve / moderado / grave).
- **Moderación por admin**: todo reporte entra como `pendiente` y solo aparece en público después de ser aprobado. El admin puede aprobar, rechazar o marcar como duplicado de otro reporte.
- **Mapa público** con todos los reportes aprobados, con colores según gravedad y estado.
- **Lista pública** con filtros por barrio, gravedad y estado.
- **Detalle del reporte** con fotos, dirección, fecha y un **contador de días abierto** ("Reportado há 147 dias").
- **Sugerir solución**: cualquier visitante puede avisar "creo que ya lo arreglaron", con foto opcional. El admin decide si lo marca como `solucionado`.
- **Panel de admin** protegido con login.

### Futuro (v2+)

- Ranking y estadísticas por barrio (reportes abiertos, tiempo promedio de solución).
- Exportar un reporte en PDF para enviar a la Ouvidoria / 156 de la prefeitura.
- Confirmaciones "sigue ahí" para medir la gravedad colectiva.
- Detección automática de posibles duplicados por cercanía (PostGIS).
- Cuentas de usuario opcionales y notificaciones cuando un reporte cambia de estado.
- PWA instalable en el celular.

---

## 🧱 Stack

| Capa | Tecnología |
|---|---|
| Frontend | React + TypeScript + Vite + Tailwind CSS |
| Mapas | Leaflet + react-leaflet + OpenStreetMap (gratis, sin API key) |
| Backend | Node.js + Express + TypeScript |
| Base de datos | **Neon** (PostgreSQL + PostGIS) o PostgreSQL local con PostGIS |
| Validación | Zod (compartido entre front y back si es posible) |
| Imágenes | Cloudinary (o S3 compatible), compresión en el cliente antes de subir |
| Auth admin | Sesión con cookie `httpOnly` o JWT en cookie `httpOnly`, contraseñas con argon2/bcrypt |
| Anti-spam | Rate limiting + Cloudflare Turnstile (CAPTCHA) |
| Deploy sugerido | Front en Vercel/Netlify, API en Render/Railway, base de datos en Neon (PostgreSQL + PostGIS) |

---

## 🗂️ Estructura del proyecto

```
ruas-de-dourados/
├── client/                 # React + Vite
│   ├── src/
│   │   ├── services/       # llamadas a la API (health.ts)
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── ...
├── server/                 # Express + TS
│   ├── src/
│   │   ├── config/         # carga y validación de variables de entorno
│   │   ├── controllers/
│   │   ├── db/
│   │   │   ├── createPool.ts
│   │   │   ├── migrate.ts
│   │   │   ├── migrations/
│   │   │   └── pool.ts
│   │   ├── errors/         # AppError
│   │   ├── middlewares/    # manejo de errores
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── app.ts
│   │   └── server.ts
│   └── ...
├── .env.local              # generado por Neon (ignorado por git)
├── .neon                   # vínculo con el proyecto Neon
├── neon.ts                 # política de branches y servicios
├── package.json            # dependencias de @neon/config
└── README.md
```

---

## 🗄️ Modelo de datos

```sql
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TYPE report_status   AS ENUM ('pending', 'open', 'resolved', 'rejected', 'duplicate');
CREATE TYPE report_severity AS ENUM ('low', 'medium', 'high');

CREATE TABLE reports (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  description      TEXT,
  address_text     TEXT NOT NULL,              -- "Rua Andrés, frente à casa amarela nº 2"
  neighborhood     TEXT NOT NULL,              -- barrio
  location         GEOGRAPHY(Point, 4326) NOT NULL,
  severity         report_severity NOT NULL,
  status           report_status NOT NULL DEFAULT 'pending',
  duplicate_of     UUID REFERENCES reports(id),
  reporter_name    TEXT,                       -- opcional, puede mostrarse
  reporter_contact TEXT,                       -- opcional, NUNCA se expone en la API pública
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  approved_at      TIMESTAMPTZ,
  resolved_at      TIMESTAMPTZ,
  rejection_reason TEXT
);

CREATE INDEX reports_location_idx ON reports USING GIST (location);
CREATE INDEX reports_status_idx   ON reports (status);

CREATE TABLE report_photos (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id   UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  url         TEXT NOT NULL,
  public_id   TEXT NOT NULL,                   -- id en Cloudinary, para poder borrar
  kind        TEXT NOT NULL DEFAULT 'report',  -- 'report' | 'resolution'
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE resolution_suggestions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id   UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  comment     TEXT,
  photo_url   TEXT,
  status      TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'accepted' | 'dismissed'
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE admins (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### Ciclo de vida de un reporte

```
pending ──aprobar──▶ open ──marcar solucionado──▶ resolved
   │                  ▲
   ├──rechazar──▶ rejected
   └──duplicado──▶ duplicate (apunta a otro reporte con duplicate_of)
```

Los días abiertos se calculan como `COALESCE(resolved_at, now()) - approved_at`.

---

## 🔌 API

### Pública

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/health` | Comprueba que la API y PostGIS responden. |
| `GET` | `/api/reports` | Lista reportes `open` y `resolved`. Filtros: `neighborhood`, `severity`, `status`, `bbox` (para el mapa). Paginado. |
| `GET` | `/api/reports/:id` | Detalle con fotos y días abierto. |
| `POST` | `/api/reports` | Crea un reporte (`multipart/form-data`). Queda en `pending`. Requiere token de Turnstile. |
| `POST` | `/api/reports/:id/resolution-suggestions` | "Creo que ya lo arreglaron". |
| `GET` | `/api/neighborhoods` | Lista de barrios para el selector. |

### Admin (requiere sesión)

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/api/admin/login` / `/api/admin/logout` | Autenticación. |
| `GET` | `/api/admin/me` | Devuelve el admin de la sesión vigente (la usa el frontend para saber si hay login). |
| `GET` | `/api/admin/reports?status=pending` | Cola de moderación. |
| `GET` | `/api/admin/reports/:id/nearby` | Reportes a menos de X metros (ayuda a detectar duplicados). |
| `PATCH` | `/api/admin/reports/:id/approve` | `pending → open`. |
| `PATCH` | `/api/admin/reports/:id/reject` | Con motivo. |
| `PATCH` | `/api/admin/reports/:id/duplicate` | Con `duplicate_of`. |
| `PATCH` | `/api/admin/reports/:id/resolve` | `open → resolved`. |
| `GET` | `/api/admin/resolution-suggestions` | Sugerencias pendientes. |
| `PATCH` | `/api/admin/resolution-suggestions/:id/accept` | Acepta la sugerencia y marca el reporte como `resolved` (una sola transacción). |
| `PATCH` | `/api/admin/resolution-suggestions/:id/dismiss` | Descarta la sugerencia. |

---

## 🔒 Seguridad y privacidad (LGPD)

- **Eliminar metadatos EXIF** de las fotos antes de guardarlas (pueden contener la ubicación exacta y datos del dispositivo de quien sacó la foto).
- Validar tipo real del archivo (no solo la extensión), limitar tamaño (ej. 5 MB) y cantidad (ej. 3 fotos por reporte).
- `reporter_contact` y cualquier dato personal nunca se devuelven en endpoints públicos.
- Rate limiting en `POST /api/reports` y en el login de admin.
- Validar todo input con Zod; queries parametrizadas siempre.
- Cookies `httpOnly`, `secure`, `sameSite`; CORS restringido al dominio del frontend; `helmet`.
- Página simple de **Política de Privacidade** explicando qué se guarda y para qué.
- El admin debe rechazar fotos donde se identifiquen caras o placas (o difuminarlas en una versión futura).

---

## 🚀 Cómo correrlo localmente

Requisitos: **Node.js 22 o superior** y una base **PostgreSQL con PostGIS**. El backend usa `--env-file` de Node (sin `dotenv`) y aplica las migraciones con `npm run migrate`.

### Opción A — Neon (recomendado)

El proyecto está preparado para [Neon](https://neon.tech). El CLI vincula el proyecto y escribe las credenciales en `.env.local`, en la raíz:

```bash
npm i -g neon@latest
neon login

# Vincular un proyecto existente
neon init -y --org-id <org-id> --project-id <project-id> --branch production --services postgres

# O crear un proyecto nuevo
# neon init -y --services postgres

neon deploy
```

Qué genera el CLI:

- `.env.local` con `DATABASE_URL` (pooled), `DATABASE_URL_UNPOOLED` (directa), `NEON_BRANCH` y `NEON_BRANCH_ID`.
- `.neon` con el vínculo al proyecto y la branch.
- `neon.ts` con la política de branches y servicios.
- `package.json` + `node_modules` en la raíz para `@neon/config`.

El backend carga primero `server/.env` y **después** `../.env.local`, así que las variables de Neon tienen prioridad sin copiar la cadena de conexión. Para migrar se usa `DATABASE_URL_UNPOOLED` (conexión directa); para la API se usa `DATABASE_URL` (pooled). `.env.local` está en `.gitignore`: no lo subas.

> `neon deploy` se puede repetir cuando cambien las variables o la política de `neon.ts`. Si cambias la branch, el CLI actualiza `.env.local`.

### Opción B — Docker o PostgreSQL local

Con Docker:

```bash
docker run --name ruas-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=ruas -p 5432:5432 -d postgis/postgis
```

O instala PostgreSQL + PostGIS y crea una base `ruas`. Ajusta `DATABASE_URL` en `server/.env`. En este caso no hace falta `.env.local`.

### Backend

```bash
cd server
Copy-Item .env.example .env   # PowerShell (en bash: cp .env.example .env)
npm install
npm run migrate
npm run seed:admin   # crea el primer admin: pide e-mail y contraseña por consola
npm run dev
```

La API queda en `http://localhost:3000`. El panel de moderación queda en `http://localhost:5173/admin`. `npm run seed:admin` guarda la contraseña con argon2 y se puede volver a ejecutar para rotar la contraseña de ese e-mail.

### Frontend

```bash
cd client
Copy-Item .env.example .env   # PowerShell (en bash: cp .env.example .env)
npm install
npm run dev
```

Vite levanta en `http://localhost:5173`.

### Verificar

Con la API en marcha:

```bash
curl http://localhost:3000/api/health
```

Si PostGIS responde, el cuerpo es `{ "status": "ok", "postgis": "3.6 ..." }`. Si la base no está disponible, responde `503` con `{ "error": { "code": "DB_UNAVAILABLE", "message": "..." } }`.

`npm run migrate` aplica los SQL de `server/src/db/migrations` en orden y es idempotente: lo ya aplicado no se repite (se registra en `schema_migrations`). Con Neon, las migraciones usan la conexión directa (sin pooler).

### Variables de entorno (server)

```
DATABASE_URL=postgres://postgres:postgres@localhost:5432/ruas
# Neon: conexión directa (sin pooler) para migraciones. Si falta, se usa DATABASE_URL.
DATABASE_URL_UNPOOLED=
PORT=3000
CLIENT_URL=http://localhost:5173
# Obligatorio: firma la cookie de sesión del admin. Generar un valor con:
# node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
SESSION_SECRET=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
TURNSTILE_SECRET_KEY=
```

Precedencia: `server/.env` se carga primero y `../.env.local` después; si una variable está en ambos, gana `.env.local`.

### Variables de entorno (client)

```
# Desarrollo: vacío. Vite hace de proxy y deriva /api al backend
# (ver proxy en client/vite.config.ts), así todo es mismo-origen y la
# cookie de sesión del admin funciona desde localhost, la IP LAN o un celular.
# Producción: URL absoluta del API, p. ej. https://api.ejemplo.com
VITE_API_URL=
VITE_TURNSTILE_SITE_KEY=
VITE_MAP_CENTER_LAT=-22.2211
VITE_MAP_CENTER_LNG=-54.8056
```

### Problemas comunes

- **`Missing required environment variable: DATABASE_URL`**: crea `server/.env` desde `.env.example` y, si usas Neon, ejecuta `neon deploy` para generar `.env.local`.
- **`Missing required environment variable: SESSION_SECRET`**: genera un valor con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` y pegalo en `SESSION_SECRET=` de `server/.env`.
- **Warning de SSL de `pg` sobre `sslmode=require`**: es informativo; `pg` lo trata como `verify-full` y la conexión funciona.
- **CORS**: abre `http://localhost:5173`, no `http://127.0.0.1:5173`, porque `CLIENT_URL` está configurado con `localhost`.
- **El panel de admin entra y te devuelve al login**: la cookie de sesión es `SameSite=Lax` y el navegador no la envía si la página y el API están en hosts distintos (p. ej. página en `localhost:5173` y `VITE_API_URL` con la IP LAN). En desarrollo dejá `VITE_API_URL=` vacío: el proxy de Vite hace que todo sea mismo-origen. Verificá con `curl http://localhost:5173/api/health` (debe responder la API a través de Vite).
- **Primera consulta lenta en Neon**: en el plan Free el compute escala a cero; la primera conexión puede tardar unos segundos.

---

## 🛣️ Roadmap

- [x] **Fase 1 — Base:** setup del monorepo, migraciones, PostGIS, healthcheck y conexión a Neon.
- [x] **Fase 2 — Crear reporte:** formulario con mapa + subida de fotos + validación.
- [x] **Fase 3 — Moderación:** login admin + cola de pendientes + aprobar/rechazar/duplicado.
- [x] **Fase 4 — Vista pública:** mapa, lista con filtros, detalle con contador de días.
- [x] **Fase 5 — Solución:** sugerencias de "ya lo arreglaron" + marcar como solucionado.
- [x] **Rediseño visual:** sistema de tokens en `@theme`, modo oscuro, tipografía Archivo (self-host), estados consistentes y mapa integrado a la paleta.
- [ ] **Fase 6 — Producción:** deploy, dominio, política de privacidad, tests básicos.
- [ ] **Fase 7 — Impacto:** estadísticas por barrio y exportar PDF.

---

## 💡 Decisiones de diseño

- **Moderación manual en la v1**: la calidad de los datos importa más que la velocidad. Si el volumen crece, la sugerencia de duplicados por cercanía reduce el trabajo del admin.
- **Texto + pin en el mapa**: el texto da referencias humanas ("frente à casa amarela"); el pin permite mapa, estadísticas y detección de duplicados. Las coordenadas se guardan desde el día uno para no tener que migrar datos después.
- **Sin cuentas para reportar**: reportar tiene que tomar menos de 30 segundos. El spam se controla con CAPTCHA, rate limiting y moderación.
- **El contador de días abierto** es la métrica central: es lo que convierte la app en una herramienta de presión ciudadana.
- **Tokens, no valores sueltos**: todos los colores viven como variables en `@theme` (`client/src/index.css`) con su versión `.dark`; los componentes solo usan utilidades semánticas (`bg-surface`, `text-ink`, `text-danger`…). Cambiar la paleta es editar un archivo, y cada par texto/fondo está verificado contra WCAG AA (≥ 4,5:1) en ambos temas.
- **Modo oscuro con clase + script anti-flash**: `prefers-color-scheme` define el valor inicial, un botón en el header lo fuerza a claro/oscuro y la elección se guarda en `localStorage`; un script inline en `index.html` aplica `.dark` antes del primer pintado para que nunca se vea un destello blanco. Tailwind v4 no tiene `tailwind.config`, así que el variante `dark` se declara con `@custom-variant` sobre la clase.
- **Una sola web font**: Archivo variable (~35 kB, self-host, `font-display: swap`) para títulos, cifras y etiquetas; el texto corrido queda en `system-ui`, que no descarga nada. Los números usan `tabular-nums` para que el contador no baile al actualizarse.

---

## 📄 Licencia

MIT

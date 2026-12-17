# 🕳️ Dourados Sem Buracos

Plataforma cívica donde los vecinos de Dourados (MS) reportan baches, huecos y daños en las calles con foto, ubicación y gravedad. El objetivo es crear un registro público y verificable del estado de las calles, medir cuánto tiempo lleva cada problema sin solución y generar presión ciudadana para que la prefeitura actúe.

> **Estado actual:** MVP funcional en local. Las fases 1 a 5 del roadmap están completas, el rediseño visual está aplicado y el backend tiene suite de tests (63 casos). Falta la puesta en producción (deploy, dominio, página de **Política de Privacidade**) y las mejoras de impacto de la Fase 7.
>
> La interfaz está en **portugués de Brasil (pt-BR)**; el código, los commits y esta documentación pueden estar en inglés o español.
>
> El proyecto se llamaba antes *Ruas de Dourados*. Las carpetas de Cloudinary (`ruas-de-dourados/...`) conservan el nombre viejo a propósito para no partir los assets ya subidos.

---

## ✨ Funcionalidades

### Lado público

- **Mapa interactivo** (Leaflet + OpenStreetMap) centrado en Dourados. Muestra solo reportes aprobados: el color indica gravedad (leve / moderado / grave) y el estado cambia la forma (abiertos: pin sólido y grueso; resueltos: atenuado con borde discontinuo). Los pines se piden por el **viewport actual** (`bbox`) y se refrescan al terminar de mover el mapa, con estados de carga, error, viewport vacío y mapa base caído (con reintento).
- **Lista paginada** con filtros por barrio, gravedad y situación (em aberto / resolvido). Incluye skeletons, estado vacío, error con reintento, contador de resultados y botón "Carregar mais".
- **Contador de problemas en abierto** de toda la ciudad, destacado en la portada. Se obtiene con `GET /api/reports?status=open&limit=1` leyendo `total`.
- **Detalle del reporte** (`/reportes/:id`): fotos, dirección, barrio, descripción, fecha de reporte y de solución, mapa focalizado y el **contador de días abierto** ("Reportado há 147 dias"; si ya se resolvió: "Ficou aberto por N dias").
- **Sugerir solución** ("Acho que já consertaram") en reportes abiertos: comentario y/o una foto opcional. El reporte queda pendiente de revisión por el admin.
- **Crear reporte** (`/reportar`) sin cuenta y pensado para el celular: hasta 3 fotos, dirección con punto de referencia, barrio (selector cargado desde la base), gravedad, descripción opcional, pin tocando el mapa o con "Usar minha localização" y verificación Turnstile.
- **Tema claro/oscuro** con botón en el header, `prefers-color-scheme` como valor inicial, persistencia en `localStorage` (clave `ruas-theme`) y script inline anti-flash en `index.html`.
- **Estado de la API** oculto en el footer (se consulta solo al abrir el desplegable) + `GET /api/health`.

### Moderación (admin)

- **Login** con e-mail y contraseña; sesión persistida en Postgres.
- **Panel `/admin/painel`** con tres pestañas:
  - **Pendentes**: cola de reportes pendientes. Aprobar, rechazar con motivo o marcar como duplicado de otro reporte. Al abrir "Ver detalhes" muestra todas las fotos, contacto, coordenadas y los **reportes aprobados a menos de 50 m** (`ST_DWithin`) con su distancia y un botón para marcar el pendiente como duplicado de ese reporte.
  - **Abertos**: reportes abiertos con "Marcar como solucionado" (cierre manual, sin sugerencia).
  - **Sugestões**: sugerencias pendientes con el contexto del reporte (dirección, barrio, gravedad, estado). "Aceitar e solucionar" acepta la sugerencia y marca el reporte como resuelto en una sola transacción; "Descartar" solo descarta la sugerencia.
- **Logout**.

### Futuro

- Estadísticas y ranking por barrio (abiertos, tiempo promedio de solución).
- Exportar un reporte en PDF para enviarlo a la Ouvidoria / 156.
- Confirmaciones "sigue ahí" de vecinos.
- Detección automática de posibles duplicados por cercanía al crear el reporte.
- Cuentas de usuario opcionales y notificaciones de cambio de estado.
- PWA instalable en el celular.
- Compartir reportes y metadatos SEO/Open Graph por ruta.
- Página de Política de Privacidade.

---

## 🧱 Stack

| Capa | Tecnología |
|---|---|
| Frontend | React 19 + TypeScript + Vite 8 + Tailwind CSS v4 (tokens en `@theme`, sin archivo de config) + React Router v7 |
| Mapas | Leaflet 1.9 + react-leaflet 5 + OpenStreetMap (gratis, sin API key) |
| Backend | Node.js ≥ 22 + Express 4 + TypeScript (ESM, `tsx` en desarrollo) |
| Base de datos | PostgreSQL + PostGIS (Neon o local/Docker) con migraciones SQL versionadas propias |
| Validación | Zod 4 en el backend (body, params y query); mensajes en pt-BR |
| Imágenes | `browser-image-compression` en el cliente + Cloudinary en el servidor (streaming desde memoria) |
| Auth admin | `express-session` + `connect-pg-simple` (sesiones en Postgres), cookie `httpOnly`, contraseñas con argon2id |
| Anti-spam | `express-rate-limit` + Cloudflare Turnstile |
| Seguridad HTTP | `helmet` + `cors` restringido |
| Tests | Vitest + Supertest (repositorios mockeados; no requieren base de datos) |
| Deploy sugerido | Front en Vercel/Netlify, API en Render/Railway, base de datos en Neon |

---

## 🗂️ Estructura del proyecto

```
dourados-sem-buracos/
├── client/                          # React + Vite
│   ├── index.html                   # título, favicon, script anti-flash del tema
│   ├── public/
│   │   ├── favicon.svg
│   │   └── fonts/archivo-latin.woff2, archivo-latin-ext.woff2
│   ├── src/
│   │   ├── components/
│   │   │   ├── admin/               # RejectDialog, DuplicateDialog
│   │   │   ├── feedback/            # EmptyState, ErrorState
│   │   │   ├── public/              # BrowseMap, LazyReportMap, MapOverlays, ReportMap,
│   │   │   │                        # FiltersBar, ReportsListView, ReportCard,
│   │   │   │                        # ReportListSkeleton, Badges, OpenReportsCount,
│   │   │   │                        # SuggestionForm, ViewTabs, mapConfig.ts, mapTheme.css
│   │   │   ├── MapPicker.tsx        # pin tocando el mapa o con geolocalización
│   │   │   ├── PhotoPicker.tsx      # compresión + re-encode (quita EXIF)
│   │   │   ├── TurnstileField.tsx
│   │   │   ├── ThemeToggle.tsx
│   │   │   └── ProtectedRoute.tsx
│   │   ├── hooks/                   # useApiHealth, useNeighborhoods, useOpenReportsCount,
│   │   │                            # useReportsByBounds, useReportsList, useTheme
│   │   ├── pages/                   # PublicReportsPage, ReportCreatePage, ReportDetailPage,
│   │   │                            # AdminLoginPage, AdminQueuePage
│   │   ├── services/                # api.ts, reports.ts, admin.ts, neighborhoods.ts, health.ts
│   │   ├── App.tsx                  # rutas (lazy salvo la portada)
│   │   ├── main.tsx
│   │   └── index.css                # tokens de diseño, fuente, foco, reduce-motion
│   ├── vite.config.ts               # proxy /api → :3000 y host: true (LAN)
│   ├── .env.example
│   └── package.json
├── server/                          # Express + TS
│   ├── src/
│   │   ├── config/env.ts            # carga y validación de variables de entorno
│   │   ├── controllers/             # admin, report, health, resolutionSuggestion
│   │   ├── db/
│   │   │   ├── createPool.ts, pool.ts
│   │   │   ├── migrate.ts
│   │   │   └── migrations/
│   │   │       ├── 001_init.sql
│   │   │       ├── 002_neighborhoods.sql
│   │   │       └── 003_admin_sessions.sql
│   │   ├── errors/AppError.ts
│   │   ├── middlewares/             # errorHandler, requireAuth, rateLimit, session, upload, validate
│   │   ├── repositories/            # admin, health, neighborhood, publicReport, report,
│   │   │                            # resolutionSuggestion
│   │   ├── routes/                  # admin, health, neighborhoods, reports
│   │   ├── schemas/                 # admin.ts, report.ts
│   │   ├── scripts/seedAdmin.ts
│   │   ├── services/                # admin, cloudinary, health, report,
│   │   │                            # resolutionSuggestion, turnstile
│   │   ├── tests/                   # admin, publicReports, report, resolutionSuggestions
│   │   ├── types/session.ts
│   │   ├── app.ts
│   │   └── server.ts
│   ├── vitest.config.ts
│   ├── .env.example
│   └── package.json
├── docs/REVIEW-FRONTEND.md          # auditoría de frontend (instantánea histórica)
├── neon.ts                          # política de branches y servicios de Neon
├── .neon / .env.local               # generados por Neon (ignorados por git)
├── package.json                     # dependencias de @neon/config en la raíz
├── AGENTS.MD
└── README.md
```

Arquitectura del backend en capas: **routes → controllers → services → repositories**. Los controllers solo traducen HTTP; los services orquestan reglas, validaciones de negocio y errores; los repositories concentran el SQL parametrizado.

---

## 🗄️ Modelo de datos

Todo el esquema se aplica con migraciones SQL versionadas (`server/src/db/migrations`). `npm run migrate` es idempotente: registra lo aplicado en `schema_migrations` y no repite archivos.

```sql
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TYPE report_status   AS ENUM ('pending', 'open', 'resolved', 'rejected', 'duplicate');
CREATE TYPE report_severity AS ENUM ('low', 'medium', 'high');

CREATE TABLE reports (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  description      TEXT,
  address_text     TEXT NOT NULL,              -- texto libre con punto de referencia
  neighborhood     TEXT NOT NULL,              -- barrio (validado contra neighborhoods)
  location         GEOGRAPHY(Point, 4326) NOT NULL,
  severity         report_severity NOT NULL,
  status           report_status NOT NULL DEFAULT 'pending',
  duplicate_of     UUID REFERENCES reports(id),
  reporter_name    TEXT,                       -- reservado; la API aún no lo recibe
  reporter_contact TEXT,                       -- reservado; NUNCA se expone en la API pública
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

La migración `002_neighborhoods.sql` agrega la fuente única de barrios para el selector y los filtros:

```sql
CREATE TABLE neighborhoods (
  id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE
);
CREATE INDEX neighborhoods_name_idx ON neighborhoods (name);
```

Barrios precargados (30): Centro, Centro-Sul, Jardim Aclimação, Jardim Alvorada, Jardim América, Jardim Aparecida, Jardim Bonfim, Jardim Copas, Jardim Cruzeiro, Jardim Glória, Jardim Ipê, Jardim Íris, Jardim Mandacaru, Jardim Monte Alegre, Jardim Palmeiras, Jardim Paraíso, Jardim Pérola, Jardim Primavera, Jardim São Paulo, Jardim Serra Morena, Jardim Três Lagoas, Jardim 14 de Julho, Nossa Senhora Aparecida, Santa Terezinha, Vila Braun, Vila Caiçara, Vila Dourados, Vila Ipiranga, Vila Mineira, Vila Santo Antônio.

La migración `003_admin_sessions.sql` crea la tabla `session` que usa `connect-pg-simple` (con índice por `expire`). No se deja que la librería cree la tabla sola: el esquema solo cambia por migraciones.

Notas del modelo:

- `location` es `GEOGRAPHY(Point, 4326)`: `ST_DWithin` y `ST_Distance` miden metros sobre el esferoide WGS84. La latitud/longitud se leen con `ST_Y`/`ST_X`.
- `reporter_name` y `reporter_contact` existen en la tabla como reserva, pero **el formulario y el alta de reportes todavía no los piden ni los aceptan** (quedan `NULL`; el admin los ve como "não informado" / "anônimo").
- `report_photos.kind` está preparado para distinguir fotos de reporte y de solución; hoy el alta de sugerencias guarda la URL en `resolution_suggestions.photo_url`.

### Ciclo de vida de un reporte

```
pending ──aprobar──▶ open ──marcar solucionado──▶ resolved
   │                  ▲
   ├──rechazar──▶ rejected
   └──duplicado──▶ duplicate (apunta a otro reporte con duplicate_of)
```

- Todo reporte nuevo entra como `pending` y **no aparece en ningún endpoint público** hasta ser aprobado.
- Aprobar/rechazar/marcar duplicado solo aplica a reportes `pending`; resolver solo aplica a reportes `open`. Cualquier otra transición responde `409 INVALID_STATUS_TRANSITION`.
- El paso a `open` fija `approved_at = now()`; el paso a `resolved` fija `resolved_at = now()` una única vez (el update está guardado por `status = 'open'`).
- Los **días abierto** se calculan en la consulta como `FLOOR(EXTRACT(EPOCH FROM (COALESCE(resolved_at, now()) - approved_at)) / 86400)::int`: crecen solos para los abiertos y quedan congelados para los resueltos.

### Estados de sugerencias

`pending` → `accepted` (al aceptar, en la misma transacción el reporte pasa a `resolved`) o `dismissed`. Una sugerencia ya procesada responde `409 SUGGESTION_ALREADY_HANDLED`.

---

## 🔌 API

Base local: `http://localhost:3000`. En desarrollo el frontend llama a `/api` en el mismo origen (`http://localhost:5173`) y Vite proxea al backend.

- Formato: JSON salvo los `POST` de creación (multipart).
- Errores: formato uniforme `{ "error": { "code": "STRING_CODE", "message": "mensaje en pt-BR" } }`.
- Validación con Zod: el primer problema devuelve `400` con `code: "VALIDATION_ERROR"` y el mensaje en pt-BR.
- Ruta inexistente: `404 { "error": { "code": "NOT_FOUND", "message": "Recurso não encontrado." } }`.
- Error inesperado: `500 INTERNAL_ERROR` sin filtrar detalles internos.

### Pública

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/health` | Comprueba API + PostGIS. `200 { status: "ok", postgis }` o `503 DB_UNAVAILABLE`. |
| `GET` | `/api/reports` | Lista paginada de reportes `open` y `resolved`. |
| `GET` | `/api/reports/:id` | Detalle público. `404` si no existe o no es público. |
| `POST` | `/api/reports` | Crea un reporte (`multipart/form-data`). Queda `pending`. Requiere Turnstile. |
| `POST` | `/api/reports/:id/resolution-suggestions` | Sugerencia "acho que já consertaram" (`multipart/form-data`). |
| `GET` | `/api/neighborhoods` | `{ neighborhoods: string[] }` ordenado alfabéticamente. |

#### `GET /api/reports`

Solo devuelve filas con `status IN ('open', 'resolved')`; el filtro está en SQL y además el service descarta cualquier otra cosa (defensa en profundidad).

| Query | Valores | Default |
|---|---|---|
| `neighborhood` | Nombre exacto de barrio (máx. 100) | sin filtro |
| `severity` | `low` \| `medium` \| `high` | sin filtro |
| `status` | `open` \| `resolved` | sin filtro |
| `bbox` | `"west,south,east,north"` (formato de `toBBoxString()` de Leaflet); se valida rango y orden | sin filtro |
| `page` | entero ≥ 1 | `1` |
| `limit` | entero 1–100 | `20` |

Orden: `created_at DESC`. El filtro `bbox` usa `ST_Intersects(location, ST_MakeEnvelope(...)::geography)` (apoyado en el índice GiST).

Respuesta:

```json
{
  "reports": [
    {
      "id": "uuid",
      "address_text": "Rua Andrés, frente à casa amarela nº 2",
      "neighborhood": "Centro",
      "severity": "high",
      "status": "open",
      "description": "Buraco fundo, risco para motos.",
      "reporter_name": null,
      "created_at": "2026-01-10T12:00:00.000Z",
      "approved_at": "2026-01-11T09:00:00.000Z",
      "resolved_at": null,
      "lat": -22.2211,
      "lng": -54.8056,
      "photos": [{ "url": "https://res.cloudinary.com/..." }],
      "days_open": 147
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 20,
  "pages": 1
}
```

`pages` es `max(1, ceil(total / limit))`. El DTO público **nunca** incluye `reporter_contact`, `rejection_reason` ni `duplicate_of`. En la práctica `reporter_name` también es `null`.

#### `GET /api/reports/:id`

`:id` debe ser UUID válido (`400` si no). Responde `{ "report": { ... } }` con la misma forma pública. Devuelve el mismo `404 REPORT_NOT_FOUND` para "no existe" y para reportes `pending`, `rejected` o `duplicate`, así el endpoint no revela que existen.

#### `POST /api/reports`

`multipart/form-data`, límite 3 fotos de hasta 5 MB cada una.

| Campo | Tipo | Reglas |
|---|---|---|
| `photos` | archivos (1–3) | JPEG, PNG o WebP; ≤ 5 MB cada una; se verifica la firma real del archivo (magic bytes), no solo el MIME declarado |
| `address_text` | texto | obligatorio, 3–300 caracteres (se recorta) |
| `neighborhood` | texto | obligatorio, debe existir en la tabla `neighborhoods` (`400 NEIGHBORHOOD_NOT_FOUND`) |
| `severity` | texto | `low` \| `medium` \| `high` |
| `lat` / `lng` | número | `lat` −90..90, `lng` −180..180 |
| `description` | texto | opcional, ≤ 1000 caracteres (vacío se guarda como `NULL`) |
| `turnstile_token` | texto | obligatorio; se verifica contra Cloudflare Turnstile |

Pipeline: rate limit (10/hora/IP) → multer (memoria) → Zod → validación de fotos → Turnstile → barrio existe → firma real de cada imagen → subida a Cloudinary → inserción transaccional en `reports` + `report_photos` con `status = 'pending'`. Si falla la inserción, las fotos ya subidas se borran (best effort).

Respuesta `201`: `{ "id": "uuid" }`.

Códigos de error habituales: `PHOTOS_REQUIRED`, `PHOTO_LIMIT_EXCEEDED`, `INVALID_PHOTO_TYPE`, `NEIGHBORHOOD_NOT_FOUND`, `TURNSTILE_INVALID` (400), `TURNSTILE_NOT_CONFIGURED` / `TURNSTILE_UNAVAILABLE` / `CLOUDINARY_NOT_CONFIGURED` (503), `UPLOAD_FAILED` (502), `RATE_LIMITED` (429).

```bash
# PowerShell usa curl.exe; en bash/macOS, curl
curl.exe -X POST http://localhost:3000/api/reports \
  -F "address_text=Rua Andrés, frente à casa amarela nº 2" \
  -F "neighborhood=Centro" \
  -F "severity=high" \
  -F "lat=-22.2211" \
  -F "lng=-54.8056" \
  -F "description=Buraco fundo, risco para motos." \
  -F "turnstile_token=<token del widget o secret de prueba de Cloudflare>" \
  -F "photos=@foto.jpg"
```

#### `POST /api/reports/:id/resolution-suggestions`

`multipart/form-data`. Campos: `comment` (opcional, ≤ 500 caracteres) y `photo` (opcional, una sola imagen con las mismas reglas de tipo/tamaño). Se exige al menos uno de los dos (`400 SUGGESTION_EMPTY`). No lleva Turnstile; sí rate limit (20/hora/IP).

Solo acepta reportes públicos en estado `open`:

- UUID inválido → `400`.
- Reporte inexistente, `pending`, `rejected` o `duplicate` → `404 REPORT_NOT_FOUND` (no confirma que exista).
- Reporte `resolved` → `409 REPORT_ALREADY_RESOLVED`.

Respuesta `201`: `{ "id": "uuid" }` (la sugerencia queda `pending`).

#### `GET /api/neighborhoods`

```json
{ "neighborhoods": ["Centro", "Centro-Sul", "Jardim Aclimação", "..."] }
```

### Admin

Todas las rutas de admin salvo `login` y `logout` pasan por `requireAuth` antes de validar el resto: sin sesión válida responden `401 { "error": { "code": "UNAUTHORIZED", "message": "Faça login para acessar o painel de moderação." } }` y no revelan nada del payload.

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/api/admin/login` | `{ email, password }` → `{ admin: { id, email } }` + cookie de sesión. |
| `POST` | `/api/admin/logout` | Destruye la sesión y limpia la cookie. `200 { ok: true }` (idempotente). |
| `GET` | `/api/admin/me` | `{ admin: { id, email } }` de la sesión vigente. |
| `GET` | `/api/admin/reports?status=…` | Lista por estado (`pending` por defecto; `open`, `resolved`, `rejected`, `duplicate`). |
| `GET` | `/api/admin/reports/:id` | Detalle completo (incluye `reporter_contact`). |
| `GET` | `/api/admin/reports/:id/nearby` | Reportes aprobados a ≤ 50 m, con `distance_meters`. |
| `PATCH` | `/api/admin/reports/:id/approve` | `pending → open` (fija `approved_at`). |
| `PATCH` | `/api/admin/reports/:id/reject` | `{ reason }` (3–500) → `pending → rejected`. |
| `PATCH` | `/api/admin/reports/:id/duplicate` | `{ duplicate_of: uuid }` → `pending → duplicate`. |
| `PATCH` | `/api/admin/reports/:id/resolve` | `open → resolved` (fija `resolved_at`). |
| `GET` | `/api/admin/resolution-suggestions?status=…` | `pending` por defecto; `accepted` o `dismissed` opcionales. |
| `PATCH` | `/api/admin/resolution-suggestions/:id/accept` | Acepta y resuelve el reporte en una transacción. |
| `PATCH` | `/api/admin/resolution-suggestions/:id/dismiss` | Descarta la sugerencia sin tocar el reporte. |

Detalles:

- **Login**: rate limit 5 intentos / 15 min / IP. El e-mail se recorta y se compara en minúsculas; el formato se valida con Zod, la contraseña solo por presencia (la política de longitud se aplica al crear el admin con `seed:admin`). Si el e-mail no existe igual se verifica un hash argon2 dummy para que el tiempo de respuesta no delate cuentas. Respuesta `401 INVALID_CREDENTIALS` con el mismo mensaje para e-mail desconocido y contraseña incorrecta. Al iniciar sesión se regenera el id de sesión (anti session fixation).
- **Lista de admin**: `{ reports: [...] }` ordenados por `created_at ASC`. Cada fila trae `id, address_text, neighborhood, severity, status, description, reporter_name, created_at, approved_at, resolved_at, rejection_reason, duplicate_of, lat, lng, photos[{ url, kind }]`. **No** incluye `reporter_contact`.
- **Detalle de admin**: `{ report: { ... } }`, igual a la fila de lista más `reporter_contact`. Es el único endpoint que lo devuelve. `404 REPORT_NOT_FOUND` si no existe; `400` si el UUID es inválido.
- **Nearby**: `{ reports: [...] }` con los mismos campos que la lista (también sin `reporter_contact`) más `distance_meters`. Incluye solo reportes con `approved_at IS NOT NULL`, excluye el propio reporte, ordena por distancia ascendente y limita a 20 resultados. Radio fijo: **50 metros** (`ST_DWithin` sobre `geography`).
- **Aprobar / rechazar / duplicar**: solo desde `pending`; si el reporte no existe → `404 REPORT_NOT_FOUND`; si ya no está pendiente → `409 INVALID_STATUS_TRANSITION`. `duplicate_of` no puede ser el mismo id (`400 DUPLICATE_SELF`) y el reporte destino debe existir (`400 DUPLICATE_TARGET_NOT_FOUND`). La actualización es un único `UPDATE ... WHERE status = 'pending'`, atómico ante doble clic.
- **Resolver**: solo desde `open`; `404` si no existe, `409 INVALID_STATUS_TRANSITION` si no está abierto. El `resolved_at` se fija una sola vez.
- **Sugerencias (admin)**: cada fila trae `id, report_id, comment, photo_url, status, created_at` más el contexto del reporte (`address_text, neighborhood, severity, report_status`), ordenadas por `created_at ASC`. Aceptar: si la sugerencia no existe → `404 SUGGESTION_NOT_FOUND`; si ya fue procesada → `409 SUGGESTION_ALREADY_HANDLED`; si el reporte ya no está `open` → `409 INVALID_STATUS_TRANSITION`. Descartar: mismos `404`/`409` salvo el chequeo de estado del reporte. Las operaciones exitosas responden `200 { ok: true }`.

```bash
# Login y guardar la cookie
curl.exe -c cookies.txt -X POST http://localhost:3000/api/admin/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"admin@exemplo.com\",\"password\":\"sua-senha\"}"

# Ver la cola de pendientes
curl.exe -b cookies.txt "http://localhost:3000/api/admin/reports?status=pending"

# Aprobar un reporte
curl.exe -b cookies.txt -X PATCH "http://localhost:3000/api/admin/reports/<uuid>/approve"
```

---

## 🔒 Seguridad y privacidad (LGPD)

- **`helmet`** en todas las respuestas y **CORS** restringido a los orígenes de `CLIENT_URL` (acepta lista separada por comas) con `credentials: true`.
- **Sesión de admin** en cookie `connect.sid` con `httpOnly`, `sameSite=lax`, `path=/`, `secure` solo cuando `NODE_ENV=production` (en local se corre por HTTP), duración 7 días con `rolling: true` y `saveUninitialized: false` (los visitantes anónimos no reciben cookie). Sesiones guardadas en Postgres (`connect-pg-simple`): sobreviven reinicios del servidor y se pueden revocar borrando la fila. En `NODE_ENV=test` se usa el store en memoria.
- **Contraseñas** con argon2id; `npm run seed:admin` exige mínimo 8 caracteres y hace upsert (re-ejecutarlo rota la contraseña de ese e-mail).
- **Rate limiting**: creación de reportes 10/hora/IP, sugerencias 20/hora/IP, login 5 intentos/15 min/IP. Respuesta `429 RATE_LIMITED`, cabeceras estándar draft-8.
- **Cloudflare Turnstile** obligatorio solo en la creación de reportes. El servidor falla cerrado: si falta `TURNSTILE_SECRET_KEY` responde `503 TURNSTILE_NOT_CONFIGURED`. Para desarrollo existe un secret de prueba de Cloudflare que siempre pasa (`1x0000000000000000000000000000000AA`).
- **Validación Zod** en todo input (body, params y query) con mensajes en pt-BR; el middleware reemplaza el request por el dato parseado. **Todas las queries son parametrizadas** (`$1`, `$2`…); no hay SQL concatenado con input.
- **Fotos**: máximo 3 por reporte, máximo 5 MB cada una, solo JPEG/PNG/WebP. Además del MIME declarado se verifica la **firma real** del archivo (`FFD8FF` JPEG, `89504E47` PNG, `RIFF…WEBP`). Multer usa memoria (nada se escribe a disco).
- **Metadatos EXIF**: el cliente comprime y re-encoda cada foto en un canvas (`browser-image-compression`: máx. 1,5 MB, 1920 px, calidad 0.8, web worker), lo que descarta EXIF (GPS, dispositivo) antes de subir. Cloudinary además elimina metadatos restantes por defecto.
- **Privacidad en la API pública**: el DTO público y la lista de admin nunca incluyen `reporter_contact`; el detalle de admin es el único lugar que lo expone. `rejection_reason` y `duplicate_of` tampoco salen en público. Los reportes no públicos responden el mismo `404` que uno inexistente.
- **Sin cuentas para reportar** y sin pedir nombre ni contacto: hoy la API ni siquiera recolecta datos personales del denunciante.
- **Pendiente para producción**: página de Política de Privacidade; moderar/evitar fotos con caras o placas identificables (manual por ahora).
- **Repositorio**: sin secretos en el código; todo va en `.env` / `.env.local` (ignorados por git) y los `.env.example` se mantienen al día.

---

## 🚀 Cómo correrlo localmente

Requisitos: **Node.js 22 o superior** y una base **PostgreSQL con PostGIS** (Neon o local/Docker). El backend usa `--env-file` de Node (sin `dotenv`) y aplica las migraciones con `npm run migrate`.

> ⚠️ Los scripts del backend pasan siempre dos archivos: `server/.env` y `../.env.local`. Node **falla si alguno no existe** (`not found`). Con Neon, `.env.local` lo genera el CLI; si usás PostgreSQL local/Docker, creá un `.env.local` vacío en la raíz. Ambos están ignorados por git.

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
- `neon.ts` con la política de branches (las branches nuevas no-default expiran a los 7 días; `auth: false`) y servicios.
- `package.json` + `node_modules` en la raíz para `@neon/config`.

Para migrar se usa `DATABASE_URL_UNPOOLED` (conexión directa, sin PgBouncer); para la API se usa `DATABASE_URL` (pooled). `.env.local` está en `.gitignore`: no lo subas.

> `neon deploy` se puede repetir cuando cambien las variables o la política de `neon.ts`. Si cambias de branch, el CLI actualiza `.env.local`.

### Opción B — Docker o PostgreSQL local

Con Docker:

```bash
docker run --name ruas-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=ruas -p 5432:5432 -d postgis/postgis
```

O instalá PostgreSQL + PostGIS y creá una base (`ruas`). Ajustá `DATABASE_URL` en `server/.env` y creá un `../.env.local` vacío en la raíz para que los scripts de Node encuentren ambos archivos. En este caso no hace falta ninguna otra variable en `.env.local`.

### Backend

```bash
cd server
Copy-Item .env.example .env   # PowerShell (en bash: cp .env.example .env)
# Editá .env: generá SESSION_SECRET (ver abajo) y, si querés subir fotos, cargá Cloudinary/Turnstile.
npm install
npm run migrate
npm run seed:admin            # crea o actualiza el admin: pide e-mail y contraseña por consola
npm run dev
```

La API queda en `http://localhost:3000`. El login de moderación está en `http://localhost:5173/admin` y el panel en `http://localhost:5173/admin/painel`. `npm run seed:admin` guarda la contraseña con argon2 (mínimo 8 caracteres), acepta `ADMIN_EMAIL` / `ADMIN_PASSWORD` por entorno o pregunta por consola, y se puede volver a ejecutar para rotar la contraseña de ese e-mail.

Scripts del backend (`server/package.json`):

| Script | Qué hace |
|---|---|
| `npm run dev` | `node --import tsx --watch src/server.ts` con los dos `--env-file` |
| `npm start` | Ejecuta `dist/server.js` (requiere `npm run build` antes) |
| `npm run build` | Compila TypeScript a `dist/` |
| `npm run migrate` | Aplica migraciones pendientes (`src/db/migrate.ts`) |
| `npm run seed:admin` | Crea/rota el admin con argon2 |
| `npm test` | `vitest run` (no necesita base de datos) |

### Frontend

```bash
cd client
Copy-Item .env.example .env   # PowerShell (en bash: cp .env.example .env)
npm install
npm run dev
```

Vite levanta en `http://localhost:5173` y escucha en la interfaz de red (`--host`), así podés abrirlo desde un celular en la misma LAN. En desarrollo `VITE_API_URL` va vacío: el proxy de Vite manda `/api` al backend.

Para probar desde el celular: `CLIENT_URL` en `server/.env` acepta una lista separada por comas (p. ej. `http://localhost:5173,http://192.168.1.10:5173`) y en el celular entrás por `http://<IP-LAN>:5173`.

Scripts del frontend: `npm run dev`, `npm run build` (`tsc -b && vite build`), `npm run preview`.

### Verificar

Con la API en marcha (en PowerShell usá `curl.exe` si querés el curl real; `curl` es un alias de `Invoke-WebRequest`):

```bash
curl.exe http://localhost:3000/api/health
```

Si PostGIS responde: `{ "status": "ok", "postgis": "3.x ..." }`. Si la base no está disponible: `503` con `{ "error": { "code": "DB_UNAVAILABLE", "message": "Não foi possível conectar ao banco de dados." } }`.

Otros chequeos útiles:

```bash
# Barrios cargados
curl.exe http://localhost:3000/api/neighborhoods

# Listado público vacío al principio
curl.exe "http://localhost:3000/api/reports"

# A través del proxy de Vite (debe responder lo mismo que la API)
curl.exe http://localhost:5173/api/health

# Tests del backend
cd server
npm test
```

`npm run migrate` aplica los SQL de `server/src/db/migrations` en orden alfabético; lo ya aplicado no se repite (se registra en `schema_migrations`). Con Neon, las migraciones usan la conexión directa (sin pooler).

### Variables de entorno

**Backend (`server/.env` / `.env.local` en la raíz):**

| Variable | Obligatoria | Uso |
|---|---|---|
| `DATABASE_URL` | Sí | Conexión de la API (con Neon, pooled). |
| `DATABASE_URL_UNPOOLED` | No | Conexión directa para migraciones; si falta, se usa `DATABASE_URL`. |
| `PORT` | Sí | Puerto TCP de la API (ej. `3000`). |
| `CLIENT_URL` | Sí | Origen(es) permitidos para CORS, separados por coma y sin barra final. |
| `SESSION_SECRET` | Sí | Firma la cookie de sesión del admin. Generar con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | No | Subida de fotos. Sin ellas, el alta de reportes/sugerencias con foto responde `503 CLOUDINARY_NOT_CONFIGURED`. |
| `TURNSTILE_SECRET_KEY` | No | Verificación Turnstile en `POST /api/reports`. Sin ella responde `503 TURNSTILE_NOT_CONFIGURED`. |
| `NODE_ENV` | No | `production` activa `secure` en la cookie y el modo producción; `test` usa store de sesión en memoria y desactiva rate limits. |

**Frontend (`client/.env`):**

| Variable | Uso |
|---|---|
| `VITE_API_URL` | Vacío en desarrollo (proxy de Vite). En producción, URL absoluta del API, p. ej. `https://api.ejemplo.com`. |
| `VITE_TURNSTILE_SITE_KEY` | Site key de Cloudflare Turnstile (hay una pública de prueba que siempre pasa; si falta, el widget no se muestra y el backend rechazará el envío). |
| `VITE_MAP_CENTER_LAT` | Centro inicial del mapa. Default `-22.2211`. |
| `VITE_MAP_CENTER_LNG` | Centro inicial del mapa. Default `-54.8056`. |

Precedencia: `server/.env` se carga primero y `../.env.local` después; si una variable está en ambos, gana `.env.local`. Node no sobreescribe variables que ya existan en el entorno del proceso.

`server/.env.example` y `client/.env.example` están actualizados con comentarios; no subas `.env` ni `.env.local`.

### Problemas comunes

- **`Missing required environment variable: DATABASE_URL`**: creá `server/.env` desde `.env.example` y, si usás Neon, ejecutá `neon deploy` para generar `.env.local`.
- **`.env.local: not found` (exit 9)**: los scripts siempre pasan `--env-file=../.env.local`; creá un `.env.local` vacío en la raíz si no usás Neon.
- **`Missing required environment variable: SESSION_SECRET`**: generá un valor con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` y pegalo en `SESSION_SECRET=` de `server/.env`.
- **Warning de SSL de `pg` sobre `sslmode=require`**: es informativo; `pg` lo trata como `verify-full` y la conexión funciona.
- **CORS**: abrí `http://localhost:5173`, no `http://127.0.0.1:5173`, porque `CLIENT_URL` está configurado con `localhost` (o agregá el origen con `127.0.0.1` a la lista).
- **El panel de admin entra y te devuelve al login**: la cookie de sesión es `SameSite=Lax` y el navegador no la envía si la página y el API están en hosts distintos (p. ej. página en `localhost:5173` y `VITE_API_URL` con la IP LAN). En desarrollo dejá `VITE_API_URL=` vacío: el proxy de Vite hace que todo sea mismo-origen. Verificá con `curl.exe http://localhost:5173/api/health`.
- **`503 CLOUDINARY_NOT_CONFIGURED` / `503 TURNSTILE_NOT_CONFIGURED`**: faltan credenciales en `server/.env`; ver la tabla de variables.
- **`429 RATE_LIMITED`**: límite de intentos alcanzado (crear reporte 10/h, sugerencia 20/h, login 5/15 min). Esperá la ventana o reiniciá la API en desarrollo.
- **Primera consulta lenta en Neon**: en el plan Free el compute escala a cero; la primera conexión puede tardar unos segundos.

---

## 🧪 Tests

```bash
cd server
npm test
```

Vitest + Supertest, 4 archivos y 63 casos. No necesitan base de datos: los repositorios, Cloudinary y Turnstile se mockean; las sesiones usan memoria y los rate limits se desactivan en `NODE_ENV=test`. `vitest.config.ts` define valores de entorno seguros para que la suite corra sin `.env`.

| Archivo | Qué cubre |
|---|---|
| `src/tests/report.test.ts` | Validación de `POST /api/reports`: campos faltantes con envelope de error, gravedad inválida, coordenadas fuera de rango, falta de token Turnstile, reporte sin fotos, archivo que no es imagen. |
| `src/tests/publicReports.test.ts` | Validación de query (`bbox` mal formado/invertido, gravedad, estado fuera de los públicos, paginación); forma pública con `days_open` y metadatos; descarte de filas que no sean `open`/`resolved`; que nunca se filtren datos personales ni de moderación; detalle `404` para inexistente o no público; id inválido. |
| `src/tests/admin.test.ts` | Todas las rutas de admin responden `401 UNAUTHORIZED` sin sesión y no se emite cookie a anónimos; validación y `401` uniforme en login; cookie `HttpOnly`; e-mail case-insensitive; ciclo de sesión (`/me`, logout, admin borrado); lista sin `reporter_contact`; detalle con contacto; `nearby` a 50 m y sin contacto; transiciones de moderación y sus `409`/`404`/`400`. |
| `src/tests/resolutionSuggestions.test.ts` | `404` para reportes no públicos y `409` para resueltos; validación (sin comentario ni foto, comentario largo, id inválido, archivo no imagen); alta solo-comentario y con foto (incluida limpieza de la foto si falla el insert); auth de rutas admin; listado con contexto; aceptar resuelve el reporte en la misma transacción; descartar; `resolve` manual; `404`/`409`. |

Pendiente para producción: tests de integración contra una base real (PostGIS) y tests de UI del frontend.

---

## 🎨 Frontend y sistema de diseño

### Rutas

| Ruta | Pantalla |
|---|---|
| `/` | Portada pública: mapa o lista (pestañas), filtros, contador de abiertos y enlace a moderación. |
| `/reportar` | Formulario de nuevo reporte. |
| `/reportes/:id` | Detalle público + sugerencia de solución + mapa focalizado. |
| `/admin` | Login de administración (si ya hay sesión, redirige a `/admin/painel`). |
| `/admin/painel` | Panel de moderación, protegido por `ProtectedRoute` (consulta `/api/admin/me`). |

Todas las rutas salvo la portada se cargan con `React.lazy`; el mapa de Leaflet también se carga en diferido (`LazyReportMap`), así la primera pintura en una conexión lenta es liviana.

### Comportamiento y estados

- El mapa pide reportes al montar y en cada `moveend` (`bbox` del viewport actual, `limit=100`), con `AbortController` para cancelar pedidos viejos. Mientras recarga, los pines anteriores siguen visibles ("Atualizando…").
- Si fallan 3 tiles o más se muestra un aviso de mapa caído con "Tentar de novo" (remonta la capa de tiles) y acceso a la lista.
- La lista carga de a 20 (default de la API), pagina con "Carregar mais" y conserva las tarjetas si falla una página adicional.
- La portada mantiene ambos paneles montados (oculta el inactivo) para no recargar el mapa ni perder la lista al cambiar de pestaña.
- Los filtros (barrio, gravedad, situación) se comparten entre mapa y lista; si el endpoint de barrios falla, el selector muestra el error con reintento sin bloquear el resto.
- Estados de carga/error/vacío diseñados en cada pantalla (skeletons, `ErrorState` con reintento, `EmptyState` con próximo paso). Los mensajes de error de la API llegan en pt-BR.
- El header/footer usan `<header>`, `<main>`, roles `status`/`alert`, `aria-current` en pestañas y etiquetas accesibles.

### Sistema de diseño

- **Tokens, no valores sueltos**: colores en `client/src/index.css` dentro de `@theme` con su versión `.dark` (paleta "Cerrado": papel cálido, tinta, marca naranja). Los componentes usan utilidades semánticas (`bg-surface`, `text-ink`, `text-danger`, `bg-brand`, `bg-solved`, `bg-sev-*-bg`…). Cada par texto/fondo está verificado contra WCAG AA (≥ 4,5:1) en ambos temas; los bordes de controles cumplen ≥ 3:1.
- **Modo oscuro por clase** (`.dark` en `<html>`): `@custom-variant dark` de Tailwind v4 (no hay `tailwind.config`); `prefers-color-scheme` define el valor inicial, el botón del header lo fuerza y se guarda en `localStorage`; el script inline de `index.html` lo aplica antes del primer pintado para evitar el flash blanco.
- **Tipografía**: Archivo variable (~35 kB, self-host en `public/fonts`, `font-display: swap`) para títulos, cifras y etiquetas; el texto corrido usa `system-ui`. Cifras con `tabular-nums` para que el contador no baile al actualizarse.
- **Mapa integrado**: filtro sepia/desaturado en los tiles (más oscuro en modo dark), colores de marcador por gravedad (`#166534` / `#b45309` / `#b91c1c`) con anillo de tinta que cambia a papel en oscuro, y estado por opacidad/grosor/línea discontinua (nunca solo por color).
- **Accesibilidad**: objetivos táctiles de al menos 44 px (`min-h-11`/`min-h-12`), inputs de 16 px para evitar zoom en iOS, anillo de foco visible de 3 px (`:focus-visible`, dentro del mapa porque el wrapper recorta), insignias con icono + texto, soporte de `prefers-reduced-motion`.
- **Mobile-first**: la creación de reportes está pensada para la calle (fotos comprimidas antes de subir, selector de barrio, pin táctil o geolocalización, mensajes cortos).

---

## 🛣️ Roadmap

- [x] **Fase 1 — Base:** monorepo, migraciones versionadas, PostGIS, healthcheck y conexión a Neon.
- [x] **Fase 2 — Crear reporte:** formulario con mapa + subida y compresión de fotos + validación + Turnstile.
- [x] **Fase 3 — Moderación:** login admin con sesión en Postgres, cola de pendientes, aprobar/rechazar/duplicado y detección de cercanos a 50 m.
- [x] **Fase 4 — Vista pública:** mapa por viewport, lista con filtros y paginación, detalle con contador de días.
- [x] **Fase 5 — Solución:** sugerencias de "ya lo arreglaron" con foto opcional, cola de sugerencias y cierre manual.
- [x] **Rediseño visual:** tokens en `@theme`, modo oscuro, tipografía Archivo self-host, estados consistentes y mapa integrado a la paleta.
- [x] **Tests básicos del backend:** 63 casos con Vitest (validación de creación, visibilidad pública, auth de admin, sugerencias).
- [ ] **Fase 6 — Producción:** deploy, dominio, página de **Política de Privacidade**, metadatos/SEO por ruta, `robots.txt`, tests de integración y de UI.
- [ ] **Fase 7 — Impacto:** estadísticas por barrio y exportar reporte en PDF.
- [ ] **Mejoras futuras:** confirmaciones "sigue ahí", detección automática de duplicados, cuentas/notificaciones, PWA, compartir reportes, difuminar caras/placas.

---

## 💡 Decisiones de diseño

- **`GEOGRAPHY(Point, 4326)` y no `GEOMETRY`**: las distancias (`ST_DWithin` de 50 m, filtros por radio futuros) se miden en metros reales sobre el esferoide WGS84, que es el mismo sistema que usan el GPS del navegador y Leaflet. Con `GEOMETRY` en grados habría que proyectar o convertir a mano.
- **Texto + pin en el mapa**: el texto da referencias humanas ("frente à casa amarela"); el pin permite mapa, estadísticas y detección de duplicados. Las coordenadas se guardan desde el día uno para no tener que migrar datos después.
- **Moderación manual en la v1**: todo entra `pending` y la calidad de los datos importa más que la velocidad. Si el volumen crece, la consulta de cercanía ya está lista para reducir trabajo.
- **Sin cuentas para reportar**: reportar debe tomar menos de 30 segundos. El spam se controla con Turnstile, rate limiting y moderación.
- **El contador de días abierto** es la métrica central: se calcula en SQL con `COALESCE(resolved_at, now()) - approved_at` y es lo que convierte la app en herramienta de presión ciudadana.
- **"Solo open/resolved son públicos"** se garantiza dos veces: el `WHERE` de la consulta pública y un filtro en el service. Los `404` de reportes no públicos son indistinguibles de los de un id inexistente.
- **Sesión en cookie `httpOnly` y en Postgres**: nada de JWT en `localStorage` (robable por XSS); `httpOnly` + `SameSite=Lax` + sesión server-side en Postgres permite revocar sesiones y sobrevive reinicios. `secure` se activa solo en producción porque en local se corre por HTTP.
- **Mismo origen en desarrollo vía proxy de Vite**: evita problemas de CORS y de cookies `SameSite` al probar desde `localhost`, la IP LAN o un celular.
- **Aceptar sugerencia = resolver reporte en una transacción**: no puede quedar una sugerencia aceptada con el reporte sin resolver (ni al revés) si falla una de las dos escrituras.
- **Fotos en memoria + Cloudinary + re-encode en cliente**: el servidor no escribe archivos de usuarios al disco; el re-encode en canvas quita EXIF (GPS y datos del dispositivo) antes de que la foto salga del celular, y la compresión ayuda a quien reporta con datos móviles.
- **Carpetas de Cloudinary con el nombre histórico (`ruas-de-dourados/reports` y `ruas-de-dourados/suggestions`)**: mantenerlas evita mezclar o romper enlaces de assets ya subidos; el nombre de marca vive en la interfaz y la documentación.
- **Tokens, no valores sueltos**: toda la paleta vive en `@theme` con su versión `.dark`; cambiar el tema es editar un archivo.
- **Una sola web font self-host**: Archivo variable (~35 kB) para títulos, cifras y etiquetas; el cuerpo queda en `system-ui` para no descargar más fuentes.

---

## 📄 Licencia

MIT

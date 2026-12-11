# wuwa-api

API REST para la app Android **Wuthering Waves Companion**. Sirve resonadores, armas, ecos, atributos y sonatas, y ofrece registro, inicio de sesión con JWT y favoritos por usuario.

Hecha con Node.js 18+ y Express. Los datos del juego están en archivos JSON dentro de `data/`. Los usuarios y sus favoritos se guardan en `storage/users.json`.

## Puesta en marcha

```bash
npm install
npm start          # http://localhost:3000/api
npm test           # pruebas de todos los endpoints
```

Variables de entorno opcionales (ver `.env.example`): `PORT`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `STORAGE_FILE`.

Desde el emulador de Android, el PC se ve como `10.0.2.2`, así que la `BASE_URL` de la app es `http://10.0.2.2:3000/api/`. Desde un móvil físico en la misma red Wi-Fi, usa la IP local del PC.

## Formato de respuestas

- Listas: `{ "count": 2, "results": [ ... ] }`
- Detalle: el objeto directamente.
- Errores: `{ "error": { "code": "NOT_FOUND", "message": "Resonador no encontrado" } }`

Cada elemento tiene un `id` estable generado a partir del nombre (`jiyan`, `nightmare-crownless`...). Los filtros no distinguen mayúsculas. `search` busca dentro del nombre.

## Endpoints

### Sistema

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/health` | Estado del servidor: `{ "status": "ok", "version": "1.0.0" }` |

### Catálogo (público)

| Método | Ruta | Parámetros de query |
| --- | --- | --- |
| GET | `/api/resonators` | `search`, `attribute`, `weapon`, `rarity` |
| GET | `/api/resonators/{id}` | |
| GET | `/api/weapons` | `search`, `type`, `rarity` |
| GET | `/api/weapons/{id}` | |
| GET | `/api/echoes` | `search`, `rarity` |
| GET | `/api/echoes/{id}` | |
| GET | `/api/attributes` | `search` |
| GET | `/api/attributes/{id}` | |
| GET | `/api/sonatas` | `search`, `rarity` |
| GET | `/api/sonatas/{id}` | |

Resonador:

```json
{
  "id": "jiyan", "name": "Jiyan", "attribute": "Aero", "weapon": "Broadblade",
  "rarity": 5, "class": "Mutant", "birthday": "Unknown",
  "quote": "...", "description": "...", "imageUrl": "https://...",
  "skills": [{ "name": "...", "type": "Basic Attack", "description": "..." }],
  "version": "1.0"
}
```

Arma:

```json
{
  "id": "variation", "name": "Variation", "type": "Pistols", "rarity": 5,
  "description": "...", "imageUrl": "https://...",
  "stats": { "baseAtk": 45, "maxAtk": 565, "subStat": "CRIT Rate", "subStatValue": 36.5 },
  "availability": "Radiant Tide Convene", "signatureResonator": null, "version": "1.0"
}
```

`signatureResonator` es el nombre del resonador asociado, o `null`.

Eco:

```json
{
  "id": "lorelei", "name": "Lorelei", "type": "Echo", "rarity": 5,
  "description": "...", "imageUrl": "https://...",
  "stats": { "hp": 1250, "atk": 85, "def": 75 },
  "effects": { "2piece": "Increases ATK by 18%", "4piece": "..." },
  "version": "1.0"
}
```

Atributo: `id`, `name`, `description`, `color` (hex), `imageUrl`, `strengths[]`, `weaknesses[]`, `resonators[]`.
Sonata: `id`, `name`, `rarity`, `description`, `imageUrl`, `effects` (objeto con claves como `2piece`, `5piece`), `recommendedFor[]`, `version`.

### Autenticación

| Método | Ruta | Cuerpo | Respuesta |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | `{ "username", "email", "password" }` | `201 { "token", "user" }` |
| POST | `/api/auth/login` | `{ "email", "password" }` | `200 { "token", "user" }` |
| GET | `/api/auth/me` | (token) | `200 user` |

`user` es `{ "id", "username", "email", "createdAt" }`. El token se envía como `Authorization: Bearer <token>` y caduca a los 7 días por defecto.

Reglas: usuario de al menos 3 caracteres, correo válido y contraseña de al menos 6 caracteres. Errores posibles: `400 VALIDATION_ERROR`, `409 EMAIL_TAKEN`, `409 USERNAME_TAKEN`, `401 INVALID_CREDENTIALS`, `401 UNAUTHORIZED`.

### Favoritos (requiere token)

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/me/favorites` | Lista de resonadores favoritos |
| PUT | `/api/me/favorites/{resonatorId}` | Añade un favorito (no duplica) |
| DELETE | `/api/me/favorites/{resonatorId}` | Quita un favorito |

Las tres devuelven la lista actualizada con el mismo formato que `/api/resonators`.

## Integración con Android

Ejemplos de `curl`, DTO de Kotlin, interfaz Retrofit, interceptor del token y tabla de errores en [docs/integracion-android.md](docs/integracion-android.md).

## Estructura

```
src/
  server.js              arranque del servidor
  app.js                 crea la app Express y monta las rutas
  config.js              configuración por variables de entorno
  errors.js              ApiError y errores comunes
  data/catalog.js        carga los JSON, genera ids, filtros y búsqueda
  store/userStore.js     usuarios y favoritos en un archivo JSON
  middleware/auth.js     valida el token JWT
  middleware/errorHandler.js  respuestas de error uniformes
  routes/                rutas del catálogo, autenticación y favoritos
data/                    datos del juego
test/api.test.js         pruebas de extremo a extremo
```

## Datos y licencia

Los JSON de `data/` provienen de [FahriAdison/wuwa_api](https://github.com/FahriAdison/wuwa_api) (commit `b14c3f8`, 6 de octubre de 2026). Ese proyecto declara licencia MIT en su README y en su `package.json`, pero no incluye un archivo `LICENSE`. A su vez se basa en [resonance-rest/api](https://github.com/resonance-rest/api), que no declara ninguna licencia. Son datos de la comunidad y pueden tener valores incompletos (`"Unknown"`, `skills` vacío) o inexactos. Se pueden corregir editando los archivos. Las imágenes se enlazan desde el wiki de Fandom.

Wuthering Waves es una marca de Kuro Games. Este proyecto no está afiliado a ella.

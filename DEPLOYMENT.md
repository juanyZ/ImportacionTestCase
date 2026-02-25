# Guía de Despliegue - Plataforma QA Test Cases

Esta guía describe cómo desplegar la aplicación en entornos cloud (VPS, Render, Railway, Vercel) con MongoDB Atlas.

---

## 1. MongoDB Atlas

1. Crear cuenta en [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Crear un clúster (ej. M0 gratis).
3. En **Database Access** → Add New Database User: usuario y contraseña.
4. En **Network Access** → Add IP Address: permitir `0.0.0.0/0` (o las IPs de tus servicios).
5. En **Database** → Connect → **Connect your application**: copiar la URI.
   - Formato: `mongodb+srv://usuario:password@cluster.xxxxx.mongodb.net/nombre_db?retryWrites=true&w=majority`
6. Sustituir `password` por la contraseña real y guardar la URI para el backend.

---

## 2. Backend en Render (recomendado)

1. Ir a [Render](https://render.com) y conectar el repositorio (o subir el proyecto).
2. Crear **Web Service**.
3. **Root Directory:** `backend` (si el repo tiene backend y frontend en la raíz).
4. **Build Command:** `npm install`
5. **Start Command:** `npm start`
6. **Environment:**
   - `NODE_ENV` = `production`
   - `MONGODB_URI` = (URI de Atlas)
   - `PORT` = lo asigna Render (no hace falta ponerlo)
   - `CORS_ORIGIN` = URL del frontend (ej. `https://tu-app.vercel.app`)
7. Deploy. Anotar la URL del servicio (ej. `https://qa-api.onrender.com`).

---

## 3. Backend en Railway

1. [Railway](https://railway.app) → New Project → Deploy from GitHub (elegir repo).
2. Añadir servicio desde el directorio `backend` o configurar **Root Directory** a `backend`.
3. Variables de entorno: `MONGODB_URI`, `CORS_ORIGIN` (URL del frontend).
4. Railway asigna dominio automático; opcionalmente añadir dominio propio.

---

## 4. Backend en VPS (Node + PM2)

En un VPS (Ubuntu/Debian) con Node.js instalado:

```bash
# En el servidor
cd /var/www/qa-backend   # o la ruta que uses
git clone <tu-repo> .
cd backend
npm install --production
cp .env.example .env
nano .env   # MONGODB_URI, CORS_ORIGIN, NODE_ENV=production
npm start   # prueba
# Con PM2 para mantener el proceso vivo:
npm install -g pm2
pm2 start src/index.js --name qa-api
pm2 save
pm2 startup
```

Configurar Nginx como proxy reverso hacia `http://127.0.0.1:4000` y SSL (Let's Encrypt) si se desea HTTPS.

---

## 5. Frontend en Vercel

1. [Vercel](https://vercel.com) → Import Project (GitHub/GitLab).
2. **Root Directory:** `frontend`.
3. **Framework Preset:** Vite.
4. **Build Command:** `npm run build`
5. **Output Directory:** `dist`
6. **Environment:**
   - `VITE_API_URL` = URL del backend (ej. `https://qa-api.onrender.com`) — solo si en el código usas variable de entorno para la API.
7. Deploy.

**Importante:** Por defecto el frontend usa rutas relativas `/api` y en desarrollo el proxy de Vite redirige al backend. En producción hay que hacer que las peticiones vayan al backend real:

- Opción A: En `frontend/src/services/api.js` usar una base URL según entorno, por ejemplo:
  - En desarrollo: `const BASE = ''` (proxy a localhost:4000).
  - En producción: `const BASE = import.meta.env.VITE_API_URL || 'https://tu-api.onrender.com'` y entonces en `api.js` tener `const BASE = (import.meta.env.VITE_API_URL || '') + '/api'` o equivalente para que todas las rutas apunten al backend en producción.

Ajustando el frontend para producción:
- Añadir en `frontend/.env.production`: `VITE_API_URL=https://tu-backend.onrender.com`
- En `frontend/src/services/api.js` cambiar a algo como:
  `const BASE = (import.meta.env.VITE_API_URL || '') + '/api';`
- Así en local sin `VITE_API_URL` se usa proxy ('' + '/api' = '/api') y en Vercel con `VITE_API_URL` se usa la URL absoluta del backend.

---

## 6. Frontend en Netlify

Similar a Vercel: conectar repo, Root Directory `frontend`, build `npm run build`, publish directory `dist`. Añadir variable de entorno para la URL del API si se usa.

---

## 7. Resumen de variables

| Dónde      | Variable     | Ejemplo / Notas                          |
|-----------|--------------|------------------------------------------|
| Backend   | MONGODB_URI  | URI de MongoDB Atlas                     |
| Backend   | CORS_ORIGIN  | https://tu-frontend.vercel.app          |
| Backend   | NODE_ENV     | production                               |
| Frontend  | VITE_API_URL | https://tu-backend.onrender.com (opcional si usas proxy en build) |

---

## 8. Comprobación post-despliegue

1. **Backend:** `GET https://tu-api.onrender.com/api/health` → debe devolver `{ "ok": true, ... }`.
2. **Frontend:** Abrir la URL del frontend, crear una aplicación, un módulo y un caso de prueba.
3. **Import/Export:** Probar subir un Excel y descargar exportación para validar que el backend responde correctamente.

Si el frontend está en un dominio y el backend en otro, CORS debe tener en `CORS_ORIGIN` exactamente la URL del frontend (sin barra final) para evitar errores de CORS.

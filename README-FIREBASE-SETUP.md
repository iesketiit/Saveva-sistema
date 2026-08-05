# Fase 3 — Conectar Firebase: guía de configuración

Sigue estos pasos EN ORDEN después de subir estos archivos a GitHub. Sin
esto, el deploy compilará pero el login y los datos no van a funcionar.

## 0. Antes que nada: rota la clave del service account

Compartiste el JSON del service account (`savevasitema-firebase-adminsdk-...json`)
en el chat. Esa clave da acceso total a tu proyecto, así que:

1. Firebase Console → ⚙️ Configuración del proyecto → Cuentas de servicio.
2. En la clave con ID que empieza `aebd02c6...`, bórrala.
3. "Generar nueva clave privada" → descarga el nuevo JSON.
4. Usa SOLO los valores del JSON nuevo en el paso 3 de abajo.

## 1. Habilitar Authentication

Firebase Console → Authentication → Sign-in method → habilita **Correo
electrónico/contraseña** (Email/Password). No actives "enlace de email"
(email link), solo contraseña normal.

## 2. Crear la base de datos Firestore

Firebase Console → Firestore Database → Crear base de datos → modo
**producción** (no modo de prueba) → elige la región más cercana (ej.
`southamerica-east1`).

Luego, pestaña **Reglas**, reemplaza todo el contenido por lo que está en
`firestore.rules` (incluido en este zip) y publica.

## 3. Variables de entorno en Vercel

Vercel → tu proyecto → Settings → Environment Variables. Agrega TODAS estas
(revisa `.env.example` para la lista completa con nombres exactos):

**Públicas (del `firebaseConfig` que ya tenías):**
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

**Privadas (del JSON del service account NUEVO, paso 0):**
- `FIREBASE_PROJECT_ID` → campo `project_id`
- `FIREBASE_CLIENT_EMAIL` → campo `client_email`
- `FIREBASE_PRIVATE_KEY` → campo `private_key`, **pégalo completo tal cual**,
  incluyendo `-----BEGIN PRIVATE KEY-----` y los `\n`. Vercel lo guarda como
  una sola línea de texto; el código ya se encarga de convertir esos `\n` de
  vuelta en saltos de línea reales. Si tu editor los convierte en saltos
  reales al pegar, también funciona — cualquiera de las dos formas sirve.

**Setup (temporal, para el paso 5):**
- `SETUP_SECRET` → cualquier texto largo y aleatorio que inventes, ej.
  `saveva-seed-8f3a91`.

Marca las tres categorías (Production, Preview, Development) para cada una,
o al menos Production.

## 4. Redeploy

Sube los archivos de este zip a GitHub como siempre. Vercel va a instalar
`firebase` y `firebase-admin` automáticamente (ya están en `package.json`) y
desplegar.

## 5. Crear los usuarios iniciales (una sola vez)

Con el deploy ya listo, visita en el navegador:

```
https://TU-DOMINIO.vercel.app/api/setup/seed?secret=EL_VALOR_QUE_PUSISTE_EN_SETUP_SECRET
```

Deberías ver un JSON con `"success": true` y dos líneas confirmando que se
crearon `admin` y `recepcion`. Las credenciales son las mismas de siempre:

- `admin` / `Saveva2026!`
- `recepcion` / `Recepcion2026!`

Cámbialas desde "Mi Cuenta" apenas entres. Después de esto, puedes borrar
`SETUP_SECRET` de Vercel (o dejarla — la ruta no vuelve a crear usuarios que
ya existen, así que no hace daño si alguien la visita sin saber el secreto
correcto, tampoco puede porque sin el secreto responde 401).

## 6. Migración de datos existentes

No necesitas hacer nada manual: la primera vez que cada usuario entre,
`PmsContext` va a ver que Firestore está vacío, va a usar los datos
iniciales (`INITIAL_ROOMS`, etc.) como ya hacía, y en cuanto haya el primer
cambio de estado los va a guardar en Firestore automáticamente. Si tenías
datos reales guardados solo en el localStorage de un navegador específico
(no en este repo), avísame y armamos un script de migración puntual para
ese caso.

## 7. Fase 4 — Cloudinary (documentos)

Ya no se usa Firebase Storage (de pago); los archivos (cédulas, comprobantes,
contratos, PDFs) ahora se suben a Cloudinary, plan gratuito.

**⚠️ Regenera la API Secret de Cloudinary** que compartiste en el chat antes
de usarla en producción: Cloudinary Console → Settings → Security →
"Regenerate" junto a API Secret. Usa el valor nuevo abajo.

Variables de entorno en Vercel (agrégalas junto con las de Firebase):

- `CLOUDINARY_CLOUD_NAME` → `szafsft4`
- `CLOUDINARY_API_KEY` → tu API key
- `CLOUDINARY_API_SECRET` → la que regeneraste

Estas tres son SOLO de servidor (sin prefijo `NEXT_PUBLIC_`) — nunca llegan
al navegador. El cliente sube archivos usando una firma de un solo uso que
le entrega `/api/cloudinary/sign`, así que ni el `cloud_name` ni el `api_key`
necesitan estar expuestos permanentemente en el bundle.

No hace falta ninguna regla adicional en Cloudinary ni crear carpetas a
mano — el servidor arma la carpeta (`saveva/{tipo}/{id}/{categoría}`)
automáticamente en cada subida. Las 4 categorías (cédula/pasaporte,
comprobante de pago, contrato, documento PDF) se mantienen igual que en la
Fase 2; nada cambió en `components/FileManager.tsx`.

No necesitas crear ningún índice compuesto en Firestore para esto: la
consulta de documentos por huésped/reserva usa dos filtros de igualdad, que
Firestore resuelve con los índices automáticos por defecto.

- `lib/services/index.ts` ahora usa `FirestoreDataService` y
  `FirebaseAuthService` por defecto (antes: localStorage). Nada en
  componentes o vistas cambió.
- El login sigue siendo por "usuario" (no email) — internamente se mapea a
  un email interno tipo `admin@saveva.local` que nunca recibe correos, solo
  identifica la cuenta ante Firebase Auth.
- Las acciones de administrador (crear usuario, resetear contraseña de
  otro, activar/desactivar cuentas) pasan por rutas `/api/auth/*` que usan
  el SDK de Admin en el servidor — el navegador nunca ve la clave privada.
- Se ajustó `context/PmsContext.tsx` (no la UI) para esperar a que haya
  sesión activa antes de leer/escribir Firestore, ya que las reglas de
  seguridad exigen autenticación.
- `lib/storage-service.ts` (IndexedDB) fue reemplazado: el archivo va a
  Cloudinary (subida firmada, directa desde el navegador) y sus metadatos a
  Firestore (`documents`). Misma interfaz `StorageService.*` de siempre.

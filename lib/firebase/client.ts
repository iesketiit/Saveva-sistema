import { initializeApp, getApps, getApp, FirebaseOptions } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

/**
 * Inicialización del SDK de cliente de Firebase (Auth + Firestore).
 *
 * Todos estos valores son PÚBLICOS por diseño — el `apiKey` de Firebase no es
 * un secreto (identifica el proyecto, no autoriza nada por sí solo). Lo que
 * protege los datos son las reglas de seguridad de Firestore
 * (firestore.rules) y las restricciones de la API key en Google Cloud
 * Console, no mantener esta config oculta.
 *
 * NUNCA pongas aquí la private key del service account (ese sí es secreto,
 * ver lib/firebase/admin.ts).
 */
const rawConfig: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const hasRealConfig = Boolean(rawConfig.apiKey && rawConfig.projectId);

if (!hasRealConfig) {
  // Esto NO debería pasar en producción: significa que faltan las variables
  // NEXT_PUBLIC_FIREBASE_* en la plataforma de despliegue (ver
  // README-FIREBASE-SETUP.md, paso 3). Se usa un placeholder únicamente
  // para que `next build` no reviente al prerenderizar páginas estáticas
  // (como /_not-found), que importan este archivo indirectamente a través
  // de AuthProvider aunque no usen Firebase de verdad.
  console.warn(
    '[firebase/client] Faltan variables NEXT_PUBLIC_FIREBASE_*. Usando config ' +
      'de relleno solo para permitir el build. El login y Firestore NO van a ' +
      'funcionar hasta que configures esas variables en tu plataforma de ' +
      'despliegue y vuelvas a desplegar.'
  );
}

const firebaseConfig: FirebaseOptions = hasRealConfig
  ? rawConfig
  : {
      apiKey: 'build-placeholder-key',
      authDomain: 'build-placeholder.firebaseapp.com',
      projectId: 'build-placeholder',
      storageBucket: 'build-placeholder.firebasestorage.app',
      messagingSenderId: '0',
      appId: '1:0:web:0',
    };

// Evita re-inicializar en Next.js durante hot-reload / renders repetidos.
export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);

// Soporte opcional para el emulador local de Firebase en desarrollo.
// Se activa solo si se define NEXT_PUBLIC_USE_FIREBASE_EMULATOR=true.
if (
  typeof window !== 'undefined' &&
  process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR === 'true' &&
  !(globalThis as any).__SAVEVA_EMULATOR_CONNECTED__
) {
  (globalThis as any).__SAVEVA_EMULATOR_CONNECTED__ = true;
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
}

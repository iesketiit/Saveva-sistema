import { initializeApp, getApps, getApp, FirebaseOptions } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';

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
const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Evita re-inicializar en Next.js durante hot-reload / renders repetidos.
export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(firebaseApp);

// initializeFirestore (en vez de getFirestore) forzando long-polling:
// Firestore por defecto intenta usar streaming en tiempo real (WebChannel),
// que falla con "client is offline" en ciertas redes/dispositivos que no
// negocian bien ese tipo de conexión (antes se probó "auto-detect", que no
// siempre alcanza a activarse a tiempo). Forzarlo directamente es más
// lento por request pero muchísimo más compatible — funciona igual en
// cualquier red, navegador o dispositivo, sin pedirle nada especial a quien
// use la app.
export const db = initializeFirestore(firebaseApp, {
  experimentalForceLongPolling: true,
});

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

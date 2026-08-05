import { initializeApp, getApps, cert, App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

/**
 * Inicialización del SDK de Admin de Firebase — SOLO para código de servidor
 * (app/api/**\/route.ts, scripts en /scripts). Este módulo usa la private key
 * del service account, que es un secreto real con permisos totales sobre
 * Auth/Firestore/Storage.
 *
 * NUNCA importar este archivo desde un componente 'use client', desde
 * lib/services/*-service.ts que corran en el navegador, ni desde ningún
 * archivo que Next.js pueda incluir en el bundle del cliente. Si algo se
 * rompe con un error de "fs" o "net" no disponible en el navegador, es señal
 * de que este archivo se importó donde no debía.
 *
 * Variables de entorno requeridas (configurarlas en Vercel → Settings →
 * Environment Variables, nunca commitear el JSON del service account):
 *   FIREBASE_PROJECT_ID
 *   FIREBASE_CLIENT_EMAIL
 *   FIREBASE_PRIVATE_KEY   (con los \n literales — ver README-FIREBASE-SETUP.md)
 */
function buildAdminApp(): App {
  if (getApps().length) return getApps()[0];

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY;
  const rawPrivateKeyB64 = process.env.FIREBASE_PRIVATE_KEY_BASE64;

  if (!projectId || !clientEmail || (!rawPrivateKey && !rawPrivateKeyB64)) {
    throw new Error(
      'Faltan variables de entorno de Firebase Admin (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, ' +
        'y FIREBASE_PRIVATE_KEY o FIREBASE_PRIVATE_KEY_BASE64). ' +
        'Configúralas en Vercel antes de usar cualquier ruta /api/auth/* o /api/setup/*.'
    );
  }

  // Preferimos la variante en Base64 (FIREBASE_PRIVATE_KEY_BASE64) porque no
  // tiene saltos de línea ni barras invertidas, así que copiar/pegar desde
  // el celular no puede corromperla. Si no está definida, caemos al formato
  // clásico: Vercel guarda las env vars como texto de una sola línea, así
  // que los saltos de línea de la private key llegan como "\n" literales en
  // vez de saltos reales, y hay que revertir eso.
  const privateKey = rawPrivateKeyB64
    ? Buffer.from(rawPrivateKeyB64, 'base64').toString('utf8')
    : (rawPrivateKey as string).replace(/\\n/g, '\n');

  // DEBUG TEMPORAL — no expone secretos, solo confirma qué está leyendo
  // el proceso desde las env vars de Vercel. Quitar una vez resuelto.
  console.log('[firebase/admin DEBUG] projectId=%o clientEmail=%o pkStartsWith=%o pkEndsWith=%o pkLength=%o', JSON.stringify(projectId), JSON.stringify(clientEmail), privateKey.slice(0, 30), privateKey.slice(-30), privateKey.length);

  return initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
  });
}

// Inicialización perezosa: si esto se evaluara a nivel de módulo, un build
// de Next.js sin las variables de entorno todavía configuradas fallaría al
// compilar en vez de fallar solo cuando de verdad se llame a una ruta que
// las necesite.
let cachedApp: App | null = null;
function getAdminApp(): App {
  if (!cachedApp) cachedApp = buildAdminApp();
  return cachedApp;
}

export function adminAuth() {
  return getAuth(getAdminApp());
}

export function adminDb() {
  return getFirestore(getAdminApp());
}

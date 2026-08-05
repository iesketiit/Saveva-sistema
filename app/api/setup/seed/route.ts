import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase/admin';
import { usernameToSyntheticEmail } from '@/lib/auth-username';
import { hashSecret } from '@/lib/crypto-utils';

/**
 * Ruta de arranque de un solo uso: crea las dos cuentas semilla que antes
 * vivían en lib/auth-initial-data.ts (localStorage) directamente en Firebase
 * Auth + Firestore. No hay forma de crear el primer administrador desde la
 * UI (createUser requiere ya ser admin), así que esta ruta rompe ese
 * círculo — protegida por un secreto que solo tú conoces.
 *
 * Uso: visita, una sola vez después de desplegar,
 *   https://TU-DOMINIO/api/setup/seed?secret=EL_VALOR_DE_SETUP_SECRET
 *
 * Es idempotente (si el usuario ya existe, lo salta), pero de todas formas
 * se recomienda quitar SETUP_SECRET de las variables de entorno de Vercel
 * (o borrar esta ruta) una vez que ya creaste tu primer administrador real.
 *
 * Credenciales que crea (cámbialas desde "Mi Cuenta" apenas entres):
 *   admin      / Saveva2026!
 *   recepcion  / Recepcion2026!
 * Pregunta de seguridad de ambas: "¿Cuál es el nombre del hostal?"  Respuesta: saveva
 */
const SEED_USERS = [
  { username: 'admin', name: 'Administrador Principal', role: 'admin' as const, password: 'Saveva2026!' },
  { username: 'recepcion', name: 'Recepción Saveva', role: 'recepcion' as const, password: 'Recepcion2026!' },
];
const SECURITY_QUESTION = '¿Cuál es el nombre del hostal?';
const SECURITY_ANSWER = 'saveva';

export async function GET(req: NextRequest) {
  const secret = req.nextUrl.searchParams.get('secret');
  if (!process.env.SETUP_SECRET || secret !== process.env.SETUP_SECRET) {
    return NextResponse.json({ success: false, message: 'No autorizado.' }, { status: 401 });
  }

  const results: string[] = [];

  for (const seed of SEED_USERS) {
    const email = usernameToSyntheticEmail(seed.username);
    try {
      const existing = await adminAuth().getUserByEmail(email);
      results.push(`"${seed.username}" ya existía (uid ${existing.uid}) — omitido.`);
      continue;
    } catch {
      // No existe todavía, lo creamos.
    }

    const userRecord = await adminAuth().createUser({
      email,
      password: seed.password,
      displayName: seed.name,
      disabled: false,
    });

    const { hash: securityAnswerHash, salt: securityAnswerSalt } = await hashSecret(SECURITY_ANSWER);

    await adminDb()
      .collection('users')
      .doc(userRecord.uid)
      .set({
        username: seed.username,
        name: seed.name,
        role: seed.role,
        active: true,
        securityQuestion: SECURITY_QUESTION,
        securityAnswerHash,
        securityAnswerSalt,
        createdAt: new Date().toISOString().split('T')[0],
        createdBy: 'sistema',
      });

    results.push(`"${seed.username}" creado (uid ${userRecord.uid}).`);
  }

  return NextResponse.json({ success: true, results });
}

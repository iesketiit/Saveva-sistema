import { NextRequest } from 'next/server';
import { adminAuth, adminDb } from './admin';

/**
 * Verifica el ID token del header Authorization y confirma que corresponde
 * a un usuario admin activo en Firestore. Usar al inicio de cualquier ruta
 * /api/auth/* que solo administradores deban poder invocar.
 */
export async function requireAdmin(
  req: NextRequest
): Promise<{ ok: true; uid: string } | { ok: false; status: number; message: string }> {
  const authHeader = req.headers.get('authorization') ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return { ok: false, status: 401, message: 'No autenticado.' };
  }

  try {
    const decoded = await adminAuth().verifyIdToken(token);
    const profileSnap = await adminDb().collection('users').doc(decoded.uid).get();
    const profile = profileSnap.data();

    if (!profile || !profile.active || profile.role !== 'admin') {
      return { ok: false, status: 403, message: 'Se requieren permisos de administrador.' };
    }

    return { ok: true, uid: decoded.uid };
  } catch {
    return { ok: false, status: 401, message: 'Sesión inválida o expirada.' };
  }
}

/**
 * Igual que requireAdmin pero solo exige sesión activa (cualquier rol) —
 * usado por las rutas de Cloudinary, donde tanto admin como recepción
 * pueden subir/eliminar documentos, igual que ya podían hacerlo con
 * IndexedDB en la Fase 2.
 */
export async function requireUser(
  req: NextRequest
): Promise<{ ok: true; uid: string } | { ok: false; status: number; message: string }> {
  const authHeader = req.headers.get('authorization') ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return { ok: false, status: 401, message: 'No autenticado.' };
  }

  try {
    const decoded = await adminAuth().verifyIdToken(token);
    const profileSnap = await adminDb().collection('users').doc(decoded.uid).get();
    const profile = profileSnap.data();

    if (!profile || !profile.active) {
      return { ok: false, status: 403, message: 'Cuenta inactiva.' };
    }

    return { ok: true, uid: decoded.uid };
  } catch {
    return { ok: false, status: 401, message: 'Sesión inválida o expirada.' };
  }
}

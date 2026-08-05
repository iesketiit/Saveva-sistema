import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase/admin';
import { requireAdmin } from '@/lib/firebase/require-admin';

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (!admin.ok) {
    return NextResponse.json({ success: false, message: admin.message }, { status: admin.status });
  }

  const { userId, newPassword } = (await req.json()) as { userId: string; newPassword: string };

  if (!newPassword || newPassword.length < 6) {
    return NextResponse.json(
      { success: false, message: 'La contraseña debe tener al menos 6 caracteres.' },
      { status: 400 }
    );
  }

  const targetSnap = await adminDb().collection('users').doc(userId).get();
  if (!targetSnap.exists) {
    return NextResponse.json({ success: false, message: 'Usuario no encontrado.' }, { status: 404 });
  }

  try {
    await adminAuth().updateUser(userId, { password: newPassword });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { success: false, message: 'No se pudo restablecer la contraseña.' },
      { status: 500 }
    );
  }
}

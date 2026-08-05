import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase/admin';
import { requireAdmin } from '@/lib/firebase/require-admin';

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (!admin.ok) {
    return NextResponse.json({ success: false, message: admin.message }, { status: admin.status });
  }

  const { userId, active } = (await req.json()) as { userId: string; active: boolean };

  const usersRef = adminDb().collection('users');
  const targetSnap = await usersRef.doc(userId).get();
  if (!targetSnap.exists) {
    return NextResponse.json({ success: false, message: 'Usuario no encontrado.' }, { status: 404 });
  }
  const target = targetSnap.data()!;

  if (!active) {
    const activeAdminsSnap = await usersRef.where('role', '==', 'admin').where('active', '==', true).get();
    const otherActiveAdmins = activeAdminsSnap.docs.filter((d) => d.id !== userId);
    if (target.role === 'admin' && otherActiveAdmins.length === 0) {
      return NextResponse.json(
        { success: false, message: 'No puedes desactivar al único Administrador activo.' },
        { status: 400 }
      );
    }
  }

  await usersRef.doc(userId).update({ active });
  await adminAuth().updateUser(userId, { disabled: !active });

  return NextResponse.json({ success: true });
}

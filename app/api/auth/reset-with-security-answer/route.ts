import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase/admin';
import { normalizeUsername, normalizeAnswer } from '@/lib/auth-username';
import { verifySecret } from '@/lib/crypto-utils';

const GENERIC_MESSAGE = 'No existe una cuenta activa con ese usuario.';

export async function POST(req: NextRequest) {
  const { username, answer, newPassword } = (await req.json()) as {
    username: string;
    answer: string;
    newPassword: string;
  };

  if (!newPassword || newPassword.length < 6) {
    return NextResponse.json(
      { success: false, message: 'La nueva contraseña debe tener al menos 6 caracteres.' },
      { status: 400 }
    );
  }

  const snap = await adminDb()
    .collection('users')
    .where('username', '==', normalizeUsername(username))
    .limit(1)
    .get();

  if (snap.empty) {
    return NextResponse.json({ success: false, message: GENERIC_MESSAGE });
  }

  const userDoc = snap.docs[0];
  const user = userDoc.data();
  if (!user.active) {
    return NextResponse.json({ success: false, message: GENERIC_MESSAGE });
  }

  const validAnswer = await verifySecret(
    normalizeAnswer(answer),
    user.securityAnswerHash,
    user.securityAnswerSalt
  );
  if (!validAnswer) {
    return NextResponse.json({ success: false, message: 'La respuesta de seguridad no es correcta.' });
  }

  try {
    await adminAuth().updateUser(userDoc.id, { password: newPassword });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { success: false, message: 'No se pudo restablecer la contraseña.' },
      { status: 500 }
    );
  }
}

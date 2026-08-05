import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase/admin';
import { requireAdmin } from '@/lib/firebase/require-admin';
import { usernameToSyntheticEmail, normalizeUsername, normalizeAnswer } from '@/lib/auth-username';
import { hashSecret } from '@/lib/crypto-utils';
import type { NewUserInput } from '@/lib/services/auth-types';

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (!admin.ok) {
    return NextResponse.json({ success: false, message: admin.message }, { status: admin.status });
  }

  const { input, createdBy } = (await req.json()) as { input: NewUserInput; createdBy: string };

  const username = input.username?.trim() ?? '';
  if (!username || !input.password || !input.name?.trim()) {
    return NextResponse.json(
      { success: false, message: 'Nombre, usuario y contraseña son obligatorios.' },
      { status: 400 }
    );
  }
  if (input.password.length < 6) {
    return NextResponse.json(
      { success: false, message: 'La contraseña debe tener al menos 6 caracteres.' },
      { status: 400 }
    );
  }
  if (!input.securityQuestion?.trim() || !input.securityAnswer?.trim()) {
    return NextResponse.json(
      { success: false, message: 'La pregunta y respuesta de seguridad son obligatorias.' },
      { status: 400 }
    );
  }

  const email = usernameToSyntheticEmail(username);

  // Rechazar duplicados por username (buscamos por email sintético, que es
  // 1:1 con el username normalizado).
  try {
    await adminAuth().getUserByEmail(email);
    return NextResponse.json(
      { success: false, message: `Ya existe un usuario con el nombre "${username}".` },
      { status: 409 }
    );
  } catch {
    // getUserByEmail lanza si no existe — es el camino esperado, seguimos.
  }

  try {
    const userRecord = await adminAuth().createUser({
      email,
      password: input.password,
      displayName: input.name.trim(),
      disabled: false,
    });

    const { hash: securityAnswerHash, salt: securityAnswerSalt } = await hashSecret(
      normalizeAnswer(input.securityAnswer)
    );

    const profile = {
      username: normalizeUsername(username),
      name: input.name.trim(),
      role: input.role,
      active: true,
      securityQuestion: input.securityQuestion.trim(),
      securityAnswerHash,
      securityAnswerSalt,
      createdAt: new Date().toISOString().split('T')[0],
      createdBy,
    };

    await adminDb().collection('users').doc(userRecord.uid).set(profile);

    const { securityAnswerHash: _h, securityAnswerSalt: _s, ...publicProfile } = profile;
    return NextResponse.json({ success: true, user: { id: userRecord.uid, ...publicProfile } });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: 'No se pudo crear el usuario. Intenta de nuevo.' },
      { status: 500 }
    );
  }
}

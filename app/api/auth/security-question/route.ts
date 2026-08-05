import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { normalizeUsername } from '@/lib/auth-username';

const GENERIC_MESSAGE = 'No existe una cuenta activa con ese usuario.';

export async function POST(req: NextRequest) {
  const { username } = (await req.json()) as { username: string };
  if (!username) {
    return NextResponse.json({ success: false, message: GENERIC_MESSAGE }, { status: 400 });
  }

  const snap = await adminDb()
    .collection('users')
    .where('username', '==', normalizeUsername(username))
    .limit(1)
    .get();

  if (snap.empty) {
    return NextResponse.json({ success: false, message: GENERIC_MESSAGE });
  }

  const user = snap.docs[0].data();
  if (!user.active) {
    return NextResponse.json({ success: false, message: GENERIC_MESSAGE });
  }

  return NextResponse.json({ success: true, question: user.securityQuestion });
}

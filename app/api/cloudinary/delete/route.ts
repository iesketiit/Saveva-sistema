import { NextRequest, NextResponse } from 'next/server';
import { requireUser } from '@/lib/firebase/require-admin';
import { getCloudinaryConfig } from '@/lib/cloudinary/sign';

export async function POST(req: NextRequest) {
  const user = await requireUser(req);
  if (!user.ok) {
    return NextResponse.json({ success: false, message: user.message }, { status: user.status });
  }

  const { publicId, resourceType } = (await req.json()) as {
    publicId: string;
    resourceType?: string;
  };

  if (!publicId) {
    return NextResponse.json({ success: false, message: 'publicId requerido.' }, { status: 400 });
  }

  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  const type = resourceType || 'image';
  const basicAuth = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64');

  try {
    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/resources/${type}/upload?public_ids[]=${encodeURIComponent(publicId)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Basic ${basicAuth}` },
      }
    );

    if (!res.ok) {
      // No bloqueamos el borrado del registro en Firestore por esto — el
      // archivo huérfano en Cloudinary no es grave, se puede limpiar luego.
      return NextResponse.json({ success: true, warning: 'No se pudo confirmar el borrado en Cloudinary.' });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: true, warning: 'No se pudo confirmar el borrado en Cloudinary.' });
  }
}

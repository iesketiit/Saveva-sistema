import { NextRequest, NextResponse } from 'next/server';
import { requireUser } from '@/lib/firebase/require-admin';
import { signCloudinaryParams, getCloudinaryConfig, sanitizeForCloudinary } from '@/lib/cloudinary/sign';

const VALID_ENTITY_TYPES = ['huesped', 'reserva', 'pago', 'general'];
const VALID_CATEGORIES = ['cedula_pasaporte', 'comprobante_pago', 'contrato', 'documento_pdf'];

export async function POST(req: NextRequest) {
  const user = await requireUser(req);
  if (!user.ok) {
    return NextResponse.json({ success: false, message: user.message }, { status: user.status });
  }

  const { entityType, entityId, category } = (await req.json()) as {
    entityType: string;
    entityId: string;
    category: string;
  };

  if (!VALID_ENTITY_TYPES.includes(entityType) || !VALID_CATEGORIES.includes(category) || !entityId) {
    return NextResponse.json({ success: false, message: 'Datos inválidos.' }, { status: 400 });
  }

  // El servidor decide la carpeta y el public_id — el cliente no puede
  // escribir fuera de la carpeta de su propia entidad ni pisar otro archivo.
  const folder = `saveva/${entityType}/${sanitizeForCloudinary(entityId)}/${category}`;
  const publicId = `doc-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const timestamp = Math.floor(Date.now() / 1000);

  const { cloudName, apiKey } = getCloudinaryConfig();
  const signature = signCloudinaryParams({ folder, public_id: publicId, timestamp });

  return NextResponse.json({
    success: true,
    cloudName,
    apiKey,
    timestamp,
    signature,
    folder,
    publicId,
  });
}

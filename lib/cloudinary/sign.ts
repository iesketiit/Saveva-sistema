import { createHash } from 'crypto';

/**
 * Firma peticiones a Cloudinary sin depender del SDK oficial — el algoritmo
 * es simple y documentado por Cloudinary: se ordenan alfabéticamente todos
 * los parámetros a firmar (menos file, cloud_name, resource_type, api_key),
 * se concatenan como `clave=valor&clave=valor`, se les pega el API secret
 * al final, y se saca SHA-1 en hexadecimal.
 *
 * El API secret SOLO vive aquí (variables de entorno de servidor) y nunca
 * se envía al navegador.
 */
export function signCloudinaryParams(params: Record<string, string | number>): string {
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!apiSecret) {
    throw new Error('Falta la variable de entorno CLOUDINARY_API_SECRET.');
  }

  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');

  return createHash('sha1').update(toSign + apiSecret).digest('hex');
}

export function getCloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      'Faltan variables de entorno de Cloudinary (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET).'
    );
  }

  return { cloudName, apiKey, apiSecret };
}

/** Sanitiza un fragmento para usarlo en un folder/public_id de Cloudinary. */
export function sanitizeForCloudinary(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // quita acentos
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .toLowerCase();
}

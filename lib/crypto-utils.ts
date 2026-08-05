/**
 * Utilidades de hashing para contraseñas y respuestas de seguridad.
 *
 * Usa SHA-256 vía Web Crypto (crypto.subtle), disponible nativamente en el
 * navegador — sin dependencias externas. Cada secreto se guarda con una sal
 * aleatoria propia para que dos usuarios con la misma contraseña no
 * produzcan el mismo hash.
 *
 * Nota honesta: esto evita guardar contraseñas en texto plano en
 * localStorage, pero sigue siendo una app 100% cliente sin servidor —
 * cualquiera con acceso a las devtools del mismo navegador podría
 * inspeccionar el almacenamiento. La seguridad real de autenticación llega
 * en la Fase 3 al conectar Firebase Auth (que maneja el hashing y la
 * validación en su backend, no en el navegador).
 */

function bufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSalt(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return bufferToHex(arr.buffer);
}

async function sha256Hex(text: string): Promise<string> {
  const encoded = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return bufferToHex(digest);
}

/** Genera una sal nueva y el hash de `secret` combinado con esa sal. */
export async function hashSecret(secret: string): Promise<{ hash: string; salt: string }> {
  const salt = generateSalt();
  const hash = await sha256Hex(`${salt}:${secret}`);
  return { hash, salt };
}

/** Verifica que `secret` corresponda al hash guardado, usando la misma sal. */
export async function verifySecret(secret: string, hash: string, salt: string): Promise<boolean> {
  const computed = await sha256Hex(`${salt}:${secret}`);
  return computed === hash;
}

/** Token aleatorio para sesiones (no es un JWT firmado — ver nota arriba). */
export function generateToken(): string {
  const arr = new Uint8Array(24);
  crypto.getRandomValues(arr);
  return bufferToHex(arr.buffer);
}

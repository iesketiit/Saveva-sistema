/**
 * El sistema de login de Saveva usa "usuario" (username), no email — pero
 * Firebase Authentication con proveedor de contraseña requiere un email por
 * cuenta. Solución estándar: cada username se mapea a un email sintético
 * dentro de un dominio que nadie más controla. Nunca se envían correos a
 * esta dirección; solo existe para que Firebase Auth identifique la cuenta.
 */
export function usernameToSyntheticEmail(username: string): string {
  const normalized = username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
  return `${normalized}@saveva.local`;
}

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

/** Misma normalización usada históricamente para respuestas de seguridad. */
export function normalizeAnswer(answer: string): string {
  return answer.trim().toLowerCase();
}

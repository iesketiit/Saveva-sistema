import { UserRole } from './pms';

/**
 * Usuario del sistema (cuenta de acceso). Distinto de Guest (huésped) y
 * distinto del PaymentRecord.recordedBy / Reservation.receptionist, que
 * siguen siendo strings libres para no romper la lógica de negocio existente.
 */
export interface AppUser {
  id: string;
  username: string; // login, único, sin espacios
  name: string; // nombre para mostrar
  role: UserRole; // 'admin' | 'recepcion'
  passwordHash: string;
  passwordSalt: string;
  securityQuestion: string;
  securityAnswerHash: string;
  securityAnswerSalt: string;
  active: boolean;
  createdAt: string;
  createdBy: string; // username de quien creó la cuenta
}

/** Forma pública de un usuario — nunca exponer hashes/salts a la UI. */
export type PublicUser = Omit<
  AppUser,
  'passwordHash' | 'passwordSalt' | 'securityAnswerHash' | 'securityAnswerSalt'
>;

export interface AuthSession {
  userId: string;
  token: string;
  issuedAt: string;
  expiresAt: string;
}

export type AuthResult =
  | { success: true; user: PublicUser }
  | { success: false; message: string };

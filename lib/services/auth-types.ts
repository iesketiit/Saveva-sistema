import { AppUser, AuthResult, PublicUser } from '@/types/auth';
import { UserRole } from '@/types/pms';

export interface NewUserInput {
  username: string;
  name: string;
  role: UserRole;
  password: string;
  securityQuestion: string;
  securityAnswer: string;
}

/**
 * Servicio de autenticación. Igual que PmsDataService (lib/services/types.ts),
 * es el único punto por el que la app crea sesiones, valida credenciales y
 * administra usuarios. Hoy vive sobre localStorage (LocalAuthService); en la
 * Fase 3 se reemplaza por una implementación sobre Firebase Auth sin tocar
 * AuthContext ni ningún componente.
 */
export interface AuthService {
  /** Intenta iniciar sesión. Si es exitoso, deja una sesión persistida. */
  login(username: string, password: string): Promise<AuthResult>;

  /** Cierra la sesión actual. */
  logout(): Promise<void>;

  /** Recupera el usuario de la sesión persistida vigente, si existe y no expiró. */
  getCurrentUser(): Promise<PublicUser | null>;

  /** Solo administradores: crea un nuevo usuario. */
  createUser(input: NewUserInput, createdBy: string): Promise<AuthResult>;

  /** Solo administradores: lista todos los usuarios (forma pública, sin hashes). */
  listUsers(): Promise<PublicUser[]>;

  /** Solo administradores: activa/desactiva una cuenta (nunca elimina el último admin activo). */
  setUserActive(userId: string, active: boolean): Promise<{ success: boolean; message?: string }>;

  /** Solo administradores: restablece la contraseña de cualquier usuario directamente. */
  adminResetPassword(userId: string, newPassword: string): Promise<{ success: boolean; message?: string }>;

  /** Cualquier usuario autenticado: cambia su propia contraseña. */
  changeOwnPassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<{ success: boolean; message?: string }>;

  /** Paso 1 de recuperación: obtiene la pregunta de seguridad para un username. */
  getSecurityQuestion(username: string): Promise<{ success: boolean; question?: string; message?: string }>;

  /** Paso 2 de recuperación: valida la respuesta y, si es correcta, fija la nueva contraseña. */
  resetPasswordWithSecurityAnswer(
    username: string,
    answer: string,
    newPassword: string
  ): Promise<{ success: boolean; message?: string }>;
}

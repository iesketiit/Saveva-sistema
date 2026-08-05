import { AuthService, NewUserInput } from './auth-types';
import { LocalStorageDataService } from './local-storage-service';
import { AppUser, AuthResult, AuthSession, PublicUser } from '@/types/auth';
import { INITIAL_USERS } from '@/lib/auth-initial-data';
import { hashSecret, verifySecret, generateToken } from '@/lib/crypto-utils';

const USERS_KEY = 'saveva_users';
const SESSION_KEY = 'saveva_session';
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000; // 30 días — "sesión persistente"

// Instancia propia y sin estado — comparte exactamente las mismas claves de
// localStorage que el dataService usado por PmsContext. Se evita importar
// desde ./index para no crear un ciclo (index también exporta authService).
const storage = new LocalStorageDataService();

function normalizeAnswer(answer: string): string {
  return answer.trim().toLowerCase();
}

function toPublicUser(user: AppUser): PublicUser {
  const { passwordHash, passwordSalt, securityAnswerHash, securityAnswerSalt, ...publicUser } = user;
  return publicUser;
}

export class LocalAuthService implements AuthService {
  private async getUsers(): Promise<AppUser[]> {
    const users = await storage.loadJSON<AppUser[]>(USERS_KEY);
    if (users && users.length > 0) return users;
    // Primera vez: precargar usuarios semilla.
    await storage.saveJSON(USERS_KEY, INITIAL_USERS);
    return INITIAL_USERS;
  }

  private async saveUsers(users: AppUser[]): Promise<void> {
    await storage.saveJSON(USERS_KEY, users);
  }

  private findByUsername(users: AppUser[], username: string): AppUser | undefined {
    const normalized = username.trim().toLowerCase();
    return users.find((u) => u.username.toLowerCase() === normalized);
  }

  async login(username: string, password: string): Promise<AuthResult> {
    const users = await this.getUsers();
    const user = this.findByUsername(users, username);

    if (!user || !user.active) {
      return { success: false, message: 'Usuario o contraseña incorrectos.' };
    }

    const validPassword = await verifySecret(password, user.passwordHash, user.passwordSalt);
    if (!validPassword) {
      return { success: false, message: 'Usuario o contraseña incorrectos.' };
    }

    const now = new Date();
    const session: AuthSession = {
      userId: user.id,
      token: generateToken(),
      issuedAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + SESSION_DURATION_MS).toISOString(),
    };
    await storage.saveJSON(SESSION_KEY, session);

    return { success: true, user: toPublicUser(user) };
  }

  async logout(): Promise<void> {
    await storage.saveJSON(SESSION_KEY, null);
  }

  async getCurrentUser(): Promise<PublicUser | null> {
    const session = await storage.loadJSON<AuthSession>(SESSION_KEY);
    if (!session) return null;

    if (new Date(session.expiresAt).getTime() < Date.now()) {
      await storage.saveJSON(SESSION_KEY, null);
      return null;
    }

    const users = await this.getUsers();
    const user = users.find((u) => u.id === session.userId);
    if (!user || !user.active) {
      await storage.saveJSON(SESSION_KEY, null);
      return null;
    }

    return toPublicUser(user);
  }

  async createUser(input: NewUserInput, createdBy: string): Promise<AuthResult> {
    const username = input.username.trim();
    if (!username || !input.password || !input.name.trim()) {
      return { success: false, message: 'Nombre, usuario y contraseña son obligatorios.' };
    }
    if (input.password.length < 6) {
      return { success: false, message: 'La contraseña debe tener al menos 6 caracteres.' };
    }
    if (!input.securityQuestion.trim() || !input.securityAnswer.trim()) {
      return { success: false, message: 'La pregunta y respuesta de seguridad son obligatorias.' };
    }

    const users = await this.getUsers();
    if (this.findByUsername(users, username)) {
      return { success: false, message: `Ya existe un usuario con el nombre "${username}".` };
    }

    const { hash: passwordHash, salt: passwordSalt } = await hashSecret(input.password);
    const { hash: securityAnswerHash, salt: securityAnswerSalt } = await hashSecret(
      normalizeAnswer(input.securityAnswer)
    );

    const newUser: AppUser = {
      id: `user-${Date.now()}`,
      username,
      name: input.name.trim(),
      role: input.role,
      passwordHash,
      passwordSalt,
      securityQuestion: input.securityQuestion.trim(),
      securityAnswerHash,
      securityAnswerSalt,
      active: true,
      createdAt: new Date().toISOString().split('T')[0],
      createdBy,
    };

    await this.saveUsers([...users, newUser]);
    return { success: true, user: toPublicUser(newUser) };
  }

  async listUsers(): Promise<PublicUser[]> {
    const users = await this.getUsers();
    return users.map(toPublicUser);
  }

  async setUserActive(userId: string, active: boolean): Promise<{ success: boolean; message?: string }> {
    const users = await this.getUsers();
    const target = users.find((u) => u.id === userId);
    if (!target) return { success: false, message: 'Usuario no encontrado.' };

    if (!active) {
      const otherActiveAdmins = users.filter((u) => u.id !== userId && u.role === 'admin' && u.active);
      if (target.role === 'admin' && otherActiveAdmins.length === 0) {
        return { success: false, message: 'No puedes desactivar al único Administrador activo.' };
      }
    }

    const updated = users.map((u) => (u.id === userId ? { ...u, active } : u));
    await this.saveUsers(updated);
    return { success: true };
  }

  async adminResetPassword(userId: string, newPassword: string): Promise<{ success: boolean; message?: string }> {
    if (newPassword.length < 6) {
      return { success: false, message: 'La contraseña debe tener al menos 6 caracteres.' };
    }
    const users = await this.getUsers();
    const target = users.find((u) => u.id === userId);
    if (!target) return { success: false, message: 'Usuario no encontrado.' };

    const { hash: passwordHash, salt: passwordSalt } = await hashSecret(newPassword);
    const updated = users.map((u) => (u.id === userId ? { ...u, passwordHash, passwordSalt } : u));
    await this.saveUsers(updated);
    return { success: true };
  }

  async changeOwnPassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<{ success: boolean; message?: string }> {
    if (newPassword.length < 6) {
      return { success: false, message: 'La nueva contraseña debe tener al menos 6 caracteres.' };
    }
    const users = await this.getUsers();
    const target = users.find((u) => u.id === userId);
    if (!target) return { success: false, message: 'Usuario no encontrado.' };

    const validCurrent = await verifySecret(currentPassword, target.passwordHash, target.passwordSalt);
    if (!validCurrent) {
      return { success: false, message: 'La contraseña actual no es correcta.' };
    }

    const { hash: passwordHash, salt: passwordSalt } = await hashSecret(newPassword);
    const updated = users.map((u) => (u.id === userId ? { ...u, passwordHash, passwordSalt } : u));
    await this.saveUsers(updated);
    return { success: true };
  }

  async getSecurityQuestion(
    username: string
  ): Promise<{ success: boolean; question?: string; message?: string }> {
    const users = await this.getUsers();
    const user = this.findByUsername(users, username);
    if (!user || !user.active) {
      return { success: false, message: 'No existe una cuenta activa con ese usuario.' };
    }
    return { success: true, question: user.securityQuestion };
  }

  async resetPasswordWithSecurityAnswer(
    username: string,
    answer: string,
    newPassword: string
  ): Promise<{ success: boolean; message?: string }> {
    if (newPassword.length < 6) {
      return { success: false, message: 'La nueva contraseña debe tener al menos 6 caracteres.' };
    }
    const users = await this.getUsers();
    const user = this.findByUsername(users, username);
    if (!user || !user.active) {
      return { success: false, message: 'No existe una cuenta activa con ese usuario.' };
    }

    const validAnswer = await verifySecret(
      normalizeAnswer(answer),
      user.securityAnswerHash,
      user.securityAnswerSalt
    );
    if (!validAnswer) {
      return { success: false, message: 'La respuesta de seguridad no es correcta.' };
    }

    const { hash: passwordHash, salt: passwordSalt } = await hashSecret(newPassword);
    const updated = users.map((u) => (u.id === user.id ? { ...u, passwordHash, passwordSalt } : u));
    await this.saveUsers(updated);
    return { success: true };
  }
}

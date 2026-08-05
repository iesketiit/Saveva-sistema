import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  reauthenticateWithCredential,
  updatePassword,
  EmailAuthProvider,
} from 'firebase/auth';
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';
import { AuthService, NewUserInput } from './auth-types';
import { AuthResult, PublicUser } from '@/types/auth';
import { usernameToSyntheticEmail } from '@/lib/auth-username';

/**
 * Implementación de AuthService sobre Firebase Authentication + Firestore.
 *
 * - Las credenciales (contraseña) las valida Firebase Auth en su backend,
 *   no el navegador — esto es justo lo que la Fase 2 dejaba pendiente.
 * - El "username" del sistema se mapea a un email sintético interno
 *   (ver lib/auth-username.ts) porque Firebase Auth con proveedor de
 *   contraseña requiere un email por cuenta.
 * - Datos de perfil (nombre, rol, activo, pregunta de seguridad) viven en
 *   Firestore, colección `users`, documento = uid de Firebase Auth.
 * - Acciones administrativas (crear usuario, resetear contraseña de otro
 *   usuario, activar/desactivar cuentas) NO pueden hacerse con el SDK de
 *   cliente sin desplazar la sesión activa, así que se delegan a rutas
 *   /api/auth/* que usan el SDK de Admin en el servidor.
 */

interface UserProfileDoc {
  username: string;
  name: string;
  role: PublicUser['role'];
  active: boolean;
  securityQuestion: string;
  createdAt: string;
  createdBy: string;
}

function toPublicUser(uid: string, profile: UserProfileDoc): PublicUser {
  return {
    id: uid,
    username: profile.username,
    name: profile.name,
    role: profile.role,
    active: profile.active,
    securityQuestion: profile.securityQuestion,
    createdAt: profile.createdAt,
    createdBy: profile.createdBy,
  };
}

async function fetchProfile(uid: string): Promise<UserProfileDoc | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfileDoc;
}

const GENERIC_LOGIN_ERROR = 'Usuario o contraseña incorrectos.';

/**
 * Llama a una ruta /api/auth/* adjuntando el ID token de Firebase del
 * usuario con sesión activa, para que el servidor pueda verificar quién
 * hace la petición (y que sea administrador) antes de usar el SDK de Admin.
 */
async function authFetch(path: string, body: unknown): Promise<Response> {
  const token = await auth.currentUser?.getIdToken();
  return fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
}

export class FirebaseAuthService implements AuthService {
  async login(username: string, password: string): Promise<AuthResult> {
    const email = usernameToSyntheticEmail(username);
    let signedIn = false;
    try {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      signedIn = true;
      const profile = await fetchProfile(credential.user.uid);

      if (!profile) {
        await signOut(auth);
        // TEMPORAL — modo diagnóstico: dice justo qué pasó en vez del
        // mensaje genérico. Quitar el "(debug: ...)" apenas quede resuelto.
        return {
          success: false,
          message: `${GENERIC_LOGIN_ERROR} (debug: se autenticó bien pero no existe el documento users/${credential.user.uid} en Firestore)`,
        };
      }
      if (!profile.active) {
        await signOut(auth);
        return {
          success: false,
          message: `${GENERIC_LOGIN_ERROR} (debug: el perfil existe pero active=false)`,
        };
      }

      return { success: true, user: toPublicUser(credential.user.uid, profile) };
    } catch (err) {
      // Si ya se inició sesión en Firebase Auth pero algo después falló
      // (ej. no se pudo leer el perfil por reglas de Firestore no
      // publicadas), antes se quedaba una sesión "a medias" sin cerrar,
      // y la próxima carga de la app se quedaba pegada en "Cargando...".
      // Ahora siempre se cierra esa sesión parcial antes de reportar error.
      if (signedIn) {
        console.error('FirebaseAuthService.login: falló tras autenticar, cerrando sesión parcial:', err);
        await signOut(auth).catch(() => {});
      }
      const rawMessage = err instanceof Error ? err.message : String(err);
      const code = (err as { code?: string })?.code;
      // TEMPORAL — modo diagnóstico: se agrega el error real entre
      // paréntesis para poder ver la causa desde el celular sin consola de
      // desarrollador. Quitar el "(debug: ...)" apenas quede resuelto —
      // dejarlo en producción filtra detalles internos innecesarios.
      return {
        success: false,
        message: `${GENERIC_LOGIN_ERROR} (debug: ${code ? `[${code}] ` : ''}${rawMessage})`,
      };
    }
  }

  async logout(): Promise<void> {
    await signOut(auth);
  }

  async getCurrentUser(): Promise<PublicUser | null> {
    return new Promise((resolve) => {
      const unsubscribe = onAuthStateChanged(
        auth,
        async (firebaseUser) => {
          unsubscribe();
          if (!firebaseUser) {
            resolve(null);
            return;
          }
          try {
            const profile = await fetchProfile(firebaseUser.uid);
            if (!profile || !profile.active) {
              resolve(null);
              return;
            }
            resolve(toPublicUser(firebaseUser.uid, profile));
          } catch (err) {
            // Antes, si fetchProfile fallaba (ej. reglas de Firestore no
            // publicadas todavía), esta promesa nunca se resolvía y la
            // pantalla se quedaba en "Cargando..." para siempre. Ahora se
            // resuelve como "sin sesión" y se loguea el motivo real.
            console.error('FirebaseAuthService.getCurrentUser: fetchProfile falló:', err);
            resolve(null);
          }
        },
        (err) => {
          // onAuthStateChanged también puede fallar (ej. dominio no
          // autorizado, configuración de Firebase incompleta). Mismo
          // arreglo: nunca dejar la promesa colgada.
          console.error('FirebaseAuthService.getCurrentUser: onAuthStateChanged falló:', err);
          resolve(null);
        }
      );
    });
  }

  async createUser(input: NewUserInput, createdBy: string): Promise<AuthResult> {
    const res = await authFetch('/api/auth/create-user', { input, createdBy });
    return res.json();
  }

  async listUsers(): Promise<PublicUser[]> {
    const snap = await getDocs(collection(db, 'users'));
    return snap.docs.map((d) => toPublicUser(d.id, d.data() as UserProfileDoc));
  }

  async setUserActive(userId: string, active: boolean): Promise<{ success: boolean; message?: string }> {
    const res = await authFetch('/api/auth/set-active', { userId, active });
    return res.json();
  }

  async adminResetPassword(userId: string, newPassword: string): Promise<{ success: boolean; message?: string }> {
    const res = await authFetch('/api/auth/reset-password', { userId, newPassword });
    return res.json();
  }

  async changeOwnPassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<{ success: boolean; message?: string }> {
    if (newPassword.length < 6) {
      return { success: false, message: 'La nueva contraseña debe tener al menos 6 caracteres.' };
    }
    const firebaseUser = auth.currentUser;
    if (!firebaseUser || firebaseUser.uid !== userId || !firebaseUser.email) {
      return { success: false, message: 'No hay sesión activa.' };
    }

    try {
      const credential = EmailAuthProvider.credential(firebaseUser.email, currentPassword);
      await reauthenticateWithCredential(firebaseUser, credential);
      await updatePassword(firebaseUser, newPassword);
      return { success: true };
    } catch {
      return { success: false, message: 'La contraseña actual no es correcta.' };
    }
  }

  async getSecurityQuestion(
    username: string
  ): Promise<{ success: boolean; question?: string; message?: string }> {
    const res = await fetch('/api/auth/security-question', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username }),
    });
    return res.json();
  }

  async resetPasswordWithSecurityAnswer(
    username: string,
    answer: string,
    newPassword: string
  ): Promise<{ success: boolean; message?: string }> {
    const res = await fetch('/api/auth/reset-with-security-answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, answer, newPassword }),
    });
    return res.json();
  }
}

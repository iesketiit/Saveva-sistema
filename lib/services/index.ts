import { PmsDataService } from './types';
import { LocalStorageDataService } from './local-storage-service';
import { AuthService } from './auth-types';
import { LocalAuthService } from './local-auth-service';

/**
 * Instancia activa del servicio de datos para toda la app.
 *
 * Hoy: LocalStorageDataService (localStorage del navegador).
 * Fase 3: se reemplaza por una FirebaseDataService que implemente la misma
 * interfaz PmsDataService — el resto de la app (PmsContext, componentes)
 * no necesita cambiar ni una línea.
 */
export const dataService: PmsDataService = new LocalStorageDataService();

/**
 * Instancia activa del servicio de autenticación.
 *
 * Hoy: LocalAuthService (localStorage + hashing SHA-256 en el navegador).
 * Fase 3: se reemplaza por una FirebaseAuthService — AuthContext y los
 * componentes de login/usuarios no necesitan cambiar.
 */
export const authService: AuthService = new LocalAuthService();

export type { PmsDataService };
export type { AuthService, NewUserInput } from './auth-types';

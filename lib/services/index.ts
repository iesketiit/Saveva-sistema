import { PmsDataService } from './types';
import { LocalStorageDataService } from './local-storage-service';
import { FirestoreDataService } from './firestore-data-service';
import { AuthService } from './auth-types';
import { LocalAuthService } from './local-auth-service';
import { FirebaseAuthService } from './firebase-auth-service';

/**
 * Fase 3: la app ahora corre sobre Firebase (Auth + Firestore) por defecto.
 * Las implementaciones locales (LocalStorageDataService, LocalAuthService)
 * se conservan en el repo por si necesitas volver a modo 100% local para
 * probar algo sin tocar datos reales — para eso, define
 * NEXT_PUBLIC_USE_LOCAL_BACKEND=true en tu entorno.
 */
const useLocalBackend = process.env.NEXT_PUBLIC_USE_LOCAL_BACKEND === 'true';

export const dataService: PmsDataService = useLocalBackend
  ? new LocalStorageDataService()
  : new FirestoreDataService();

export const authService: AuthService = useLocalBackend
  ? new LocalAuthService()
  : new FirebaseAuthService();

export type { PmsDataService };
export type { AuthService, NewUserInput } from './auth-types';

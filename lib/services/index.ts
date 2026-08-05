import { PmsDataService } from './types';
import { LocalStorageDataService } from './local-storage-service';

/**
 * Instancia activa del servicio de datos para toda la app.
 *
 * Hoy: LocalStorageDataService (localStorage del navegador).
 * Fase 3: se reemplaza por una FirebaseDataService que implemente la misma
 * interfaz PmsDataService — el resto de la app (PmsContext, componentes)
 * no necesita cambiar ni una línea.
 */
export const dataService: PmsDataService = new LocalStorageDataService();

export type { PmsDataService };

/**
 * Capa de servicios de datos.
 *
 * PmsContext (y en general cualquier parte de la app) nunca debe llamar
 * directamente a localStorage, IndexedDB, o un SDK de base de datos.
 * Todo pasa por esta interfaz. Así, conectar Firebase (Fase 3) es cuestión
 * de escribir una nueva implementación de PmsDataService y cambiar el punto
 * de creación en lib/services/index.ts — nada más en la app necesita tocarse.
 */
export interface PmsDataService {
  /** Carga y parsea un valor JSON guardado bajo `key`. null si no existe o falla el parseo. */
  loadJSON<T>(key: string): Promise<T | null>;
  /** Guarda `value` serializado como JSON bajo `key`. */
  saveJSON<T>(key: string, value: T): Promise<void>;

  /** Carga un valor de texto plano guardado bajo `key`. null si no existe. */
  loadString(key: string): Promise<string | null>;
  /** Guarda un valor de texto plano bajo `key`. */
  saveString(key: string, value: string): Promise<void>;
}

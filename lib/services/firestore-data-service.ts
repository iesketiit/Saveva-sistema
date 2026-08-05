import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { PmsDataService } from './types';

/**
 * Implementación de PmsDataService respaldada por Firestore.
 *
 * Mantiene exactamente la misma semántica clave→valor que
 * LocalStorageDataService: cada `key` (p. ej. 'saveva_rooms',
 * 'saveva_guests', 'saveva_theme') se guarda como un documento propio en la
 * colección `pms_state`, con el valor completo serializado dentro del campo
 * `value`. Así PmsContext no necesita saber nada de Firestore ni cambiar
 * una sola línea.
 *
 * Requiere que el usuario tenga sesión iniciada (ver reglas de seguridad en
 * firestore.rules) — por eso PmsContext solo debe cargar/guardar una vez que
 * AuthContext confirmó que hay un usuario autenticado.
 */
const COLLECTION = 'pms_state';

export class FirestoreDataService implements PmsDataService {
  async loadJSON<T>(key: string): Promise<T | null> {
    try {
      const snap = await getDoc(doc(db, COLLECTION, key));
      if (!snap.exists()) return null;
      const data = snap.data();
      return (data?.value ?? null) as T | null;
    } catch {
      return null;
    }
  }

  async saveJSON<T>(key: string, value: T): Promise<void> {
    try {
      await setDoc(doc(db, COLLECTION, key), {
        value,
        updatedAt: new Date().toISOString(),
      });
    } catch {
      // Falla silenciosa, mismo comportamiento que LocalStorageDataService
      // (p. ej. sin conexión momentánea). PmsContext reintentará en el
      // próximo cambio de estado.
    }
  }

  async loadString(key: string): Promise<string | null> {
    try {
      const snap = await getDoc(doc(db, COLLECTION, key));
      if (!snap.exists()) return null;
      const data = snap.data();
      return typeof data?.value === 'string' ? data.value : null;
    } catch {
      return null;
    }
  }

  async saveString(key: string, value: string): Promise<void> {
    try {
      await setDoc(doc(db, COLLECTION, key), {
        value,
        updatedAt: new Date().toISOString(),
      });
    } catch {
      // Ignorado silenciosamente, igual que LocalStorageDataService.
    }
  }
}

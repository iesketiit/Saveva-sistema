import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  runTransaction,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/lib/firebase/client';

/**
 * Fase 2: reemplaza lib/storage-service.ts... perdón, lib/services/
 * firestore-data-service.ts (el que guardaba TODO un array como un solo
 * documento en `pms_state/{key}`).
 *
 * Con ese diseño, dos sesiones abiertas a la vez (dos pestañas, dos
 * dispositivos, o una pestaña vieja sin recargar) terminaban pisándose el
 * trabajo: cada una guardaba el array COMPLETO que tenía en memoria, así
 * que la que guardaba de último borraba los cambios de la otra — así se
 * perdieron pagos y check-ins reales.
 *
 * Este archivo hace dos cosas distintas de las que dependía ese diseño:
 *
 *  1. Cada registro (una habitación, una reserva, un pago...) es su propio
 *     documento de Firestore — nunca un elemento dentro de un array
 *     guardado como blob. Los cambios de una sesión no pueden pisar los de
 *     otra sobre un registro que no tocaron.
 *
 *  2. `subscribeToCollection` usa `onSnapshot`: la app ya no "carga una vez
 *     al iniciar sesión", sino que escucha cambios en vivo. Si otra sesión
 *     agrega un pago, tu pantalla lo ve solo, sin recargar.
 *
 * Para casos donde SÍ hay riesgo real de que dos sesiones escriban el
 * mismo campo del mismo documento casi al mismo tiempo (el caso más
 * sensible: dos pagos al saldo de una misma reserva), no alcanza con
 * "documento por registro" — hace falta una transacción de Firestore para
 * que el segundo escritor vea el resultado del primero antes de calcular
 * el suyo. Ver `applyPaymentToReservation` más abajo.
 */

export type Unsub = Unsubscribe;

/** Escucha en tiempo real una colección completa; llama a onData con la
 * lista actualizada cada vez que algo cambia (en esta sesión o en
 * cualquier otra). Devuelve la función para cancelar la suscripción. */
export function subscribeToCollection<T>(
  collectionName: string,
  onData: (items: T[]) => void,
  onError?: (err: unknown) => void
): Unsub {
  return onSnapshot(
    collection(db, collectionName),
    (snap) => {
      const items = snap.docs.map((d) => d.data() as T);
      onData(items);
    },
    (err) => {
      // No borramos el estado local ante un error de red momentáneo — se
      // mantiene lo último que se vio hasta que la conexión se recupere y
      // Firestore vuelva a emitir.
      onError?.(err);
    }
  );
}

/** Crea o reemplaza por completo un documento (usa `item.id` como ID). */
export async function setDocument<T extends { id: string }>(
  collectionName: string,
  item: T
): Promise<void> {
  await setDoc(doc(db, collectionName, item.id), item as Record<string, unknown>);
}

/** Actualiza solo los campos indicados de un documento existente. */
export async function updateDocument(
  collectionName: string,
  id: string,
  patch: Record<string, unknown>
): Promise<void> {
  await updateDoc(doc(db, collectionName, id), patch);
}

export async function deleteDocument(collectionName: string, id: string): Promise<void> {
  await deleteDoc(doc(db, collectionName, id));
}

export interface PmsSettings {
  theme?: 'light' | 'dark';
  language?: 'es' | 'en';
  notifLastGen?: string | null;
}

const SETTINGS_DOC = 'global';

export async function getSettings(): Promise<PmsSettings | null> {
  const snap = await getDoc(doc(db, 'pms_settings', SETTINGS_DOC));
  return snap.exists() ? (snap.data() as PmsSettings) : null;
}

export async function saveSettings(patch: PmsSettings): Promise<void> {
  await setDoc(doc(db, 'pms_settings', SETTINGS_DOC), patch, { merge: true });
}

export interface BulkOp {
  type: 'set' | 'update' | 'delete';
  collection: string;
  id: string;
  data?: Record<string, unknown>;
}

/** Ejecuta varias escrituras en una o más operaciones atómicas por lotes
 * (Firestore permite máximo 500 operaciones por batch, por eso se parte en
 * grupos). Se usa para la "zona de peligro" (reinicio del sistema), donde
 * se tocan muchos documentos de golpe. */
export async function bulkWrite(ops: BulkOp[]): Promise<void> {
  const CHUNK = 450;
  for (let i = 0; i < ops.length; i += CHUNK) {
    const batch = writeBatch(db);
    for (const op of ops.slice(i, i + CHUNK)) {
      const ref = doc(db, op.collection, op.id);
      if (op.type === 'delete') batch.delete(ref);
      else if (op.type === 'set') batch.set(ref, (op.data ?? {}) as Record<string, unknown>);
      else batch.update(ref, (op.data ?? {}) as Record<string, unknown>);
    }
    await batch.commit();
  }
}

/**
 * Aplica un pago al saldo de una reserva de forma atómica.
 *
 * Por qué hace falta esto y no un simple `updateDocument`: si dos personas
 * registran un pago a la misma reserva casi al mismo tiempo desde dos
 * sesiones distintas, cada una parte del `paidAmount` que tenía cargado en
 * memoria (que puede estar unos segundos desactualizado) y calcula el
 * nuevo total sumándole SU pago. Si las dos escriben con `updateDoc`
 * normal, la segunda escritura pisa a la primera con un cálculo que nunca
 * tuvo en cuenta el pago que acababa de entrar — el resultado final
 * refleja solo un pago, no los dos, aunque ambos se hayan guardado "bien".
 *
 * `runTransaction` evita esto: lee el valor de `paidAmount` DENTRO de la
 * transacción (el más reciente en ese instante) y, si otra transacción
 * concurrente cambió el documento mientras tanto, Firestore reintenta
 * automáticamente con el valor nuevo. El resultado es siempre la suma de
 * TODOS los pagos, sin importar el orden o la simultaneidad.
 */
export async function applyPaymentToReservation(
  reservationId: string,
  amount: number
): Promise<{ paidAmount: number; pendingAmount: number } | null> {
  const resRef = doc(db, 'reservations', reservationId);
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(resRef);
    if (!snap.exists()) return null;
    const data = snap.data() as { paidAmount: number; totalAmount: number };
    const paidAmount = (data.paidAmount || 0) + amount;
    const pendingAmount = Math.max(0, (data.totalAmount || 0) - paidAmount);
    tx.update(resRef, { paidAmount, pendingAmount });
    return { paidAmount, pendingAmount };
  });
}

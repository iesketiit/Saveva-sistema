import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';

/**
 * MIGRACIÓN Fase 1 → Fase 2: de "un blob por colección" a "un documento
 * Firestore por registro".
 *
 * Problema que arregla: antes, PmsContext cargaba cada colección completa
 * como un solo documento en `pms_state/{key}` (p. ej. `pms_state/saveva_rooms`
 * con TODAS las habitaciones dentro de un array), y guardaba el array
 * completo en cada cambio. Si dos sesiones (dos pestañas, dos dispositivos,
 * o una pestaña vieja sin recargar) estaban abiertas a la vez, la que
 * guardaba de último sobrescribía TODO el trabajo de la otra — así se
 * perdieron los pagos y check-ins reportados.
 *
 * Esta ruta copia cada elemento de esos arrays a su propia colección
 * (`rooms/{roomId}`, `guests/{guestId}`, etc.), usando el mismo `id` que ya
 * tenía cada registro como ID del documento. Es de solo LECTURA sobre los
 * datos viejos — no borra `pms_state`, así que sirve como respaldo hasta
 * confirmar que todo quedó bien.
 *
 * Es idempotente: se puede correr varias veces sin duplicar nada, porque
 * usa `set()` con el mismo ID (sobrescribe, no duplica).
 *
 * Uso: una sola vez, después de desplegar este cambio,
 *   https://TU-DOMINIO/api/setup/migrate-to-collections?secret=EL_VALOR_DE_SETUP_SECRET
 *
 * Requiere la misma variable de entorno SETUP_SECRET que ya usas para
 * /api/setup/seed.
 */

// key en pms_state -> nombre de la nueva colección. Todo lo que es un
// array de registros con su propio `id` pasa por acá.
const ARRAY_COLLECTIONS: Record<string, string> = {
  saveva_rooms: 'rooms',
  saveva_guests: 'guests',
  saveva_reservations: 'reservations',
  saveva_payments: 'payments',
  saveva_cleaning_tasks: 'cleaningTasks',
  saveva_audit_logs: 'auditLogs',
  saveva_notifications: 'notifications',
  saveva_cash_shifts: 'cashShifts',
};

export async function GET(req: NextRequest) {
  const secret = req.nextUrl.searchParams.get('secret');
  if (!process.env.SETUP_SECRET || secret !== process.env.SETUP_SECRET) {
    return NextResponse.json({ success: false, message: 'No autorizado.' }, { status: 401 });
  }

  const db = adminDb();
  const results: string[] = [];

  try {
    // 1) Colecciones de registros (rooms, guests, reservations, ...)
    for (const [oldKey, newCollection] of Object.entries(ARRAY_COLLECTIONS)) {
      const snap = await db.collection('pms_state').doc(oldKey).get();
      if (!snap.exists) {
        results.push(`${oldKey}: no existía en pms_state, se omite.`);
        continue;
      }
      const arr = (snap.data()?.value ?? []) as Array<{ id?: string }>;
      if (!Array.isArray(arr) || arr.length === 0) {
        results.push(`${oldKey}: array vacío, nada que migrar.`);
        continue;
      }

      let batch = db.batch();
      let opsInBatch = 0;
      let migrated = 0;

      for (const item of arr) {
        if (!item?.id) {
          results.push(`${oldKey}: se encontró un registro sin \`id\`, se omitió (revisar manualmente).`);
          continue;
        }
        batch.set(db.collection(newCollection).doc(item.id), item);
        opsInBatch++;
        migrated++;

        // Firestore permite máximo 500 operaciones por batch.
        if (opsInBatch === 450) {
          await batch.commit();
          batch = db.batch();
          opsInBatch = 0;
        }
      }
      if (opsInBatch > 0) await batch.commit();

      results.push(`${oldKey} → ${newCollection}: ${migrated} registro(s) migrado(s).`);
    }

    // 2) Configuración global (tema, idioma, última fecha de notificaciones
    // generadas). Esto es de bajo riesgo de colisión (cambia poco y no es
    // información operativa), así que se queda como un único documento.
    const [themeSnap, langSnap, notifGenSnap] = await Promise.all([
      db.collection('pms_state').doc('saveva_theme').get(),
      db.collection('pms_state').doc('saveva_lang').get(),
      db.collection('pms_state').doc('saveva_notif_last_gen').get(),
    ]);
    await db
      .collection('pms_settings')
      .doc('global')
      .set(
        {
          theme: themeSnap.exists ? themeSnap.data()?.value ?? 'light' : 'light',
          language: langSnap.exists ? langSnap.data()?.value ?? 'es' : 'es',
          notifLastGen: notifGenSnap.exists ? notifGenSnap.data()?.value ?? null : null,
        },
        { merge: true }
      );
    results.push('pms_settings/global: tema/idioma/notifLastGen migrados.');

    return NextResponse.json({
      success: true,
      message:
        'Migración completa. Los datos viejos en pms_state NO se borraron (quedan como respaldo) — ' +
        'bórralos manualmente solo después de confirmar que la app nueva funciona bien con las colecciones nuevas.',
      results,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : 'Error desconocido durante la migración.',
        results,
      },
      { status: 500 }
    );
  }
}

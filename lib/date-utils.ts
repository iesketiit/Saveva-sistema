// ---------------------------------------------------------------------------
// Utilidades de fecha en ZONA HORARIA LOCAL.
// ---------------------------------------------------------------------------
// Bug que arregla este archivo:
// En toda la app se usaba `new Date().toISOString().split('T')[0]` para
// saber la fecha de "hoy", y `new Date('2026-08-09')` para leer una fecha
// guardada como texto (checkIn / checkOut).
//
// `toISOString()` SIEMPRE convierte a UTC. Si el hostal opera en una zona
// horaria detrás de UTC (Colombia = UTC-5), cualquier hora local pasadas
// las 7:00 p.m. ya cae en el día siguiente en UTC — es decir, "hoy" se
// calculaba mal justo en las horas de más movimiento en recepción (tarde/
// noche).
//
// Al mismo tiempo, `new Date('YYYY-MM-DD')` interpreta el texto como
// medianoche UTC, y luego `.getDate()/.getMonth()` lo vuelven a convertir a
// hora LOCAL para leerlo — en Colombia eso resta un día. Con las dos cosas
// pasando a la vez, las comparaciones de "¿esta reserva es hoy?" quedaban
// desalineadas en varias pantallas (Dashboard, Mapa, Calendario, Reportes),
// dando la sensación de que el check-in "siempre es hoy".
//
// Estas funciones trabajan siempre con la fecha/hora LOCAL del dispositivo,
// sin pasar por UTC en ningún momento.

/** Fecha de HOY como texto YYYY-MM-DD, en hora local (no UTC). */
export function getTodayStr(): string {
  return toDateStr(new Date());
}

/** Convierte un objeto Date a texto YYYY-MM-DD usando sus componentes locales. */
export function toDateStr(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Convierte un texto YYYY-MM-DD a un objeto Date anclado a medianoche LOCAL
 * (en vez de medianoche UTC, que es lo que hace `new Date('YYYY-MM-DD')`).
 * Úsala en vez de `new Date(checkInStr)` cuando necesites leer año/mes/día.
 */
export function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

/** Suma N días (por defecto 1) a una fecha en formato YYYY-MM-DD, en local. */
export function addDaysToDateStr(dateStr: string, days = 1): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return toDateStr(d);
}

import { Room, Reservation, RoomType } from '@/types/pms';

// Habitaciones de ocupación exclusiva: si se reservan, quedan bloqueadas
// por completo aunque solo se hospede 1 persona (no se comparten cupos).
// El resto de los tipos son compartidos: se pueden seguir reservando cupos
// individuales hasta llegar a la capacidad total de la habitación.
export const EXCLUSIVE_ROOM_TYPES: RoomType[] = ['Sencilla', 'Matrimonial'];

export function isExclusiveRoomType(type: RoomType): boolean {
  return EXCLUSIVE_ROOM_TYPES.includes(type);
}

function rangesOverlap(aIn: string, aOut: string, bIn: string, bOut: string): boolean {
  return new Date(aIn).getTime() < new Date(bOut).getTime() && new Date(aOut).getTime() > new Date(bIn).getTime();
}

// Reservas activas (no canceladas) de una habitación que se cruzan con un
// rango de fechas dado.
export function getOverlappingReservations(
  roomId: string,
  checkIn: string,
  checkOut: string,
  reservations: Reservation[],
  excludeReservationId?: string
): Reservation[] {
  return reservations.filter(
    (r) =>
      r.roomId === roomId &&
      r.id !== excludeReservationId &&
      r.status !== 'cancelada' &&
      r.status !== 'finalizada' &&
      rangesOverlap(checkIn, checkOut, r.checkIn, r.checkOut)
  );
}

// Cupos disponibles de una habitación para un rango de fechas dado. En tipos
// exclusivos (Sencilla / Matrimonial), cualquier reserva cruzada deja la
// habitación en 0 cupos, sin importar cuántas personas se hospeden.
export function getAvailableCapacity(
  room: Room,
  checkIn: string,
  checkOut: string,
  reservations: Reservation[],
  excludeReservationId?: string
): number {
  const overlapping = getOverlappingReservations(room.id, checkIn, checkOut, reservations, excludeReservationId);
  if (isExclusiveRoomType(room.type)) {
    return overlapping.length > 0 ? 0 : room.capacity;
  }
  const occupiedGuests = overlapping.reduce((sum, r) => sum + r.guestsCount, 0);
  return Math.max(0, room.capacity - occupiedGuests);
}

// Cupos ocupados en este momento, según las reservas activas actuales
// (confirmada u ocupada) — usado para mostrar el estado de la habitación en
// Mapa y Habitaciones sin tener que cruzar fechas exactas.
export function getCurrentOccupiedGuests(room: Room, reservations: Reservation[]): number {
  const active = reservations.filter(
    (r) => r.roomId === room.id && (r.status === 'confirmada' || r.status === 'ocupada')
  );
  if (active.length === 0) return 0;
  if (isExclusiveRoomType(room.type)) return room.capacity;
  return Math.min(room.capacity, active.reduce((sum, r) => sum + r.guestsCount, 0));
}

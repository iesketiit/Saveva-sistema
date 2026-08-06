export type RoomState =
  | 'disponible'
  | 'reservada'
  | 'ocupada'
  | 'checkin_hoy'
  | 'checkout_hoy'
  | 'pendiente_limpieza'
  | 'limpia'
  | 'mantenimiento'
  | 'fumigacion'
  | 'uso_interno'
  | 'fuera_de_servicio';

export type House = 'CASA_BLANCA' | 'CASA_AMARILLA';

// Tipos reales existentes en la distribución física de Hostal Saveva.
// No agregar tipos nuevos sin confirmar que corresponden a una habitación real.
export type RoomType =
  | 'Camarote'
  | 'Sencilla'
  | 'Matrimonial'
  | 'Sencilla + Sofá Cama'
  | 'Semi Matrimonial + Sofá Cama'
  | 'Matrimonial + Sofá'
  | 'Apartaestudio'
  | 'Uso Interno';

export interface Room {
  id: string;
  number: string;
  casa: House;
  type: RoomType;
  capacity: number;
  // null = precio aún no configurado por el Administrador.
  pricePerNight: number | null;
  status: RoomState;
  notes: string;
  photoUrl?: string;
  features: string[];
  // Información física fija — NO debe modificarse desde la UI de edición.
  // false únicamente para la Habitación 6 (uso interno del dueño).
  bookable: boolean;
  // true para las 22 habitaciones precargadas del hostal real.
  // Protege contra eliminación accidental; una habitación con fixed:true
  // no puede eliminarse desde RoomsView.
  fixed: boolean;
}

export interface Guest {
  id: string;
  name: string;
  surname: string;
  passport: string; // Documento o Pasaporte
  nationality: string;
  phone: string;
  email: string;
  whatsapp?: string;
  dob?: string;
  notes?: string;
  photoUrl?: string;
  passportDocUrl?: string;
  totalStays: number;
  createdAt: string;
}

export type BookingChannel = 'Directo' | 'Booking.com' | 'Airbnb' | 'Hostelworld' | 'Expedia';

export type PaymentMethod =
  | 'Efectivo'
  | 'Transferencia'
  | 'Nequi / Daviplata'
  | 'Tarjeta'
  | 'Tarjeta (Datáfono)'
  | 'Dólares USD'
  | 'PayPal'
  | 'Pendiente'
  | 'Otro';

export type ReservationStatus = 'confirmada' | 'ocupada' | 'finalizada' | 'cancelada';

export interface PaymentRecord {
  id: string;
  bookingId?: string;
  reservationId?: string;
  type: 'ingreso' | 'egreso';
  amount: number;
  date: string;
  method: PaymentMethod;
  receptionist?: string;
  recordedBy: string;
  notes?: string;
}

export interface CashShift {
  id: string;
  openedAt: string; // ISO datetime
  closedAt?: string; // ISO datetime
  openedBy: string;
  closedBy?: string;
  status: 'abierto' | 'cerrado';
  totalIngresos: number;
  totalEgresos: number;
  balance: number;
  autoClosed?: boolean; // true si se cerró solo por el corte automático de medianoche
  notes?: string;
}

export interface Reservation {
  id: string;
  code: string;
  roomId: string;
  guestId: string;
  guestName: string;
  guestPassport: string;
  guestPhone: string;
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  nights: number;
  guestsCount: number;
  pricePerNight: number;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  channel: BookingChannel;
  status: ReservationStatus;
  notes?: string;
  receptionist: string;
  checkInTime?: string;
  checkOutTime?: string;
  createdAt: string;
}

export type HousekeepingStatus = 'pendiente' | 'en_limpieza' | 'lista' | 'disponible';

export interface CleaningTask {
  id: string;
  roomId: string;
  house: House;
  roomNumber: string;
  status: HousekeepingStatus;
  assignedTo?: string;
  notes?: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  entity: 'reserva' | 'habitacion' | 'huesped' | 'pago' | 'limpieza' | 'sistema';
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'checkin' | 'checkout' | 'limpieza' | 'pago' | 'fumigacion' | 'reserva';
  timestamp: string;
  read: boolean;
  linkTab?: string;
  // Si la notificación corresponde a una reserva puntual (checkin, checkout,
  // pago), permite abrir WhatsApp directo con esa reserva ya seleccionada
  // en vez de que la recepcionista tenga que buscarla manualmente.
  reservationId?: string;
}

export type UserRole = 'admin' | 'recepcion';
export type Language = 'es' | 'en';

export type DocumentCategory =
  | 'cedula_pasaporte'
  | 'comprobante_pago'
  | 'contrato'
  | 'documento_pdf';

export interface PmsDocument {
  id: string;
  entityType: 'huesped' | 'reserva' | 'pago' | 'general';
  entityId: string;
  category: DocumentCategory;
  name: string;
  size: number;
  type: string;
  fileUrl: string;
  uploadedAt: string;
  notes?: string;
}

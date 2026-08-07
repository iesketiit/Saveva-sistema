'use client';

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { increment, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { getTodayStr } from '@/lib/date-utils';
import {
  Room,
  Guest,
  Reservation,
  CleaningTask,
  AuditLog,
  NotificationItem,
  UserRole,
  Language,
  RoomState,
  HousekeepingStatus,
  PaymentMethod,
  PaymentRecord,
  CashShift,
} from '@/types/pms';
import { INITIAL_ROOMS } from '@/lib/pms-initial-data';
import {
  subscribeToCollection,
  setDocument,
  updateDocument,
  deleteDocument,
  getSettings,
  saveSettings,
  applyPaymentToReservation,
  bulkWrite,
  BulkOp,
} from '@/lib/services/realtime-store';
import { getAvailableCapacity, isExclusiveRoomType } from '@/lib/room-availability';
import { useAuth } from '@/context/AuthContext';

interface PmsContextType {
  // State
  rooms: Room[];
  guests: Guest[];
  reservations: Reservation[];
  cleaningTasks: CleaningTask[];
  payments: PaymentRecord[];
  auditLogs: AuditLog[];
  notifications: NotificationItem[];
  currentRole: UserRole;
  language: Language;
  theme: 'light' | 'dark';
  activeTab: string;

  // State setters & Actions
  setActiveTab: (tab: string) => void;
  setLanguage: (lang: Language) => void;
  setTheme: (theme: 'light' | 'dark') => void;

  // Room Actions
  updateRoom: (room: Room) => void;
  updateRoomStatus: (roomId: string, status: RoomState, notes?: string) => void;
  addRoom: (room: Omit<Room, 'id'>) => void;
  deleteRoom: (roomId: string) => void;

  // Guest Actions
  addGuest: (guest: Omit<Guest, 'id' | 'totalStays' | 'createdAt'>) => Guest;
  updateGuest: (guest: Guest) => void;
  deleteGuest: (guestId: string) => { success: boolean; message?: string };

  // Reservation Actions
  addReservation: (
    res: Omit<Reservation, 'id' | 'code' | 'totalAmount' | 'pendingAmount' | 'createdAt'>
  ) => { success: boolean; message?: string; reservation?: Reservation };
  updateReservation: (res: Reservation) => void;
  deleteReservation: (id: string) => void;
  checkAvailability: (
    roomId: string,
    checkIn: string,
    checkOut: string,
    excludeBookingId?: string,
    guestsToAdd?: number
  ) => boolean;

  // Workflows
  performCheckIn: (reservationId: string, receptionist?: string, notes?: string) => void;
  performCheckOut: (reservationId: string, receptionist?: string, notes?: string) => void;
  updateCleaningStatus: (taskId: string, status: HousekeepingStatus, assignedTo?: string) => void;
  addPayment: (
    paymentOrBookingId: Omit<PaymentRecord, 'id'> | string,
    amount?: number,
    method?: PaymentMethod,
    receptionist?: string,
    notes?: string
  ) => PaymentRecord;

  // System & Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addAuditLog: (action: string, details: string, entity: AuditLog['entity']) => void;

  // Danger zone: deja todas las habitaciones fijas disponibles y sin precio
  // (salvo la 6, uso interno), y borra huéspedes, reservas, pagos, tareas de
  // limpieza y notificaciones. No borra usuarios ni la bitácora de auditoría.
  resetSystemData: () => void;

  // Turno de Caja
  cashShifts: CashShift[];
  currentCashShift: CashShift | null;
  openCashShift: (openedBy?: string) => void;
  closeCashShift: (closedBy?: string, notes?: string) => void;

  // Search
  globalQuery: string;
  setGlobalQuery: (query: string) => void;
}

// Suma ingresos/egresos registrados dentro de un rango de fecha/hora dado
// (usado tanto para cerrar un turno manualmente como para el auto-cierre).
function paymentsForShift(payments: PaymentRecord[], fromISO: string, toISO: string) {
  const from = new Date(fromISO).getTime();
  const to = new Date(toISO).getTime();
  let ingresos = 0;
  let egresos = 0;
  payments.forEach((p) => {
    const t = new Date(p.date).getTime();
    if (t >= from && t <= to) {
      if (p.type === 'ingreso') ingresos += p.amount;
      else egresos += p.amount;
    }
  });
  return { ingresos, egresos };
}

const PmsContext = createContext<PmsContextType | undefined>(undefined);

export const PmsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Arranca con las 22 habitaciones fijas del hostal como placeholder —
  // solo para que la pantalla no aparezca vacía el primer instante mientras
  // llega el primer snapshot de Firestore; en cuanto llega, se reemplaza
  // por los datos reales (con sus precios/estados actuales).
  const [rooms, setRooms] = useState<Room[]>(INITIAL_ROOMS);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [cleaningTasks, setCleaningTasks] = useState<CleaningTask[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [cashShifts, setCashShifts] = useState<CashShift[]>([]);

  // El rol activo viene de la sesión autenticada (AuthContext), no de un
  // toggle local. Mientras carga la sesión o si por algún motivo no hay
  // usuario, se asume el rol menos privilegiado.
  const { currentUser } = useAuth();
  const currentRole: UserRole = currentUser?.role ?? 'recepcion';

  const [language, setLanguageState] = useState<Language>('es');
  const [theme, setThemeState] = useState<'light' | 'dark'>('light');

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [globalQuery, setGlobalQuery] = useState<string>('');
  const [isLoaded, setIsLoaded] = useState(false);

  // Refs "espejo" del estado más reciente. Existen SOLO para que los
  // intervalos (auto-cierre de caja, recálculo de estados por fecha) y las
  // funciones que arman objetos nuevos (p. ej. addReservation) siempre lean
  // el valor más actual sin tener que reconstruir el efecto/interval en
  // cada cambio — evitan "closures viejos" sin meter rooms/reservations
  // como dependencia de cada useEffect.
  const roomsRef = useRef<Room[]>([]);
  const guestsRef = useRef<Guest[]>([]);
  const reservationsRef = useRef<Reservation[]>([]);
  const cleaningTasksRef = useRef<CleaningTask[]>([]);
  const paymentsRef = useRef<PaymentRecord[]>([]);
  const notificationsRef = useRef<NotificationItem[]>([]);
  const cashShiftsRef = useRef<CashShift[]>([]);
  useEffect(() => { roomsRef.current = rooms; }, [rooms]);
  useEffect(() => { guestsRef.current = guests; }, [guests]);
  useEffect(() => { reservationsRef.current = reservations; }, [reservations]);
  useEffect(() => { cleaningTasksRef.current = cleaningTasks; }, [cleaningTasks]);
  useEffect(() => { paymentsRef.current = payments; }, [payments]);
  useEffect(() => { notificationsRef.current = notifications; }, [notifications]);
  useEffect(() => { cashShiftsRef.current = cashShifts; }, [cashShifts]);

  // Suscripción en tiempo real: reemplaza el "cargar una vez al iniciar
  // sesión" de antes. Cada colección tiene su propio listener de Firestore
  // (onSnapshot); cualquier cambio — de esta sesión o de cualquier otra —
  // llega solo, sin recargar la página y sin que nadie tenga que volver a
  // guardar "todo" para reflejarlo.
  useEffect(() => {
    if (!currentUser) {
      setIsLoaded(false);
      return;
    }

    let cancelled = false;
    const pending = new Set([
      'rooms', 'guests', 'reservations', 'payments',
      'cleaningTasks', 'auditLogs', 'notifications', 'cashShifts', 'settings',
    ]);
    const markLoaded = (key: string) => {
      pending.delete(key);
      if (pending.size === 0 && !cancelled) setIsLoaded(true);
    };

    const unsubs = [
      subscribeToCollection<Room>('rooms', (items) => {
        // Saneo no destructivo heredado de la versión anterior: el hostal
        // no tiene agua caliente en ninguna habitación.
        const sanitized = items.map((r) =>
          r.features?.includes('Agua Caliente')
            ? { ...r, features: r.features.filter((f) => f !== 'Agua Caliente') }
            : r
        );
        setRooms(sanitized);
        markLoaded('rooms');
      }),
      subscribeToCollection<Guest>('guests', (items) => { setGuests(items); markLoaded('guests'); }),
      subscribeToCollection<Reservation>('reservations', (items) => { setReservations(items); markLoaded('reservations'); }),
      subscribeToCollection<PaymentRecord>('payments', (items) => { setPayments(items); markLoaded('payments'); }),
      subscribeToCollection<CleaningTask>('cleaningTasks', (items) => { setCleaningTasks(items); markLoaded('cleaningTasks'); }),
      subscribeToCollection<AuditLog>('auditLogs', (items) => { setAuditLogs(items); markLoaded('auditLogs'); }),
      subscribeToCollection<NotificationItem>('notifications', (items) => { setNotifications(items); markLoaded('notifications'); }),
      subscribeToCollection<CashShift>('cashShifts', (items) => { setCashShifts(items); markLoaded('cashShifts'); }),
    ];

    (async () => {
      try {
        const settings = await getSettings();
        if (cancelled) return;
        if (settings?.theme === 'dark' || settings?.theme === 'light') setThemeState(settings.theme);
        if (settings?.language === 'es' || settings?.language === 'en') setLanguageState(settings.language);
      } finally {
        markLoaded('settings');
      }
    })();

    return () => {
      cancelled = true;
      unsubs.forEach((u) => u());
    };
  }, [currentUser]);

  // Sync html element theme
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const setTheme = (t: 'light' | 'dark') => {
    setThemeState(t);
    if (currentUser) saveSettings({ theme: t });
  };
  const setLanguage = (l: Language) => {
    setLanguageState(l);
    if (currentUser) saveSettings({ language: l });
  };

  // Helper Audit Logger — escribe su propio documento; no depende de que
  // nadie más guarde nada.
  const addAuditLog = (action: string, details: string, entity: AuditLog['entity']) => {
    const newLog: AuditLog = {
      id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toLocaleString('es-CO'),
      userId: currentUser?.id || (currentRole === 'admin' ? 'usr-admin' : 'usr-rec'),
      userName: currentUser?.name || (currentRole === 'admin' ? 'Administrador' : 'Recepción'),
      action,
      details,
      entity,
    };
    setDocument('auditLogs', newLog);
  };

  // Availability Check (Prevents double booking)
  const checkAvailability = (
    roomId: string,
    checkIn: string,
    checkOut: string,
    excludeBookingId?: string,
    guestsToAdd = 1
  ): boolean => {
    const newIn = new Date(checkIn).getTime();
    const newOut = new Date(checkOut).getTime();
    if (newIn >= newOut) return false;

    const room = roomsRef.current.find((r) => r.id === roomId);
    if (!room) return false;

    const available = getAvailableCapacity(room, checkIn, checkOut, reservationsRef.current, excludeBookingId);
    return available >= guestsToAdd;
  };

  // Rooms CRUD
  const updateRoom = (updatedRoom: Room) => {
    setDocument('rooms', updatedRoom);
    addAuditLog('Edición de Habitación', `Modificada habitación ${updatedRoom.number} (${updatedRoom.casa})`, 'habitacion');
  };

  const updateRoomStatus = (roomId: string, status: RoomState, notes?: string) => {
    const room = roomsRef.current.find((r) => r.id === roomId);
    updateDocument('rooms', roomId, {
      status,
      notes: notes ? `${room?.notes || ''}. ${notes}` : room?.notes ?? '',
    });
    addAuditLog('Cambio Estado Habitación', `Habitación ${room?.number || roomId} cambió a ${status}`, 'habitacion');
  };

  const addRoom = (newRoomData: Omit<Room, 'id'>) => {
    const newRoom: Room = { ...newRoomData, id: `room-${Date.now()}` };
    setDocument('rooms', newRoom);
    addAuditLog('Nueva Habitación', `Creada habitación ${newRoom.number} en ${newRoom.casa}`, 'habitacion');
  };

  const deleteRoom = (roomId: string) => {
    const room = roomsRef.current.find((r) => r.id === roomId);
    deleteDocument('rooms', roomId);
    addAuditLog('Eliminar Habitación', `Eliminada habitación ${room?.number || roomId}`, 'habitacion');
  };

  // Guests CRUD
  const addGuest = (guestData: Omit<Guest, 'id' | 'totalStays' | 'createdAt'>): Guest => {
    const existing = guestsRef.current.find(
      (g) => g.passport.toLowerCase().trim() === guestData.passport.toLowerCase().trim()
    );
    if (existing) return existing;

    const newGuest: Guest = {
      ...guestData,
      id: `guest-${Date.now()}`,
      totalStays: 1,
      createdAt: getTodayStr(),
    };
    setDocument('guests', newGuest);
    addAuditLog('Nuevo Huésped', `Registrado huésped ${newGuest.name} ${newGuest.surname} (${newGuest.passport})`, 'huesped');
    return newGuest;
  };

  const updateGuest = (updatedGuest: Guest) => {
    setDocument('guests', updatedGuest);
    addAuditLog('Edición Huésped', `Actualizados datos de ${updatedGuest.name} ${updatedGuest.surname}`, 'huesped');
  };

  const deleteGuest = (guestId: string): { success: boolean; message?: string } => {
    const guest = guestsRef.current.find((g) => g.id === guestId);
    if (!guest) return { success: false, message: 'Huésped no encontrado.' };

    const hasActiveReservation = reservationsRef.current.some(
      (r) => r.guestId === guestId && (r.status === 'confirmada' || r.status === 'ocupada')
    );
    if (hasActiveReservation) {
      return {
        success: false,
        message: 'Este huésped tiene una reserva activa o en curso. Cancela o finaliza esa reserva antes de eliminarlo.',
      };
    }

    deleteDocument('guests', guestId);
    addAuditLog('Eliminar Huésped', `Eliminado huésped ${guest.name} ${guest.surname} (${guest.passport})`, 'huesped');
    return { success: true };
  };

  // Reservation CRUD
  const addReservation = (
    resData: Omit<Reservation, 'id' | 'code' | 'totalAmount' | 'pendingAmount' | 'createdAt'>
  ) => {
    const room = roomsRef.current.find((r) => r.id === resData.roomId);
    const isAvailable = checkAvailability(
      resData.roomId,
      resData.checkIn,
      resData.checkOut,
      undefined,
      resData.guestsCount
    );
    if (!isAvailable) {
      const available = room
        ? getAvailableCapacity(room, resData.checkIn, resData.checkOut, reservationsRef.current)
        : 0;
      return {
        success: false,
        message:
          available > 0
            ? `Esta habitación solo tiene ${available} cupo(s) disponible(s) en esas fechas (pediste ${resData.guestsCount}).`
            : '¡La habitación seleccionada NO está disponible en el rango de fechas elegido! (Prevención de Doble Reserva)',
      };
    }

    const nights = Math.max(
      1,
      Math.ceil((new Date(resData.checkOut).getTime() - new Date(resData.checkIn).getTime()) / (1000 * 60 * 60 * 24))
    );
    const totalAmount = nights * resData.pricePerNight * resData.guestsCount;
    const pendingAmount = Math.max(0, totalAmount - resData.paidAmount);

    const newReservation: Reservation = {
      ...resData,
      id: `res-${Date.now()}`,
      code: `HSV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      nights,
      totalAmount,
      pendingAmount,
      createdAt: getTodayStr(),
    };

    setDocument('reservations', newReservation);

    if (room) {
      const remaining = getAvailableCapacity(room, resData.checkIn, resData.checkOut, [
        ...reservationsRef.current,
        newReservation,
      ]);
      const today = getTodayStr();
      if (remaining <= 0) {
        updateRoomStatus(resData.roomId, resData.checkIn === today ? 'checkin_hoy' : 'reservada');
      }
    }

    // Suma de estadías del huésped: incremento atómico (evita perder una
    // estadía si dos reservas del mismo huésped se crean casi al tiempo).
    updateDoc(doc(db, 'guests', resData.guestId), { totalStays: increment(1) }).catch(() => {});

    const newNotif: NotificationItem = {
      id: `notif-${Date.now()}`,
      title: 'Nueva Reserva Registrada',
      message: `Reserva ${newReservation.code} creada para ${newReservation.guestName} (${nights} noches).`,
      type: 'reserva',
      timestamp: 'Ahora',
      read: false,
      linkTab: 'reservas',
    };
    setDocument('notifications', newNotif);

    addAuditLog(
      'Creación de Reserva',
      `Creada reserva ${newReservation.code} para ${newReservation.guestName} por $${totalAmount.toLocaleString('es-CO')}`,
      'reserva'
    );

    return { success: true, reservation: newReservation };
  };

  const updateReservation = (updatedRes: Reservation) => {
    setDocument('reservations', updatedRes);
    addAuditLog('Edición Reserva', `Modificada reserva ${updatedRes.code} de ${updatedRes.guestName}`, 'reserva');
  };

  const deleteReservation = (id: string) => {
    const res = reservationsRef.current.find((r) => r.id === id);
    if (!res) return;

    deleteDocument('reservations', id);

    const remainingReservations = reservationsRef.current.filter((r) => r.id !== id);
    const stillOccupied = remainingReservations.some(
      (r) => r.roomId === res.roomId && (r.status === 'confirmada' || r.status === 'ocupada')
    );
    if (!stillOccupied) {
      const room = roomsRef.current.find((rm) => rm.id === res.roomId);
      if (room && room.status !== 'mantenimiento' && room.status !== 'fumigacion' && room.status !== 'fuera_de_servicio' && room.status !== 'uso_interno') {
        updateRoomStatus(res.roomId, 'disponible');
      }
    }

    addAuditLog('Eliminar Reserva', `Eliminada reserva ${res.code} de ${res.guestName}. Habitación liberada.`, 'reserva');
  };

  // Workflows: Check-In & Check-Out
  const performCheckIn = (reservationId: string, receptionist = currentUser?.name || 'Recepción Saveva', notes?: string) => {
    const res = reservationsRef.current.find((r) => r.id === reservationId);
    if (!res) return;

    const time = new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });

    updateDocument('reservations', reservationId, {
      status: 'ocupada',
      checkInTime: time,
      receptionist,
      notes: notes ? `${res.notes || ''} [Check-in: ${notes}]` : res.notes,
    });

    const roomForCheckin = roomsRef.current.find((rm) => rm.id === res.roomId);
    if (roomForCheckin) {
      if (isExclusiveRoomType(roomForCheckin.type)) {
        updateRoomStatus(res.roomId, 'ocupada');
      } else {
        const occupiedGuests = reservationsRef.current
          .filter((r) => r.roomId === roomForCheckin.id && (r.status === 'confirmada' || r.status === 'ocupada'))
          .reduce((sum, r) => sum + r.guestsCount, 0);
        if (occupiedGuests >= roomForCheckin.capacity) {
          updateRoomStatus(res.roomId, 'ocupada');
        }
      }
    }

    addAuditLog(
      'Check-In Exitoso',
      `Check-in completado para ${res.guestName} en hab. ${res.roomId.replace('room-', '')} a las ${time} por ${receptionist}`,
      'reserva'
    );
  };

  const performCheckOut = (reservationId: string, receptionist = currentUser?.name || 'Recepción Saveva', notes?: string) => {
    const res = reservationsRef.current.find((r) => r.id === reservationId);
    if (!res) return;

    const time = new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });

    updateDocument('reservations', reservationId, {
      status: 'finalizada',
      checkOutTime: time,
      receptionist,
      notes: notes ? `${res.notes || ''} [Check-out: ${notes}]` : res.notes,
    });

    const roomObj = roomsRef.current.find((rm) => rm.id === res.roomId);
    const otherActiveGuests = reservationsRef.current.filter(
      (r) => r.roomId === res.roomId && r.id !== reservationId && (r.status === 'confirmada' || r.status === 'ocupada')
    );
    const roomFullyEmpties = !roomObj || isExclusiveRoomType(roomObj.type) || otherActiveGuests.length === 0;

    if (roomFullyEmpties) {
      updateRoomStatus(res.roomId, 'pendiente_limpieza');
    }

    if (roomFullyEmpties && roomObj) {
      const existingTask = cleaningTasksRef.current.find((t) => t.roomId === res.roomId);
      if (existingTask) {
        updateDocument('cleaningTasks', existingTask.id, {
          status: 'pendiente',
          updatedAt: `${new Date().toLocaleDateString('es-CO')} ${time}`,
        });
      } else {
        const newTask: CleaningTask = {
          id: `clean-${Date.now()}`,
          roomId: res.roomId,
          house: roomObj.casa,
          roomNumber: roomObj.number,
          status: 'pendiente',
          notes: `Check-out realizado hoy por ${res.guestName}`,
          updatedAt: `${new Date().toLocaleDateString('es-CO')} ${time}`,
        };
        setDocument('cleaningTasks', newTask);
      }
    }

    addAuditLog(
      'Check-Out Exitoso',
      `Check-out realizado para ${res.guestName} en hab. ${res.roomId.replace('room-', '')}. Habitación movida a Pendiente de Limpieza.`,
      'reserva'
    );
  };

  // Cleaning Workflows
  const updateCleaningStatus = (taskId: string, status: HousekeepingStatus, assignedTo?: string) => {
    const task = cleaningTasksRef.current.find((t) => t.id === taskId);
    updateDocument('cleaningTasks', taskId, {
      status,
      assignedTo: assignedTo || task?.assignedTo,
      updatedAt: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
    });

    if (task) {
      if (status === 'disponible' || status === 'lista') {
        updateRoomStatus(task.roomId, 'disponible');
      } else if (status === 'en_limpieza') {
        updateRoomStatus(task.roomId, 'pendiente_limpieza');
      }
    }
  };

  // Payment Actions
  const addPayment = (
    paymentOrBookingId: Omit<PaymentRecord, 'id'> | string,
    amountArg?: number,
    methodArg?: PaymentMethod,
    receptionistArg = 'Recepción Saveva',
    notesArg?: string
  ) => {
    let bookingId: string;
    let amount: number;
    let method: PaymentMethod;
    let receptionist: string;
    let notes: string;
    let type: 'ingreso' | 'egreso' = 'ingreso';
    let date: string = getTodayStr();

    if (typeof paymentOrBookingId === 'object') {
      bookingId = paymentOrBookingId.reservationId || '';
      amount = paymentOrBookingId.amount;
      method = paymentOrBookingId.method;
      receptionist = paymentOrBookingId.recordedBy || 'Recepción Saveva';
      notes = paymentOrBookingId.notes || '';
      type = paymentOrBookingId.type;
      date = paymentOrBookingId.date || date;
    } else {
      bookingId = paymentOrBookingId;
      amount = amountArg || 0;
      method = methodArg || 'Efectivo';
      receptionist = receptionistArg;
      notes = notesArg || '';
    }

    const newPaymentRecord: PaymentRecord = {
      id: `pay-${Date.now()}`,
      reservationId: bookingId,
      type,
      amount,
      method,
      date,
      recordedBy: receptionist,
      notes,
    };

    setDocument('payments', newPaymentRecord);

    if (bookingId) {
      // Transacción atómica: si dos pagos entran casi al tiempo a la misma
      // reserva, ninguno se pisa — ver realtime-store.ts.
      applyPaymentToReservation(bookingId, amount).catch(() => {});
    }

    addAuditLog(
      'Registro de Pago',
      `Registrado pago de $${amount.toLocaleString('es-CO')} (${method}) ${notes ? `[${notes}]` : ''} por ${receptionist}`,
      'pago'
    );

    return newPaymentRecord;
  };

  // Notifications
  const markNotificationRead = (id: string) => {
    updateDocument('notifications', id, { read: true });
  };

  const markAllNotificationsRead = () => {
    const unread = notificationsRef.current.filter((n) => !n.read);
    const ops: BulkOp[] = unread.map((n) => ({
      type: 'update', collection: 'notifications', id: n.id, data: { read: true },
    }));
    if (ops.length) bulkWrite(ops).catch(() => {});
  };

  // Turno de Caja: apertura/cierre manual + corte automático a las 00:00.
  const currentCashShift = cashShifts.find((s) => s.status === 'abierto') || null;

  const openCashShift = (openedBy = currentUser?.name || 'Recepción Saveva') => {
    if (cashShiftsRef.current.find((s) => s.status === 'abierto')) return; // ya hay un turno abierto
    const newShift: CashShift = {
      id: `shift-${Date.now()}`,
      openedAt: new Date().toISOString(),
      openedBy,
      status: 'abierto',
      totalIngresos: 0,
      totalEgresos: 0,
      balance: 0,
    };
    setDocument('cashShifts', newShift);
    addAuditLog('Apertura de Caja', `Turno de caja abierto por ${openedBy}`, 'pago');
  };

  const closeCashShift = (closedBy = currentUser?.name || 'Recepción Saveva', notes?: string) => {
    const open = cashShiftsRef.current.find((s) => s.status === 'abierto');
    if (!open) return;
    const closedAt = new Date().toISOString();
    const totals = paymentsForShift(paymentsRef.current, open.openedAt, closedAt);
    updateDocument('cashShifts', open.id, {
      status: 'cerrado',
      closedAt,
      closedBy,
      autoClosed: false,
      totalIngresos: totals.ingresos,
      totalEgresos: totals.egresos,
      balance: totals.ingresos - totals.egresos,
      notes,
    });
    addAuditLog(
      'Cierre de Caja',
      `Turno cerrado por ${closedBy}. Ingresos: $${totals.ingresos.toLocaleString('es-CO')}, Egresos: $${totals.egresos.toLocaleString('es-CO')}`,
      'pago'
    );
  };

  // Notificaciones operativas del día (check-ins, check-outs, pagos
  // pendientes, limpieza pendiente): se generan una sola vez por día. Los
  // IDs son deterministas (incluyen la fecha), así que si dos sesiones
  // generan las mismas notificaciones el mismo día, se pisan entre sí sin
  // duplicarse — no dependemos de que solo una sesión lo haga.
  const notifGenDoneRef = useRef(false);
  useEffect(() => {
    if (!isLoaded || !currentUser || notifGenDoneRef.current) return;
    notifGenDoneRef.current = true;

    (async () => {
      const todayStr = getTodayStr();
      const settings = await getSettings();
      if (settings?.notifLastGen === todayStr) return;

      const generated: NotificationItem[] = [];
      reservationsRef.current.forEach((r) => {
        if (r.checkIn === todayStr && r.status === 'confirmada') {
          generated.push({
            id: `notif-checkin-${r.id}-${todayStr}`,
            title: 'Check-in Hoy',
            message: `${r.guestName} tiene check-in hoy (reserva ${r.code}).`,
            type: 'checkin', timestamp: 'Ahora', read: false, linkTab: 'reservas', reservationId: r.id,
          });
        }
        if (r.checkOut === todayStr && r.status === 'ocupada') {
          generated.push({
            id: `notif-checkout-${r.id}-${todayStr}`,
            title: 'Check-out Hoy',
            message: `${r.guestName} tiene check-out hoy (reserva ${r.code}).`,
            type: 'checkout', timestamp: 'Ahora', read: false, linkTab: 'reservas', reservationId: r.id,
          });
        }
        if (r.pendingAmount > 0 && r.checkOut <= todayStr && r.status !== 'finalizada' && r.status !== 'cancelada') {
          generated.push({
            id: `notif-pago-${r.id}-${todayStr}`,
            title: 'Pago Pendiente',
            message: `${r.guestName} tiene un saldo pendiente de $${r.pendingAmount.toLocaleString('es-CO')} (reserva ${r.code}).`,
            type: 'pago', timestamp: 'Ahora', read: false, linkTab: 'reservas', reservationId: r.id,
          });
        }
      });

      const pendingCleaningCount = cleaningTasksRef.current.filter((c) => c.status === 'pendiente').length;
      if (pendingCleaningCount > 0) {
        generated.push({
          id: `notif-limpieza-${todayStr}`,
          title: 'Limpieza Pendiente',
          message: `${pendingCleaningCount} habitación(es) con limpieza pendiente.`,
          type: 'limpieza', timestamp: 'Ahora', read: false, linkTab: 'limpieza',
        });
      }

      if (generated.length > 0) {
        const ops: BulkOp[] = generated.map((n) => ({
          type: 'set', collection: 'notifications', id: n.id, data: n as unknown as Record<string, unknown>,
        }));
        await bulkWrite(ops).catch(() => {});
      }
      await saveSettings({ notifLastGen: todayStr });
    })();
  }, [isLoaded, currentUser]);

  // Corte automático de caja "por si se olvida": si hay un turno abierto de
  // un día anterior, se cierra solo (corte a las 23:59:59 del día en que se
  // abrió) apenas carga la app, y también se revisa cada minuto por si la
  // app se queda abierta pasada la medianoche.
  useEffect(() => {
    if (!isLoaded || !currentUser) return;

    const autoCloseStaleShift = () => {
      const open = cashShiftsRef.current.find((s) => s.status === 'abierto');
      if (!open) return;
      const openedDay = open.openedAt.split('T')[0];
      const today = getTodayStr();
      if (openedDay === today) return;

      const dayEnd = `${openedDay}T23:59:59`;
      const totals = paymentsForShift(paymentsRef.current, open.openedAt, dayEnd);
      updateDocument('cashShifts', open.id, {
        status: 'cerrado',
        closedAt: dayEnd,
        closedBy: 'Cierre automático',
        autoClosed: true,
        totalIngresos: totals.ingresos,
        totalEgresos: totals.egresos,
        balance: totals.ingresos - totals.egresos,
      });
    };

    autoCloseStaleShift();
    const interval = setInterval(autoCloseStaleShift, 60 * 1000);
    return () => clearInterval(interval);
  }, [isLoaded, currentUser]);

  // Re-evalúa cada cierto tiempo el estado "por fecha" de las habitaciones
  // (reservada / checkin_hoy / checkout_hoy) contra la fecha real de hoy —
  // ver el comentario original: sin esto, una reserva a 3 días quedaba
  // "pegada" en Reservada aunque ya fuera el día del check-in.
  useEffect(() => {
    if (!isLoaded) return;

    const recomputeDateDrivenRoomStatuses = () => {
      const today = getTodayStr();

      roomsRef.current.forEach((room) => {
        if (!(['reservada', 'checkin_hoy', 'ocupada', 'checkout_hoy'] as RoomState[]).includes(room.status)) {
          return;
        }

        const activeForRoom = reservationsRef.current.filter(
          (r) => r.roomId === room.id && (r.status === 'confirmada' || r.status === 'ocupada')
        );

        let nextStatus: RoomState | null = null;

        if (room.status === 'ocupada' || room.status === 'checkout_hoy') {
          const occupiedRes = activeForRoom.find((r) => r.status === 'ocupada');
          if (!occupiedRes) return; // el check-out real lo procesa performCheckOut
          nextStatus = occupiedRes.checkOut === today ? 'checkout_hoy' : 'ocupada';
        } else {
          const confirmedForRoom = activeForRoom.filter((r) => r.status === 'confirmada');
          if (confirmedForRoom.length === 0) {
            nextStatus = 'disponible';
          } else {
            const occupiedGuests = activeForRoom.reduce((sum, r) => sum + r.guestsCount, 0);
            const roomIsFull = isExclusiveRoomType(room.type) ? true : occupiedGuests >= room.capacity;
            if (!roomIsFull) {
              nextStatus = 'disponible';
            } else {
              const hasCheckinToday = confirmedForRoom.some((r) => r.checkIn === today);
              nextStatus = hasCheckinToday ? 'checkin_hoy' : 'reservada';
            }
          }
        }

        if (nextStatus && nextStatus !== room.status) {
          updateDocument('rooms', room.id, { status: nextStatus });
        }
      });
    };

    recomputeDateDrivenRoomStatuses();
    const interval = setInterval(recomputeDateDrivenRoomStatuses, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [isLoaded]);

  // Danger zone: vuelve las habitaciones fijas a su estado limpio original
  // y borra huéspedes, reservas, pagos, tareas de limpieza y notificaciones.
  const resetSystemData = () => {
    const ops: BulkOp[] = [];

    roomsRef.current.forEach((r) => {
      const canonical = INITIAL_ROOMS.find((ir) => ir.id === r.id);
      if (r.id === 'room-6') {
        ops.push({
          type: 'set', collection: 'rooms', id: r.id,
          data: (canonical ? { ...canonical, pricePerNight: null, status: 'uso_interno' } : { ...r, pricePerNight: null, status: 'uso_interno' }) as unknown as Record<string, unknown>,
        });
      } else if (canonical) {
        ops.push({
          type: 'set', collection: 'rooms', id: r.id,
          data: { ...canonical, pricePerNight: null, status: 'disponible' } as unknown as Record<string, unknown>,
        });
      } else {
        ops.push({ type: 'update', collection: 'rooms', id: r.id, data: { pricePerNight: null, status: 'disponible', notes: '' } });
      }
    });

    guestsRef.current.forEach((g) => ops.push({ type: 'delete', collection: 'guests', id: g.id }));
    reservationsRef.current.forEach((r) => ops.push({ type: 'delete', collection: 'reservations', id: r.id }));
    paymentsRef.current.forEach((p) => ops.push({ type: 'delete', collection: 'payments', id: p.id }));
    cleaningTasksRef.current.forEach((t) => ops.push({ type: 'delete', collection: 'cleaningTasks', id: t.id }));
    notificationsRef.current.forEach((n) => ops.push({ type: 'delete', collection: 'notifications', id: n.id }));

    bulkWrite(ops).catch(() => {});

    addAuditLog(
      'Reinicio del Sistema',
      'Se eliminaron huéspedes, reservas, pagos y tareas de limpieza; las habitaciones quedaron disponibles y sin precio.',
      'sistema'
    );
  };

  return (
    <PmsContext.Provider
      value={{
        rooms,
        guests,
        reservations,
        cleaningTasks,
        payments,
        auditLogs,
        notifications,
        currentRole,
        language,
        theme,
        activeTab,
        globalQuery,
        setActiveTab,
        setLanguage,
        setTheme,
        setGlobalQuery,
        updateRoom,
        updateRoomStatus,
        addRoom,
        deleteRoom,
        addGuest,
        updateGuest,
        deleteGuest,
        addReservation,
        updateReservation,
        deleteReservation,
        checkAvailability,
        performCheckIn,
        performCheckOut,
        updateCleaningStatus,
        addPayment,
        markNotificationRead,
        markAllNotificationsRead,
        addAuditLog,
        resetSystemData,
        cashShifts,
        currentCashShift,
        openCashShift,
        closeCashShift,
      }}
    >
      {children}
    </PmsContext.Provider>
  );
};

export const usePms = () => {
  const context = useContext(PmsContext);
  if (!context) {
    throw new Error('usePms must be used within a PmsProvider');
  }
  return context;
};

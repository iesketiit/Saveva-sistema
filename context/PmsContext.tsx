'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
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
  House,
  BookingChannel,
  PaymentRecord,
  CashShift,
} from '@/types/pms';
import {
  INITIAL_ROOMS,
  INITIAL_GUESTS,
  INITIAL_RESERVATIONS,
  INITIAL_CLEANING_TASKS,
  INITIAL_AUDIT_LOGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAYMENTS,
} from '@/lib/pms-initial-data';
import { dataService } from '@/lib/services';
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
  const [rooms, setRooms] = useState<Room[]>(INITIAL_ROOMS);
  const [guests, setGuests] = useState<Guest[]>(INITIAL_GUESTS);
  const [reservations, setReservations] = useState<Reservation[]>(INITIAL_RESERVATIONS);

  const [cleaningTasks, setCleaningTasks] = useState<CleaningTask[]>(INITIAL_CLEANING_TASKS);
  const [payments, setPayments] = useState<PaymentRecord[]>(INITIAL_PAYMENTS);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(INITIAL_AUDIT_LOGS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [cashShifts, setCashShifts] = useState<CashShift[]>([]);

  // El rol activo viene de la sesión autenticada (AuthContext), no de un
  // toggle local. Mientras carga la sesión o si por algún motivo no hay
  // usuario, se asume el rol menos privilegiado.
  const { currentUser } = useAuth();
  const currentRole: UserRole = currentUser?.role ?? 'recepcion';

  const [language, setLanguage] = useState<Language>('es');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [globalQuery, setGlobalQuery] = useState<string>('');
  const [isLoaded, setIsLoaded] = useState(false);

  // Load saved state once hay sesión autenticada (prerequisito para poder
  // leer Firestore bajo las reglas de seguridad — ver firestore.rules).
  // Toda la carga pasa por dataService (lib/services) — nunca localStorage
  // ni Firestore directo desde aquí.
  useEffect(() => {
    if (!currentUser) {
      // Sesión cerrada: evita que el efecto de guardado escriba con datos
      // obsoletos si se inicia sesión de nuevo antes de que termine de
      // recargar desde Firestore.
      setIsLoaded(false);
      return;
    }
    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        const [
          savedRooms,
          savedGuests,
          savedRes,
          savedPayments,
          savedCleaningTasks,
          savedAuditLogs,
          savedNotifications,
          savedCashShifts,
          savedTheme,
          savedLang,
          savedNotifLastGen,
        ] = await Promise.all([
          dataService.loadJSON<Room[]>('saveva_rooms'),
          dataService.loadJSON<Guest[]>('saveva_guests'),
          dataService.loadJSON<Reservation[]>('saveva_reservations'),
          dataService.loadJSON<PaymentRecord[]>('saveva_payments'),
          dataService.loadJSON<CleaningTask[]>('saveva_cleaning_tasks'),
          dataService.loadJSON<AuditLog[]>('saveva_audit_logs'),
          dataService.loadJSON<NotificationItem[]>('saveva_notifications'),
          dataService.loadJSON<CashShift[]>('saveva_cash_shifts'),
          dataService.loadString('saveva_theme'),
          dataService.loadString('saveva_lang'),
          dataService.loadString('saveva_notif_last_gen'),
        ]);

        if (cancelled) return;

        if (savedRooms) {
          // Saneo no destructivo: el hostal no tiene agua caliente en ninguna
          // habitación, así que quitamos esa característica de cualquier
          // habitación que la traiga guardada de antes, sin tocar precio,
          // estado ni el resto de sus datos.
          const sanitizedRooms = savedRooms.map((r) =>
            r.features?.includes('Agua Caliente')
              ? { ...r, features: r.features.filter((f) => f !== 'Agua Caliente') }
              : r
          );
          setRooms(sanitizedRooms);
        }
        if (savedGuests) setGuests(savedGuests);
        if (savedRes) setReservations(savedRes);
        if (savedPayments) setPayments(savedPayments);
        if (savedCleaningTasks) setCleaningTasks(savedCleaningTasks);
        if (savedAuditLogs) setAuditLogs(savedAuditLogs);

        // Notificaciones operativas del día: check-ins, check-outs, pagos
        // pendientes y limpieza pendiente. Antes solo se generaba una
        // notificación al crear una reserva nueva — el resto de los tipos
        // (checkin, checkout, pago, limpieza) estaban definidos pero nunca
        // se disparaban, así que nunca "llegaban". Se generan una sola vez
        // por día (se guarda la fecha en saveva_notif_last_gen) para no
        // duplicarlas cada vez que alguien recarga la app el mismo día.
        const todayStrForNotif = getTodayStr();
        let notifsToUse = savedNotifications || notifications;

        if (savedNotifLastGen !== todayStrForNotif) {
          const reservationsForNotif = savedRes || reservations;
          const cleaningForNotif = savedCleaningTasks || cleaningTasks;
          const generated: NotificationItem[] = [];

          reservationsForNotif.forEach((r) => {
            if (r.checkIn === todayStrForNotif && r.status === 'confirmada') {
              generated.push({
                id: `notif-checkin-${r.id}-${todayStrForNotif}`,
                title: 'Check-in Hoy',
                message: `${r.guestName} tiene check-in hoy (reserva ${r.code}).`,
                type: 'checkin',
                timestamp: 'Ahora',
                read: false,
                linkTab: 'reservas',
                reservationId: r.id,
              });
            }
            if (r.checkOut === todayStrForNotif && r.status === 'ocupada') {
              generated.push({
                id: `notif-checkout-${r.id}-${todayStrForNotif}`,
                title: 'Check-out Hoy',
                message: `${r.guestName} tiene check-out hoy (reserva ${r.code}).`,
                type: 'checkout',
                timestamp: 'Ahora',
                read: false,
                linkTab: 'reservas',
                reservationId: r.id,
              });
            }
            if (
              r.pendingAmount > 0 &&
              r.checkOut <= todayStrForNotif &&
              r.status !== 'finalizada' &&
              r.status !== 'cancelada'
            ) {
              generated.push({
                id: `notif-pago-${r.id}-${todayStrForNotif}`,
                title: 'Pago Pendiente',
                message: `${r.guestName} tiene un saldo pendiente de $${r.pendingAmount.toLocaleString('es-CO')} (reserva ${r.code}).`,
                type: 'pago',
                timestamp: 'Ahora',
                read: false,
                linkTab: 'reservas',
                reservationId: r.id,
              });
            }
          });

          const pendingCleaningCount = cleaningForNotif.filter((c) => c.status === 'pendiente').length;
          if (pendingCleaningCount > 0) {
            generated.push({
              id: `notif-limpieza-${todayStrForNotif}`,
              title: 'Limpieza Pendiente',
              message: `${pendingCleaningCount} habitación(es) con limpieza pendiente.`,
              type: 'limpieza',
              timestamp: 'Ahora',
              read: false,
              linkTab: 'limpieza',
            });
          }

          if (generated.length > 0) {
            notifsToUse = [...generated, ...notifsToUse];
          }
          dataService.saveString('saveva_notif_last_gen', todayStrForNotif);
        }
        setNotifications(notifsToUse);

        // Corte automático "por si se olvida": si hay un turno de caja
        // abierto de un día anterior, lo cerramos solos apenas carga la app
        // (con corte a las 23:59:59 del día en que se abrió) y dejamos listo
        // un turno nuevo para hoy.
        let shiftsToUse = savedCashShifts || [];
        const todayStr = getTodayStr();
        shiftsToUse = shiftsToUse.map((shift) => {
          const openedDay = shift.openedAt.split('T')[0];
          if (shift.status === 'abierto' && openedDay !== todayStr) {
            const dayEnd = `${openedDay}T23:59:59`;
            const totals = paymentsForShift(savedPayments || payments, shift.openedAt, dayEnd);
            return {
              ...shift,
              status: 'cerrado' as const,
              closedAt: dayEnd,
              closedBy: 'Cierre automático',
              autoClosed: true,
              totalIngresos: totals.ingresos,
              totalEgresos: totals.egresos,
              balance: totals.ingresos - totals.egresos,
            };
          }
          return shift;
        });
        setCashShifts(shiftsToUse);
        if (savedTheme === 'dark' || savedTheme === 'light') setTheme(savedTheme);
        if (savedLang === 'es' || savedLang === 'en') setLanguage(savedLang as Language);
      } catch {
        // Ignore
      } finally {
        if (!cancelled) setIsLoaded(true);
      }
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [currentUser]);

  // Save changes via dataService only after initial load completes y con
  // sesión activa (sin usuario, no hay a dónde guardar de forma segura).
  useEffect(() => {
    if (!isLoaded || !currentUser) return;
    dataService.saveJSON('saveva_rooms', rooms);
    dataService.saveJSON('saveva_guests', guests);
    dataService.saveJSON('saveva_reservations', reservations);
    dataService.saveJSON('saveva_payments', payments);
    dataService.saveJSON('saveva_cleaning_tasks', cleaningTasks);
    dataService.saveJSON('saveva_audit_logs', auditLogs);
    dataService.saveJSON('saveva_notifications', notifications);
    dataService.saveJSON('saveva_cash_shifts', cashShifts);
    dataService.saveString('saveva_theme', theme);
    dataService.saveString('saveva_lang', language);
  }, [isLoaded, rooms, guests, reservations, payments, cleaningTasks, auditLogs, notifications, cashShifts, theme, language]);

  // Sync html element theme
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Helper Audit Logger
  const addAuditLog = (action: string, details: string, entity: AuditLog['entity']) => {
    const newLog: AuditLog = {
      id: `audit-${Date.now()}`,
      timestamp: new Date().toLocaleString('es-CO'),
      userId: currentUser?.id || (currentRole === 'admin' ? 'usr-admin' : 'usr-rec'),
      userName: currentUser?.name || (currentRole === 'admin' ? 'Administrador' : 'Recepción'),
      action,
      details,
      entity,
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  };

  // Availability Check (Prevents double booking)
  // guestsToAdd = cuántas personas nuevas se quieren hospedar en ese rango.
  // En habitaciones compartidas, alcanza con que quede cupo suficiente; en
  // las exclusivas (Sencilla/Matrimonial), cualquier cruce de fechas bloquea
  // la habitación entera.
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

    const room = rooms.find((r) => r.id === roomId);
    if (!room) return false;

    const available = getAvailableCapacity(room, checkIn, checkOut, reservations, excludeBookingId);
    return available >= guestsToAdd;
  };

  // Rooms CRUD
  const updateRoom = (updatedRoom: Room) => {
    setRooms((prev) => prev.map((r) => (r.id === updatedRoom.id ? updatedRoom : r)));
    addAuditLog('Edición de Habitación', `Modificada habitación ${updatedRoom.number} (${updatedRoom.casa})`, 'habitacion');
  };

  const updateRoomStatus = (roomId: string, status: RoomState, notes?: string) => {
    setRooms((prev) =>
      prev.map((r) => (r.id === roomId ? { ...r, status, notes: notes ? `${r.notes}. ${notes}` : r.notes } : r))
    );
    const room = rooms.find((r) => r.id === roomId);
    addAuditLog('Cambio Estado Habitación', `Habitación ${room?.number || roomId} cambió a ${status}`, 'habitacion');
  };

  const addRoom = (newRoomData: Omit<Room, 'id'>) => {
    const newRoom: Room = {
      ...newRoomData,
      id: `room-${Date.now()}`,
    };
    setRooms((prev) => [...prev, newRoom]);
    addAuditLog('Nueva Habitación', `Creada habitación ${newRoom.number} en ${newRoom.casa}`, 'habitacion');
  };

  const deleteRoom = (roomId: string) => {
    const room = rooms.find((r) => r.id === roomId);
    setRooms((prev) => prev.filter((r) => r.id !== roomId));
    addAuditLog('Eliminar Habitación', `Eliminada habitación ${room?.number || roomId}`, 'habitacion');
  };

  // Guests CRUD
  const addGuest = (guestData: Omit<Guest, 'id' | 'totalStays' | 'createdAt'>): Guest => {
    // Check if guest already exists by passport
    const existing = guests.find((g) => g.passport.toLowerCase().trim() === guestData.passport.toLowerCase().trim());
    if (existing) {
      return existing;
    }

    const newGuest: Guest = {
      ...guestData,
      id: `guest-${Date.now()}`,
      totalStays: 1,
      createdAt: getTodayStr(),
    };

    setGuests((prev) => [newGuest, ...prev]);
    addAuditLog('Nuevo Huésped', `Registrado huésped ${newGuest.name} ${newGuest.surname} (${newGuest.passport})`, 'huesped');
    return newGuest;
  };

  const updateGuest = (updatedGuest: Guest) => {
    setGuests((prev) => prev.map((g) => (g.id === updatedGuest.id ? updatedGuest : g)));
    addAuditLog('Edición Huésped', `Actualizados datos de ${updatedGuest.name} ${updatedGuest.surname}`, 'huesped');
  };

  const deleteGuest = (guestId: string): { success: boolean; message?: string } => {
    const guest = guests.find((g) => g.id === guestId);
    if (!guest) return { success: false, message: 'Huésped no encontrado.' };

    const hasActiveReservation = reservations.some(
      (r) => r.guestId === guestId && (r.status === 'confirmada' || r.status === 'ocupada')
    );
    if (hasActiveReservation) {
      return {
        success: false,
        message: 'Este huésped tiene una reserva activa o en curso. Cancela o finaliza esa reserva antes de eliminarlo.',
      };
    }

    setGuests((prev) => prev.filter((g) => g.id !== guestId));
    addAuditLog('Eliminar Huésped', `Eliminado huésped ${guest.name} ${guest.surname} (${guest.passport})`, 'huesped');
    return { success: true };
  };

  // Reservation CRUD
  const addReservation = (
    resData: Omit<Reservation, 'id' | 'code' | 'totalAmount' | 'pendingAmount' | 'createdAt'>
  ) => {
    const room = rooms.find((r) => r.id === resData.roomId);
    const isAvailable = checkAvailability(
      resData.roomId,
      resData.checkIn,
      resData.checkOut,
      undefined,
      resData.guestsCount
    );
    if (!isAvailable) {
      const available = room
        ? getAvailableCapacity(room, resData.checkIn, resData.checkOut, reservations)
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
    // El valor es por persona, no por habitación.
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

    setReservations((prev) => [newReservation, ...prev]);

    // Update room status if checkIn is today — en habitaciones compartidas
    // solo la marcamos como ocupada/reservada si con esta reserva se llena
    // toda la capacidad; si quedan cupos libres, se mantiene "disponible"
    // para que se sigan pudiendo agregar huéspedes.
    if (room) {
      const remaining = getAvailableCapacity(room, resData.checkIn, resData.checkOut, [
        ...reservations,
        newReservation,
      ]);
      const today = getTodayStr();
      if (remaining <= 0) {
        updateRoomStatus(resData.roomId, resData.checkIn === today ? 'checkin_hoy' : 'reservada');
      }
    }

    // Increment guest stays count
    setGuests((prev) =>
      prev.map((g) => (g.id === resData.guestId ? { ...g, totalStays: g.totalStays + 1 } : g))
    );

    // Notification
    const newNotif: NotificationItem = {
      id: `notif-${Date.now()}`,
      title: 'Nueva Reserva Registrada',
      message: `Reserva ${newReservation.code} creada para ${newReservation.guestName} (${nights} noches).`,
      type: 'reserva',
      timestamp: 'Ahora',
      read: false,
      linkTab: 'reservas',
    };
    setNotifications((prev) => [newNotif, ...prev]);

    addAuditLog(
      'Creación de Reserva',
      `Creada reserva ${newReservation.code} para ${newReservation.guestName} por $${totalAmount.toLocaleString('es-CO')}`,
      'reserva'
    );

    return { success: true, reservation: newReservation };
  };

  const updateReservation = (updatedRes: Reservation) => {
    setReservations((prev) => prev.map((r) => (r.id === updatedRes.id ? updatedRes : r)));
    addAuditLog('Edición Reserva', `Modificada reserva ${updatedRes.code} de ${updatedRes.guestName}`, 'reserva');
  };

  const deleteReservation = (id: string) => {
    const res = reservations.find((r) => r.id === id);
    if (!res) return;

    const remainingReservations = reservations.filter((r) => r.id !== id);
    setReservations(remainingReservations);

    // Si no queda ninguna otra reserva activa (confirmada u ocupada) para esa
    // habitación, la dejamos disponible de nuevo automáticamente.
    const stillOccupied = remainingReservations.some(
      (r) => r.roomId === res.roomId && (r.status === 'confirmada' || r.status === 'ocupada')
    );
    if (!stillOccupied) {
      const room = rooms.find((rm) => rm.id === res.roomId);
      if (room && room.status !== 'mantenimiento' && room.status !== 'fumigacion' && room.status !== 'fuera_de_servicio' && room.status !== 'uso_interno') {
        updateRoomStatus(res.roomId, 'disponible');
      }
    }

    addAuditLog('Eliminar Reserva', `Eliminada reserva ${res.code} de ${res.guestName}. Habitación liberada.`, 'reserva');
  };

  // Workflows: Check-In & Check-Out
  const performCheckIn = (reservationId: string, receptionist = currentUser?.name || 'Recepción Saveva', notes?: string) => {
    const res = reservations.find((r) => r.id === reservationId);
    if (!res) return;

    const time = new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });

    setReservations((prev) =>
      prev.map((r) =>
        r.id === reservationId
          ? {
              ...r,
              status: 'ocupada',
              checkInTime: time,
              receptionist,
              notes: notes ? `${r.notes || ''} [Check-in: ${notes}]` : r.notes,
            }
          : r
      )
    );

    // En habitaciones compartidas, solo marcamos la habitación como
    // "ocupada" si con este check-in se llena toda la capacidad; si quedan
    // cupos libres, se mantiene disponible para seguir recibiendo huéspedes.
    const roomForCheckin = rooms.find((rm) => rm.id === res.roomId);
    if (roomForCheckin) {
      if (isExclusiveRoomType(roomForCheckin.type)) {
        updateRoomStatus(res.roomId, 'ocupada');
      } else {
        const occupiedGuests = reservations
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
    const res = reservations.find((r) => r.id === reservationId);
    if (!res) return;

    const time = new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });

    setReservations((prev) =>
      prev.map((r) =>
        r.id === reservationId
          ? {
              ...r,
              status: 'finalizada',
              checkOutTime: time,
              receptionist,
              notes: notes ? `${r.notes || ''} [Check-out: ${notes}]` : r.notes,
            }
          : r
      )
    );

    // En habitaciones compartidas, solo pasamos a "Pendiente de Limpieza" si
    // este check-out deja la habitación completamente vacía; si aún quedan
    // otros huéspedes activos, se mantiene disponible con el cupo liberado.
    const roomObj = rooms.find((rm) => rm.id === res.roomId);
    const otherActiveGuests = reservations.filter(
      (r) => r.roomId === res.roomId && r.id !== reservationId && (r.status === 'confirmada' || r.status === 'ocupada')
    );
    const roomFullyEmpties = !roomObj || isExclusiveRoomType(roomObj.type) || otherActiveGuests.length === 0;

    if (roomFullyEmpties) {
      updateRoomStatus(res.roomId, 'pendiente_limpieza');
    }

    // Add or update cleaning task
    if (roomFullyEmpties && roomObj) {
      const existingTask = cleaningTasks.find((t) => t.roomId === res.roomId);
      if (existingTask) {
        setCleaningTasks((prev) =>
          prev.map((t) =>
            t.roomId === res.roomId
              ? { ...t, status: 'pendiente', updatedAt: `${new Date().toLocaleDateString('es-CO')} ${time}` }
              : t
          )
        );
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
        setCleaningTasks((prev) => [newTask, ...prev]);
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
    setCleaningTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status,
              assignedTo: assignedTo || t.assignedTo,
              updatedAt: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
            }
          : t
      )
    );

    const task = cleaningTasks.find((t) => t.id === taskId);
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

    setPayments((prev) => [newPaymentRecord, ...prev]);

    if (bookingId) {
      setReservations((prev) =>
        prev.map((r) => {
          if (r.id === bookingId) {
            const newPaid = r.paidAmount + amount;
            const newPending = Math.max(0, r.totalAmount - newPaid);
            return {
              ...r,
              paidAmount: newPaid,
              pendingAmount: newPending,
            };
          }
          return r;
        })
      );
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
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  // Turno de Caja: apertura/cierre manual + corte automático a las 00:00.
  const currentCashShift = cashShifts.find((s) => s.status === 'abierto') || null;

  const openCashShift = (openedBy = currentUser?.name || 'Recepción Saveva') => {
    if (currentCashShift) return; // ya hay un turno abierto
    const newShift: CashShift = {
      id: `shift-${Date.now()}`,
      openedAt: new Date().toISOString(),
      openedBy,
      status: 'abierto',
      totalIngresos: 0,
      totalEgresos: 0,
      balance: 0,
    };
    setCashShifts((prev) => [newShift, ...prev]);
    addAuditLog('Apertura de Caja', `Turno de caja abierto por ${openedBy}`, 'pago');
  };

  const closeCashShift = (closedBy = currentUser?.name || 'Recepción Saveva', notes?: string) => {
    if (!currentCashShift) return;
    const closedAt = new Date().toISOString();
    const totals = paymentsForShift(payments, currentCashShift.openedAt, closedAt);
    setCashShifts((prev) =>
      prev.map((s) =>
        s.id === currentCashShift.id
          ? {
              ...s,
              status: 'cerrado',
              closedAt,
              closedBy,
              autoClosed: false,
              totalIngresos: totals.ingresos,
              totalEgresos: totals.egresos,
              balance: totals.ingresos - totals.egresos,
              notes,
            }
          : s
      )
    );
    addAuditLog(
      'Cierre de Caja',
      `Turno cerrado por ${closedBy}. Ingresos: $${totals.ingresos.toLocaleString('es-CO')}, Egresos: $${totals.egresos.toLocaleString('es-CO')}`,
      'pago'
    );
  };

  // Si la app queda abierta pasada la medianoche, revisa cada minuto y
  // cierra sola el turno vigente + abre uno nuevo para el día que empieza —
  // así no depende de que alguien se acuerde de cerrar caja a mano.
  useEffect(() => {
    if (!isLoaded || !currentUser) return;
    const interval = setInterval(() => {
      setCashShifts((prev) => {
        const open = prev.find((s) => s.status === 'abierto');
        if (!open) return prev;
        const openedDay = open.openedAt.split('T')[0];
        const today = getTodayStr();
        if (openedDay === today) return prev;

        const dayEnd = `${openedDay}T23:59:59`;
        const totals = paymentsForShift(payments, open.openedAt, dayEnd);
        return prev.map((s) =>
          s.id === open.id
            ? {
                ...s,
                status: 'cerrado' as const,
                closedAt: dayEnd,
                closedBy: 'Cierre automático',
                autoClosed: true,
                totalIngresos: totals.ingresos,
                totalEgresos: totals.egresos,
                balance: totals.ingresos - totals.egresos,
              }
            : s
        );
      });
    }, 60 * 1000);
    return () => clearInterval(interval);
  }, [isLoaded, currentUser, payments]);

  // Re-evalúa cada cierto tiempo el estado "por fecha" de las habitaciones
  // (reservada / checkin_hoy / checkout_hoy) contra la fecha real de hoy.
  //
  // Antes esto solo se calculaba UNA VEZ, en el momento de crear la reserva
  // o de hacer check-out. Si una reserva se creaba para dentro de 3 días,
  // quedaba marcada "Reservada" — pero si el usuario dejaba la app abierta
  // (o volvía a entrar) el día del check-in, nada volvía a recalcular ese
  // estado, así que a veces quedaba "pegada" en el estado viejo o, al
  // revés, un check-in de hace varios días seguía figurando como "Hoy".
  // Este efecto corrige eso: recalcula al cargar la app y luego cada 5
  // minutos mientras esté abierta.
  useEffect(() => {
    if (!isLoaded) return;

    const recomputeDateDrivenRoomStatuses = () => {
      const today = getTodayStr();

      setRooms((prevRooms) =>
        prevRooms.map((room) => {
          // Solo tocamos estados que dependen de la fecha; nunca
          // mantenimiento, fumigación, uso interno, limpieza, etc.
          if (!(['reservada', 'checkin_hoy', 'ocupada', 'checkout_hoy'] as RoomState[]).includes(room.status)) {
            return room;
          }

          const activeForRoom = reservations.filter(
            (r) => r.roomId === room.id && (r.status === 'confirmada' || r.status === 'ocupada')
          );

          // Habitación con huésped ya adentro: solo la marcamos
          // "checkout_hoy" como aviso informativo si la salida es hoy.
          if (room.status === 'ocupada' || room.status === 'checkout_hoy') {
            const occupiedRes = activeForRoom.find((r) => r.status === 'ocupada');
            if (!occupiedRes) return room; // el check-out real lo procesa performCheckOut
            const shouldBeCheckoutToday = occupiedRes.checkOut === today;
            const nextStatus: RoomState = shouldBeCheckoutToday ? 'checkout_hoy' : 'ocupada';
            return nextStatus !== room.status ? { ...room, status: nextStatus } : room;
          }

          // Habitación "reservada" o "checkin_hoy": recalculamos según
          // cupos ocupados (misma regla que al crear la reserva).
          const confirmedForRoom = activeForRoom.filter((r) => r.status === 'confirmada');
          if (confirmedForRoom.length === 0) {
            return room.status !== 'disponible' ? { ...room, status: 'disponible' as RoomState } : room;
          }

          const occupiedGuests = activeForRoom.reduce((sum, r) => sum + r.guestsCount, 0);
          const roomIsFull = isExclusiveRoomType(room.type) ? true : occupiedGuests >= room.capacity;

          if (!roomIsFull) {
            return room.status !== 'disponible' ? { ...room, status: 'disponible' as RoomState } : room;
          }

          const hasCheckinToday = confirmedForRoom.some((r) => r.checkIn === today);
          const nextStatus: RoomState = hasCheckinToday ? 'checkin_hoy' : 'reservada';
          return nextStatus !== room.status ? { ...room, status: nextStatus } : room;
        })
      );
    };

    recomputeDateDrivenRoomStatuses();
    const interval = setInterval(recomputeDateDrivenRoomStatuses, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [isLoaded, reservations]);

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  // Danger zone: vuelve las habitaciones fijas a su estado limpio original
  // (disponible, sin precio, sin notas de ocupación — salvo la 6, uso
  // interno) y borra huéspedes, reservas, pagos, tareas de limpieza y
  // notificaciones. Pensado para dejar el sistema listo para operar desde
  // cero, sin tener que tocar la base de datos directamente.
  const resetSystemData = () => {
    setRooms((prev) =>
      prev.map((r) => {
        const canonical = INITIAL_ROOMS.find((ir) => ir.id === r.id);
        if (r.id === 'room-6') {
          return canonical
            ? { ...canonical, pricePerNight: null, status: 'uso_interno' }
            : { ...r, pricePerNight: null, status: 'uso_interno' };
        }
        if (canonical) {
          // Restaura tipo/capacidad/features canónicos (limpia "Agua Caliente"
          // u otros datos desactualizados que hayan quedado guardados) y deja
          // la habitación disponible y sin precio.
          return { ...canonical, pricePerNight: null, status: 'disponible' };
        }
        return { ...r, pricePerNight: null, status: 'disponible', notes: '' };
      })
    );
    setGuests([]);
    setReservations([]);
    setPayments([]);
    setCleaningTasks([]);
    setNotifications([]);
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

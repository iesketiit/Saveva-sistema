'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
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

  // Reservation Actions
  addReservation: (
    res: Omit<Reservation, 'id' | 'code' | 'totalAmount' | 'pendingAmount' | 'createdAt'>
  ) => { success: boolean; message?: string; reservation?: Reservation };
  updateReservation: (res: Reservation) => void;
  deleteReservation: (id: string) => void;
  checkAvailability: (roomId: string, checkIn: string, checkOut: string, excludeBookingId?: string) => boolean;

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
  ) => void;

  // System & Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addAuditLog: (action: string, details: string, entity: AuditLog['entity']) => void;

  // Danger zone: deja todas las habitaciones fijas disponibles y sin precio
  // (salvo la 6, uso interno), y borra huéspedes, reservas, pagos, tareas de
  // limpieza y notificaciones. No borra usuarios ni la bitácora de auditoría.
  resetSystemData: () => void;

  // Search
  globalQuery: string;
  setGlobalQuery: (query: string) => void;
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
        const [savedRooms, savedGuests, savedRes, savedTheme, savedLang] = await Promise.all([
          dataService.loadJSON<Room[]>('saveva_rooms'),
          dataService.loadJSON<Guest[]>('saveva_guests'),
          dataService.loadJSON<Reservation[]>('saveva_reservations'),
          dataService.loadString('saveva_theme'),
          dataService.loadString('saveva_lang'),
        ]);

        if (cancelled) return;

        if (savedRooms) setRooms(savedRooms);
        if (savedGuests) setGuests(savedGuests);
        if (savedRes) setReservations(savedRes);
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
    dataService.saveString('saveva_theme', theme);
    dataService.saveString('saveva_lang', language);
  }, [isLoaded, rooms, guests, reservations, theme, language]);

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
      timestamp: new Date().toLocaleString('es-CL'),
      userId: currentUser?.id || (currentRole === 'admin' ? 'usr-admin' : 'usr-rec'),
      userName: currentUser?.name || (currentRole === 'admin' ? 'Administrador' : 'Recepción'),
      action,
      details,
      entity,
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  };

  // Availability Check (Prevents double booking)
  const checkAvailability = (roomId: string, checkIn: string, checkOut: string, excludeBookingId?: string): boolean => {
    const newIn = new Date(checkIn).getTime();
    const newOut = new Date(checkOut).getTime();

    if (newIn >= newOut) return false;

    return !reservations.some((r) => {
      if (r.roomId !== roomId) return false;
      if (r.status === 'cancelada' || r.status === 'finalizada') return false;
      if (excludeBookingId && r.id === excludeBookingId) return false;

      const existingIn = new Date(r.checkIn).getTime();
      const existingOut = new Date(r.checkOut).getTime();

      // Overlap check
      return Math.max(newIn, existingIn) < Math.min(newOut, existingOut);
    });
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
      createdAt: new Date().toISOString().split('T')[0],
    };

    setGuests((prev) => [newGuest, ...prev]);
    addAuditLog('Nuevo Huésped', `Registrado huésped ${newGuest.name} ${newGuest.surname} (${newGuest.passport})`, 'huesped');
    return newGuest;
  };

  const updateGuest = (updatedGuest: Guest) => {
    setGuests((prev) => prev.map((g) => (g.id === updatedGuest.id ? updatedGuest : g)));
    addAuditLog('Edición Huésped', `Actualizados datos de ${updatedGuest.name} ${updatedGuest.surname}`, 'huesped');
  };

  // Reservation CRUD
  const addReservation = (
    resData: Omit<Reservation, 'id' | 'code' | 'totalAmount' | 'pendingAmount' | 'createdAt'>
  ) => {
    const isAvailable = checkAvailability(resData.roomId, resData.checkIn, resData.checkOut);
    if (!isAvailable) {
      return {
        success: false,
        message: '¡La habitación seleccionada NO está disponible en el rango de fechas elegido! (Prevención de Doble Reserva)',
      };
    }

    const nights = Math.max(
      1,
      Math.ceil((new Date(resData.checkOut).getTime() - new Date(resData.checkIn).getTime()) / (1000 * 60 * 60 * 24))
    );
    const totalAmount = nights * resData.pricePerNight;
    const pendingAmount = Math.max(0, totalAmount - resData.paidAmount);

    const newReservation: Reservation = {
      ...resData,
      id: `res-${Date.now()}`,
      code: `HSV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      nights,
      totalAmount,
      pendingAmount,
      createdAt: new Date().toISOString().split('T')[0],
    };

    setReservations((prev) => [newReservation, ...prev]);

    // Update room status if checkIn is today
    const today = new Date().toISOString().split('T')[0];
    if (resData.checkIn === today) {
      updateRoomStatus(resData.roomId, 'checkin_hoy');
    } else {
      updateRoomStatus(resData.roomId, 'reservada');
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
      `Creada reserva ${newReservation.code} para ${newReservation.guestName} por $${totalAmount.toLocaleString('es-CL')}`,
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
    setReservations((prev) => prev.filter((r) => r.id !== id));
    addAuditLog('Eliminar Reserva', `Eliminada reserva ${res?.code || id}`, 'reserva');
  };

  // Workflows: Check-In & Check-Out
  const performCheckIn = (reservationId: string, receptionist = currentUser?.name || 'Recepción Saveva', notes?: string) => {
    const res = reservations.find((r) => r.id === reservationId);
    if (!res) return;

    const time = new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });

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

    updateRoomStatus(res.roomId, 'ocupada');

    addAuditLog(
      'Check-In Exitoso',
      `Check-in completado para ${res.guestName} en hab. ${res.roomId.replace('room-', '')} a las ${time} por ${receptionist}`,
      'reserva'
    );
  };

  const performCheckOut = (reservationId: string, receptionist = currentUser?.name || 'Recepción Saveva', notes?: string) => {
    const res = reservations.find((r) => r.id === reservationId);
    if (!res) return;

    const time = new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });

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

    // Automatically set room to Pendiente de Limpieza
    updateRoomStatus(res.roomId, 'pendiente_limpieza');

    // Add or update cleaning task
    const roomObj = rooms.find((rm) => rm.id === res.roomId);
    if (roomObj) {
      const existingTask = cleaningTasks.find((t) => t.roomId === res.roomId);
      if (existingTask) {
        setCleaningTasks((prev) =>
          prev.map((t) =>
            t.roomId === res.roomId
              ? { ...t, status: 'pendiente', updatedAt: `${new Date().toLocaleDateString('es-CL')} ${time}` }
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
          updatedAt: `${new Date().toLocaleDateString('es-CL')} ${time}`,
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
              updatedAt: new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }),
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
    let date: string = new Date().toISOString().split('T')[0];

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
      `Registrado pago de $${amount.toLocaleString('es-CL')} (${method}) ${notes ? `[${notes}]` : ''} por ${receptionist}`,
      'pago'
    );
  };

  // Notifications
  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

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
      prev.map((r) =>
        r.id === 'room-6'
          ? { ...r, pricePerNight: null, status: 'uso_interno' }
          : { ...r, pricePerNight: null, status: 'disponible', notes: r.fixed ? r.notes : '' }
      )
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

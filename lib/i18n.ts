import { Language } from '@/types/pms';

export const DICTIONARY = {
  es: {
    // Header & Navigation
    appName: 'Hostal Saveva PMS',
    appSubTitle: 'Sistema de Gestión de Ocupación y Recepción',
    navDashboard: 'Dashboard',
    navVisualMap: 'Mapa Visual',
    navCalendar: 'Calendario',
    navRooms: 'Habitaciones',
    navGuests: 'Huéspedes',
    navReservations: 'Reservas',
    navHousekeeping: 'Limpieza',
    navPayments: 'Pagos & Caza',
    navReports: 'Reportes PDF/Excel',
    navWhatsApp: 'WhatsApp',
    navAuditLog: 'Bitácora',
    navAiAssistant: 'Asistente IA',
    
    // Quick Actions
    newBooking: 'Nueva Reserva',
    newGuest: 'Registrar Huésped',
    quickCheckIn: 'Check-In Rápido',
    globalSearchPlaceholder: 'Buscar huésped, pasaporte o habitación...',
    roleAdmin: 'Administrador',
    roleReception: 'Recepción',
    switchRole: 'Cambiar Rol',

    // Statuses
    statusDisponible: 'Disponible',
    statusReservada: 'Reservada',
    statusOcupada: 'Ocupada',
    statusCheckinHoy: 'Check-in Hoy',
    statusCheckoutHoy: 'Check-out Hoy',
    statusPendienteLimpieza: 'Pendiente Limpieza',
    statusLimpia: 'Limpia',
    statusMantenimiento: 'Mantenimiento',
    statusFumigacion: 'Fumigación',
    statusFueraDeServicio: 'Fuera de Servicio',

    // House filter
    allHouses: 'Todas las Casas',
    casaBlanca: 'Casa Blanca',
    casaAmarilla: 'Casa Amarilla',

    // Dashboard
    statAvailableRooms: 'Disponibles',
    statOccupiedRooms: 'Ocupadas',
    statReservedRooms: 'Reservadas',
    statCleaningRooms: 'En Limpieza',
    statMaintenanceRooms: 'Mantenimiento',
    statFumigationRooms: 'Fumigación',
    statCheckinToday: 'Check-in Hoy',
    statCheckoutToday: 'Check-out Hoy',
    statGuestsInHouse: 'Huéspedes Hospedados',
    statRevenueToday: 'Ingresos del Día',
    statRevenueMonth: 'Ingresos del Mes',
    statPendingPayments: 'Pagos Pendientes',
    statOccupancyRate: 'Porcentaje de Ocupación',
    occupancyTrend: 'Tendencia de Ocupación Mensual',
    revenueByChannel: 'Ingresos por Canal de Venta',
    todayArrivals: 'Llegadas de Hoy (Check-in)',
    todayDepartures: 'Salidas de Hoy (Check-out)',

    // Common Buttons
    save: 'Guardar',
    cancel: 'Cancelar',
    delete: 'Eliminar',
    edit: 'Editar',
    confirm: 'Confirmar',
    close: 'Cerrar',
    downloadPdf: 'Descargar PDF',
    downloadExcel: 'Exportar Excel',
    sendWhatsApp: 'Enviar WhatsApp',
    checkInAction: 'Hacer Check-In',
    checkOutAction: 'Hacer Check-Out',

    // Notifications
    notificationsTitle: 'Notificaciones del Hostal',
    markAllRead: 'Marcar todas como leídas',
    noNotifications: 'Sin notificaciones pendientes',

    // AI Assistant
    aiTitle: 'Asistente IA Hostal Saveva',
    aiPlaceholder: 'Escribe tu pregunta (ej. ¿Quién sale mañana? ¿Ocupación del mes?)...',
    aiDisclaimer: 'Conectado a la base de datos en tiempo real del Hostal Saveva.',
  },
  en: {
    // Header & Navigation
    appName: 'Hostal Saveva PMS',
    appSubTitle: 'Property Management & Front Desk System',
    navDashboard: 'Dashboard',
    navVisualMap: 'Visual Map',
    navCalendar: 'Calendar',
    navRooms: 'Rooms',
    navGuests: 'Guests',
    navReservations: 'Bookings',
    navHousekeeping: 'Housekeeping',
    navPayments: 'Payments',
    navReports: 'PDF/Excel Reports',
    navWhatsApp: 'WhatsApp',
    navAuditLog: 'Audit Log',
    navAiAssistant: 'AI Assistant',

    // Quick Actions
    newBooking: 'New Booking',
    newGuest: 'New Guest',
    quickCheckIn: 'Quick Check-In',
    globalSearchPlaceholder: 'Search guest, passport or room...',
    roleAdmin: 'Administrator',
    roleReception: 'Reception',
    switchRole: 'Switch Role',

    // Statuses
    statusDisponible: 'Available',
    statusReservada: 'Reserved',
    statusOcupada: 'Occupied',
    statusCheckinHoy: 'Check-in Today',
    statusCheckoutHoy: 'Check-out Today',
    statusPendienteLimpieza: 'Pending Cleaning',
    statusLimpia: 'Clean',
    statusMantenimiento: 'Maintenance',
    statusFumigacion: 'Fumigation',
    statusFueraDeServicio: 'Out of Service',

    // House filter
    allHouses: 'All Houses',
    casaBlanca: 'Casa Blanca',
    casaAmarilla: 'Casa Amarilla',

    // Dashboard
    statAvailableRooms: 'Available',
    statOccupiedRooms: 'Occupied',
    statReservedRooms: 'Reserved',
    statCleaningRooms: 'Cleaning',
    statMaintenanceRooms: 'Maintenance',
    statFumigationRooms: 'Fumigation',
    statCheckinToday: 'Check-in Today',
    statCheckoutToday: 'Check-out Today',
    statGuestsInHouse: 'Guests In House',
    statRevenueToday: "Today's Revenue",
    statRevenueMonth: 'Monthly Revenue',
    statPendingPayments: 'Pending Payments',
    statOccupancyRate: 'Occupancy Rate',
    occupancyTrend: 'Monthly Occupancy Trend',
    revenueByChannel: 'Revenue by Channel',
    todayArrivals: "Today's Check-ins",
    todayDepartures: "Today's Check-outs",

    // Common Buttons
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    confirm: 'Confirm',
    close: 'Close',
    downloadPdf: 'Download PDF',
    downloadExcel: 'Export Excel',
    sendWhatsApp: 'Send WhatsApp',
    checkInAction: 'Check-In',
    checkOutAction: 'Check-Out',

    // Notifications
    notificationsTitle: 'Hostel Notifications',
    markAllRead: 'Mark all as read',
    noNotifications: 'No pending notifications',

    // AI Assistant
    aiTitle: 'Hostal Saveva AI Assistant',
    aiPlaceholder: 'Ask a question (e.g., Who departs tomorrow? Monthly revenue?)...',
    aiDisclaimer: 'Connected live to Hostal Saveva PMS database.',
  },
};

export const getTranslation = (lang: Language, key: keyof typeof DICTIONARY['es']) => {
  return DICTIONARY[lang][key] || DICTIONARY['es'][key] || key;
};

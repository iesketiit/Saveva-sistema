'use client';

import React, { useEffect, useState } from 'react';
import { usePms } from '@/context/PmsContext';
import { useAuth } from '@/context/AuthContext';
import { LoginScreen } from '@/components/auth/LoginScreen';
import { Navbar } from '@/components/Navbar';
import { Sidebar } from '@/components/Sidebar';

// Views
import { DashboardView } from '@/components/DashboardView';
import { VisualMapView } from '@/components/VisualMapView';
import { CalendarView } from '@/components/CalendarView';
import { RoomsView } from '@/components/RoomsView';
import { GuestsView } from '@/components/GuestsView';
import { ReservationsView } from '@/components/ReservationsView';
import { HousekeepingView } from '@/components/HousekeepingView';
import { PaymentsView } from '@/components/PaymentsView';
import { ReportsView } from '@/components/ReportsView';
import { WhatsAppView } from '@/components/WhatsAppView';
import { AuditLogView } from '@/components/AuditLogView';
import { AiAssistantView } from '@/components/AiAssistantView';
import { UsersView } from '@/components/UsersView';

// Modals
import { NewBookingModal } from '@/components/modals/NewBookingModal';
import { CheckInModal } from '@/components/modals/CheckInModal';
import { CheckOutModal } from '@/components/modals/CheckOutModal';
import { NewGuestModal } from '@/components/modals/NewGuestModal';
import { AiAssistantModal } from '@/components/modals/AiAssistantModal';
import { OnboardingTour, onboardingSeenKey } from '@/components/OnboardingTour';

// Punto de entrada real de la página: protege toda la app detrás de sesión
// iniciada. Sin sesión válida, solo se puede ver LoginScreen — nada del PMS
// se renderiza ni es accesible.
export default function Page() {
  const { currentUser, isLoading, loadError } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-xs text-slate-400">
        Cargando...
      </div>
    );
  }

  // Diagnóstico: antes, si authService.getCurrentUser() fallaba (reglas de
  // Firestore no publicadas, configuración de Firebase incompleta, etc.),
  // la pantalla se quedaba en "Cargando..." para siempre sin ninguna pista.
  // Ahora se muestra el error real y se puede seguir usando el login normal.
  if (loadError) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-50 dark:bg-slate-950 p-6 text-center">
        <p className="text-sm font-semibold text-red-500">No se pudo verificar la sesión</p>
        <p className="max-w-md text-xs text-slate-500 dark:text-slate-400 break-words">{loadError}</p>
        <p className="max-w-md text-xs text-slate-400 dark:text-slate-500">
          Revisa la configuración de Firebase (variables de entorno, reglas de Firestore publicadas,
          dominio autorizado en Authentication) y vuelve a cargar la página.
        </p>
        <LoginScreen />
      </div>
    );
  }

  if (!currentUser) {
    return <LoginScreen />;
  }

  return <PmsApp />;
}

function PmsApp() {
  const { currentUser } = useAuth();
  const { activeTab, setActiveTab } = usePms();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Modal triggers
  const [isAiAssistantModalOpen, setIsAiAssistantModalOpen] = useState(false);
  const [isNewBookingModalOpen, setIsNewBookingModalOpen] = useState(false);
  const [bookingPreselectedRoomId, setBookingPreselectedRoomId] = useState<string | undefined>(undefined);
  const [bookingPreselectedDateStr, setBookingPreselectedDateStr] = useState<string | undefined>(undefined);

  const [isCheckInModalOpen, setIsCheckInModalOpen] = useState(false);
  const [checkInResId, setCheckInResId] = useState('');

  const [isCheckOutModalOpen, setIsCheckOutModalOpen] = useState(false);
  const [checkOutResId, setCheckOutResId] = useState('');

  const [isNewGuestModalOpen, setIsNewGuestModalOpen] = useState(false);
  const [whatsAppResId, setWhatsAppResId] = useState<string | undefined>(undefined);
  const [whatsAppTemplateType, setWhatsAppTemplateType] = useState<string | undefined>(undefined);

  // Tutorial interactivo: se muestra solo (auto) la primera vez que cada
  // usuario inicia sesión en este navegador. Se puede reabrir manualmente
  // desde el menú de usuario en el Navbar.
  const [isTourOpen, setIsTourOpen] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    try {
      const seen = window.localStorage.getItem(onboardingSeenKey(currentUser.username));
      if (!seen) setIsTourOpen(true);
    } catch {
      // localStorage no disponible (modo privado, etc.) — simplemente no se auto-muestra.
    }
  }, [currentUser]);

  const handleCloseTour = () => {
    setIsTourOpen(false);
    if (currentUser) {
      try {
        window.localStorage.setItem(onboardingSeenKey(currentUser.username), '1');
      } catch {
        // Ignorar si localStorage no está disponible.
      }
    }
  };

  // Handlers
  const handleOpenNewBooking = (roomId?: string, dateStr?: string) => {
    setBookingPreselectedRoomId(roomId);
    setBookingPreselectedDateStr(dateStr);
    setIsNewBookingModalOpen(true);
  };

  const handleOpenCheckIn = (resId: string) => {
    setCheckInResId(resId);
    setIsCheckInModalOpen(true);
  };

  const handleOpenCheckOut = (resId: string) => {
    setCheckOutResId(resId);
    setIsCheckOutModalOpen(true);
  };

  const handleOpenWhatsApp = (resId: string, templateType?: string) => {
    setWhatsAppResId(resId);
    setWhatsAppTemplateType(templateType);
    setActiveTab('whatsapp');
  };

  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardView
            onOpenNewBooking={() => handleOpenNewBooking()}
            onOpenCheckIn={handleOpenCheckIn}
            onOpenCheckOut={handleOpenCheckOut}
            onOpenWhatsApp={handleOpenWhatsApp}
          />
        );
      case 'mapa':
        return (
          <VisualMapView
            onOpenCheckIn={handleOpenCheckIn}
            onOpenCheckOut={handleOpenCheckOut}
            onOpenWhatsApp={handleOpenWhatsApp}
            onOpenNewBookingWithRoom={(roomId) => handleOpenNewBooking(roomId)}
          />
        );
      case 'calendario':
        return (
          <CalendarView
            onOpenNewBookingWithDate={(roomId, dateStr) => handleOpenNewBooking(roomId, dateStr)}
            onOpenWhatsApp={handleOpenWhatsApp}
          />
        );
      case 'habitaciones':
        return <RoomsView />;
      case 'huespedes':
        return <GuestsView onOpenNewGuestModal={() => setIsNewGuestModalOpen(true)} />;
      case 'reservas':
        return (
          <ReservationsView
            onOpenNewBookingModal={() => handleOpenNewBooking()}
            onOpenCheckIn={handleOpenCheckIn}
            onOpenCheckOut={handleOpenCheckOut}
            onOpenWhatsApp={handleOpenWhatsApp}
            onOpenPaymentModal={() => setActiveTab('pagos')}
          />
        );
      case 'limpieza':
        return <HousekeepingView />;
      case 'pagos':
        return <PaymentsView />;
      case 'reportes':
        return <ReportsView />;
      case 'whatsapp':
        return <WhatsAppView initialResId={whatsAppResId} initialTemplateType={whatsAppTemplateType} />;
      case 'bitacora':
        return <AuditLogView />;
      case 'asistente':
        return <AiAssistantView />;
      case 'usuarios':
        return currentUser?.role === 'admin' ? (
          <UsersView />
        ) : (
          <DashboardView
            onOpenNewBooking={() => handleOpenNewBooking()}
            onOpenCheckIn={handleOpenCheckIn}
            onOpenCheckOut={handleOpenCheckOut}
            onOpenWhatsApp={handleOpenWhatsApp}
          />
        );
      default:
        return (
          <DashboardView
            onOpenNewBooking={() => handleOpenNewBooking()}
            onOpenCheckIn={handleOpenCheckIn}
            onOpenCheckOut={handleOpenCheckOut}
            onOpenWhatsApp={handleOpenWhatsApp}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col font-sans antialiased selection:bg-amber-500 selection:text-white">
      {/* Top Navbar */}
      <Navbar
        onOpenMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        onOpenAiAssistant={() => setIsAiAssistantModalOpen(true)}
        onOpenTour={() => setIsTourOpen(true)}
        onOpenWhatsApp={handleOpenWhatsApp}
      />

      {/* Main Workspace with Sidebar */}
      <div className="flex flex-1">
        <Sidebar
          isMobileOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
          onOpenNewBookingModal={() => handleOpenNewBooking()}
        />

        {/* Content Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden max-w-7xl mx-auto w-full">
          {renderActiveView()}
        </main>
      </div>

      {/* Modals */}
      <AiAssistantModal
        isOpen={isAiAssistantModalOpen}
        onClose={() => setIsAiAssistantModalOpen(false)}
        onOpenFullView={() => setActiveTab('asistente')}
      />

      <NewBookingModal
        isOpen={isNewBookingModalOpen}
        onClose={() => setIsNewBookingModalOpen(false)}
        preselectedRoomId={bookingPreselectedRoomId}
        preselectedDateStr={bookingPreselectedDateStr}
      />

      <CheckInModal
        isOpen={isCheckInModalOpen}
        onClose={() => setIsCheckInModalOpen(false)}
        reservationId={checkInResId}
      />

      <CheckOutModal
        isOpen={isCheckOutModalOpen}
        onClose={() => setIsCheckOutModalOpen(false)}
        reservationId={checkOutResId}
      />

      <NewGuestModal
        isOpen={isNewGuestModalOpen}
        onClose={() => setIsNewGuestModalOpen(false)}
      />

      <OnboardingTour isOpen={isTourOpen} onClose={handleCloseTour} />
    </div>
  );
}

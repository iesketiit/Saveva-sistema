'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  LayoutDashboard,
  Grid,
  BedDouble,
  CalendarCheck,
  Sparkles,
  CreditCard,
  X,
  ArrowRight,
  ArrowLeft,
  PartyPopper,
} from 'lucide-react';

interface OnboardingTourProps {
  isOpen: boolean;
  onClose: () => void;
}

interface TourStep {
  icon: React.ElementType;
  title: string;
  description: string;
  color: string;
}

const STEPS: TourStep[] = [
  {
    icon: LayoutDashboard,
    title: '¡Bienvenido/a a Saveva!',
    description:
      'Este es tu Panel Principal. Aquí ves de un vistazo cuántas habitaciones están disponibles u ocupadas, quién llega o se va hoy, y si hay pagos pendientes por cobrar.',
    color: 'amber',
  },
  {
    icon: BedDouble,
    title: 'Habitaciones',
    description:
      'Las 22 habitaciones de Casa Blanca y Casa Amarilla están organizadas en tarjetas. Antes de recibir reservas, entra aquí y define el precio por noche de cada una — arrancan sin precio a propósito.',
    color: 'emerald',
  },
  {
    icon: Grid,
    title: 'Mapa Visual',
    description:
      'Una vista de todo el hostal de un vistazo, con colores según el estado de cada habitación: disponible, ocupada, en limpieza, etc. Ideal para revisar todo en segundos.',
    color: 'purple',
  },
  {
    icon: CalendarCheck,
    title: 'Nueva Reserva',
    description:
      'El botón amarillo "Nueva Reserva" lo vas a ver en varias pantallas. Ahí eliges habitación, fechas y huésped — si el huésped es nuevo, lo puedes crear sin salir del formulario.',
    color: 'blue',
  },
  {
    icon: Sparkles,
    title: 'Limpieza',
    description:
      'Cuando un huésped hace check-out, su habitación pasa automáticamente a "Pendiente de Limpieza". Desde esta sección marcas cuándo queda lista para el siguiente huésped.',
    color: 'cyan',
  },
  {
    icon: CreditCard,
    title: 'Pagos',
    description:
      'Aquí registras abonos y ves los saldos pendientes de cada reserva. El Dashboard también te avisa si hay cobros pendientes.',
    color: 'rose',
  },
  {
    icon: PartyPopper,
    title: '¡Listo para empezar!',
    description:
      'Eso es todo lo esencial. Puedes volver a ver este tutorial cuando quieras desde tu menú de usuario, arriba a la derecha.',
    color: 'amber',
  },
];

const colorClasses: Record<string, { bg: string; text: string; ring: string }> = {
  amber: { bg: 'bg-amber-100 dark:bg-amber-950/60', text: 'text-amber-600 dark:text-amber-400', ring: 'bg-amber-500' },
  emerald: { bg: 'bg-emerald-100 dark:bg-emerald-950/60', text: 'text-emerald-600 dark:text-emerald-400', ring: 'bg-emerald-500' },
  purple: { bg: 'bg-purple-100 dark:bg-purple-950/60', text: 'text-purple-600 dark:text-purple-400', ring: 'bg-purple-500' },
  blue: { bg: 'bg-blue-100 dark:bg-blue-950/60', text: 'text-blue-600 dark:text-blue-400', ring: 'bg-blue-500' },
  cyan: { bg: 'bg-cyan-100 dark:bg-cyan-950/60', text: 'text-cyan-600 dark:text-cyan-400', ring: 'bg-cyan-500' },
  rose: { bg: 'bg-rose-100 dark:bg-rose-950/60', text: 'text-rose-600 dark:text-rose-400', ring: 'bg-rose-500' },
};

export const OnboardingTour: React.FC<OnboardingTourProps> = ({ isOpen, onClose }) => {
  const [stepIndex, setStepIndex] = useState(0);

  // Reinicia al primer paso cada vez que se abre el tutorial.
  useEffect(() => {
    if (isOpen) setStepIndex(0);
  }, [isOpen]);

  if (!isOpen) return null;

  const step = STEPS[stepIndex];
  const Icon = step.icon;
  const c = colorClasses[step.color];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === STEPS.length - 1;

  const handleNext = () => {
    if (isLast) {
      onClose();
    } else {
      setStepIndex((i) => i + 1);
    }
  };

  const handlePrev = () => {
    if (!isFirst) setStepIndex((i) => i - 1);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <AnimatePresence mode="wait">
        <motion.div
          key={stepIndex}
          initial={{ opacity: 0, y: 12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.2 }}
          className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-sm p-6"
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
            aria-label="Cerrar tutorial"
            title="Cerrar tutorial"
          >
            <X className="w-5 h-5" />
          </button>

          <div className={`w-14 h-14 rounded-2xl ${c.bg} ${c.text} flex items-center justify-center mb-4`}>
            <Icon className="w-7 h-7" />
          </div>

          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{step.title}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
            {step.description}
          </p>

          {/* Progress dots */}
          <div className="flex items-center gap-1.5 mb-5">
            {STEPS.map((_, i) => (
              <div
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === stepIndex ? `w-6 ${c.ring}` : 'w-1.5 bg-slate-200 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            {!isFirst ? (
              <button
                onClick={handlePrev}
                className="flex items-center gap-1 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Anterior</span>
              </button>
            ) : (
              <button
                onClick={onClose}
                className="px-3 py-2 text-xs font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
              >
                Saltar tutorial
              </button>
            )}

            <button
              onClick={handleNext}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs rounded-xl shadow-sm transition"
            >
              <span>{isLast ? 'Empezar a usar Saveva' : 'Siguiente'}</span>
              {!isLast && <ArrowRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

// Clave de localStorage para recordar si este usuario ya vio el tutorial.
export const onboardingSeenKey = (username: string) => `saveva_onboarding_seen_${username}`;

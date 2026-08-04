'use client';

import React from 'react';
import { usePms } from '@/context/PmsContext';
import {
  exportReservationsPDF,
  exportReservationsExcel,
  exportGuestsPDF,
  exportGuestsExcel,
  exportPaymentsPDF,
  exportPaymentsExcel,
} from '@/lib/export-utils';
import {
  FileSpreadsheet,
  FileText,
  Download,
  BarChart3,
  PieChart,
  Calendar,
  Building,
  Sparkles,
} from 'lucide-react';

export const ReportsView: React.FC = () => {
  const { rooms, reservations, guests, payments, language } = usePms();

  const occupiedCount = rooms.filter((r) => r.status === 'ocupada').length;
  const occupancyPercent = Math.round((occupiedCount / rooms.length) * 100);
  const totalRevenue = payments.filter((p) => p.type === 'ingreso').reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <FileSpreadsheet className="w-6 h-6 text-amber-500" />
          <span>Centro de Reportes & Exportación Oficial</span>
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Generación de documentos PDF formateados para contabilidad y libros oficiales en Excel.
        </p>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-400 block">Total Habitaciones</span>
          <span className="text-3xl font-black text-slate-900 dark:text-white mt-1 block">22</span>
          <span className="text-[11px] text-slate-500">Casa Blanca (9) + Casa Amarilla (13)</span>
        </div>
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-400 block">Tasa Ocupación Actual</span>
          <span className="text-3xl font-black text-amber-600 dark:text-amber-400 mt-1 block">{occupancyPercent}%</span>
          <span className="text-[11px] text-slate-500">{occupiedCount} habitaciones ocupadas hoy</span>
        </div>
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-400 block">Recaudación Total</span>
          <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1 block">
            ${totalRevenue.toLocaleString('es-CL')}
          </span>
          <span className="text-[11px] text-slate-500">Acumulado en caja</span>
        </div>
      </div>

      {/* Export Modules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Module 1: Reservations */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="p-3 bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-300 rounded-2xl w-fit mb-3">
              <Calendar className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Reporte de Reservas</h3>
            <p className="text-xs text-slate-500 mt-1">
              Listado completo de reservas, fechas de check-in/out, canal de origen y saldos pendientes.
            </p>
          </div>

          <div className="space-y-2 mt-6">
            <button
              onClick={() => exportReservationsPDF(reservations)}
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" />
              <span>Descargar PDF Informes</span>
            </button>
            <button
              onClick={() => exportReservationsExcel(reservations)}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-2"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Descargar Planilla Excel</span>
            </button>
          </div>
        </div>

        {/* Module 2: Guests Directory */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="p-3 bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 rounded-2xl w-fit mb-3">
              <FileText className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Directorio de Huéspedes</h3>
            <p className="text-xs text-slate-500 mt-1">
              Base de datos de huéspedes, pasaportes, números telefónicos y frecuencia de estadías.
            </p>
          </div>

          <div className="space-y-2 mt-6">
            <button
              onClick={() => exportGuestsPDF(guests)}
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" />
              <span>Descargar PDF Huéspedes</span>
            </button>
            <button
              onClick={() => exportGuestsExcel(guests)}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-2"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Descargar Excel Huéspedes</span>
            </button>
          </div>
        </div>

        {/* Module 3: Cash & Financials */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="p-3 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 rounded-2xl w-fit mb-3">
              <BarChart3 className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Arqueo de Caja & Contabilidad</h3>
            <p className="text-xs text-slate-500 mt-1">
              Informe detallado de ingresos por medio de pago (Efectivo, Transferencias, Webpay).
            </p>
          </div>

          <div className="space-y-2 mt-6">
            <button
              onClick={() => exportPaymentsPDF(payments)}
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" />
              <span>Descargar PDF Arqueo Caja</span>
            </button>
            <button
              onClick={() => exportPaymentsExcel(payments)}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-2"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Descargar Excel Arqueo</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

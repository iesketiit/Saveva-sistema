'use client';

import React, { useState } from 'react';
import { usePms } from '@/context/PmsContext';
import { HousekeepingStatus, CleaningTask, House } from '@/types/pms';
import { getTranslation } from '@/lib/i18n';
import {
  Sparkles,
  CheckCircle2,
  Clock,
  UserCheck,
  Building2,
  Columns,
  ListFilter,
  ArrowRight,
} from 'lucide-react';
import { motion } from 'motion/react';

export const HousekeepingView: React.FC = () => {
  const { cleaningTasks, updateCleaningStatus, rooms, language } = usePms();
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [houseFilter, setHouseFilter] = useState<'ALL' | House>('ALL');

  const filteredTasks = cleaningTasks.filter((t) => {
    if (houseFilter === 'ALL') return true;
    return t.house === houseFilter;
  });

  const columns: { id: HousekeepingStatus; label: string; bg: string; badge: string }[] = [
    { id: 'pendiente', label: 'Pendiente de Limpieza', bg: 'bg-amber-50 dark:bg-amber-950/30', badge: 'bg-amber-500 text-white' },
    { id: 'en_limpieza', label: 'En Limpieza', bg: 'bg-cyan-50 dark:bg-cyan-950/30', badge: 'bg-cyan-500 text-white' },
    { id: 'lista', label: 'Lista / Inspeccionada', bg: 'bg-emerald-50 dark:bg-emerald-950/30', badge: 'bg-emerald-500 text-white' },
    { id: 'disponible', label: 'Disponible', bg: 'bg-slate-50 dark:bg-slate-800/40', badge: 'bg-slate-600 text-white' },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-amber-500" />
            <span>Módulo de Limpieza & Camareras</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Gestión en tiempo real del estado de preparación de las 22 habitaciones.
          </p>
        </div>

        {/* Controls: House filter & View toggle */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl text-xs">
            <button
              onClick={() => setHouseFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl font-semibold transition ${
                houseFilter === 'ALL'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              Todas
            </button>
            <button
              onClick={() => setHouseFilter('CASA_BLANCA')}
              className={`px-3 py-1.5 rounded-xl font-semibold transition ${
                houseFilter === 'CASA_BLANCA'
                  ? 'bg-white dark:bg-slate-700 text-amber-600 shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              Casa Blanca
            </button>
            <button
              onClick={() => setHouseFilter('CASA_AMARILLA')}
              className={`px-3 py-1.5 rounded-xl font-semibold transition ${
                houseFilter === 'CASA_AMARILLA'
                  ? 'bg-white dark:bg-slate-700 text-yellow-600 shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              Casa Amarilla
            </button>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl">
            <button
              onClick={() => setViewMode('kanban')}
              className={`p-1.5 rounded-xl transition ${
                viewMode === 'kanban'
                  ? 'bg-white dark:bg-slate-700 text-amber-500 shadow-sm'
                  : 'text-slate-400'
              }`}
              title="Vista Kanban"
            >
              <Columns className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-xl transition ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-700 text-amber-500 shadow-sm'
                  : 'text-slate-400'
              }`}
              title="Vista Lista"
            >
              <ListFilter className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Kanban Board */}
      {viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {columns.map((col) => {
            const tasksInCol = filteredTasks.filter((t) => t.status === col.id);

            return (
              <div
                key={col.id}
                className={`p-4 rounded-3xl border border-slate-200 dark:border-slate-800 ${col.bg} min-h-[400px] flex flex-col`}
              >
                <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-200/50 dark:border-slate-700/50">
                  <span className="font-bold text-sm text-slate-900 dark:text-white">{col.label}</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${col.badge}`}>
                    {tasksInCol.length}
                  </span>
                </div>

                <div className="space-y-3 flex-1 overflow-y-auto">
                  {tasksInCol.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400 italic">
                      Sin tareas en esta columna
                    </div>
                  ) : (
                    tasksInCol.map((task) => (
                      <motion.div
                        key={task.id}
                        whileHover={{ y: -2 }}
                        className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-black text-base text-slate-900 dark:text-white">
                            Hab. {task.roomNumber}
                          </span>
                          <span className="text-[10px] uppercase font-bold text-slate-400">
                            {task.house === 'CASA_BLANCA' ? 'Casa Blanca' : 'Casa Amarilla'}
                          </span>
                        </div>

                        {task.notes && (
                          <p className="text-xs text-slate-600 dark:text-slate-300 italic">
                            &quot;{task.notes}&quot;
                          </p>
                        )}

                        <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1">
                          <span>Asignado: {task.assignedTo || 'Sin asignar'}</span>
                          <span>{task.updatedAt}</span>
                        </div>

                        {/* One-click Action Buttons */}
                        <div className="pt-2 flex flex-wrap gap-1 border-t border-slate-100 dark:border-slate-800">
                          {task.status === 'pendiente' && (
                            <button
                              onClick={() => updateCleaningStatus(task.id, 'en_limpieza', 'Rosa Morales')}
                              className="w-full py-1.5 bg-cyan-500 hover:bg-cyan-600 text-white font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1"
                            >
                              <span>Iniciar Limpieza</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {task.status === 'en_limpieza' && (
                            <button
                              onClick={() => updateCleaningStatus(task.id, 'disponible')}
                              className="w-full py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Marcar como Lista & Disponible</span>
                            </button>
                          )}
                        </div>
                      </motion.div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-bold text-sm text-slate-900 dark:text-white">
            Lista de Tareas de Camareras
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredTasks.map((task) => (
              <div key={task.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <span className="font-bold text-sm text-slate-900 dark:text-white block">
                    Habitación {task.roomNumber} ({task.house === 'CASA_BLANCA' ? 'Casa Blanca' : 'Casa Amarilla'})
                  </span>
                  <span className="text-xs text-slate-500">{task.notes}</span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 uppercase">
                    {task.status.replace('_', ' ')}
                  </span>
                  <button
                    onClick={() => updateCleaningStatus(task.id, 'disponible')}
                    className="px-3 py-1.5 bg-emerald-500 text-white font-bold text-xs rounded-xl"
                  >
                    Marcar Lista
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

'use client';

import React, { useState } from 'react';
import { usePms } from '@/context/PmsContext';
import { useAuth } from '@/context/AuthContext';
import { getTranslation } from '@/lib/i18n';
import {
  Bell,
  Search,
  Moon,
  Sun,
  Globe,
  Sparkles,
  ShieldCheck,
  UserCheck,
  Menu,
  X,
  CheckCircle2,
  LogOut,
  KeyRound,
  ChevronDown,
  HelpCircle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ChangePasswordModal } from '@/components/modals/ChangePasswordModal';

interface NavbarProps {
  onOpenMobileMenu?: () => void;
  onOpenAiAssistant?: () => void;
  onOpenGlobalSearch?: () => void;
  onOpenTour?: () => void;
  onOpenWhatsApp?: (resId: string, templateType?: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenMobileMenu,
  onOpenAiAssistant,
  onOpenGlobalSearch,
  onOpenTour,
  onOpenWhatsApp,
}) => {
  const {
    language,
    setLanguage,
    theme,
    setTheme,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    setActiveTab,
    globalQuery,
    setGlobalQuery,
  } = usePms();

  const { currentUser, logout } = useAuth();

  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const unreadNotifs = notifications.filter((n) => !n.read);

  const toggleLanguage = () => {
    setLanguage(language === 'es' ? 'en' : 'es');
  };

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  return (
    <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Mobile Menu Trigger + Brand Logo */}
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenMobileMenu}
            className="md:hidden p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
            aria-label="Toggle Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div
            onClick={() => setActiveTab('dashboard')}
            className="flex items-center gap-2 cursor-pointer group select-none"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/saveva-logo-full.png"
              alt="Hostal Saveva"
              className="h-9 w-auto object-contain group-hover:scale-105 transition-transform"
            />
            <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hidden sm:inline-block">
              PMS
            </span>
          </div>
        </div>

        {/* Center: Global Search Input */}
        <div className="flex-1 max-w-md mx-2 hidden md:block">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={globalQuery}
              onChange={(e) => {
                setGlobalQuery(e.target.value);
                if (onOpenGlobalSearch && e.target.value.trim().length > 0) {
                  onOpenGlobalSearch();
                }
              }}
              onFocus={() => {
                if (onOpenGlobalSearch) onOpenGlobalSearch();
              }}
              placeholder={getTranslation(language, 'globalSearchPlaceholder')}
              className="w-full pl-9 pr-12 py-1.5 text-sm bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/50 transition"
            />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono text-slate-400 bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded">
              Ctrl K
            </kbd>
          </div>
        </div>

        {/* Right: Actions (AI, Notifications, Lang, Role) */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* AI Assistant Button */}
          <button
            onClick={() => {
              if (onOpenAiAssistant) {
                onOpenAiAssistant();
              } else {
                setActiveTab('asistente');
              }
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-medium text-xs sm:text-sm shadow-md shadow-purple-500/20 hover:opacity-95 active:scale-95 transition"
            title="Abrir Asistente Virtual IA"
          >
            <Sparkles className="w-4 h-4 animate-pulse text-amber-300" />
            <span className="hidden sm:inline">{getTranslation(language, 'navAiAssistant')}</span>
          </button>

          {/* Notifications Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowNotifDropdown(!showNotifDropdown)}
              className="relative p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
              title="Notificaciones"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifs.length > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-bounce">
                  {unreadNotifs.length}
                </span>
              )}
            </button>

            {/* Dropdown Box */}
            <AnimatePresence>
              {showNotifDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 z-50 overflow-hidden"
                >
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-amber-500" />
                      <span className="font-semibold text-sm text-slate-900 dark:text-white">
                        {getTranslation(language, 'notificationsTitle')}
                      </span>
                    </div>
                    {unreadNotifs.length > 0 && (
                      <button
                        onClick={markAllNotificationsRead}
                        className="text-xs text-amber-600 dark:text-amber-400 hover:underline font-medium"
                      >
                        {getTranslation(language, 'markAllRead')}
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                        {getTranslation(language, 'noNotifications')}
                      </div>
                    ) : (
                      notifications.map((n) => {
                        // Mapea el tipo de notificación operativa a la
                        // plantilla de WhatsApp que corresponde, para que al
                        // tocarla se abra ya resaltada — la recepcionista no
                        // tiene que buscarla entre las 6 plantillas.
                        const templateTypeForNotif: Record<string, string> = {
                          checkin: 'llegada',
                          checkout: 'checkout_reminder',
                          pago: 'cobro',
                        };
                        const suggestedTemplate = templateTypeForNotif[n.type];

                        return (
                        <div
                          key={n.id}
                          onClick={() => {
                            markNotificationRead(n.id);
                            if (n.reservationId && onOpenWhatsApp) {
                              onOpenWhatsApp(n.reservationId, suggestedTemplate);
                            } else if (n.linkTab) {
                              setActiveTab(n.linkTab);
                            }
                            setShowNotifDropdown(false);
                          }}
                          className={`p-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition ${
                            !n.read ? 'bg-amber-50/40 dark:bg-amber-950/20' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-medium text-xs text-slate-900 dark:text-white">
                              {n.title}
                            </span>
                            <span className="text-[10px] text-slate-400 whitespace-nowrap">
                              {n.timestamp}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                            {n.message}
                          </p>
                          {n.reservationId && suggestedTemplate && (
                            <span className="inline-block mt-1.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                              Toca para enviar recordatorio por WhatsApp →
                            </span>
                          )}
                        </div>
                        );
                      })
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Language Toggle */}
          <button
            onClick={toggleLanguage}
            className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition flex items-center gap-1 font-semibold text-xs"
            title="Cambiar Idioma / Switch Language"
          >
            <Globe className="w-4 h-4 text-slate-500" />
            <span>{language.toUpperCase()}</span>
          </button>

          {/* User Menu & Session */}
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                currentUser?.role === 'admin'
                  ? 'bg-purple-50 dark:bg-purple-950/50 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300'
                  : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {currentUser?.role === 'admin' ? (
                <ShieldCheck className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              ) : (
                <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              )}
              <span className="max-w-[110px] truncate">{currentUser?.name || '—'}</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-60" />
            </button>

            <AnimatePresence>
              {showUserMenu && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 z-50 overflow-hidden"
                >
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700">
                    <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                      {currentUser?.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {currentUser?.role === 'admin'
                        ? getTranslation(language, 'roleAdmin')
                        : getTranslation(language, 'roleReception')}
                      {' · '}@{currentUser?.username}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setIsChangePasswordOpen(true);
                      setShowUserMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition text-left"
                  >
                    <KeyRound className="w-4 h-4 text-slate-400" />
                    <span>Cambiar Contraseña</span>
                  </button>
                  {onOpenTour && (
                    <button
                      onClick={() => {
                        onOpenTour();
                        setShowUserMenu(false);
                      }}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition text-left"
                    >
                      <HelpCircle className="w-4 h-4 text-slate-400" />
                      <span>Ver Tutorial</span>
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition text-left"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Cerrar Sesión</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <ChangePasswordModal isOpen={isChangePasswordOpen} onClose={() => setIsChangePasswordOpen(false)} />
    </header>
  );
};

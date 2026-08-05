'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { authService } from '@/lib/services';
import { Building2, Lock, User, AlertCircle, ArrowLeft, ShieldQuestion, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type ScreenMode = 'login' | 'forgot-username' | 'forgot-question' | 'forgot-success';

export const LoginScreen: React.FC = () => {
  const { login } = useAuth();

  const [mode, setMode] = useState<ScreenMode>('login');

  // Login form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Recovery flow state
  const [recoveryUsername, setRecoveryUsername] = useState('');
  const [securityQuestion, setSecurityQuestion] = useState('');
  const [securityAnswer, setSecurityAnswer] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const resetToLogin = () => {
    setMode('login');
    setErrorMsg('');
    setRecoveryUsername('');
    setSecurityQuestion('');
    setSecurityAnswer('');
    setNewPassword('');
    setConfirmNewPassword('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    const result = await login(username, password);
    setIsSubmitting(false);
    if (!result.success) {
      setErrorMsg(result.message);
    }
  };

  const handleFindUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    const result = await authService.getSecurityQuestion(recoveryUsername);
    setIsSubmitting(false);
    if (!result.success || !result.question) {
      setErrorMsg(result.message || 'No se pudo continuar.');
      return;
    }
    setSecurityQuestion(result.question);
    setMode('forgot-question');
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (newPassword !== confirmNewPassword) {
      setErrorMsg('Las contraseñas no coinciden.');
      return;
    }
    setIsSubmitting(true);
    const result = await authService.resetPasswordWithSecurityAnswer(
      recoveryUsername,
      securityAnswer,
      newPassword
    );
    setIsSubmitting(false);
    if (!result.success) {
      setErrorMsg(result.message || 'No se pudo restablecer la contraseña.');
      return;
    }
    setMode('forgot-success');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-800 p-8"
      >
        {/* Brand */}
        <div className="flex flex-col items-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 to-yellow-400 flex items-center justify-center text-white shadow-md shadow-amber-500/20 mb-3">
            <Building2 className="w-7 h-7" />
          </div>
          <h1 className="font-bold text-xl text-slate-900 dark:text-white">HOSTAL SAVEVA</h1>
          <p className="text-xs text-slate-500">Sistema de Gestión Hotelera (PMS)</p>
        </div>

        <AnimatePresence mode="wait">
          {mode === 'login' && (
            <motion.form
              key="login"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onSubmit={handleLogin}
              className="space-y-4 text-xs"
            >
              {errorMsg && (
                <div className="p-3 bg-rose-100 border border-rose-300 text-rose-800 rounded-2xl flex items-center gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label className="font-semibold block mb-1 text-slate-700 dark:text-slate-300">Usuario</label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    autoFocus
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-9 pr-3 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold block mb-1 text-slate-700 dark:text-slate-300">Contraseña</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-3 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-semibold rounded-xl transition"
              >
                {isSubmitting ? 'Ingresando...' : 'Ingresar'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('forgot-username');
                  setErrorMsg('');
                }}
                className="w-full text-center text-amber-600 dark:text-amber-400 font-semibold hover:underline pt-1"
              >
                ¿Olvidaste tu contraseña?
              </button>
            </motion.form>
          )}

          {mode === 'forgot-username' && (
            <motion.form
              key="forgot-username"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onSubmit={handleFindUser}
              className="space-y-4 text-xs"
            >
              <p className="text-slate-500">Ingresa tu usuario para continuar con la recuperación.</p>

              {errorMsg && (
                <div className="p-3 bg-rose-100 border border-rose-300 text-rose-800 rounded-2xl flex items-center gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label className="font-semibold block mb-1 text-slate-700 dark:text-slate-300">Usuario</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={recoveryUsername}
                  onChange={(e) => setRecoveryUsername(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-semibold rounded-xl transition"
              >
                Continuar
              </button>

              <button
                type="button"
                onClick={resetToLogin}
                className="w-full flex items-center justify-center gap-1.5 text-slate-500 font-semibold hover:underline pt-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Volver al inicio de sesión</span>
              </button>
            </motion.form>
          )}

          {mode === 'forgot-question' && (
            <motion.form
              key="forgot-question"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onSubmit={handleResetPassword}
              className="space-y-4 text-xs"
            >
              {errorMsg && (
                <div className="p-3 bg-rose-100 border border-rose-300 text-rose-800 rounded-2xl flex items-center gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 flex items-start gap-2">
                <ShieldQuestion className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span className="font-semibold text-slate-700 dark:text-slate-300">{securityQuestion}</span>
              </div>

              <div>
                <label className="font-semibold block mb-1 text-slate-700 dark:text-slate-300">Respuesta</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={securityAnswer}
                  onChange={(e) => setSecurityAnswer(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-semibold block mb-1 text-slate-700 dark:text-slate-300">Nueva Contraseña</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-semibold block mb-1 text-slate-700 dark:text-slate-300">
                  Confirmar Nueva Contraseña
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-semibold rounded-xl transition"
              >
                Restablecer Contraseña
              </button>

              <button
                type="button"
                onClick={resetToLogin}
                className="w-full flex items-center justify-center gap-1.5 text-slate-500 font-semibold hover:underline pt-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Volver al inicio de sesión</span>
              </button>
            </motion.form>
          )}

          {mode === 'forgot-success' && (
            <motion.div
              key="forgot-success"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-4 text-xs text-center"
            >
              <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <p className="font-semibold text-slate-700 dark:text-slate-300">
                Tu contraseña fue restablecida correctamente. Ya puedes ingresar con tu nueva contraseña.
              </p>
              <button
                onClick={resetToLogin}
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-xl transition"
              >
                Ir a Iniciar Sesión
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

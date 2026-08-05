'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { usePms } from '@/context/PmsContext';
import { authService } from '@/lib/services';
import { PublicUser } from '@/types/auth';
import { UserRole } from '@/types/pms';
import {
  UserCog,
  Plus,
  X,
  ShieldCheck,
  UserCheck,
  KeyRound,
  Ban,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const UsersView: React.FC = () => {
  const { currentUser } = useAuth();
  const { resetSystemData } = usePms();
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState<PublicUser | null>(null);
  const [toggleTarget, setToggleTarget] = useState<PublicUser | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [resetDone, setResetDone] = useState(false);

  const [formError, setFormError] = useState('');
  const [formNotice, setFormNotice] = useState('');

  const refresh = useCallback(async () => {
    setIsLoading(true);
    const list = await authService.listUsers();
    setUsers(list);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <UserCog className="w-6 h-6 text-amber-500" />
            <span>Usuarios del Sistema ({users.length})</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Administra las cuentas de acceso de Administración y Recepción.
          </p>
        </div>

        <button
          onClick={() => {
            setFormError('');
            setFormNotice('');
            setIsCreateOpen(true);
          }}
          className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 text-white font-semibold rounded-2xl shadow-md hover:from-amber-600 hover:to-amber-700 active:scale-95 transition text-xs flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Crear Usuario</span>
        </button>
      </div>

      {/* Users Grid */}
      {isLoading ? (
        <div className="text-center text-xs text-slate-400 py-10">Cargando usuarios...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {users.map((user) => (
            <div
              key={user.id}
              className={`bg-white dark:bg-slate-900 rounded-2xl border shadow-sm p-5 flex flex-col justify-between transition ${
                user.active
                  ? 'border-slate-200 dark:border-slate-800 hover:border-amber-500/50'
                  : 'border-slate-200 dark:border-slate-800 opacity-60'
              }`}
            >
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-sm font-black text-slate-900 dark:text-white block">{user.name}</span>
                    <span className="text-xs text-slate-500">@{user.username}</span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase flex items-center gap-1 ${
                      user.role === 'admin'
                        ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-200'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                    }`}
                  >
                    {user.role === 'admin' ? (
                      <ShieldCheck className="w-3 h-3" />
                    ) : (
                      <UserCheck className="w-3 h-3" />
                    )}
                    {user.role === 'admin' ? 'Admin' : 'Recepción'}
                  </span>
                </div>

                <div className="mt-3 text-[11px] text-slate-500 space-y-0.5">
                  <p>Creado: {user.createdAt}</p>
                  {!user.active && <p className="text-rose-500 font-semibold">Cuenta desactivada</p>}
                  {user.id === currentUser?.id && (
                    <p className="text-amber-600 dark:text-amber-400 font-semibold">Esta es tu cuenta</p>
                  )}
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  onClick={() => {
                    setFormError('');
                    setResetTarget(user);
                  }}
                  className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition text-xs flex items-center gap-1 font-semibold"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Restablecer</span>
                </button>
                <button
                  onClick={() => {
                    setFormError('');
                    setToggleTarget(user);
                  }}
                  disabled={user.id === currentUser?.id}
                  className="p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 rounded-xl transition text-xs flex items-center gap-1 font-semibold disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>{user.active ? 'Desactivar' : 'Activar'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Zona de Peligro: Reiniciar Sistema */}
      <div className="bg-red-50 dark:bg-red-950/30 p-5 rounded-3xl border border-red-200 dark:border-red-900/50">
        <div className="flex items-center gap-2 mb-2">
          <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
          <h2 className="font-bold text-sm text-red-800 dark:text-red-300">Zona de Peligro</h2>
        </div>
        <p className="text-xs text-red-700 dark:text-red-400 mb-3">
          Reinicia el sistema a un estado limpio: elimina todos los huéspedes, reservas, pagos y
          tareas de limpieza, y deja todas las habitaciones fijas disponibles y sin precio (salvo
          la habitación 6, de uso interno). Esta acción no se puede deshacer.
        </p>
        <button
          onClick={() => {
            setResetConfirmText('');
            setResetDone(false);
            setShowResetConfirm(true);
          }}
          className="py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs rounded-xl transition flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reiniciar Sistema (dejar todo desocupado)</span>
        </button>
      </div>

      {/* Modal: Confirmar Reinicio del Sistema */}
      <AnimatePresence>
        {showResetConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-6 space-y-4"
            >
              {resetDone ? (
                <>
                  <div className="flex items-center gap-2 text-emerald-600">
                    <CheckCircle2 className="w-5 h-5" />
                    <h3 className="font-bold text-sm">Sistema reiniciado</h3>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Todas las habitaciones quedaron disponibles y sin precio. Se eliminaron
                    huéspedes, reservas, pagos y tareas de limpieza.
                  </p>
                  <button
                    onClick={() => setShowResetConfirm(false)}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition"
                  >
                    Listo
                  </button>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2 text-red-600">
                    <AlertTriangle className="w-5 h-5" />
                    <h3 className="font-bold text-sm">¿Reiniciar el sistema?</h3>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Esto eliminará permanentemente todos los huéspedes, reservas, pagos y tareas de
                    limpieza, y dejará las habitaciones disponibles y sin precio. No se puede
                    deshacer. Escribe <span className="font-mono font-bold">REINICIAR</span> para
                    confirmar.
                  </p>
                  <input
                    type="text"
                    value={resetConfirmText}
                    onChange={(e) => setResetConfirmText(e.target.value)}
                    placeholder="REINICIAR"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono"
                  />
                  <div className="flex gap-2 pt-1">
                    <button
                      disabled={resetConfirmText.trim().toUpperCase() !== 'REINICIAR'}
                      onClick={() => {
                        resetSystemData();
                        setResetDone(true);
                      }}
                      className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition"
                    >
                      Sí, reiniciar
                    </button>
                    <button
                      onClick={() => setShowResetConfirm(false)}
                      className="py-2.5 px-4 bg-slate-200 dark:bg-slate-800 rounded-xl font-semibold text-sm"
                    >
                      Cancelar
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal: Create User */}
      <CreateUserModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        createdBy={currentUser?.username || 'admin'}
        onCreated={refresh}
      />

      {/* Modal: Admin Reset Password */}
      <AnimatePresence>
        {resetTarget && (
          <ResetPasswordModal
            user={resetTarget}
            onClose={() => setResetTarget(null)}
            onDone={() => {
              setResetTarget(null);
              refresh();
            }}
          />
        )}
      </AnimatePresence>

      {/* Modal: Activate/Deactivate Confirm */}
      <AnimatePresence>
        {toggleTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-sm p-6 text-center"
            >
              <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <Ban className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                {toggleTarget.active ? '¿Desactivar cuenta?' : '¿Activar cuenta?'}
              </h3>
              <p className="text-xs text-slate-500 mt-1 mb-3">
                {toggleTarget.active
                  ? `${toggleTarget.name} no podrá iniciar sesión hasta que reactives su cuenta.`
                  : `${toggleTarget.name} podrá volver a iniciar sesión normalmente.`}
              </p>
              {formError && (
                <div className="mb-3 p-2.5 bg-rose-100 border border-rose-300 text-rose-800 rounded-xl flex items-center gap-2 text-[11px] font-semibold text-left">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}
              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    const result = await authService.setUserActive(toggleTarget.id, !toggleTarget.active);
                    if (!result.success) {
                      setFormError(result.message || 'No se pudo actualizar la cuenta.');
                      return;
                    }
                    setToggleTarget(null);
                    refresh();
                  }}
                  className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs rounded-xl"
                >
                  Confirmar
                </button>
                <button
                  onClick={() => setToggleTarget(null)}
                  className="py-2 px-4 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-xl"
                >
                  Cancelar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ---------- Create User Modal ----------

const CreateUserModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  createdBy: string;
  onCreated: () => void;
}> = ({ isOpen, onClose, createdBy, onCreated }) => {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState<UserRole>('recepcion');
  const [password, setPassword] = useState('');
  const [securityQuestion, setSecurityQuestion] = useState('');
  const [securityAnswer, setSecurityAnswer] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const resetForm = () => {
    setName('');
    setUsername('');
    setRole('recepcion');
    setPassword('');
    setSecurityQuestion('');
    setSecurityAnswer('');
    setErrorMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    const result = await authService.createUser(
      { name, username, role, password, securityQuestion, securityAnswer },
      createdBy
    );
    setIsSubmitting(false);
    if (!result.success) {
      setErrorMsg(result.message);
      return;
    }
    resetForm();
    onClose();
    onCreated();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-6 max-h-[90vh] overflow-y-auto"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Crear Nuevo Usuario</h3>
            <button
              onClick={() => {
                resetForm();
                onClose();
              }}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {errorMsg && (
            <div className="mb-3 p-3 bg-rose-100 border border-rose-300 text-rose-800 rounded-2xl flex items-center gap-2 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div>
              <label className="font-semibold block mb-1">Nombre Completo</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="font-semibold block mb-1">Usuario (login)</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ej. maria.lopez"
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="font-semibold block mb-1">Rol</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
              >
                <option value="recepcion">Recepción</option>
                <option value="admin">Administrador</option>
              </select>
            </div>

            <div>
              <label className="font-semibold block mb-1">Contraseña Inicial</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="text-[11px] text-slate-400 mb-2">
                Para que este usuario pueda recuperar su contraseña sin ayuda de un administrador.
              </p>
              <label className="font-semibold block mb-1">Pregunta de Seguridad</label>
              <input
                type="text"
                required
                value={securityQuestion}
                onChange={(e) => setSecurityQuestion(e.target.value)}
                placeholder="Ej. ¿Cuál es el nombre del hostal?"
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm mb-2"
              />
              <label className="font-semibold block mb-1">Respuesta</label>
              <input
                type="text"
                required
                value={securityAnswer}
                onChange={(e) => setSecurityAnswer(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-semibold rounded-xl transition"
              >
                {isSubmitting ? 'Creando...' : 'Crear Usuario'}
              </button>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  onClose();
                }}
                className="py-2.5 px-4 bg-slate-200 dark:bg-slate-800 rounded-xl font-semibold"
              >
                Cancelar
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

// ---------- Admin Reset Password Modal ----------

const ResetPasswordModal: React.FC<{
  user: PublicUser;
  onClose: () => void;
  onDone: () => void;
}> = ({ user, onClose, onDone }) => {
  const [newPassword, setNewPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    const result = await authService.adminResetPassword(user.id, newPassword);
    setIsSubmitting(false);
    if (!result.success) {
      setErrorMsg(result.message || 'No se pudo restablecer la contraseña.');
      return;
    }
    setSuccessMsg('Contraseña restablecida. Comunícasela al usuario de forma segura.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-sm p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Restablecer Contraseña de {user.name}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-3 p-3 bg-rose-100 border border-rose-300 text-rose-800 rounded-2xl flex items-center gap-2 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="mb-3 p-3 bg-emerald-100 border border-emerald-300 text-emerald-800 rounded-2xl flex items-center gap-2 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {!successMsg ? (
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div>
              <label className="font-semibold block mb-1">Nueva Contraseña</label>
              <input
                type="password"
                required
                minLength={6}
                autoFocus
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-semibold rounded-xl transition"
              >
                {isSubmitting ? 'Guardando...' : 'Restablecer'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="py-2.5 px-4 bg-slate-200 dark:bg-slate-800 rounded-xl font-semibold"
              >
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <button
            onClick={onDone}
            className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-xl transition"
          >
            Listo
          </button>
        )}
      </motion.div>
    </div>
  );
};

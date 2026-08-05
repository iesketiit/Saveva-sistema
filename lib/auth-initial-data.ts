import { AppUser } from '@/types/auth';

/**
 * Usuarios precargados. Las contraseñas NUNCA se guardan en texto plano —
 * estos hashes fueron generados con el mismo algoritmo que
 * lib/crypto-utils.ts (SHA-256 de `${salt}:${secreto}`).
 *
 * Credenciales por defecto (para el primer ingreso — se recomienda
 * cambiarlas desde "Mi Cuenta" apenas se conecte un backend real):
 *   Administrador → usuario: admin       contraseña: Saveva2026!
 *   Recepción     → usuario: recepcion   contraseña: Recepcion2026!
 *
 * Pregunta de seguridad de ambos usuarios de ejemplo: "¿Cuál es el nombre del hostal?"
 * Respuesta: saveva
 */
export const INITIAL_USERS: AppUser[] = [
  {
    id: 'user-admin-1',
    username: 'admin',
    name: 'Administrador Principal',
    role: 'admin',
    passwordHash: '9b3a9a598aa83d9c1e572f44e4b9a2f3579e062adb2a9a1e63ad900daa54b2f2',
    passwordSalt: '79c51428667a84d8399511e055787787',
    securityQuestion: '¿Cuál es el nombre del hostal?',
    securityAnswerHash: 'df5efbaa7f0b02d251d3c4effac7e9f898b54b0c6a5ca9231e2ccb5370839d65',
    securityAnswerSalt: '85471203c30f5a8c7788cdae6cf29616',
    active: true,
    createdAt: '2026-01-01',
    createdBy: 'sistema',
  },
  {
    id: 'user-recepcion-1',
    username: 'recepcion',
    name: 'Recepción Saveva',
    role: 'recepcion',
    passwordHash: '5c47d26d43e6ef41e9fc50069b0c679945ba1eeb2f8d9cd8741c24f3f45cb0c6',
    passwordSalt: '1401d2fbf54822683f723212ff92a7d7',
    securityQuestion: '¿Cuál es el nombre del hostal?',
    securityAnswerHash: '3675a334aaff0349bb07f4c07177c2f96d4d0bb6e54caa9f4d7440697654cdf1',
    securityAnswerSalt: '5616d33f0a462d6a09020eb88c167eb9',
    active: true,
    createdAt: '2026-01-01',
    createdBy: 'sistema',
  },
];

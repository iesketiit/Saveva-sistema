import { PmsDataService } from './types';

/**
 * Implementación de PmsDataService respaldada por localStorage del navegador.
 * Es la implementación "por defecto" mientras el sistema no está conectado
 * a un backend real. Replica exactamente el comportamiento que antes vivía
 * inline en PmsContext (mismas claves, mismo manejo de errores silencioso).
 */
export class LocalStorageDataService implements PmsDataService {
  async loadJSON<T>(key: string): Promise<T | null> {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return null;
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async saveJSON<T>(key: string, value: T): Promise<void> {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Almacenamiento lleno, modo privado, etc. Se ignora silenciosamente,
      // igual que el comportamiento original.
    }
  }

  async loadString(key: string): Promise<string | null> {
    if (typeof window === 'undefined') return null;
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  async saveString(key: string, value: string): Promise<void> {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignorado silenciosamente, igual que el comportamiento original.
    }
  }
}

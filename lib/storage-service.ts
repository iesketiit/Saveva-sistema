import { PmsDocument, DocumentCategory } from '@/types/pms';

const DB_NAME = 'SavevaStorageDB';
const DB_VERSION = 1;
const STORE_NAME = 'documents';

export interface StoredFileRecord {
  id: string;
  entityType: 'huesped' | 'reserva' | 'pago' | 'general';
  entityId: string;
  category: DocumentCategory;
  name: string;
  size: number;
  type: string;
  blob: Blob;
  uploadedAt: string;
  notes?: string;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is not available in this environment'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('entityType', 'entityType', { unique: false });
        store.createIndex('entityId', 'entityId', { unique: false });
        store.createIndex('category', 'category', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Convert stored IndexedDB blob record to PmsDocument with Object URL for instant preview
function recordToPmsDocument(record: StoredFileRecord): PmsDocument {
  const fileUrl = URL.createObjectURL(record.blob);
  return {
    id: record.id,
    entityType: record.entityType,
    entityId: record.entityId,
    category: record.category,
    name: record.name,
    size: record.size,
    type: record.type,
    fileUrl,
    uploadedAt: record.uploadedAt,
    notes: record.notes,
  };
}

export const StorageService = {
  async saveDocument(
    file: File,
    meta: {
      entityType: 'huesped' | 'reserva' | 'pago' | 'general';
      entityId: string;
      category: DocumentCategory;
      notes?: string;
    }
  ): Promise<PmsDocument> {
    const db = await openDB();
    const id = `doc-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const record: StoredFileRecord = {
      id,
      entityType: meta.entityType,
      entityId: meta.entityId,
      category: meta.category,
      name: file.name,
      size: file.size,
      type: file.type || 'application/octet-stream',
      blob: file,
      uploadedAt: new Date().toISOString(),
      notes: meta.notes || '',
    };

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.add(record);

      req.onsuccess = () => {
        resolve(recordToPmsDocument(record));
      };
      req.onerror = () => reject(req.error);
    });
  },

  async getDocumentsByEntity(
    entityType: 'huesped' | 'reserva' | 'pago' | 'general',
    entityId: string
  ): Promise<PmsDocument[]> {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();

        req.onsuccess = () => {
          const all: StoredFileRecord[] = req.result || [];
          const filtered = all.filter(
            (r) => r.entityType === entityType && r.entityId === entityId
          );
          resolve(filtered.map(recordToPmsDocument));
        };
        req.onerror = () => reject(req.error);
      });
    } catch {
      return [];
    }
  },

  async getAllDocuments(): Promise<PmsDocument[]> {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();

        req.onsuccess = () => {
          const all: StoredFileRecord[] = req.result || [];
          resolve(all.map(recordToPmsDocument));
        };
        req.onerror = () => reject(req.error);
      });
    } catch {
      return [];
    }
  },

  async deleteDocument(id: string): Promise<boolean> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);

      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  },

  async replaceDocument(id: string, newFile: File): Promise<PmsDocument> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(id);

      getReq.onsuccess = () => {
        const existing: StoredFileRecord = getReq.result;
        if (!existing) {
          reject(new Error('Document not found'));
          return;
        }

        const updatedRecord: StoredFileRecord = {
          ...existing,
          name: newFile.name,
          size: newFile.size,
          type: newFile.type || 'application/octet-stream',
          blob: newFile,
          uploadedAt: new Date().toISOString(),
        };

        const putReq = store.put(updatedRecord);
        putReq.onsuccess = () => resolve(recordToPmsDocument(updatedRecord));
        putReq.onerror = () => reject(putReq.error);
      };
      getReq.onerror = () => reject(getReq.error);
    });
  },
};

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  where,
} from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';
import { PmsDocument, DocumentCategory } from '@/types/pms';

/**
 * Reemplazo de la Fase 4: los archivos ya no viven en IndexedDB del
 * navegador (que no persiste entre dispositivos ni sobrevive un
 * "borrar datos del sitio"). Ahora:
 *
 *  - El archivo en sí se sube directo del navegador a Cloudinary (plan
 *    gratuito, sin costo — se eligió sobre Firebase Storage porque ese sí
 *    es de pago). La subida va firmada por nuestro servidor
 *    (/api/cloudinary/sign) para que nadie pueda subir a carpetas ajenas
 *    ni sin haber iniciado sesión.
 *  - Los METADATOS (a qué huésped/reserva pertenece, categoría, nombre,
 *    quién lo subió, etc.) se guardan en Firestore, colección `documents`,
 *    para poder listarlos y filtrarlos sin depender de Cloudinary para eso.
 *
 * Mantiene exactamente la misma interfaz pública (`StorageService.*`) que
 * la versión anterior sobre IndexedDB, así que components/FileManager.tsx
 * no necesita cambiar.
 */

const COLLECTION = 'documents';

// Campos internos que guardamos en Firestore además de lo que PmsDocument
// expone hacia la UI — necesarios para poder borrar/reemplazar el archivo
// correcto en Cloudinary después.
interface DocumentRecord extends PmsDocument {
  publicId: string;
  resourceType: string;
}

function toPmsDocument(record: DocumentRecord): PmsDocument {
  const { publicId, resourceType, ...pmsDoc } = record;
  return pmsDoc;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = await auth.currentUser?.getIdToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

interface CloudinarySignResponse {
  success: boolean;
  message?: string;
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  publicId: string;
}

async function uploadToCloudinary(
  file: File,
  meta: { entityType: PmsDocument['entityType']; entityId: string; category: DocumentCategory }
): Promise<{ secureUrl: string; publicId: string; resourceType: string; bytes: number }> {
  const signRes = await fetch('/api/cloudinary/sign', {
    method: 'POST',
    headers: await getAuthHeaders(),
    body: JSON.stringify(meta),
  });
  const sign = (await signRes.json()) as CloudinarySignResponse;
  if (!sign.success) {
    throw new Error(sign.message || 'No se pudo autorizar la subida.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', sign.apiKey);
  formData.append('timestamp', String(sign.timestamp));
  formData.append('signature', sign.signature);
  formData.append('folder', sign.folder);
  formData.append('public_id', sign.publicId);

  const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${sign.cloudName}/auto/upload`, {
    method: 'POST',
    body: formData,
  });
  const uploaded = await uploadRes.json();

  if (!uploadRes.ok) {
    throw new Error(uploaded?.error?.message || 'No se pudo subir el archivo.');
  }

  return {
    secureUrl: uploaded.secure_url,
    publicId: uploaded.public_id,
    resourceType: uploaded.resource_type,
    bytes: uploaded.bytes,
  };
}

async function deleteFromCloudinary(publicId: string, resourceType: string): Promise<void> {
  try {
    await fetch('/api/cloudinary/delete', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify({ publicId, resourceType }),
    });
  } catch {
    // Best-effort: si falla, el registro en Firestore se borra/actualiza
    // igual. Un archivo huérfano en Cloudinary no es crítico.
  }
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
    const uploaded = await uploadToCloudinary(file, meta);

    const id = `doc-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const record: DocumentRecord = {
      id,
      entityType: meta.entityType,
      entityId: meta.entityId,
      category: meta.category,
      name: file.name,
      size: file.size,
      type: file.type || 'application/octet-stream',
      fileUrl: uploaded.secureUrl,
      uploadedAt: new Date().toISOString(),
      notes: meta.notes || '',
      publicId: uploaded.publicId,
      resourceType: uploaded.resourceType,
    };

    await setDoc(doc(db, COLLECTION, id), record);
    return toPmsDocument(record);
  },

  async getDocumentsByEntity(
    entityType: 'huesped' | 'reserva' | 'pago' | 'general',
    entityId: string
  ): Promise<PmsDocument[]> {
    try {
      const q = query(
        collection(db, COLLECTION),
        where('entityType', '==', entityType),
        where('entityId', '==', entityId)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => toPmsDocument(d.data() as DocumentRecord));
    } catch {
      return [];
    }
  },

  async getAllDocuments(): Promise<PmsDocument[]> {
    try {
      const snap = await getDocs(collection(db, COLLECTION));
      return snap.docs.map((d) => toPmsDocument(d.data() as DocumentRecord));
    } catch {
      return [];
    }
  },

  async deleteDocument(id: string): Promise<boolean> {
    const snap = await getDoc(doc(db, COLLECTION, id));
    if (snap.exists()) {
      const record = snap.data() as DocumentRecord;
      await deleteFromCloudinary(record.publicId, record.resourceType);
    }
    await deleteDoc(doc(db, COLLECTION, id));
    return true;
  },

  async replaceDocument(id: string, newFile: File): Promise<PmsDocument> {
    const existingSnap = await getDoc(doc(db, COLLECTION, id));
    if (!existingSnap.exists()) {
      throw new Error('Document not found');
    }
    const existing = existingSnap.data() as DocumentRecord;

    const uploaded = await uploadToCloudinary(newFile, {
      entityType: existing.entityType,
      entityId: existing.entityId,
      category: existing.category,
    });

    // Borra el archivo viejo en Cloudinary después de que el nuevo ya subió
    // bien, para no quedarnos sin ninguno si la subida hubiera fallado.
    await deleteFromCloudinary(existing.publicId, existing.resourceType);

    const updatedRecord: DocumentRecord = {
      ...existing,
      name: newFile.name,
      size: newFile.size,
      type: newFile.type || 'application/octet-stream',
      fileUrl: uploaded.secureUrl,
      uploadedAt: new Date().toISOString(),
      publicId: uploaded.publicId,
      resourceType: uploaded.resourceType,
    };

    await setDoc(doc(db, COLLECTION, id), updatedRecord);
    return toPmsDocument(updatedRecord);
  },
};

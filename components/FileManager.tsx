'use client';

import React, { useState, useEffect, useRef } from 'react';
import { StorageService } from '@/lib/storage-service';
import { PmsDocument, DocumentCategory } from '@/types/pms';
import {
  FileText,
  UploadCloud,
  Trash2,
  RefreshCw,
  Eye,
  FileCheck,
  X,
  Download,
  Image as ImageIcon,
  FileCode2,
  Lock,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface FileManagerProps {
  entityType: 'huesped' | 'reserva' | 'pago' | 'general';
  entityId: string;
  entityName?: string;
  allowedCategories?: DocumentCategory[];
}

const CATEGORY_LABELS: Record<DocumentCategory, { label: string; icon: string; color: string }> = {
  cedula_pasaporte: { label: 'Cédula / Pasaporte', icon: '🪪', color: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200' },
  comprobante_pago: { label: 'Comprobante de Pago', icon: '🧾', color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200' },
  contrato: { label: 'Contrato', icon: '📜', color: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200' },
  documento_pdf: { label: 'Documento PDF Adicional', icon: '📄', color: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-200' },
};

export const FileManager: React.FC<FileManagerProps> = ({
  entityType,
  entityId,
  entityName,
  allowedCategories = ['cedula_pasaporte', 'comprobante_pago', 'contrato', 'documento_pdf'],
}) => {
  const [documents, setDocuments] = useState<PmsDocument[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<DocumentCategory>(allowedCategories[0]);
  const [isUploading, setIsUploading] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<PmsDocument | null>(null);
  const [notes, setNotes] = useState('');
  const [replaceDocId, setReplaceDocId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const loadDocuments = async () => {
    try {
      const docs = await StorageService.getDocumentsByEntity(entityType, entityId);
      setDocuments(docs);
    } catch (err) {
      console.error('Error loading documents:', err);
    }
  };

  useEffect(() => {
    let active = true;
    StorageService.getDocumentsByEntity(entityType, entityId).then((docs) => {
      if (active) setDocuments(docs);
    });
    return () => {
      active = false;
    };
  }, [entityType, entityId]);


  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      await StorageService.saveDocument(file, {
        entityType,
        entityId,
        category: selectedCategory,
        notes,
      });
      setNotes('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadDocuments();
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      alert(`Error al guardar el archivo en el servicio de almacenamiento.\n\n${detail}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleReplaceFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !replaceDocId) return;

    setIsUploading(true);
    try {
      await StorageService.replaceDocument(replaceDocId, file);
      setReplaceDocId(null);
      if (replaceInputRef.current) replaceInputRef.current.value = '';
      await loadDocuments();
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      alert(`Error al reemplazar el archivo.\n\n${detail}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (docId: string, docName: string) => {
    if (!confirm(`¿Estás seguro de eliminar el documento "${docName}"?`)) return;
    try {
      await StorageService.deleteDocument(docId);
      await loadDocuments();
      if (previewDoc?.id === docId) setPreviewDoc(null);
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      alert(`Error al eliminar el documento.\n\n${detail}`);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-4">
      {/* Upload Box */}
      <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <UploadCloud className="w-5 h-5 text-amber-500" />
            <span className="font-bold text-xs text-slate-900 dark:text-white">
              Subir Archivo Independiente {entityName ? `para ${entityName}` : ''}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="text-[11px] font-semibold text-slate-500">Categoría:</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as DocumentCategory)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
            >
              {allowedCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat].icon} {CATEGORY_LABELS[cat].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2">
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Nota opcional (ej: Pasaporte escaneado, Comprobante Transbank...)"
            className="flex-1 px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
          />

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept="image/*,application/pdf,.doc,.docx"
            className="hidden"
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="w-full sm:w-auto px-4 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5 shrink-0"
          >
            {isUploading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
            <span>Seleccionar y Subir</span>
          </button>
        </div>

        <p className="mt-2 text-[10px] text-slate-400">
          🔒 Los archivos se guardan en el servicio de almacenamiento aislado del sistema. Formatos permitidos: JPG, PNG, PDF.
        </p>
      </div>

      {/* Hidden input for replacing files */}
      <input
        type="file"
        ref={replaceInputRef}
        onChange={handleReplaceFile}
        accept="image/*,application/pdf,.doc,.docx"
        className="hidden"
      />

      {/* Document List */}
      <div className="space-y-2">
        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
          <span>Archivos Almacenados ({documents.length})</span>
          <span className="text-[10px] font-normal text-slate-400">Vista previa y gestión</span>
        </h4>

        {documents.length === 0 ? (
          <div className="p-6 text-center border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 text-slate-400 text-xs">
            No se han adjuntado archivos o comprobantes todavía.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {documents.map((doc) => {
              const catInfo = CATEGORY_LABELS[doc.category] || CATEGORY_LABELS.documento_pdf;
              const isImage = doc.type.startsWith('image/');
              const isPdf = doc.type.includes('pdf');

              return (
                <div
                  key={doc.id}
                  className="p-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-amber-500/50 transition"
                >
                  <div className="flex items-start gap-3">
                    {/* Thumbnail / Icon */}
                    <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700">
                      {isImage ? (
                        <img src={doc.fileUrl} alt={doc.name} className="w-full h-full object-cover" />
                      ) : isPdf ? (
                        <FileText className="w-6 h-6 text-red-500" />
                      ) : (
                        <FileCode2 className="w-6 h-6 text-blue-500" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${catInfo.color}`}>
                          {catInfo.icon} {catInfo.label}
                        </span>
                      </div>
                      <p className="font-bold text-xs text-slate-900 dark:text-white truncate">{doc.name}</p>
                      <p className="text-[10px] text-slate-400">
                        {formatSize(doc.size)} • {new Date(doc.uploadedAt).toLocaleDateString('es-CL')}
                      </p>
                      {doc.notes && <p className="text-[10px] text-slate-500 italic truncate mt-0.5">{doc.notes}</p>}
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="flex items-center justify-end gap-1.5 mt-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      onClick={() => setPreviewDoc(doc)}
                      className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/60 text-amber-700 dark:text-amber-300 rounded-lg text-[11px] font-bold flex items-center gap-1 transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Vista Previa</span>
                    </button>

                    <button
                      onClick={() => {
                        setReplaceDocId(doc.id);
                        replaceInputRef.current?.click();
                      }}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Reemplazar</span>
                    </button>

                    <button
                      onClick={() => handleDelete(doc.id, doc.name)}
                      className="p-1 text-slate-400 hover:text-red-500 rounded-lg transition"
                      title="Eliminar archivo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Preview Lightbox / Modal */}
      <AnimatePresence>
        {previewDoc && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="p-4 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileCheck className="w-5 h-5 text-amber-500" />
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">{previewDoc.name}</h3>
                    <p className="text-[11px] text-slate-500">
                      {CATEGORY_LABELS[previewDoc.category].label} • {formatSize(previewDoc.size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={previewDoc.fileUrl}
                    download={previewDoc.name}
                    className="px-3 py-1.5 bg-amber-500 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-sm hover:bg-amber-600 transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Descargar</span>
                  </a>
                  <button
                    onClick={() => setPreviewDoc(null)}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-6 overflow-y-auto flex-1 flex items-center justify-center min-h-[300px] bg-slate-100 dark:bg-slate-950">
                {previewDoc.type.startsWith('image/') ? (
                  <img
                    src={previewDoc.fileUrl}
                    alt={previewDoc.name}
                    className="max-h-[60vh] max-w-full rounded-2xl shadow-lg object-contain"
                  />
                ) : previewDoc.type.includes('pdf') ? (
                  <iframe
                    src={previewDoc.fileUrl}
                    title={previewDoc.name}
                    className="w-full h-[60vh] rounded-2xl border border-slate-300 dark:border-slate-800"
                  />
                ) : (
                  <div className="text-center p-8">
                    <FileText className="w-16 h-16 text-slate-400 mx-auto mb-3" />
                    <p className="font-bold text-slate-700 dark:text-slate-300 text-sm">
                      Vista previa no soportada directamente para este tipo de archivo.
                    </p>
                    <a
                      href={previewDoc.fileUrl}
                      download={previewDoc.name}
                      className="mt-3 inline-flex items-center gap-2 px-4 py-2 bg-amber-500 text-white font-bold text-xs rounded-xl"
                    >
                      Descargar para visualizar
                    </a>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

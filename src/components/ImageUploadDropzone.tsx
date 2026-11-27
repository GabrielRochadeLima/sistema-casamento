import React, { useState, useEffect, useRef } from 'react';
import { Image as ImageIcon, Sparkles, Loader2, X, Upload, Clipboard, Plus } from 'lucide-react';
import { extractProductFromImages } from '../services/geminiVision';
import { ExtractedProductInfo } from '../services/scraper';

interface ImageUploadDropzoneProps {
  apiKey?: string;
  onExtracted: (info: ExtractedProductInfo) => void;
  onOpenSettingsForKey?: () => void;
}

export const ImageUploadDropzone: React.FC<ImageUploadDropzoneProps> = ({
  apiKey,
  onExtracted,
  onOpenSettingsForKey,
}) => {
  const [selectedImages, setSelectedImages] = useState<{ file: File | Blob; previewUrl: string }[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const dropzoneRef = useRef<HTMLDivElement>(null);

  // Global paste handler when modal is active
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      const newImages: { file: File | Blob; previewUrl: string }[] = [];

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const blob = items[i].getAsFile();
          if (blob) {
            newImages.push({
              file: blob,
              previewUrl: URL.createObjectURL(blob)
            });
          }
        }
      }

      if (newImages.length > 0) {
        e.preventDefault();
        setErrorMessage(null);
        setSelectedImages(prev => [...prev, ...newImages]);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => {
      window.removeEventListener('paste', handlePaste);
    };
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setErrorMessage(null);
      const added: { file: File | Blob; previewUrl: string }[] = [];
      Array.from(e.target.files).forEach(file => {
        added.push({
          file,
          previewUrl: URL.createObjectURL(file)
        });
      });
      setSelectedImages(prev => [...prev, ...added]);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setErrorMessage(null);
      const added: { file: File | Blob; previewUrl: string }[] = [];
      Array.from(e.dataTransfer.files).forEach(file => {
        if (file.type.startsWith('image/')) {
          added.push({
            file,
            previewUrl: URL.createObjectURL(file)
          });
        }
      });
      setSelectedImages(prev => [...prev, ...added]);
    }
  };

  const handleRemoveImage = (index: number) => {
    setSelectedImages(prev => {
      const target = prev[index];
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleAnalyze = async () => {
    if (selectedImages.length === 0) {
      setErrorMessage('Cole pelo menos um print ou foto primeiro.');
      return;
    }

    if (!apiKey || apiKey.trim().length < 10) {
      setErrorMessage('É necessário configurar a Chave da API do Gemini nas Configurações.');
      return;
    }

    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      const files = selectedImages.map(item => item.file);
      const result = await extractProductFromImages(files, apiKey);
      onExtracted(result);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Falha ao interpretar os prints.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="p-4 bg-gradient-to-r from-rose-50/70 via-indigo-50/50 to-champagne-50/70 rounded-2xl border-2 border-dashed border-rose-200 space-y-3 transition-all">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-rose-500 animate-pulse" />
          <span>Leitura Inteligente por Prints & Ficha Técnica</span>
        </label>
        <span className="text-[10px] text-rose-700 bg-rose-100/90 font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
          <Clipboard className="w-3 h-3" /> Ctrl + V aceito
        </span>
      </div>

      {/* Drop / Paste Area */}
      <div
        ref={dropzoneRef}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className="relative bg-white/90 border border-slate-200/80 rounded-xl p-4 text-center hover:border-rose-300 hover:bg-white transition-all cursor-pointer group"
        onClick={() => document.getElementById('print-upload-input')?.click()}
      >
        <input
          id="print-upload-input"
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleFileChange}
        />

        <div className="flex flex-col items-center justify-center gap-1.5">
          <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center group-hover:scale-110 transition-transform shadow-xs">
            <ImageIcon className="w-5 h-5" />
          </div>
          <p className="text-xs font-semibold text-slate-700">
            Pressione <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded text-[11px] font-mono text-slate-800 font-bold">Ctrl + V</kbd> para colar o print
          </p>
          <p className="text-[11px] text-slate-400">
            ou clique aqui para anexar fotos/prints da ficha técnica
          </p>
        </div>
      </div>

      {/* Thumbnails preview */}
      {selectedImages.length > 0 && (
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <span>{selectedImages.length} print(s) selecionado(s):</span>
            <button
              type="button"
              onClick={() => setSelectedImages([])}
              className="text-rose-600 hover:underline text-[10px]"
            >
              Limpar todos
            </button>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {selectedImages.map((img, idx) => (
              <div key={idx} className="relative w-16 h-16 rounded-lg overflow-hidden border border-slate-200 shrink-0 group">
                <img src={img.previewUrl} alt="print" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveImage(idx);
                  }}
                  className="absolute top-0.5 right-0.5 p-0.5 bg-slate-900/70 text-white rounded-full opacity-80 hover:opacity-100"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}

            <button
              type="button"
              onClick={() => document.getElementById('print-upload-input')?.click()}
              className="w-16 h-16 rounded-lg border border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 hover:text-slate-600 hover:border-slate-400 shrink-0"
              title="Adicionar mais prints"
            >
              <Plus className="w-4 h-4" />
              <span className="text-[9px]">Mais</span>
            </button>
          </div>

          <button
            type="button"
            disabled={isAnalyzing}
            onClick={handleAnalyze}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-indigo-600 hover:from-rose-600 hover:to-indigo-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>IA do Gemini Lendo os Prints...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Extrair Dados dos Prints com IA</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Error or Hint messages */}
      {errorMessage && (
        <div className="p-2.5 bg-rose-50 rounded-xl border border-rose-200 text-[11px] text-rose-700 font-medium flex items-center justify-between">
          <span>{errorMessage}</span>
          {(!apiKey || apiKey.trim().length < 10) && onOpenSettingsForKey && (
            <button
              type="button"
              onClick={onOpenSettingsForKey}
              className="underline font-bold text-rose-800 ml-2 shrink-0"
            >
              Abrir Configurações
            </button>
          )}
        </div>
      )}
    </div>
  );
};

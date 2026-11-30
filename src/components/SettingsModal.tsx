import React, { useState, useEffect } from 'react';
import { Settings, Save, Download, Upload, Key, Heart, Shield, RefreshCw, Database, Cloud, CheckCircle, AlertTriangle, Loader2 } from 'lucide-react';
import { CoupleSettings } from '../types';
import { isSupabaseConfigured } from '../services/supabase';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: CoupleSettings;
  onSaveSettings: (settings: CoupleSettings) => void;
  onExportData: () => void;
  onImportData: (jsonData: string) => void;
  onResetData: () => void;
  onMigrateToSupabase?: () => Promise<{ success: boolean; message: string }>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
  onExportData,
  onImportData,
  onResetData,
  onMigrateToSupabase,
}) => {
  const [formData, setFormData] = useState<CoupleSettings>({ ...settings });
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [importText, setImportText] = useState('');
  const [showImportBox, setShowImportBox] = useState(false);
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationStatus, setMigrationStatus] = useState<{ success: boolean; message: string } | null>(null);

  // Keep form data in sync with props whenever modal opens or settings update
  useEffect(() => {
    if (isOpen) {
      setFormData({ ...settings });
    }
  }, [settings, isOpen]);

  const supabaseConnected = isSupabaseConfigured();

  const handleUpdateField = <K extends keyof CoupleSettings>(key: K, value: CoupleSettings[K]) => {
    const next = { ...formData, [key]: value };
    setFormData(next);
    // Auto-save immediately so leaving or closing the modal never loses edits
    onSaveSettings(next);
    setSavedFeedback(true);
    const timer = setTimeout(() => setSavedFeedback(false), 2500);
    return () => clearTimeout(timer);
  };

  const handleClose = () => {
    onSaveSettings(formData);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(formData);
    onClose();
  };

  const handleRunMigration = async () => {
    if (!onMigrateToSupabase) return;
    setIsMigrating(true);
    setMigrationStatus(null);
    try {
      const res = await onMigrateToSupabase();
      setMigrationStatus(res);
    } catch (e: any) {
      setMigrationStatus({ success: false, message: e?.message || 'Erro na migração' });
    } finally {
      setIsMigrating(false);
    }
  };

  const handleProcessImport = () => {
    if (!importText.trim()) return;
    try {
      onImportData(importText);
      setShowImportBox(false);
      setImportText('');
      alert('Dados importados com sucesso!');
      onClose();
    } catch {
      alert('Formato JSON inválido. Verifique o arquivo copiado.');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
        
        {/* Header with Save Status & Direct Close */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold font-display text-slate-900">
                Configurações & Orçamento
              </h3>
              <p className="text-xs text-slate-500">Personalize os dados do casal e chaves</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {savedFeedback && (
              <span className="text-[11px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 animate-fade-in flex items-center gap-1">
                <CheckCircle className="w-3 h-3 text-emerald-600" /> Salvo!
              </span>
            )}
            
            <button
              type="button"
              onClick={handleClose}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition-all flex items-center gap-1"
              title="Salvar alterações e fechar"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Salvar</span>
            </button>

            <button
              onClick={handleClose}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 font-bold transition-colors"
              title="Fechar (salva automaticamente)"
            >
              ✕
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Nome do Casal
            </label>
            <input
              type="text"
              required
              value={formData.coupleName}
              onChange={(e) => handleUpdateField('coupleName', e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              placeholder="Ex: Gabriel & Eliza"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Data Prevista do Casamento
            </label>
            <input
              type="date"
              required
              value={formData.weddingDate}
              onChange={(e) => handleUpdateField('weddingDate', e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">
              Salvo automaticamente. Atualiza o contador de dias no topo da página.
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Teto Orçado Casamento (R$)
              </label>
              <input
                type="number"
                step="500"
                value={formData.weddingBudget}
                onChange={(e) => handleUpdateField('weddingBudget', parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Teto Orçado Casa Nova (R$)
              </label>
              <input
                type="number"
                step="500"
                value={formData.homeBudget}
                onChange={(e) => handleUpdateField('homeBudget', parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Código / Senha de Acesso do Casal
            </label>
            <input
              type="text"
              value={formData.couplePasscode}
              onChange={(e) => handleUpdateField('couplePasscode', e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-slate-500/20"
              placeholder="Ex: 1234 ou nossa-data"
            />
          </div>

          {/* Gemini API Key Box */}
          <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 space-y-2">
            <div className="flex items-center gap-2">
              <Key className="w-4 h-4 text-indigo-600" />
              <label className="text-xs font-bold text-indigo-950">
                Chave da API Google Gemini (Opcional)
              </label>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              O sistema já conta com um avaliador inteligente integrado. Se quiser conectar sua própria chave do Gemini (gratuita no Google AI Studio) para análises avançadas, cole aqui:
            </p>
            <input
              type="password"
              placeholder="AIzaSy..."
              value={formData.geminiApiKey || ''}
              onChange={(e) => handleUpdateField('geminiApiKey', e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-mono"
            />
          </div>

          {/* Supabase Cloud Sync Card */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-600" />
                <span className="text-xs font-bold text-slate-800">
                  Banco de Dados em Nuvem (Supabase)
                </span>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                supabaseConnected ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
              }`}>
                {supabaseConnected ? (
                  <>
                    <CheckCircle className="w-3 h-3 text-emerald-600" /> Conectado
                  </>
                ) : (
                  'Modo Offline / Local'
                )}
              </span>
            </div>

            <p className="text-[11px] text-slate-600 leading-relaxed">
              {supabaseConnected 
                ? 'Suas informações estão sincronizando em tempo real com o Supabase. Você e a Eliza podem acessar e salvar de qualquer celular ou computador.'
                : 'Para sincronizar na nuvem entre celulares, cole sua VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env e crie as tabelas com o arquivo supabase_schema.sql.'}
            </p>

            {supabaseConnected && onMigrateToSupabase && (
              <button
                type="button"
                disabled={isMigrating}
                onClick={handleRunMigration}
                className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs"
              >
                {isMigrating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Enviando Dados Locais para o Supabase...</span>
                  </>
                ) : (
                  <>
                    <Cloud className="w-3.5 h-3.5" />
                    <span>Migrar Meus Dados Locais para o Supabase</span>
                  </>
                )}
              </button>
            )}

            {migrationStatus && (
              <p className={`text-[11px] font-semibold mt-1 ${
                migrationStatus.success ? 'text-emerald-700' : 'text-rose-700'
              }`}>
                {migrationStatus.message}
              </p>
            )}
          </div>

          {/* Backup / Export / Import */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <label className="text-xs font-bold text-slate-700 block">
              Backup e Sincronização de Dados
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onExportData}
                className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar Dados (JSON)</span>
              </button>

              <button
                type="button"
                onClick={() => setShowImportBox(!showImportBox)}
                className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Restaurar / Importar</span>
              </button>
            </div>

            {showImportBox && (
              <div className="mt-2 space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <textarea
                  rows={3}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Cole aqui o conteúdo JSON do backup..."
                  className="w-full p-2 text-xs font-mono border rounded-lg"
                />
                <button
                  type="button"
                  onClick={handleProcessImport}
                  className="w-full py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                >
                  Confirmar Importação
                </button>
              </div>
            )}
          </div>

          <div className="pt-4 flex items-center justify-between border-t border-slate-100">
            <button
              type="button"
              onClick={onResetData}
              className="text-xs text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Restaurar Padrões de Exemplo</span>
            </button>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-md shadow-rose-200 transition-colors flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              <span>Salvar Alterações</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

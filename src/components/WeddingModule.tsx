import React, { useState } from 'react';
import { 
  Heart, 
  Plus, 
  Search, 
  CheckCircle2, 
  Clock, 
  Calendar, 
  Phone, 
  FileText, 
  Trash2, 
  Edit3,
  DollarSign,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Building,
  Wand2,
  AlertCircle
} from 'lucide-react';
import { WeddingContract, WeddingCategory, Installment } from '../types';

interface WeddingModuleProps {
  contracts: WeddingContract[];
  onSaveContract: (contract: WeddingContract) => void;
  onDeleteContract: (contractId: string) => void;
  onPayInstallment: (contractId: string, installmentId: string) => void;
}

const CATEGORIES: WeddingCategory[] = [
  'Local / Espaço',
  'Buffet & Bebidas',
  'Foto & Filmagem',
  'Decoração & Flores',
  'Música / DJ / Banda',
  'Assessoria / Cerimonial',
  'Vestido & Trajes',
  'Convites & Lembrancinhas',
  'Dia da Noiva / Noivo',
  'Outros Serviços'
];

export const WeddingModule: React.FC<WeddingModuleProps> = ({
  contracts,
  onSaveContract,
  onDeleteContract,
  onPayInstallment,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [expandedContractId, setExpandedContractId] = useState<string | null>(null);

  // Form State for vendor info
  const [formData, setFormData] = useState<{
    id?: string;
    category: WeddingCategory;
    vendorName: string;
    totalAmount: string;
    contactName: string;
    contactPhone: string;
    notes: string;
  }>({
    category: 'Local / Espaço',
    vendorName: '',
    totalAmount: '',
    contactName: '',
    contactPhone: '',
    notes: ''
  });

  // Dynamic installments state for the modal
  const [installments, setInstallments] = useState<Installment[]>([]);

  // Quick generator helper state
  const [showGenerator, setShowGenerator] = useState<boolean>(false);
  const [genTotal, setGenTotal] = useState<string>('');
  const [genCount, setGenCount] = useState<string>('5');
  const [genDueDay, setGenDueDay] = useState<string>('10');
  const [genStartMonth, setGenStartMonth] = useState<string>(new Date().toISOString().slice(0, 7));

  const totalContracted = contracts.reduce((acc, c) => acc + c.totalAmount, 0);
  const totalPaid = contracts.reduce((acc, c) => {
    return acc + c.installments.filter(i => i.status === 'paid').reduce((sum, i) => sum + i.amount, 0);
  }, 0);
  const totalRemaining = totalContracted - totalPaid;

  const filteredContracts = contracts.filter(c => {
    const matchesCategory = selectedCategory === 'all' || c.category === selectedCategory;
    const matchesSearch = c.vendorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          c.notes?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleOpenAdd = () => {
    const today = new Date().toISOString().split('T')[0];
    setFormData({
      category: 'Local / Espaço',
      vendorName: '',
      totalAmount: '',
      contactName: '',
      contactPhone: '',
      notes: ''
    });
    setInstallments([
      {
        id: `inst-${Date.now()}-1`,
        number: 1,
        amount: 0,
        dueDate: today,
        status: 'pending',
        paymentMethod: 'PIX'
      }
    ]);
    setGenTotal('');
    setGenCount('5');
    setGenDueDay('10');
    setShowGenerator(false);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (contract: WeddingContract) => {
    setFormData({
      id: contract.id,
      category: contract.category,
      vendorName: contract.vendorName,
      totalAmount: contract.totalAmount.toString(),
      contactName: contract.contactName || '',
      contactPhone: contract.contactPhone || '',
      notes: contract.notes || ''
    });
    // Deep clone installments so user edits are local until saved
    setInstallments(contract.installments.map(i => ({ ...i })));
    setGenTotal(contract.totalAmount.toString());
    setGenCount(contract.installments.length > 0 ? contract.installments.length.toString() : '5');
    setGenDueDay('10');
    setShowGenerator(false);
    setIsModalOpen(true);
  };

  const handleTotalAmountChange = (val: string) => {
    setFormData(prev => ({ ...prev, totalAmount: val }));
    setGenTotal(val);
  };

  const handleAddInstallment = () => {
    const lastInst = installments[installments.length - 1];
    let nextDueDate = new Date().toISOString().split('T')[0];
    if (lastInst && lastInst.dueDate) {
      const d = new Date(lastInst.dueDate + 'T00:00:00');
      d.setMonth(d.getMonth() + 1);
      nextDueDate = d.toISOString().split('T')[0];
    }
    setInstallments(prev => [
      ...prev,
      {
        id: `inst-${Date.now()}-${prev.length + 1}`,
        number: prev.length + 1,
        amount: lastInst ? lastInst.amount : 0,
        dueDate: nextDueDate,
        status: 'pending',
        paymentMethod: 'PIX'
      }
    ]);
  };

  const handleUpdateInstallment = (id: string, updates: Partial<Installment>) => {
    setInstallments(prev => prev.map(inst => {
      if (inst.id !== id) return inst;
      return { ...inst, ...updates };
    }));
  };

  const handleRemoveInstallment = (id: string) => {
    if (installments.length <= 1) {
      alert('O fornecedor precisa ter pelo menos 1 parcela.');
      return;
    }
    setInstallments(prev => {
      const filtered = prev.filter(i => i.id !== id);
      return filtered.map((inst, idx) => ({ ...inst, number: idx + 1 }));
    });
  };

  const handleToggleInstallmentStatus = (id: string) => {
    setInstallments(prev => prev.map(inst => {
      if (inst.id !== id) return inst;
      const isNowPaid = inst.status !== 'paid';
      return {
        ...inst,
        status: isNowPaid ? 'paid' : 'pending',
        paidAt: isNowPaid ? new Date().toISOString().split('T')[0] : undefined
      };
    }));
  };

  const handleApplyGenerator = () => {
    const total = parseFloat(genTotal.replace(',', '.')) || 0;
    const count = parseInt(genCount) || 1;
    const dueDay = Math.min(31, Math.max(1, parseInt(genDueDay) || 10));

    if (count <= 0 || total <= 0) {
      alert('Informe um valor total válido e pelo menos 1 parcela.');
      return;
    }

    const perInstallment = Math.floor((total / count) * 100) / 100;
    const newInsts: Installment[] = [];
    const [startYear, startMo] = (genStartMonth || new Date().toISOString().slice(0, 7)).split('-').map(Number);

    for (let i = 0; i < count; i++) {
      const d = new Date(startYear, startMo - 1 + i, dueDay);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      
      const isLast = i === count - 1;
      const amount = isLast ? Number((total - perInstallment * (count - 1)).toFixed(2)) : perInstallment;

      newInsts.push({
        id: `inst-${Date.now()}-${i + 1}`,
        number: i + 1,
        amount,
        dueDate: `${yyyy}-${mm}-${dd}`,
        status: 'pending',
        paymentMethod: 'PIX'
      });
    }

    setInstallments(newInsts);
    setShowGenerator(false);
  };

  // Calculations for modal
  const parsedTotalContract = parseFloat(formData.totalAmount.replace(',', '.')) || 0;
  const sumInstallments = installments.reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
  const sumPaidInstallments = installments.filter(i => i.status === 'paid').reduce((sum, i) => sum + (Number(i.amount) || 0), 0);

  const effectiveTotalContract = parsedTotalContract > 0 ? parsedTotalContract : sumInstallments;
  const modalRemainingToPay = Math.max(0, effectiveTotalContract - sumPaidInstallments);
  const installmentDifference = parsedTotalContract - sumInstallments;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.vendorName.trim()) {
      alert('Por favor, informe o nome da empresa / fornecedor.');
      return;
    }

    if (effectiveTotalContract <= 0) {
      alert('Por favor, informe o Valor Total Contratado ou adicione parcelas com valor.');
      return;
    }

    const downPayment = installments.find(i => i.number === 1 && i.status === 'paid')?.amount || 0;

    const updatedContract: WeddingContract = {
      id: formData.id || `contract-${Date.now()}`,
      category: formData.category,
      vendorName: formData.vendorName.trim(),
      totalAmount: Number(effectiveTotalContract.toFixed(2)),
      downPayment,
      contactName: formData.contactName.trim() || undefined,
      contactPhone: formData.contactPhone.trim() || undefined,
      notes: formData.notes.trim() || undefined,
      installments: installments.map((inst, idx) => ({
        ...inst,
        number: idx + 1,
        amount: Number(Number(inst.amount).toFixed(2))
      })),
      createdAt: formData.id 
        ? (contracts.find(c => c.id === formData.id)?.createdAt || new Date().toISOString().split('T')[0]) 
        : new Date().toISOString().split('T')[0]
    };

    onSaveContract(updatedContract);
    setIsModalOpen(false);
  };

  const formatCurrency = (val: number) => {
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  return (
    <div className="space-y-6 pb-16">
      
      {/* Top Banner & Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 flex items-center gap-2">
            <Heart className="w-7 h-7 text-rose-500 fill-rose-100" />
            <span>Contratos & Fornecedores do Casamento</span>
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Controle de cada serviço contratado, prazos de pagamento e saldo das parcelas com edição completa.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm shadow-md shadow-rose-200 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
        >
          <Plus className="w-5 h-5" />
          <span>Novo Fornecedor</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-xs text-slate-500 font-medium block">Total em Contratos</span>
          <span className="text-xl sm:text-2xl font-bold text-slate-900 mt-1 block">
            {formatCurrency(totalContracted)}
          </span>
          <span className="text-xs text-slate-400 mt-1 block">{contracts.length} fornecedores</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-emerald-100 shadow-sm bg-gradient-to-br from-white to-emerald-50/30">
          <span className="text-xs text-emerald-700 font-medium block">Total Já Quitado</span>
          <span className="text-xl sm:text-2xl font-bold text-emerald-600 mt-1 block">
            {formatCurrency(totalPaid)}
          </span>
          <span className="text-xs text-emerald-600/80 mt-1 block">
            {totalContracted > 0 ? `${((totalPaid / totalContracted) * 100).toFixed(0)}% pago` : '0%'}
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-rose-100 shadow-sm bg-gradient-to-br from-white to-rose-50/30">
          <span className="text-xs text-rose-700 font-medium block">Saldo Restante a Pagar</span>
          <span className="text-xl sm:text-2xl font-bold text-rose-600 mt-1 block">
            {formatCurrency(totalRemaining)}
          </span>
          <span className="text-xs text-rose-600/80 mt-1 block">Dividido nas parcelas futuras</span>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar fornecedor, observação..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl text-sm border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
          />
        </div>

        {/* Category Scroll / Select */}
        <div className="w-full md:w-auto overflow-x-auto flex gap-1.5 pb-1 md:pb-0">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
              selectedCategory === 'all'
                ? 'bg-rose-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Todos ({contracts.length})
          </button>
          {CATEGORIES.map(cat => {
            const count = contracts.filter(c => c.category === cat).length;
            if (count === 0 && selectedCategory !== cat) return null;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                  selectedCategory === cat
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

      </div>

      {/* Contracts List */}
      {filteredContracts.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-sm">
          <Heart className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">Nenhum fornecedor encontrado</h3>
          <p className="text-sm text-slate-400 mt-1 mb-4">
            Comece cadastrando os fornecedores do seu casamento como Espaço, Buffet, Foto, etc.
          </p>
          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Cadastrar Primeiro Fornecedor</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredContracts.map((contract) => {
            const isExpanded = expandedContractId === contract.id;
            const paid = contract.installments
              .filter(i => i.status === 'paid')
              .reduce((sum, i) => sum + i.amount, 0);
            const remaining = contract.totalAmount - paid;
            const progress = contract.totalAmount > 0 ? (paid / contract.totalAmount) * 100 : 0;

            return (
              <div 
                key={contract.id}
                className="bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:border-rose-200 transition-all overflow-hidden"
              >
                {/* Contract Header */}
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shrink-0">
                        <Building className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base sm:text-lg font-bold text-slate-900">
                            {contract.vendorName}
                          </h3>
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                            {contract.category}
                          </span>
                          {remaining <= 0 && (
                            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> 100% Quitado
                            </span>
                          )}
                        </div>

                        {/* Contact details */}
                        <div className="flex items-center gap-3 text-xs text-slate-500 mt-1 flex-wrap">
                          {contract.contactName && (
                            <span>Contato: {contract.contactName}</span>
                          )}
                          {contract.contactPhone && (
                            <span className="flex items-center gap-1 text-slate-600">
                              <Phone className="w-3 h-3 text-slate-400" />
                              {contract.contactPhone}
                            </span>
                          )}
                          {contract.notes && (
                            <span className="text-slate-400 italic">“{contract.notes}”</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Financial summary numbers & Actions */}
                    <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-6 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                      <div className="text-left sm:text-right">
                        <span className="text-[11px] text-slate-400 block">Total do Contrato</span>
                        <span className="text-base sm:text-lg font-bold text-slate-900">
                          {formatCurrency(contract.totalAmount)}
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="text-[11px] text-emerald-600 block">Quitado</span>
                        <span className="text-base sm:text-lg font-bold text-emerald-600">
                          {formatCurrency(paid)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(contract)}
                          className="p-2 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-700 transition-colors"
                          title="Editar fornecedor e parcelas"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => setExpandedContractId(isExpanded ? null : contract.id)}
                          className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                          title="Ver parcelas"
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="mt-4 flex items-center gap-3">
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, progress)}%` }}
                      ></div>
                    </div>
                    <span className="text-xs font-semibold text-slate-600 shrink-0">
                      {progress.toFixed(0)}%
                    </span>
                  </div>
                </div>

                {/* Expanded Section: Installments Table */}
                {isExpanded && (
                  <div className="bg-slate-50/70 border-t border-slate-100 p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Cronograma de Pagamento ({contract.installments.length} parcelas)
                      </h4>

                      <div className="flex items-center gap-4">
                        <button
                          onClick={() => handleOpenEdit(contract)}
                          className="text-xs text-rose-600 hover:text-rose-700 flex items-center gap-1 font-semibold"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Editar Fornecedor & Parcelas</span>
                        </button>

                        <button
                          onClick={() => onDeleteContract(contract.id)}
                          className="text-xs text-slate-400 hover:text-rose-600 flex items-center gap-1 font-semibold transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Excluir</span>
                        </button>
                      </div>
                    </div>

                    <div className="divide-y divide-slate-200/60 bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
                      {contract.installments.map((inst) => {
                        const isPaid = inst.status === 'paid';
                        const isOverdue = !isPaid && new Date(inst.dueDate + 'T00:00:00') < new Date();

                        return (
                          <div 
                            key={inst.id}
                            className={`p-3.5 sm:px-5 flex items-center justify-between gap-4 transition-colors ${
                              isPaid ? 'bg-emerald-50/20' : isOverdue ? 'bg-rose-50/20' : ''
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                                isPaid 
                                  ? 'bg-emerald-100 text-emerald-700' 
                                  : isOverdue 
                                  ? 'bg-rose-100 text-rose-700' 
                                  : 'bg-slate-100 text-slate-700'
                              }`}>
                                {inst.number}
                              </span>

                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-semibold text-slate-800">
                                    {formatCurrency(inst.amount)}
                                  </span>
                                  {inst.paymentMethod && (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                      {inst.paymentMethod}
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                                  <Clock className="w-3 h-3 text-slate-400" />
                                  <span>Vencimento: {new Date(inst.dueDate + 'T00:00:00').toLocaleDateString('pt-BR')}</span>
                                  {isPaid && inst.paidAt && (
                                    <span className="text-emerald-600 font-medium ml-2">
                                      (Pago em {new Date(inst.paidAt + 'T00:00:00').toLocaleDateString('pt-BR')})
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div>
                              {isPaid ? (
                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-100 text-emerald-700 text-xs font-bold">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Pago</span>
                                </span>
                              ) : (
                                <button
                                  onClick={() => onPayInstallment(contract.id, inst.id)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-all"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Confirmar Pagamento</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Add / Edit Contract with Explicit Total & Dynamic Installments */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-7 shadow-2xl border border-slate-100 max-h-[92vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
              <div>
                <h3 className="text-lg sm:text-xl font-bold font-display text-slate-900 flex items-center gap-2">
                  <Heart className="w-5 h-5 text-rose-500" />
                  <span>{formData.id ? 'Editar Fornecedor & Parcelas' : 'Cadastrar Fornecedor'}</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Defina o valor contratado oficial e personalize cada parcela livremente.
                </p>
              </div>

              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 font-bold transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
              
              {/* Seção 1: Dados do Fornecedor & Valor Total Contratado */}
              <div className="space-y-3.5">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                  1. Dados Principais do Serviço
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Categoria do Serviço *
                    </label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value as WeddingCategory })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                    >
                      {CATEGORIES.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Nome da Empresa / Fornecedor *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Thiaguinho Drinks..."
                      value={formData.vendorName}
                      onChange={(e) => setFormData({ ...formData, vendorName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Valor Total Contratado (R$) *
                    </label>
                    <div className="relative">
                      <span className="text-xs text-rose-500 absolute left-3 top-1/2 -translate-y-1/2 font-bold">
                        R$
                      </span>
                      <input
                        type="number"
                        step="0.01"
                        required
                        placeholder="Ex: 3500.00"
                        value={formData.totalAmount}
                        onChange={(e) => handleTotalAmountChange(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-rose-300 bg-rose-50/20 text-sm font-bold text-slate-900 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Nome do Contato
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Thiaguinho"
                      value={formData.contactName}
                      onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Telefone / WhatsApp
                    </label>
                    <input
                      type="text"
                      placeholder="(11) 99999-9999"
                      value={formData.contactPhone}
                      onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Observações / Incluso no Contrato
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Ex: Incluso barman, copos de vidro, gelo seco..."
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                  ></textarea>
                </div>
              </div>

              {/* Seção 2: Editor Interativo de Parcelas */}
              <div className="space-y-3.5 pt-3 border-t border-slate-100">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                      2. Cronograma de Parcelas & Vencimentos
                    </span>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Edite valores e datas livremente. O valor total do contrato não é alterado ao mudar parcelas.
                    </p>
                  </div>

                  {/* Botão para abrir assistente rápido */}
                  <button
                    type="button"
                    onClick={() => setShowGenerator(!showGenerator)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold border border-purple-200 transition-colors self-start sm:self-auto"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>{showGenerator ? 'Fechar Assistente' : 'Assistente de Parcelamento'}</span>
                  </button>
                </div>

                {/* Badge inteligente de status do parcelamento */}
                {parsedTotalContract > 0 && (
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between flex-wrap gap-2 text-xs">
                    <div className="flex items-center gap-4">
                      <span>
                        <strong className="text-slate-500">Contrato:</strong>{' '}
                        <span className="font-bold text-slate-900">{formatCurrency(parsedTotalContract)}</span>
                      </span>
                      <span>
                        <strong className="text-slate-500">Parcelado:</strong>{' '}
                        <span className="font-bold text-slate-900">{formatCurrency(sumInstallments)}</span>
                      </span>
                    </div>

                    <div>
                      {Math.abs(installmentDifference) < 0.01 ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>100% parcelado</span>
                        </span>
                      ) : installmentDifference > 0 ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[11px]">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                          <span>Faltam {formatCurrency(installmentDifference)} a parcelar</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold text-[11px]">
                          <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                          <span>Passou do total em {formatCurrency(Math.abs(installmentDifference))}</span>
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Card do Assistente Rápido */}
                {showGenerator && (
                  <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-200/80 space-y-3 animate-fade-in">
                    <div className="flex items-center gap-2 text-purple-900 font-semibold text-xs">
                      <Wand2 className="w-4 h-4 text-purple-600" />
                      <span>Gerar Base de Parcelas Automaticamente</span>
                    </div>
                    <p className="text-[11px] text-purple-700/80">
                      Usa o Valor Total Contratado para criar a divisão inicial. Você pode mudar cada parcela depois como quiser.
                    </p>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div>
                        <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                          Valor a Dividir (R$)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="Ex: 3500"
                          value={genTotal}
                          onChange={(e) => setGenTotal(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-white rounded-lg border border-purple-200 text-xs focus:ring-2 focus:ring-purple-400"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                          Nº de Parcelas
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="60"
                          value={genCount}
                          onChange={(e) => setGenCount(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-white rounded-lg border border-purple-200 text-xs focus:ring-2 focus:ring-purple-400"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                          Dia do Mês
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="31"
                          placeholder="Ex: 10"
                          value={genDueDay}
                          onChange={(e) => setGenDueDay(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-white rounded-lg border border-purple-200 text-xs focus:ring-2 focus:ring-purple-400"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                          Mês Inicial
                        </label>
                        <input
                          type="month"
                          value={genStartMonth}
                          onChange={(e) => setGenStartMonth(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-white rounded-lg border border-purple-200 text-xs focus:ring-2 focus:ring-purple-400"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleApplyGenerator}
                        className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-sm transition-colors"
                      >
                        Gerar Parcelas
                      </button>
                    </div>
                  </div>
                )}

                {/* Tabela Interativa de Parcelas */}
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {installments.map((inst, index) => {
                    const isPaid = inst.status === 'paid';

                    return (
                      <div 
                        key={inst.id}
                        className={`p-3 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isPaid 
                            ? 'bg-emerald-50/30 border-emerald-200' 
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {/* Identificador da parcela */}
                        <div className="flex items-center gap-2.5">
                          <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                            isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {index + 1}
                          </span>
                          <span className="text-xs font-medium text-slate-600 sm:hidden">
                            Parcela #{index + 1}
                          </span>
                        </div>

                        {/* Campos de Valor e Data de Vencimento */}
                        <div className="grid grid-cols-2 gap-2 flex-1 sm:max-w-md">
                          <div>
                            <label className="text-[10px] font-semibold text-slate-400 block mb-0.5 sm:hidden">
                              Valor (R$)
                            </label>
                            <div className="relative">
                              <span className="text-xs text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 font-medium">
                                R$
                              </span>
                              <input
                                type="number"
                                step="0.01"
                                required
                                value={inst.amount}
                                onChange={(e) => handleUpdateInstallment(inst.id, { 
                                  amount: parseFloat(e.target.value) || 0 
                                })}
                                className="w-full pl-8 pr-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-[10px] font-semibold text-slate-400 block mb-0.5 sm:hidden">
                              Vencimento
                            </label>
                            <input
                              type="date"
                              required
                              value={inst.dueDate}
                              onChange={(e) => handleUpdateInstallment(inst.id, { dueDate: e.target.value })}
                              className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-700 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                            />
                          </div>
                        </div>

                        {/* Status (Pago / Pendente) & Ação Excluir */}
                        <div className="flex items-center justify-between sm:justify-end gap-2 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                          <button
                            type="button"
                            onClick={() => handleToggleInstallmentStatus(inst.id)}
                            className={`px-2.5 py-1 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors ${
                              isPaid 
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' 
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                            title="Clique para alternar entre Pago e Pendente"
                          >
                            <CheckCircle2 className={`w-3.5 h-3.5 ${isPaid ? 'text-emerald-600' : 'text-slate-400'}`} />
                            <span>{isPaid ? 'Pago' : 'Pendente'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRemoveInstallment(inst.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Remover parcela"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Botão Adicionar Parcela */}
                <button
                  type="button"
                  onClick={handleAddInstallment}
                  className="w-full py-2 rounded-xl border-2 border-dashed border-slate-200 hover:border-rose-300 text-slate-600 hover:text-rose-600 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Adicionar Nova Parcela</span>
                </button>
              </div>

              {/* Resumo Financeiro em Tempo Real no Rodapé do Modal */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="grid grid-cols-3 gap-3 w-full sm:w-auto">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Contrato</span>
                    <span className="text-sm sm:text-base font-bold text-slate-900 block">
                      {formatCurrency(effectiveTotalContract)}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-emerald-600 uppercase font-bold block">Já Quitado</span>
                    <span className="text-sm sm:text-base font-bold text-emerald-600 block">
                      {formatCurrency(sumPaidInstallments)}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-rose-600 uppercase font-bold block">Saldo a Pagar</span>
                    <span className="text-sm sm:text-base font-bold text-rose-600 block">
                      {formatCurrency(modalRemainingToPay)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-200">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200 transition-colors"
                  >
                    Cancelar
                  </button>

                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-md shadow-rose-200 transition-colors"
                  >
                    Salvar Fornecedor
                  </button>
                </div>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};

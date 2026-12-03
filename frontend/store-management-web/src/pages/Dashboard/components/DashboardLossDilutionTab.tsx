import {
    History,
    AlertTriangle,
    Clock,
    RotateCcw,
    Check,
    ChevronUp,
    ChevronDown,
    Trash2,
    Calculator,
    PackageX,
    Search,
    CheckSquare,
    Square,
    Sparkles,
    Info,
    ArrowUpRight,
    CheckCircle2
} from 'lucide-react'
import type {StockLossResponse} from '../../../types/product'
import {DateRangeSelectorBar} from './DateRangeSelectorBar'

export interface ActiveAmortizationProduct {
    productId: number
    productName: string
    productType: 'LIVING' | 'PRODUCT'
    originalPrice: number
    appliedPrice: number
    projectedSales: number
}

export interface ActiveAmortizationBatch {
    id: string
    description: string
    totalTargetLoss: number
    recoveryDays: number
    startDate: string
    endDate: string
    status: 'ACTIVE' | 'EXPIRED' | 'REVERTED' | 'MAINTAINED'
    products: ActiveAmortizationProduct[]
    createdAt: string
}

export interface DilutionItem {
    productId: number
    productName: string
    productType: 'LIVING' | 'PRODUCT'
    currentPrice: number
    projectedSales: number
    projectedRevenue: number
    suggestedPercent: number
    suggestedIncrease: number
    newPrice: number
    totalAmortized: number
    enabled: boolean
}

interface DashboardLossDilutionTabProps {
    startDate: string
    endDate: string
    preset: '7' | '30' | 'month' | '90'
    onPresetChange: (p: '7' | '30' | 'month' | '90') => void
    onStartDateChange: (iso: string) => void
    onEndDateChange: (iso: string) => void
    onRefresh: () => void
    activeBatches: ActiveAmortizationBatch[]
    expandedBatchIds: string[]
    setExpandedBatchIds: React.Dispatch<React.SetStateAction<string[]>>
    applyingChanges: boolean
    handleRevertBatch: (batch: ActiveAmortizationBatch) => void
    handleMaintainBatch: (batch: ActiveAmortizationBatch) => void
    handleDeleteBatchRecord: (id: string) => void
    getBatchProgress: (batch: ActiveAmortizationBatch) => {
        elapsedDays: number
        remainingDays: number
        isExpired: boolean
        progressPercent: number
    }
    lossInputMode: 'registered' | 'manual'
    setLossInputMode: (mode: 'registered' | 'manual') => void
    registeredLosses: StockLossResponse[]
    selectedLossIds: number[]
    setSelectedLossIds: (ids: number[]) => void
    lossSearchTerm: string
    setLossSearchTerm: (term: string) => void
    filteredRegisteredLosses: StockLossResponse[]
    handleToggleRegisteredLoss: (loss: StockLossResponse) => void
    lossDescription: string
    setLossDescription: (desc: string) => void
    lossAmount: string
    setLossAmount: (amount: string) => void
    recoveryDays: string
    setRecoveryDays: (days: string) => void
    dilutionProductsCount: number
    setDilutionProductsCount: (count: number) => void
    dilutionCategory: 'ALL' | 'PRODUCT' | 'LIVING'
    setDilutionCategory: (cat: 'ALL' | 'PRODUCT' | 'LIVING') => void
    simulating: boolean
    handleSimulateDilution: () => void
    simulationResults: DilutionItem[] | null
    setSimulationResults: (results: DilutionItem[] | null) => void
    roundingStep: '5cents' | '10cents' | 'none'
    handleRoundingChange: (step: '5cents' | '10cents' | 'none') => void
    handleToggleItem: (productId: number) => void
    handleApplyIncreases: () => void
    applySuccessMessage: string | null
}

export function DashboardLossDilutionTab({
    startDate,
    endDate,
    preset,
    onPresetChange,
    onStartDateChange,
    onEndDateChange,
    onRefresh,
    activeBatches,
    expandedBatchIds,
    setExpandedBatchIds,
    applyingChanges,
    handleRevertBatch,
    handleMaintainBatch,
    handleDeleteBatchRecord,
    getBatchProgress,
    lossInputMode,
    setLossInputMode,
    registeredLosses,
    selectedLossIds,
    setSelectedLossIds,
    lossSearchTerm,
    setLossSearchTerm,
    filteredRegisteredLosses,
    handleToggleRegisteredLoss,
    lossDescription,
    setLossDescription,
    lossAmount,
    setLossAmount,
    recoveryDays,
    setRecoveryDays,
    dilutionProductsCount,
    setDilutionProductsCount,
    dilutionCategory,
    setDilutionCategory,
    simulating,
    handleSimulateDilution,
    simulationResults,
    setSimulationResults,
    roundingStep,
    handleRoundingChange,
    handleToggleItem,
    handleApplyIncreases,
    applySuccessMessage,
}: DashboardLossDilutionTabProps) {
    return (
        <div className="space-y-6 animate-in fade-in duration-150">
            {/* Period Controls with Brazilian Date Format for simulation baseline */}
            <DateRangeSelectorBar
                startDate={startDate}
                endDate={endDate}
                preset={preset}
                onPresetChange={onPresetChange}
                onStartDateChange={onStartDateChange}
                onEndDateChange={onEndDateChange}
                onRefresh={onRefresh}
                title="Base de Vendas para Projeção"
            />

            {/* Active Dilution Batches Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-sky-50 text-sky-700 rounded-xl">
                            <History className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-slate-900">
                                Lotes de Amortização em Andamento & Decisão de Preços
                            </h3>
                            <p className="text-xs text-slate-500">
                                Acompanhe os prazos de diluição de prejuízos. Ao expirar ou atingir o prazo, decida se reverte aos valores antigos ou mantém os preços.
                            </p>
                        </div>
                    </div>
                    {activeBatches.length > 0 && (
                        <span className="text-xs font-bold px-2.5 py-1 bg-slate-100 text-slate-700 rounded-full">
                            {activeBatches.filter((b) => b.status === 'ACTIVE').length} ativo(s) • {activeBatches.length} total
                        </span>
                    )}
                </div>

                {activeBatches.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                        Nenhum lote de amortização registrado no momento. Use o simulador abaixo para calcular e aplicar uma diluição.
                    </div>
                ) : (
                    <div className="space-y-3">
                        {activeBatches.map((batch) => {
                            const progress = getBatchProgress(batch)
                            const isExpanded = expandedBatchIds.includes(batch.id)

                            return (
                                <div
                                    key={batch.id}
                                    className={`rounded-xl border p-4 transition-all ${
                                        batch.status === 'ACTIVE'
                                            ? progress.isExpired
                                                ? 'bg-amber-50/60 border-amber-300'
                                                : 'bg-white border-slate-200'
                                            : 'bg-slate-50/70 border-slate-200 opacity-80'
                                    }`}
                                >
                                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <h4 className="font-bold text-sm text-slate-900">
                                                    {batch.description}
                                                </h4>
                                                {batch.status === 'ACTIVE' ? (
                                                    progress.isExpired ? (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200 text-amber-900 animate-pulse">
                                                            <AlertTriangle className="h-3 w-3" />
                                                            Prazo Concluído ({batch.recoveryDays} dias)
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800">
                                                            <Clock className="h-3 w-3" />
                                                            Em Amortização ({progress.remainingDays} dias restantes)
                                                        </span>
                                                    )
                                                ) : batch.status === 'REVERTED' ? (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-700">
                                                        <RotateCcw className="h-3 w-3" />
                                                        Preços Revertidos
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                                        <Check className="h-3 w-3" />
                                                        Novos Preços Mantidos
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-slate-500">
                                                Prejuízo alvo: <strong className="text-slate-900 font-mono">R$ {Number(batch.totalTargetLoss || 0).toFixed(2)}</strong> • Início: {new Date(batch.startDate + 'T00:00:00').toLocaleDateString('pt-BR')} • Término: {new Date(batch.endDate + 'T00:00:00').toLocaleDateString('pt-BR')}
                                            </p>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex flex-wrap items-center gap-2">
                                            {batch.status === 'ACTIVE' && (
                                                <>
                                                    <button
                                                        type="button"
                                                        disabled={applyingChanges}
                                                        onClick={() => handleRevertBatch(batch)}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                                                        title="Voltar os preços dos produtos para o valor original antes do aumento"
                                                    >
                                                        <RotateCcw className="h-3.5 w-3.5" />
                                                        <span>Reverter Preços Originais</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleMaintainBatch(batch)}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer shadow-xs"
                                                        title="Confirmar e manter os novos preços aumentados como padrão definitivo"
                                                    >
                                                        <Check className="h-3.5 w-3.5" />
                                                        <span>Manter Novos Preços</span>
                                                    </button>
                                                </>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setExpandedBatchIds((prev) =>
                                                        prev.includes(batch.id)
                                                            ? prev.filter((id) => id !== batch.id)
                                                            : [...prev, batch.id]
                                                    )
                                                }
                                                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                                                title="Ver produtos deste lote"
                                            >
                                                {isExpanded ? (
                                                    <ChevronUp className="h-4 w-4" />
                                                ) : (
                                                    <ChevronDown className="h-4 w-4" />
                                                )}
                                            </button>
                                            {batch.status !== 'ACTIVE' && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteBatchRecord(batch.id)}
                                                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                                    title="Excluir do histórico"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Progress Bar for Active Batches */}
                                    {batch.status === 'ACTIVE' && (
                                        <div className="mt-3 space-y-1">
                                            <div className="flex items-center justify-between text-[11px] text-slate-500">
                                                <span>
                                                    Progresso do Prazo: {progress.elapsedDays} de {batch.recoveryDays} dias decorridos ({progress.progressPercent}%)
                                                </span>
                                                <span className="font-semibold text-slate-700">
                                                    {progress.remainingDays} dias restantes
                                                </span>
                                            </div>
                                            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                                                <div
                                                    className={`h-full transition-all ${
                                                        progress.isExpired ? 'bg-amber-500' : 'bg-sky-500'
                                                    }`}
                                                    style={{width: `${progress.progressPercent}%`}}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* Collapsible Products Details */}
                                    {isExpanded && batch.products && batch.products.length > 0 && (
                                        <div className="mt-3 pt-3 border-t border-slate-200/80">
                                            <p className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-2">
                                                Produtos com aumento aplicado ({batch.products.length}):
                                            </p>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                                {batch.products.map((p) => (
                                                    <div
                                                        key={p.productId}
                                                        className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-xs space-y-0.5"
                                                    >
                                                        <p className="font-bold text-slate-900 truncate">
                                                            {p.productName}
                                                        </p>
                                                        <div className="flex items-center justify-between font-mono text-[11px]">
                                                            <span className="text-slate-500">
                                                                Original: R$ {p.originalPrice.toFixed(2)}
                                                            </span>
                                                            <span className="text-emerald-700 font-bold">
                                                                → R$ {p.appliedPrice.toFixed(2)} (+R$ {(p.appliedPrice - p.originalPrice).toFixed(2)})
                                                            </span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>

            <div className="bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 rounded-2xl p-6 text-white border border-sky-800/50 shadow-md">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
                    <div>
                        <div className="flex items-center gap-2 text-sky-400 text-xs font-bold uppercase tracking-wider mb-1">
                            <Calculator className="h-4 w-4" />
                            <span>Compensação Inteligente de Perdas Biológicas</span>
                        </div>
                        <h2 className="text-lg font-bold">
                            Simulador de Amortização de Perdas no Giro
                        </h2>
                        <p className="text-xs text-slate-300 mt-0.5 max-w-2xl">
                            Se um peixe ou coral morrer, defina o valor e prazo: o sistema projeta o aumento de poucos centavos nos itens mais vendidos para diluir o prejuízo.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="text-[11px] bg-sky-500/20 text-sky-300 border border-sky-400/30 px-3 py-1 rounded-full font-semibold">
                            Algoritmo Proporcional
                        </span>
                    </div>
                </div>

                {/* Origin of Loss Mode Selector */}
                <div className="mb-4 bg-white/5 p-3 rounded-xl border border-white/10 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-sky-300">
                            Origem das Perdas para Diluição:
                        </span>
                        <div className="inline-flex bg-slate-800 p-0.5 rounded-lg border border-slate-700">
                            <button
                                type="button"
                                onClick={() => setLossInputMode('registered')}
                                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                    lossInputMode === 'registered'
                                        ? 'bg-sky-500 text-slate-950 shadow-xs'
                                        : 'text-slate-300 hover:text-white'
                                }`}
                            >
                                <PackageX className="h-3.5 w-3.5" />
                                <span>Selecionar Perdas Registradas ({registeredLosses.length})</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setLossInputMode('manual')
                                    setSelectedLossIds([])
                                }}
                                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                    lossInputMode === 'manual'
                                        ? 'bg-sky-500 text-slate-950 shadow-xs'
                                        : 'text-slate-300 hover:text-white'
                                }`}
                            >
                                <Calculator className="h-3.5 w-3.5" />
                                <span>Entrada Manual Avulsa</span>
                            </button>
                        </div>
                    </div>

                    {/* Registered Losses Multi-Select Autocomplete/List */}
                    {lossInputMode === 'registered' && (
                        <div className="space-y-2 pt-2 border-t border-white/10">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div className="relative flex-1">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                                    <input
                                        type="text"
                                        value={lossSearchTerm}
                                        onChange={(e) => setLossSearchTerm(e.target.value)}
                                        placeholder="Filtrar por produto ou motivo (ex: Ictio, Frogspawn, Calibração)..."
                                        className="w-full pl-9 pr-3 py-1.5 bg-slate-800/90 border border-slate-700 rounded-lg text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-hidden"
                                    />
                                </div>
                                {selectedLossIds.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSelectedLossIds([])
                                            setLossAmount('')
                                            setLossDescription('')
                                        }}
                                        className="text-[11px] text-slate-400 hover:text-white underline cursor-pointer shrink-0"
                                    >
                                        Limpar Seleção ({selectedLossIds.length})
                                    </button>
                                )}
                            </div>

                            {filteredRegisteredLosses.length === 0 ? (
                                <div className="py-4 text-center text-xs text-slate-400 bg-slate-800/40 rounded-lg border border-slate-700/60">
                                    {registeredLosses.length === 0
                                        ? 'Nenhuma baixa/morte registrada no estoque ainda. Registre no catálogo ou use a "Entrada Manual Avulsa".'
                                        : 'Nenhuma perda encontrada com o termo pesquisado.'}
                                </div>
                            ) : (
                                <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
                                    {filteredRegisteredLosses.map((loss) => {
                                        const isSelected = selectedLossIds.includes(loss.id)
                                        const cost = Number(loss.totalCostPrice) || Number(loss.unitCostPrice) * (loss.quantity || 1)
                                        const dateStr = loss.createdAt
                                            ? new Date(loss.createdAt).toLocaleDateString('pt-BR')
                                            : 'Data recente'

                                        return (
                                            <div
                                                key={loss.id}
                                                onClick={() => handleToggleRegisteredLoss(loss)}
                                                className={`flex items-center justify-between gap-3 p-2 rounded-lg border text-xs cursor-pointer transition-all ${
                                                    isSelected
                                                        ? 'bg-sky-900/60 border-sky-400/80 text-white shadow-xs'
                                                        : 'bg-slate-800/50 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                                                }`}
                                            >
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    {isSelected ? (
                                                        <CheckSquare className="h-4 w-4 text-sky-400 shrink-0" />
                                                    ) : (
                                                        <Square className="h-4 w-4 text-slate-500 shrink-0" />
                                                    )}
                                                    <div className="truncate">
                                                        <p className="font-bold truncate text-white">
                                                            {loss.productName}
                                                        </p>
                                                        <p className="text-[10px] text-slate-400">
                                                            {loss.quantity} un. • Motivo: <span className="text-slate-300">{loss.reason || 'Baixa operacional'}</span> • {dateStr}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="text-right shrink-0 font-mono">
                                                    <p className="font-bold text-sky-300">
                                                        R$ {cost.toFixed(2)}
                                                    </p>
                                                    <p className="text-[10px] text-slate-400">
                                                        Custo real
                                                    </p>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}

                            {selectedLossIds.length > 0 && (
                                <div className="flex items-center justify-between text-xs bg-sky-950/80 border border-sky-600/40 p-2 rounded-lg text-sky-200">
                                    <span>
                                        <strong>{selectedLossIds.length}</strong> perda(s) selecionada(s)
                                    </span>
                                    <span className="font-mono font-bold text-white">
                                        Custo total acumulado: R$ {lossAmount}
                                    </span>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Simulation Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4 bg-white/5 rounded-xl border border-white/10 backdrop-blur-xs">
                    <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                            Item Perdido (Descrição)
                        </label>
                        <input
                            type="text"
                            value={lossDescription}
                            onChange={(e) => setLossDescription(e.target.value)}
                            placeholder="Ex: Coral Frogspawn 3 bocas"
                            className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-hidden"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                            Valor do Prejuízo a Diluir (R$) *
                        </label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-mono font-bold">
                                R$
                            </span>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={lossAmount}
                                onChange={(e) => setLossAmount(e.target.value)}
                                placeholder="0,00"
                                className="w-full pl-9 pr-3 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-xs text-white placeholder:text-slate-500 font-mono font-bold focus:border-sky-400 focus:outline-hidden"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                            Prazo de Recuperação (Dias) *
                        </label>
                        <input
                            type="number"
                            min="1"
                            value={recoveryDays}
                            onChange={(e) => setRecoveryDays(e.target.value)}
                            placeholder="30"
                            className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-xs text-white placeholder:text-slate-500 font-mono font-bold focus:border-sky-400 focus:outline-hidden"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                            Quantidade de Itens de Giro
                        </label>
                        <select
                            value={dilutionProductsCount}
                            onChange={(e) => setDilutionProductsCount(Number(e.target.value))}
                            className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-xs text-white focus:border-sky-400 focus:outline-hidden"
                        >
                            <option value={3}>Top 3 Mais Vendidos</option>
                            <option value={5}>Top 5 Mais Vendidos</option>
                            <option value={10}>Top 10 Mais Vendidos</option>
                            <option value={15}>Top 15 Mais Vendidos</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                            Categoria Alvo
                        </label>
                        <select
                            value={dilutionCategory}
                            onChange={(e) => setDilutionCategory(e.target.value as 'ALL' | 'PRODUCT' | 'LIVING')}
                            className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-xs text-white focus:border-sky-400 focus:outline-hidden"
                        >
                            <option value="ALL">Todos os Produtos e Seres Vivos</option>
                            <option value="PRODUCT">Apenas Produtos (Equipamentos/Rações)</option>
                            <option value="LIVING">Apenas Seres Vivos (Peixes/Corais)</option>
                        </select>
                    </div>

                    <div className="flex items-end">
                        <button
                            type="button"
                            disabled={simulating || !lossAmount || Number(lossAmount) <= 0}
                            onClick={handleSimulateDilution}
                            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold rounded-lg transition-all shadow-md disabled:opacity-50 cursor-pointer"
                        >
                            <Sparkles className="h-4 w-4" />
                            <span>{simulating ? 'Calculando...' : 'Calcular Diluição Proporcional'}</span>
                        </button>
                    </div>
                </div>

                {/* Simulation Results Table */}
                {simulationResults && (
                    <div className="mt-6 space-y-4 animate-in fade-in">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-700">
                            <div>
                                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                                    <span>Projeção de Repasse Proporcional no Giro</span>
                                    <span className="text-[11px] font-normal text-slate-400">
                                        (Prazo: {recoveryDays} dias)
                                    </span>
                                </h3>
                                <p className="text-xs text-slate-400 mt-0.5">
                                    Aumento proporcional baseado no faturamento projetado de cada item. Desmarque itens que não deseja alterar.
                                </p>
                            </div>

                            {/* Rounding Step Selector */}
                            <div className="flex items-center gap-1.5 text-xs text-slate-300">
                                <span className="text-[11px] text-slate-400">Arredondamento:</span>
                                <div className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700">
                                    <button
                                        type="button"
                                        onClick={() => handleRoundingChange('5cents')}
                                        className={`px-2 py-1 text-[11px] rounded-md font-semibold transition-all cursor-pointer ${
                                            roundingStep === '5cents'
                                                ? 'bg-sky-500 text-slate-950 font-bold'
                                                : 'text-slate-300 hover:text-white'
                                        }`}
                                    >
                                        5 em 5 centavos
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleRoundingChange('10cents')}
                                        className={`px-2 py-1 text-[11px] rounded-md font-semibold transition-all cursor-pointer ${
                                            roundingStep === '10cents'
                                                ? 'bg-sky-500 text-slate-950 font-bold'
                                                : 'text-slate-300 hover:text-white'
                                        }`}
                                    >
                                        10 em 10 centavos
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleRoundingChange('none')}
                                        className={`px-2 py-1 text-[11px] rounded-md font-semibold transition-all cursor-pointer ${
                                            roundingStep === 'none'
                                                ? 'bg-sky-500 text-slate-950 font-bold'
                                                : 'text-slate-300 hover:text-white'
                                        }`}
                                    >
                                        Exato
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-700">
                                    <tr>
                                        <th className="py-2.5 px-3 text-center w-12">Ativo</th>
                                        <th className="py-2.5 px-3">Produto Selecionado</th>
                                        <th className="py-2.5 px-3 text-center">Tipo</th>
                                        <th className="py-2.5 px-3 text-right">Preço Atual</th>
                                        <th className="py-2.5 px-3 text-center">Giro Estimado</th>
                                        <th className="py-2.5 px-3 text-right">Aumento Sugerido</th>
                                        <th className="py-2.5 px-3 text-right">Novo Preço</th>
                                        <th className="py-2.5 px-3 text-right">Amortização</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800 text-slate-200">
                                    {simulationResults.map((item) => (
                                        <tr
                                            key={item.productId}
                                            className={`hover:bg-white/5 transition-colors ${
                                                !item.enabled ? 'opacity-40' : ''
                                            }`}
                                        >
                                            <td className="py-3 px-3 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleItem(item.productId)}
                                                    className="text-sky-400 hover:text-sky-300 cursor-pointer"
                                                >
                                                    {item.enabled ? (
                                                        <CheckSquare className="h-4 w-4" />
                                                    ) : (
                                                        <Square className="h-4 w-4 text-slate-500" />
                                                    )}
                                                </button>
                                            </td>
                                            <td className="py-3 px-3 font-semibold text-white">
                                                {item.productName}
                                            </td>
                                            <td className="py-3 px-3 text-center">
                                                <span
                                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                                        item.productType === 'LIVING'
                                                            ? 'bg-sky-500/20 text-sky-300'
                                                            : 'bg-indigo-500/20 text-indigo-300'
                                                    }`}
                                                >
                                                    {item.productType === 'LIVING' ? 'Ser-vivo' : 'Produto'}
                                                </span>
                                            </td>
                                            <td className="py-3 px-3 text-right font-mono">
                                                R$ {item.currentPrice.toFixed(2)}
                                            </td>
                                            <td className="py-3 px-3 text-center font-mono text-slate-300">
                                                {item.projectedSales} un.
                                            </td>
                                            <td className="py-3 px-3 text-right font-mono font-bold text-emerald-400">
                                                + R$ {item.suggestedIncrease.toFixed(2)}{' '}
                                                <span className="text-[10px] font-normal text-slate-400">
                                                    ({item.suggestedPercent.toFixed(1)}%)
                                                </span>
                                            </td>
                                            <td className="py-3 px-3 text-right font-mono font-bold text-white bg-white/5 rounded-lg">
                                                R$ {item.newPrice.toFixed(2)}
                                            </td>
                                            <td className="py-3 px-3 text-right font-mono text-sky-300 font-semibold">
                                                R$ {item.totalAmortized.toFixed(2)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Action buttons and info */}
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-700">
                            <div className="flex items-center gap-2 text-[11px] text-slate-400">
                                <Info className="h-4 w-4 text-sky-400 shrink-0" />
                                <span>
                                    Ao aplicar, os preços de venda dos {simulationResults.filter((i) => i.enabled).length} produtos marcados serão atualizados no catálogo.
                                </span>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setSimulationResults(null)}
                                    className="px-3 py-1.5 text-xs text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                                >
                                    Descartar
                                </button>
                                <button
                                    type="button"
                                    disabled={applyingChanges || simulationResults.filter((i) => i.enabled).length === 0}
                                    onClick={handleApplyIncreases}
                                    className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-xl transition-all disabled:opacity-50 cursor-pointer shadow-md"
                                >
                                    <ArrowUpRight className="h-4 w-4" />
                                    <span>
                                        {applyingChanges
                                            ? 'Aplicando Ajustes...'
                                            : `Aplicar Aumentos (${simulationResults.filter((i) => i.enabled).length} itens)`}
                                    </span>
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {applySuccessMessage && (
                    <div className="mt-4 p-3 bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 rounded-xl text-xs flex items-center gap-2 font-medium">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>{applySuccessMessage}</span>
                    </div>
                )}
            </div>
        </div>
    )
}
export default DashboardLossDilutionTab

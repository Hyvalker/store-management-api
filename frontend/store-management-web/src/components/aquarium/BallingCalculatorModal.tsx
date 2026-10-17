import {useState, useMemo} from 'react'
import {
    FlaskConical,
    X,
    Copy,
    Check,
    Save,
    Droplets,
    Sliders,
    Sparkles,
    ShieldAlert
} from 'lucide-react'
import {
    BALLING_BRANDS,
    DEFAULT_REEF_TARGETS,
    calculateBallingDosage,
    formatBallingWhatsAppPrescription
} from '../../services/ballingService'
import type {WaterParameterTest} from '../../types/aquarium'
import {useToast} from '../../contexts/ToastContext'

interface BallingCalculatorModalProps {
    isOpen: boolean
    onClose: () => void
    customerName: string
    aquariumName: string
    aquariumVolumeLiters: number
    test: WaterParameterTest
    onSaveDiagnosis?: (notes: string) => Promise<void>
}

export function BallingCalculatorModal({
    isOpen,
    onClose,
    customerName,
    aquariumName,
    aquariumVolumeLiters,
    test,
    onSaveDiagnosis
}: BallingCalculatorModalProps) {
    const {toast} = useToast()

    // Form states
    const [selectedBrandId, setSelectedBrandId] = useState<string>('oceantech_ionic')
    const [volume, setVolume] = useState<number>(aquariumVolumeLiters > 0 ? aquariumVolumeLiters : 100)
    const [targetKh, setTargetKh] = useState<number>(DEFAULT_REEF_TARGETS.kh)
    const [targetCa, setTargetCa] = useState<number>(DEFAULT_REEF_TARGETS.calcium)
    const [targetMg, setTargetMg] = useState<number>(DEFAULT_REEF_TARGETS.magnesium)
    const [copied, setCopied] = useState<boolean>(false)
    const [saving, setSaving] = useState<boolean>(false)

    // Calculation result
    const calculation = useMemo(() => {
        return calculateBallingDosage(
            selectedBrandId,
            volume,
            {
                kh: test.kh,
                calcium: test.calcium,
                magnesium: test.magnesium
            },
            {
                kh: targetKh,
                calcium: targetCa,
                magnesium: targetMg
            }
        )
    }, [selectedBrandId, volume, test.kh, test.calcium, test.magnesium, targetKh, targetCa, targetMg])

    if (!isOpen) return null

    const formattedTestDate = test.testDate
        ? new Date(test.testDate).toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric'
          })
        : ''

    async function handleCopyWhatsApp() {
        if (!calculation) return
        const text = formatBallingWhatsAppPrescription(
            customerName,
            aquariumName,
            formattedTestDate,
            calculation
        )
        try {
            await navigator.clipboard.writeText(text)
            setCopied(true)
            toast.success('Prescrição do Balling copiada com sucesso! Pronta para colar no WhatsApp.', 'Copiado!')
            setTimeout(() => setCopied(false), 3000)
        } catch {
            toast.error('Não foi possível copiar automaticamente para a área de transferência.', 'Erro ao Copiar')
        }
    }

    async function handleSaveToDiagnosis() {
        if (!calculation || !onSaveDiagnosis) return
        const text = formatBallingWhatsAppPrescription(
            customerName,
            aquariumName,
            formattedTestDate,
            calculation
        )
        setSaving(true)
        try {
            await onSaveDiagnosis(text)
            toast.success('Prescrição de Balling salva no diagnóstico do teste!', 'Diagnóstico Atualizado')
            onClose()
        } catch {
            toast.error('Erro ao atualizar o diagnóstico do teste.', 'Falha ao Salvar')
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
            <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-start justify-between pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-sky-50 text-sky-600 rounded-xl border border-sky-100">
                            <FlaskConical className="h-6 w-6" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-600 bg-sky-50 px-2 py-0.5 rounded-md">
                                    Calculadora Balling Automatizada
                                </span>
                            </div>
                            <h3 className="text-lg font-bold text-slate-900">
                                Dosagem Precisa para {aquariumName}
                            </h3>
                            <p className="text-xs text-slate-500">
                                Cliente: <span className="font-semibold text-slate-700">{customerName}</span> • Teste em{' '}
                                <span className="font-semibold text-slate-700">{formattedTestDate || 'Data recente'}</span>
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Configuration Row: Brand & Volume & Targets */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
                    {/* Brand Selector */}
                    <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                            Fabricante / Kit do Método Balling
                        </label>
                        <select
                            value={selectedBrandId}
                            onChange={(e) => setSelectedBrandId(e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:border-sky-500 focus:outline-hidden"
                        >
                            {BALLING_BRANDS.map((b) => (
                                <option key={b.id} value={b.id}>
                                    {b.name}
                                </option>
                            ))}
                        </select>
                        <p className="text-[11px] text-slate-500 mt-1">
                            {calculation?.brand.description}
                        </p>
                    </div>

                    {/* Aquarium Volume */}
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                            Volume Real da Água (Litros)
                        </label>
                        <div className="relative">
                            <input
                                type="number"
                                min="1"
                                value={volume}
                                onChange={(e) => setVolume(Math.max(1, Number(e.target.value)))}
                                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 focus:border-sky-500 focus:outline-hidden"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                                L
                            </span>
                        </div>
                    </div>
                </div>

                {/* Parameters Comparison Row */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                        <span className="flex items-center gap-1.5">
                            <Sliders className="h-4 w-4 text-sky-600" />
                            <span>Parâmetros de Triangulação (Medido vs Meta Alvo)</span>
                        </span>
                        <span className="text-[11px] font-normal text-slate-500">
                            Metas pré-configuradas para aquários de corais mistos
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {/* KH Box */}
                        <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1.5 shadow-xs">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-black text-slate-800">KH (Alcalinidade)</span>
                                <span className="text-[10px] font-bold text-slate-400">dKH</span>
                            </div>
                            <div className="flex items-baseline justify-between text-xs">
                                <span className="text-slate-500">Medido:</span>
                                <span className="font-mono font-black text-slate-900 text-sm">
                                    {test.kh !== undefined && test.kh !== null ? `${test.kh} dKH` : 'Não aferido'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                                <label className="text-slate-500 text-[11px]">Meta:</label>
                                <input
                                    type="number"
                                    step="0.1"
                                    value={targetKh}
                                    onChange={(e) => setTargetKh(Number(e.target.value))}
                                    className="w-16 px-1.5 py-0.5 bg-slate-50 border border-slate-200 rounded text-right font-mono font-bold text-xs"
                                />
                            </div>
                        </div>

                        {/* Calcium Box */}
                        <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1.5 shadow-xs">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-black text-slate-800">Cálcio (Ca)</span>
                                <span className="text-[10px] font-bold text-slate-400">ppm</span>
                            </div>
                            <div className="flex items-baseline justify-between text-xs">
                                <span className="text-slate-500">Medido:</span>
                                <span className="font-mono font-black text-slate-900 text-sm">
                                    {test.calcium !== undefined && test.calcium !== null ? `${test.calcium} ppm` : 'Não aferido'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                                <label className="text-slate-500 text-[11px]">Meta:</label>
                                <input
                                    type="number"
                                    step="5"
                                    value={targetCa}
                                    onChange={(e) => setTargetCa(Number(e.target.value))}
                                    className="w-16 px-1.5 py-0.5 bg-slate-50 border border-slate-200 rounded text-right font-mono font-bold text-xs"
                                />
                            </div>
                        </div>

                        {/* Magnesium Box */}
                        <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1.5 shadow-xs">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-black text-slate-800">Magnésio (Mg)</span>
                                <span className="text-[10px] font-bold text-slate-400">ppm</span>
                            </div>
                            <div className="flex items-baseline justify-between text-xs">
                                <span className="text-slate-500">Medido:</span>
                                <span className="font-mono font-black text-slate-900 text-sm">
                                    {test.magnesium !== undefined && test.magnesium !== null ? `${test.magnesium} ppm` : 'Não aferido'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                                <label className="text-slate-500 text-[11px]">Meta:</label>
                                <input
                                    type="number"
                                    step="10"
                                    value={targetMg}
                                    onChange={(e) => setTargetMg(Number(e.target.value))}
                                    className="w-16 px-1.5 py-0.5 bg-slate-50 border border-slate-200 rounded text-right font-mono font-bold text-xs"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Coral Safety Alert */}
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2.5">
                    <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                        <span className="font-bold">Protocolo de Segurança para Corais Sensíveis:</span>
                        <p className="text-[11px] text-amber-800">
                            As doses corretivas foram automaticamente fracionadas para respeitar o limite máximo de elevação segura: máx. +1.4 dKH/dia, +20 ppm Ca/dia e +35 ppm Mg/dia.
                        </p>
                    </div>
                </div>

                {/* Calculation Plan Cards */}
                <div className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-sky-500" />
                        <span>Prescrição Calculada para o Cliente</span>
                    </h4>

                    {calculation?.monoPlan && (
                        <div className="p-4 bg-sky-50/70 border border-sky-200 rounded-xl space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="font-bold text-xs text-sky-950">
                                    {calculation.monoPlan.componentName}
                                </span>
                                <span className="text-xs font-bold text-sky-700 bg-sky-100 px-2 py-0.5 rounded-full">
                                    Monocomponente
                                </span>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                                <div className="bg-white p-2 rounded-lg border border-sky-100">
                                    <span className="text-[10px] text-slate-500 block">Dose Corretiva Total</span>
                                    <span className="font-mono font-black text-sky-900 text-sm">
                                        {calculation.monoPlan.totalDoseMl} mL
                                    </span>
                                </div>
                                <div className="bg-white p-2 rounded-lg border border-sky-100">
                                    <span className="text-[10px] text-slate-500 block">Dose Diária Recomendada</span>
                                    <span className="font-mono font-black text-emerald-700 text-sm">
                                        {calculation.monoPlan.dailyDoseMl} mL / dia
                                    </span>
                                </div>
                                <div className="bg-white p-2 rounded-lg border border-sky-100">
                                    <span className="text-[10px] text-slate-500 block">Período de Correção</span>
                                    <span className="font-mono font-black text-slate-800 text-sm">
                                        {calculation.monoPlan.daysRecommended} dia(s)
                                    </span>
                                </div>
                            </div>
                            <p className="text-[11px] text-slate-600 italic">
                                {calculation.monoPlan.instructions}
                            </p>
                        </div>
                    )}

                    {calculation?.khPlan && (
                        <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="font-bold text-xs text-indigo-950">
                                    1️⃣ {calculation.khPlan.componentName} (Reserva Alcalina)
                                </span>
                                <span className="text-xs font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-full">
                                    Déficit: +{calculation.khPlan.delta.toFixed(1)} dKH
                                </span>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                                <div className="bg-white p-2 rounded-lg border border-indigo-100">
                                    <span className="text-[10px] text-slate-500 block">Dose Corretiva Total</span>
                                    <span className="font-mono font-black text-indigo-900 text-sm">
                                        {calculation.khPlan.totalDoseMl} mL
                                    </span>
                                </div>
                                <div className="bg-white p-2 rounded-lg border border-indigo-100">
                                    <span className="text-[10px] text-slate-500 block">Dose Diária Segura</span>
                                    <span className="font-mono font-black text-emerald-700 text-sm">
                                        {calculation.khPlan.dailyDoseMl} mL / dia
                                    </span>
                                </div>
                                <div className="bg-white p-2 rounded-lg border border-indigo-100">
                                    <span className="text-[10px] text-slate-500 block">Duração do Tratamento</span>
                                    <span className="font-mono font-black text-slate-800 text-sm">
                                        {calculation.khPlan.daysRecommended} dia(s)
                                    </span>
                                </div>
                            </div>
                            <p className="text-[11px] text-slate-600">
                                {calculation.khPlan.instructions}
                            </p>
                        </div>
                    )}

                    {calculation?.calciumPlan && (
                        <div className="p-4 bg-teal-50/70 border border-teal-200 rounded-xl space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="font-bold text-xs text-teal-950">
                                    2️⃣ {calculation.calciumPlan.componentName} (Cálcio)
                                </span>
                                <span className="text-xs font-bold text-teal-700 bg-teal-100 px-2 py-0.5 rounded-full">
                                    Déficit: +{Math.round(calculation.calciumPlan.delta)} ppm
                                </span>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                                <div className="bg-white p-2 rounded-lg border border-teal-100">
                                    <span className="text-[10px] text-slate-500 block">Dose Corretiva Total</span>
                                    <span className="font-mono font-black text-teal-900 text-sm">
                                        {calculation.calciumPlan.totalDoseMl} mL
                                    </span>
                                </div>
                                <div className="bg-white p-2 rounded-lg border border-teal-100">
                                    <span className="text-[10px] text-slate-500 block">Dose Diária Segura</span>
                                    <span className="font-mono font-black text-emerald-700 text-sm">
                                        {calculation.calciumPlan.dailyDoseMl} mL / dia
                                    </span>
                                </div>
                                <div className="bg-white p-2 rounded-lg border border-teal-100">
                                    <span className="text-[10px] text-slate-500 block">Duração do Tratamento</span>
                                    <span className="font-mono font-black text-slate-800 text-sm">
                                        {calculation.calciumPlan.daysRecommended} dia(s)
                                    </span>
                                </div>
                            </div>
                            <p className="text-[11px] text-slate-600">
                                {calculation.calciumPlan.instructions}
                            </p>
                        </div>
                    )}

                    {calculation?.magnesiumPlan && (
                        <div className="p-4 bg-purple-50/70 border border-purple-200 rounded-xl space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="font-bold text-xs text-purple-950">
                                    3️⃣ {calculation.magnesiumPlan.componentName} (Magnésio)
                                </span>
                                <span className="text-xs font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">
                                    Déficit: +{Math.round(calculation.magnesiumPlan.delta)} ppm
                                </span>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                                <div className="bg-white p-2 rounded-lg border border-purple-100">
                                    <span className="text-[10px] text-slate-500 block">Dose Corretiva Total</span>
                                    <span className="font-mono font-black text-purple-900 text-sm">
                                        {calculation.magnesiumPlan.totalDoseMl} mL
                                    </span>
                                </div>
                                <div className="bg-white p-2 rounded-lg border border-purple-100">
                                    <span className="text-[10px] text-slate-500 block">Dose Diária Segura</span>
                                    <span className="font-mono font-black text-emerald-700 text-sm">
                                        {calculation.magnesiumPlan.dailyDoseMl} mL / dia
                                    </span>
                                </div>
                                <div className="bg-white p-2 rounded-lg border border-purple-100">
                                    <span className="text-[10px] text-slate-500 block">Duração do Tratamento</span>
                                    <span className="font-mono font-black text-slate-800 text-sm">
                                        {calculation.magnesiumPlan.daysRecommended} dia(s)
                                    </span>
                                </div>
                            </div>
                            <p className="text-[11px] text-slate-600">
                                {calculation.magnesiumPlan.instructions}
                            </p>
                        </div>
                    )}

                    {/* Maintenance Recommendation */}
                    <div className="p-3 bg-slate-100/80 rounded-xl flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 text-slate-700">
                            <Droplets className="h-4 w-4 text-sky-600 shrink-0" />
                            <span>
                                <strong className="text-slate-900">Manutenção Diária Contínua Sugerida:</strong> Aprox.{' '}
                                <span className="font-mono font-bold text-sky-700">{calculation?.maintenanceSuggestedDailyMl} mL/dia</span> para manter o recife estabilizado.
                            </span>
                        </div>
                    </div>
                </div>

                {/* Footer Buttons */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 text-xs text-slate-500 hover:text-slate-700 font-semibold cursor-pointer"
                    >
                        Fechar
                    </button>

                    <div className="flex items-center gap-2.5 w-full sm:w-auto">
                        <button
                            type="button"
                            onClick={handleCopyWhatsApp}
                            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                        >
                            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                            <span>{copied ? 'Copiado para WhatsApp!' : 'Copiar para WhatsApp'}</span>
                        </button>

                        {onSaveDiagnosis && (
                            <button
                                type="button"
                                disabled={saving}
                                onClick={handleSaveToDiagnosis}
                                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs disabled:opacity-50 cursor-pointer"
                            >
                                <Save className="h-4 w-4" />
                                <span>{saving ? 'Gravando...' : 'Salvar no Diagnóstico'}</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
